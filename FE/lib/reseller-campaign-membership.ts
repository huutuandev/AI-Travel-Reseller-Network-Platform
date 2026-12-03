"use client"

import { createContext, createElement, useContext, useEffect, useState, type ReactNode } from "react"
import { getDemoSession } from "@/lib/mock-auth"
import { getBackendAccessToken } from "@/lib/backend-api"
import { resellerApi, type BackendApplication, type BackendCampaign } from "@/lib/reseller-api"

export type CampaignMembership = {
  status: "Pending" | "Active"
  joinedAt: string
  campaignId?: string
}

export type CampaignMembershipMap = Record<string, CampaignMembership>

const defaultMemberships: CampaignMembershipMap = {
  "Ha Long Bay Weekend Escape": { status: "Active", joinedAt: "10 Oct 2026" },
  "Phu Quoc Island Escape": { status: "Pending", joinedAt: "10 Oct 2026" },
}

type MembershipContextValue = {
  memberships: CampaignMembershipMap
  campaignIds: Record<string, string>
  campaigns: BackendCampaign[]
  loading: boolean
  error: string
  requestToJoin: (campaignName: string) => Promise<void>
  refreshMemberships: () => Promise<void>
}

const MembershipContext = createContext<MembershipContextValue | null>(null)

function formatAppliedDate(value?: string) {
  if (!value) return ""
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleDateString("vi-VN", { day: "2-digit", month: "short", year: "numeric" })
}

export function ResellerCampaignMembershipProvider({ children }: { children: ReactNode }) {
  const [hasBackendSession, setHasBackendSession] = useState(false)
  const [memberships, setMemberships] = useState<CampaignMembershipMap>(defaultMemberships)
  const [campaignIds, setCampaignIds] = useState<Record<string, string>>({})
  const [campaigns, setCampaigns] = useState<BackendCampaign[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  async function refreshMemberships() {
    if (!hasBackendSession) return
    setLoading(true)
    setError("")
    try {
      const [availableCampaigns, applications] = await Promise.all([
        resellerApi<BackendCampaign[]>("campaigns"),
        resellerApi<BackendApplication[]>("campaigns/applications"),
      ])
      const ids = Object.fromEntries(availableCampaigns.map((campaign) => [campaign.title, campaign.id]))
      const next: CampaignMembershipMap = {}
      for (const application of applications) {
        const status = application.applicationStatus.toUpperCase()
        if (status !== "APPROVED" && status !== "ACTIVE" && status !== "PENDING") continue
        next[application.title] = {
          status: status === "PENDING" ? "Pending" : "Active",
          joinedAt: formatAppliedDate(application.appliedAt),
          campaignId: application.campaignId,
        }
        ids[application.title] = application.campaignId
      }
      setCampaigns(availableCampaigns)
      setCampaignIds(ids)
      setMemberships(next)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không tải được trạng thái tham gia chiến dịch.")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const session = getDemoSession()
    const isBackendReseller = Boolean(getBackendAccessToken() && session?.role === "reseller")
    setHasBackendSession(isBackendReseller)
    if (isBackendReseller) {
      setMemberships({})
      setLoading(true)
    }
    // The provider is mounted once for the active reseller workspace.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (hasBackendSession) void refreshMemberships()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasBackendSession])

  async function requestToJoin(campaignName: string) {
    if (hasBackendSession) {
      const campaignId = campaignIds[campaignName] ?? campaigns.find((campaign) => campaign.title === campaignName)?.id
      if (!campaignId) throw new Error("Không tìm thấy mã chiến dịch từ API. Vui lòng tải lại danh sách chiến dịch.")
      const result = await resellerApi<{ appliedAt: string }>(`campaigns/${campaignId}/applications`, { method: "POST" })
      setMemberships((current) => ({ ...current, [campaignName]: { status: "Pending", joinedAt: formatAppliedDate(result.appliedAt), campaignId } }))
      return
    }

    setMemberships((current) => {
      if (current[campaignName]) return current
      const joinedAt = new Intl.DateTimeFormat("vi-VN", { day: "2-digit", month: "short", year: "numeric" }).format(new Date())
      return { ...current, [campaignName]: { status: "Pending", joinedAt } }
    })
  }

  return createElement(MembershipContext.Provider, { value: { memberships, campaignIds, campaigns, loading, error, requestToJoin, refreshMemberships } }, children)
}

export function useResellerCampaignMembership(enabled = true) {
  const context = useContext(MembershipContext)
  return {
    memberships: enabled ? context?.memberships ?? defaultMemberships : defaultMemberships,
    campaignIds: enabled ? context?.campaignIds ?? {} : {},
    campaigns: enabled ? context?.campaigns ?? [] : [],
    loading: enabled ? context?.loading ?? false : false,
    error: enabled ? context?.error ?? "" : "",
    requestToJoin: enabled && context ? context.requestToJoin : async () => {},
    refreshMemberships: enabled && context ? context.refreshMemberships : async () => {},
  }
}
