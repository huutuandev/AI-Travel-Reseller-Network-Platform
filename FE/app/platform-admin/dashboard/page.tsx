"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { ArrowUpRight, Building2, CircleAlert, RefreshCw } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { AdminEvent, AdminOverview, formatAdminDate, platformAdminApi, tenantStatusClass, tenantStatusLabel } from "@/lib/platform-admin-api"
import { viText } from "@/lib/ui-text"

const number = (value: number | null | undefined) => new Intl.NumberFormat("vi-VN").format(value ?? 0)
const eventLabel = (value: string) => ({ TENANT_STATUS_CHANGED: "Thay đổi trạng thái doanh nghiệp", PREVIEW_SETTINGS_UPDATED: "Cập nhật cấu hình nền tảng" }[value] ?? value.replaceAll("_", " ").toLowerCase())

export default function PlatformAdminDashboard() {
  const [overview, setOverview] = useState<AdminOverview | null>(null)
  const [events, setEvents] = useState<AdminEvent[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const load = useCallback(async () => {
    setLoading(true); setError("")
    try {
      const [summary, activity] = await Promise.all([platformAdminApi.overview(30), platformAdminApi.activities(10)])
      setOverview(summary); setEvents(activity.content ?? [])
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Không thể tải dữ liệu quản trị.") }
    finally { setLoading(false) }
  }, [])
  useEffect(() => { void Promise.resolve().then(load) }, [load])
  const metrics = overview?.metrics
  const usage = overview?.usage
  const cards = [
    { label: "Tổng doanh nghiệp", value: number(metrics?.totalTenants), note: `${number(metrics?.newTenantsThisMonth)} doanh nghiệp mới trong tháng` },
    { label: "Đang hoạt động", value: number(metrics?.activeTenants), note: `${number(metrics?.activePercentage)}% tổng số doanh nghiệp` },
    { label: "Chờ xử lý", value: number(metrics?.pendingTenants), note: "Đang chờ duyệt hoặc kích hoạt" },
    { label: "Đã tạm ngưng", value: number(metrics?.suspendedTenants), note: "Tài khoản hiện không hoạt động" },
  ]
  return <>
    <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-[.15em] text-teal-800">{viText("Platform operations")}</p><h1 className="mt-1 text-3xl font-semibold tracking-tight">{viText("Platform overview")}</h1><p className="mt-1 text-sm text-slate-500">{viText("Monitor tenant activity and the health of the partner network.")}</p></div><div className="flex gap-2"><Button variant="outline" onClick={() => void load()} disabled={loading}><RefreshCw className={`size-4 ${loading ? "animate-spin" : ""}`}/>{viText("Refresh")}</Button><Link href="/platform-admin/tenants" className="inline-flex items-center gap-2 rounded-md bg-teal-800 px-4 py-2 text-sm font-medium text-white hover:bg-teal-900">{viText("Manage tenants")} <ArrowUpRight className="size-4"/></Link></div></div>
    {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">{error}</p>}
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{cards.map((metric)=><Card key={metric.label} className="border-slate-200/80 shadow-sm"><CardHeader className="pb-2"><CardDescription>{metric.label}</CardDescription><CardTitle className="text-3xl">{loading ? "—" : metric.value}</CardTitle></CardHeader><CardContent className="text-xs text-slate-500">{metric.note}</CardContent></Card>)}</div>
    <div className="grid gap-4 xl:grid-cols-[1.2fr_0.8fr]"><Card className="border-slate-200/80 shadow-sm"><CardHeader><div className="flex items-center justify-between"><div><CardTitle>{viText("Network usage")}</CardTitle><CardDescription className="mt-1">{viText("Platform-wide activity · Last 30 days")}</CardDescription></div><Building2 className="size-5 text-teal-800"/></div></CardHeader><CardContent className="space-y-5">{[{ label: "Chiến dịch đang chạy", value: usage?.runningCampaigns ?? 0 }, { label: "Đơn đặt chỗ được ghi nhận", value: usage?.attributedBookings ?? 0 }].map((item, index)=><div key={item.label}><div className="mb-2 flex items-center justify-between text-sm"><span className="text-slate-600">{item.label}</span><strong>{loading ? "—" : number(item.value)}</strong></div><div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-teal-700" style={{ width: `${Math.min(100, index === 0 ? (item.value / Math.max(1, metrics?.totalTenants ?? 1)) * 20 : item.value * 5)}%` }}/></div></div>)}<div className="flex items-start gap-2 rounded-lg bg-amber-50 p-3 text-xs leading-5 text-amber-900"><CircleAlert className="mt-0.5 size-4 shrink-0"/>{usage?.clicksAvailability === "NOT_COLLECTED" ? "API hiện chưa thu thập lượt nhấp theo dõi." : "Số liệu sử dụng được lấy trực tiếp từ API nền tảng."}</div></CardContent></Card>
      <Card className="border-slate-200/80 shadow-sm"><CardHeader><CardTitle>{viText("Tenant status")}</CardTitle><CardDescription>{viText("Current distribution from the Admin API")}</CardDescription></CardHeader><CardContent className="space-y-3">{[{ status:"ACTIVE", value:metrics?.activeTenants },{ status:"PENDING", value:metrics?.pendingTenants },{ status:"SUSPENDED", value:metrics?.suspendedTenants }].map((row)=><div key={row.status} className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-3"><span className="text-sm">{tenantStatusLabel(row.status)}</span><Badge className={tenantStatusClass(row.status)}>{loading ? "—" : number(row.value)}</Badge></div>)}<Link href="/platform-admin/tenants" className="inline-flex items-center gap-1 pt-1 text-sm font-medium text-teal-800 hover:underline">{viText("Open tenant directory")} <ArrowUpRight className="size-4"/></Link></CardContent></Card></div>
    <Card className="border-slate-200/80 shadow-sm"><CardHeader className="flex flex-row items-center justify-between"><div><CardTitle>{viText("Recent tenant activity")}</CardTitle><CardDescription>{viText("Latest events returned by the platform service")}</CardDescription></div><Link href="/platform-admin/system-config" className="text-sm font-medium text-teal-800">{viText("Platform logs")}</Link></CardHeader><CardContent><div className="overflow-x-auto"><table className="w-full min-w-[680px] text-left text-sm"><thead><tr className="border-b text-xs text-slate-500"><th className="pb-3 font-medium">{viText("Tenant")}</th><th className="pb-3 font-medium">{viText("Activity")}</th><th className="pb-3 font-medium">{viText("Status")}</th><th className="pb-3 font-medium">{viText("Date")}</th><th className="pb-3 text-right font-medium">{viText("Action")}</th></tr></thead><tbody>{events.map((row)=><tr key={row.id} className="border-b last:border-0"><td className="py-3.5"><strong className="block font-medium">{row.businessName ?? "Nền tảng"}</strong><span className="text-xs text-slate-500">{row.subdomain ?? row.tenantCode ?? "—"}</span></td><td className="py-3.5 text-slate-600">{eventLabel(row.eventType)}</td><td className="py-3.5"><Badge className={row.newStatus ? tenantStatusClass(row.newStatus) : "bg-emerald-50 text-emerald-800"}>{row.newStatus ? tenantStatusLabel(row.newStatus) : row.result}</Badge></td><td className="py-3.5 text-slate-600">{formatAdminDate(row.createdAt)}</td><td className="py-3.5 text-right">{row.tenantId ? <Link href={`/platform-admin/tenant-detail?tenant=${encodeURIComponent(row.tenantId)}`} className="inline-flex items-center gap-1 text-sm font-medium text-teal-800">Xem<ArrowUpRight className="size-3.5"/></Link> : "—"}</td></tr>)}</tbody></table>{!loading && events.length === 0 && <p className="py-8 text-center text-sm text-slate-500">Chưa có hoạt động gần đây.</p>}</div></CardContent></Card>
  </>
}
