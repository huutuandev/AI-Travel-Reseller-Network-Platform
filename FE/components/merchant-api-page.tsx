"use client"

import { useSearchParams } from "next/navigation"
import { ProductMarketingVideo } from "@/components/product-marketing-video"
/* eslint-disable @typescript-eslint/no-explicit-any */

import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react"
import { merchantApi, resolveProductImageUrl } from "@/lib/merchant/api"
import { MerchantCampaignVideos } from "@/components/merchant-campaign-videos"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { LoaderCircle, Plus, RefreshCw, Search, Download, Eye, Pencil, Archive, Copy, Check, Trophy, Heart, Share2, MessageCircle, Coins, ImagePlus, Link2, X } from "lucide-react"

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
const demoEngagement = [
  { name: "Mia Nguyen", likes: 142, shares: 36, comments: 24 },
  { name: "Coastline Journeys", likes: 118, shares: 42, comments: 19 },
  { name: "Sam Rivera", likes: 90, shares: 30, comments: 22 },
].map((row) => ({ ...row, points: row.likes + row.shares * 2 + row.comments * 3 }))
const PRODUCT_CATEGORY_OPTIONS = [
  { value: "TOURS", label: "Tour du lịch" },
  { value: "TICKETS", label: "Vé tham quan & Vui chơi" },
  { value: "HOTELS", label: "Khách sạn & Resort" },
  { value: "COMBO", label: "Combo du lịch trọn gói" },
  { value: "EXPERIENCES", label: "Trải nghiệm & Địa điểm du lịch" },
  { value: "RESTAURANTS", label: "Nhà hàng & Ẩm thực" },
] as const

const PRODUCT_DESTINATION_OPTIONS = [
  { value: "DA_NANG", label: "Đà Nẵng" },
  { value: "HOI_AN", label: "Hội An (Quảng Nam)" },
  { value: "HUE", label: "Huế" },
  { value: "HA_LONG", label: "Vịnh Hạ Long (Quảng Ninh)" },
  { value: "PHU_QUOC", label: "Phú Quốc (Kiên Giang)" },
  { value: "NHA_TRANG", label: "Nha Trang (Khánh Hòa)" },
  { value: "DA_LAT", label: "Đà Lạt (Lâm Đồng)" },
  { value: "SAPA", label: "Sa Pa (Lào Cai)" },
  { value: "HA_NOI", label: "Hà Nội" },
  { value: "HO_CHI_MINH", label: "TP. Hồ Chí Minh" },
  { value: "QUY_NHON", label: "Quy Nhơn (Bình Định)" },
  { value: "NINH_BINH", label: "Ninh Bình" },
] as const

const productCategoryLabelMap: Record<string, string> = Object.fromEntries(
  PRODUCT_CATEGORY_OPTIONS.map((item) => [item.value, item.label])
)

const productDestinationLabelMap: Record<string, string> = Object.fromEntries(
  PRODUCT_DESTINATION_OPTIONS.map((item) => [item.value, item.label])
)

function normalizeImageUrls(raw: unknown): string[] {
  if (!Array.isArray(raw)) return []
  const urls: string[] = []
  for (const item of raw) {
    if (typeof item === "string" && item.trim()) urls.push(item.trim())
    else if (item && typeof item === "object" && "url" in item) {
      const value = String((item as { url?: unknown }).url ?? "").trim()
      if (value) urls.push(value)
    }
  }
  return urls
}

