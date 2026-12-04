import {
  Activity, BadgeDollarSign, BarChart3, Bot, CalendarDays, Compass,
  FileCheck2, FileText, HandCoins, LayoutDashboard, Link2, Package, LifeBuoy,
  Palette, Settings2, ShoppingBag, Store, Ticket, Users, Video, Wallet,
} from "lucide-react"
import type { UserRole } from "@/lib/mock-auth"

export const roleNavigation: Record<UserRole, { label: string; icon: typeof LayoutDashboard; href: string }[]> = {
  "platform-admin": [
    { label: "Tổng quan nền tảng", icon: LayoutDashboard, href: "/platform-admin/dashboard" },
    { label: "Quản lý doanh nghiệp", icon: Users, href: "/platform-admin/tenants" },
    { label: "Cấu hình hệ thống", icon: Settings2, href: "/platform-admin/system-config" },
    { label: "Yêu cầu hỗ trợ", icon: LifeBuoy, href: "/platform-admin/support-requests" },
  ],
  tenant: [
    { label: "Tổng quan", icon: LayoutDashboard, href: "/dashboard" },
    { label: "Sản phẩm", icon: Package, href: "/tenant/products" },
    { label: "Chiến dịch", icon: Compass, href: "/tenant/campaigns" },
    { label: "Cộng tác viên", icon: Users, href: "/tenant/resellers" },
    { label: "Theo dõi ghi nhận", icon: Activity, href: "/tenant/tracking-attribution" },
    { label: "Đơn đặt dịch vụ", icon: CalendarDays, href: "/tenant/bookings" },
    { label: "Hoa hồng", icon: Wallet, href: "/tenant/commissions" },
    { label: "Duyệt chuyển đổi", icon: FileCheck2, href: "/tenant/conversion-review" },
    { label: "Chi trả", icon: HandCoins, href: "/tenant/payouts" },
    { label: "Mã ưu đãi", icon: Ticket, href: "/tenant/vouchers" },
    { label: "Tài liệu trợ lý", icon: FileText, href: "/tenant/knowledge-documents" },
    { label: "Báo cáo chiến dịch", icon: BarChart3, href: "/tenant/campaign-reports" },
    { label: "Báo cáo cộng tác viên", icon: BarChart3, href: "/tenant/reseller-reports" },
    { label: "Nội dung AI", icon: Bot, href: "/tenant/ai-content" },
    { label: "Thư viện video", icon: Video, href: "/tenant/video-library" },
    { label: "Duyệt nội dung AI", icon: FileCheck2, href: "/tenant/ai-content-review" },
    { label: "Cài đặt thương hiệu", icon: Palette, href: "/tenant/settings" },
  ],
  reseller: [
    { label: "Tổng quan", icon: LayoutDashboard, href: "/reseller/dashboard" },
    { label: "Chợ chiến dịch", icon: Store, href: "/reseller/campaign-marketplace" },
    { label: "Chiến dịch của tôi", icon: ShoppingBag, href: "/reseller/my-campaigns" },
    { label: "Liên kết theo dõi", icon: Link2, href: "/reseller/tracking-links" },
    { label: "Hoa hồng", icon: BadgeDollarSign, href: "/reseller/commissions" },
    { label: "Phân tích hiệu quả", icon: BarChart3, href: "/reseller/analytics" },
  ],
}
