import { viText } from "@/lib/ui-text"
import Link from "next/link"
import { ArrowLeft, Compass } from "lucide-react"

const sections = [
  { title: "1. Về nền tảng", body: "AI Travel Reseller hỗ trợ doanh nghiệp du lịch tổ chức chiến dịch, làm việc với cộng tác viên, chia sẻ tài liệu tiếp thị và theo dõi lượt giới thiệu, đơn đặt chỗ cùng hoa hồng. Tính năng có thể khác nhau tùy tài khoản, doanh nghiệp và tình trạng cung cấp dịch vụ." },
  { title: "2. Chấp thuận và điều kiện sử dụng", body: "Khi truy cập hoặc sử dụng nền tảng, bạn đồng ý với điều khoản này. Bạn chỉ được dùng nền tảng khi có đủ năng lực pháp lý để chấp thuận thỏa thuận và được ủy quyền đại diện cho tài khoản doanh nghiệp do mình tạo hoặc quản lý." },
  { title: "3. Tài khoản và bảo mật", body: "Bạn chịu trách nhiệm cung cấp thông tin chính xác, bảo vệ thông tin đăng nhập và các hoạt động qua tài khoản. Hãy sớm báo cho đơn vị vận hành nếu nghi ngờ tài khoản bị truy cập trái phép. Đơn vị vận hành cần bổ sung danh tính và thông tin liên hệ để xác minh trước khi công bố." },
  { title: "4. Sử dụng phù hợp", body: "Chỉ sử dụng nền tảng hợp pháp và đúng mục đích kinh doanh. Không lạm dụng, làm gián đoạn, dò quét hoặc tìm cách truy cập trái phép; tải mã độc; xâm phạm quyền của người khác; hay gửi nội dung mà bạn không có quyền sử dụng." },
  { title: "5. Hoạt động cộng tác viên và chiến dịch", body: "Người dùng chịu trách nhiệm về tính chính xác và hợp pháp của mô tả chiến dịch, ưu đãi, giá, tình trạng cung cấp, nội dung quảng bá và thông tin liên lạc. Công cụ nền tảng có thể hỗ trợ tổ chức và báo cáo hoạt động; người dùng vẫn chịu trách nhiệm về quan hệ đối tác, cam kết với khách hàng và nghĩa vụ kinh doanh." },
  { title: "6. Dịch vụ được kết nối, bao gồm TikTok", body: "Nếu kết nối dịch vụ bên thứ ba, bạn cho phép nền tảng truy cập và sử dụng thông tin trong phạm vi quyền đã cấp, như mô tả tại Chính sách quyền riêng tư. Việc sử dụng dịch vụ đó vẫn tuân theo điều khoản và chính sách riêng của bên thứ ba. Nền tảng không liên kết hoặc được TikTok chứng thực, trừ khi TikTok tuyên bố rõ ràng." },
  { title: "7. Nội dung và khả năng cung cấp nền tảng", body: "Nền tảng, phần mềm, thương hiệu và tài liệu thuộc sở hữu hoặc được cấp phép cho chủ sở hữu tương ứng. Bạn có thể sử dụng nền tảng đúng mục đích theo điều khoản này. Tính năng có thể thay đổi hoặc tạm ngừng; bản dùng thử không cam kết thời gian hoạt động hay tính năng cụ thể." },
  { title: "8. Tạm ngừng và chấm dứt", body: "Quyền truy cập có thể bị hạn chế khi cần để bảo vệ người dùng, nền tảng hoặc tuân thủ quy định. Bạn có thể ngừng sử dụng và yêu cầu đóng tài khoản qua kênh liên hệ bên dưới. Việc đóng tài khoản và xử lý dữ liệu tuân theo quy định áp dụng cùng Chính sách quyền riêng tư." },
  { title: "9. Thay đổi và thông tin pháp lý", body: "Đơn vị vận hành cần điền thông tin công bố bên dưới và rà soát trước khi phát hành điều khoản chính thức. Các bản cập nhật cần ghi ngày hiệu lực mới và thông báo cho người dùng. Đơn vị vận hành cần bổ sung luật áp dụng, quy trình giải quyết tranh chấp và thông báo bắt buộc." },
]

export const metadata = { title: "Điều khoản dịch vụ | AI Travel Reseller", description: "Điều khoản sử dụng nền tảng AI Travel Reseller." }

export default function TermsOfServicePage() {
  return <main className="min-h-screen bg-[#fbfcfa] px-5 py-7 text-slate-900 sm:px-8 sm:py-10">
    <div className="mx-auto max-w-4xl">
      <Link href="/" className="inline-flex items-center gap-2 text-sm font-semibold text-teal-900"><span className="flex size-9 items-center justify-center rounded-xl bg-teal-800 text-white"><Compass className="size-5" /></span>{viText("AI Travel Reseller")}</Link>
      <header className="mt-12 border-b border-slate-200 pb-8 sm:mt-16"><Link href="/" className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-teal-800"><ArrowLeft className="size-4" /> {viText("Back to home")}</Link><p className="mt-8 text-xs font-semibold uppercase tracking-[.16em] text-teal-800">Điều khoản nền tảng</p><h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">Điều khoản dịch vụ</h1><p className="mt-4 max-w-2xl leading-7 text-slate-600">Các điều khoản này nêu những quy tắc cơ bản khi sử dụng AI Travel Reseller. Hãy rà soát và hoàn thiện thông tin được đánh dấu trước khi công bố trang này như một thỏa thuận chính thức.</p><p className="mt-4 text-sm text-slate-500">Ngày có hiệu lực: <strong className="text-slate-700">[ĐƠN VỊ VẬN HÀNH: bổ sung ngày hiệu lực]</strong></p></header>
      <div className="my-7 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-950"><strong>Thông tin cần hoàn thiện trước khi công bố:</strong> [ĐƠN VỊ VẬN HÀNH: bổ sung tên pháp nhân, địa chỉ, thông tin hỗ trợ, luật áp dụng, điều khoản tranh chấp và trách nhiệm sau khi rà soát.]</div>
      <article className="space-y-8 py-3">{sections.map(({ title, body }) => <section key={title}><h2 className="text-xl font-semibold tracking-tight">{title}</h2><p className="mt-3 leading-7 text-slate-600">{body}</p></section>)}<section><h2 className="text-xl font-semibold tracking-tight">10. Liên hệ</h2><p className="mt-3 leading-7 text-slate-600">Câu hỏi về điều khoản này: <strong className="text-slate-800">[ĐƠN VỊ VẬN HÀNH: bổ sung email liên hệ hoặc đường dẫn hỗ trợ được theo dõi]</strong>.</p></section></article>
      <footer className="mt-10 flex flex-col gap-3 border-t border-slate-200 py-6 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between"><span>{viText("AI Travel Reseller")}</span><Link href="/privacy-policy" className="font-medium text-teal-800 hover:underline">Chính sách quyền riêng tư</Link></footer>
    </div>
  </main>
}