const text = (value: any) => value == null || value === "" ? "—" : typeof value === "object" ? JSON.stringify(value) : String(value)
const titleCase = (value: string) => value.replace(/([A-Z])/g, " $1").replace(/^./, (s) => s.toUpperCase())
const labelOf = (key: string) => ({
  id:"\u004d\u00e3", title:"\u0054\u00ea\u006e", name:"\u0054\u00ea\u006e", code:"\u004d\u00e3", status:"\u0054\u0072\u1ea1\u006e\u0067 \u0074\u0068\u00e1\u0069",
  availabilityStatus:"\u0054\u00ec\u006e\u0068 \u0074\u0072\u1ea1\u006e\u0067", campaignId:"\u004d\u00e3 \u0063\u0068\u0069\u1ebf\u006e \u0064\u1ecb\u0063\u0068",
  campaignTitle:"\u0043\u0068\u0069\u1ebf\u006e \u0064\u1ecb\u0063\u0068", campaignStatus:"\u0054\u0072\u1ea1\u006e\u0067 \u0074\u0068\u00e1\u0069 \u0063\u0068\u0069\u1ebf\u006e \u0064\u1ecb\u0063\u0068",
  productTitle:"\u0053\u1ea3\u006e \u0070\u0068\u1ea9\u006d", productId:"\u0053\u1ea3\u006e \u0070\u0068\u1ea9\u006d",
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
  ,categoryCode:"Danh mục", destinationCode:"Điểm đến", description:"Mô tả", price:"Giá gốc", salePrice:"Giá khuyến mãi", officialCheckoutUrl:"Đường dẫn thanh toán", termsText:"Điều khoản chiến dịch", cookieWindowDays:"Thời hạn ghi nhận (ngày)",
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
const merchantDateTimeFormatter = new Intl.DateTimeFormat("vi-VN", {
  day: "2-digit", month: "2-digit", year: "numeric",
  hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "Asia/Ho_Chi_Minh",
})
const displayCell = (key: string, value: any, row?: AnyRow) => {
  if (key === "categoryCode" && value != null && value !== "") {
    return productCategoryLabelMap[String(value)] ?? String(value)
  }
  if (key === "destinationCode" && value != null && value !== "") {
    return productDestinationLabelMap[String(value)] ?? String(value)
  }
  if (key === "commissionRate" && value != null && value !== "" && row) {
    const amount = Number(value)
    if (Number.isFinite(amount)) {
      const formatted = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 10 }).format(amount)
      if (row.commissionType === "PERCENTAGE") return `${formatted}%`
      if (row.commissionType === "FIXED_AMOUNT") {
        return row.commissionCurrency ? `${formatted} ${row.commissionCurrency}` : formatted
      }
    }
  }
  if (value && (key === "startDate" || key === "endDate" || key.endsWith("At") || key.endsWith("Date"))) {
    const date = new Date(String(value))
    if (!Number.isNaN(date.getTime())) return merchantDateTimeFormatter.format(date)
  }
  return apiStatusLabel[String(value)] ?? text(value)
}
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
  if (field === "cookieWindowDays") return "30"
  if (["price","salePrice","commissionRate","discountValue","maxDiscountAmount","minOrderAmount","usageLimit","perCustomerLimit"].includes(field)) return ""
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
  const searchParams = useSearchParams()
  const productId = slug === "products" ? searchParams.get("productId") : null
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
  const [resellerTab, setResellerTab] = useState("points")
  const [commissionRows, setCommissionRows] = useState<AnyRow[]>([])
  const [commissionLoading, setCommissionLoading] = useState(false)
  const [commissionError, setCommissionError] = useState("")
  const [showAllRanks, setShowAllRanks] = useState(false)
  const [merchantProducts, setMerchantProducts] = useState<AnyRow[]>([])
  const [campaignCommissionType, setCampaignCommissionType] = useState("PERCENTAGE")
  const [productImages, setProductImages] = useState<string[]>([])
  const [uploadingImages, setUploadingImages] = useState(false)
  const [imageUrlInput, setImageUrlInput] = useState("")
  const [imageError, setImageError] = useState("")

  const load = useCallback(async () => {
    setLoading(true); setError("")
    try {
      const params = {
        page: 0,
        size: 50,
        search: query || undefined,
        status: status || (slug === "resellers" && resellerTab === "applications" ? "PENDING" : undefined),
      }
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
  }, [slug, query, status, resellerTab])
  // Fetch remote rows when the selected resource or filters change.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void load() }, [load])

  useEffect(() => {
    if (slug !== "resellers") return
    let cancelled = false
    setCommissionLoading(true)
    setCommissionError("")
    merchantApi.resellerReports({ page: 0, size: 100 })
      .then((result: any) => {
        if (!cancelled) setCommissionRows(values(result).map(flattenRow))
      })
      .catch((cause) => {
        if (!cancelled) setCommissionError(cause instanceof Error ? cause.message : "Không tải được bảng xếp hạng hoa hồng.")
      })
      .finally(() => { if (!cancelled) setCommissionLoading(false) })
    return () => { cancelled = true }
  }, [slug])

  useEffect(() => {
    if (slug !== "campaigns") return
    let cancelled = false
    merchantApi.products({ page: 0, size: 100 })
      .then((result: any) => {
        if (!cancelled) setMerchantProducts(values(result).map(flattenRow))
      })
      .catch(() => {
        if (!cancelled) setMerchantProducts([])
      })
    return () => { cancelled = true }
  }, [slug])

  useEffect(() => {
    if (slug !== "campaigns" || !editing) return
    setCampaignCommissionType(String(editing.commissionType || "PERCENTAGE"))
  }, [editing, slug])

  useEffect(() => {
    if (slug !== "products" || !editing) return
    setProductImages(normalizeImageUrls(editing.images))
    setImageUrlInput("")
    setImageError("")
  }, [editing, slug])

  async function handleUploadProductImages(files: FileList | null) {
    if (!files?.length) return
    const remaining = 20 - productImages.length
    if (remaining <= 0) {
      setImageError("Tối đa 20 ảnh cho mỗi sản phẩm.")
      return
    }
    const picked = Array.from(files).slice(0, remaining)
    setUploadingImages(true)
    setImageError("")
    try {
      const uploadedUrls: string[] = []
      for (const file of picked) {
        if (file.size > 5 * 1024 * 1024) {
          throw new Error(`Ảnh "${file.name}" vượt quá giới hạn 5MB.`)
        }
        const uploaded = await merchantApi.uploadProductImage(file)
        if (uploaded?.url) uploadedUrls.push(uploaded.url)
      }
      setProductImages((current) => [...current, ...uploadedUrls].slice(0, 20))
    } catch (cause) {
      setImageError(cause instanceof Error ? cause.message : "Không thể tải ảnh lên.")
    } finally {
      setUploadingImages(false)
    }
  }

  function handleAddImageUrl() {
    const trimmed = imageUrlInput.trim()
    if (!trimmed) return
    if (productImages.length >= 20) {
      setImageError("Tối đa 20 ảnh cho mỗi sản phẩm.")
      return
    }
    if (!/^https?:\/\/.+/i.test(trimmed)) {
      setImageError("Đường dẫn ảnh phải bắt đầu bằng http:// hoặc https://")
      return
    }
    setProductImages((current) => (current.includes(trimmed) ? current : [...current, trimmed]))
    setImageUrlInput("")
    setImageError("")
  }

  function openProduct(id?: string) {
    const url = new URL(window.location.href)
    if (id) url.searchParams.set("productId", id)
    else url.searchParams.delete("productId")
    window.history.replaceState(null, "", url)
  }

  useEffect(() => {
    if (!productId) return
    let current = true
    merchantApi.product(productId).then((product) => {
      if (current) setSelected(product as AnyRow)
    }, (cause: Error) => {
      if (current) setError(cause.message)
    })
    return () => { current = false }
  }, [productId])


  const commissionLeaderboard = useMemo(() => commissionRows.map((row) => {
    const amount = ["commissionPendingAmount", "commissionApprovedAmount", "commissionPayableAmount", "commissionPartiallyPaidAmount", "commissionPaidAmount"]
      .reduce((sum, key) => sum + (Number(row[key]) || 0), 0)
    return { id: String(row.resellerId ?? row.id ?? row.email ?? row.resellerName), name: row.resellerName ?? row.fullName ?? row.email ?? "Cộng tác viên", email: row.email, campaigns: Number(row.campaignCount) || 0, amount }
  }).sort((a, b) => b.amount - a.amount), [commissionRows])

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
    if (slug === "products") return { ...raw, images: productImages, salePrice: raw.salePrice ?? null }
    if (slug === "campaigns") {
      const { commissionCurrency, ...campaign } = raw
      const isFixedAmount = String(campaign.commissionType ?? "PERCENTAGE") === "FIXED_AMOUNT"
      return { ...campaign, ...(isFixedAmount ? { commissionCurrency: commissionCurrency || "VND" } : {}), productId: raw.productId || null, startDate: raw.startDate ? new Date(String(raw.startDate)).toISOString() : null, endDate: raw.endDate ? new Date(String(raw.endDate)).toISOString() : null }
    }
    if (slug === "vouchers") return { ...raw, startsAt: raw.startsAt ? new Date(String(raw.startsAt)).toISOString() : null, expiresAt: raw.expiresAt ? new Date(String(raw.expiresAt)).toISOString() : null, campaignApplicationId: raw.campaignApplicationId || null }
    return raw
  }
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const payload = buildPayload(new FormData(event.currentTarget))
    const isEdit = Boolean(editing && getKey(editing))
    if (slug === "products") {
      if (payload.price == null || Number.isNaN(payload.price) || payload.price < 0) {
        setError("Giá gốc phải lớn hơn hoặc bằng 0.")
        return
      }
      if (payload.salePrice != null && (Number.isNaN(payload.salePrice) || payload.salePrice < 0)) {
        setError("Giá khuyến mãi không được là số âm.")
        return
      }
      if (payload.salePrice != null && payload.salePrice > payload.price) {
        setError("Giá khuyến mãi không được lớn hơn giá gốc.")
        return
      }
      return run(() => isEdit ? merchantApi.updateProduct(String(getKey(editing!)), payload) : merchantApi.createProduct(payload), isEdit ? "Đã cập nhật sản phẩm." : "Đã tạo sản phẩm.")
    }
    if (slug === "campaigns") {
      if (!payload.productId) {
        setError("Vui lòng chọn sản phẩm cho chiến dịch.")
        return
      }
      if (payload.commissionRate == null || Number.isNaN(payload.commissionRate) || payload.commissionRate < 0) {
        setError("Tỷ lệ hoa hồng không được là số âm.")
        return
      }
      if (payload.commissionType === "PERCENTAGE" && payload.commissionRate > 100) {
        setError("Tỷ lệ hoa hồng theo phần trăm phải nằm trong khoảng 0 đến 100.")
        return
      }
      if (
        payload.cookieWindowDays == null ||
        !Number.isInteger(payload.cookieWindowDays) ||
        payload.cookieWindowDays < 1 ||
        payload.cookieWindowDays > 3650
      ) {
        setError("Thời hạn ghi nhận phải là số nguyên từ 1 đến 3650 ngày.")
        return
      }
      if (editing && getKey(editing)) {
        return run(() => merchantApi.updateCampaign(String(getKey(editing)), payload), "Đã cập nhật chiến dịch.")
      }
      setBusy(true); setError(""); setNotice("")
      try {
        const created = await merchantApi.createCampaign(payload) as AnyRow
        const campaignId = String(getKey(created))
        if (!campaignId || campaignId === "undefined") throw new Error("Không nhận được mã campaign vừa tạo.")
        const detail = await merchantApi.campaign(campaignId) as AnyRow
        setEditing(flattenRow(detail))
        setSelected(null)
        setNotice("Đã tạo chiến dịch. Bạn có thể thêm video ngay bên dưới.")
        await load()
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : "Không thể tạo chiến dịch.")
      } finally {
        setBusy(false)
      }
      return
    }
    if (slug === "vouchers") return run(() => isEdit ? merchantApi.updateVoucher(String(getKey(editing!)), payload) : merchantApi.createVoucher(payload), isEdit ? "Đã cập nhật mã ưu đãi." : "Đã tạo mã ưu đãi.")
    if (slug === "knowledge-documents") return run(() => merchantApi.updateKnowledgeDocument(String(getKey(editing!)), { title: payload.title, productId: payload.productId || null }), "Đã cập nhật tài liệu.")
  }
  const formFields = fieldsFor(slug)
  const actions = (row: AnyRow) => {
    const id = String(getKey(row)); const buttons: ReactNode[] = []
    if (id && ["products","campaigns","vouchers","resellers","bookings","commissions","payouts","knowledge-documents"].includes(slug)) buttons.push(<Button key="detail" size="sm" variant="ghost" title="Xem chi tiết" onClick={() => slug === "products" ? openProduct(id) : void run(async () => { const detail = slug === "campaigns" ? await merchantApi.campaign(id) : slug === "vouchers" ? await merchantApi.voucher(id) : slug === "resellers" ? await merchantApi.reseller(id) : slug === "bookings" ? await merchantApi.booking(id) : slug === "commissions" ? await merchantApi.commission(id) : slug === "payouts" ? await merchantApi.payout(id) : await merchantApi.knowledgeDocument(id); setSelected(detail as AnyRow) }, "Đã tải chi tiết.", false)}><Eye className="size-4"/></Button>)
    if (["products","campaigns","vouchers","knowledge-documents"].includes(slug)) buttons.push(<Button key="edit" size="sm" variant="ghost" title="Chỉnh sửa" onClick={() => setEditing(row)}><Pencil className="size-4"/></Button>)
    if (slug === "products") buttons.push(<Button key="toggle" size="sm" variant="outline" disabled={busy} onClick={() => void run(() => merchantApi.setProductAvailability(id, row.availabilityStatus === "AVAILABLE" ? "UNAVAILABLE" : "AVAILABLE"), "Đã cập nhật tình trạng sản phẩm.")}>{row.availabilityStatus === "AVAILABLE" ? "Ngừng bán" : "Mở bán"}</Button>)
    if (slug === "campaigns") buttons.push(<Button key="toggle" size="sm" variant="outline" disabled={busy} onClick={() => void run(() => merchantApi.setCampaignStatus(id, row.status === "ACTIVE" ? "PAUSED" : "ACTIVE"), "Đã cập nhật chiến dịch.")}>{row.status === "ACTIVE" ? "Tạm dừng" : "Kích hoạt"}</Button>)
    if (slug === "conversion-review" && row.bookingId && String(row.bookingStatus).toUpperCase() === "PENDING") {
      buttons.push(<Button key={`approve-${row.bookingId}`} size="sm" disabled={busy} onClick={() => void run(() => merchantApi.reviewConversion(String(row.bookingId), "APPROVE"), "Đã xác nhận đơn. Hoa hồng sẽ được tạo khi đơn chuyển sang Hoàn tất.")}>Duyệt đơn</Button>)
      buttons.push(<Button key={`reject-${row.bookingId}`} size="sm" variant="outline" disabled={busy} onClick={() => void run(() => merchantApi.reviewConversion(String(row.bookingId), "REJECT"), "Đã từ chối đơn.")}>Từ chối</Button>)
    }
    if (slug === "bookings" && row.bookingId && String(row.bookingStatus).toUpperCase() === "CONFIRMED") buttons.push(<Button key="complete-booking" size="sm" disabled={busy} onClick={() => void run(() => merchantApi.completeBooking(String(row.bookingId)), "Đã hoàn tất đơn. Nếu đơn có liên kết theo dõi hợp lệ, hoa hồng chờ xử lý đã được tạo.")}>Hoàn tất đơn</Button>)
    if (slug === "commissions") {
      const currentStatus = String(row.status ?? "").toUpperCase()
      const bookingStatus = String(row.bookingStatus ?? "").toUpperCase()
      const allowed = ["PENDING", "APPROVED"].includes(currentStatus)
        ? [ ...(bookingStatus === "COMPLETED" ? ["PAYABLE"] : []), ...(bookingStatus === "CANCELLED" ? ["CANCELLED"] : []), ...(bookingStatus === "REFUNDED" ? ["REVERSED"] : []) ]
        : []
      if (allowed.length) buttons.push(<select key="status" aria-label="Trạng thái hoa hồng" defaultValue="" className="h-8 rounded-md border px-2 text-xs" onChange={(e) => { if (e.target.value) void run(() => merchantApi.setCommissionStatus(String(row.commissionId), e.target.value), "Đã cập nhật trạng thái hoa hồng."); e.target.value = "" }}><option value="">Cập nhật</option>{allowed.map((s) => <option key={s} value={s}>{statusName(s)}</option>)}</select>)
    }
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
    if (slug === "payouts") {
      const payoutStatus = String(row.status ?? "").toUpperCase()
      const allowed = payoutStatus === "PROCESSING" ? ["COMPLETED", "FAILED"] : payoutStatus === "FAILED" ? ["PROCESSING"] : []
      if (allowed.length) buttons.push(<select key="payout-status" aria-label="Trạng thái chi trả" defaultValue="" className="h-8 rounded-md border px-2 text-xs" onChange={(e) => { if (e.target.value) void run(() => merchantApi.setPayoutStatus(id, { status: e.target.value, paymentReference: row.paymentReference }), "Đã cập nhật trạng thái chi trả."); e.target.value = "" }}><option value="">Cập nhật</option>{allowed.map((s) => <option key={s} value={s}>{statusName(s)}</option>)}</select>)
    }

    if (slug === "payouts") buttons.push(<Button key="export" size="sm" variant="outline" onClick={() => void run(async () => { const blob = await merchantApi.downloadPayout(id); const url=URL.createObjectURL(blob); const a=document.createElement("a"); a.href=url; a.download="chi-tra-"+id+".csv"; a.click(); URL.revokeObjectURL(url) }, "Đã xuất tệp chi trả.")}><Download className="size-4"/> CSV</Button>)
    return buttons
  }
  const upload = async () => { if (docFile) await run(() => merchantApi.uploadKnowledgeDocument(docFile), "Đã tải tài liệu lên.") }

    return <div className="space-y-5">
    <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-[.15em] text-teal-800">Không gian doanh nghiệp</p><h1 className="mt-1 text-3xl font-semibold tracking-tight">{config.title}</h1><p className="mt-1 text-sm text-slate-500">{config.description}</p></div><div className="flex gap-2"><Button variant="outline" onClick={() => void load()} disabled={loading}><RefreshCw className={loading ? "size-4 animate-spin" : "size-4"}/>Tải lại</Button>{formFields.length > 0 && <Button onClick={() => setEditing({})} className="bg-teal-800 hover:bg-teal-900"><Plus className="size-4"/>Tạo mới</Button>}</div></div>
    {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
    {notice && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
    {slug === "resellers" && <div className="space-y-4">
      <div role="tablist" aria-label="Các mục cộng tác viên" className="flex w-full flex-col gap-1 rounded-2xl border border-slate-200 bg-slate-100/80 p-1.5 shadow-sm sm:flex-row">
        {([ ["points", "Xếp hạng điểm"], ["commission", "Xếp hạng hoa hồng"], ["applications", "Duyệt yêu cầu tham gia"], ["manage", "Quản lý cộng tác viên"] ] as const).map(([value, label]) => <button key={value} type="button" role="tab" aria-selected={resellerTab === value} onClick={() => setResellerTab(value)} className={`min-h-11 flex-1 rounded-xl px-3 py-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2 ${resellerTab === value ? "bg-white text-teal-900 shadow-sm ring-1 ring-slate-200/80" : "text-slate-600 hover:bg-white/70 hover:text-slate-900"}`}>{label}</button>)}
      </div>
      {resellerTab === "points" && <div role="tabpanel"><ResellerPointsLeaderboard showAll={showAllRanks} onToggle={() => { if (demoEngagement.length > 3) setShowAllRanks((value) => !value) }} /></div>}
      {resellerTab === "commission" && <div role="tabpanel"><ResellerCommissionLeaderboard rows={commissionLeaderboard} loading={commissionLoading} error={commissionError} /></div>}
    </div>}
    {slug === "knowledge-documents" && <Card><CardContent className="flex flex-wrap items-center gap-3 p-4"><Input type="file" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={(e) => setDocFile(e.target.files?.[0] ?? null)}/><Button disabled={!docFile || busy} onClick={() => void upload()}>Tải tài liệu lên</Button></CardContent></Card>}
    {slug === "bookings" && <BookingCreator onCreate={(payload) => run(() => merchantApi.createBooking(payload), "Đã tạo đơn đặt dịch vụ.")}/>}
    {slug === "payouts" && <PayoutCreator onCreate={(payload) => run(() => merchantApi.createPayout(payload), "Đã tạo đợt chi trả.")}/>}
    {(slug !== "resellers" || resellerTab === "manage" || resellerTab === "applications") && <Card className="border-slate-200/80 shadow-sm"><CardHeader><CardTitle>{slug === "resellers" && resellerTab === "applications" ? "Yêu cầu tham gia chiến dịch" : config.title}</CardTitle><CardDescription>{slug === "resellers" && resellerTab === "applications" ? "Danh sách mặc định chỉ hiển thị yêu cầu đang chờ. Duyệt yêu cầu sẽ tự tạo liên kết theo dõi cho cộng tác viên." : `${total} bản ghi từ API doanh nghiệp`}</CardDescription></CardHeader><CardContent className="space-y-4"><div className="flex flex-col gap-3 md:flex-row"><div className="relative min-w-0 flex-1"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400"/><Input className="pl-9" placeholder="Tìm kiếm" value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => { if(e.key==="Enter") void load() }}/></div><Input className="md:w-56" placeholder={slug === "resellers" && resellerTab === "applications" ? "Lọc trạng thái (mặc định: PENDING)" : "Lọc theo trạng thái"} value={status} onChange={(e) => setStatus(e.target.value)} onKeyDown={(e) => { if(e.key==="Enter") void load() }}/><Button variant="outline" onClick={() => void load()}><Search className="size-4"/>Lọc</Button></div>
      {loading ? <div className="flex justify-center p-12 text-slate-500"><LoaderCircle className="size-5 animate-spin"/></div> : rows.length ? <div className="overflow-x-auto"><table className="w-full min-w-[850px] text-left text-sm"><thead><tr className="border-b text-xs text-slate-500">{columns.map((key) => <th key={key} className="px-3 py-3 font-medium">{labelOf(key)}</th>)}<th className="px-3 py-3 font-medium">Thao tác</th></tr></thead><tbody>{rows.map((source, index) => { const row=flattenRow(source); return <tr key={`${String(getKey(row) ?? "row")}-${index}`} className="border-b last:border-0">{columns.map((key) => { const value=displayCell(key,row[key],row); return <td key={key} className="max-w-64 truncate px-3 py-3.5 text-slate-700" title={String(value)}>{key.toLowerCase().includes("status") ? <Badge variant="outline">{value}</Badge> : value}</td>})}<td className="px-3 py-3"><div className="flex flex-wrap gap-1">{actions(row)}</div></td></tr> })}</tbody></table></div> : <div className="py-12 text-center text-sm text-slate-500">{error ? "Không thể tải dữ liệu." : "Chưa có dữ liệu phù hợp."}</div>}
      <p className="text-xs text-slate-400">Đang hiển thị {rows.length} / {total} bản ghi</p></CardContent></Card>}
    {((selected || editing) && slug !== "products") && <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-slate-950/40 p-4"><Card role="dialog" aria-modal="true" className="my-auto max-h-[90vh] w-full max-w-3xl overflow-y-auto"><CardHeader className="flex flex-row items-start justify-between"><div><CardTitle>{editing ? (Object.keys(editing).length ? "Chỉnh sửa thông tin" : "Tạo mới") : "Chi tiết"}</CardTitle><CardDescription>Thông tin được tải trực tiếp từ API merchant.</CardDescription></div><Button variant="outline" onClick={() => {setSelected(null);setEditing(null)}}>Đóng</Button></CardHeader>{editing ? <form key={editing && getKey(editing) ? String(getKey(editing)) : "new-campaign"} onSubmit={(e) => void save(e)}><CardContent className="grid gap-4 sm:grid-cols-2">{formFields.map((field) => {
      if (slug === "campaigns" && field === "commissionCurrency" && campaignCommissionType !== "FIXED_AMOUNT") return null
      const currentVal = inputValue(field, editing[field])
      const isRequired = ["title","productId","price","currency","availabilityStatus","commissionType","commissionRate","cookieWindowDays","code","name","discountType","discountValue","minOrderAmount"].includes(field) || (slug === "campaigns" && field === "commissionCurrency" && campaignCommissionType === "FIXED_AMOUNT")
      return <label key={field} className={`space-y-1.5 text-sm ${["description","termsText"].includes(field) ? "sm:col-span-2" : ""}`}><span>{labelOf(field)}{isRequired ? " *" : ""}</span>{["description","termsText"].includes(field) ? <textarea name={field} defaultValue={editing[field] ?? ""} rows={3} className="w-full rounded-md border p-2"/> : slug === "campaigns" && field === "productId" ? <select name={field} required defaultValue={currentVal} className="h-9 w-full rounded-md border border-input bg-white px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"><option value="">-- Chọn sản phẩm --</option>{currentVal && !merchantProducts.some((p) => String(getKey(p)) === currentVal) && <option value={currentVal}>{editing.productTitle || currentVal}</option>}{merchantProducts.map((product) => { const pid = String(getKey(product)); const priceLabel = product.price != null ? ` — ${Number(product.price).toLocaleString("vi-VN")} ${product.currency ?? "VND"}` : ""; const soldOutLabel = product.availabilityStatus === "SOLD_OUT" ? " (Hết chỗ)" : ""; return <option key={pid} value={pid}>{product.title ?? pid}{priceLabel}{soldOutLabel}</option> })}</select> : slug === "campaigns" && field === "commissionType" ? <select name={field} required value={campaignCommissionType} onChange={(e) => setCampaignCommissionType(e.target.value)} className="h-9 w-full rounded-md border border-input bg-white px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"><option value="PERCENTAGE">Tỷ lệ (%)</option><option value="FIXED_AMOUNT">Số tiền cố định</option></select> : <Input name={field} type={["price","salePrice","commissionRate","cookieWindowDays","discountValue","maxDiscountAmount","minOrderAmount","usageLimit","perCustomerLimit"].includes(field)?"number":field.toLowerCase().includes("date")||field.endsWith("At")?"datetime-local":"text"} min={field === "cookieWindowDays" ? 1 : field === "commissionRate" ? 0 : undefined} max={field === "cookieWindowDays" ? 3650 : slug === "campaigns" && field === "commissionRate" && campaignCommissionType === "PERCENTAGE" ? 100 : undefined} step={field === "cookieWindowDays" ? 1 : slug === "campaigns" && field === "commissionRate" && campaignCommissionType === "FIXED_AMOUNT" ? 10000 : "any"} required={isRequired} defaultValue={currentVal} />}</label>
    })}</CardContent>{slug === "campaigns" && editing && getKey(editing) && <div className="px-5 pb-5"><MerchantCampaignVideos campaignId={String(getKey(editing))} editable /></div>}<div className="flex justify-end gap-2 border-t p-4"><Button type="button" variant="outline" onClick={() => setEditing(null)}>Hủy</Button><Button disabled={busy} type="submit" className="bg-teal-800">Lưu</Button></div></form> : <CardContent><div className="grid gap-3 p-5 sm:grid-cols-2">{Object.entries(selected ?? {}).map(([key, value]) => <div key={key} className="min-w-0 rounded-lg border bg-white p-3"><p className="text-xs font-medium text-slate-500">{labelOf(key)}</p><p className="mt-1 break-words text-sm text-slate-800">{displayCell(key, value, selected ?? undefined)}</p></div>)}</div>{slug === "campaigns" && selected?.id && <div className="px-5 pb-5"><MerchantCampaignVideos campaignId={String(selected.id)}/></div>}</CardContent>}</Card></div>}
    {(((selected && slug === "products" && getKey(selected) === productId) || (editing && slug === "products"))) && <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-slate-950/40 p-4"><Card role="dialog" aria-modal="true" className="my-auto max-h-[90vh] w-full max-w-3xl overflow-y-auto"><CardHeader className="flex flex-row items-start justify-between"><div><CardTitle>{editing ? (Object.keys(editing).length ? "Chỉnh sửa thông tin" : "Tạo mới") : "Chi tiết"}</CardTitle><CardDescription>Thông tin được tải trực tiếp từ API merchant.</CardDescription></div><Button variant="outline" onClick={() => { if (slug === "products") openProduct(); setSelected(null); setEditing(null) }}>Đóng</Button></CardHeader>{editing ? <form key={editing && getKey(editing) ? String(getKey(editing)) : "new-product"} onSubmit={(e) => void save(e)}><CardContent className="grid gap-4 sm:grid-cols-2">{formFields.map((field) => {
      const currentVal = inputValue(field, editing[field])
      const isPriceField = field === "price" || field === "salePrice"
      const isRequired = ["title","price","currency","availabilityStatus"].includes(field)
      return <label key={field} className={`space-y-1.5 text-sm ${["description","termsText"].includes(field) ? "sm:col-span-2" : ""}`}><span>{labelOf(field)}{isRequired ? " *" : ""}</span>{["description","termsText"].includes(field) ? <textarea name={field} defaultValue={editing[field] ?? ""} rows={3} className="w-full rounded-md border p-2"/> : field === "categoryCode" ? <select name={field} defaultValue={currentVal} className="h-9 w-full rounded-md border border-input bg-white px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"><option value="">-- Chọn danh mục --</option>{currentVal && !productCategoryLabelMap[currentVal] && <option value={currentVal}>{currentVal}</option>}{PRODUCT_CATEGORY_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select> : field === "destinationCode" ? <select name={field} defaultValue={currentVal} className="h-9 w-full rounded-md border border-input bg-white px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"><option value="">-- Chọn điểm đến --</option>{currentVal && !productDestinationLabelMap[currentVal] && <option value={currentVal}>{currentVal}</option>}{PRODUCT_DESTINATION_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select> : <Input name={field} type={isPriceField ? "number" : "text"} min={isPriceField ? 0 : undefined} step={isPriceField ? 10000 : "any"} required={isRequired} defaultValue={currentVal} />}</label>
    })}<div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:col-span-2"><div className="flex flex-wrap items-center justify-between gap-2"><div><p className="text-sm font-semibold text-slate-800">Hình ảnh sản phẩm <span className="font-normal text-slate-500">(không bắt buộc)</span></p><p className="mt-0.5 text-xs text-slate-500">Tải ảnh từ máy tính (JPG, PNG, WebP ≤ 5MB) hoặc dán link ảnh. Nếu bỏ trống, hệ thống tự dùng ảnh mẫu.</p></div><Badge variant="outline" className="bg-white text-xs">{productImages.length} / 20 ảnh</Badge></div><div className="flex flex-col gap-2 sm:flex-row sm:items-center"><label className={`inline-flex h-9 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-md border border-teal-700 bg-teal-800 px-3.5 text-xs font-medium text-white transition-colors hover:bg-teal-900 ${uploadingImages || productImages.length >= 20 ? "pointer-events-none opacity-60" : ""}`}>{uploadingImages ? <LoaderCircle className="size-4 animate-spin"/> : <ImagePlus className="size-4"/>}<span>{uploadingImages ? "Đang tải ảnh..." : "Tải ảnh từ máy"}</span><input type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" disabled={uploadingImages || productImages.length >= 20} onChange={(e) => { void handleUploadProductImages(e.target.files); e.target.value = "" }}/></label><div className="flex min-w-0 flex-1 items-center gap-2"><div className="relative min-w-0 flex-1"><Link2 className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-slate-400"/><Input type="url" value={imageUrlInput} onChange={(e) => { setImageUrlInput(e.target.value); setImageError("") }} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); handleAddImageUrl() } }} placeholder="Hoặc dán link ảnh https://..." className="h-9 bg-white pl-8 text-xs"/></div><Button type="button" variant="outline" size="sm" className="h-9 shrink-0 px-3 text-xs" onClick={handleAddImageUrl} disabled={!imageUrlInput.trim() || productImages.length >= 20}>Thêm link</Button></div></div>{imageError && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">{imageError}</p>}{productImages.length > 0 ? <div className="grid grid-cols-2 gap-3 pt-1 sm:grid-cols-3">{productImages.map((imgUrl, idx) => <div key={`${imgUrl}-${idx}`} className="relative flex flex-col rounded-lg border border-slate-200 bg-white p-2 shadow-xs"><div className="relative flex aspect-[4/3] w-full items-center justify-center rounded-md bg-slate-100/80 p-1">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={resolveProductImageUrl(imgUrl)} alt={`Ảnh sản phẩm ${idx + 1}`} className="max-h-full max-w-full rounded object-contain"/></div><button type="button" aria-label={`Xóa ảnh ${idx + 1}`} onClick={() => setProductImages((current) => current.filter((_, i) => i !== idx))} className="absolute right-3 top-3 grid size-6 place-items-center rounded-full bg-slate-900/80 text-white shadow-sm transition hover:bg-rose-600"><X className="size-3.5"/></button><p className="mt-1.5 truncate text-center text-[11px] font-medium text-slate-600">{idx === 0 ? "Ảnh 1 · Ảnh bìa" : `Ảnh ${idx + 1}`}</p></div>)}</div> : <div className="rounded-lg border border-dashed border-slate-300 bg-white/80 px-4 py-5 text-center text-xs text-slate-500">Chưa có ảnh nào. Bấm <b>Tải ảnh từ máy</b> để thêm ảnh thực tế cho sản phẩm.</div>}</div></CardContent><div className="flex justify-end gap-2 border-t p-4"><Button type="button" variant="outline" onClick={() => setEditing(null)}>Hủy</Button><Button disabled={busy || uploadingImages} type="submit" className="bg-teal-800">Lưu</Button></div></form> : <CardContent><div className="grid gap-3 p-5 sm:grid-cols-2">{Object.entries(selected ?? {}).filter(([key]) => key !== "images").map(([key, value]) => <div key={key} className="min-w-0 rounded-lg border bg-white p-3"><p className="text-xs font-medium text-slate-500">{labelOf(key)}</p><p className="mt-1 break-words text-sm text-slate-800">{displayCell(key, value, selected ?? undefined)}</p></div>)}</div>{(() => { const detailImages = normalizeImageUrls(selected?.images); return detailImages.length > 0 ? <div className="px-5 pb-5"><p className="mb-2.5 text-sm font-semibold text-slate-800">Hình ảnh sản phẩm ({detailImages.length})</p><div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{detailImages.map((imgUrl, idx) => <a key={`${imgUrl}-${idx}`} href={resolveProductImageUrl(imgUrl)} target="_blank" rel="noopener noreferrer" className="flex flex-col rounded-lg border border-slate-200 bg-white p-2 shadow-xs transition hover:border-teal-600"><div className="flex aspect-[4/3] w-full items-center justify-center rounded-md bg-slate-100/80 p-1">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={resolveProductImageUrl(imgUrl)} alt={`Ảnh sản phẩm ${idx + 1}`} className="max-h-full max-w-full rounded object-contain"/></div><span className="mt-1.5 text-center text-[11px] font-medium text-slate-500">{idx === 0 ? "Ảnh bìa" : `Ảnh ${idx + 1}`}</span></a>)}</div></div> : null })()}{slug === "products" && selected && <ProductMarketingVideo key={String(getKey(selected))} id={String(getKey(selected))} merchant />}</CardContent>}</Card></div>}
  </div>
}

