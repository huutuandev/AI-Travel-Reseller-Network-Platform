import type { MerchantBranding } from "@/lib/merchant/api"
import type { Journey } from "@/lib/storefront-data"

export type VideoStudioCampaignJson = {
  campaignName: string
  destination: string
  seasonYear: string
  tourDuration: string
  targetAudience: string
  coreMessage: string
  highlights: string[]
  activities: string[]
  tourPrice: string
  promotion: {
    discountPercent: number
    callToAction: string
    terms: string
  }
  durationSeconds: number
  brandColors: string[]
}

export type VideoStudioFormDraft = {
  campaignName: string
  destination: string
  seasonYear: string
  tourDuration: string
  targetAudience: string
  coreMessage: string
  highlightsText: string
  activitiesText: string
  tourPrice: string
  discountPercent: string
  callToAction: string
  terms: string
  brandColors: string[]
}

export type BackendCampaignRecord = {
  id: string
  title?: string | null
  description?: string | null
  termsText?: string | null
  startDate?: string | null
  endDate?: string | null
  status?: string | null
  commissionType?: string | null
  commissionRate?: number | string | null
  product?: {
    id?: string
    title?: string | null
    price?: number | string | null
    currency?: string | null
    availabilityStatus?: string | null
  } | null
}

export type BackendProductRecord = {
  id: string
  title?: string | null
  description?: string | null
  categoryCode?: string | null
  destinationCode?: string | null
  images?: unknown[]
  price?: number | string | null
  salePrice?: number | string | null
  currency?: string | null
  availabilityStatus?: string | null
}

export type BackendVoucherRecord = {
  id?: string
  code?: string | null
  name?: string | null
  discountType?: string | null
  discountValue?: number | string | null
  status?: string | null
}

export type VideoCampaignOption = {
  id: string
  source: "backend" | "sample"
  title: string
  shortDestination: string
  description: string
  image: string
  feature: string
  campaign?: BackendCampaignRecord
  product?: BackendProductRecord | null
  journey?: Journey
}

const FIXED_STUDIO_DURATION_SECONDS = 40
const DEFAULT_BRAND_COLORS = ["#0284c7", "#f59e0b", "#10b981"]

const DESTINATION_LABELS: Record<string, string> = {
  DA_NANG: "Đà Nẵng, Việt Nam",
  DANANG: "Đà Nẵng, Việt Nam",
  HOI_AN: "Hội An, Quảng Nam",
  HOIAN: "Hội An, Quảng Nam",
  HUE: "Huế, Việt Nam",
  HA_LONG: "Vịnh Hạ Long, Quảng Ninh",
  HALONG: "Vịnh Hạ Long, Quảng Ninh",
  PHU_QUOC: "Phú Quốc, Kiên Giang",
  PHUQUOC: "Phú Quốc, Kiên Giang",
  NHA_TRANG: "Nha Trang, Khánh Hòa",
  DA_LAT: "Đà Lạt, Lâm Đồng",
  SAPA: "Sa Pa, Lào Cai",
  SA_PA: "Sa Pa, Lào Cai",
  HA_NOI: "Hà Nội, Việt Nam",
  HANOI: "Hà Nội, Việt Nam",
  HO_CHI_MINH: "TP. Hồ Chí Minh, Việt Nam",
  QUY_NHON: "Quy Nhơn, Bình Định",
  NINH_BINH: "Ninh Bình, Việt Nam",
}

const AUDIENCE_BY_STYLE: Record<string, string> = {
  "Cinematic travel": "Gia đình trẻ, cặp đôi & du khách yêu thích trải nghiệm nghỉ dưỡng cao cấp",
  "Social media upbeat": "Nhóm bạn trẻ 20–35 tuổi, tín đồ check-in & khám phá điểm đến mới",
  "Quiet and premium": "Khách hàng trung lưu, gia đình & du khách tìm kiếm kỳ nghỉ riêng tư, thư thái",
}

function toNumber(value: number | string | null | undefined): number | null {
  if (value === null || value === undefined || value === "") return null
  const num = Number(value)
  return Number.isFinite(num) ? num : null
}

function normalizeHexColor(value: string | null | undefined): string | null {
  if (!value) return null
  const trimmed = value.trim()
  return /^#[0-9a-fA-F]{6}$/.test(trimmed) ? trimmed.toLowerCase() : null
}

