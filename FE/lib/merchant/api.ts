import { getDemoSession, saveDemoSession, type DemoSession, type UserRole } from "@/lib/mock-auth"
import { BACKEND_ACCESS_TOKEN_KEY, BACKEND_REFRESH_TOKEN_KEY } from "@/lib/backend-api"


export type ApiEnvelope<T> = { success: boolean; message: string; data: T }
export type AuthTokens = { accessToken: string; refreshToken: string; tokenType?: string }
export type MerchantProfile = {
  id: string; code: string; businessName: string; description?: string | null; contactEmail?: string | null
  phone?: string | null; address?: string | null; subdomain: string; customDomain?: string | null; status: string; version: number
  createdAt?: string; updatedAt?: string; ownerId?: string; ownerEmail?: string; ownerFullName?: string; ownerPhone?: string
  branding?: MerchantBranding | null
}
export type MerchantBranding = { id?: string; merchantId?: string; logoUrl?: string | null; faviconUrl?: string | null; primaryColor?: string | null; secondaryColor?: string | null; customCss?: string | null; footerText?: string | null; updatedAt?: string }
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
  const headers = new Headers(init.headers); headers.set("Accept", "application/json")
  if (!(init.body instanceof FormData)) headers.set("Content-Type", "application/json")
  return parseEnvelope<T>(await fetch(`/api/backend/api/v1/merchant${path}`, { ...init, headers, cache: "no-store" }))
}
export async function merchantLogin(email: string, password: string) {
  return parseEnvelope<AuthTokens>(await fetch("/api/backend/api/v1/auth/login", { method: "POST", headers: { Accept: "application/json", "Content-Type": "application/json" }, body: JSON.stringify({ email, password }), cache: "no-store" }))
}
function decodeSession(tokens: AuthTokens): DemoSession {
  const encoded = tokens.accessToken.split(".")[1]
  if (!encoded) throw new Error("Backend returned an invalid access token.")
  const normalized = encoded.replace(/-/g, "+").replace(/_/g, "/")
  const claims = JSON.parse(atob(normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "="))) as { id?: string; sub?: string; roles?: string }
  const roles = (claims.roles ?? "").split(",").map((role) => role.trim())
  const role: UserRole | null = roles.some((value) => ["ROLE_ADMIN", "PLATFORM_ADMIN"].includes(value)) ? "platform-admin" : roles.some((value) => ["ROLE_MERCHANT", "ROLE_TENANT", "MERCHANT"].includes(value)) ? "tenant" : roles.some((value) => ["ROLE_RESELLER", "RESELLER"].includes(value)) ? "reseller" : null
  if (!role) throw new Error("Account does not have the Merchant role.")
  const email = claims.sub ?? ""
  return { id: claims.id ?? email, email, name: email.split("@")[0] || "Merchant", role, title: role === "tenant" ? "Merchant administrator" : role === "platform-admin" ? "Platform administrator" : "Travel partner", status: "active", authMode: "backend", accessToken: tokens.accessToken, refreshToken: tokens.refreshToken }
}
export function saveMerchantAuth(tokens: AuthTokens, displayName?: string) {
  const session = decodeSession(tokens)
  if (displayName?.trim()) session.name = displayName.trim()
  if (session.role === "reseller") {
    window.sessionStorage.setItem(BACKEND_ACCESS_TOKEN_KEY, tokens.accessToken)
    window.sessionStorage.setItem(BACKEND_REFRESH_TOKEN_KEY, tokens.refreshToken)
    delete session.accessToken
    delete session.refreshToken
  } else {
    window.sessionStorage.removeItem(BACKEND_ACCESS_TOKEN_KEY)
    window.sessionStorage.removeItem(BACKEND_REFRESH_TOKEN_KEY)
  }
  saveDemoSession(session)
  return session
}

async function refreshMerchantSession(refreshToken: string) {
  const tokens = await parseEnvelope<AuthTokens>(await fetch("/api/backend/api/v1/auth/refresh", {
    method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ refreshToken }), cache: "no-store",
  }))
  return saveMerchantAuth(tokens)
}

