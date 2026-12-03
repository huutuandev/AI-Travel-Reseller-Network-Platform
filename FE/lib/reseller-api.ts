import { getDemoSession, saveDemoSession } from "@/lib/mock-auth"

export type ResellerCampaign = {
  id: string
  title: string
  description?: string | null
  status: string
  commissionType?: string
  commissionRate?: number | string
  commissionCurrency?: string
  startDate?: string | null
  endDate?: string | null
}

export type ResellerApplication = {
  applicationId: string
  campaignId: string
  title: string
  description?: string | null
  campaignStatus: string
  applicationStatus: string
  commissionType?: string
  commissionRate?: number | string
  appliedAt?: string
}

export type ResellerTrackingLink = {
  campaign: string
  trackingUrl: string
  clicks: number
  conversions: number
  created?: string
}

type ApiEnvelope<T> = { success?: boolean; message?: string; data?: T }
type AuthTokens = { accessToken: string; refreshToken: string }

async function readEnvelope<T>(response: Response): Promise<T> {
  const payload = await response.json().catch(() => null) as ApiEnvelope<T> | null
  if (!response.ok || payload?.success === false || payload?.data === undefined) {
    throw new Error(payload?.message || `Yêu cầu không thành công (${response.status}).`)
  }
  return payload.data
}

function refreshedSession(tokens: AuthTokens) {
  const encoded = tokens.accessToken.split(".")[1]
  if (!encoded) throw new Error("Máy chủ trả về mã đăng nhập không hợp lệ.")
  const normalized = encoded.replace(/-/g, "+").replace(/_/g, "/")
  const claims = JSON.parse(atob(normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "="))) as { id?: string; sub?: string; roles?: string }
  const roleList = (claims.roles ?? "").split(",").map((role) => role.trim())
  if (!roleList.some((role) => ["ROLE_RESELLER", "RESELLER"].includes(role))) {
    throw new Error("Tài khoản hiện tại không có quyền cộng tác viên.")
  }
  const session = getDemoSession()
  if (!session) throw new Error("Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.")
  return { ...session, id: claims.id ?? claims.sub ?? session.id, email: claims.sub ?? session.email, role: "reseller" as const, accessToken: tokens.accessToken, refreshToken: tokens.refreshToken }
}

async function request<T>(path: string, init: RequestInit = {}, retry = true): Promise<T> {
  let session = getDemoSession()
  if (!session?.accessToken) throw new Error("Vui lòng đăng nhập bằng tài khoản cộng tác viên để tiếp tục.")

  const headers = new Headers(init.headers)
  headers.set("Accept", "application/json")
  headers.set("Authorization", `Bearer ${session.accessToken}`)
  if (init.body && !(init.body instanceof FormData)) headers.set("Content-Type", "application/json")

  const response = await fetch(`/api/backend/api/v1/reseller${path}`, { ...init, headers, cache: "no-store" })
  if (response.status === 401 && retry && session.refreshToken) {
    const refreshResponse = await fetch("/api/backend/api/v1/auth/refresh", {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken: session.refreshToken }),
      cache: "no-store",
    })
    const tokens = await readEnvelope<AuthTokens>(refreshResponse)
    session = refreshedSession(tokens)
    saveDemoSession(session)
    return request<T>(path, init, false)
  }
  return readEnvelope<T>(response)
}

export const resellerApi = {
  campaigns: () => request<ResellerCampaign[]>("/campaigns"),
  applications: () => request<ResellerApplication[]>("/campaigns/applications"),
  apply: (campaignId: string) => request<{ id: string; campaignId: string; status: string; appliedAt: string }>(`/campaigns/${encodeURIComponent(campaignId)}/applications`, { method: "POST" }),
  trackingLinks: () => request<ResellerTrackingLink[]>("/tracking-links"),
}
