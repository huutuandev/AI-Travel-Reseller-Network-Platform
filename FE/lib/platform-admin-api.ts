import { getDemoSession, saveDemoSession } from "@/lib/mock-auth"

export type AdminPage<T> = { content: T[]; totalElements: number; totalPages: number; number: number; size: number }
export type AdminTenant = {
  id: string; code: string; businessName: string; description: string | null; subdomain: string | null
  customDomain: string | null; status: "ACTIVE" | "PENDING" | "SUSPENDED"; createdAt: string; version: number
}
export type AdminTenantDetail = AdminTenant & {
  contact: { name: string | null; ownerEmail: string | null; email: string | null; phone: string | null; address: string | null }
  branding: { logoUrl: string | null; primaryColor: string | null; secondaryColor: string | null } | null
  stats: { activeCampaigns: number; totalResellers: number; attributedBookings: number; clicks30Days: number | null; clicksAvailability: string; bookingsPeriod: string }
}
export type AdminEvent = {
  id: string; tenantId: string | null; tenantCode: string | null; businessName: string | null; subdomain: string | null
  actorUserId: string | null; eventType: string; area: string; result: string; previousStatus: string | null
  newStatus: string | null; reason: string | null; createdAt: string
}
export type AdminOverview = {
  metrics: { totalTenants: number; newTenantsThisMonth: number; activeTenants: number; pendingTenants: number; suspendedTenants: number; activePercentage: number }
  usage: { attributedBookings: number; runningCampaigns: number; trackedClicks: number | null; clicksAvailability: string; runningCampaignsPeriod: string }
  from: string; to: string; timezone: string
}
export type AdminSettings = { routeMode: "SUBDOMAIN_PREVIEW"; baseDomain: string; captionTemplate: string; videoTemplate: string; version: number; updatedAt: string | null; updatedBy: string | null }
export type SupportRequest = { id: string; status: string; description: string; adminNote: string | null; createdAt: string; updatedAt: string; cancelledAt: string | null; resolvedAt: string | null; campaignId: string; campaignTitle: string; campaignDescription: string | null; campaignTermsText: string | null; campaignStatus: string; campaignStartDate: string | null; campaignEndDate: string | null; campaignCommissionType: string; campaignCommissionRate: number; campaignCommissionCurrency: string | null; productTitle: string; merchantId: string; merchantName: string; merchantEmail: string }
export type CampaignVideo = { id: string; campaignId: string; supportRequestId: string | null; title: string; originalFileName: string; mediaType: string; fileSizeBytes: number; createdAt: string }

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const session = getDemoSession()
  if (!session?.accessToken || session.role !== "platform-admin") throw new Error("Phiên quản trị không hợp lệ. Vui lòng đăng nhập lại bằng tài khoản quản trị.")
  const headers = new Headers(init.headers)
  headers.set("Accept", "application/json")
  headers.set("Authorization", `Bearer ${session.accessToken}`)
  if (init.body && !(init.body instanceof FormData)) headers.set("Content-Type", "application/json")
  let response = await fetch(`/api/backend/api/v1/admin${path}`, { ...init, headers, cache: "no-store" })
  if (response.status === 401 && session.refreshToken) {
    const refreshResponse = await fetch("/api/backend/api/v1/auth/refresh", {
      method: "POST", headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken: session.refreshToken }), cache: "no-store",
    })
    const refreshed = await refreshResponse.json().catch(() => null) as { success?: boolean; data?: { accessToken?: string; refreshToken?: string }; message?: string } | null
    if (refreshResponse.ok && refreshed?.success && refreshed.data?.accessToken && refreshed.data.refreshToken) {
      const nextSession = { ...session, accessToken: refreshed.data.accessToken, refreshToken: refreshed.data.refreshToken }
      saveDemoSession(nextSession)
      headers.set("Authorization", `Bearer ${nextSession.accessToken}`)
      response = await fetch(`/api/backend/api/v1/admin${path}`, { ...init, headers, cache: "no-store" })
    }
  }
  const envelope = await response.json().catch(() => null) as { success?: boolean; message?: string; data?: T } | null
  if (!response.ok || !envelope?.success) throw new Error(envelope?.message || `Yêu cầu thất bại (${response.status}).`)
  return envelope.data as T
}

const query = (values: Record<string, string | number | undefined>) => {
  const params = new URLSearchParams()
  Object.entries(values).forEach(([key, value]) => { if (value !== undefined && value !== "") params.set(key, String(value)) })
  return params.toString()
}

