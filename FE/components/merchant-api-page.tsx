"use client"
/* eslint-disable @typescript-eslint/no-explicit-any */

import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react"
import { merchantApi } from "@/lib/merchant/api"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { LoaderCircle, Plus, RefreshCw, Search, Download, Eye, Pencil, Archive, Copy, Check } from "lucide-react"

export type MerchantResource = "products" | "campaigns" | "resellers" | "tracking-attribution" | "commissions" | "conversion-review" | "bookings" | "payouts" | "vouchers" | "knowledge-documents" | "campaign-reports" | "reseller-reports"
type Resource = MerchantResource
type AnyRow = Record<string, any>
const configs: Record<Resource, { title: string; description: string; fields: string[] }> = {
  products: { title: "Sản phẩm", description: "Quản lý sản phẩm và dịch vụ du lịch.", fields: ["title","description","categoryCode","destinationCode","price","currency","availabilityStatus","officialCheckoutUrl"] },
  campaigns: { title: "Chiến dịch", description: "Tạo chiến dịch và quản lý điều kiện cộng tác.", fields: ["productId","title","description","commissionType","commissionRate","commissionCurrency","cookieWindowDays","termsText","startDate","endDate"] },
  resellers: { title: "Cộng tác viên", description: "Danh sách cộng tác viên và yêu cầu tham gia chiến dịch.", fields: [] },
  "tracking-attribution": { title: "Theo dõi và ghi nhận", description: "Các lượt đặt chỗ được ghi nhận qua cộng tác viên.", fields: [] },
  commissions: { title: "Hoa hồng", description: "Theo dõi và cập nhật trạng thái hoa hồng.", fields: [] },
  "conversion-review": { title: "Duyệt chuyển đổi", description: "Xem xét đơn đặt dịch vụ và quyết định xác nhận chuyển đổi.", fields: [] },
  bookings: { title: "Đơn đặt dịch vụ", description: "Tra cứu đơn đặt dịch vụ phát sinh trong doanh nghiệp.", fields: [] },
  payouts: { title: "Chi trả", description: "Quản lý các đợt chi trả hoa hồng.", fields: [] },
  vouchers: { title: "Mã ưu đãi", description: "Tạo và quản lý voucher cho chiến dịch.", fields: ["code","name","description","discountType","discountValue","maxDiscountAmount","minOrderAmount","usageLimit","perCustomerLimit","startsAt","expiresAt","campaignApplicationId"] },
  "knowledge-documents": { title: "Tài liệu", description: "Tải lên và quản lý tài liệu cung cấp thông tin cho trợ lý.", fields: [] },
  "campaign-reports": { title: "Báo cáo chiến dịch", description: "Hiệu quả chiến dịch, đơn đặt dịch vụ, chuyển đổi và hoa hồng.", fields: [] },
  "reseller-reports": { title: "Báo cáo cộng tác viên", description: "Hiệu quả giới thiệu của từng cộng tác viên.", fields: [] },
}
const values = (response: any): AnyRow[] => Array.isArray(response) ? response : response?.items ?? response?.content ?? []
const text = (value: any) => value == null || value === "" ? "—" : typeof value === "object" ? JSON.stringify(value) : String(value)
const titleCase = (value: string) => value.replace(/([A-Z])/g, " $1").replace(/^./, (s) => s.toUpperCase())
const labelOf = (key: string) => ({
  id:"\u004d\u00e3", title:"\u0054\u00ea\u006e", name:"\u0054\u00ea\u006e", code:"\u004d\u00e3", status:"\u0054\u0072\u1ea1\u006e\u0067 \u0074\u0068\u00e1\u0069",
  availabilityStatus:"\u0054\u00ec\u006e\u0068 \u0074\u0072\u1ea1\u006e\u0067", campaignId:"\u004d\u00e3 \u0063\u0068\u0069\u1ebf\u006e \u0064\u1ecb\u0063\u0068",
  campaignTitle:"\u0043\u0068\u0069\u1ebf\u006e \u0064\u1ecb\u0063\u0068", campaignStatus:"\u0054\u0072\u1ea1\u006e\u0067 \u0074\u0068\u00e1\u0069 \u0063\u0068\u0069\u1ebf\u006e \u0064\u1ecb\u0063\u0068",
  productTitle:"\u0053\u1ea3\u006e \u0070\u0068\u1ea9\u006d", productId:"\u004d\u00e3 \u0073\u1ea3\u006e \u0070\u0068\u1ea9\u006d",
  resellerId:"\u004d\u00e3 \u0063\u1ed9\u006e\u0067 \u0074\u00e1\u0063 \u0076\u0069\u00ea\u006e", resellerName:"\u0043\u1ed9\u006e\u0067 \u0074\u00e1\u0063 \u0076\u0069\u00ea\u006e",
  fullName:"\u0048\u1ecd \u0076\u00e0 \u0074\u00ea\u006e", email:"\u0045\u006d\u0061\u0069\u006c", phone:"\u0053\u1ed1 \u0111\u0069\u1ec7\u006e \u0074\u0068\u006f\u1ea1\u0069",
  bookingId:"\u004d\u00e3 \u0111\u1eb7\u0074 \u0063\u0068\u1ed7", customerName:"\u004b\u0068\u00e1\u0063\u0068 \u0068\u00e0\u006e\u0067",
  customerEmail:"\u0045\u006d\u0061\u0069\u006c \u006b\u0068\u00e1\u0063\u0068", totalAmount:"\u0047\u0069\u00e1 \u0074\u0072\u1ecb",
  bookingAmount:"\u0047\u0069\u00e1 \u0074\u0072\u1ecb \u0111\u1eb7\u0074 \u0063\u0068\u1ed7", commissionAmount:"\u0054\u0069\u1ec1\u006e \u0068\u006f\u0061 \u0068\u1ed3\u006e\u0067",
  commissionRate:"\u0054\u1ef7 \u006c\u1ec7 \u0068\u006f\u0061 \u0068\u1ed3\u006e\u0067", commissionType:"\u004c\u006f\u1ea1\u0069 \u0068\u006f\u0061 \u0068\u1ed3\u006e\u0067",
  commissionCurrency:"\u0054\u0069\u1ec1\u006e \u0074\u1ec7 \u0068\u006f\u0061 \u0068\u1ed3\u006e\u0067", currency:"\u0054\u0069\u1ec1\u006e \u0074\u1ec7",
  createdAt:"\u004e\u0067\u00e0\u0079 \u0074\u1ea1\u006f", updatedAt:"\u0043\u1ead\u0070 \u006e\u0068\u1ead\u0074",
  startDate:"\u004e\u0067\u00e0\u0079 \u0062\u1eaft \u0111\u1ea7\u0075", endDate:"\u004e\u0067\u00e0\u0079 \u006b\u1ebf\u0074 \u0074\u0068\u00fac",
  startsAt:"\u0042\u1eaft \u0111\u1ea7\u0075 \u00e1\u0070 \u0064\u1ee5\u006e\u0067", expiresAt:"\u0048\u1ebf\u0074 \u0068\u1ea1\u006e \u0073\u1eed \u0064\u1ee5\u006e\u0067",
  conversionStatus:"\u0054\u0072\u1ea1\u006e\u0067 \u0074\u0068\u00e1\u0069 \u0063\u0068\u0075\u0079\u1ec3\u006e \u0111\u1ed5\u0069",
  bookingStatus:"\u0054\u0072\u1ea1\u006e\u0067 \u0074\u0068\u00e1\u0069 \u0111\u1eb7\u0074 \u0063\u0068\u1ed7", discountValue:"\u004d\u1ee9\u0063 \u0067\u0069\u1ea3\u006d",
  discountType:"\u004c\u006f\u1ea1\u0069 \u0067\u0069\u1ea3\u006d \u0067\u0069\u00e1", usageCount:"\u004c\u01b0\u1ee3\u0074 \u0073\u1eed \u0064\u1ee5\u006e\u0067",
  totalClicks:"\u004c\u01b0\u1ee3\u0074 \u006e\u0068\u1ea5\u0070", campaignCount:"\u0053\u1ed1 \u0063\u0068\u0069\u1ebf\u006e \u0064\u1ecb\u0063\u0068",
  applicationCount:"\u0053\u1ed1 \u0079\u00ea\u0075 \u0063\u1ea7\u0075 \u0074\u0068\u0061\u006d \u0067\u0069\u0061", bookingTotal:"\u0054\u1ed5\u006e\u0067 \u0111\u1eb7\u0074 \u0063\u0068\u1ed7",
  conversionApproved:"\u0043\u0068\u0075\u0079\u1ec3\u006e \u0111\u1ed5\u0069 \u0111\u00e3 \u0064\u0075\u0079\u1ec7\u0074", commissionPendingAmount:"\u0048\u006f\u0061 \u0068\u1ed3\u006e\u0067 \u0111\u0061\u006e\u0067 \u0063\u0068\u1edd",
  commissionPayableAmount:"\u0048\u006f\u0061 \u0068\u1ed3\u006e\u0067 \u0063\u00f3 \u0074\u0068\u1ec3 \u0063\u0068\u0069", commissionPaidAmount:"\u0048\u006f\u0061 \u0068\u1ed3\u006e\u0067 \u0111\u00e3 \u0063\u0068\u0069",
  approvedConversions:"\u0043\u0068\u0075\u0079\u1ec3\u006e \u0111\u1ed5\u0069 \u0111\u00e3 \u0064\u0075\u0079\u1ec7\u0074", activeResellers:"\u0043\u1ed9\u006e\u0067 \u0074\u00e1\u0063 \u0076\u0069\u00ea\u006e \u0111\u0061\u006e\u0067 \u0068\u006f\u1ea1\u0074 \u0111\u1ed9\u006e\u0067"
  ,categoryCode:"Danh mục", destinationCode:"Mã điểm đến", officialCheckoutUrl:"Đường dẫn thanh toán", termsText:"Điều khoản chiến dịch", cookieWindowDays:"Thời hạn ghi nhận (ngày)",
  fileUploaded:"Đã tải tệp", originalFileName:"Tên tệp", resellerProfileStatus:"Trạng thái cộng tác viên", trackingCode:"Mã theo dõi", paymentReference:"Mã giao dịch", itemCount:"Số khoản hoa hồng", campaignApplicationId:"Mã đăng ký chiến dịch"
} as Record<string,string>)[key] ?? titleCase(key)
const apiStatusLabel: Record<string,string> = {
  ACTIVE:"Đang hoạt động", PAUSED:"Tạm dừng", ENDED:"Đã kết thúc", CANCELLED:"Đã hủy",
  AVAILABLE:"Đang mở bán", UNAVAILABLE:"Đã ngừng", SOLD_OUT:"Đã hết chỗ", DRAFT:"Nháp",
  PENDING:"Đang xử lý", PENDING_REVIEW:"Chờ duyệt", APPROVED:"Đã duyệt",
  PAYABLE:"Có thể chi trả", PAID:"Đã chi trả", PROCESSING:"Đang xử lý",
  COMPLETED:"Đã hoàn tất", FAILED:"Thất bại", DISABLED:"Đã tắt",
  REJECTED:"Đã từ chối", REVERSED:"Đã đảo ngược", FIXED_AMOUNT:"Số tiền cố định",
  PERCENTAGE:"Tỷ lệ"
}
const displayCell = (key: string, value: any) => apiStatusLabel[String(value)] ?? text(value)
const statusName = (value: string) => apiStatusLabel[value] ?? value