export function resolveBrandColors(branding?: MerchantBranding | null): string[] {
  const colors: string[] = []
  const primary = normalizeHexColor(branding?.primaryColor)
  const secondary = normalizeHexColor(branding?.secondaryColor)
  if (primary) colors.push(primary)
  if (secondary && !colors.includes(secondary)) colors.push(secondary)
  for (const fallback of DEFAULT_BRAND_COLORS) {
    if (colors.length >= 3) break
    if (!colors.includes(fallback)) colors.push(fallback)
  }
  return colors.slice(0, 3)
}

export function formatDestination(codeOrName: string | null | undefined, fallbackTitle?: string | null): string {
  if (codeOrName && codeOrName.trim()) {
    const normalizedKey = codeOrName.trim().toUpperCase().replace(/[\s-]+/g, "_")
    if (DESTINATION_LABELS[normalizedKey]) return DESTINATION_LABELS[normalizedKey]
    return codeOrName.trim()
  }
  const title = (fallbackTitle ?? "").toLowerCase()
  if (title.includes("bà nà") || title.includes("ba na") || title.includes("đà nẵng") || title.includes("da nang") || title.includes("sơn trà") || title.includes("son tra")) {
    return "Đà Nẵng, Việt Nam"
  }
  if (title.includes("hội an") || title.includes("hoi an")) return "Hội An, Quảng Nam"
  if (title.includes("huế") || title.includes("hue")) return "Huế, Việt Nam"
  if (title.includes("hạ long") || title.includes("ha long")) return "Vịnh Hạ Long, Quảng Ninh"
  if (title.includes("phú quốc") || title.includes("phu quoc")) return "Phú Quốc, Kiên Giang"
  return "Việt Nam"
}

export function deriveSeasonYear(startDate?: string | null): string {
  const date = startDate ? new Date(startDate) : new Date()
  const validDate = Number.isNaN(date.getTime()) ? new Date() : date
  const month = validDate.getMonth() + 1
  const year = validDate.getFullYear()
  if (month >= 3 && month <= 4) return `Mùa xuân ${year}`
  if (month >= 5 && month <= 8) return `Mùa hè ${year}`
  if (month >= 9 && month <= 11) return `Mùa thu ${year}`
  return `Mùa đông ${year}`
}

export function extractTourDuration(text: string): string {
  const match = text.match(/(\d+\s*ngày(?:\s*\d+\s*đêm)?|\d+\s*đêm)/i)
  if (match) return match[0].trim()
  return "3 ngày 2 đêm"
}

export function formatTourPrice(price: number | null, currency?: string | null): string {
  if (price === null || price <= 0) return "Liên hệ nhận báo giá ưu đãi"
  const cur = (currency ?? "VND").trim().toUpperCase()
  if (cur === "VND") {
    return `Chỉ từ ${Math.round(price).toLocaleString("vi-VN")} VNĐ / khách`
  }
  return `Chỉ từ ${price.toLocaleString("en-US")} ${cur} / khách`
}

export function extractFirstImageUrl(images?: unknown[]): string | null {
  if (!Array.isArray(images)) return null
  for (const item of images) {
    if (typeof item === "string" && (item.startsWith("http://") || item.startsWith("https://") || item.startsWith("/"))) {
      return item
    }
    if (item && typeof item === "object" && "url" in item) {
      const url = String((item as { url?: unknown }).url ?? "")
      if (url.startsWith("http://") || url.startsWith("https://") || url.startsWith("/")) return url
    }
  }
  return null
}

function splitSentences(text: string): string[] {
  return text
    .split(/[\n.;•\-]+/)
    .map((part) => part.trim())
    .filter((part) => part.length >= 6)
}

