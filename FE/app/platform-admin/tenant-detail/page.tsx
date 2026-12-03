"use client"

import Link from "next/link"
import Image from "next/image"
import { useCallback, useEffect, useState } from "react"
import { useSearchParams } from "next/navigation"
import { ArrowLeft, Pause, Play, RefreshCw } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { AdminEvent, AdminPage, AdminTenantDetail, formatAdminDate, platformAdminApi, tenantStatusClass, tenantStatusLabel } from "@/lib/platform-admin-api"
import { viText } from "@/lib/ui-text"

const eventLabel = (value: string) => ({ TENANT_STATUS_CHANGED: "Thay đổi trạng thái doanh nghiệp", PREVIEW_SETTINGS_UPDATED: "Cập nhật cấu hình nền tảng" }[value] ?? value.replaceAll("_", " ").toLowerCase())

export default function TenantDetailPage() {
  const searchParams = useSearchParams(); const tenantId = searchParams.get("tenant")
  const [tenant, setTenant] = useState<AdminTenantDetail | null>(null); const [logs, setLogs] = useState<AdminPage<AdminEvent> | null>(null)
  const [loading, setLoading] = useState(true); const [busy, setBusy] = useState(false); const [error, setError] = useState("")
  const load = useCallback(async () => {
    if (!tenantId) { setTenant(null); setLoading(false); return }
    setLoading(true); setError("")
    try { const [detail, events] = await Promise.all([platformAdminApi.tenant(tenantId), platformAdminApi.tenantLogs(tenantId, 0, 20)]); setTenant(detail); setLogs(events) }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Không thể tải thông tin doanh nghiệp.") }
    finally { setLoading(false) }
  }, [tenantId])
  useEffect(() => { void Promise.resolve().then(load) }, [load])
  async function changeStatus() {
    if (!tenant) return
    const suspend = tenant.status === "ACTIVE"
    const reason = suspend ? window.prompt("Nhập lý do tạm ngưng doanh nghiệp:") : null
    if (suspend && !reason?.trim()) return
    if (!suspend && !window.confirm(`Kích hoạt lại ${tenant.businessName}?`)) return
    setBusy(true); setError("")
    try { setTenant(await platformAdminApi.updateTenantStatus(tenant.id, { status: suspend ? "SUSPENDED" : "ACTIVE", reason: reason?.trim() || null, version: tenant.version })); setLogs(await platformAdminApi.tenantLogs(tenant.id, 0, 20)) }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Không thể cập nhật trạng thái.") }
    finally { setBusy(false) }
  }
  if (!tenantId) return <div className="space-y-4"><Link href="/platform-admin/tenants" className="inline-flex items-center gap-1 text-sm text-teal-800 hover:underline"><ArrowLeft className="size-4"/>{viText("Tenant management")}</Link><Card><CardHeader><CardTitle>Chưa chọn doanh nghiệp</CardTitle><CardDescription>Hãy mở trang quản lý doanh nghiệp và chọn một hồ sơ.</CardDescription></CardHeader></Card></div>
  if (loading) return <div className="flex items-center gap-2 py-12 text-sm text-slate-500"><RefreshCw className="size-4 animate-spin"/>Đang tải hồ sơ doanh nghiệp…</div>
  if (error && !tenant) return <div className="space-y-4"><Link href="/platform-admin/tenants" className="inline-flex items-center gap-1 text-sm text-teal-800 hover:underline"><ArrowLeft className="size-4"/>Quản lý doanh nghiệp</Link><p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">{error}</p></div>
  if (!tenant) return null
  const metrics = [{ label:"Chiến dịch đang hoạt động", value:tenant.stats.activeCampaigns, note:"Chiến dịch đang trong thời gian chạy" },{ label:"Cộng tác viên", value:tenant.stats.totalResellers, note:"Đã được duyệt tham gia chiến dịch" },{ label:"Đơn đặt chỗ được ghi nhận", value:tenant.stats.attributedBookings, note:"Tổng số đơn có liên kết theo dõi" },{ label:"Lượt nhấp 30 ngày", value:tenant.stats.clicks30Days == null ? "Chưa có dữ liệu" : new Intl.NumberFormat("vi-VN").format(tenant.stats.clicks30Days), note:"API hiện chưa thu thập lượt nhấp" }]
  return <>
    <div className="flex flex-wrap items-end justify-between gap-3"><div><Link href="/platform-admin/tenants" className="inline-flex items-center gap-1 text-sm text-teal-800 hover:underline"><ArrowLeft className="size-4"/>{viText("Tenant management")}</Link><p className="mt-4 text-xs font-semibold uppercase tracking-[.15em] text-teal-800">HỒ SƠ DOANH NGHIỆP</p><h1 className="mt-1 text-3xl font-semibold tracking-tight">{tenant.businessName}</h1><p className="mt-1 text-sm text-slate-500">Thông tin doanh nghiệp, thương hiệu và hoạt động trên nền tảng.</p></div><div className="flex items-center gap-2"><Badge className={tenantStatusClass(tenant.status)}>{tenantStatusLabel(tenant.status)}</Badge>{tenant.status !== "PENDING" && <Button variant="outline" disabled={busy} onClick={()=>void changeStatus()}>{tenant.status==="ACTIVE"?<Pause className="size-4"/>:<Play className="size-4"/>}{busy?"Đang lưu…":tenant.status==="ACTIVE"?"Tạm ngưng doanh nghiệp":"Kích hoạt lại"}</Button>}</div></div>
    {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">{error}</p>}
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{metrics.map((metric)=><Card key={metric.label} className="border-slate-200/80 shadow-sm"><CardHeader className="pb-2"><CardDescription>{metric.label}</CardDescription><CardTitle className="text-3xl">{typeof metric.value==="number"?new Intl.NumberFormat("vi-VN").format(metric.value):metric.value}</CardTitle></CardHeader><CardContent className="text-xs text-slate-500">{metric.note}</CardContent></Card>)}</div>
    <div className="grid gap-4 xl:grid-cols-2"><Card className="border-slate-200/80 shadow-sm"><CardHeader><CardTitle>Thông tin doanh nghiệp</CardTitle><CardDescription>Thông tin hiện được lưu trên hệ thống.</CardDescription></CardHeader><CardContent><dl className="divide-y divide-slate-100">{[{label:"Mã doanh nghiệp",value:tenant.code},{label:"Mã định danh",value:tenant.id},{label:"Tên miền phụ",value:tenant.subdomain},{label:"Tên miền riêng",value:tenant.customDomain},{label:"Ngày tạo",value:formatAdminDate(tenant.createdAt)},{label:"Người liên hệ",value:tenant.contact?.name},{label:"Email chủ tài khoản",value:tenant.contact?.ownerEmail},{label:"Email liên hệ",value:tenant.contact?.email},{label:"Điện thoại",value:tenant.contact?.phone},{label:"Địa chỉ",value:tenant.contact?.address}].map((item)=><div key={item.label} className="grid grid-cols-[minmax(0,0.65fr)_minmax(0,1fr)] gap-3 py-3 text-sm sm:grid-cols-[150px_minmax(0,1fr)]"><dt className="text-slate-500">{item.label}</dt><dd className="break-all font-medium">{item.value || "—"}</dd></div>)}</dl></CardContent></Card>
      <Card className="border-slate-200/80 shadow-sm"><CardHeader><CardTitle>Thương hiệu doanh nghiệp</CardTitle><CardDescription>Màu sắc và logo được lấy từ cấu hình thương hiệu.</CardDescription></CardHeader><CardContent>{tenant.branding ? <><div className="flex items-center gap-3 rounded-xl border border-slate-100 bg-[#f8faf8] p-4">{tenant.branding.logoUrl ? <Image src={tenant.branding.logoUrl} alt="Logo doanh nghiệp" width={48} height={48} unoptimized className="size-12 rounded-xl object-cover"/> : <span className="flex size-12 items-center justify-center rounded-xl bg-teal-800 text-xl font-semibold text-white">{tenant.businessName.charAt(0)}</span>}<div><strong className="block">{tenant.businessName}</strong><small className="text-slate-500">{tenant.subdomain || tenant.customDomain || ""}</small></div></div><div className="mt-4 flex flex-wrap gap-4 text-sm">{[{label:"Màu chính",value:tenant.branding.primaryColor},{label:"Màu phụ",value:tenant.branding.secondaryColor}].map((item)=><div key={item.label} className="flex items-center gap-2"><i className="size-5 rounded-full border border-slate-200" style={{backgroundColor:item.value||"#e2e8f0"}}/><span>{item.label}: {item.value||"Chưa thiết lập"}</span></div>)}</div></> : <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-500">Doanh nghiệp chưa có dữ liệu thương hiệu.</p>}</CardContent></Card></div>
    <Card className="border-slate-200/80 shadow-sm"><CardHeader><CardTitle>{viText("Recent tenant activity")}</CardTitle><CardDescription>Các sự kiện được ghi nhận cho doanh nghiệp này.</CardDescription></CardHeader><CardContent><div className="overflow-x-auto"><table className="w-full min-w-[680px] text-left text-sm"><thead><tr className="border-b text-xs text-slate-500"><th className="pb-3 font-medium">Sự kiện</th><th className="pb-3 font-medium">Khu vực</th><th className="pb-3 font-medium">Kết quả</th><th className="pb-3 font-medium">Lý do</th><th className="pb-3 font-medium">Thời gian</th></tr></thead><tbody>{(logs?.content??[]).map((event)=><tr key={event.id} className="border-b last:border-0"><td className="py-3.5 font-medium">{eventLabel(event.eventType)}</td><td className="py-3.5 text-slate-600">{event.area}</td><td className="py-3.5"><Badge className={event.result==="SUCCESS"?"bg-emerald-50 text-emerald-800":"bg-amber-50 text-amber-900"}>{event.result==="SUCCESS"?"Thành công":event.result}</Badge></td><td className="max-w-64 py-3.5 text-slate-600">{event.reason||"—"}</td><td className="py-3.5 text-slate-600">{formatAdminDate(event.createdAt)}</td></tr>)}</tbody></table>{(logs?.content.length??0)===0&&<p className="py-8 text-center text-sm text-slate-500">Chưa có hoạt động được ghi nhận.</p>}</div></CardContent></Card>
  </>
}