function getKey(row: AnyRow) { return row.id ?? row.productId ?? row.campaignId ?? row.resellerId ?? row.bookingId ?? row.commissionId ?? row.payoutId ?? row.voucherId ?? row.applicationId ?? row.documentId ?? "" }
function flattenRow(row: AnyRow): AnyRow {
  const copy = { ...row }
  const prefixMetrics = (source: AnyRow, prefix: string) => Object.fromEntries(
    Object.entries(source ?? {}).map(([key, value]) => [prefix + (key[0]?.toUpperCase() ?? "") + key.slice(1), value]),
  )
  if (copy.booking && typeof copy.booking === "object") {
    const conversionStatus = copy.conversionStatus
    Object.assign(copy, copy.booking, { conversionStatus })
    delete copy.booking
  }
  if (copy.product && typeof copy.product === "object") {
    copy.productTitle = copy.product.title
    copy.productId = copy.product.id
    delete copy.product
  }
  if (copy.payout && typeof copy.payout === "object") {
    Object.assign(copy, copy.payout)
    delete copy.payout
  }
  for (const group of ["bookings", "conversions", "commissions"]) {
    if (copy[group] && typeof copy[group] === "object") {
      Object.assign(copy, prefixMetrics(copy[group], group.slice(0, -1)))
      delete copy[group]
    }
  }
  return copy
}
function fieldsFor(slug: Resource) {
  if (slug === "products") return ["title","description","categoryCode","destinationCode","price","salePrice","currency","availabilityStatus","officialCheckoutUrl"]
  if (slug === "campaigns") return configs.campaigns.fields
  if (slug === "vouchers") return configs.vouchers.fields
  if (slug === "knowledge-documents") return ["title","productId"]
  return []
}
function initialValue(field: string) {
  if (["price","salePrice","commissionRate","cookieWindowDays","discountValue","maxDiscountAmount","minOrderAmount","usageLimit","perCustomerLimit"].includes(field)) return ""
  if (["availabilityStatus","status"].includes(field)) return "AVAILABLE"
  if (["currency","commissionCurrency"].includes(field)) return "VND"
  if (field === "commissionType" || field === "discountType") return "PERCENTAGE"
  return ""
}
function inputValue(field: string, value: unknown) {
  if (value == null || value === "") return initialValue(field)
  if ((field.toLowerCase().includes("date") || field.endsWith("At")) && typeof value === "string") {
    const date = new Date(value)
    if (!Number.isNaN(date.getTime())) return date.toISOString().slice(0, 16)
  }
  return String(value)
}

