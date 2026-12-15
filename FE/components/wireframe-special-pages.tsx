"use client"

import { ProductMarketingVideo } from "@/components/product-marketing-video"

import { viText } from "@/lib/ui-text"
import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import Image from "next/image"
import { ArrowRight, BadgeCheck, BellRing, Check, ChevronLeft, ChevronRight, CircleDollarSign, Clapperboard, Copy, Eye, FileText, Heart, Library, Link2, MapPin, MessageCircle, PackagePlus, Pause, Play, Plus, Share2, Sparkles, Tag, Trash2, Video, X } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { resellerCampaignCards, publishedAiAssets, tenantTables } from "@/lib/wireframe-mocks"
import { storefrontJourneys } from "@/lib/storefront-data"
import { useResellerCampaignMembership } from "@/lib/reseller-campaign-membership"
import { getBackendAccessToken } from "@/lib/backend-api"
import { resolveProductImageUrl } from "@/lib/merchant/api"
import { TIKTOK_OAUTH_RETURN_KEY } from "@/lib/tiktok-oauth"
import { displayStatus, formatCommission, resellerApi, type BackendApplication, type BackendCampaign, type BackendSavedTikTokVideo, type BackendTikTokVideo, type BackendTikTokVideos } from "@/lib/reseller-api"
import { useBackendResellerSession } from "@/lib/use-backend-reseller-session"

const inputClass = "h-10 rounded-md border border-input bg-background px-3 text-sm"
const fieldLabelClass = "text-sm font-medium"

function PageHeading({ eyebrow, title, description }: { eyebrow: string; title: string; description: string }) {
  return <div><p className="text-xs font-semibold uppercase tracking-[.15em] text-teal-800">{viText(eyebrow)}</p><h1 className="mt-1 text-3xl font-semibold tracking-tight">{viText(title)}</h1><p className="mt-1 text-sm text-slate-500">{viText(description)}</p></div>
}

function SocialPlatformLogo({ platform, className = "size-5" }: { platform: "TikTok" | "Facebook"; className?: string }) {
  if (platform === "Facebook") return <svg aria-label={viText("Facebook")} role="img" viewBox="0 0 24 24" className={className}><path fill="#1877F2" d="M24 12c0-6.627-5.373-12-12-12S0 5.373 0 12c0 5.99 4.388 10.954 10.125 11.854V15.47H7.078V12h3.047V9.356c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.234 2.686.234v2.953h-1.513c-1.491 0-1.956.925-1.956 1.874V12h3.328l-.532 3.47h-2.796v8.384C19.612 22.954 24 17.99 24 12"/></svg>
  const mark = "M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.03 2.6 1.6 4.07 1.79v4.08c-1.38-.05-2.76-.33-4.04-.88-.56-.25-1.1-.55-1.62-.89-.01 2.75.01 5.5-.02 8.24-.07 1.32-.51 2.63-1.28 3.71-1.24 1.81-3.39 2.99-5.59 3.02-1.35.08-2.69-.29-3.81-.99-1.86-1.16-2.9-3.38-2.63-5.57.21-2.07 1.58-3.99 3.48-4.84 1.08-.49 2.29-.7 3.47-.5.01 1.5-.04 3-.04 4.5-1-.32-2.18-.23-3.03.39-.62.43-1.08 1.11-1.19 1.86-.1.68.08 1.41.53 1.93.74.88 2.13 1.14 3.14.6.93-.49 1.47-1.53 1.47-2.57.05-4.41.03-8.81.03-13.22z"
  return <svg aria-label={viText("TikTok")} role="img" viewBox="0 0 24 24" className={className}><path fill="#25F4EE" d={mark} transform="translate(-.55 .3)"/><path fill="#FE2C55" d={mark} transform="translate(.45 -.2)"/><path fill="currentColor" d={mark}/></svg>
}

type SocialPlatform = "TikTok" | "Facebook"
type SocialPostEntry = { id: string; url: string; views: number | null; likes: number | null; comments?: number | null; shares?: number | null; error: string; registeredStatus?: string; campaignApplicationId?: string; socialAccountId?: string }
type ListedTikTokVideo = BackendTikTokVideo & { campaignApplicationId?: string; socialAccountId?: string }

function tiktokVideoId(rawUrl: string): string | null {
  try {
    const url = new URL(rawUrl.trim())
    const host = url.hostname.toLowerCase()
    if (url.protocol !== "https:" || (host !== "tiktok.com" && !host.endsWith(".tiktok.com"))) return null
    return url.pathname.match(/^\/@[^/]+\/video\/(\d+)(?:\/|$)/)?.[1] ?? null
  } catch {
    return null
  }
}

