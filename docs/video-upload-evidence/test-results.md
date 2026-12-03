# Xác minh lại upload video trên Docker

Lượt tái kiểm diễn ra qua thời điểm chuyển ngày 03–04/12/2026, giờ Việt Nam. Chrome mở trực tiếp Frontend Docker ở cổng 3001, dùng các tài khoản seed và API thật. Automation thao tác trên màn hình đăng nhập, danh sách sản phẩm, hộp chi tiết, form upload và danh sách chiến dịch. Không có route interception, fixture response hoặc mock authentication. MP4 H.264 một giây là tệp kiểm thử mới được tải lên trong lượt này.

## Dữ liệu đối chiếu

- Merchant `merchant@test.com` · [Video E2E trên trang sản phẩm](http://localhost:3001/tenant/products?productId=c420d6fe-3165-404f-82d2-97f05ee16e29)
- Reseller `reseller1@test.com` · [Chiến dịch kiểm thử đã duyệt](http://localhost:3001/reseller/campaign-detail?campaignId=a2a763c1-632e-4848-91d4-83c57afb012e), cũng mở được từ danh sách **Chiến dịch của tôi**.
- Product ID `c420d6fe-3165-404f-82d2-97f05ee16e29`, Campaign ID `a2a763c1-632e-4848-91d4-83c57afb012e`, Video ID `e0db1af6-94ac-4447-ae6d-d465c0134bdd`.
- Video này được giữ để kiểm tra lại. Thông tin đăng nhập nằm trong fixture seed của dự án.

## Kết quả lần này

| Ca | Trạng thái | Bằng chứng |
| --- | --- | --- |
| TC01 | PASS | Đăng nhập Merchant qua form |
| TC02 | PASS | Mở hộp chi tiết từ dòng sản phẩm |
| TC03 | PASS | Chọn MP4 mới, [ảnh trước upload](01-merchant-before-upload.png) |
| TC04 | PASS | Bấm tải lên, Chrome ghi nhận POST multipart có Bearer |
| TC05 | PASS | POST 200, envelope success và Video ID, [ảnh sau upload](02-merchant-upload-success.png) |
| TC06 | PASS | Cloudinary Admin API 200, chính xác public ID, loại video/authenticated, 2.262 byte và một giây |
| TC07 | PASS | SELECT thấy cùng Video ID, product ID và public ID, cleanup_after NULL |
| TC08 | PASS | Player Merchant nạp video qua URL ký |
| TC09 | PASS | Reload khôi phục sản phẩm, GET trả cùng video, [ảnh](03-merchant-after-refresh.png) |
| TC10 | PASS | Reload với Chrome DevTools Network cache disabled |
| TC11 | PASS | Chuyển sang dashboard rồi quay lại danh sách và mở lại sản phẩm |
| TC12 | PASS | Đăng xuất, đăng nhập, mở lại sản phẩm, [ảnh](04-merchant-after-relogin.png) |
| TC13 | PASS | Hai image build không cache, hai container recreate, GET trả cùng Video ID, [ảnh](05-merchant-after-docker-recreate.png) |
| TC14 | PASS | Đăng nhập Reseller qua form |
| TC15 | PASS | Bấm liên kết từ Chiến dịch của tôi, SQL xác nhận chiến dịch trỏ đúng sản phẩm và đơn APPROVED |
| TC16 | PASS | GET trả đúng Video ID vừa upload, [ảnh](06-reseller-video-visible.png) |
| TC17 | PASS | Player Reseller phát MP4 Cloudinary, [ảnh](07-reseller-video-playing.png) |
| TC18 | PASS | Chrome nhận download, tệp tải khớp từng byte với MP4 gốc, SHA-256 ghi trong api-responses.json, [ảnh trang sau thao tác](08-reseller-download-success.png) |
| TC19 | PASS | Reload trang chiến dịch thường, cùng Video ID hiển thị |
| TC20 | PASS giới hạn | Đăng nhập, dashboard, danh sách và chi tiết sản phẩm, ảnh trong chi tiết sản phẩm, danh sách và chi tiết chiến dịch được kiểm tra trong luồng này |

## Phạm vi kết luận

Hai lỗi đã xác định ở lượt trước là endpoint Cloudinary sai và hộp chi tiết sản phẩm mất selection khi refresh. Hai bản sửa đó có trong workspace. Bundle production mới chứa thao tác set/delete productId và replaceState. Hash của source Frontend trong container dev trùng file workspace. File Frontend là `FE/components/merchant-api-page.tsx`. Compose dev bind-mount `./FE` vào `/app`, nên browser dùng source workspace. Ứng dụng được mở đúng ở `localhost:3001`, proxy gọi `http://backend:8080`. Thông tin image, cấu hình đã lọc và mount được ghi trong [docker-verification.txt](docker-verification.txt).

Lượt trước dùng tài khoản seed và sản phẩm/chiến dịch kiểm thử riêng. Browser thật đã thao tác upload, xem và tải, nhưng mở chiến dịch qua URL có ID. Kiểm thử lần này mở từ danh sách **Chiến dịch của tôi** để bao phủ đường dẫn người dùng bấm. Các bài Chrome mô phỏng thuộc phần kiểm thử lịch sử khác trong báo cáo triển khai.

Lượt này chưa tái hiện được lỗi người dùng trên bộ dữ liệu kiểm thử. Cơ sở dữ liệu của Backend Docker có bản ghi active của fixture, và phép đếm tại thời điểm đối chiếu không thấy bản ghi ở sản phẩm khác. Chưa có Product ID, Campaign ID, địa chỉ Frontend hoặc response của lần người dùng gặp lỗi để kết luận nguyên nhân lần đó. Quyền Reseller yêu cầu hồ sơ ACTIVE, đơn APPROVED và chiến dịch liên kết đúng sản phẩm. SQL xác nhận cả ba điều kiện với fixture.