const medalStyle = [
  { shell: "from-yellow-200 via-amber-100 to-yellow-400 shadow-[0_6px_18px_rgba(217,119,6,.25)]", face: "from-yellow-50 via-amber-100 to-amber-300", ink: "text-amber-700", ribbon: "from-rose-500 to-rose-800" },
  { shell: "from-slate-100 via-white to-slate-300 shadow-[0_6px_18px_rgba(71,85,105,.2)]", face: "from-white via-slate-100 to-slate-300", ink: "text-slate-600", ribbon: "from-blue-500 to-blue-800" },
  { shell: "from-orange-200 via-amber-100 to-orange-400 shadow-[0_6px_18px_rgba(194,65,12,.22)]", face: "from-orange-50 via-orange-100 to-orange-300", ink: "text-orange-800", ribbon: "from-orange-500 to-orange-800" },
]

function RankMedal({ rank }: { rank: number }) {
  const style = medalStyle[rank - 1]
  if (!style) return <div className="grid size-12 place-items-center rounded-full border border-slate-200 bg-white font-semibold text-slate-500" aria-label={`Hạng ${rank}`}>{rank}</div>
  return <div className="relative mx-auto h-16 w-14" aria-label={`Hạng ${rank}`}>
    <div aria-hidden="true" className={`absolute left-1/2 top-10 z-0 flex -translate-x-1/2 gap-1`}>
      <span className={`h-6 w-3.5 bg-gradient-to-b ${style.ribbon} [clip-path:polygon(0_0,100%_0,100%_100%,50%_72%,0_100%)]`} />
      <span className={`h-6 w-3.5 bg-gradient-to-b ${style.ribbon} [clip-path:polygon(0_0,100%_0,100%_100%,50%_72%,0_100%)]`} />
    </div>
    <div className={`absolute left-1/2 top-0 z-10 grid size-14 -translate-x-1/2 place-items-center rounded-full bg-gradient-to-br p-[3px] ${style.shell}`}>
      <div className={`relative grid size-full place-items-center rounded-full border border-white/90 bg-gradient-to-br ${style.face}`}>
        <span className="absolute inset-[4px] rounded-full border border-white/80" />
        <span className={`relative mt-0.5 flex flex-col items-center leading-none ${style.ink}`}><span className="text-[8px] font-bold uppercase tracking-wider">Hạng</span><span className="text-[23px] font-extrabold">{rank}</span></span>
        <span className="absolute right-2 top-1.5 size-2 rounded-full bg-white/70 blur-[1px]" />
      </div>
    </div>
  </div>
}

