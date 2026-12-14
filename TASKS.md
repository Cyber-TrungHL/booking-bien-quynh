# TASKS – Tiến độ

## Đã làm (frontend)

- [x] Khởi tạo dự án: Vite + React + TS strict, Tailwind v4, ESLint, alias `@`, manual chunks
- [x] Model, Dexie schema 38 bảng, Repository pattern
- [x] Seed tất định (20 lưu trú / 50 loại phòng / 100 phòng / 15 nhà hàng / 12 tour / 150 booking / 100 đánh giá…), sao lưu / khôi phục / reset
- [x] Services:
  - [x] Giá, voucher, tồn phòng động
  - [x] Tạo đơn trong transaction kèm idempotency, thanh toán mô phỏng
  - [x] Máy trạng thái booking, huỷ và hoàn tiền, đổi lịch, đánh giá, khiếu nại
  - [x] Hoa hồng, đối soát
  - [x] Xác thực demo, kiểm duyệt, CMS, audit log, thông báo
- [x] UI kit (button, form, dialog / drawer, data table, tabs, dropdown…), ErrorBoundary, SEO manager
- [x] Hệ thống animation: preloader, Lenis, GSAP pin / cuộn ngang, magnetic, tilt, cursor, confetti, chuyển trang; hỗ trợ giảm chuyển động
- [x] Website khách:
  - [x] Trang chủ, lưu trú, nhà hàng, tour / trải nghiệm
  - [x] Điểm đến, khám phá, giới thiệu, bản đồ, lập lịch trình, blog, FAQ, liên hệ, 404
- [x] Giỏ hàng, checkout 9 bước, trang kết quả, phiếu in
- [x] Tài khoản khách: hồ sơ, mật khẩu, thông báo, yêu thích, đơn của tôi, chi tiết đơn (huỷ, đổi lịch, đánh giá, khiếu nại, thanh toán lại)
- [x] Kênh đối tác: 13 trang
- [x] Quản trị: 14 trang và CMS
- [x] Vitest: 25 test cho pricing và luồng nghiệp vụ, tất cả đều qua
- [x] Viết Playwright config và các spec e2e
- [x] GitHub Actions deploy workflow, favicon, og-image, robots.txt, sitemap.xml
- [x] Tài liệu: README, ARCHITECTURE, USE_CASES, DATA_MODEL, BUSINESS_RULES, DEPLOYMENT, TEST_CASES

## Còn lại / cần làm tiếp

- [x] Chạy full `typecheck`, `lint`, `build`, Vitest (30/30) và Playwright (13/13) – tất cả đạt
- [x] Cài Chromium cho Playwright, chạy e2e và sửa selector
- [ ] Bổ sung test tự động cho thanh toán một phần / đang chờ (guard đã có test component)
- [ ] Kiểm tra trực quan trên trình duyệt: desktop, tablet, mobile; giảm chuyển động; bàn phím
- [ ] Thay `sitemap.xml` bằng domain thật sau khi triển khai
- [ ] Đẩy lên GitHub và bật Pages (chủ repository thực hiện)

## Nội dung cần kiểm chứng trước khi dùng thật

- [ ] Toạ độ bản đồ hiện là ước lượng (`approximate: true`); cần thay bằng vị trí đã xác minh
- [ ] Ảnh hiện là SVG minh hoạ; cần thay bằng ảnh có bản quyền qua CMS
- [ ] Nội dung giới thiệu, điểm đến, blog cần đối chiếu nguồn tin cậy (các điểm đến đang gắn cờ `needsVerification`)
- [ ] Tên cơ sở, đánh giá, người dùng là dữ liệu demo hư cấu; phải xoá trước khi vận hành thật

## Giai đoạn backend (SQL Server)

- [ ] Thiết kế CSDL SQL Server theo [docs/DATA_MODEL.md](docs/DATA_MODEL.md#ánh-xạ-sql-server); migration
- [ ] API REST (ASP.NET Core hoặc Node), đưa quy tắc nghiệp vụ lên server
- [ ] Tạo booking an toàn khi nhiều người đặt cùng lúc (khoá tồn phòng), idempotency key phía server
- [ ] Xác thực thật: băm mật khẩu phía server, JWT hoặc cookie, phân quyền bằng policy
- [ ] `HttpRepository` và chuyển các hook đọc dữ liệu sang TanStack Query
- [ ] Tích hợp cổng thanh toán thật qua backend kèm webhook (frontend không giữ secret)
- [ ] Gửi email / thông báo thật; upload ảnh lên storage
