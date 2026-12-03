"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { merchantApi } from "@/lib/merchant/api"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { LoaderCircle, RefreshCw } from "lucide-react"

type Overview = { summary?: { totalCampaigns?: number; activeResellers?: number; totalClicks?: number; approvedConversions?: number; commissionTotals?: { currency: string; amount: number }[] }; networkPerformance?: { date: string; clicks?: number | null; bookings: number; conversions: number }[]; topCampaigns?: { campaignId: string; title: string; productTitle: string; conversions: number; totalClicks: number; commissionTotals: { currency: string; amount: number }[] }[]; recentActivity?: { type: string; partnerName: string; campaignTitle: string; status: string; occurredAt: string }[] }
const money = (items?: {currency:string;amount:number}[]) => items?.map((item) => new Intl.NumberFormat("vi-VN",{style:"currency",currency:item.currency}).format(item.amount)).join(" · ") || "—"

export default function DashboardPage() {
  const [data,setData]=useState<Overview|null>(null)
  const [loading,setLoading]=useState(true)
  const [error,setError]=useState("")
  const load=useCallback(async()=>{setLoading(true);setError("");try{setData(await merchantApi.dashboard() as Overview)}catch(cause){setError(cause instanceof Error?cause.message:"Không tải được tổng quan doanh nghiệp.")}finally{setLoading(false)}},[])
  // Initial data synchronization; load owns the loading and error states.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(()=>{void load()},[load])
  const summary=data?.summary
  const metrics=[["Tổng chiến dịch",summary?.totalCampaigns],["Cộng tác viên hoạt động",summary?.activeResellers],["Tổng lượt nhấp",summary?.totalClicks],["Chuyển đổi đã duyệt",summary?.approvedConversions],["Tổng hoa hồng",money(summary?.commissionTotals)]]
  return <main className="mx-auto w-full max-w-[1440px] space-y-6 p-4 sm:p-7">
    <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-[.15em] text-teal-800">Không gian doanh nghiệp</p><h1 className="mt-1 text-3xl font-semibold tracking-tight">Tổng quan</h1><p className="mt-1 text-sm text-slate-500">Số liệu doanh nghiệp được tải từ API merchant.</p></div><Button variant="outline" onClick={()=>void load()} disabled={loading}><RefreshCw className={loading?"size-4 animate-spin":"size-4"}/>Tải lại</Button></div>
    {error&&<p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
    {loading&&!data?<div className="flex justify-center p-16 text-slate-500"><LoaderCircle className="size-5 animate-spin"/></div>:data&&<>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">{metrics.map(([label,value])=><Card key={String(label)}><CardHeader className="pb-2"><CardDescription>{label}</CardDescription><CardTitle className="text-2xl">{value ?? "—"}</CardTitle></CardHeader></Card>)}</div>
      <div className="grid gap-5 xl:grid-cols-2"><Card><CardHeader><CardTitle>Chiến dịch nổi bật</CardTitle><CardDescription>Lượt nhấp và chuyển đổi đã ghi nhận</CardDescription></CardHeader><CardContent className="space-y-4">{data.topCampaigns?.length?data.topCampaigns.map((item)=><div key={item.campaignId} className="flex items-center justify-between gap-4 border-b pb-3 last:border-0"><div className="min-w-0"><p className="truncate font-medium">{item.title}</p><p className="text-sm text-slate-500">{item.productTitle} · {item.totalClicks} lượt nhấp · {item.conversions} chuyển đổi</p></div><span className="shrink-0 text-sm font-semibold">{money(item.commissionTotals)}</span></div>):<p className="text-sm text-slate-500">Chưa có chiến dịch.</p>}<Link className="text-sm font-medium text-teal-800 hover:underline" href="/tenant/campaigns">Quản lý chiến dịch →</Link></CardContent></Card>
      <Card><CardHeader><CardTitle>Hoạt động gần đây</CardTitle><CardDescription>Cập nhật mới nhất trong mạng lưới</CardDescription></CardHeader><CardContent className="space-y-3">{data.recentActivity?.length?data.recentActivity.map((item,index)=><div key={index} className="flex justify-between gap-3 border-b pb-3 last:border-0"><div><p className="font-medium">{item.type}</p><p className="text-sm text-slate-500">{item.partnerName} · {item.campaignTitle}</p></div><span className="text-xs text-slate-500">{item.status}</span></div>):<p className="text-sm text-slate-500">Chưa có hoạt động gần đây.</p>}</CardContent></Card></div>
      <Card><CardHeader><CardTitle>Hiệu quả theo ngày</CardTitle><CardDescription>{data.networkPerformance?.length ? "Dữ liệu lượt nhấp, booking và chuyển đổi từ API." : "BE chưa trả về dữ liệu hiệu quả trong khoảng thời gian này."}</CardDescription></CardHeader><CardContent className="overflow-x-auto"><table className="w-full min-w-[560px] text-sm"><thead><tr className="border-b text-left text-slate-500"><th className="py-2">Ngày</th><th>Lượt nhấp</th><th>Booking</th><th>Chuyển đổi</th></tr></thead><tbody>{data.networkPerformance?.map((point)=><tr key={point.date} className="border-b last:border-0"><td className="py-3">{point.date}</td><td>{point.clicks ?? "—"}</td><td>{point.bookings}</td><td>{point.conversions}</td></tr>)}</tbody></table></CardContent></Card>
    </>}
  </main>
}
