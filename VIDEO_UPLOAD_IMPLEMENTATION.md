# Video quảng bá sản phẩm

## Kiến trúc và quyền truy cập

Next.js giữ giao diện và proxy cùng origin. Spring Boot xử lý JWT, phân quyền, kiểm tra tệp và gửi multipart đến Cloudinary. PostgreSQL lưu metadata và quan hệ video–sản phẩm. Redis tiếp tục phục vụ luồng xác thực hiện có. Docker Compose sử dụng các dịch vụ Frontend, Backend, PostgreSQL, Redis và RabbitMQ hiện có.

- Mỗi sản phẩm hoặc tour có một video quảng bá đang hoạt động. Merchant phải có tài khoản Merchant hoạt động và sở hữu sản phẩm.
- Reseller phải có hồ sơ hoạt động và đơn tham gia đã được duyệt cho chiến dịch liên kết với sản phẩm. Backend kiểm tra quyền khi lấy danh sách, phát và tải. Reseller chỉ có API đọc.
- Backend nhận MP4 H.264, kiểm tra tên, MIME, dung lượng, cấu trúc MP4, codec và gói dữ liệu video bằng ffprobe. Proxy Next.js truyền tiếp body dạng stream. Backend dùng tệp tạm và truyền tệp sang Cloudinary mà không đọc toàn bộ tệp vào RAM.
- Cloudinary lưu tài nguyên loại `video/authenticated` theo `product-videos/{merchantId}/{productId}/{uuid}`. Backend giữ HTTPS URL, public ID, tên, dung lượng, thời lượng và thumbnail khi Cloudinary trả về. Giới hạn mặc định là 50 MB thập phân. Hãy đặt giới hạn phù hợp với gói Cloudinary trước khi dùng.
- Mỗi yêu cầu phát hoặc tải tạo URL Cloudinary có chữ ký với thời hạn 15 phút. Ai giữ URL có thể dùng nó trong thời gian hiệu lực, nên UI không có nút sao chép URL. Tải xuống dùng phản hồi attachment của Cloudinary. Liên kết thumbnail đi kèm metadata và theo quy tắc phân phối thumbnail của Cloudinary.
- Khi thay thế, transaction khóa hàng sản phẩm và kích hoạt video mới cùng lúc với việc gỡ video cũ. Khi xóa, video biến mất khỏi API sau commit. Tác vụ định kỳ thu hồi các tài nguyên đã gỡ. Nếu lưu thất bại sau khi upload, tài nguyên mới vẫn có bản ghi chờ dọn. Nếu kết quả upload không xác định, backend giữ bản ghi chờ 20 phút trước khi thử dọn. Lỗi xóa trên Cloudinary được thử lại sau 10 phút. Backend không tự thử upload lại.