function ResellerPointsLeaderboard({ showAll, onToggle }: { showAll: boolean; onToggle: () => void }) {
  const visible = showAll ? demoEngagement : demoEngagement.slice(0, 3)
  return <Card className="gap-0 overflow-hidden border-amber-200/80 p-0 shadow-sm">
    <CardHeader className="border-b border-amber-100 bg-gradient-to-r from-amber-50 via-white to-teal-50 pt-4 sm:flex-row sm:items-center sm:gap-4">
      <div className="grid size-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-amber-300 to-orange-500 text-white shadow-lg shadow-amber-200"><Trophy className="size-7" /></div>
      <div><CardTitle className="text-xl">Bảng xếp hạng điểm cộng tác viên</CardTitle><CardDescription className="mt-1">Xếp hạng dựa trên mức độ tương tác trên mạng xã hội.</CardDescription></div>
    </CardHeader>
    <CardContent className="p-0">
      <div className="border-b border-amber-100 bg-amber-50/70 px-5 py-3 text-sm text-amber-900">Điểm được tính: <b>1 lượt thích = 1 điểm</b><span className="mx-2">·</span><b>1 lượt chia sẻ = 2 điểm</b><span className="mx-2">·</span><b>1 bình luận = 3 điểm</b></div>
      <div className="border-b border-slate-100 bg-teal-50/70 px-5 py-3 text-sm text-teal-900">Số lượt tương tác dưới đây là dữ liệu minh họa. API hiện chưa cung cấp lượt thích, chia sẻ và bình luận theo từng cộng tác viên.</div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="bg-gradient-to-r from-amber-50/80 to-teal-50/80 text-xs uppercase tracking-wider text-slate-500"><tr><th className="w-20 px-5 py-4 text-left">Hạng</th><th className="px-4 py-4 text-left">Cộng tác viên</th><th className="w-24 px-3 py-4 text-center">Lượt thích</th><th className="w-24 px-3 py-4 text-center">Chia sẻ</th><th className="w-28 px-3 py-4 text-center">Bình luận</th><th className="w-32 px-5 py-4 text-center">Điểm</th></tr></thead>
          <tbody>{visible.map((row, index) => <tr key={row.name} className={`border-t border-slate-100 ${index === 0 ? "bg-amber-50/50" : index === 1 ? "bg-slate-50/70" : index === 2 ? "bg-orange-50/40" : "bg-white"}`}>
            <td className="px-5 py-4"><RankMedal rank={index + 1} /></td><td className="px-4 py-4"><span className="font-semibold text-slate-900">{row.name}</span></td>
            <td className="px-3 py-4 text-center text-slate-700"><span className="inline-flex items-center gap-1.5"><Heart className="size-3.5 text-rose-500" />{row.likes}</span></td><td className="px-3 py-4 text-center text-slate-700"><span className="inline-flex items-center gap-1.5"><Share2 className="size-3.5 text-blue-500" />{row.shares}</span></td><td className="px-3 py-4 text-center text-slate-700"><span className="inline-flex items-center gap-1.5"><MessageCircle className="size-3.5 text-teal-600" />{row.comments}</span></td>
            <td className="px-5 py-4 text-center"><span className="inline-flex min-w-24 items-center justify-center gap-1 rounded-xl border border-teal-100 bg-white px-3 py-2 font-bold text-teal-800 shadow-sm">{row.points}<span className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">điểm</span></span></td>
          </tr>)}</tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-4 text-sm text-slate-500"><span>Điểm được tính tự động theo công thức tương tác.</span><Button variant="ghost" className="gap-1 font-semibold text-teal-800 hover:text-teal-950" onClick={onToggle}>Xem thêm <span aria-hidden="true">⌄</span></Button></div>
    </CardContent>
  </Card>
}