async function authenticatedRequest<T>(path: string, init: RequestInit = {}, mayRefresh = true): Promise<T> {
  const session = getDemoSession()
  if (!session?.accessToken) throw new Error("No backend login session. Please sign in again.")
  const headers = new Headers(init.headers); headers.set("Accept", "application/json")
  if (!(init.body instanceof FormData)) headers.set("Content-Type", "application/json")
  headers.set("Authorization", `Bearer ${session.accessToken}`)
  const response = await fetch(`/api/backend/api/v1/merchant${path}`, { ...init, headers, cache: "no-store" })
  if (response.status === 401 && mayRefresh && session.refreshToken) {
    await refreshMerchantSession(session.refreshToken)
    return authenticatedRequest<T>(path, init, false)
  }
  return parseEnvelope<T>(response)
}
async function authenticatedFile(path: string): Promise<Blob> {
  let session = getDemoSession()
  if (!session?.accessToken) throw new Error("No backend login session.")
  let response = await fetch(`/api/backend/api/v1/merchant${path}`, { headers: { Authorization: `Bearer ${session.accessToken}` }, cache: "no-store" })
  if (response.status === 401 && session.refreshToken) {
    const refreshed = await parseEnvelope<AuthTokens>(await fetch("/api/backend/api/v1/auth/refresh", { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify({ refreshToken: session.refreshToken }), cache: "no-store" }))
    session = decodeSession(refreshed); saveDemoSession(session)
    response = await fetch(`/api/backend/api/v1/merchant${path}`, { headers: { Authorization: `Bearer ${session.accessToken}` }, cache: "no-store" })
  }
  if (!response.ok) throw new Error(`Download failed (${response.status}).`)
  return response.blob()
}
const qs = (params: Record<string, string | number | undefined>) => { const query = new URLSearchParams(); Object.entries(params).forEach(([key, value]) => { if (value !== undefined && value !== "") query.set(key, String(value)) }); const result = query.toString(); return result ? `?${result}` : "" }
const body = (method: string, data: unknown): RequestInit => ({ method, body: JSON.stringify(data) })

export type ProductVideo = {
  id: string
  fileName: string
  thumbnailUrl: string | null
  sizeBytes: number
  durationSeconds: number
}
export type ProductVideoList = { videos: ProductVideo[]; maxBytes: number }
export type ProductVideoDelivery = { url: string }
export type MerchantVideoLibrary = {
  maxBytes: number
  products: { productId: string; productTitle: string; video: ProductVideo | null }[]
}

const videoPath = (productId: string, videoId?: string) =>
  `/products/${encodeURIComponent(productId)}/videos${videoId ? `/${encodeURIComponent(videoId)}` : ""}`

async function uploadProductVideo(productId: string, videoId: string | undefined, file: File, onProgress: (value: number) => void) {
  const session = getDemoSession()
  if (!session?.accessToken) throw new Error("Vui lòng đăng nhập lại.")
  const form = new FormData()
  form.append("file", file)
  const send = (token: string) => new Promise<XMLHttpRequest>((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open(videoId ? "PUT" : "POST", `/api/backend/api/v1/merchant${videoPath(productId, videoId)}`)
    xhr.setRequestHeader("Authorization", `Bearer ${token}`)
    xhr.responseType = "json"
    xhr.timeout = 600_000
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(Math.floor(event.loaded / event.total * 100))
    }
    xhr.onload = () => resolve(xhr)
    xhr.onerror = () => reject(new Error("Mất kết nối khi tải video."))
    xhr.ontimeout = () => reject(new Error("Đã hết thời gian chờ tải video."))
    xhr.send(form)
  })
  let result = await send(session.accessToken)
  if (result.status === 401 && session.refreshToken) {
    const refreshed = await refreshMerchantSession(session.refreshToken)
    if (!refreshed.accessToken) throw new Error("Vui lòng đăng nhập lại.")
    onProgress(0)
    result = await send(refreshed.accessToken)
  }
  const envelope = result.response as ApiEnvelope<ProductVideo> | null
  if (result.status < 200 || result.status >= 300 || !envelope?.success) {
    throw new Error(envelope?.message || `Không thể tải video lên (${result.status}).`)
  }
  return envelope.data
}

export type UploadedProductImage = { url: string; fileName: string; contentType: string; size: number }

export function resolveProductImageUrl(raw: string | null | undefined): string {
  const value = String(raw ?? "").trim()
  if (!value) return ""
  if (value.startsWith("/api/v1/public/product-images/")) {
    return `/api/backend${value}`
  }
  return value
}

