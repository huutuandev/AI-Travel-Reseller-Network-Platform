# E2E Thư viện video · 04/12/2026

## Màn hình và nguyên nhân

Route Merchant là `/tenant/video-library`, mở từ **Thư viện video** trên thanh điều hướng Không gian làm việc. Nguồn là `FE/app/tenant/video-library/page.tsx`. Handler cũ `addVideos` tạo Blob URL, thêm thẻ vào state và hiển thị nhãn sẵn sàng. Refresh khởi tạo lại từ `sampleVideos`. Không có request upload từ handler đó.

Handler mới `upload` kiểm tra MP4 và giới hạn kích thước, lấy sản phẩm được chọn trong hộp upload và gọi `merchantApi.uploadProductVideo`. Thẻ xuất hiện sau khi API trả bản ghi đã lưu. `GET /api/v1/merchant/video-library` lấy video active của sản phẩm Merchant sở hữu. Bộ đếm, thẻ upload và lựa chọn sản phẩm lấy dữ liệu từ phản hồi API. Hai thẻ AI được ghi rõ là minh họa và luồng mở Google Flow vẫn có trên màn hình.

Schema V21 yêu cầu product_id và tối đa một video active trên mỗi sản phẩm. Thư viện áp dụng liên kết đó lúc chọn tệp, sử dụng sản phẩm thật của Merchant. Reseller nhận video qua liên kết Campaign → Product và đơn đã duyệt. Bản sửa sử dụng schema hiện có, cơ chế Cloudinary, chữ ký, JWT, quyền sở hữu và quyền tham gia đã triển khai.

## Tệp thay đổi

- `FE/app/tenant/video-library/page.tsx` · lấy thư viện thật, chọn sản phẩm, upload và tiến độ, phát và xóa.
- `FE/lib/merchant/api.ts` · client đọc thư viện.
- `BE/src/main/java/com/aitravel/reseller/controller/merchant/MerchantProductVideoController.java` · thêm GET thư viện trên routes Merchant.
- `BE/src/main/java/com/aitravel/reseller/service/video/ProductVideoService.java` · đọc danh sách video active và các sản phẩm của Merchant.
- `BE/src/main/java/com/aitravel/reseller/service/merchant/MerchantProductService.java` · tái sử dụng kiểm tra Merchant hoạt động cho GET thư viện.

## Dữ liệu giữ lại để đối chiếu

- Merchant `merchant@test.com` · [Thư viện video](http://localhost:3001/tenant/video-library)
- Reseller `reseller1@test.com` · [Chiến dịch kiểm thử thư viện video](http://localhost:3001/reseller/campaign-detail?campaignId=ca1fdd53-1e55-4c1e-bf85-7c6e23e4bd7c)
- Video `workspace-marketing-40s.mp4`, ID `3b3ffea2-7655-47f1-b75a-78a33cd9cec3`, sản phẩm `c15e2e5d-1e6a-4437-9835-1c198336c8c1`, chiến dịch `ca1fdd53-1e55-4c1e-bf85-7c6e23e4bd7c`.
- Chrome bấm nút upload trên chính Thư viện video, chọn sản phẩm và MP4 H.264 40 giây. POST multipart tới `/api/v1/merchant/products/c15e2e5d-1e6a-4437-9835-1c198336c8c1/videos` trả HTTP 200, `success: true`, 488.990 byte, thời lượng 40 giây. [Network upload đã lọc](upload-network.json)
- Cloudinary Admin API xác nhận asset `video/authenticated`, thumbnail JPEG HTTP 200. SELECT xác nhận cùng ID và public ID, bản ghi active. [Cloudinary và PostgreSQL](database-verification.txt)

## Bằng chứng trình duyệt

- [Trước upload](01-workspace-before-upload.png), [sau upload](02-workspace-upload-success.png) và [sau refresh](03-workspace-after-refresh.png).
- Đã xác nhận thanh tiến độ, bộ đếm upload tăng một, phát được video, reload với cache disabled và đăng xuất rồi đăng nhập lại. Video thử nghiệm vẫn hiển thị trong thư viện.

- Sau khi recreate Backend và Frontend, GET thư viện và giao diện giữ đúng video. [Ảnh sau recreate](04-workspace-after-recreate.png) · [Network](recreate-network.json)
- Reseller đăng nhập từ giao diện, mở liên kết thật trong **Chiến dịch của tôi**, phát được video và tải xuống MP4 488.990 byte. Tệp tải về khớp từng byte với tệp đã upload. Refresh chiến dịch vẫn hiện cùng video. [Ảnh Reseller](05-reseller-playing.png) · [Network Reseller](reseller-network.json)
- TypeScript và build hai image đều thành công. Stack chạy năm container. PostgreSQL sẵn sàng, Redis trả PONG, RabbitMQ ping thành công. [Kiểm tra Docker](docker-verification.txt)

Tệp quay màn hình và MP4 Erasio không có trong đính kèm khả dụng của lượt này. Chrome kiểm thử với MP4 H.264 40 giây tự tạo và tài khoản seed, không chặn request hoặc mô phỏng phản hồi. Video này được giữ lại để người dùng kiểm tra. Nút xóa thư viện dùng API xóa hiện có. Luồng nghiệm thu không xóa video được giữ lại.
