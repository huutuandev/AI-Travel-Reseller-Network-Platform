"use client"

import Link from "next/link"
import { useCallback, useEffect, useState } from "react"
import { Search, RefreshCw } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { AdminPage, AdminTenant, formatAdminDate, platformAdminApi, tenantStatusClass, tenantStatusLabel } from "@/lib/platform-admin-api"
import { viText } from "@/lib/ui-text"

const statuses = [{ value:"", label:"Tất cả trạng thái" },{ value:"ACTIVE", label:"Đang hoạt động" },{ value:"PENDING", label:"Chờ xử lý" },{ value:"SUSPENDED", label:"Đã tạm ngưng" }]

export default function TenantManagementPage() {
  const [pageData, setPageData] = useState<AdminPage<AdminTenant> | null>(null)
  const [query, setQuery] = useState(""); const [status, setStatus] = useState(""); const [page, setPage] = useState(0)
  const [loading, setLoading] = useState(true); const [busyId, setBusyId] = useState(""); const [error, setError] = useState("")
  const load = useCallback(async () => {
    setLoading(true); setError("")
    try { setPageData(await platformAdminApi.tenants({ page, size: 10, search: query.trim(), status })) }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Không thể tải danh sách doanh nghiệp.") }
    finally { setLoading(false) }
  }, [page, query, status])
  useEffect(() => { void Promise.resolve().then(load) }, [load])
  async function changeStatus(tenant: AdminTenant) {
    const suspend = tenant.status === "ACTIVE"
    const reason = suspend ? window.prompt("Nhập lý do tạm ngưng doanh nghiệp:") : null
    if (suspend && !reason?.trim()) return
    if (!suspend && !window.confirm(`Kích hoạt lại ${tenant.businessName}?`)) return
    setBusyId(tenant.id); setError("")
    try { await platformAdminApi.updateTenantStatus(tenant.id, { status: suspend ? "SUSPENDED" : "ACTIVE", reason: reason?.trim() || null, version: tenant.version }); await load() }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Không thể cập nhật trạng thái.") }
    finally { setBusyId("") }
  }
  const tenants = pageData?.content ?? []
  return <>
    <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-[.15em] text-teal-800">{viText("Platform operations")}</p><h1 className="mt-1 text-3xl font-semibold tracking-tight">{viText("Tenant management")}</h1><p className="mt-1 text-sm text-slate-500">{viText("Review businesses using the shared platform and manage account status.")}</p></div><Badge variant="outline" className="bg-white px-3 py-1.5">{loading ? "…" : `${new Intl.NumberFormat("vi-VN").format(pageData?.totalElements ?? 0)} doanh nghiệp`}</Badge></div>
    {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">{error}</p>}
    <Card className="border-slate-200/80 shadow-sm"><CardContent className="space-y-4"><div className="flex flex-col gap-3 sm:flex-row"><div className="relative flex-1"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400"/><Input type="search" aria-label="Tìm doanh nghiệp" placeholder="Tìm tên, mã hoặc tên miền phụ" value={query} onChange={(event)=>{setQuery(event.target.value);setPage(0)}} className="pl-9"/></div><select aria-label="Lọc theo trạng thái" value={status} onChange={(event)=>{setStatus(event.target.value);setPage(0)}} className="h-9 rounded-md border border-input bg-background px-3 text-sm">{statuses.map((item)=><option key={item.value} value={item.value}>{item.label}</option>)}</select><Button variant="outline" onClick={()=>void load()} disabled={loading} aria-label="Làm mới"><RefreshCw className={`size-4 ${loading?"animate-spin":""}`}/></Button></div>
      <div className="overflow-x-auto"><table className="w-full min-w-[800px] text-left text-sm"><thead><tr className="border-b text-xs text-slate-500"><th className="pb-3 font-medium">{viText("Business")}</th><th className="pb-3 font-medium">{viText("Tenant ID / subdomain")}</th><th className="pb-3 font-medium">{viText("Status")}</th><th className="pb-3 font-medium">{viText("Created")}</th><th className="pb-3 font-medium">{viText("Actions")}</th></tr></thead><tbody>{tenants.map((tenant)=><tr key={tenant.id} className="border-b last:border-0"><td className="py-3.5"><strong className="block font-medium">{tenant.businessName}</strong><span className="text-xs text-slate-500">{tenant.description || "—"}</span></td><td className="py-3.5"><span className="block font-mono text-xs">{tenant.code}</span><span className="text-xs text-slate-500">{tenant.subdomain || tenant.customDomain || "—"}</span></td><td className="py-3.5"><Badge className={tenantStatusClass(tenant.status)}>{tenantStatusLabel(tenant.status)}</Badge></td><td className="py-3.5 text-slate-600">{formatAdminDate(tenant.createdAt)}</td><td className="py-3.5"><div className="flex items-center gap-3"><Link href={`/platform-admin/tenant-detail?tenant=${encodeURIComponent(tenant.id)}`} className="text-sm font-medium text-teal-800 hover:underline">{viText("View details")}</Link>{tenant.status !== "PENDING" && <Button size="sm" variant="outline" disabled={busyId===tenant.id} onClick={()=>void changeStatus(tenant)}>{busyId===tenant.id?"Đang lưu…":tenant.status==="ACTIVE"?"Tạm ngưng":"Kích hoạt lại"}</Button>}</div></td></tr>)}</tbody></table>{!loading && tenants.length===0 && <p className="py-8 text-center text-sm text-slate-500">Không tìm thấy doanh nghiệp phù hợp.</p>}</div>
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-slate-500"><span>Đang hiển thị {tenants.length} / {pageData?.totalElements ?? 0} doanh nghiệp</span><div className="flex items-center gap-3"><Button variant="outline" size="sm" disabled={loading||page<=0} onClick={()=>setPage((current)=>Math.max(0,current-1))}>Trước</Button><span>Trang {(pageData?.number ?? page)+1} / {Math.max(1,pageData?.totalPages ?? 1)}</span><Button variant="outline" size="sm" disabled={loading||page+1>=(pageData?.totalPages ?? 1)} onClick={()=>setPage((current)=>current+1)}>Sau</Button></div></div>
    </CardContent></Card>
  </>
}