function CampaignCreate() {
  const [feedback, setFeedback] = useState("")
  const [status, setStatus] = useState("Draft")
  return <>
    <PageHeading eyebrow="Campaign management" title={viText("Create campaign")} description="Set the offer, commission and participation terms for your partner network."/>
    <form className="space-y-5" onSubmit={(event)=>{event.preventDefault();const submitter=(event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement|null;setFeedback(`Đã lưu chiến dịch ở trạng thái ${viText((submitter?.value||status).toLowerCase())} trong bản xem trước. Thông tin chưa được gửi hoặc lưu.`)}}>
      <Card className="border-slate-200/80 shadow-sm"><CardHeader><CardTitle>{viText("Campaign details")}</CardTitle></CardHeader><CardContent className="grid gap-4 sm:grid-cols-2"><div className="space-y-2 sm:col-span-2"><Label className={fieldLabelClass} htmlFor="campaign-name">{viText("Campaign name *")}</Label><Input id="campaign-name" name="campaignName" placeholder={viText("e.g. Ha Long Bay Weekend Escape")} required/></div><div className="space-y-2 sm:col-span-2"><Label className={fieldLabelClass} htmlFor="campaign-product">{viText("Travel product *")}</Label><select id="campaign-product" name="product" required className={inputClass+" w-full"}><option value="">{viText("Select a product")}</option><option>{viText("Ha Long Bay cruise")}</option><option>{viText("Hoi An stay")}</option><option>{viText("Phu Quoc beach stay")}</option></select></div><div className="space-y-2 sm:col-span-2"><Label className={fieldLabelClass} htmlFor="campaign-description">{viText("Description *")}</Label><Textarea id="campaign-description" name="description" rows={4} placeholder={viText("Describe the experience, highlights and intended traveler.")} required/></div></CardContent></Card>
      <Card className="border-slate-200/80 shadow-sm"><CardHeader><CardTitle>Hoa hồng và lịch trình</CardTitle></CardHeader><CardContent className="grid gap-4 sm:grid-cols-2"><div className="space-y-2"><Label className={fieldLabelClass} htmlFor="commission-type">{viText("Commission type")}</Label><select id="commission-type" className={inputClass+" w-full"}><option>{viText("Percentage")}</option><option>{viText("Fixed amount per booking")}</option></select></div><div className="space-y-2"><Label className={fieldLabelClass} htmlFor="commission-value">{viText("Commission value *")}</Label><Input id="commission-value" type="number" min="0" step="0.01" defaultValue="12" required/></div><div className="space-y-2"><Label className={fieldLabelClass} htmlFor="campaign-start">{viText("Start date *")}</Label><Input id="campaign-start" type="date" defaultValue="2026-10-01" required/></div><div className="space-y-2"><Label className={fieldLabelClass} htmlFor="campaign-end">{viText("End date *")}</Label><Input id="campaign-end" type="date" defaultValue="2026-12-31" required/></div><div className="space-y-2 sm:col-span-2"><Label className={fieldLabelClass} htmlFor="campaign-status">{viText("Initial status")}</Label><select id="campaign-status" value={status} onChange={(event)=>setStatus(event.target.value)} className={inputClass+" w-full sm:max-w-xs"}><option>{viText("Draft")}</option><option>{viText("Active")}</option></select></div></CardContent></Card>
      <Card className="border-slate-200/80 shadow-sm"><CardHeader><CardTitle>{viText("Participation terms")}</CardTitle><CardDescription>{viText("Set expectations for eligible bookings and campaign participation.")}</CardDescription></CardHeader><CardContent><div className="space-y-2"><Label className={fieldLabelClass} htmlFor="campaign-terms">{viText("Campaign terms *")}</Label><Textarea id="campaign-terms" name="terms" rows={5} placeholder={viText("Eligible bookings, cancellation policy, exclusions and booking window.")} required/></div></CardContent></Card>
      <div className="flex flex-wrap items-center gap-3"><Button type="submit" name="submitStatus" value="Draft" variant="outline">{viText("Save draft")}</Button><Button type="submit" name="submitStatus" value="Active" className="bg-teal-800 hover:bg-teal-900">{viText("Publish campaign")}</Button>{feedback&&<p role="status" className="text-sm text-emerald-800">{feedback}</p>}</div>
    </form><p className="text-xs text-slate-400">{viText("Static campaign editor. Form validation is local; no offer is published or stored.")}</p>
  </>
}

function CampaignDetail({ campaignName }: { campaignName?: string }) {
  const campaignRows = tenantTables.campaigns.rows
  const row = campaignRows.find((campaign) => campaign[0] === campaignName) ?? campaignRows[0]
  const journey = storefrontJourneys.find((item) => item.title === row[0]) ?? storefrontJourneys[0]
  const [activeOverride,setActiveOverride]=useState<{ campaign: string; active: boolean } | null>(null)
  const [feedback,setFeedback]=useState("")
  const active = activeOverride?.campaign === row[0] ? activeOverride.active : row[5] === "Active"
  return <>
    <div className="flex flex-wrap items-start justify-between gap-3"><div><Link href="/tenant/campaigns" className="mb-3 inline-flex items-center gap-1.5 text-sm font-medium text-teal-800 hover:underline"><ArrowRight className="size-4 rotate-180"/>{viText("Back to campaigns")}</Link><PageHeading eyebrow="Campaign details" title={row[0]} description="Campaign offer, schedule and partner performance."/></div><Button variant="outline" onClick={()=>{setActiveOverride({ campaign: row[0], active: !active });setFeedback(`Đã ${active?"tạm dừng":"kích hoạt"} chiến dịch trong bản xem trước.`)}}>{active?<Pause className="size-4"/>:<Play className="size-4"/>}{viText(active?"Pause campaign":"Resume campaign")}</Button></div>
    {feedback&&<p role="status" className="text-sm text-emerald-800">{feedback} Dữ liệu máy chủ không bị thay đổi.</p>}
    <div className="relative mb-5 min-h-52 overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 sm:min-h-64"><Image src={journey.image} alt={journey.short} fill priority sizes="(max-width: 1024px) 100vw, 75vw" className="object-cover"/><div className="absolute inset-0 bg-gradient-to-r from-slate-950/75 via-slate-950/35 to-transparent"/><div className="absolute inset-y-0 left-0 flex max-w-2xl flex-col justify-end p-5 text-white sm:p-8"><span className="mb-2 text-xs font-semibold uppercase tracking-[.16em] text-white/80">{journey.short} · Vietnam</span><p className="text-2xl font-semibold tracking-tight sm:text-3xl">{journey.feature}</p><p className="mt-2 max-w-xl text-sm leading-6 text-white/85">{journey.description}</p></div><Badge className="absolute right-4 top-4 bg-white/95 text-emerald-900">{active?"Active":"Paused"}</Badge></div>
    <div className="grid gap-4 lg:grid-cols-3"><Card className="border-slate-200/80 shadow-sm lg:col-span-2"><CardHeader><CardTitle>{viText("Offer details")}</CardTitle><CardDescription>{viText("Terms and schedule shared with participating resellers.")}</CardDescription></CardHeader><CardContent className="grid gap-4 sm:grid-cols-2"><Detail label="Travel product" value={row[1]}/><Detail label="Commission" value={`${row[2]} per confirmed booking`}/><Detail label="Campaign starts" value={row[3]}/><Detail label="Campaign ends" value={row[4]}/><Detail label="Status" value={active?"Active":"Paused"}/><Detail label="Experience" value={`${journey.nights.toLowerCase()} · ${journey.type.toLowerCase()}`}/><div className="sm:col-span-2"><Detail label="Campaign description" value={journey.description}/></div></CardContent></Card><Card className="border-slate-200/80 shadow-sm"><CardHeader><CardTitle>{viText("Participation terms")}</CardTitle><CardDescription>{viText("Partner guidance")}</CardDescription></CardHeader><CardContent className="space-y-3 text-sm leading-6 text-slate-600"><p>{viText("Commission applies to completed bookings attributed to an active partner tracking link.")}</p><p>{viText("Cancelled bookings are not eligible. Partner content must accurately describe the experience and its inclusions.")}</p><Badge className={active?"bg-emerald-50 text-emerald-800":"bg-slate-100 text-slate-700"}>{active?"Active campaign":"Paused campaign"}</Badge></CardContent></Card></div>
    <div className="grid gap-4 sm:grid-cols-3">{[{label:"Partner clicks",value:journey.key==="halong"?"6,208":journey.key==="hoian"?"4,916":"3,102"},{label:"Attributed bookings",value:journey.key==="halong"?"188":journey.key==="hoian"?"142":"97"},{label:"Conversion rate",value:journey.key==="halong"?"3.03%":journey.key==="hoian"?"2.89%":"3.13%"}].map(item=><Card key={item.label} className="border-slate-200/80 shadow-sm"><CardHeader className="pb-2"><CardDescription>{item.label}</CardDescription><CardTitle className="text-2xl">{item.value}</CardTitle></CardHeader></Card>)}</div>
    <Card className="border-slate-200/80 shadow-sm"><CardHeader><CardTitle>{viText("Participating resellers")}</CardTitle><CardDescription>{viText("Sample partner activity for this campaign.")}</CardDescription></CardHeader><CardContent><SimpleTable columns={["Reseller","Clicks","Conversions","Commission","Status"]} rows={[["Mia Nguyen","2,840","74","$2,612","Active"],["Coastline Journeys","1,920","58","$1,942","Active"],["Alex Kim","1,448","56","$1,784","Active"]]}/></CardContent></Card>
  </>
}

function Detail({label,value}:{label:string;value:string}) { return <div><p className="text-xs text-slate-500">{viText(label)}</p><p className="mt-1 text-sm font-medium">{viText(value)}</p></div> }
function SimpleTable({columns,rows}:{columns:string[];rows:string[][]}) { return <div className="overflow-x-auto"><table className="w-full min-w-[600px] text-left text-sm"><thead><tr className="border-b text-xs text-slate-500">{columns.map(column=><th key={column} className="pb-3 font-medium">{viText(column)}</th>)}</tr></thead><tbody>{rows.map((row,index)=><tr key={index} className="border-b last:border-0">{row.map((cell,col)=><td key={col} className="py-3 text-slate-700">{col===row.length-1&&["Active","Pending","Approved","Rejected"].includes(cell)?<Badge className={cell==="Active"||cell==="Approved"?"bg-emerald-50 text-emerald-800":"bg-amber-50 text-amber-900"}>{viText(cell)}</Badge>:viText(cell)}</td>)}</tr>)}</tbody></table></div> }

function TenantAiContent() {
  const [output,setOutput]=useState("")
  const [feedback,setFeedback]=useState("")
  const [product,setProduct]=useState("Ha Long Bay cruise")
  const [campaign,setCampaign]=useState("Ha Long Bay Weekend Escape")
  const [contentType,setContentType]=useState("Social media caption")
  const [language,setLanguage]=useState("English")
  const [tone,setTone]=useState("Warm and inspiring")
  const [contentItems,setContentItems]=useState<{copy:string;status:"Draft"|"Published"}[]>([])
  function generate() { const copy=language==="Vietnamese"?"Thức dậy giữa làn nước xanh ngọc và những núi đá vôi kỳ vĩ của vịnh Hạ Long.":`Drift through emerald waters and wake up beside the limestone peaks of Ha Long Bay. Discover ${product.toLowerCase()} with ${campaign}.`; setOutput(`${copy}\n\n${tone} · ${contentType}`);setFeedback("Sample content generated locally. Review it before publishing.") }
  async function copy() { try { await navigator.clipboard.writeText(output);setFeedback("Content copied to clipboard.") } catch { setFeedback("Clipboard access is unavailable in this browser context.") } }
  return <><PageHeading eyebrow="AI-assisted marketing" title={viText("AI Content")} description="Start with a product and campaign you manage. Edit the copy before saving or publishing."/><div className="grid gap-4 xl:grid-cols-2"><Card className="border-slate-200/80 shadow-sm"><CardHeader><CardTitle>{viText("Content brief")}</CardTitle><CardDescription>{viText("Use the selected product, language and tone to draft sample copy.")}</CardDescription></CardHeader><CardContent className="space-y-4"><Pick label="Travel product" value={product} setValue={setProduct} options={["Ha Long Bay cruise","Hoi An stay","Phu Quoc beach stay"]}/><Pick label="Campaign" value={campaign} setValue={setCampaign} options={["Ha Long Bay Weekend Escape","Hoi An Lantern Season","Phu Quoc Island Escape"]}/><Pick label="Content type" value={contentType} setValue={setContentType} options={["Social media caption","Promotional description","Hashtag suggestions","Call to action","Video script"]}/><Pick label="Language" value={language} setValue={setLanguage} options={["English","Vietnamese"]}/><Pick label="Tone" value={tone} setValue={setTone} options={["Warm and inspiring","Premium and refined","Playful and adventurous"]}/><Button onClick={generate} className="w-full bg-teal-800 hover:bg-teal-900"><Sparkles className="size-4"/>{viText("Generate Content")}</Button></CardContent></Card>
    <Card className="border-slate-200/80 shadow-sm"><CardHeader><CardTitle>{viText("Content preview")}</CardTitle><CardDescription>{viText("Generated text remains editable in this browser.")}</CardDescription></CardHeader><CardContent className="space-y-3"><Label htmlFor="tenant-ai-output">{viText("Generated copy")}</Label><Textarea id="tenant-ai-output" value={output} onChange={event=>setOutput(event.target.value)} placeholder={viText("Your generated sample will appear here.")} rows={10}/><div className="flex flex-wrap gap-2"><Button variant="outline" disabled={!output} onClick={copy}>{feedback.startsWith("Content copied")?<Check className="size-4"/>:<Copy className="size-4"/>}Sao chép</Button><Button variant="outline" disabled={!output} onClick={()=>{setContentItems(items=>[{copy:output,status:"Draft"},...items]);setFeedback("Draft saved in this page preview only.")}}>{viText("Save draft")}</Button><Button disabled={!output} className="bg-teal-800 hover:bg-teal-900" onClick={()=>{setContentItems(items=>[{copy:output,status:"Published"},...items]);setFeedback("Published to the sample reseller library in this preview only.")}}>{viText("Publish to resellers")}</Button></div>{feedback&&<p role="status" className="text-sm text-emerald-800">{feedback}</p>}</CardContent></Card></div><Card className="border-slate-200/80 shadow-sm"><CardHeader><CardTitle>{viText("Campaign content")}</CardTitle><CardDescription>{viText("Drafts and published assets from this browser.")}</CardDescription></CardHeader><CardContent className="space-y-3">{contentItems.length===0?<p className="text-sm text-slate-500">{viText("Your generated drafts will appear here during this preview.")}</p>:contentItems.map((item,index)=><div key={`${item.status}-${index}`} className="flex items-start justify-between gap-3 rounded-lg border p-3"><p className="text-sm leading-6 text-slate-700">{item.copy}</p><Badge className={item.status==="Published"?"bg-emerald-50 text-emerald-800":"bg-slate-100 text-slate-700"}>{viText(item.status)}</Badge></div>)}</CardContent></Card></>
}

function Pick({label,value,setValue,options}:{label:string;value:string;setValue:(value:string)=>void;options:string[]}) { return <div className="space-y-2"><Label>{viText(label)}</Label><select aria-label={viText(label)} className={inputClass+" w-full"} value={value} onChange={event=>setValue(event.target.value)}>{options.map(option=><option key={option}>{viText(option)}</option>)}</select></div> }

function TenantSettings() {
  const [business,setBusiness]=useState("Lantern & Tide Travel")
  const [primary,setPrimary]=useState("#164c52")
  const [secondary,setSecondary]=useState("#b84932")
  const [feedback,setFeedback]=useState("")
  return <><PageHeading eyebrow="Tenant workspace" title={viText("Brand settings")} description="Configure the white-label identity and partner-facing email preview."/><form onSubmit={event=>{event.preventDefault();setFeedback("Brand settings preview updated in this session only.")}} className="space-y-5"><Card className="border-slate-200/80 shadow-sm"><CardHeader><CardTitle>{viText("White label identity")}</CardTitle><CardDescription>{viText("Sample storefront branding for your reseller network.")}</CardDescription></CardHeader><CardContent className="grid gap-4 sm:grid-cols-2"><div className="space-y-2"><Label htmlFor="business-name">{viText("Business name")}</Label><Input id="business-name" value={business} onChange={event=>setBusiness(event.target.value)}/></div><div className="space-y-2"><Label htmlFor="brand-logo">{viText("Logo preview")}</Label><Input id="brand-logo" type="file" accept="image/*"/><span className="text-xs text-slate-500">{viText("Local preview only; file is not uploaded.")}</span></div><div className="space-y-2"><Label htmlFor="primary-color">{viText("Primary color")}</Label><Input id="primary-color" type="color" value={primary} onChange={event=>setPrimary(event.target.value)} className="h-10 w-full p-1"/></div><div className="space-y-2"><Label htmlFor="secondary-color">{viText("Secondary color")}</Label><Input id="secondary-color" type="color" value={secondary} onChange={event=>setSecondary(event.target.value)} className="h-10 w-full p-1"/></div><div className="space-y-2"><Label htmlFor="subdomain-preview">{viText("Subdomain preview")}</Label><Input id="subdomain-preview" defaultValue="lantern-tide.aitravel.example"/></div><div className="space-y-2"><Label htmlFor="custom-domain">{viText("Custom domain")}</Label><Input id="custom-domain" placeholder={viText("partners.yourdomain.com")}/><span className="text-xs text-slate-500">{viText("Custom domain routing is not enabled in this preview.")}</span></div></CardContent></Card><Card className="border-slate-200/80 shadow-sm"><CardHeader><CardTitle>{viText("Partner email preview")}</CardTitle></CardHeader><CardContent><div className="rounded-xl border bg-white p-5"><div className="mb-5 h-2 w-28 rounded" style={{backgroundColor:primary}}/><h3 className="text-lg font-semibold">{viText("A new journey is ready to share")}</h3><p className="mt-2 text-sm leading-6 text-slate-600">Explore a campaign from {business} and share it with the travelers who trust your recommendations.</p><span className="mt-4 inline-flex rounded-md px-4 py-2 text-sm font-medium text-white" style={{backgroundColor:secondary}}>{viText("Explore campaign")}</span></div></CardContent></Card><div className="flex items-center gap-3"><Button type="submit" className="bg-teal-800 hover:bg-teal-900">{viText("Save changes")}</Button>{feedback&&<p role="status" className="text-sm text-emerald-800">{feedback}</p>}</div></form></>
}

const RESELLER_DESTINATION_LABELS: Record<string, string> = {
  HA_LONG: "Ha Long Bay",
  HALONG: "Ha Long Bay",
  HOI_AN: "Hoi An",
  HOIAN: "Hoi An",
  PHU_QUOC: "Phu Quoc",
  PHUQUOC: "Phu Quoc",
  DA_NANG: "Đà Nẵng",
  DANANG: "Đà Nẵng",
  HUE: "Huế",
  NHA_TRANG: "Nha Trang",
  DA_LAT: "Đà Lạt",
  SAPA: "Sa Pa",
  HA_NOI: "Hà Nội",
  HO_CHI_MINH: "TP. Hồ Chí Minh",
  QUY_NHON: "Quy Nhơn",
  NINH_BINH: "Ninh Bình",
}

function resolveCampaignDestination(destinationCode?: string | null, title?: string | null, fallback?: string): string {
  if (destinationCode && destinationCode.trim()) {
    const key = destinationCode.trim().toUpperCase().replace(/[\s-]+/g, "_")
    if (RESELLER_DESTINATION_LABELS[key]) return RESELLER_DESTINATION_LABELS[key]
    return destinationCode.trim()
  }
  const lower = (title ?? "").toLowerCase()
  if (lower.includes("phú quốc") || lower.includes("phu quoc")) return "Phu Quoc"
  if (lower.includes("hội an") || lower.includes("hoi an")) return "Hoi An"
  if (lower.includes("hạ long") || lower.includes("ha long")) return "Ha Long Bay"
  return fallback ?? "Vietnam"
}

function fallbackCoverForDestination(destination: string): string {
  if (destination === "Phu Quoc") return "/images/phu-quoc-photo.jpg"
  if (destination === "Hoi An") return "/images/hoi-an-photo.jpg"
  return "/images/halong-bay-photo.jpg"
}

function isUsableRealImageUrl(raw: string | null | undefined): boolean {
  const value = String(raw ?? "").trim()
  if (!value) return false
  if (value.startsWith("/api/v1/public/product-images/") || value.startsWith("/api/backend/")) return true
  try {
    const parsed = new URL(value)
    const host = parsed.hostname.toLowerCase()
    if (host === "example.com" || host.endsWith(".example.com") || host === "example.test" || host.endsWith(".example.test")) {
      return false
    }
    return parsed.protocol === "https:" || parsed.protocol === "http:"
  } catch {
    return false
  }
}

function formatDestinationBanner(destination: string): string {
  return destination.toLowerCase() === "vietnam" ? "Vietnam" : `${destination}, Vietnam`
}

function Marketplace() {
  const [query, setQuery] = useState("")
  const [category, setCategory] = useState("All categories")
  const [destination, setDestination] = useState("All destinations")
  const [commission, setCommission] = useState("Any commission")
  const [participationFilter, setParticipationFilter] = useState("All participation")
  const [feedback, setFeedback] = useState("")
  const [apiError, setApiError] = useState("")
  const backendMode = useBackendResellerSession()
  const [apiLoaded, setApiLoaded] = useState(false)
  const apiLoading = backendMode && !apiLoaded
  const [backendCampaigns, setBackendCampaigns] = useState<BackendCampaign[]>([])
  const [backendApplications, setBackendApplications] = useState<BackendApplication[]>([])
  const { memberships, requestToJoin } = useResellerCampaignMembership()
  useEffect(() => {
    if (!backendMode) return
    let cancelled = false
    Promise.all([
      resellerApi<BackendCampaign[]>("campaigns"),
      resellerApi<BackendApplication[]>("campaigns/applications"),
    ]).then(([campaigns, applications]) => {
      if (cancelled) return
      setBackendCampaigns(campaigns)
      setBackendApplications(applications)
    }).catch((error) => {
      if (!cancelled) setApiError(error instanceof Error ? error.message : "Could not load campaigns.")
    }).finally(() => { if (!cancelled) setApiLoaded(true) })
    return () => { cancelled = true }
  }, [backendMode])

  const campaigns = useMemo(() => backendMode
    ? backendCampaigns.map((item) => {
      const mock = resellerCampaignCards.find((campaign) => campaign.name.toLowerCase() === item.title.toLowerCase())
      const dateRange = [item.startDate, item.endDate].filter(Boolean).map((date) => new Date(date as string).toLocaleDateString()).join(" - ")
      const resolvedDest = resolveCampaignDestination(item.destinationCode, item.title, mock?.destination)
      const usableRealImages = (item.productImages ?? []).filter(isUsableRealImageUrl)
      const firstRealImage = usableRealImages.length ? resolveProductImageUrl(usableRealImages[0]) : ""
      const fallbackImage = mock?.image || fallbackCoverForDestination(resolvedDest)
      return {
        id: item.id,
        name: item.title,
        product: mock?.product ?? "Travel experience",
        category: mock?.category ?? "Travel experiences",
        destination: resolvedDest,
        commission: formatCommission(item.commissionType, item.commissionRate, item.commissionCurrency),
        dates: dateRange || "Dates to be confirmed",
        status: item.status,
        image: firstRealImage || fallbackImage,
        fallbackImage,
        description: item.description ?? "Campaign details will be provided by the travel partner.",
      }
    })
    : resellerCampaignCards.map((item) => ({ ...item, id: "", fallbackImage: item.image, description: "" })), [backendCampaigns, backendMode])

  const getParticipation = (item: (typeof campaigns)[number]) => backendMode
    ? backendApplications.find((application) => application.campaignId === item.id)
    : memberships[item.name]
  const items = useMemo(() => campaigns.filter((item) => {
    const participation = backendMode ? backendApplications.find((application) => application.campaignId === item.id) : memberships[item.name]
    const status = participation ? displayStatus("applicationStatus" in participation ? participation.applicationStatus : participation.status) : "Not joined"
    return `${item.name} ${item.product} ${item.destination}`.toLowerCase().includes(query.toLowerCase())
      && (category === "All categories" || item.category === category)
      && (destination === "All destinations" || item.destination === destination)
      && (commission === "Any commission" || (commission === "10%+" && Number.parseFloat(item.commission) >= 10))
      && (participationFilter === "All participation" || participationFilter === status || (participationFilter === "Pending approval" && status === "Pending") || (participationFilter === "Not joined" && status === "Not joined"))
  }), [backendApplications, backendMode, campaigns, category, commission, destination, memberships, participationFilter, query])

  async function join(item: (typeof campaigns)[number]) {
    setFeedback("")
    if (!backendMode || !("id" in item)) {
      requestToJoin(item.name)
      setFeedback(`${item.name}: join request sent. You can follow its status in My campaigns.`)
      return
    }
    try {
      const result = await resellerApi<{ id: string; campaignId: string; status: string; appliedAt: string }>(`campaigns/${item.id}/applications`, { method: "POST" })
      setBackendApplications((current) => [{ applicationId: result.id, campaignId: result.campaignId, title: item.name, description: item.description, campaignStatus: item.status, applicationStatus: result.status, commissionType: "PERCENTAGE", commissionRate: Number.parseFloat(item.commission) || 0, appliedAt: result.appliedAt }, ...current.filter((application) => application.campaignId !== item.id)])
      setFeedback(`${item.name}: ${displayStatus(result.status)} application recorded.`)
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : "Could not submit this campaign application.")
    }
  }

  return <><PageHeading eyebrow="Reseller Portal" title={viText("Campaign marketplace")} description={viText("Browse all travel campaigns and manage participation from their details.")}/>
    <Card className="border-slate-200/80 shadow-sm"><CardContent className="grid gap-3 pt-5 md:grid-cols-2 xl:grid-cols-5"><div className="space-y-2"><Label htmlFor="campaign-search">Tìm kiếm</Label><Input id="campaign-search" type="search" className={inputClass+" w-full"} placeholder={viText("Search destinations")} value={query} onChange={(event)=>setQuery(event.target.value)}/></div><Pick label="Category" value={category} setValue={setCategory} options={["All categories","Tours & cruises","Hotels","Packages","Travel experiences"]}/><Pick label="Destination" value={destination} setValue={setDestination} options={["All destinations","Ha Long Bay","Hoi An","Phu Quoc","Vietnam"]}/><Pick label="Commission" value={commission} setValue={setCommission} options={["Any commission","10%+"]}/><Pick label="Participation status" value={participationFilter} setValue={setParticipationFilter} options={["All participation","Active","Pending approval","Not joined"]}/></CardContent></Card>
    {apiLoading&&<p role="status" className="rounded-lg border border-sky-100 bg-sky-50 px-4 py-3 text-sm text-sky-900">Đang tải chiến dịch từ tài khoản của bạn...</p>}{apiError&&<p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900">{viText(apiError)}</p>}{feedback&&<p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">{feedback} {!backendMode&&<Link href="/reseller/my-campaigns" className="font-semibold underline">Xem chiến dịch của tôi</Link>}</p>}
    <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">{items.map((item)=>{const participation=getParticipation(item);const status=participation?displayStatus("applicationStatus" in participation?participation.applicationStatus:participation.status):"Not joined";const id=item.id;const destLabel=formatDestinationBanner(item.destination);return <Card key={id||item.name} className="group overflow-hidden rounded-2xl border-slate-200/80 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg"><div className="relative h-48 overflow-hidden bg-slate-100">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={item.image} alt={destLabel} onError={(e)=>{if(e.currentTarget.src!==item.fallbackImage)e.currentTarget.src=item.fallbackImage}} className="size-full object-cover transition duration-500 group-hover:scale-105"/><div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#14271e]/65 via-transparent to-black/5"/><span className="absolute bottom-3 left-4 text-xs font-semibold text-white drop-shadow">{destLabel}</span></div><CardHeader><div className="flex items-start justify-between gap-3"><div><CardTitle className="text-lg">{item.name}</CardTitle><CardDescription className="mt-1">{item.product} · {item.destination}</CardDescription></div><Badge className={status==="Pending"?"bg-amber-50 text-amber-900":status==="Active"?"bg-blue-50 text-blue-700":"bg-emerald-50 text-emerald-800"}>{viText(status)}</Badge></div></CardHeader><CardContent><div className="flex items-center justify-between text-sm"><span className="text-slate-500">Hoa hồng</span><strong>{item.commission}</strong></div><p className="mt-2 text-xs text-slate-500">Thời gian chiến dịch: {item.dates}</p><Link href={`/reseller/campaign-detail?campaign=${encodeURIComponent(item.name)}${id?`&campaignId=${encodeURIComponent(id)}`:""}&from=campaign-marketplace`} className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-teal-800">Xem chi tiết <ArrowRight className="size-4"/></Link>{status==="Active"?<Link href={`/reseller/campaign-detail?campaign=${encodeURIComponent(item.name)}${id?`&campaignId=${encodeURIComponent(id)}`:""}&from=campaign-marketplace`} className="mt-3 inline-flex h-10 min-h-10 w-full items-center justify-center rounded-md bg-blue-600 px-4 text-sm font-medium text-white hover:bg-blue-700">Quản lý chiến dịch</Link>:status==="Pending"?<Button className="mt-3 h-10 min-h-10 w-full border-amber-300 bg-amber-50 text-amber-900 opacity-100 hover:bg-amber-50" variant="outline" disabled>Đang chờ duyệt</Button>:<Button className="mt-3 h-10 min-h-10 w-full bg-emerald-700 hover:bg-emerald-800" disabled={apiLoading} onClick={()=>void join(item)}>Xin tham gia</Button>}</CardContent></Card>})}</div>
    {!apiLoading&&items.length===0&&<p className="py-8 text-center text-sm text-slate-500">Không có chiến dịch phù hợp với bộ lọc này.</p>}
  </>
}
function ResellerCampaignDetail({ campaignName: selectedCampaignName, campaignId: selectedCampaignId, returnTo }: { campaignName?: string; campaignId?: string; returnTo?: string }) {
  const campaignName=selectedCampaignName??resellerCampaignCards[0].name
  const backendMode=useBackendResellerSession()
  const [backendCampaign,setBackendCampaign]=useState<BackendCampaign|null>(null)
  const [backendApplications,setBackendApplications]=useState<BackendApplication[]>([])
  const [resolvedCampaignId,setResolvedCampaignId]=useState(selectedCampaignId??"")
  const [apiLoaded,setApiLoaded]=useState(false)
  const apiLoading=backendMode&&!apiLoaded
  const [apiError,setApiError]=useState("")
  const [applyFeedback,setApplyFeedback]=useState("")
  const [withdrawing,setWithdrawing]=useState(false)
  const [activeImageIndex,setActiveImageIndex]=useState(0)
  const [galleryOffset,setGalleryOffset]=useState(0)
  const [socialEntries,setSocialEntries]=useState<Record<SocialPlatform,SocialPostEntry[]>>({
    TikTok:[{id:"tiktok-post-1",url:"",views:null,likes:null,error:""}],
    Facebook:[{id:"facebook-post-1",url:"",views:null,likes:null,error:""}],
  })
  const [isConnectingTikTok,setIsConnectingTikTok]=useState(false)
  const [isLoadingTikTokMetrics,setIsLoadingTikTokMetrics]=useState(false)
  const [tiktokConnectMessage,setTikTokConnectMessage]=useState("")
  useEffect(()=>{
    const url=new URL(window.location.href)
    const result=url.searchParams.get("tiktok")
    if(result!=="connected"&&result!=="failed")return
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTikTokConnectMessage(result==="connected"?"TikTok account connected successfully.":url.searchParams.get("tiktokError")||"TikTok connection did not complete. Please try again.")
    url.searchParams.delete("tiktok")
    url.searchParams.delete("tiktokError")
    window.history.replaceState(window.history.state,"",url.pathname+url.search+url.hash)
  },[])
  const [tiktokSocialAccountId,setTikTokSocialAccountId]=useState("")
  const [tiktokVideos,setTikTokVideos]=useState<ListedTikTokVideo[]>([])
  const [tiktokVideosCursor,setTikTokVideosCursor]=useState<number|null>(null)
  const [tiktokVideosHasMore,setTikTokVideosHasMore]=useState(false)
  const [isLoadingTikTokList,setIsLoadingTikTokList]=useState(false)
  const [tiktokVideosError,setTikTokVideosError]=useState("")
  const [hasLoadedSavedTikTokVideos,setHasLoadedSavedTikTokVideos]=useState(false)
  const currentCampaignApplicationId=backendApplications.find(application=>application.campaignId===resolvedCampaignId&&application.applicationStatus.toUpperCase()==="APPROVED")?.applicationId
  useEffect(()=>{
    if(!backendMode)return
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTikTokVideos([])
    setTikTokVideosCursor(null)
    setTikTokVideosHasMore(false)
    setTikTokVideosError("")
    setHasLoadedSavedTikTokVideos(false)
    setSocialEntries(current=>({...current,TikTok:[{id:"tiktok-post-1",url:"",views:null,likes:null,error:""}]}))
    const applicationId=currentCampaignApplicationId??""
    if(!applicationId||!getBackendAccessToken())return
    let cancelled=false
    async function loadSavedTikTokVideos(){
      try{
        const saved=await resellerApi<BackendSavedTikTokVideo[]>(`social-videos?campaignApplicationId=${encodeURIComponent(applicationId)}`)
        if(cancelled)return
        const savedVideos:ListedTikTokVideo[]=saved.map(video=>({...video,description:null,createTime:null,coverImageUrl:null,embedLink:null}))
        const savedIds=new Set(savedVideos.map(video=>video.id))
        setTikTokVideos(current=>[...savedVideos,...current.filter(video=>!savedIds.has(video.id))])
      }catch(error){
        if(!cancelled)setTikTokVideosError(error instanceof Error?error.message:"Could not load saved TikTok videos.")
      }finally{
        if(!cancelled)setHasLoadedSavedTikTokVideos(true)
      }
    }
    void loadSavedTikTokVideos()
    return()=>{cancelled=true}
  },[backendMode,currentCampaignApplicationId])
  const { memberships, requestToJoin } = useResellerCampaignMembership()
  useEffect(() => {
    if (!backendMode) return
    let cancelled = false
    async function loadDetail() {
      try {
        const applicationsPromise = resellerApi<BackendApplication[]>("campaigns/applications")
        let campaign: BackendCampaign
        if (selectedCampaignId) {
          campaign = await resellerApi<BackendCampaign>(`campaigns/${encodeURIComponent(selectedCampaignId)}`)
        } else {
          const campaigns = await resellerApi<BackendCampaign[]>("campaigns")
          const match = campaigns.find((item) => item.title === campaignName)
          if (!match) throw new Error("This campaign is not available in your account.")
          campaign = await resellerApi<BackendCampaign>(`campaigns/${encodeURIComponent(match.id)}`)
        }
        const applications = await applicationsPromise
        if (cancelled) return
        setBackendCampaign(campaign)
        setResolvedCampaignId(campaign.id)
        setBackendApplications(applications)
      } catch (error) {
        if (!cancelled) setApiError(error instanceof Error ? error.message : "Could not load campaign details.")
      } finally {
        if (!cancelled) setApiLoaded(true)
      }
    }
    void loadDetail()
    return () => { cancelled = true }
  }, [backendMode, campaignName, selectedCampaignId])
  const mockCampaign=resellerCampaignCards.find(item=>item.name===campaignName)??resellerCampaignCards[0]
  const resolvedDetailDestination=backendCampaign?resolveCampaignDestination(backendCampaign.destinationCode,backendCampaign.title,mockCampaign.destination):mockCampaign.destination
  const campaign=backendCampaign?{...mockCampaign,name:backendCampaign.title,destination:resolvedDetailDestination,image:fallbackCoverForDestination(resolvedDetailDestination),commission:formatCommission(backendCampaign.commissionType,backendCampaign.commissionRate,backendCampaign.commissionCurrency),dates:[backendCampaign.startDate,backendCampaign.endDate].filter(Boolean).map((date)=>new Date(date as string).toLocaleDateString()).join(" - ")||"Dates to be confirmed"}:mockCampaign
  const liveApplication=backendApplications.find((application)=>application.campaignId===resolvedCampaignId)
  const participation=backendMode?(liveApplication?{status:displayStatus(liveApplication.applicationStatus),joinedAt:new Date(liveApplication.appliedAt).toLocaleDateString()}:undefined):memberships[campaign.name]
  const detailCopy:Record<string,{subtitle:string;description:string;expectations:string}>={
    "Ha Long Bay":{subtitle:"A slower way to see the bay",description:"A two-night cruise through the limestone karsts of Ha Long Bay, with quiet mornings on the water and time to explore hidden coves.",expectations:"A comfortable overnight cruise, meals on board and time to take in the limestone landscape at an unhurried pace."},
    "Hoi An":{subtitle:"A riverside stay close to the old town",description:"Three nights beside the Thu Bon River, with lantern-lit evenings, local dining and time to explore Hoi An at your own pace.",expectations:"A boutique riverside stay, easy access to the old town and unhurried evenings among Hoi An's lantern-lit streets."},
    "Phu Quoc":{subtitle:"A quiet island escape by the sea",description:"Four nights on Vietnam's southern coast, with clear water, long afternoons and room to discover the island slowly.",expectations:"A relaxed beach stay, time along the coast and an easy base for exploring Phu Quoc's island landscapes."},
  }
  const photosByDestination:Record<string,{src:string;alt:string;caption:string}[]>={
    "Ha Long Bay":[{src:campaign.image,alt:"Ha Long Bay cover photo",caption:"CAMPAIGN COVER"},{src:"/images/halong-gallery-01.jpg",alt:"Aerial view of Ha Long Bay",caption:"AERIAL BAY"},{src:"/images/halong-gallery-02.jpg",alt:"Limestone cliffs in Ha Long Bay",caption:"LIMESTONE CLIFFS"},{src:"/images/halong-gallery-03.jpg",alt:"Cruise boat among Ha Long Bay islands",caption:"CRUISE THE BAY"},{src:"/images/halong-gallery-04.jpg",alt:"Cruise boats on Ha Long Bay",caption:"EMERALD WATER"}],
    "Hoi An":[{src:campaign.image,alt:"Hoi An cover photo",caption:"CAMPAIGN COVER"},{src:"/images/hoian-gallery-01.jpg",alt:"Lanterns by the Hoi An riverside",caption:"RIVERSIDE LANTERNS"},{src:"/images/hoian-gallery-02.jpg",alt:"Lantern boats on the Hoi An river",caption:"LANTERN BOATS"},{src:"/images/hoian-gallery-03.jpg",alt:"Thu Bon River at sunset",caption:"THU BON AT DUSK"},{src:"/images/hoian-gallery-04.jpg",alt:"Hoi An ancient town at night",caption:"ANCIENT TOWN"}],
    "Phu Quoc":[{src:campaign.image,alt:"Phu Quoc cover photo",caption:"CAMPAIGN COVER"},{src:"/images/phuquoc-gallery-01.jpg",alt:"Sunset over Phu Quoc sea",caption:"ISLAND SUNSET"},{src:"/images/phuquoc-gallery-02.jpg",alt:"Golden hour in Phu Quoc",caption:"GOLDEN HOUR"},{src:"/images/phuquoc-gallery-03.jpg",alt:"Waves on a Phu Quoc beach",caption:"TROPICAL SHORE"},{src:"/images/phuquoc-gallery-04.jpg",alt:"Coastal village in Phu Quoc",caption:"ISLAND LIFE"}],
  }
  const uploadedProductGallery=(backendCampaign?.productImages??[]).filter(isUsableRealImageUrl).map((rawUrl,index)=>({
    src:resolveProductImageUrl(rawUrl),
    alt:`${campaign.name} - Ảnh ${index+1}`,
    caption:index===0?"ẢNH BÌA":`ẢNH ${index+1}`,
  })).filter((photo)=>Boolean(photo.src))
  const hasRealProductImages=uploadedProductGallery.length>0
  const fallbackGallery=photosByDestination[campaign.destination]??photosByDestination["Ha Long Bay"]
  const galleryImages=hasRealProductImages?uploadedProductGallery:fallbackGallery
  const safeActiveImageIndex=activeImageIndex%galleryImages.length
  const visibleCount=Math.min(4,galleryImages.length)
  const visibleGalleryImages=Array.from({length:visibleCount},(_,index)=>(galleryOffset+index)%galleryImages.length)
  const description=backendCampaign?.description?{...(detailCopy[campaign.destination]??detailCopy["Ha Long Bay"]),description:backendCampaign.description,expectations:backendCampaign.description}:(detailCopy[campaign.destination]??detailCopy["Ha Long Bay"])
  const moveGallery=(direction:number)=>{const index=(safeActiveImageIndex+direction+galleryImages.length)%galleryImages.length;setActiveImageIndex(index);setGalleryOffset(index)}
  function updateSocialEntry(platform:SocialPlatform,id:string,updates:Partial<SocialPostEntry>){
    setSocialEntries(current=>({...current,[platform]:current[platform].map(entry=>entry.id===id?{...entry,...updates}:entry)}))
  }
  function updateSocialUrl(platform:SocialPlatform,id:string,url:string){
    setSocialEntries(current=>{
      const videoId=platform==="TikTok"?tiktokVideoId(url):null
      const duplicateIndex=videoId?current.TikTok.findIndex(entry=>entry.id!==id&&tiktokVideoId(entry.url)===videoId):-1
      return {...current,[platform]:current[platform].map(entry=>entry.id!==id?entry:duplicateIndex>=0
        ?{...entry,error:`This TikTok video is already in Post ${String(duplicateIndex+1).padStart(2,"0")}. Refresh its metrics there.`}
        :{...entry,url,views:null,likes:null,comments:null,shares:null,registeredStatus:undefined,campaignApplicationId:undefined,socialAccountId:undefined,error:""})}
    })
  }
  function showSocialMetricsPreview(platform:SocialPlatform,id:string){
    const entry=socialEntries[platform].find(item=>item.id===id)
    if(!entry)return
    const rawUrl=entry.url
    let parsedUrl:URL
    try{parsedUrl=new URL(rawUrl.trim())}catch{updateSocialEntry(platform,id,{error:`Enter a valid ${platform} post link.`});return}
    const hostname=parsedUrl.hostname.toLowerCase().replace(/^www\./,"")
    const detectedPlatform:SocialPlatform|null=hostname==="tiktok.com"||hostname.endsWith(".tiktok.com")?"TikTok":hostname==="facebook.com"||hostname.endsWith(".facebook.com")||hostname==="fb.watch"?"Facebook":null
    if((parsedUrl.protocol!=="https:"&&parsedUrl.protocol!=="http:")||detectedPlatform!==platform){updateSocialEntry(platform,id,{error:`Paste a link from ${platform} in this field.`});return}
    const normalizedUrl=parsedUrl.toString()
    let hash=0
    for(let index=0;index<normalizedUrl.length;index++)hash=(hash*31+normalizedUrl.charCodeAt(index))>>>0
    const views=1400+(hash%198601)
    const likes=Math.max(1,Math.round(views*(0.035+(hash%31)/1000)))
    updateSocialEntry(platform,id,{url:normalizedUrl,views,likes,error:""})
  }
  async function connectTikTok(){
    if(!getBackendAccessToken()){
      setTikTokConnectMessage("Sign in with a real reseller account first. Local demo accounts cannot authorize TikTok.")
      return
    }
    setIsConnectingTikTok(true)
    setTikTokConnectMessage("")
    try{
      const result=await resellerApi<{authorizationUrl:string}>(`social-accounts/tiktok/oauth-url?returnTo=${encodeURIComponent(window.location.href)}`)
      if(!result.authorizationUrl)throw new Error("The backend did not return a TikTok authorization URL.")
      const state=new URL(result.authorizationUrl).searchParams.get("state")
      if(!state)throw new Error("The backend did not return an OAuth state.")
      window.sessionStorage.setItem(TIKTOK_OAUTH_RETURN_KEY,JSON.stringify({state,returnTo:window.location.pathname+window.location.search+window.location.hash}))
      window.location.assign(result.authorizationUrl)
    }catch(error){
      setTikTokConnectMessage(error instanceof Error?error.message:"Could not reach the backend to start TikTok authorization.")
      setIsConnectingTikTok(false)
    }
  }  async function loadTikTokVideos(loadMore=false){
    if(isLoadingTikTokList)return
    if(loadMore&&(!tiktokSocialAccountId||tiktokVideosCursor===null))return
    if(!currentCampaignApplicationId){
      setTikTokVideosError("Join an approved campaign before loading TikTok videos with its tracking link.")
      return
    }
    setIsLoadingTikTokList(true)
    setTikTokVideosError("")
    try{
      const path=`social-videos/eligible?campaignApplicationId=${encodeURIComponent(currentCampaignApplicationId)}&maxCount=20`
        +(loadMore?`&cursor=${encodeURIComponent(String(tiktokVideosCursor))}&socialAccountId=${encodeURIComponent(tiktokSocialAccountId)}`:"")
      const data=await resellerApi<BackendTikTokVideos>(path)
      if(data.socialAccountId)setTikTokSocialAccountId(data.socialAccountId)
      setTikTokVideos(current=>{
        const videos=new Map(current.map(video=>[video.id,video]))
        for(const video of data.videos){
          const saved=videos.get(video.id)
          videos.set(video.id,{...video,campaignApplicationId:saved?.campaignApplicationId,socialAccountId:saved?.socialAccountId??data.socialAccountId})
        }
        return [...videos.values()]
      })
      setTikTokVideosCursor(data.cursor)
      setTikTokVideosHasMore(data.hasMore)
    }catch(error){
      setTikTokVideosError(error instanceof Error?error.message:"Could not load videos from the connected TikTok account.")
    }finally{
      setIsLoadingTikTokList(false)
    }
  }
  async function refreshTikTokMetrics(id:string,url:string,campaignApplicationId?:string,socialAccountId?:string){
    if(!getBackendAccessToken()){
      updateSocialEntry("TikTok",id,{error:"Sign in with a real reseller account and connect TikTok to view live metrics."})
      return
    }
    const applicationId=campaignApplicationId??activeCampaignApplication?.applicationId
    if(!applicationId){
      updateSocialEntry("TikTok",id,{error:"Join an approved campaign before saving TikTok video metrics."})
      return
    }
    updateSocialEntry("TikTok",id,{url,views:null,likes:null,comments:null,shares:null,error:"",registeredStatus:undefined})
    setIsLoadingTikTokMetrics(true)
    try{
      const result=await resellerApi<{socialAccountId:string;title:string|null;viewCount:number;likeCount:number;commentCount:number;shareCount:number;metricsStatus:string}>("social-videos/metrics",{method:"POST",body:{postUrl:url,socialAccountId:(socialAccountId??tiktokSocialAccountId)||null,campaignApplicationId:applicationId}})
      setTikTokSocialAccountId(result.socialAccountId)
      updateSocialEntry("TikTok",id,{views:result.viewCount,likes:result.likeCount,comments:result.commentCount,shares:result.shareCount,registeredStatus:result.metricsStatus,campaignApplicationId:applicationId,socialAccountId:result.socialAccountId,error:""})
      setTikTokVideos(current=>{
        const videoId=tiktokVideoId(url)
        const updated=current.map(video=>video.id===videoId?{...video,title:result.title??video.title,viewCount:result.viewCount,likeCount:result.likeCount,commentCount:result.commentCount,shareCount:result.shareCount,campaignApplicationId:applicationId,socialAccountId:result.socialAccountId}:video)
        if(videoId&&!current.some(video=>video.id===videoId))updated.push({id:videoId,title:result.title,description:null,createTime:null,coverImageUrl:null,shareUrl:url,embedLink:null,viewCount:result.viewCount,likeCount:result.likeCount,commentCount:result.commentCount,shareCount:result.shareCount,campaignApplicationId:applicationId,socialAccountId:result.socialAccountId})
        return updated
      })
    }catch(error){
      updateSocialEntry("TikTok",id,{error:error instanceof Error?error.message:"Could not fetch and save TikTok video metrics."})
    }finally{
      setIsLoadingTikTokMetrics(false)
    }
  }
  async function chooseTikTokVideo(video:ListedTikTokVideo){
    const duplicateIndex=socialEntries.TikTok.findIndex(entry=>tiktokVideoId(entry.url)===video.id)
    if(duplicateIndex>=0){
      const entry=socialEntries.TikTok[duplicateIndex]
      await refreshTikTokMetrics(entry.id,entry.url,video.campaignApplicationId??entry.campaignApplicationId,video.socialAccountId??entry.socialAccountId)
      return
    }
    setTikTokVideosError("")
    const url=video.shareUrl
    if(!url||tiktokVideoId(url)!==video.id){
      setTikTokVideosError("TikTok did not return a valid share link for this video.")
      return
    }
    const emptyEntry=socialEntries.TikTok.find(entry=>!entry.url.trim())
    const id=emptyEntry?.id??crypto.randomUUID()
    setSocialEntries(current=>{
      const entries=[...current.TikTok]
      const emptyIndex=entries.findIndex(entry=>entry.id===id)
      const selected:SocialPostEntry={id,url,views:null,likes:null,error:"",campaignApplicationId:video.campaignApplicationId,socialAccountId:video.socialAccountId}
      if(emptyIndex>=0)entries[emptyIndex]=selected
      else entries.push(selected)
      return {...current,TikTok:entries}
    })
    await refreshTikTokMetrics(id,url,video.campaignApplicationId,video.socialAccountId)
  }  async function showSocialMetrics(platform:SocialPlatform,id:string){
    const entry=socialEntries[platform].find(item=>item.id===id)
    if(!entry)return
    const rawUrl=entry.url
    let parsedUrl:URL
    try{parsedUrl=new URL(rawUrl.trim())}catch{updateSocialEntry(platform,id,{error:"Enter a valid "+platform+" post link."});return}
    const hostname=parsedUrl.hostname.toLowerCase().replace(/^www\./,"")
    const detectedPlatform:SocialPlatform|null=hostname==="tiktok.com"||hostname.endsWith(".tiktok.com")?"TikTok":hostname==="facebook.com"||hostname.endsWith(".facebook.com")||hostname==="fb.watch"?"Facebook":null
    if((parsedUrl.protocol!=="https:"&&parsedUrl.protocol!=="http:")||detectedPlatform!==platform){updateSocialEntry(platform,id,{error:"Paste a link from "+platform+" in this field."});return}
    const normalizedUrl=parsedUrl.toString()

    if(platform==="Facebook"){
      showSocialMetricsPreview(platform,id)
      return
    }

    const videoId=parsedUrl.pathname.match(/\/video\/(\d+)/)?.[1]
    if(!videoId){
      updateSocialEntry(platform,id,{url:normalizedUrl,error:"Use a full TikTok video URL that includes /video/ and its numeric video ID."})
      return
    }
    const duplicateIndex=socialEntries.TikTok.findIndex(item=>item.id!==id&&tiktokVideoId(item.url)===videoId)
    if(duplicateIndex>=0){
      updateSocialEntry(platform,id,{error:`This TikTok video is already in Post ${String(duplicateIndex+1).padStart(2,"0")}. Refresh its metrics there.`})
      return
    }
    await refreshTikTokMetrics(id,normalizedUrl,entry.campaignApplicationId,entry.socialAccountId)
  }
  function fillSocialSample(platform:SocialPlatform,id:string){updateSocialEntry(platform,id,{url:platform==="TikTok"?"https://www.tiktok.com/@wayfarer.demo/video/7350000000000000001":"https://www.facebook.com/watch/?v=7350000000000000002",views:null,likes:null,error:""})}
  function addSocialEntry(platform:SocialPlatform){setSocialEntries(current=>({...current,[platform]:[...current[platform],{id:crypto.randomUUID(),url:"",views:null,likes:null,error:""}]}))}
  function removeSocialEntry(platform:SocialPlatform,id:string){setSocialEntries(current=>({...current,[platform]:current[platform].length>1?current[platform].filter(entry=>entry.id!==id):current[platform]}))}
  const activeCampaignApplication=backendApplications.find((application)=>application.campaignId===resolvedCampaignId&&application.applicationStatus.toUpperCase()==="APPROVED")
  async function applyToCampaign(){
    if(!backendMode||!resolvedCampaignId){requestToJoin(campaign.name);return}
    setApplyFeedback("")
    try{
      const result=await resellerApi<{id:string;campaignId:string;status:string;appliedAt:string}>(`campaigns/${encodeURIComponent(resolvedCampaignId)}/applications`,{method:"POST"})
      const application:BackendApplication={applicationId:result.id,campaignId:result.campaignId,title:campaign.name,description:backendCampaign?.description??null,campaignStatus:backendCampaign?.status??"OPEN",applicationStatus:result.status,commissionType:backendCampaign?.commissionType??"PERCENTAGE",commissionRate:backendCampaign?.commissionRate??0,appliedAt:result.appliedAt}
      setBackendApplications((current)=>[application,...current.filter((item)=>item.campaignId!==result.campaignId)])
      setApplyFeedback(`Application ${displayStatus(result.status).toLowerCase()} successfully.`)
    }catch(error){setApplyFeedback(error instanceof Error?error.message:"Could not apply to this campaign.")}
  }
  async function withdrawApplication(){
    if(!backendMode||!liveApplication?.applicationId)return
    setWithdrawing(true)
    setApplyFeedback("")
    try{
      await resellerApi(`campaigns/applications/${encodeURIComponent(liveApplication.applicationId)}/withdraw`,{method:"PATCH"})
      setBackendApplications((current)=>current.filter((item)=>item.applicationId!==liveApplication.applicationId))
      setApplyFeedback("Đã hủy yêu cầu tham gia chiến dịch thành công.")
    }catch(error){
      setApplyFeedback(error instanceof Error?error.message:"Không thể hủy yêu cầu tham gia chiến dịch.")
    }finally{
      setWithdrawing(false)
    }
  }
  const backToMyCampaigns=returnTo==="my-campaigns"
  return <div className="space-y-5">
    <Link href={backToMyCampaigns?"/reseller/my-campaigns":"/reseller/campaign-marketplace"} className="inline-flex min-h-10 items-center gap-2 rounded-lg px-2 text-sm font-medium text-teal-800 transition hover:bg-teal-50 hover:underline"><ArrowRight className="size-4 rotate-180"/>{viText(backToMyCampaigns?"Back to My campaigns":"Back to Campaign Marketplace")}</Link>{apiLoading&&<p role="status" className="rounded-lg border border-sky-100 bg-sky-50 px-4 py-3 text-sm text-sky-900">Đang tải thông tin chiến dịch...</p>}{apiError&&<p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900">{viText(apiError)}</p>}{applyFeedback&&<p role="status" className="rounded-lg border border-sky-100 bg-sky-50 px-4 py-3 text-sm text-sky-900">{viText(applyFeedback)}</p>}
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-end justify-between gap-5 p-6 sm:p-8"><div className="max-w-3xl"><p className="text-xs font-semibold uppercase tracking-[.15em] text-teal-800">{viText(campaign.destination)} · {viText("Vietnam")}</p><h1 className="mt-3 text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">{campaign.name}</h1><div className="mt-3"><Badge className={participation?.status==="Active"?"bg-emerald-50 text-emerald-800":participation?.status==="Pending"?"bg-amber-50 text-amber-900":"bg-slate-100 text-slate-700"}>{viText(participation?.status??"Not joined")}</Badge>{participation&&<span className="ml-2 text-xs text-slate-500">{viText(participation.status==="Active"?"Joined":"Requested")} {participation.joinedAt}</span>}</div><p className="mt-2 text-lg text-slate-600">{description.subtitle}</p><p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600">{description.description}</p></div><div className="rounded-xl border border-emerald-100 bg-emerald-50/70 px-5 py-3"><span className="block text-[10px] font-semibold uppercase tracking-[.12em] text-emerald-800">{viText("Commission")}</span><strong className="mt-0.5 block text-2xl font-semibold text-emerald-950">{campaign.commission}</strong><span className="text-xs text-emerald-800/75">{viText("per eligible booking")}</span></div></div>
      <div className="grid gap-4 border-t border-slate-100 bg-[#f8faf8] p-4 sm:p-6 lg:grid-cols-[minmax(0,1.55fr)_minmax(270px,.85fr)]">
        <a href={galleryImages[safeActiveImageIndex].src} target="_blank" rel="noopener noreferrer" title="Bấm để xem ảnh gốc đầy đủ" className="relative block min-h-[290px] overflow-hidden rounded-xl bg-slate-200 sm:min-h-[370px]">{/* eslint-disable-next-line @next/next/no-img-element */}<img key={galleryImages[safeActiveImageIndex].src} src={galleryImages[safeActiveImageIndex].src} alt={galleryImages[safeActiveImageIndex].alt} onError={(e)=>{const fb=fallbackGallery[0].src;if(e.currentTarget.src!==fb)e.currentTarget.src=fb}} className="absolute inset-0 size-full object-cover"/><div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#10251c]/55 via-transparent to-black/10"/><span className="absolute bottom-4 left-4 rounded-full border border-white/30 bg-[#14291f]/55 px-3 py-1.5 text-[10px] font-semibold tracking-[.1em] text-white backdrop-blur">{galleryImages[safeActiveImageIndex].caption}</span><span className="absolute right-4 top-4 rounded-full bg-white/90 px-3 py-1.5 text-[11px] font-semibold text-slate-700 shadow-sm">{String(safeActiveImageIndex+1).padStart(2,"0")} / {String(galleryImages.length).padStart(2,"0")}</span></a>
        <div className="flex min-w-0 flex-col gap-3"><div className="flex items-center justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-[.12em] text-slate-700">{viText("Campaign photos")}</p><p className="mt-1 text-xs text-slate-500">{viText("Select a photo to view it larger.")}</p></div><div className="flex gap-1.5"><Button type="button" variant="outline" size="icon" aria-label={viText("Previous campaign photo")} onClick={()=>moveGallery(-1)} disabled={galleryImages.length<=1} className="size-9 rounded-lg border-slate-200 bg-white"><ChevronLeft className="size-4"/></Button><Button type="button" variant="outline" size="icon" aria-label={viText("Next campaign photo")} onClick={()=>moveGallery(1)} disabled={galleryImages.length<=1} className="size-9 rounded-lg border-slate-200 bg-white"><ChevronRight className="size-4"/></Button></div></div><div className="grid flex-1 grid-cols-2 grid-rows-2 gap-2.5">{visibleGalleryImages.map(index=>{const photo=galleryImages[index];return <button type="button" key={`${photo.src}-${index}`} onClick={()=>setActiveImageIndex(index)} aria-label={`View ${photo.caption.toLowerCase()} photo`} aria-pressed={safeActiveImageIndex===index} className={`group/photo relative min-h-[96px] overflow-hidden rounded-xl border bg-slate-100 text-left transition ${safeActiveImageIndex===index?"border-emerald-700 ring-2 ring-emerald-700/20":"border-slate-200 hover:border-emerald-300"}`}>{/* eslint-disable-next-line @next/next/no-img-element */}<img src={photo.src} alt="" onError={(e)=>{const fb=fallbackGallery[index%fallbackGallery.length].src;if(e.currentTarget.src!==fb)e.currentTarget.src=fb}} className="absolute inset-0 size-full object-cover transition duration-300 group-hover/photo:scale-105"/><span className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/65 to-transparent px-2.5 pb-1.5 pt-4 text-[9px] font-semibold tracking-wide text-white">{photo.caption}</span></button>})}</div></div>
      </div>
    </section>
    {backendMode && resolvedCampaignId && <ProductMarketingVideo key={resolvedCampaignId} id={resolvedCampaignId} />}
    {participation?.status==="Active"&&(
      <Card className="overflow-hidden rounded-2xl border-slate-200/80 shadow-sm">
        <CardHeader className="border-b border-slate-100 bg-gradient-to-r from-white via-slate-50/80 to-sky-50/70 p-5 sm:p-6">
          <div className="flex items-start gap-3.5">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl border border-sky-100 bg-white text-sky-700 shadow-sm"><Link2 className="size-5"/></span>
            <div><CardTitle className="text-lg">Hiệu quả bài đăng mạng xã hội</CardTitle><CardDescription className="mt-1 max-w-2xl leading-5">Số liệu TikTok lấy từ tài khoản đã kết nối. Số liệu Facebook chỉ mang tính minh họa cho đến khi được tích hợp với BE.</CardDescription></div>
          </div>
        </CardHeader>
        <CardContent className="p-4 sm:p-6">
          <div className="grid items-start gap-4 lg:grid-cols-2">
            {(["TikTok","Facebook"] as const).map((platform)=>{
              const isTikTok=platform==="TikTok"
              const entries=socialEntries[platform]
              const linkedCount=entries.filter(entry=>entry.url.trim()).length
              return <section key={platform} aria-label={`${platform} campaign posts`} className={`min-w-0 rounded-2xl border p-4 sm:p-5 ${isTikTok?"border-slate-200 bg-gradient-to-br from-white to-slate-50":"border-blue-100 bg-gradient-to-br from-white to-blue-50/60"}`}>
                <div className="mb-4 flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className={`grid size-11 shrink-0 place-items-center rounded-xl border bg-white shadow-sm ${isTikTok?"border-slate-200":"border-blue-100"}`}><SocialPlatformLogo platform={platform} className="size-6"/></span>
                    <div className="min-w-0"><h3 className="font-semibold text-slate-900">{platform}</h3><p className="text-xs text-slate-500">{viText(isTikTok?"Short videos & reels":"Facebook video posts")}</p></div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2"><Badge variant="outline" className="rounded-full border-slate-200 bg-white px-2.5 text-slate-600">{linkedCount} {viText(linkedCount===1?"link":"links")}</Badge>{isTikTok&&<Button type="button" variant="outline" size="sm" className="h-8 rounded-lg border-slate-300 px-2.5 text-xs" disabled={isConnectingTikTok} onClick={connectTikTok}><Link2 className="mr-1.5 size-3.5"/>{viText(isConnectingTikTok?"Connecting...":"Connect TikTok")}</Button>}</div>
                </div>

                {isTikTok&&tiktokConnectMessage&&<p role="status" className="mb-3 rounded-lg border border-sky-100 bg-sky-50 px-3 py-2 text-xs leading-5 text-sky-900">{viText(tiktokConnectMessage)}</p>}
                {isTikTok&&backendMode&&<div className="mb-3 rounded-xl border border-sky-100 bg-sky-50/50 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2"><div><p className="text-xs font-semibold text-slate-800">Video TikTok của bạn</p><p className="mt-1 text-[11px] text-slate-500">Chỉ những video có liên kết theo dõi của chiến dịch này mới hiển thị tại đây.</p></div><Button type="button" variant="outline" size="sm" className="h-8 rounded-lg bg-white text-xs" disabled={isLoadingTikTokList} onClick={()=>void loadTikTokVideos(false)}><Video className="mr-1.5 size-3.5"/>{isLoadingTikTokList?"Đang tải video...":"Tải video của tôi"}</Button></div>
                  {tiktokVideosError&&<p role="alert" className="mt-2 text-xs text-rose-700">{viText(tiktokVideosError)}</p>}
                  {hasLoadedSavedTikTokVideos&&!isLoadingTikTokList&&!tiktokVideosError&&tiktokVideos.length===0&&<p className="mt-3 text-xs text-slate-500">Chưa có video nào gắn liên kết theo dõi của chiến dịch này. Hãy thêm liên kết vào video TikTok rồi tải lại.</p>}
                  {tiktokVideos.length>0&&<div className="mt-3 max-h-72 space-y-2 overflow-y-auto pr-1">{tiktokVideos.map(video=>{
                    const selectedIndex=socialEntries.TikTok.findIndex(entry=>tiktokVideoId(entry.url)===video.id)
                    return <div key={video.id} className={`flex items-center gap-2 rounded-xl border bg-white p-2.5 shadow-sm ${selectedIndex>=0?"border-sky-300 ring-1 ring-sky-100":"border-slate-200"}`}>
                      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-slate-950 text-white"><SocialPlatformLogo platform="TikTok" className="size-5"/></span>
                      <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold text-slate-900">{video.title||video.description||`TikTok video ${video.id}`}</p><div className="mt-1.5 flex flex-wrap gap-1 whitespace-nowrap text-[10px] font-medium text-slate-600 min-[520px]:flex-nowrap"><span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-sky-50 px-1.5 py-0.5 text-sky-800"><Eye className="size-2.5"/>{video.viewCount?.toLocaleString()??"—"} {viText("views")}</span><span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-rose-50 px-1.5 py-0.5 text-rose-800"><Heart className="size-2.5"/>{video.likeCount?.toLocaleString()??"—"} {viText("likes")}</span><span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-amber-50 px-1.5 py-0.5 text-amber-800"><MessageCircle className="size-2.5"/>{video.commentCount?.toLocaleString()??"—"} {viText("comments")}</span><span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-emerald-50 px-1.5 py-0.5 text-emerald-800"><Share2 className="size-2.5"/>{video.shareCount?.toLocaleString()??"—"} {viText("shares")}</span></div></div>
                      <Button type="button" size="xs" variant={selectedIndex>=0?"secondary":"outline"} className="h-6 shrink-0 px-1.5 text-[10px]" disabled={isLoadingTikTokMetrics} onClick={()=>void chooseTikTokVideo(video)}>{isLoadingTikTokMetrics?"Đang tải...":"Xem số liệu"}</Button>
                    </div>
                  })}</div>}
                  {tiktokVideosHasMore&&<Button type="button" variant="ghost" size="sm" className="mt-2 h-8 text-xs text-sky-800" disabled={isLoadingTikTokList} onClick={()=>void loadTikTokVideos(true)}>{isLoadingTikTokList?"Đang tải...":viText("Load more videos")}</Button>}
                </div>}
                <div className="space-y-3">
                  {entries.map((entry,index)=>{
                    const inputId=`social-${platform.toLowerCase()}-${entry.id}`
                    return <div key={entry.id} className="rounded-xl border border-slate-200/90 bg-white p-3.5 shadow-[0_3px_14px_rgba(15,23,42,0.035)] sm:p-4">
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <Label htmlFor={inputId} className="text-xs font-semibold text-slate-700">Post {String(index+1).padStart(2,"0")} link</Label>
                        {entries.length>1&&<Button type="button" variant="ghost" size="icon" aria-label={`Remove ${platform} link ${index+1}`} className="size-8 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600" onClick={()=>removeSocialEntry(platform,entry.id)}><Trash2 className="size-4"/></Button>}
                      </div>
                      <Input id={inputId} type="url" inputMode="url" autoComplete="url" placeholder={isTikTok?"https://www.tiktok.com/@name/video/...":"https://www.facebook.com/..."} value={entry.url} onChange={event=>updateSocialUrl(platform,entry.id,event.target.value)} aria-describedby={entry.error?`${inputId}-error`:undefined} className="h-11 rounded-xl border-slate-200 bg-white focus-visible:ring-sky-500/20"/>
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                        {isTikTok?<span className="text-xs text-slate-500">Sử dụng video từ tài khoản đã kết nối.</span>:<button type="button" onClick={()=>fillSocialSample(platform,entry.id)} className="text-xs font-semibold text-sky-700 underline decoration-sky-200 underline-offset-4 transition hover:text-sky-900">Dùng liên kết mẫu</button>}
                        <Button type="button" className={`h-9 rounded-lg px-3.5 text-xs ${isTikTok?"bg-slate-900 hover:bg-slate-800":"bg-[#1877F2] hover:bg-[#1268d8]"}`} disabled={!entry.url.trim()||(isTikTok&&isLoadingTikTokMetrics)} onClick={()=>showSocialMetrics(platform,entry.id)}><Eye className="mr-1.5 size-3.5"/>{isTikTok&&isLoadingTikTokMetrics?"Đang tải...":"Xem số liệu"}</Button>
                      </div>
                      {entry.error&&<p id={`${inputId}-error`} role="alert" className="mt-2 text-xs font-medium text-rose-700">{viText(entry.error)}</p>}
                      {entry.views!==null&&entry.likes!==null&&<div aria-live="polite" className="mt-4 grid gap-2.5 border-t border-slate-100 pt-3 sm:grid-cols-2">
                        <div className="flex items-center justify-between gap-2 rounded-xl border border-sky-100 bg-gradient-to-br from-sky-50/80 to-white p-3"><div><p className="text-[10px] font-bold uppercase tracking-[.12em] text-sky-700">Lượt xem</p><p className="mt-1 text-xl font-bold tracking-tight text-slate-900">{entry.views.toLocaleString()}</p></div><span className="grid size-9 place-items-center rounded-lg bg-white text-sky-700 shadow-sm"><Eye className="size-4.5"/></span></div>
                        <div className="flex items-center justify-between gap-2 rounded-xl border border-rose-100 bg-gradient-to-br from-rose-50/70 to-white p-3"><div><p className="text-[10px] font-bold uppercase tracking-[.12em] text-rose-700">Lượt thích</p><p className="mt-1 text-xl font-bold tracking-tight text-slate-900">{entry.likes.toLocaleString()}</p></div><span className="grid size-9 place-items-center rounded-lg bg-white text-rose-600 shadow-sm"><Heart className="size-4.5"/></span></div>
                        {isTikTok&&<><div className="flex items-center justify-between gap-2 rounded-xl border border-amber-100 bg-amber-50/50 p-3"><div><p className="text-[10px] font-bold uppercase tracking-[.12em] text-amber-700">Bình luận</p><p className="mt-1 text-xl font-bold tracking-tight text-slate-900">{(entry.comments??0).toLocaleString()}</p></div><MessageCircle className="size-4.5 text-amber-700"/></div><div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-100 bg-emerald-50/50 p-3"><div><p className="text-[10px] font-bold uppercase tracking-[.12em] text-emerald-700">Lượt chia sẻ</p><p className="mt-1 text-xl font-bold tracking-tight text-slate-900">{(entry.shares??0).toLocaleString()}</p></div><Share2 className="size-4.5 text-emerald-700"/></div></>}
                        <p className="text-[10px] leading-4 text-slate-500 sm:col-span-2">{viText(isTikTok?"Metrics fetched from TikTok and saved. Click Xem s\u1ed1 li\u1ec7u again to refresh them.":"Illustrative Facebook preview values; these are not live platform metrics.")}</p>
                      </div>}
                    </div>
                  })}
                </div>

                <Button type="button" variant="outline" className="mt-3 h-10 w-full rounded-xl border-dashed border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:border-sky-300 hover:bg-sky-50 hover:text-sky-800" onClick={()=>addSocialEntry(platform)}><Plus className="mr-1.5 size-4"/>{viText(`Add another ${platform} link`)}</Button>
              </section>
            })}
          </div>
        </CardContent>
      </Card>
    )}
    <div className="grid gap-4 lg:grid-cols-[1fr_0.8fr]"><Card className="border-slate-200/80 shadow-sm"><CardHeader><CardTitle>Thông tin ưu đãi</CardTitle></CardHeader><CardContent className="grid gap-4 sm:grid-cols-2"><Detail label="Travel product" value={campaign.product}/><Detail label="Travel dates" value={campaign.dates}/><Detail label="Commission" value={`${campaign.commission} ${viText("per confirmed booking")}`}/><Detail label="Category" value={campaign.category}/><div className="sm:col-span-2"><Detail label="What travelers can expect" value={description.expectations}/></div></CardContent></Card><Card className="border-slate-200/80 shadow-sm"><CardHeader><CardTitle>{viText(participation?.status==="Active"?"Your campaign":"Participation terms")}</CardTitle><CardDescription>{viText(participation?.status==="Active"?"Manage your promotion and performance.":participation?.status==="Pending"?"Your participation request is awaiting review.":"Before you request to join")}</CardDescription></CardHeader><CardContent className="space-y-3 text-sm leading-6 text-slate-600"><p>Hoa hồng được tính cho các đơn hoàn tất ghi nhận qua liên kết giới thiệu đang hoạt động của bạn.</p><p>Hãy giới thiệu đúng thông tin sản phẩm. Đơn đặt dịch vụ đã hủy sẽ không được tính hoa hồng.</p>{participation?.status==="Active"?<div className="flex flex-col gap-2 pt-2"><Link href="/reseller/tracking-links" className="inline-flex min-h-10 items-center justify-center rounded-md bg-teal-800 px-4 text-sm font-medium text-white hover:bg-teal-900">Quản lý liên kết theo dõi <ArrowRight className="ml-2 size-4"/></Link><Link href={`/reseller/campaign-content?campaign=${encodeURIComponent(campaign.name)}`} className="inline-flex min-h-10 items-center justify-center rounded-md border border-slate-200 bg-white px-4 text-sm font-medium text-teal-900 hover:bg-slate-50">Lấy nội dung <ArrowRight className="ml-2 size-4"/></Link><Link href="/reseller/analytics" className="inline-flex min-h-10 items-center justify-center rounded-md border border-slate-200 bg-white px-4 text-sm font-medium text-teal-900 hover:bg-slate-50">Xem thống kê <ArrowRight className="ml-2 size-4"/></Link></div>:participation?.status==="Pending"?<div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50 p-4"><p className="font-semibold text-amber-950">Đang chờ duyệt</p><p className="text-xs leading-5 text-amber-900/80">Yêu cầu của bạn đã được gửi ngày {participation.joinedAt}. Bạn không thể gửi yêu cầu khác khi yêu cầu này đang được xét duyệt.</p>{backendMode&&liveApplication?.applicationId&&<Button type="button" variant="outline" size="sm" disabled={withdrawing} onClick={()=>void withdrawApplication()} className="w-full border-rose-200 bg-white text-rose-700 hover:bg-rose-50 hover:text-rose-800">{withdrawing?"Đang hủy yêu cầu...":"Hủy yêu cầu tham gia"}</Button>}</div>:<Button className="mt-2 w-full bg-teal-800 hover:bg-teal-900" onClick={()=>void applyToCampaign()}>Gửi yêu cầu tham gia chiến dịch</Button>}</CardContent></Card></div>
  </div>
}

function ResellerProfile() {
  const [saved,setSaved]=useState(false)
  const [name,setName]=useState("Jordan Lee")
  return <><PageHeading eyebrow="Reseller Portal" title={viText("Profile & settings")} description={viText("Manage the account information and partner notification preferences shown in your portal.")}/><form className="space-y-5" onSubmit={event=>{event.preventDefault();setSaved(true)}}><Card className="border-slate-200/80 shadow-sm"><CardHeader><CardTitle>{name||"Jordan Lee"}</CardTitle><CardDescription>{viText("Account information")}</CardDescription></CardHeader><CardContent className="grid gap-4 sm:grid-cols-2"><div className="space-y-2"><Label htmlFor="profile-name">{viText("Full name")}</Label><Input id="profile-name" value={name} onChange={event=>setName(event.target.value)}/></div><div className="space-y-2"><Label htmlFor="profile-email">{viText("Email address")}</Label><Input id="profile-email" type="email" defaultValue="jordan@partner.example"/></div><div className="space-y-2"><Label htmlFor="profile-phone">{viText("Phone")}</Label><Input id="profile-phone" defaultValue="+84 90 555 0182"/></div><div className="space-y-2"><Label htmlFor="profile-website">{viText("Website / social profile")}</Label><Input id="profile-website" defaultValue="instagram.com/jordantravels"/></div><div className="space-y-2 sm:col-span-2"><Label htmlFor="profile-about">{viText("About you")}</Label><Textarea id="profile-about" rows={4} defaultValue={viText("I share thoughtful trips and local discoveries with a community of curious travelers.")}/></div></CardContent></Card><Card className="border-slate-200/80 shadow-sm"><CardHeader><CardTitle>{viText("Account preferences")}</CardTitle><CardDescription>{viText("Manage illustrative account notifications.")}</CardDescription></CardHeader><CardContent className="space-y-3">{["Campaign updates","Commission summaries","Product announcements"].map((item,index)=><label key={item} className="flex items-center justify-between gap-3 rounded-lg border border-slate-100 p-3 text-sm"><span>{viText(item)}</span><input type="checkbox" defaultChecked={index!==2} className="size-4 accent-teal-800"/></label>)}</CardContent></Card><div className="flex items-center gap-3"><Button type="submit" className="bg-teal-800 hover:bg-teal-900">{viText("Save changes")}</Button>{saved&&<p role="status" className="text-sm text-emerald-800">{viText("Profile changes saved in this preview only.")}</p>}</div></form></>
}

function Field({label,children}:{label:string;children:React.ReactNode}) { return <div className="space-y-2"><Label>{label}</Label>{children}</div> }

export function TenantSpecialPage({ slug, campaignName }: { slug: string; campaignName?: string }) {
  if(slug==="products")return <TenantProductsPage/>
  if(slug==="campaign-create")return <CampaignCreate/>
  if(slug==="campaign-detail")return <CampaignDetail campaignName={campaignName}/>
  if(slug==="ai-content")return <TenantAiContent/>
  if(slug==="settings")return <TenantSettings/>
  return <PageHeading eyebrow="Tenant workspace" title={viText("Page not found")} description="Choose a page from the tenant workspace navigation."/>
}

type ProductRecord = { id:number; name:string; category:string; destination:string; description:string; price:string; currency:string; status:string }
const initialProducts:ProductRecord[] = [
  {id:1,name:"Ha Long Bay · 2 night cruise",category:"Tours & cruises",destination:"Ha Long Bay, Vietnam",description:"A two-night cruise through the limestone karsts of Ha Long Bay.",price:"289",currency:"USD",status:"Active"},
  {id:2,name:"Hoi An · Lantern Town Stay",category:"Hotels",destination:"Hoi An, Vietnam",description:"A thoughtful riverside stay near Hoi An's lantern-lit old town.",price:"146",currency:"USD",status:"Active"},
  {id:3,name:"Da Nang · Coast & Cuisine",category:"Packages",destination:"Da Nang, Vietnam",description:"A coastal escape with local food and time by the sea.",price:"420",currency:"USD",status:"Active"},
]

export function TenantProductsPage() {
  const [products,setProducts]=useState(initialProducts)
  const [query,setQuery]=useState("")
  const [category,setCategory]=useState("All categories")
  const [dialog,setDialog]=useState<"create"|"edit"|"view"|null>(null)
  const [activeId,setActiveId]=useState<number|null>(null)
  const [form,setForm]=useState({name:"",category:"",destination:"",description:"",price:"",currency:"USD",status:"Active"})
  const source=tenantTables.products
  const filtered=products.filter(item=>`${item.name} ${item.category} ${item.destination}`.toLowerCase().includes(query.toLowerCase())&&(category==="All categories"||item.category===category))
  const activeProduct=products.find(item=>item.id===activeId)
  function startCreate(){setActiveId(null);setForm({name:"",category:"",destination:"",description:"",price:"",currency:"USD",status:"Active"});setDialog("create")}
  function startRecord(product:ProductRecord,mode:"edit"|"view"){setActiveId(product.id);setForm({name:product.name,category:product.category,destination:product.destination,description:product.description,price:product.price,currency:product.currency,status:product.status});setDialog(mode)}
  function save(event:React.FormEvent<HTMLFormElement>){event.preventDefault();const next:ProductRecord={id:activeId??Date.now(),...form};setProducts(current=>activeId?current.map(product=>product.id===activeId?next:product):[next,...current]);setDialog(null)}
  const currencyLabel=(currency:string,price:string)=>currency==="USD"?`$${price}`:currency==="EUR"?`€${price}`:currency==="GBP"?`£${price}`:`${Number(price).toLocaleString("vi-VN")} ₫`
  return <><div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-[.15em] text-teal-800">{viText("Tenant workspace")}</p><h1 className="mt-1 text-3xl font-semibold tracking-tight">{source.title}</h1><p className="mt-1 text-sm text-slate-500">{viText("Illustrative travel partner workspace · Sample data")}</p></div><Button onClick={startCreate} className="bg-teal-800 hover:bg-teal-900">{viText("Add product")}</Button></div><Card className="border-slate-200/80 shadow-sm"><CardContent className="space-y-4 pt-5"><div className="flex flex-col gap-3 sm:flex-row"><Input type="search" aria-label={viText("Search products")} placeholder={viText("Search products")} value={query} onChange={event=>setQuery(event.target.value)} className="sm:max-w-md"/><select aria-label={viText("Filter by category")} className={inputClass} value={category} onChange={event=>setCategory(event.target.value)}><option>{viText("All categories")}</option><option>{viText("Hotels")}</option><option>Tour và du thuyền</option><option>{viText("Packages")}</option></select></div><div className="overflow-x-auto"><table className="w-full min-w-[700px] text-left text-sm"><thead><tr className="border-b text-xs text-slate-500">{source.columns.map(label=><th key={label} className="pb-3 font-medium">{label}</th>)}</tr></thead><tbody>{filtered.map(product=><tr key={product.id} className="border-b last:border-0"><td className="py-3.5 font-medium">{product.name}</td><td className="py-3.5 text-slate-600">{product.category}</td><td className="py-3.5 text-slate-600">{currencyLabel(product.currency,product.price)}</td><td className="py-3.5"><Badge className={product.status==="Active"?"bg-emerald-50 text-emerald-800":"bg-slate-100 text-slate-700"}>{product.status}</Badge></td><td className="py-3.5"><Button size="sm" variant="link" className="px-1" onClick={()=>startRecord(product,"view")}>{viText("View")}</Button><Button size="sm" variant="link" className="px-1 text-teal-800" onClick={()=>startRecord(product,"edit")}>{viText("Edit")}</Button></td></tr>)}</tbody></table>{filtered.length===0&&<p className="py-8 text-center text-sm text-slate-500">{viText("No products match your search.")}</p>}</div></CardContent></Card><p className="text-xs text-slate-400">{viText("Illustrative sample data · No live account, email or tracking functions")}</p>
    {dialog&&<div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#14291f]/55 p-3 backdrop-blur-md sm:p-6" onMouseDown={event=>{if(event.target===event.currentTarget)setDialog(null)}}>
      <Card role="dialog" aria-modal="true" aria-labelledby="product-dialog-title" className="my-auto w-full max-w-5xl overflow-hidden rounded-[26px] border border-white/80 bg-white p-0 shadow-[0_32px_100px_-28px_rgba(17,44,29,0.55)]">
        <CardHeader className="border-b border-slate-200 bg-white px-6 py-5 sm:px-8 sm:py-6">
          <div className="flex items-start justify-between gap-5">
            <div className="flex items-start gap-4">
              <span className="grid size-11 shrink-0 place-items-center rounded-xl border border-[#dce8d8] bg-[#f1f6ee] text-[#4c7353]"><PackagePlus className="size-5" strokeWidth={1.8}/></span>
              <div>
                <p className="mb-1 text-[10px] font-semibold uppercase tracking-[.12em] text-[#68816b]">{viText("Product catalogue")}</p>
                <CardTitle id="product-dialog-title" className="text-[23px] font-semibold tracking-tight text-slate-900 sm:text-[26px]">{dialog==="create"?"Add product":dialog==="edit"?"Edit product":"Product details"}</CardTitle>
                <CardDescription className="mt-1.5 max-w-xl text-[13px] leading-5 text-slate-500">{viText("Add the product details and pricing that reseller partners need to promote your offer.")}</CardDescription>
              </div>
            </div>
            <Button size="icon" variant="ghost" onClick={()=>setDialog(null)} aria-label={viText("Close product form")} className="size-9 shrink-0 rounded-lg border border-slate-200 bg-white text-slate-500 transition hover:bg-slate-50 hover:text-slate-900"><X className="size-4"/></Button>
          </div>
        </CardHeader>

        {dialog==="view"&&activeProduct?<CardContent className="grid gap-5 p-6 sm:grid-cols-2 sm:p-9">{[["Product name",activeProduct.name],["Category",activeProduct.category],["Destination",activeProduct.destination],["Retail price",currencyLabel(activeProduct.currency,activeProduct.price)],["Currency",activeProduct.currency],["Status",activeProduct.status],["Description",activeProduct.description]].map(([label,value])=><div key={label} className="rounded-2xl border border-slate-100 bg-gradient-to-br from-white to-[#f7faf6] p-4"><p className="mb-1 text-[10px] font-bold uppercase tracking-[.12em] text-slate-400">{label}</p><p className="text-sm font-medium leading-6 text-slate-800">{value}</p></div>)}<div className="flex gap-2 pt-1 sm:col-span-2"><Button onClick={()=>startRecord(activeProduct,"edit")} className="h-11 rounded-xl bg-[#426c4d] px-5 font-semibold shadow-md shadow-emerald-950/10 hover:bg-[#345b40]">{viText("Edit product")}</Button><Button variant="outline" onClick={()=>setDialog(null)} className="h-11 rounded-xl px-5">{viText("Close")}</Button></div></CardContent>:<form onSubmit={save}>
          <div className="grid lg:grid-cols-[minmax(0,1fr)_290px]">
            <div className="space-y-7 p-6 sm:p-8">
              <section className="space-y-4">
                <div className="flex items-center gap-3"><span className="grid size-9 place-items-center rounded-xl bg-[#edf5e9] text-[#557957]"><Tag className="size-4"/></span><div><h3 className="text-sm font-semibold text-slate-800">{viText("Product essentials")}</h3><p className="text-xs text-slate-500">{viText("Start with a clear name and destination.")}</p></div></div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Product name *"><Input required maxLength={100} autoComplete="off" placeholder={viText("e.g. Ha Long Bay escape")} value={form.name} onChange={event=>setForm(current=>({...current,name:event.target.value}))} className="h-12 rounded-xl border-slate-200 bg-white px-4 text-sm shadow-sm transition placeholder:text-slate-400 focus-visible:border-[#789979] focus-visible:ring-4 focus-visible:ring-[#e6efe2]"/></Field>
                  <Field label="Category *"><select required className={inputClass+" h-12 w-full rounded-xl border-slate-200 bg-white px-4 text-sm shadow-sm transition focus:border-[#789979] focus:outline-none focus:ring-4 focus:ring-[#e6efe2]"} value={form.category} onChange={event=>setForm(current=>({...current,category:event.target.value}))}><option value="">{viText("Select category")}</option><option>{viText("Hotels")}</option><option>Tour và du thuyền</option><option>{viText("Packages")}</option></select></Field>
                  <div className="sm:col-span-2"><Field label="Destination *"><div className="relative"><MapPin className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-[#789979]"/><Input required maxLength={100} placeholder={viText("e.g. Ha Long Bay, Vietnam")} value={form.destination} onChange={event=>setForm(current=>({...current,destination:event.target.value}))} className="h-12 rounded-xl border-slate-200 bg-white pl-11 pr-4 text-sm shadow-sm transition placeholder:text-slate-400 focus-visible:border-[#789979] focus-visible:ring-4 focus-visible:ring-[#e6efe2]"/></div></Field></div>
                  <div className="sm:col-span-2"><Field label="Description *"><Textarea required maxLength={500} rows={3} placeholder={viText("Describe what is included and what makes this experience special.")} value={form.description} onChange={event=>setForm(current=>({...current,description:event.target.value}))} className="min-h-28 rounded-xl border-slate-200 bg-white px-4 py-3 text-sm leading-6 shadow-sm transition placeholder:text-slate-400 focus-visible:border-[#789979] focus-visible:ring-4 focus-visible:ring-[#e6efe2]"/></Field></div>
                </div>
              </section>

              <section className="space-y-4 border-t border-slate-100 pt-6">
                <div className="flex items-center gap-3"><span className="grid size-9 place-items-center rounded-xl bg-[#fff5df] text-[#a57931]"><CircleDollarSign className="size-4"/></span><div><h3 className="text-sm font-semibold text-slate-800">Giá và trạng thái hiển thị</h3><p className="text-xs text-slate-500">{viText("Set your retail price and listing status.")}</p></div></div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Retail price *"><Input required type="number" min="0.01" step="0.01" placeholder="0.00" value={form.price} onChange={event=>setForm(current=>({...current,price:event.target.value}))} className="h-12 rounded-xl border-slate-200 bg-white px-4 text-sm shadow-sm transition placeholder:text-slate-400 focus-visible:border-[#789979] focus-visible:ring-4 focus-visible:ring-[#e6efe2]"/></Field>
                  <Field label="Currency *"><select className={inputClass+" h-12 w-full rounded-xl border-slate-200 bg-white px-4 text-sm shadow-sm transition focus:border-[#789979] focus:outline-none focus:ring-4 focus:ring-[#e6efe2]"} value={form.currency} onChange={event=>setForm(current=>({...current,currency:event.target.value}))}><option value="USD">{viText("USD — US Dollar")}</option><option value="VND">{viText("VND — Vietnamese Dong")}</option><option value="EUR">{viText("EUR — Euro")}</option><option value="GBP">{viText("GBP — British Pound")}</option></select></Field>
                  <Field label="Status *"><select className={inputClass+" h-12 w-full rounded-xl border-slate-200 bg-white px-4 text-sm shadow-sm transition focus:border-[#789979] focus:outline-none focus:ring-4 focus:ring-[#e6efe2]"} value={form.status} onChange={event=>setForm(current=>({...current,status:event.target.value}))}><option>{viText("Active")}</option><option>{viText("Draft")}</option></select></Field>
                </div>
              </section>
            </div>

            <aside className="border-t border-slate-200 bg-[#f8faf7] p-6 sm:p-8 lg:border-l lg:border-t-0 lg:p-6">
              <div className="mb-3 flex items-center gap-2 text-xs font-semibold text-slate-700"><Eye className="size-4 text-[#648366]"/> {viText("Partner listing preview")}</div>
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="mb-4 flex items-center justify-between gap-3"><span className="rounded-md bg-slate-100 px-2.5 py-1 text-[10px] font-semibold text-slate-600">{form.category||"Category"}</span><span className={`rounded-md px-2.5 py-1 text-[10px] font-semibold ${form.status==="Active"?"bg-emerald-50 text-emerald-800":"bg-amber-50 text-amber-800"}`}>{form.status}</span></div>
                <h3 className="text-[17px] font-semibold leading-6 text-slate-900">{form.name||"Product name"}</h3>
                <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-500"><MapPin className="size-3.5 text-slate-400"/>{form.destination||"Destination"}</p>
                <p className="mt-4 min-h-[72px] border-t border-slate-100 pt-3 text-xs leading-5 text-slate-600">{form.description||"The product description will appear here for your reseller partners."}</p>
                <div className="mt-4 flex items-end justify-between gap-3 border-t border-slate-100 pt-4"><span className="text-[11px] text-slate-500">{viText("Retail price")}</span><strong className="text-xl font-semibold tracking-tight text-slate-900">{currencyLabel(form.currency,form.price||"0")}</strong></div>
              </div>
              <div className="mt-4 rounded-xl border border-slate-200 bg-white p-4"><div className="flex items-start gap-2.5"><BadgeCheck className="mt-0.5 size-4 shrink-0 text-[#648366]"/><p className="text-[11px] leading-5 text-slate-500">{viText("This summary updates as you edit the product information.")}</p></div></div>
            </aside>
          </div>
          <div className="flex flex-col-reverse gap-3 border-t border-slate-100 bg-white px-6 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-8"><p className="text-xs text-slate-400">{viText("Required fields are marked with")} <span className="font-semibold text-slate-600">*</span></p><div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={()=>setDialog(null)} className="h-10 rounded-lg border-slate-200 px-4">{viText("Cancel")}</Button><Button type="submit" className="h-10 rounded-lg bg-[#416a4b] px-4 font-medium text-white shadow-sm transition hover:bg-[#355a3e]">{dialog==="create"?"Add product":"Save changes"}<ArrowRight className="ml-2 size-4"/></Button></div></div>
        </form>}
      </Card>
    </div>}
  </>
}

export function ResellerSpecialPage({ slug, campaignName, campaignId, returnTo }: { slug: string; campaignName?: string; campaignId?: string; returnTo?: string }) {
  if(slug==="campaign-marketplace")return <Marketplace/>
  if(slug==="campaign-detail")return <ResellerCampaignDetail key={campaignName??resellerCampaignCards[0].name} campaignName={campaignName} campaignId={campaignId} returnTo={returnTo}/>
  if(slug==="campaign-content"||slug==="campaign-videos")return <ResellerCampaignVideos key={campaignName??storefrontJourneys[0].title} campaignName={campaignName}/>
  if(slug==="profile-settings")return <ResellerProfile/>
  if(slug==="ai-content")return <ResellerAiLibrary/>
  return <PageHeading eyebrow="Reseller Portal" title={viText("Page not found")} description="Choose a page from the reseller navigation."/>
}

function ResellerCampaignVideos({ campaignName }: { campaignName?: string }) {
  const journey = storefrontJourneys.find((item) => item.title === campaignName) ?? storefrontJourneys[0]
  const videoOptions = [
    { id: "highlights", title: `${journey.short} highlights`, duration: "15 sec", format: "Vertical · 9:16", scene: `Open with a sweeping view of ${journey.short}, then introduce the trip's standout moments.` },
    { id: "experience", title: "The experience", duration: "30 sec", format: "Vertical · 9:16", scene: `Show travelers enjoying the experience: ${journey.description}` },
    { id: "story", title: "A slower way to travel", duration: "60 sec", format: "Landscape · 16:9", scene: `Tell a calm travel story around ${journey.short}, its local atmosphere, and ${journey.duration.toLowerCase()}.` },
  ]
  const [selectedVideoId, setSelectedVideoId] = useState(videoOptions[0].id)
  const [assetTab, setAssetTab] = useState<"all" | "content" | "videos">("all")
  const [copied, setCopied] = useState(false)
  const [saved, setSaved] = useState(false)
  const selectedVideo = videoOptions.find((video) => video.id === selectedVideoId) ?? videoOptions[0]
  const videoBrief = `T\u1ea1o video qu\u1ea3ng b\u00e1 du l\u1ecbch ${selectedVideo.duration}, \u0111\u1ecbnh d\u1ea1ng ${viText(selectedVideo.format)}, cho ${viText(journey.title)}. ${viText(selectedVideo.scene)} S\u1eed d\u1ee5ng h\u00ecnh \u1ea3nh du l\u1ecbch gi\u00e0u c\u1ea3m x\u00fac, \u00e1nh s\u00e1ng t\u1ef1 nhi\u00ean \u1ea5m \u00e1p v\u00e0 k\u1ebft th\u00fac b\u1eb1ng l\u1eddi m\u1eddi kh\u00e1m ph\u00e1 chi\u1ebfn d\u1ecbch.`

  async function copyBrief() {
    try {
      await navigator.clipboard.writeText(videoBrief)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      setCopied(false)
    }
  }

  const tabs = [{ id: "all" as const, label: "Tất cả tài nguyên" }, { id: "content" as const, label: "Nội dung" }, { id: "videos" as const, label: "Video" }]

  return <>
    <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
      <div>
        <Link href="/reseller/my-campaigns" className="mb-3 inline-flex items-center gap-1.5 text-sm font-medium text-teal-800 hover:underline"><ArrowRight className="size-4 rotate-180"/>{viText("Back to my campaigns")}</Link>
        <PageHeading eyebrow="Campaign assets" title={viText("Content Library")} description={`${viText("Discover and download marketing assets for")} ${viText(journey.title)}.`}/>
      </div>
      <Badge className="bg-emerald-50 text-emerald-800">{viText(journey.title === campaignName ? "Campaign selected" : "Sample campaign")}</Badge>
    </div>

    <Card className="overflow-hidden rounded-2xl border-slate-200/80 bg-white shadow-sm">
      <CardHeader className="pb-4">
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-teal-50 text-teal-800"><Library className="size-5"/></span>
          <div><CardTitle>{viText("Content Library")}</CardTitle><CardDescription className="mt-1">{viText("Discover and download campaign marketing assets")}</CardDescription></div>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        <div role="tablist" aria-label={viText("Campaign asset type")} className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1">
          {tabs.map(tab=><button key={tab.id} type="button" role="tab" aria-selected={assetTab===tab.id} onClick={()=>setAssetTab(tab.id)} className={`min-h-11 rounded-lg px-3 text-sm font-medium transition ${assetTab===tab.id?"bg-white text-teal-900 shadow-sm":"text-slate-600 hover:text-slate-900"}`}>{viText(tab.label)}</button>)}
        </div>

        {assetTab==="all"&&<div className="grid gap-4 sm:grid-cols-2">
          <button type="button" onClick={()=>setAssetTab("content")} className="group rounded-2xl border border-slate-200 bg-white p-5 text-left transition hover:border-teal-300 hover:bg-teal-50/40 hover:shadow-sm">
            <span className="grid size-10 place-items-center rounded-xl bg-sky-50 text-sky-700"><FileText className="size-5"/></span>
            <span className="mt-3 block text-base font-semibold text-slate-900">{viText("Social Content")}</span><span className="mt-1 block text-sm text-slate-500">{viText("Captions, post copy, hashtags")}</span>
            <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-teal-800">{viText("Browse content")} <ArrowRight className="size-4 transition group-hover:translate-x-0.5"/></span>
          </button>
          <button type="button" onClick={()=>setAssetTab("videos")} className="group rounded-2xl border border-slate-200 bg-white p-5 text-left transition hover:border-teal-300 hover:bg-teal-50/40 hover:shadow-sm">
            <span className="grid size-10 place-items-center rounded-xl bg-violet-50 text-violet-700"><Clapperboard className="size-5"/></span>
            <span className="mt-3 block text-base font-semibold text-slate-900">{viText("Marketing Videos")}</span><span className="mt-1 block text-sm text-slate-500">{viText("Campaign videos, reels, shorts")}</span>
            <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-teal-800">{viText("Browse videos")} <ArrowRight className="size-4 transition group-hover:translate-x-0.5"/></span>
          </button>
        </div>}

        {(assetTab==="all"||assetTab==="content")&&<section className="space-y-4 border-t border-slate-100 pt-6">
          <div className="flex items-center gap-3"><span className="grid size-9 place-items-center rounded-lg bg-sky-50 text-sky-700"><FileText className="size-4"/></span><div><h2 className="font-semibold text-slate-900">{viText("Social Content")}</h2><p className="text-sm text-slate-500">{viText("Captions, post copy, hashtags")}</p></div></div>
          <ResellerAiLibrary key={journey.key} embedded campaignName={journey.title}/>
        </section>}

        {(assetTab==="all"||assetTab==="videos")&&<section className="space-y-4 border-t border-slate-100 pt-6">
          <div className="flex items-center gap-3"><span className="grid size-9 place-items-center rounded-lg bg-violet-50 text-violet-700"><Clapperboard className="size-4"/></span><div><h2 className="font-semibold text-slate-900">{viText("Marketing Videos")}</h2><p className="text-sm text-slate-500">{viText("Campaign videos, reels, shorts")}</p></div></div>
          <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(320px,.85fr)]">
            <Card className="border-slate-200/80 shadow-sm"><CardHeader><CardTitle>{viText("Available video concepts")}</CardTitle><CardDescription>{journey.title} · chọn video để xem thông tin</CardDescription></CardHeader><CardContent className="space-y-3">
              {videoOptions.map((video, index) => <button key={video.id} type="button" aria-pressed={selectedVideoId === video.id} onClick={() => { setSelectedVideoId(video.id); setCopied(false); setSaved(false) }} className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition ${selectedVideoId === video.id ? "border-teal-700 bg-teal-50/70 ring-2 ring-teal-700/10" : "border-slate-200 hover:border-teal-300 hover:bg-slate-50"}`}>
                <span className="relative grid size-20 shrink-0 place-items-center overflow-hidden rounded-lg bg-slate-900"><Image src={journey.image} alt="" fill sizes="80px" className={`object-cover ${index === 1 ? "object-center" : index === 2 ? "object-bottom" : "object-top"}`}/><span className="absolute inset-0 grid place-items-center bg-slate-950/35 text-white"><Video className="size-5"/></span><span className="absolute bottom-1 right-1 rounded bg-black/70 px-1 py-0.5 text-[9px] font-semibold text-white">{video.duration}</span></span>
                <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold text-slate-900">{video.title}</span><span className="mt-1 block text-xs text-slate-500">{video.format}</span><span className="mt-2 inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">{viText("Concept preview")}</span></span>
                <span className={`grid size-5 shrink-0 place-items-center rounded-full border ${selectedVideoId === video.id ? "border-teal-700 bg-teal-700 text-white" : "border-slate-300 text-transparent"}`}><Check className="size-3"/></span>
              </button>)}
              <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-950">{viText("These are selectable video concepts with campaign artwork and briefs. No playable or downloadable video files have been published for this campaign yet.")}</p>
            </CardContent></Card>
            <Card className="overflow-hidden border-slate-200/80 shadow-sm">
              <div className="relative aspect-video bg-slate-900"><Image src={journey.image} alt={`${journey.short} campaign artwork`} fill sizes="(max-width: 1280px) 100vw, 45vw" className="object-cover opacity-80"/><div className="absolute inset-0 grid place-items-center bg-slate-950/25"><span className="grid size-14 place-items-center rounded-full bg-white/95 text-teal-800 shadow-lg"><Video className="size-6"/></span></div><Badge className="absolute bottom-3 left-3 bg-white/95 text-slate-800">Concept preview · {selectedVideo.duration}</Badge></div>
              <CardHeader className="pb-3"><CardTitle>{selectedVideo.title}</CardTitle><CardDescription>{journey.title} · {selectedVideo.format}</CardDescription></CardHeader>
              <CardContent className="space-y-4"><div className="space-y-2"><Label htmlFor="campaign-video-brief">{viText("Selected video brief")}</Label><Textarea id="campaign-video-brief" readOnly value={videoBrief} rows={5} className="resize-none bg-slate-50 text-sm leading-6"/></div><div className="flex flex-wrap gap-2"><Button variant="outline" onClick={copyBrief}>{copied?<Check className="size-4"/>:<Copy className="size-4"/>}{copied?viText("Copied"):viText("Copy video brief")}</Button><Button className="bg-teal-800 hover:bg-teal-900" onClick={()=>setSaved(true)}>{saved?<Check className="size-4"/>:<Video className="size-4"/>}{saved?viText("Brief saved"):viText("Save selected brief")}</Button></div></CardContent>
            </Card>
          </div>
        </section>}
      </CardContent>
    </Card>
  </>
}

function ResellerAiLibrary({ embedded = false, campaignName }: { embedded?: boolean; campaignName?: string }) {
  const [query,setQuery]=useState("")
  const [campaign,setCampaign]=useState(campaignName??"All campaigns")
  const products=Array.from(new Set(publishedAiAssets.filter(asset=>!campaignName||asset.campaign===campaignName).map(asset=>asset.product)))
  const [product,setProduct]=useState(campaignName?products[0]??"All products":"All products")
  const [type,setType]=useState("All content types")
  const [language,setLanguage]=useState("All languages")
  const [feedback,setFeedback]=useState("")
  const [copiedAsset,setCopiedAsset]=useState("")
  const entries=useMemo(()=>publishedAiAssets.filter(asset=>(!campaignName||asset.campaign===campaignName)&&`${asset.copy} ${asset.campaign} ${asset.product} ${asset.type}`.toLowerCase().includes(query.toLowerCase())&&(campaignName||campaign==="All campaigns"||asset.campaign===campaign)&&(product==="All products"||asset.product===product)&&(type==="All content types"||asset.type===type)&&(language==="All languages"||asset.language===language)),[campaign,campaignName,language,product,query,type])
  async function copy(value:string,key:string){try{await navigator.clipboard.writeText(value);setFeedback("");setCopiedAsset(key);window.setTimeout(()=>setCopiedAsset(current=>current===key?"":current),1600)}catch{setFeedback("Clipboard access is unavailable in this browser context.")}}
  return <>{!embedded&&<PageHeading eyebrow="Reseller Portal" title={viText("AI Content Library")} description={viText("Browse and copy campaign assets published by your travel partners.")}/>}<div id={embedded?"campaign-content":undefined}><Card className="border-slate-200/80 shadow-sm"><CardContent className="grid gap-3 p-5 sm:grid-cols-2 xl:grid-cols-5">{!campaignName&&<Pick label="Campaign" value={campaign} setValue={setCampaign} options={["All campaigns",...publishedAiAssets.map(item=>item.campaign)]}/>}<Pick label="Product" value={product} setValue={setProduct} options={campaignName?products:["All products",...products]}/><Pick label="Content type" value={type} setValue={setType} options={["All content types","Social caption","Promotional description","Hashtag suggestions"]}/><Pick label="Language" value={language} setValue={setLanguage} options={["All languages","English","Vietnamese"]}/><div className="space-y-2"><Label htmlFor="published-search">{viText("Search")}</Label><Input id="published-search" type="search" aria-label={viText("Search published copy")} placeholder={viText("Search published copy")} value={query} onChange={event=>setQuery(event.target.value)}/></div></CardContent></Card><div className="mt-5 grid gap-5 lg:grid-cols-2">{entries.map(asset=><Card key={`${asset.campaign}-${asset.type}`} className="border-slate-200/80 shadow-sm"><CardHeader><div className="flex items-start justify-between gap-2"><div><CardTitle className="text-base">{viText(asset.type)}</CardTitle><CardDescription className="mt-1">{viText(asset.campaign)} · {viText(asset.product)}</CardDescription></div><Badge variant="outline">{viText(asset.language)}</Badge></div></CardHeader><CardContent><p className="rounded-lg bg-slate-50 p-4 text-sm leading-6 text-slate-700">{viText(asset.copy)}</p><div className="mt-3 flex items-center justify-between text-xs text-slate-500"><span>{viText(asset.tone)}</span><Button size="sm" variant="outline" onClick={()=>copy(asset.copy,`${asset.campaign}-${asset.type}`)}>{copiedAsset===`${asset.campaign}-${asset.type}`?<Check className="size-3.5"/>:<Copy className="size-3.5"/>}{copiedAsset===`${asset.campaign}-${asset.type}`?"Đã sao chép":"Sao chép"}</Button></div></CardContent></Card>)}</div>{feedback&&<p role="status" className="text-sm text-red-700">{feedback}</p>}{entries.length===0&&<p className="mt-5 rounded-xl border border-slate-200 bg-white px-5 py-8 text-center text-sm text-slate-500">{viText("No published copy matches this campaign and the current filters.")}</p>}</div></>
}

export function AccountSpecialPage({ page }: { page:string }) { return page==="profile"?<SharedProfile/>:page==="notifications"?<SharedNotifications/>:<PageHeading eyebrow="Account" title={viText("Page not found")} description="Choose a profile or notifications page."/> }

function SharedProfile() {
  const [saved,setSaved]=useState(false)
  return <><PageHeading eyebrow="Account" title={viText("Your profile")} description="Update your profile information and account preferences."/><form className="space-y-5" onSubmit={event=>{event.preventDefault();setSaved(true)}}><Card className="border-slate-200/80 shadow-sm"><CardHeader><CardTitle>{viText("Jordan Lee")}</CardTitle><CardDescription>{viText("Profile information")}</CardDescription></CardHeader><CardContent className="grid gap-4 sm:grid-cols-2"><Field label="Full name"><Input defaultValue="Jordan Lee"/></Field><Field label="Email address"><Input type="email" defaultValue="jordan@partner.example"/></Field><Field label="Phone"><Input defaultValue="+84 90 555 0182"/></Field><Field label="Website / social profile"><Input defaultValue="instagram.com/jordantravels"/></Field><div className="space-y-2 sm:col-span-2"><Label>{viText("About you")}</Label><Textarea rows={4} defaultValue={viText("I share thoughtful trips and local discoveries with a community of curious travelers.")}/></div></CardContent></Card><Card className="border-slate-200/80 shadow-sm"><CardHeader><CardTitle>{viText("Account preferences")}</CardTitle><CardDescription>{viText("Manage illustrative account notifications.")}</CardDescription></CardHeader><CardContent className="space-y-3">{["Campaign updates","Commission summaries","Product announcements"].map((item,index)=><label key={item} className="flex items-center justify-between rounded-lg border border-slate-100 p-3 text-sm">{viText(item)}<input type="checkbox" defaultChecked={index!==2} className="size-4 accent-teal-800"/></label>)}</CardContent></Card><div className="flex items-center gap-3"><Button type="submit" className="bg-teal-800 hover:bg-teal-900">{viText("Save changes")}</Button>{saved&&<p role="status" className="text-sm text-emerald-800">{viText("Profile changes saved in this preview only.")}</p>}</div></form></>
}

function SharedNotifications() {
  const [items,setItems]=useState([{title:"New booking attributed",category:"Booking update",text:"A Ha Long Bay booking matched your partner network.",details:"A traveler completed a booking through your Ha Long Bay partner referral. The booking has been attributed to your network and is awaiting the usual review before commission is finalized.",time:"12 minutes ago",unread:true},{title:"Campaign application received",category:"Partner activity",text:"Coastline Journeys applied to Hoi An Lantern Season.",details:"Coastline Journeys has requested to join the Hoi An Lantern Season campaign. The tenant campaign manager can review the partner application and decide whether to approve it.",time:"Yesterday",unread:true},{title:"Commission approved",category:"Commission update",text:"A $42 commission is ready for payout.",details:"A commission of $42 for a completed booking has been approved. It is now included in the amount ready for payout.",time:"13 Oct 2026",unread:false},{title:"New campaign available",category:"Campaign update",text:"Phu Quoc Island Escape is open to partners.",details:"The Phu Quoc Island Escape campaign is available for partners to review. Open Campaign Marketplace to see its travel details and commission terms.",time:"12 Oct 2026",unread:false}])
  const [filter,setFilter]=useState("All notifications")
  const [selectedItem,setSelectedItem]=useState<(typeof items)[number]|null>(null)
  const visible=items.filter(item=>filter==="All notifications"||(filter==="Unread"&&item.unread)||(filter==="Read"&&!item.unread))
  return <><div className="flex flex-wrap items-end justify-between gap-3"><PageHeading eyebrow="Account" title={viText("Notifications")} description="Recent booking, campaign and commission updates."/><Button variant="outline" onClick={()=>setItems(current=>current.map(item=>({...item,unread:false})))}>{viText("Mark all as read")}</Button></div><div className="mb-4"><select className={inputClass} aria-label={viText("Filter notifications")} value={filter} onChange={event=>setFilter(event.target.value)}><option>{viText("All notifications")}</option><option>{viText("Unread")}</option><option>{viText("Read")}</option></select></div><div className="space-y-3">{visible.map(item=><Card key={item.title} className="border-slate-200/80 shadow-sm"><CardContent className="flex flex-col gap-3 py-4 sm:flex-row sm:items-start"><span className={`mt-1 size-2.5 shrink-0 rounded-full ${item.unread?"bg-teal-700":"bg-slate-200"}`}/><div className="min-w-0 flex-1"><p className="font-semibold">{viText(item.title)}</p><p className="mt-1 text-sm text-slate-600">{viText(item.text)}</p><p className="mt-2 text-xs text-slate-400">{item.time}</p></div><div className="flex shrink-0 items-center gap-1 self-end sm:self-auto"><Button size="sm" variant="outline" className="gap-1.5" onClick={()=>setSelectedItem(item)}><Eye className="size-3.5"/>{viText("View details")}</Button>{item.unread&&<Button size="sm" variant="ghost" onClick={()=>setItems(current=>current.map(row=>row.title===item.title?{...row,unread:false}:row))}>{viText("Mark read")}</Button>}</div></CardContent></Card>)}</div>{visible.length===0&&<p className="py-8 text-center text-sm text-slate-500">{viText("No notifications in this view.")}</p>}<Dialog open={selectedItem!==null} onOpenChange={(open)=>{if(!open)setSelectedItem(null)}}><DialogContent className="gap-0 overflow-hidden rounded-2xl border border-slate-200 bg-white p-0 shadow-2xl sm:max-w-xl"><DialogHeader className="relative overflow-hidden border-b border-emerald-100 bg-[linear-gradient(125deg,#f2f8f2_0%,#f8fbf8_58%,#fff8e9_100%)] px-6 pb-5 pt-6"><div aria-hidden="true" className="absolute -right-8 -top-12 size-40 rounded-full bg-emerald-100/50 blur-2xl"/><div className="relative flex items-start gap-4"><span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-white text-emerald-800 shadow-sm ring-1 ring-emerald-100"><BellRing className="size-5"/></span><div className="min-w-0 flex-1 pt-0.5"><div className="mb-2 flex flex-wrap items-center gap-2"><span className="text-[10px] font-bold uppercase tracking-[.16em] text-emerald-800">{selectedItem?.category}</span><span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${selectedItem?.unread?"bg-amber-100 text-amber-900":"bg-white/80 text-slate-500 ring-1 ring-slate-200"}`}>{viText(selectedItem?.unread?"Unread":"Read")}</span></div><DialogTitle className="pr-8 text-xl font-semibold leading-7 tracking-tight text-slate-900">{viText(selectedItem?.title)}</DialogTitle><DialogDescription className="mt-1.5 text-xs text-slate-500">{viText("Received")} {selectedItem?.time}</DialogDescription></div></div></DialogHeader><div className="px-6 py-5"><p className="text-[10px] font-bold uppercase tracking-[.14em] text-slate-400">{viText("Summary")}</p><p className="mt-2 text-sm font-semibold leading-6 text-slate-800">{viText(selectedItem?.text)}</p><div className="mt-4 rounded-xl border border-slate-200/80 bg-slate-50/80 p-4"><p className="text-[10px] font-bold uppercase tracking-[.14em] text-slate-400">{viText("What happened")}</p><p className="mt-2 text-sm leading-6 text-slate-600">{viText(selectedItem?.details)}</p></div><div className="mt-4 flex items-center gap-2 text-xs text-slate-500"><span className="size-1.5 rounded-full bg-emerald-600"/>{viText("Workspace notification")}</div></div><DialogFooter className="mx-0 mb-0 border-t border-slate-100 bg-white px-6 py-4"><DialogClose render={<Button variant="outline" className="h-9 rounded-lg px-4"/>}>{viText("Close details")}</DialogClose></DialogFooter></DialogContent></Dialog></>
}
