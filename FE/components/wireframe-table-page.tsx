"use client"

import Link from "next/link"
import { useEffect, useMemo, useState } from "react"
import { ArrowUpRight, Check, Copy, Search, Video } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { resellerCampaignCards, type WireframeTable } from "@/lib/wireframe-mocks"
import { useResellerCampaignMembership } from "@/lib/reseller-campaign-membership"
import { getDemoSession } from "@/lib/mock-auth"
import { resellerApi } from "@/lib/reseller-api"
import { viText } from "@/lib/ui-text"

const badgeStyles: Record<string, string> = {
  Active:"bg-emerald-50 text-emerald-800", Approved:"bg-emerald-50 text-emerald-800", Paid:"bg-sky-50 text-sky-800",
  Pending:"bg-amber-50 text-amber-900", "Pending review":"bg-amber-50 text-amber-900", Review:"bg-amber-50 text-amber-900",
  Rejected:"bg-red-50 text-red-800", Blocked:"bg-slate-100 text-slate-700", Draft:"bg-slate-100 text-slate-700",
}

export function WireframeTablePage({ config, hrefPrefix }: { config: WireframeTable; hrefPrefix: string }) {
  const [rows, setRows] = useState(config.rows)
  const [query, setQuery] = useState("")
  const [filters, setFilters] = useState<string[]>(config.filters?.map((filter)=>filter.values[0]) ?? [])
  const [feedback, setFeedback] = useState("")
  const [copied, setCopied] = useState("")
  const { memberships } = useResellerCampaignMembership(config.title === "My campaigns")
  useEffect(() => {
    const session = getDemoSession()
    if (config.title !== "Tracking links" || !session?.accessToken || session.role !== "reseller") return
    let active = true
    setRows([])
    resellerApi.trackingLinks().then((links) => {
      if (!active) return
      setRows(links.map((link) => [link.campaign, link.trackingUrl, String(link.clicks), String(link.conversions), link.created ? new Date(link.created).toLocaleDateString("vi-VN") : "—", "Copy link"]))
      setFeedback("")
    }).catch((error: unknown) => {
      if (active) setFeedback(error instanceof Error ? error.message : "Không tải được liên kết theo dõi.")
    })
    return () => { active = false }
  }, [config.title])
  const sourceRows = useMemo(() => config.title === "My campaigns"
    ? resellerCampaignCards.flatMap((campaign) => {
      const participation = memberships[campaign.name]
      return participation ? [[campaign.name, campaign.commission, participation.status, participation.joinedAt, participation.status === "Active" ? "View · Tracking link · Get content" : "View"]] : []
    })
    : rows, [config.title, memberships, rows])
  const filteredRows = useMemo(() => sourceRows.filter((row) => {
    const matchesQuery = row.join(" ").toLowerCase().includes(query.toLowerCase())
    const matchesFilters = (config.filters ?? []).every((filter,index) => {
      const value = filters[index]
      return !value || value === filter.values[0] || filter.column < 0 || (row[filter.column] ?? "").toLowerCase().includes(value.toLowerCase())
    })
    return matchesQuery && matchesFilters
  }), [config.filters, filters, query, sourceRows])

  function reviewRow(rowIndex: number, accepted: boolean) {
    const target = filteredRows[rowIndex]
    if (!target || config.statusColumn === undefined) return
    const currentIndex = rows.indexOf(target)
    const status = accepted ? "Approved" : config.title === "AI content review" ? "Changes requested" : "Rejected"
    setRows((current)=>current.map((row,index)=>index===currentIndex?row.map((cell,column)=>column===config.statusColumn?status:column===row.length-1?"Reviewed":cell):row))
    setFeedback(`${accepted?"Đã duyệt":"Đã lưu quyết định xét duyệt"}: ${target[0]}. Thay đổi này chỉ áp dụng trong bản xem trước.`)
  }

  async function copyValue(value: string) {
    try {
      await navigator.clipboard.writeText(value.startsWith("http")?value:`https://${value}`)
      setCopied(value)
      setFeedback("")
      window.setTimeout(()=>setCopied(""),1600)
    } catch {
      setFeedback("Trình duyệt hiện không cho phép truy cập vào bộ nhớ tạm.")
    }
  }

  function performDetailAction(action: string, row: string[]) {
    setFeedback(`Đã chọn thao tác ${viText(action)} cho ${row[0]}. Thay đổi chưa được lưu.`)
  }

  return <>
    <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-[.15em] text-teal-800">{viText(hrefPrefix==="/tenant"?"Tenant workspace":"Reseller Portal")}</p><h1 className="mt-1 text-3xl font-semibold tracking-tight">{viText(config.title)}</h1><p className="mt-1 max-w-3xl text-sm text-slate-500">{viText(config.description)}</p></div>{config.title==="Campaign management"&&<Link href="/tenant/campaign-create" className="inline-flex items-center gap-2 rounded-md bg-teal-800 px-4 py-2 text-sm font-medium text-white hover:bg-teal-900">{viText("Tạo chiến dịch")} <ArrowUpRight className="size-4"/></Link>}{config.title==="My campaigns"&&<Link href="/reseller/campaign-marketplace" className="inline-flex items-center gap-2 rounded-md bg-teal-800 px-4 py-2 text-sm font-medium text-white hover:bg-teal-900">{viText("Khám phá chiến dịch")} <ArrowUpRight className="size-4"/></Link>}</div>
    {config.metrics&&<div className={`grid gap-4 sm:grid-cols-2 ${config.metrics.length>3?"xl:grid-cols-4":"xl:grid-cols-3"}`}>{config.metrics.map((metric)=><Card key={metric.label} className="border-slate-200/80 shadow-sm"><CardHeader className="pb-2"><CardDescription>{viText(metric.label)}</CardDescription><CardTitle className="text-2xl">{metric.value}</CardTitle></CardHeader>{metric.note&&<CardContent className="text-xs text-slate-500">{viText(metric.note)}</CardContent>}</Card>)}</div>}
    {config.title==="Performance analytics"&&<Card className="border-slate-200/80 shadow-sm"><CardHeader className="flex flex-row items-center justify-between"><CardTitle>{viText("Lượt nhấp và chuyển đổi")}</CardTitle><select aria-label={viText("Analytics period")} value={filters[0]} onChange={event=>setFilters(current=>current.map((value,index)=>index===0?event.target.value:value))} className="h-9 rounded-md border border-input bg-background px-3 text-sm"><option>{viText("30 ngày qua")}</option></select></CardHeader><CardContent><div className="flex h-56 items-end gap-2 border-b border-slate-100 px-1 sm:gap-4">{[[40,20],[55,35],[47,27],[72,52],[64,44],[83,63],[67,47],[94,74],[76,56],[86,66],[71,51],[100,80]].map(([clicks,conversions],index)=><div key={index} className="flex h-full flex-1 items-end justify-center gap-1"><span className="w-2/5 rounded-t bg-teal-700" style={{height:`${clicks}%`}}/><span className="w-2/5 rounded-t bg-amber-400" style={{height:`${conversions}%`}}/></div>)}</div><div className="mt-3 flex justify-between text-[10px] text-slate-400"><span>{viText("Sep 15")}</span><span>{viText("Sep 22")}</span><span>{viText("Sep 29")}</span><span>{viText("Oct 6")}</span><span>{viText("Oct 13")}</span></div><div className="mt-3 flex gap-5 text-xs text-slate-500"><span className="flex items-center gap-2"><i className="size-2.5 rounded-sm bg-teal-700"/>{viText("Clicks")}</span><span className="flex items-center gap-2"><i className="size-2.5 rounded-sm bg-amber-400"/>{viText("Conversions")}</span></div></CardContent></Card>}
    <Card className="border-slate-200/80 shadow-sm"><CardHeader><CardTitle>{viText(config.title)}</CardTitle><CardDescription>{viText(config.description)}</CardDescription></CardHeader><CardContent className="space-y-4"><div className="flex flex-col gap-3 lg:flex-row"><div className="relative min-w-[220px] flex-1"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400"/><Input type="search" aria-label={viText(config.searchPlaceholder)} placeholder={viText(config.searchPlaceholder)} value={query} onChange={(event)=>setQuery(event.target.value)} className="pl-9"/></div>{config.filters?.filter((filter)=>config.title!=="Performance analytics"||filter.column>=0).map((filter,index)=><select key={filter.label} aria-label={viText(filter.label)} value={filters[index]} onChange={(event)=>setFilters((current)=>current.map((value,i)=>i===index?event.target.value:value))} className="h-9 rounded-md border border-input bg-background px-3 text-sm"><option disabled>{viText(filter.label)}</option>{filter.values.map((value)=><option key={value}>{viText(value)}</option>)}</select>)}</div>
    <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm"><thead><tr className="border-b text-xs text-slate-500">{config.columns.map((column)=><th key={column} className="pb-3 pr-3 font-medium">{viText(column)}</th>)}</tr></thead><tbody>{filteredRows.map((row,rowIndex)=><tr key={`${row[0]}-${rowIndex}`} className="border-b align-top last:border-0">{row.map((cell,columnIndex)=><td key={`${columnIndex}-${cell}`} className="py-3.5 pr-3 text-slate-700">{columnIndex===config.statusColumn||badgeStyles[cell]?<Badge className={badgeStyles[cell]??"bg-slate-100 text-slate-700"}>{viText(cell)}</Badge>:columnIndex===row.length-1&&config.action==="review"?cell.split(" · ").map((action)=><Button key={action} size="sm" variant={action==="Approve"?"default":"outline"} className="mr-1 mb-1" disabled={cell==="Reviewed"} onClick={()=>reviewRow(rowIndex,action==="Approve")}>{cell==="Reviewed"?<Check className="size-3.5"/>:null}{cell==="Reviewed"?"Đã xem xét":viText(action)}</Button>):columnIndex===row.length-1&&config.action==="copy"?<Button size="sm" variant="outline" onClick={()=>copyValue(row[1])}>{copied===row[1]?<Check className="size-3.5"/>:<Copy className="size-3.5"/>}{copied===row[1]?"Đã sao chép":"Sao chép liên kết"}</Button>:columnIndex===row.length-1&&config.action==="details"?config.title==="Resellers"?cell.split(" · ").map((action)=><Link key={action} className="mr-2 inline-flex items-center gap-1 text-sm font-medium text-teal-800 hover:underline" href={`/tenant/reseller-detail?reseller=${encodeURIComponent(row[0].split(" · ")[0])}`}>{viText(action)}<ArrowUpRight className="size-3.5"/></Link>):(config.title.toLowerCase().includes("campaign")||config.title==="My campaigns")?cell.split(" · ").map((action)=>action==="View"?<Link key={action} className="mr-2 inline-flex items-center gap-1 text-sm font-medium text-teal-800 hover:underline" href={`${hrefPrefix}/campaign-detail?campaign=${encodeURIComponent(row[0])}${config.title==="My campaigns"?"&from=my-campaigns":""}`}>{viText(action)}<ArrowUpRight className="size-3.5"/></Link>:config.title==="My campaigns"&&action==="Tracking link"?<Link key={action} className="mr-2 inline-flex items-center gap-1 text-sm font-medium text-teal-800 hover:underline" href="/reseller/tracking-links">{viText(action)}<ArrowUpRight className="size-3.5"/></Link>:config.title==="My campaigns"&&action==="Get content"?<Link key={action} className="mr-2 inline-flex items-center gap-1 text-sm font-medium text-teal-800 hover:underline" href={`/reseller/campaign-content?campaign=${encodeURIComponent(row[0])}`}><Video className="size-3.5"/>{viText(action)}</Link>:<Button key={action} size="sm" variant="outline" className="mr-1" onClick={()=>performDetailAction(action,row)}>{viText(action)}</Button>):cell.split(" · ").map((action)=><Button key={action} size="sm" variant="outline" className="mr-1" onClick={()=>performDetailAction(action,row)}>{viText(action)}</Button>):viText(cell)}</td>)}</tr>)}</tbody></table>{filteredRows.length===0&&<p className="py-10 text-center text-sm text-slate-500">{viText("Không có kết quả phù hợp với từ khóa và bộ lọc.")}</p>}</div><div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500"><span>Đang hiển thị {filteredRows.length} / {rows.length} bản ghi mẫu</span>{feedback&&<span role="status" className="text-emerald-800">{feedback}</span>}</div></CardContent></Card>
    {config.note&&<p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-900">{viText(config.note)}</p>}
  </>
}

