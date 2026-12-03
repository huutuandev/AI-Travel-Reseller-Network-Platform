# Kiểm thử giao diện modal upload video · 04/12/2026

## Thay đổi

- `app/tenant/video-library/page.tsx` tích hợp modal mới, giữ trạng thái upload và client API hiện có, bổ sung skeleton và giới hạn chiều ngang của thẻ video.
- `components/video-upload-dialog.tsx` dùng Dialog, Button và màu emerald của dự án. Modal có lưới một cột `minmax(0, 1fr)`, dropdown chiếm chiều rộng ô, tên tệp dài được ngắt dòng, và vùng cuộn dọc giới hạn theo viewport.
- Trước sửa ở viewport 390 px, modal đo được 358 px, scrollWidth 478 px và dropdown 462 px. Sau sửa, đo ổn định 358/358 px, từ x=16 đến x=374.
- Kiểm thử Chrome ở 1920, 1440, 1280, 768, 390 và 360 px. Tất cả không có cuộn ngang ở document hoặc modal. Dropdown, preview và nút đều nằm trong chiều ngang modal. Ở màn hình thấp, có thể cuộn dọc đến nút gửi.

## Hồi quy thực tế

Chrome đã mở modal, kiểm tra gửi bị khóa lúc thiếu thông tin, chọn sản phẩm tên dài, mở trình chọn tệp, từ chối tệp sai định dạng, kéo thả MP4, xem preview và thời lượng 40 giây, bỏ chọn, xác nhận nút bị khóa khi đang upload. API trả 200, Cloudinary và PostgreSQL xác nhận cùng bản ghi 488.990 byte. Sau refresh, thư viện vẫn hiện video. Reseller phát và tải tệp khớp từng byte. Hộp **Tạo video bằng AI** vẫn mở và có liên kết Google Flow hiện hữu.

Video ID `9c476d27-fa9c-4b82-bfc1-16f9c0222db7`, Product ID `67d0d751-ffa9-4855-8b91-1f7d1183fd0c`, Campaign ID `5c9aa9e2-35b1-46e9-a7eb-7b89172f321d`. Video fixture được giữ lại. Tài khoản seed Merchant `merchant@test.com` và Reseller `reseller1@test.com` được dùng khi kiểm thử.

## Next.js và build

Log dev ghi nhận một cảnh báo hydration tại `RootLayout`: DOM trình duyệt có thêm thuộc tính `cz-shortcut-listen="true"` ở thẻ body. Thuộc tính này vắng mặt trong source Frontend. Profile Chrome kiểm thử không hiển thị badge “1 Issue” và không ghi nhận page error. Dev Indicator vẫn bật. Network ghi nhận một số poster do Cloudinary trả 404 với thông báo Resource not found. Poster dùng lại trường URL hiện có; upload, player và download vẫn qua. Xem trace đã lọc trong [devtools-network.json](devtools-network.json).

TypeScript và lint hai file sửa đều đạt. Lint toàn Frontend báo 4 lỗi `react-hooks/set-state-in-effect` tại `merchant-api-page.tsx`, `product-marketing-video.tsx` và `reseller-campaign-membership.ts`, cùng 4 cảnh báo. Các file này nằm ngoài phạm vi sửa modal. Production build trong Docker đạt. Đã recreate riêng Frontend; Backend và các dịch vụ dữ liệu tiếp tục chạy.

## Ảnh và đo đạc

- [Trước sửa ở 390 px](01-before-mobile.png) và [trước sửa desktop](02-before-desktop.png).
- [Sau sửa desktop](03-after-desktop-empty.png), [sau sửa 390 px](07-after-mobile-empty.png), [preview 1440 px](04-after-preview-1440.png) và [preview 360 px khi cuộn đến nút gửi](04-after-preview-360.png).
- [Video còn sau refresh](05-after-reload.png), [Reseller phát video](06-reseller-playing.png) và [đo viewport, status API](browser-verification.json).

Ảnh tham chiếu của người dùng không xuất hiện trong tệp đính kèm khả dụng. Ảnh trước/sau được chụp trực tiếp từ Frontend Docker.