function buildDefaultHighlights(destination: string, productTitle: string): string[] {
  const lower = `${destination} ${productTitle}`.toLowerCase()
  if (lower.includes("đà nẵng") || lower.includes("bà nà") || lower.includes("sơn trà")) {
    return [
      "Cầu Rồng & Bờ biển Mỹ Khê",
      "Cầu Vàng Bà Nà Hills",
      "Bán đảo Sơn Trà & Chùa Linh Ứng",
    ]
  }
  if (lower.includes("hội an")) {
    return [
      "Phố cổ Hội An & Chùa Cầu lung linh đèn lồng",
      "Dòng sông Hoài thơ mộng về đêm",
      "Làng nghề truyền thống & bãi biển An Bàng",
    ]
  }
  if (lower.includes("huế")) {
    return [
      "Đại Nội Huế & quần thể di tích Cố đô",
      "Chùa Thiên Mụ bên dòng sông Hương",
      "Lăng Khải Định & kiến trúc cung đình",
    ]
  }
  if (lower.includes("hạ long")) {
    return [
      "Vịnh Hạ Long & hàng nghìn đảo đá vôi kỳ vĩ",
      "Hang Sửng Sốt & Đảo Ti Tốp",
      "Vịnh Lan Hạ xanh ngọc bình yên",
    ]
  }
  if (lower.includes("phú quốc")) {
    return [
      "Bãi Sao cát trắng & làn nước trong xanh",
      "Hoàng hôn Sunset Town & Cầu Hôn",
      "Quần đảo An Thới & cáp treo Hòn Thơm",
    ]
  }
  return [
    productTitle || `Danh thắng nổi bật tại ${destination}`,
    `Không gian nghỉ dưỡng chuẩn sao tại ${destination}`,
    "Điểm check-in biểu tượng không thể bỏ lỡ",
  ]
}

function buildDefaultActivities(destination: string): string[] {
  const lower = destination.toLowerCase()
  if (lower.includes("hạ long")) {
    return [
      "Nghỉ dưỡng trên du thuyền sang trọng giữa vịnh",
      "Chèo kayak khám phá hang động & vịnh xanh",
      "Thưởng thức tiệc hải sản tươi ngon lúc hoàng hôn",
    ]
  }
  if (lower.includes("hội an")) {
    return [
      "Dạo bước phố cổ & thả hoa đăng trên sông Hoài",
      "Khám phá ẩm thực đặc sản miền Trung tinh túy",
      "Trải nghiệm nghỉ dưỡng boutique ven sông",
    ]
  }
  if (lower.includes("phú quốc")) {
    return [
      "Nghỉ dưỡng resort biển 5 sao cao cấp",
      "Lặn ngắm san hô & khám phá đảo ngọc",
      "Ngắm hoàng hôn trên biển & thưởng thức hải sản",
    ]
  }
  return [
    "Nghỉ dưỡng khách sạn/resort tiêu chuẩn cao cấp",
    "Khám phá ẩm thực địa phương đặc sắc",
    `Trải nghiệm lịch trình trọn gói tinh tế tại ${destination}`,
  ]
}

export function buildDraftFromBackendCampaign(params: {
  campaign: BackendCampaignRecord
  product?: BackendProductRecord | null
  branding?: MerchantBranding | null
  vouchers?: BackendVoucherRecord[]
  videoStyle: string
}): VideoStudioFormDraft {
  const { campaign, product, branding, vouchers = [], videoStyle } = params
  const campaignName = (campaign.title ?? product?.title ?? "Chiến dịch du lịch nổi bật").trim()
  const productTitle = (product?.title ?? campaign.product?.title ?? campaignName).trim()
  const destination = formatDestination(product?.destinationCode, `${campaignName} ${productTitle}`)
  const combinedText = `${campaignName} ${campaign.description ?? ""} ${product?.description ?? ""}`

  const regularPrice = toNumber(product?.price ?? campaign.product?.price)
  const salePrice = toNumber(product?.salePrice)
  const effectivePrice = salePrice !== null && salePrice > 0 ? salePrice : regularPrice
  const currency = product?.currency ?? campaign.product?.currency ?? "VND"

  let discountPercent = 0
  if (regularPrice && salePrice && salePrice < regularPrice) {
    discountPercent = Math.round(((regularPrice - salePrice) / regularPrice) * 100)
  } else {
    const activePercentVoucher = vouchers.find(
      (voucher) =>
        String(voucher.status ?? "").toUpperCase() === "ACTIVE" &&
        String(voucher.discountType ?? "").toUpperCase() === "PERCENTAGE" &&
        (toNumber(voucher.discountValue) ?? 0) > 0
    )
    if (activePercentVoucher) {
      discountPercent = Math.round(toNumber(activePercentVoucher.discountValue) ?? 0)
    }
  }

  const descriptionParts = splitSentences(`${product?.description ?? ""} ${campaign.description ?? ""}`)
  const highlights =
    descriptionParts.length >= 2
      ? descriptionParts.slice(0, 3)
      : buildDefaultHighlights(destination, productTitle)
  const activities = buildDefaultActivities(destination)

  const coreMessage =
    campaign.description?.trim() ||
    product?.description?.trim() ||
    `Trải nghiệm trọn vẹn hành trình ${campaignName} tại ${destination}`

  const callToAction =
    discountPercent > 0
      ? `Ưu đãi giảm ${discountPercent}% khi đăng ký sớm trong tuần này`
      : `Đặt chỗ ngay hôm nay để nhận ưu đãi tốt nhất cho hành trình ${destination}`

  const terms =
    campaign.termsText?.trim() ||
    "Áp dụng trọn gói lưu trú tiêu chuẩn cao cấp, lịch trình tham quan và hỗ trợ tận tâm"

  return {
    campaignName,
    destination,
    seasonYear: deriveSeasonYear(campaign.startDate),
    tourDuration: extractTourDuration(combinedText),
    targetAudience: AUDIENCE_BY_STYLE[videoStyle] ?? AUDIENCE_BY_STYLE["Cinematic travel"],
    coreMessage,
    highlightsText: highlights.join("\n"),
    activitiesText: activities.join("\n"),
    tourPrice: formatTourPrice(effectivePrice, currency),
    discountPercent: String(discountPercent),
    callToAction,
    terms,
    brandColors: resolveBrandColors(branding),
  }
}