export const platformAdminApi = {
  overview: (days = 30) => request<AdminOverview>(`/dashboard/overview?${query({ days })}`),
  activities: (limit = 10) => request<AdminPage<AdminEvent>>(`/dashboard/recent-activities?${query({ limit })}`),
  tenants: (params: { page?: number; size?: number; search?: string; status?: string }) => request<AdminPage<AdminTenant>>(`/tenants?${query(params)}`),
  tenant: (id: string) => request<AdminTenantDetail>(`/tenants/${encodeURIComponent(id)}`),
  tenantLogs: (id: string, page = 0, size = 20) => request<AdminPage<AdminEvent>>(`/tenants/${encodeURIComponent(id)}/logs?${query({ page, size })}`),
  updateTenantStatus: (id: string, body: { status: "ACTIVE" | "SUSPENDED"; reason: string | null; version: number }) => request<AdminTenantDetail>(`/tenants/${encodeURIComponent(id)}/status`, { method: "PATCH", body: JSON.stringify(body) }),
  settings: () => request<AdminSettings>("/system/config"),
  updateSettings: (body: Pick<AdminSettings, "routeMode" | "baseDomain" | "captionTemplate" | "videoTemplate" | "version">) => request<AdminSettings>("/system/config", { method: "PUT", body: JSON.stringify(body) }),
  systemLogs: (page = 0, size = 20) => request<AdminPage<AdminEvent>>(`/system/logs?${query({ page, size })}`),
  supportRequests: (params: { page?: number; size?: number; status?: string }) => request<AdminPage<SupportRequest>>(`/support-requests?${query(params)}`),
  updateSupportRequest: (id: string, status: string, adminNote: string) => request<SupportRequest>(`/support-requests/${encodeURIComponent(id)}/status`, { method: "PATCH", body: JSON.stringify({ status, adminNote }) }),
  supportVideos: (requestId: string) => request<CampaignVideo[]>(`/support-requests/${encodeURIComponent(requestId)}/videos`),
  uploadSupportVideo: (requestId: string, title: string, file: File) => { const body = new FormData(); body.append("title", title); body.append("file", file); return request<CampaignVideo>(`/support-requests/${encodeURIComponent(requestId)}/video`, { method: "POST", body }) },
  deleteSupportVideo: (videoId: string) => request<void>(`/support-requests/videos/${encodeURIComponent(videoId)}`, { method: "DELETE" }),
  supportVideoFile: async (videoId: string) => {
    let session = getDemoSession()
    if (!session?.accessToken || session.role !== "platform-admin") throw new Error("Phiên quản trị không hợp lệ.")
    let response = await fetch(`/api/backend/api/v1/admin/support-requests/videos/${encodeURIComponent(videoId)}/file`, { headers: { Authorization: `Bearer ${session.accessToken}` }, cache: "no-store" })
    if (response.status === 401 && session.refreshToken) {
      const refreshResponse = await fetch("/api/backend/api/v1/auth/refresh", { method: "POST", headers: { Accept: "application/json", "Content-Type": "application/json" }, body: JSON.stringify({ refreshToken: session.refreshToken }), cache: "no-store" })
      const refreshed = await refreshResponse.json().catch(() => null) as { success?: boolean; data?: { accessToken?: string; refreshToken?: string } } | null
      if (refreshResponse.ok && refreshed?.success && refreshed.data?.accessToken && refreshed.data.refreshToken) {
        session = { ...session, accessToken: refreshed.data.accessToken, refreshToken: refreshed.data.refreshToken }; saveDemoSession(session)
        response = await fetch(`/api/backend/api/v1/admin/support-requests/videos/${encodeURIComponent(videoId)}/file`, { headers: { Authorization: `Bearer ${session.accessToken}` }, cache: "no-store" })
      }
    }
    if (!response.ok) throw new Error(`Không tải được video (${response.status}).`)
    return response.blob()
  },
}

export const formatAdminDate = (value?: string | null) => value ? new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value)) : "—"
export const tenantStatusLabel = (status: string) => ({ ACTIVE: "Đang hoạt động", PENDING: "Chờ xử lý", SUSPENDED: "Đã tạm ngưng" }[status] ?? status)
export const tenantStatusClass = (status: string) => status === "ACTIVE" ? "bg-emerald-50 text-emerald-800" : status === "PENDING" ? "bg-amber-50 text-amber-900" : "bg-slate-100 text-slate-700"