Tham khảo giới hạn upload đồng bộ và cơ chế truy cập authenticated. [Cloudinary Upload API](https://cloudinary.com/documentation/image_upload_api_reference) · [Cloudinary Access Control](https://cloudinary.com/documentation/control_access_to_media)

## API

Tất cả API dùng Bearer JWT và envelope `{ success, message, data }`. API danh sách trả `{ maxBytes, videos }`. Video có `id`, `fileName`, `thumbnailUrl`, `sizeBytes` và `durationSeconds`.

| Phương thức | Đường dẫn | Công dụng |
| --- | --- | --- |
| GET | `/api/v1/merchant/products/{productId}/videos` | Lấy video và giới hạn upload |
| POST | `/api/v1/merchant/products/{productId}/videos` | Thêm video bằng multipart field `file` |
| PUT | `/api/v1/merchant/products/{productId}/videos/{videoId}` | Thay video hiện tại bằng multipart field `file` |
| GET | `/api/v1/merchant/products/{productId}/videos/{videoId}/play` | Lấy URL phát |
| DELETE | `/api/v1/merchant/products/{productId}/videos/{videoId}` | Gỡ video và lên lịch xóa Cloudinary |
| GET | `/api/v1/reseller/campaigns/{campaignId}/videos` | Lấy tài nguyên marketing của sản phẩm trong chiến dịch |
| GET | `/api/v1/reseller/campaigns/{campaignId}/videos/{videoId}/play` | Lấy URL phát |
| GET | `/api/v1/reseller/campaigns/{campaignId}/videos/{videoId}/download` | Lấy URL tải dạng attachment |

## Tệp thay đổi

| Tệp | Thay đổi |
| --- | --- |
| `BE/src/main/java/com/aitravel/reseller/controller/merchant/MerchantProductVideoController.java` | API liệt kê, phát, thêm, thay thế và xóa cho Merchant |
| `BE/src/main/java/com/aitravel/reseller/controller/reseller/ResellerProductVideoController.java` | API liệt kê, phát và tải cho Reseller |
| `BE/src/main/java/com/aitravel/reseller/service/video/ProductVideoService.java` | Metadata, kiểm soát truy cập, transaction và dọn Cloudinary |
| `BE/src/main/java/com/aitravel/reseller/service/video/CloudinaryVideoStorage.java` | Cloudinary REST qua HTTPS, upload dạng stream, xóa và ký URL |
| `BE/src/main/java/com/aitravel/reseller/service/video/Mp4VideoInspector.java` | Kiểm tra MP4 H.264 bằng ffprobe |
| `BE/src/main/java/com/aitravel/reseller/service/video/VideoStorageException.java` | Lỗi upload, xử lý video hoặc lưu trữ |
| `BE/src/main/java/com/aitravel/reseller/service/merchant/MerchantProductService.java` | Tái sử dụng kiểm tra Merchant sở hữu sản phẩm |
| `BE/src/main/java/com/aitravel/reseller/exception/GlobalExceptionHandler.java` | Trả lỗi Cloudinary và multipart theo envelope hiện có |
| `BE/src/main/resources/application.yaml` | Cloudinary env, giới hạn upload và multipart lưu tạm trên đĩa |
| `BE/src/main/resources/db/migration/V21__create_product_videos.sql` | Bảng video và chỉ mục |
| `BE/Dockerfile` | Cài ffprobe qua gói FFmpeg trong image runtime |
| `BE/src/test/java/com/aitravel/reseller/controller/ProductVideoSecurityTest.java` | MockMvc cho các quyền truy cập |
| `BE/src/test/java/com/aitravel/reseller/service/video/ProductVideoServiceTest.java` | Kiểm thử validation và lỗi Cloudinary/DB |
| `BE/src/test/java/com/aitravel/reseller/service/video/ProductVideoDatabaseTest.java` | Tích hợp PostgreSQL, Cloudinary mock và hồi quy ảnh sản phẩm |
| `FE/components/product-marketing-video.tsx` | Giao diện chọn tệp, xem trước, tiến độ, phát, tải và xác nhận xóa |
| `FE/components/merchant-api-page.tsx` | Gắn video vào chi tiết sản phẩm |
| `FE/components/wireframe-special-pages.tsx` | Gắn tài nguyên marketing vào chi tiết chiến dịch và bổ sung import đã thiếu |
| `FE/lib/merchant/api.ts` | Client video, tiến độ XHR và kết nối phiên backend theo contract hiện có |
| `FE/app/api/backend/[...path]/route.ts` | Upload streaming, DELETE và định tuyến đến Backend Compose |
| `FE/app/api/backend/reseller/[...path]/route.ts` | Cho phép ba route đọc video |
| `FE/lib/backend-proxy.ts` | Truyền cache policy từ backend cho phản hồi proxy |
| `FE/app/login/page.tsx` | Bỏ handler đăng nhập trùng gây lỗi cú pháp |
| `FE/lib/mock-auth.ts` | Nhận diện phiên backend của các workspace |
| `FE/lib/reseller-campaign-membership.ts` | Gọi campaign/applications bằng client Reseller hiện có |
| `FE/app/reseller/dashboard/page.tsx` | Bổ sung import bản địa hóa bị thiếu |
| `FE/app/tenant/reseller-detail/page.tsx` | Bổ sung import bản địa hóa bị thiếu |
| `FE/components/wireframe-table-page.tsx` | Bổ sung import bản địa hóa bị thiếu |
| `VIDEO_UPLOAD_IMPLEMENTATION.md` | Tài liệu triển khai và kết quả kiểm thử |

## Database và rollback

Schema hiện có dùng `products.images` cho ảnh và các bảng video mạng xã hội cho bài đăng Reseller. Bảng `travel_v2.product_videos` bổ sung khóa ngoại đến sản phẩm và chỉ mục unique với hàng đang hoạt động. Bảng giữ cả các hàng chờ xóa để cleanup tiếp tục sau khi container khởi động lại. Các ảnh và hàng sản phẩm cũ sử dụng schema cũ như trước.

Rollback ứng dụng bằng cách redeploy phiên bản trước và giữ V21 trong tập migration Flyway của bản rollback. Giữ bảng và Flyway history để bảo toàn metadata và để phiên bản video sau đó có thể tiếp tục dọn tài nguyên. Nếu cần ngừng dùng tính năng vĩnh viễn, xuất metadata và xử lý các tài nguyên Cloudinary đã lưu trước khi lập migration dọn dữ liệu riêng.

## Cấu hình và sử dụng

Thêm các biến sau vào `.env` ở thư mục root. Compose đã truyền tệp này vào Backend.

```dotenv
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
VIDEO_MAX_BYTES=50000000
```

`VIDEO_MAX_BYTES` nhận số byte dương, tối đa `100000000`. Khi Backend chạy ngoài Docker, cần có `ffprobe` trong PATH. Sau khi thay đổi biến môi trường, tạo lại container Backend để nhận cấu hình.

```sh
docker compose config --quiet
docker compose build
docker compose up -d
docker compose ps
docker compose logs --tail=200
```

1. Merchant mở **Sản phẩm**, chọn **Xem chi tiết**, rồi chọn MP4 H.264 trong **Video quảng bá**. Sau khi xem trước, bấm **Tải video lên**. Thanh tiến độ đo dữ liệu trình duyệt đã gửi. Sau khi gửi xong, hệ thống tiếp tục kiểm tra tệp và lưu lên Cloudinary.
2. Khi sản phẩm đã có video, chọn tệp mới rồi bấm **Thay thế video**. Để gỡ video, bấm **Xóa video** và xác nhận.
3. Reseller mở chi tiết chiến dịch được duyệt, tìm **Tài nguyên Marketing · Video quảng bá**, rồi chọn **Xem video** hoặc **Tải video**.

## Kiểm thử ngày 2026-12-03

| Phạm vi | Tổng | PASS | FAIL | SKIPPED/BLOCKED |
| --- | ---: | ---: | ---: | ---: |
| Backend toàn bộ | 90 | 90 | 0 | 0 |
| Backend riêng chức năng video, đã tính trong tổng | 21 | 21 | 0 | 0 |
| Chrome trên Frontend Docker, phản hồi lưu trữ mô phỏng | 12 | 12 | 0 | 0 |
| Smoke test API trên Docker Compose | 7 | 7 | 0 | 0 |
| Luồng Merchant → Cloudinary thật → Reseller | 1 | 0 | 0 | 1 |

Backend chạy `mvn verify` bằng JDK 22 với override cục bộ. Docker production build dùng Java 23 đã khai báo trong Dockerfile. Frontend đã qua kiểm tra TypeScript và production build.

Chrome đã kiểm tra chọn tệp, từ chối sai định dạng và quá dung lượng, preview MP4 thật, trạng thái tiến độ, khóa gửi trùng, upload lỗi và thành công, reload, thay thế, xác nhận xóa, quyền truy cập trên màn hình 390 px, phát MP4 không tự động phát và tải attachment từ origin khác. Tệp tải về khớp từng byte với fixture. Không ghi nhận lỗi JavaScript ứng dụng trong lượt kiểm thử.

Docker đã build các image Backend và Frontend. Cả năm container chạy sau khi cập nhật hai image ứng dụng. PostgreSQL, Redis và RabbitMQ lần lượt trả kết quả sẵn sàng từ `pg_isready`, `redis-cli ping` và `rabbitmq-diagnostics -q ping`. Spring Boot Actuator trả `UP`. Smoke test qua proxy Docker sử dụng JWT của tài khoản seed để xác minh quyền Merchant/Reseller và đọc lại ảnh, sản phẩm sau khi tạo lại container ứng dụng. Backend từ chối MP4 giả và MP4 bị cắt ngắn, kiểm tra MP4 hợp lệ 1 giây và nhận được multipart 11 MiB qua proxy. Các yêu cầu hợp lệ trả thông báo thiếu cấu hình Cloudinary.

Kiểm thử Cloudinary thật đang **BLOCKED** vì môi trường chưa có `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` và `CLOUDINARY_API_SECRET`. Những bước cần xác minh cùng tài khoản thật gồm upload một MP4 nhỏ, thumbnail, phát và tua, attachment download, thay thế, xóa trên Cloudinary, CORS thực tế và persistence của video đã tải lên sau restart.

## Điều tra và xác minh lại với Cloudinary thật

### Nguyên nhân và bản sửa

- Browser gửi POST multipart đến proxy Merchant với Bearer JWT. Yêu cầu đi qua proxy và bước kiểm tra tệp. Backend cũ gọi Cloudinary `/video/authenticated` và nhận HTTP 404, rồi trả HTTP 502 với `success: false`. Vì upload bị từ chối, giao dịch kích hoạt metadata chưa diễn ra. Phần xem trước tệp đã chọn chỉ tồn tại trong trình duyệt.
- `CloudinaryVideoStorage.java` dùng `POST /video/upload` và ký cả tham số `type=authenticated` trong multipart. API trả HTTP 200 và metadata thực tế sau khi giao dịch PostgreSQL commit. [Cloudinary Upload API](https://cloudinary.com/documentation/upload_images)
- `merchant-api-page.tsx` lưu **ID của sản phẩm đang mở** trong URL. Sau refresh, màn hình dùng ID đó để gọi lại API chi tiết rồi gọi GET video. Chỉ phản hồi cho sản phẩm đang mở được hiển thị. Dữ liệu video tiếp tục đến từ PostgreSQL qua API.
- Backend dùng Spring profile mặc định và database `mydatabase`. Truy vấn SELECT xác nhận Flyway V21 đã thành công, bảng `travel_v2.product_videos` tồn tại. Bản sửa sử dụng schema V21 hiện hữu.

### Cấu hình và bằng chứng thực tế

| Biến | Root `.env` | Container Backend |
| --- | --- | --- |
| `CLOUDINARY_CLOUD_NAME` | CONFIGURED | CONFIGURED |
| `CLOUDINARY_API_KEY` | CONFIGURED | CONFIGURED |
| `CLOUDINARY_API_SECRET` | CONFIGURED | CONFIGURED |
| `VIDEO_MAX_BYTES` | CONFIGURED | CONFIGURED |

- Chrome kiểm thử trên Docker với một MP4 H.264 dài 1 giây, 2.262 byte. POST sau sửa trả HTTP 200, `success: true`. Product ID kiểm thử `c420d6fe-3165-404f-82d2-97f05ee16e29`. Video ID lần upload đầu thành công `390649e7-f1c1-4ee1-a400-058b3a58df0b`.
- SELECT theo hai ID trên xác nhận metadata đã commit, public ID khớp asset Cloudinary, URL HTTPS và `cleanup_after IS NULL`. Cloudinary Admin API trả HTTP 200, resource type `video`, delivery type `authenticated`, dung lượng 2.262 byte và thời lượng 1 giây. Thumbnail trả HTTP 200, `image/jpeg`.
- GET video sau refresh và sau đăng nhập lại trả HTTP 200 cho đúng sản phẩm. Chrome nạp metadata và phát được video qua liên kết ký của Merchant.
- Docker build thành công cho Backend và Frontend, hai service được recreate bằng image mới. PostgreSQL, Redis và RabbitMQ dùng các container hiện có.

### Kiểm thử nghiệm thu trên Docker và Cloudinary thật

| Ca | Kết quả | Bằng chứng |
| --- | --- | --- |
| TC01 · Merchant đăng nhập | PASS | Chrome đăng nhập bằng tài khoản seed thật, proxy trả JWT |
| TC02 · Chi tiết sản phẩm | PASS | Mở đúng sản phẩm kiểm thử từ danh sách |
| TC03 · Chọn MP4 | PASS | Chrome chọn tệp H.264 và hiển thị xem trước |
| TC04 · Upload Cloudinary | PASS | POST multipart Bearer JWT trả 200 và `success: true` |
| TC05 · Asset tồn tại | PASS | Cloudinary Admin API trả 200 và khớp public ID, loại, kích thước, thời lượng |
| TC06 · Metadata đã commit | PASS | SELECT xác nhận bản ghi active trong PostgreSQL |
| TC07 · Merchant phát video | PASS | Chrome nạp metadata từ URL ký và mở player |
| TC08 · Refresh Merchant | PASS | Hộp chi tiết tự khôi phục và GET trả đúng video |
| TC09 · Đăng nhập lại | PASS | Mở lại đường dẫn chi tiết và thấy cùng video |
| TC10 · Recreate hai container | PASS | GET và giao diện khôi phục cùng video ID |
| TC11 · Reseller được duyệt | PASS | Tài khoản Reseller seed nhận HTTP 200 với chiến dịch kiểm thử đã duyệt |
| TC12 · Reseller phát video | PASS | Chrome nạp được video Cloudinary qua liên kết ký |
| TC13 · Reseller tải video | PASS | Chrome lưu attachment MP4 và tệp tải khớp từng byte với tệp gốc |
| TC14 · Refresh Reseller | PASS | Chi tiết chiến dịch hiển thị lại cùng video |
| TC15 · Merchant thay thế | PASS | Thanh tiến độ hiển thị, PUT trả 200 và giao diện xác nhận thay thế |
| TC16 · Merchant xóa | PASS | Xác nhận xóa trên fixture, DELETE trả 200 và GET trả danh sách rỗng |
| TC17 · Merchant khác | PASS | JWT của Merchant kiểm thử khác nhận 404 khi gửi DELETE |
| TC18 · Cloudinary upload lỗi | PASS | Lượt tái hiện trả 404 từ Cloudinary, API 502 và giao diện hiện chính xác thông báo lỗi |
| TC19 · Ảnh và sản phẩm cũ | PASS | GET sản phẩm qua API hiện có giữ nguyên danh sách ảnh qua upload và recreate |
| TC20 · JavaScript và HTTP | PASS | Chrome không ghi nhận lỗi JavaScript ứng dụng trong luồng Reseller và thao tác thay thế, xóa. Các API kiểm tra trả đúng trạng thái dự kiến |

Tổng cộng 20 PASS, 0 FAIL, 0 BLOCKED. Các lần thay thế và xóa trên Cloudinary chỉ dùng fixture của đợt kiểm thử. PostgreSQL báo sẵn sàng, Redis trả PONG, RabbitMQ ping thành công, Frontend phục vụ các bước Chrome và Backend chạy `ffprobe 6.1.2`.

Kiểm tra sau tác vụ cleanup cho thấy cả hai asset upload thành công của fixture trả 404 từ Cloudinary Admin API và số bản ghi tương ứng trong PostgreSQL bằng 0. Backend Actuator trả HTTP 200 với trạng thái UP. Probe riêng đến endpoint Cloudinary cũ trả HTTP 404.

## Tái kiểm trên giao diện Docker ngày 04/12/2026

Lượt tái kiểm xác nhận cùng Video ID mới qua các bước upload bằng Chrome, reload, hard refresh, đăng nhập lại và truy cập từ danh sách **Chiến dịch của tôi** bằng tài khoản Reseller. Video kiểm thử được giữ để người dùng đối chiếu. Xem [kết quả và URL truy cập](docs/video-upload-evidence/test-results.md), [phản hồi API đã lọc](docs/video-upload-evidence/api-responses.json), [đối chiếu PostgreSQL và Cloudinary](docs/video-upload-evidence/database-verification.txt) và [kiểm tra Docker](docs/video-upload-evidence/docker-verification.txt).

Hai bản sửa trước đó hiện diện trong workspace. `CloudinaryVideoStorage.java` gọi `POST /video/upload` với `type=authenticated`. `FE/components/merchant-api-page.tsx` ghi `productId` vào URL và gọi lại API chi tiết khi mở trang. Lượt đối chiếu này bổ sung bằng chứng và chưa xác định được nguyên nhân của lần báo lỗi trên sản phẩm hoặc chiến dịch của người dùng.

Docker đã build không cache và recreate hai service. Chrome xác nhận video vẫn còn sau recreate và Reseller tiếp tục phát, tải cùng file. Lượt này chỉ bổ sung bằng chứng và tài liệu.

## Sửa màn hình Thư viện video Merchant · 04/12/2026

Route đích là `/tenant/video-library`. Nút upload cũ chỉ thêm Blob URL vào state của thư viện. Lượt này tích hợp upload thật vào đúng nút ở thư viện, thêm lựa chọn sản phẩm thật, GET video của Merchant và thao tác phát/xóa. Thư viện dùng schema V21 và phân quyền Reseller qua chiến dịch hiện có. Hai thẻ AI được đánh dấu minh họa và luồng mở Google Flow được giữ lại.

Chrome đã upload video H.264 40 giây trên màn hình này. Cloudinary và PostgreSQL xác nhận cùng bản ghi. Hộp thư viện giữ video qua reload, đăng nhập lại và recreate Docker. Reseller mở chiến dịch từ danh sách và tải đúng 488.990 byte, khớp từng byte với tệp gốc. Video fixture được giữ lại. [Route, tài khoản, ID, ảnh, network và truy vấn xác minh](docs/video-library-evidence/test-results.md)