export function buildDraftFromSampleJourney(
  journey: Journey,
  branding: MerchantBranding | null | undefined,
  videoStyle: string
): VideoStudioFormDraft {
  const destination = formatDestination(journey.short, journey.title)
  const nightsMatch = journey.nights.match(/\d+/)
  const nights = nightsMatch ? Number(nightsMatch[0]) : 2
  const tourDuration = `${nights + 1} ngày ${nights} đêm`
  const vndApprox = Math.round(journey.price * 25000 / 10000) * 10000

  return {
    campaignName: `${journey.title} - Tour Nghỉ Dưỡng Cao Cấp`,
    destination,
    seasonYear: deriveSeasonYear(),
    tourDuration,
    targetAudience: AUDIENCE_BY_STYLE[videoStyle] ?? AUDIENCE_BY_STYLE["Cinematic travel"],
    coreMessage: `Tận hưởng khoảnh khắc trọn vẹn tại ${destination} với dịch vụ chuẩn sao`,
    highlightsText: buildDefaultHighlights(destination, journey.product).join("\n"),
    activitiesText: buildDefaultActivities(destination).join("\n"),
    tourPrice: formatTourPrice(vndApprox, "VND"),
    discountPercent: "15",
    callToAction: "Ưu đãi giảm 15% khi đăng ký sớm trong tuần này",
    terms: "Áp dụng trọn gói khách sạn cao cấp, lịch trình tham quan và xe đưa đón",
    brandColors: resolveBrandColors(branding),
  }
}

function parseLines(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
}

export function toVideoStudioJson(draft: VideoStudioFormDraft): VideoStudioCampaignJson {
  const parsedDiscount = Number(draft.discountPercent)
  const discountPercent =
    Number.isFinite(parsedDiscount) && parsedDiscount >= 0 ? Math.min(100, Math.round(parsedDiscount)) : 0

  return {
    campaignName: draft.campaignName.trim(),
    destination: draft.destination.trim(),
    seasonYear: draft.seasonYear.trim(),
    tourDuration: draft.tourDuration.trim(),
    targetAudience: draft.targetAudience.trim(),
    coreMessage: draft.coreMessage.trim(),
    highlights: parseLines(draft.highlightsText),
    activities: parseLines(draft.activitiesText),
    tourPrice: draft.tourPrice.trim(),
    promotion: {
      discountPercent,
      callToAction: draft.callToAction.trim(),
      terms: draft.terms.trim(),
    },
    durationSeconds: FIXED_STUDIO_DURATION_SECONDS,
    brandColors: draft.brandColors.length ? draft.brandColors : DEFAULT_BRAND_COLORS,
  }
}
