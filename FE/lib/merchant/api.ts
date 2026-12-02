import { getDemoSession, saveDemoSession, type DemoSession, type UserRole } from "@/lib/mock-auth"

export type ApiEnvelope<T> = { success: boolean; message: string; data: T }
export type AuthTokens = { accessToken: string; refreshToken: string; tokenType?: string }
export type MerchantProfile = {
  id: string; code: string; businessName: string; description?: string | null; contactEmail?: string | null
  phone?: string | null; address?: string | null; subdomain: string; customDomain?: string | null; status: string; version: number
  createdAt?: string; updatedAt?: string; ownerId?: string; ownerEmail?: string; ownerFullName?: string; ownerPhone?: string
  branding?: MerchantBranding | null
}
export type MerchantBranding = {
  id?: string; merchantId?: string; logoUrl?: string | null; faviconUrl?: string | null; primaryColor?: string | null
  secondaryColor?: string | null; customCss?: string | null; footerText?: string | null; updatedAt?: string
}
export type MerchantRegistrationDraft = { fullName: string; businessName: string; email: string }
export type MerchantOtpResult = { onboardingToken: string; email: string; fullName: string; businessName: string; suggestedSubdomain: string }
export type SubdomainResult = { subdomain: string; available: boolean; message: string }
export type MerchantCompleteResult = { auth: AuthTokens; merchant: MerchantProfile }

async function parseEnvelope<T>(response: Response): Promise<T> {
  const envelope = await response.json().catch(() => null) as ApiEnvelope<T> | null
  if (!response.ok || !envelope?.success) throw new Error(envelope?.message || `Request failed (${response.status}).`)
  return envelope.data
}

export async function publicMerchantRequest<T>(path: string, init: RequestInit = {}) {
  const response = await fetch(`/api/backend/api/v1/merchant${path}`, {
    ...init,
    headers: { Accept: "application/json", "Content-Type": "application/json", ...init.headers },
    cache: "no-store",
  })
  return parseEnvelope<T>(response)
}

export async function merchantLogin(email: string, password: string) {
  const response = await fetch("/api/backend/api/v1/auth/login", {
    method: "POST", headers: { Accept: "application/json", "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }), cache: "no-store",
  })
  return parseEnvelope<AuthTokens>(response)
}

function decodeSession(tokens: AuthTokens): DemoSession {
  const encodedPayload = tokens.accessToken.split(".")[1]
  if (!encodedPayload) throw new Error("Backend returned an invalid access token.")
  const normalized = encodedPayload.replace(/-/g, "+").replace(/_/g, "/")
  const claims = JSON.parse(atob(normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "="))) as { id?: string; sub?: string; roles?: string }
  const authorities = (claims.roles ?? "").split(",").map((role) => role.trim())
  const role: UserRole | null = authorities.some((value) => ["ROLE_ADMIN", "PLATFORM_ADMIN"].includes(value))
    ? "platform-admin"
    : authorities.some((value) => ["ROLE_MERCHANT", "ROLE_TENANT", "MERCHANT"].includes(value))
      ? "tenant"
      : authorities.some((value) => ["ROLE_RESELLER", "RESELLER"].includes(value)) ? "reseller" : null
  if (!role) throw new Error("Tài khoản chưa được gán role Merchant trên BE.")
  const email = claims.sub ?? ""
  return {
    id: claims.id ?? email,
    email,
    name: email.split("@")[0] || "Merchant",
    role,
    title: role === "tenant" ? "Merchant administrator" : role === "platform-admin" ? "Platform administrator" : "Travel partner",
    status: "active",
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
  }
}

export function saveMerchantAuth(tokens: AuthTokens, displayName?: string) {
  const session = decodeSession(tokens)
  if (displayName?.trim()) session.name = displayName.trim()
  saveDemoSession(session)
  return session
}

async function authenticatedRequest<T>(path: string, init: RequestInit = {}, mayRefresh = true): Promise<T> {
  let session = getDemoSession()
  if (!session?.accessToken) throw new Error("Phiên đăng nhập BE không tồn tại. Vui lòng đăng nhập lại.")
  const headers = new Headers(init.headers)
  headers.set("Accept", "application/json")
  headers.set("Content-Type", "application/json")
  headers.set("Authorization", `Bearer ${session.accessToken}`)
  const response = await fetch(`/api/backend/api/v1/merchant${path}`, { ...init, headers, cache: "no-store" })
  if (response.status === 401 && mayRefresh && session.refreshToken) {
    const refreshedResponse = await fetch("/api/backend/api/v1/auth/refresh", {
      method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ refreshToken: session.refreshToken }), cache: "no-store",
    })
    const refreshed = await parseEnvelope<AuthTokens>(refreshedResponse)
    session = decodeSession(refreshed)
    saveDemoSession(session)
    return authenticatedRequest<T>(path, init, false)
  }
  return parseEnvelope<T>(response)
}

export const merchantApi = {
  register: (draft: MerchantRegistrationDraft) => publicMerchantRequest<void>("/onboarding/register", { method: "POST", body: JSON.stringify(draft) }),
  resendOtp: (email: string) => publicMerchantRequest<void>("/onboarding/resend-otp", { method: "POST", body: JSON.stringify({ email }) }),
  verifyOtp: (email: string, otp: string) => publicMerchantRequest<MerchantOtpResult>("/onboarding/verify-otp", { method: "POST", body: JSON.stringify({ email, otp }) }),
  checkSubdomain: (subdomain: string) => publicMerchantRequest<SubdomainResult>(`/onboarding/check-subdomain?subdomain=${encodeURIComponent(subdomain)}`),
  complete: (payload: { onboardingToken: string; password: string; businessName: string; subdomain: string; customDomain?: string; contactEmail?: string; phone?: string; address?: string; description?: string }) => publicMerchantRequest<MerchantCompleteResult>("/onboarding/complete", { method: "POST", body: JSON.stringify(payload) }),
  profile: () => authenticatedRequest<MerchantProfile>("/profile"),
  updateProfile: (payload: { businessName: string; description?: string; contactEmail: string; phone?: string; address?: string; customDomain?: string; ownerFullName?: string; ownerPhone?: string }) => authenticatedRequest<MerchantProfile>("/profile", { method: "PUT", body: JSON.stringify(payload) }),
  branding: () => authenticatedRequest<MerchantBranding>("/branding"),
  updateBranding: (payload: { logoUrl?: string; faviconUrl?: string; primaryColor?: string; secondaryColor?: string; customCss?: string; footerText?: string }) => authenticatedRequest<MerchantBranding>("/branding", { method: "PUT", body: JSON.stringify(payload) }),
}

export async function merchantLogout() {
  const session = getDemoSession()
  if (!session?.refreshToken) return
  await fetch("/api/backend/api/v1/auth/logout", {
    method: "POST", headers: { "Content-Type": "application/json", ...(session.accessToken ? { Authorization: `Bearer ${session.accessToken}` } : {}) },
    body: JSON.stringify({ refreshToken: session.refreshToken }), cache: "no-store",
  }).catch(() => undefined)
}