export const merchantApi = {
  videoLibrary: () => authenticatedRequest<MerchantVideoLibrary>("/video-library"),
  productVideos: (id: string) => authenticatedRequest<ProductVideoList>(videoPath(id)),
  playProductVideo: (id: string, videoId: string) => authenticatedRequest<ProductVideoDelivery>(`${videoPath(id, videoId)}/play`),
  uploadProductVideo,
  deleteProductVideo: (id: string, videoId: string) => authenticatedRequest<void>(videoPath(id, videoId), { method: "DELETE" }),
  register: (draft: MerchantRegistrationDraft) => publicMerchantRequest<void>("/onboarding/register", body("POST", draft)),
  resendOtp: (email: string) => publicMerchantRequest<void>("/onboarding/resend-otp", body("POST", { email })),
  verifyOtp: (email: string, otp: string) => publicMerchantRequest<MerchantOtpResult>("/onboarding/verify-otp", body("POST", { email, otp })),
  checkSubdomain: (subdomain: string) => publicMerchantRequest<SubdomainResult>(`/onboarding/check-subdomain?subdomain=${encodeURIComponent(subdomain)}`),
  complete: (payload: { onboardingToken: string; password: string; businessName: string; subdomain: string; customDomain?: string; contactEmail?: string; phone?: string; address?: string; description?: string }) => publicMerchantRequest<MerchantCompleteResult>("/onboarding/complete", body("POST", payload)),
  profile: () => authenticatedRequest<MerchantProfile>("/profile"),
  updateProfile: (payload: { businessName: string; description?: string; contactEmail: string; phone?: string; address?: string; customDomain?: string; ownerFullName?: string; ownerPhone?: string }) => authenticatedRequest<MerchantProfile>("/profile", body("PUT", payload)),
  branding: () => authenticatedRequest<MerchantBranding>("/branding"),
  updateBranding: (payload: { logoUrl?: string; faviconUrl?: string; primaryColor?: string; secondaryColor?: string; customCss?: string; footerText?: string }) => authenticatedRequest<MerchantBranding>("/branding", body("PUT", payload)),
  dashboard: (from?: string, to?: string) => authenticatedRequest<unknown>(`/dashboard/overview${qs({ from, to })}`),
  products: (p: Record<string, string | number | undefined> = {}) => authenticatedRequest<unknown>(`/products${qs(p)}`),
  product: (id: string) => authenticatedRequest<unknown>(`/products/${encodeURIComponent(id)}`),
  createProduct: (data: unknown) => authenticatedRequest<unknown>("/products", body("POST", data)),
  updateProduct: (id: string, data: unknown) => authenticatedRequest<unknown>(`/products/${encodeURIComponent(id)}`, body("PUT", data)),
  uploadProductImage: (file: File) => {
    const data = new FormData()
    data.append("file", file)
    return authenticatedRequest<UploadedProductImage>("/products/images", { method: "POST", body: data })
  },
  setProductAvailability: (id: string, availabilityStatus: string) => authenticatedRequest<unknown>(`/products/${encodeURIComponent(id)}/availability`, body("PATCH", { availabilityStatus })),
  campaigns: (p: Record<string, string | number | undefined> = {}) => authenticatedRequest<unknown>(`/campaigns${qs(p)}`),
  campaignVideos: (campaignId: string) => authenticatedRequest<unknown>(`/campaigns/${encodeURIComponent(campaignId)}/videos`),
  uploadCampaignVideo: (campaignId: string, title: string, file: File) => {
    const data = new FormData(); data.append("title", title); data.append("file", file)
    return authenticatedRequest<unknown>(`/campaigns/${encodeURIComponent(campaignId)}/videos`, { method: "POST", body: data })
  },
  deleteCampaignVideo: (videoId: string) => authenticatedRequest<unknown>(`/campaign-videos/${encodeURIComponent(videoId)}`, { method: "DELETE" }),
  campaignVideoLibrary: () => authenticatedRequest<unknown>("/campaign-videos"),
  campaignVideoFile: (videoId: string) => authenticatedFile(`/campaign-videos/${encodeURIComponent(videoId)}/file`),
  supportRequests: (p: Record<string, string | number | undefined> = {}) => authenticatedRequest<unknown>(`/support-requests${qs(p)}`),
  createSupportRequest: (data: { campaignId: string; description: string }) => authenticatedRequest<unknown>("/support-requests", body("POST", data)),
  cancelSupportRequest: (id: string) => authenticatedRequest<unknown>(`/support-requests/${encodeURIComponent(id)}/cancel`, body("PATCH", {})),
  campaign: (id: string) => authenticatedRequest<unknown>(`/campaigns/${encodeURIComponent(id)}`),
  createCampaign: (data: unknown) => authenticatedRequest<unknown>("/campaigns", body("POST", data)),
  updateCampaign: (id: string, data: unknown) => authenticatedRequest<unknown>(`/campaigns/${encodeURIComponent(id)}`, body("PUT", data)),
  setCampaignStatus: (id: string, status: string) => authenticatedRequest<unknown>(`/campaigns/${encodeURIComponent(id)}/status`, body("PATCH", { status })),
  bookings: (p: Record<string, string | number | undefined> = {}) => authenticatedRequest<unknown>(`/bookings${qs(p)}`),
  booking: (id: string) => authenticatedRequest<unknown>(`/bookings/${encodeURIComponent(id)}`),
  createBooking: (data: { productId: string; totalAmount: number; trackingCode?: string; customerId?: string }) => authenticatedRequest<unknown>("/bookings", body("POST", data)),
  completeBooking: (id: string) => authenticatedRequest<unknown>(`/bookings/${encodeURIComponent(id)}/complete`, body("POST", {})),
  conversions: (p: Record<string, string | number | undefined> = {}) => authenticatedRequest<unknown>(`/bookings/conversions${qs(p)}`),
  reviewConversion: (id: string, decision: string) => authenticatedRequest<unknown>(`/bookings/${encodeURIComponent(id)}/conversion-review`, body("PATCH", { decision })),
  resellers: (p: Record<string, string | number | undefined> = {}) => authenticatedRequest<unknown>(`/resellers${qs(p)}`),
  reseller: (id: string) => authenticatedRequest<unknown>(`/resellers/${encodeURIComponent(id)}`),
  setApplicationStatus: (id: string, status: string) => authenticatedRequest<unknown>(`/campaign-applications/${encodeURIComponent(id)}/status`, body("PATCH", { status })),
  commissions: (p: Record<string, string | number | undefined> = {}) => authenticatedRequest<unknown>(`/commissions${qs(p)}`),
  commission: (id: string) => authenticatedRequest<unknown>(`/commissions/${encodeURIComponent(id)}`),
  setCommissionStatus: (id: string, status: string) => authenticatedRequest<unknown>(`/commissions/${encodeURIComponent(id)}/status`, body("PATCH", { status })),
  payouts: (p: Record<string, string | number | undefined> = {}) => authenticatedRequest<unknown>(`/payouts${qs(p)}`),
  payout: (id: string) => authenticatedRequest<unknown>(`/payouts/${encodeURIComponent(id)}`),
  createPayout: (data: unknown) => authenticatedRequest<unknown>("/payouts", body("POST", data)),
  setPayoutStatus: (id: string, data: { status: string; paymentReference?: string }) => authenticatedRequest<unknown>(`/payouts/${encodeURIComponent(id)}/status`, body("PATCH", data)),
  downloadPayout: (id: string) => authenticatedFile(`/payouts/${encodeURIComponent(id)}/export`),
  campaignReports: (p: Record<string, string | number | undefined> = {}) => authenticatedRequest<unknown>(`/reports/campaigns${qs(p)}`),
  resellerReports: (p: Record<string, string | number | undefined> = {}) => authenticatedRequest<unknown>(`/reports/resellers${qs(p)}`),
  vouchers: (p: Record<string, string | number | undefined> = {}) => authenticatedRequest<unknown>(`/vouchers${qs(p)}`),
  voucher: (id: string) => authenticatedRequest<unknown>(`/vouchers/${encodeURIComponent(id)}`),
  createVoucher: (data: unknown) => authenticatedRequest<unknown>("/vouchers", body("POST", data)),
  updateVoucher: (id: string, data: unknown) => authenticatedRequest<unknown>(`/vouchers/${encodeURIComponent(id)}`, body("PUT", data)),
  setVoucherStatus: (id: string, status: string) => authenticatedRequest<unknown>(`/vouchers/${encodeURIComponent(id)}/status`, body("PATCH", { status })),
  knowledgeDocuments: (p: Record<string, string | number | undefined> = {}) => authenticatedRequest<unknown>(`/knowledge-documents${qs(p)}`),
  knowledgeDocument: (id: string) => authenticatedRequest<unknown>(`/knowledge-documents/${encodeURIComponent(id)}`),
  uploadKnowledgeDocument: (file: File) => { const data = new FormData(); data.append("file", file); return authenticatedRequest<unknown>("/knowledge-documents", { method: "POST", body: data }) },
  replaceKnowledgeDocumentFile: (id: string, file: File) => { const data = new FormData(); data.append("file", file); return authenticatedRequest<unknown>(`/knowledge-documents/${encodeURIComponent(id)}/file`, { method: "PUT", body: data }) },
  downloadKnowledgeDocument: (id: string) => authenticatedFile(`/knowledge-documents/${encodeURIComponent(id)}/file`),
  updateKnowledgeDocument: (id: string, data: unknown) => authenticatedRequest<unknown>(`/knowledge-documents/${encodeURIComponent(id)}`, body("PUT", data)),
  archiveKnowledgeDocument: (id: string) => authenticatedRequest<unknown>(`/knowledge-documents/${encodeURIComponent(id)}`, { method: "DELETE" }),
}

export async function merchantLogout() {
  const session = getDemoSession()
  if (!session?.refreshToken) return
  await fetch("/api/backend/api/v1/auth/logout", { method: "POST", headers: { "Content-Type": "application/json", ...(session.accessToken ? { Authorization: `Bearer ${session.accessToken}` } : {}) }, body: JSON.stringify({ refreshToken: session.refreshToken }), cache: "no-store" }).catch(() => undefined)
}