function ResellerCommissionLeaderboard({ rows, loading, error }: { rows: Array<{ id: string; name: string; email?: string; campaigns: number; amount: number }>; loading: boolean; error: string }) {
  const currency = (value: number) => new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND", maximumFractionDigits: 0 }).format(value)
  return <Card className="gap-0 overflow-hidden border-indigo-200/80 p-0 shadow-sm">
    <CardHeader className="border-b border-indigo-100 bg-gradient-to-r from-indigo-50 via-white to-violet-50 pt-4 sm:flex-row sm:items-center sm:gap-4">
      <div className="grid size-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-lg shadow-indigo-200"><Coins className="size-7" /></div>
      <div><CardTitle className="text-xl">Bảng xếp hạng hoa hồng</CardTitle><CardDescription className="mt-1">Cộng tác viên có tổng hoa hồng ghi nhận cao nhất, lấy từ báo cáo merchant.</CardDescription></div>
    </CardHeader>
    <CardContent className="p-0">
      {error && <div role="alert" className="border-b border-rose-100 bg-rose-50 px-5 py-3 text-sm text-rose-800">Không tải được dữ liệu hoa hồng: {error}</div>}
      <div className="overflow-x-auto"><table className="w-full min-w-[680px] text-sm"><thead className="bg-gradient-to-r from-indigo-50/80 to-violet-50/80 text-xs uppercase tracking-wider text-slate-500"><tr><th className="w-20 px-5 py-4 text-left">Hạng</th><th className="px-4 py-4 text-left">Cộng tác viên</th><th className="w-32 px-3 py-4 text-center">Chiến dịch</th><th className="w-56 px-5 py-4 text-center">Tổng hoa hồng</th></tr></thead>
        <tbody>{loading ? <tr><td colSpan={4} className="py-12 text-center text-slate-500"><span className="inline-flex items-center gap-2"><LoaderCircle className="size-4 animate-spin"/>Đang tải bảng xếp hạng…</span></td></tr> : rows.length ? rows.map((row, index) => <tr key={row.id} className={`border-t border-slate-100 ${index === 0 ? "bg-indigo-50/50" : index === 1 ? "bg-slate-50/70" : index === 2 ? "bg-violet-50/40" : "bg-white"}`}><td className="px-5 py-4"><RankMedal rank={index + 1}/></td><td className="px-4 py-4"><div className="font-semibold text-slate-900">{row.name}</div>{row.email && <div className="mt-0.5 text-xs text-slate-500">{row.email}</div>}</td><td className="px-3 py-4 text-center text-slate-600">{row.campaigns}</td><td className="px-5 py-4 text-center"><span className="inline-flex min-w-36 items-center justify-center rounded-xl border border-indigo-100 bg-white px-3 py-2 font-bold text-indigo-800 shadow-sm">{currency(row.amount)}</span></td></tr>) : <tr><td colSpan={4} className="px-5 py-14 text-center text-slate-500">Chưa có dữ liệu hoa hồng để xếp hạng.</td></tr>}</tbody>
      </table></div>
      <div className="border-t border-slate-100 px-5 py-4 text-sm text-slate-500">Số liệu lấy từ báo cáo hoa hồng của cộng tác viên trong API merchant.</div>
    </CardContent>
  </Card>
}