export function MerchantApiPage({ slug }: { slug: Resource }) {
  const config = configs[slug]
  const [rows, setRows] = useState<AnyRow[]>([])
  const [total, setTotal] = useState(0)
  const [query, setQuery] = useState("")
  const [status, setStatus] = useState("")
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [notice, setNotice] = useState("")
  const [selected, setSelected] = useState<AnyRow | null>(null)
  const [editing, setEditing] = useState<AnyRow | null>(null)
  const [docFile, setDocFile] = useState<File | null>(null)
  const [copiedTrackingLink, setCopiedTrackingLink] = useState("")

  const load = useCallback(async () => {
    setLoading(true); setError("")
    try {
      const params = { page: 0, size: 50, search: query || undefined, status: status || undefined }
      let result: any
      switch (slug) {
        case "products": result = await merchantApi.products(params); break
        case "campaigns": result = await merchantApi.campaigns(params); break
        case "resellers": result = await merchantApi.resellers(params); break
        case "tracking-attribution": result = await merchantApi.conversions({ page: 0, size: 50, status: status || "ALL" }); break
        case "bookings": result = await merchantApi.bookings(params); break
        case "commissions": result = await merchantApi.commissions(params); break
        case "conversion-review": result = await merchantApi.conversions({ ...params, status: status || "PENDING" }); break
        case "payouts": result = await merchantApi.payouts(params); break
        case "vouchers": result = await merchantApi.vouchers(params); break
        case "knowledge-documents": result = await merchantApi.knowledgeDocuments(params); break
        case "campaign-reports": result = await merchantApi.campaignReports(params); break
        case "reseller-reports": result = await merchantApi.resellerReports(params); break
      }
      setRows(values(result).map(flattenRow)); setTotal(result?.totalElements ?? values(result).length)
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Không tải được dữ liệu từ máy chủ.") }
    finally { setLoading(false) }
  }, [slug, query, status])
  // Fetch remote rows when the selected resource or filters change.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void load() }, [load])

  const columns = useMemo(() => {
    if (!rows.length) return []
    const preferred: Record<Resource, string[]> = {
      products:["title","categoryCode","destinationCode","price","currency","availabilityStatus"],
      campaigns:["title","productTitle","commissionType","commissionRate","status","startDate","endDate"],
      resellers:["fullName","email","phone","resellerProfileStatus","campaignCount"],
      "tracking-attribution":["bookingId","trackingCode","resellerName","campaignTitle","conversionStatus","bookingStatus","createdAt"],
      bookings:["bookingId","customerName","customerEmail","productTitle","resellerName","totalAmount","currency","bookingStatus","createdAt"],
      commissions:["commissionId","resellerName","campaignTitle","bookingId","commissionAmount","currency","status","createdAt"],
      "conversion-review":["bookingId","customerName","campaignTitle","resellerName","conversionStatus","bookingStatus","totalAmount"],
      payouts:["payoutId","resellerName","totalAmount","currency","status","itemCount","createdAt"],
      vouchers:["code","name","discountType","discountValue","usageCount","status","expiresAt"],
      "knowledge-documents":["title","status","fileUploaded","createdAt","productId"],
      "campaign-reports":["campaignTitle","productTitle","campaignStatus","totalClicks","bookingTotal","conversionApproved","commissionPendingAmount","commissionPayableAmount","commissionPaidAmount"],
      "reseller-reports":["resellerName","email","campaignCount","applicationCount","totalClicks","bookingTotal","conversionApproved","commissionPendingAmount","commissionPayableAmount","commissionPaidAmount"],
    }
    const selectedKeys = preferred[slug].filter((key) => rows.some((row) => row[key] !== undefined))
    return selectedKeys.length ? selectedKeys : Object.keys(rows[0]).filter((key) => !["description","termsText","images"].includes(key)).slice(0, 7)
  }, [rows, slug])

  async function run(operation: () => Promise<any>, message: string, closeDialog = true) {
    setBusy(true); setError(""); setNotice("")
    try { await operation(); setNotice(message); if (closeDialog) { setSelected(null); setEditing(null) }; await load() }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Thao tác chưa thực hiện được.") }
    finally { setBusy(false) }
  }
  async function copyTrackingLink(url: string) {
    try {
      await navigator.clipboard.writeText(url)
      setCopiedTrackingLink(url)
      window.setTimeout(() => setCopiedTrackingLink(""), 1600)
    } catch {
      setError("Trình duyệt không cho phép sao chép liên kết.")
    }
  }
  function buildPayload(data: FormData) {
    const raw: AnyRow = Object.fromEntries(data.entries())
    for (const key of ["price","salePrice","commissionRate","cookieWindowDays","discountValue","maxDiscountAmount","minOrderAmount","usageLimit","perCustomerLimit"]) raw[key] = raw[key] === "" ? null : Number(raw[key])
    if (slug === "products") return { ...raw, images: editing?.images ?? [], salePrice: raw.salePrice ?? null }
    if (slug === "campaigns") {
      const { commissionCurrency, ...campaign } = raw
      return { ...campaign, ...(commissionCurrency ? { commissionCurrency } : {}), productId: raw.productId || null, startDate: raw.startDate ? new Date(String(raw.startDate)).toISOString() : null, endDate: raw.endDate ? new Date(String(raw.endDate)).toISOString() : null }
    }
    if (slug === "vouchers") return { ...raw, startsAt: raw.startsAt ? new Date(String(raw.startsAt)).toISOString() : null, expiresAt: raw.expiresAt ? new Date(String(raw.expiresAt)).toISOString() : null, campaignApplicationId: raw.campaignApplicationId || null }
    return raw
  }
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const payload = buildPayload(new FormData(event.currentTarget))
    if (slug === "products") return run(() => editing ? merchantApi.updateProduct(String(getKey(editing)), payload) : merchantApi.createProduct(payload), editing ? "Đã cập nhật sản phẩm." : "Đã tạo sản phẩm.")
    if (slug === "campaigns") return run(() => editing ? merchantApi.updateCampaign(String(getKey(editing)), payload) : merchantApi.createCampaign(payload), editing ? "Đã cập nhật chiến dịch." : "Đã tạo chiến dịch.")
    if (slug === "vouchers") return run(() => editing ? merchantApi.updateVoucher(String(getKey(editing)), payload) : merchantApi.createVoucher(payload), editing ? "Đã cập nhật mã ưu đãi." : "Đã tạo mã ưu đãi.")
    if (slug === "knowledge-documents") return run(() => merchantApi.updateKnowledgeDocument(String(getKey(editing!)), { title: payload.title, productId: payload.productId || null }), "Đã cập nhật tài liệu.")
  }
  const formFields = fieldsFor(slug)
  const actions = (row: AnyRow) => {
    const id = String(getKey(row)); const buttons: ReactNode[] = []
    if (id && ["products","campaigns","vouchers","resellers","bookings","commissions","payouts","knowledge-documents"].includes(slug)) buttons.push(<Button key="detail" size="sm" variant="ghost" title="Xem chi tiết" onClick={() => void run(async () => { const detail = slug === "products" ? await merchantApi.product(id) : slug === "campaigns" ? await merchantApi.campaign(id) : slug === "vouchers" ? await merchantApi.voucher(id) : slug === "resellers" ? await merchantApi.reseller(id) : slug === "bookings" ? await merchantApi.booking(id) : slug === "commissions" ? await merchantApi.commission(id) : slug === "payouts" ? await merchantApi.payout(id) : await merchantApi.knowledgeDocument(id); setSelected(detail as AnyRow) }, "Đã tải chi tiết.", false)}><Eye className="size-4"/></Button>)
    if (["products","campaigns","vouchers","knowledge-documents"].includes(slug)) buttons.push(<Button key="edit" size="sm" variant="ghost" title="Chỉnh sửa" onClick={() => setEditing(row)}><Pencil className="size-4"/></Button>)
    if (slug === "products") buttons.push(<Button key="toggle" size="sm" variant="outline" disabled={busy} onClick={() => void run(() => merchantApi.setProductAvailability(id, row.availabilityStatus === "AVAILABLE" ? "UNAVAILABLE" : "AVAILABLE"), "Đã cập nhật tình trạng sản phẩm.")}>{row.availabilityStatus === "AVAILABLE" ? "Ngừng bán" : "Mở bán"}</Button>)
    if (slug === "campaigns") buttons.push(<Button key="toggle" size="sm" variant="outline" disabled={busy} onClick={() => void run(() => merchantApi.setCampaignStatus(id, row.status === "ACTIVE" ? "PAUSED" : "ACTIVE"), "Đã cập nhật chiến dịch.")}>{row.status === "ACTIVE" ? "Tạm dừng" : "Kích hoạt"}</Button>)
    if (slug === "conversion-review" && row.bookingId) {
      buttons.push(<Button key={`approve-${row.bookingId}`} size="sm" disabled={busy} onClick={() => void run(() => merchantApi.reviewConversion(String(row.bookingId), "APPROVE"), "Đã duyệt chuyển đổi.")}>Duyệt</Button>)
      buttons.push(<Button key={`reject-${row.bookingId}`} size="sm" variant="outline" disabled={busy} onClick={() => void run(() => merchantApi.reviewConversion(String(row.bookingId), "REJECT"), "Đã từ chối chuyển đổi.")}>Từ chối</Button>)
    }
    if (slug === "commissions") buttons.push(<select key="status" aria-label="Trạng thái hoa hồng" defaultValue="" className="h-8 rounded-md border px-2 text-xs" onChange={(e) => { if (e.target.value) void run(() => merchantApi.setCommissionStatus(String(row.commissionId), e.target.value), "Đã cập nhật trạng thái hoa hồng."); e.target.value = "" }}><option value="">Cập nhật</option>{["APPROVED","PAYABLE","CANCELLED","REVERSED"].map((s) => <option key={s} value={s}>{statusName(s)}</option>)}</select>)
    if (slug === "resellers") (row.campaignApplications ?? []).forEach((application: AnyRow, applicationIndex: number) => {
      const applicationStatus = String(application.applicationStatus ?? "").toUpperCase()
      const trackingUrl = application.trackingLink?.trackingUrl as string | undefined
      buttons.push(<div key={`${String(application.applicationId ?? "application")}-${applicationIndex}`} className="flex min-w-56 flex-col gap-1.5 rounded-lg border border-slate-200 bg-white p-2">
        <div className="flex flex-wrap items-center gap-1.5"><span className="max-w-44 truncate text-xs font-medium text-slate-700" title={application.campaignTitle}>{application.campaignTitle ?? "Chiến dịch"}</span><Badge variant="outline" className="text-[10px]">{statusName(applicationStatus)}</Badge></div>
        {applicationStatus === "PENDING" && <div className="flex gap-1"><Button size="sm" className="h-7 px-2 text-xs" disabled={busy} onClick={() => void run(() => merchantApi.setApplicationStatus(String(application.applicationId), "APPROVED"), "Đã duyệt cộng tác viên và tạo liên kết theo dõi.")}>Duyệt</Button><Button size="sm" variant="outline" className="h-7 px-2 text-xs" disabled={busy} onClick={() => void run(() => merchantApi.setApplicationStatus(String(application.applicationId), "REJECTED"), "Đã từ chối yêu cầu tham gia.")}>Từ chối</Button></div>}
        {applicationStatus === "SUSPENDED" && <Button size="sm" variant="outline" className="h-7 self-start px-2 text-xs" disabled={busy} onClick={() => void run(() => merchantApi.setApplicationStatus(String(application.applicationId), "APPROVED"), "Đã kích hoạt lại yêu cầu và liên kết theo dõi.")}>Mở lại</Button>}
        {trackingUrl && applicationStatus === "APPROVED" && <Button size="sm" variant="outline" className="h-7 justify-start gap-1.5 px-2 text-xs" onClick={() => void copyTrackingLink(trackingUrl)}>{copiedTrackingLink === trackingUrl ? <Check className="size-3.5"/> : <Copy className="size-3.5"/>}{copiedTrackingLink === trackingUrl ? "Đã sao chép liên kết" : "Sao chép liên kết theo dõi"}</Button>}
      </div>)
    })
    if (slug === "vouchers") buttons.push(<Button key="toggle" size="sm" variant="outline" onClick={() => void run(() => merchantApi.setVoucherStatus(id, row.status === "ACTIVE" ? "DISABLED" : "ACTIVE"), "Đã cập nhật voucher.")}>{row.status === "ACTIVE" ? "Tắt" : "Bật"}</Button>)
    if (slug === "knowledge-documents") { buttons.push(<label key="replace" className="inline-flex h-8 cursor-pointer items-center rounded-md border px-2 text-xs">Thay tệp<Input className="sr-only" type="file" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={(e) => { const file=e.target.files?.[0]; if(file) void run(() => merchantApi.replaceKnowledgeDocumentFile(id,file), "Đã thay tệp tài liệu.") }}/></label>); buttons.push(<Button key="download" size="sm" variant="outline" onClick={() => void run(async () => { const blob = await merchantApi.downloadKnowledgeDocument(id); const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href=url; a.download=row.originalFileName || row.title || "tai-lieu"; a.click(); URL.revokeObjectURL(url) }, "Đã tải tài liệu.")}><Download className="size-4"/></Button>); buttons.push(<Button key="archive" size="sm" variant="outline" onClick={() => void run(() => merchantApi.archiveKnowledgeDocument(id), "Đã lưu trữ tài liệu.")}><Archive className="size-4"/></Button>) }
    if (slug === "payouts") buttons.push(<select key="payout-status" aria-label="Trạng thái chi trả" defaultValue="" className="h-8 rounded-md border px-2 text-xs" onChange={(e) => { if (e.target.value) void run(() => merchantApi.setPayoutStatus(id, { status: e.target.value, paymentReference: row.paymentReference }), "Đã cập nhật trạng thái chi trả."); e.target.value = "" }}><option value="">Cập nhật</option>{["PROCESSING","COMPLETED","FAILED"].map((s) => <option key={s} value={s}>{statusName(s)}</option>)}</select>); if (slug === "payouts") buttons.push(<Button key="export" size="sm" variant="outline" onClick={() => void run(async () => { const blob = await merchantApi.downloadPayout(id); const url=URL.createObjectURL(blob); const a=document.createElement("a"); a.href=url; a.download="chi-tra-"+id+".csv"; a.click(); URL.revokeObjectURL(url) }, "Đã xuất tệp chi trả.")}><Download className="size-4"/> CSV</Button>)
    return buttons
  }
  const upload = async () => { if (docFile) await run(() => merchantApi.uploadKnowledgeDocument(docFile), "Đã tải tài liệu lên.") }

    return <div className="space-y-5">
    <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-[.15em] text-teal-800">Không gian doanh nghiệp</p><h1 className="mt-1 text-3xl font-semibold tracking-tight">{config.title}</h1><p className="mt-1 text-sm text-slate-500">{config.description}</p></div><div className="flex gap-2"><Button variant="outline" onClick={() => void load()} disabled={loading}><RefreshCw className={loading ? "size-4 animate-spin" : "size-4"}/>Tải lại</Button>{formFields.length > 0 && <Button onClick={() => setEditing({})} className="bg-teal-800 hover:bg-teal-900"><Plus className="size-4"/>Tạo mới</Button>}</div></div>
    {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
    {notice && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
    {slug === "knowledge-documents" && <Card><CardContent className="flex flex-wrap items-center gap-3 p-4"><Input type="file" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={(e) => setDocFile(e.target.files?.[0] ?? null)}/><Button disabled={!docFile || busy} onClick={() => void upload()}>Tải tài liệu lên</Button></CardContent></Card>}
    {slug === "payouts" && <PayoutCreator onCreate={(payload) => run(() => merchantApi.createPayout(payload), "Đã tạo đợt chi trả.")}/>}
    <Card className="border-slate-200/80 shadow-sm"><CardHeader><CardTitle>{config.title}</CardTitle><CardDescription>{total} bản ghi từ API doanh nghiệp</CardDescription></CardHeader><CardContent className="space-y-4"><div className="flex flex-col gap-3 md:flex-row"><div className="relative min-w-0 flex-1"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400"/><Input className="pl-9" placeholder="Tìm kiếm" value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => { if(e.key==="Enter") void load() }}/></div><Input className="md:w-56" placeholder="Lọc theo trạng thái" value={status} onChange={(e) => setStatus(e.target.value)} onKeyDown={(e) => { if(e.key==="Enter") void load() }}/><Button variant="outline" onClick={() => void load()}><Search className="size-4"/>Lọc</Button></div>
      {loading ? <div className="flex justify-center p-12 text-slate-500"><LoaderCircle className="size-5 animate-spin"/></div> : rows.length ? <div className="overflow-x-auto"><table className="w-full min-w-[850px] text-left text-sm"><thead><tr className="border-b text-xs text-slate-500">{columns.map((key) => <th key={key} className="px-3 py-3 font-medium">{labelOf(key)}</th>)}<th className="px-3 py-3 font-medium">Thao tác</th></tr></thead><tbody>{rows.map((source, index) => { const row=flattenRow(source); return <tr key={`${String(getKey(row) ?? "row")}-${index}`} className="border-b last:border-0">{columns.map((key) => <td key={key} className="max-w-64 truncate px-3 py-3.5 text-slate-700" title={text(row[key])}>{key.toLowerCase().includes("status") ? <Badge variant="outline">{displayCell(key,row[key])}</Badge> : displayCell(key,row[key])}</td>)}<td className="px-3 py-3"><div className="flex flex-wrap gap-1">{actions(row)}</div></td></tr> })}</tbody></table></div> : <div className="py-12 text-center text-sm text-slate-500">{error ? "Không thể tải dữ liệu." : "Chưa có dữ liệu phù hợp."}</div>}
      <p className="text-xs text-slate-400">Đang hiển thị {rows.length} / {total} bản ghi</p></CardContent></Card>
    {(selected || editing) && <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-slate-950/40 p-4"><Card role="dialog" aria-modal="true" className="my-auto max-h-[90vh] w-full max-w-3xl overflow-y-auto"><CardHeader className="flex flex-row items-start justify-between"><div><CardTitle>{editing ? (Object.keys(editing).length ? "Chỉnh sửa thông tin" : "Tạo mới") : "Chi tiết"}</CardTitle><CardDescription>Thông tin được tải trực tiếp từ API merchant.</CardDescription></div><Button variant="outline" onClick={() => {setSelected(null);setEditing(null)}}>Đóng</Button></CardHeader>{editing ? <form onSubmit={(e) => void save(e)}><CardContent className="grid gap-4 sm:grid-cols-2">{formFields.map((field) => <label key={field} className={`space-y-1.5 text-sm ${["description","termsText"].includes(field) ? "sm:col-span-2" : ""}`}><span>{labelOf(field)}{["title","productId","price","currency","availabilityStatus","commissionType","commissionRate","cookieWindowDays","code","name","discountType","discountValue","minOrderAmount"].includes(field) ? " *" : ""}</span>{["description","termsText"].includes(field) ? <textarea name={field} defaultValue={editing[field] ?? ""} rows={3} className="w-full rounded-md border p-2"/> : <Input name={field} type={["price","salePrice","commissionRate","cookieWindowDays","discountValue","maxDiscountAmount","minOrderAmount","usageLimit","perCustomerLimit"].includes(field)?"number":field.toLowerCase().includes("date")||field.endsWith("At")?"datetime-local":"text"} step="any" required={["title","productId","price","currency","availabilityStatus","commissionType","commissionRate","cookieWindowDays","code","name","discountType","discountValue","minOrderAmount"].includes(field)} defaultValue={inputValue(field, editing[field])} />}</label>)}</CardContent><div className="flex justify-end gap-2 border-t p-4"><Button type="button" variant="outline" onClick={() => setEditing(null)}>Hủy</Button><Button disabled={busy} type="submit" className="bg-teal-800">Lưu</Button></div></form> : <CardContent><div className="grid gap-3 p-5 sm:grid-cols-2">{Object.entries(selected ?? {}).map(([key, value]) => <div key={key} className="min-w-0 rounded-lg border bg-white p-3"><p className="text-xs font-medium text-slate-500">{labelOf(key)}</p><p className="mt-1 break-words text-sm text-slate-800">{displayCell(key, value)}</p></div>)}</div></CardContent>}</Card></div>}
  </div>
}

function PayoutCreator({ onCreate }: { onCreate: (payload: any) => void }) {
  return <Card><CardHeader><CardTitle>Tạo đợt chi trả</CardTitle><CardDescription>Chỉ chọn hoa hồng trạng thái PAYABLE, cùng cộng tác viên và loại tiền.</CardDescription></CardHeader><CardContent><form className="grid gap-3 sm:grid-cols-3" onSubmit={(event) => { event.preventDefault(); const data=new FormData(event.currentTarget); onCreate({ resellerId:String(data.get("resellerId")), currency:String(data.get("currency")), commissionIds:String(data.get("commissionIds")).split(/[\s,]+/).filter(Boolean) }) }}><Input name="resellerId" placeholder="Mã cộng tác viên" required/><Input name="currency" placeholder="VND" defaultValue="VND" required/><Input name="commissionIds" placeholder="Danh sách mã hoa hồng, cách nhau dấu phẩy" required/><Button type="submit" className="sm:col-span-3">Tạo đợt chi trả</Button></form></CardContent></Card>
}