function BookingCreator({ onCreate }: { onCreate: (payload: { productId: string; totalAmount: number; trackingCode?: string; customerId?: string }) => void }) {
  return <Card><CardHeader><CardTitle>Tạo đơn đặt dịch vụ</CardTitle><CardDescription>Ghi nhận đơn thủ công. Đơn cần được xác nhận và hoàn tất trước khi hệ thống tạo hoa hồng.</CardDescription></CardHeader><CardContent><form className="grid gap-3 sm:grid-cols-2" onSubmit={(event) => { event.preventDefault(); const data = new FormData(event.currentTarget); const trackingCode = String(data.get("trackingCode") ?? "").trim(); const customerId = String(data.get("customerId") ?? "").trim(); onCreate({ productId: String(data.get("productId")).trim(), totalAmount: Number(data.get("totalAmount")), ...(trackingCode ? { trackingCode } : {}), ...(customerId ? { customerId } : {}) }) }}><Input name="productId" placeholder="Mã sản phẩm (UUID)" required/><Input name="totalAmount" type="number" min="0" step="0.01" placeholder="Tổng tiền" required/><Input name="trackingCode" maxLength={100} placeholder="Mã theo dõi (không bắt buộc)"/><Input name="customerId" placeholder="Mã khách hàng (không bắt buộc)"/><Button type="submit" className="sm:col-span-2">Tạo đơn</Button></form></CardContent></Card>
}

function PayoutCreator({ onCreate }: { onCreate: (payload: any) => void }) {
  return <Card><CardHeader><CardTitle>Tạo đợt chi trả</CardTitle><CardDescription>Chỉ chọn hoa hồng trạng thái PAYABLE, cùng cộng tác viên và loại tiền.</CardDescription></CardHeader><CardContent><form className="grid gap-3 sm:grid-cols-3" onSubmit={(event) => { event.preventDefault(); const data=new FormData(event.currentTarget); onCreate({ resellerId:String(data.get("resellerId")), currency:String(data.get("currency")), commissionIds:String(data.get("commissionIds")).split(/[\s,]+/).filter(Boolean) }) }}><Input name="resellerId" placeholder="Mã cộng tác viên" required/><Input name="currency" placeholder="VND" defaultValue="VND" required/><Input name="commissionIds" placeholder="Danh sách mã hoa hồng, cách nhau dấu phẩy" required/><Button type="submit" className="sm:col-span-3">Tạo đợt chi trả</Button></form></CardContent></Card>
}
