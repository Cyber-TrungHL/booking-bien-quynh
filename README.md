# BOOKING BIỂN QUỲNH

Nền tảng đặt dịch vụ du lịch biển Quỳnh (Bãi Ngang, Quỳnh Lưu, Nghệ An): lưu trú, nhà hàng, tour và trải nghiệm. Ứng dụng là **bản demo chạy hoàn toàn ở frontend**. Dữ liệu nằm trong IndexedDB (Dexie) của trình duyệt, còn thanh toán là **mô phỏng**.

> Giai đoạn hiện tại chỉ có frontend. Backend (API và SQL Server) sẽ làm ở giai đoạn sau, xem [Lộ trình backend](#lộ-trình-backend-sql-server).

## Tính năng

### Website khách du lịch
- **Trang chủ**:
  - Preloader và hero có parallax.
  - Cuộn mượt bằng Lenis, có các section pin và cuộn ngang (GSAP ScrollTrigger).
  - Các khối: điểm đến, lưu trú nổi bật, ẩm thực, trải nghiệm, lịch trình mẫu, bản đồ, thư viện ảnh, cảm nhận, blog, FAQ.
- **Lưu trú** (`/stays`, `/stays/:slug`):
  - Danh sách có bộ lọc (giá, loại hình, tiện ích, hạng sao, đánh giá…) và sắp xếp, xem dạng lưới, danh sách hoặc bản đồ.
  - Trang chi tiết có lịch phòng trống, chọn loại phòng, giá từng đêm và chính sách.
- **Nhà hàng** (`/restaurants`): xem thực đơn và đặt bàn theo khung giờ, có kiểm tra sức chứa, đặt món trước và tiền cọc.
- **Tour / Trải nghiệm** (`/tours`, `/experiences`): xem lịch khởi hành và số chỗ còn lại, giá người lớn và trẻ em.
- **Điểm đến, Khám phá, Giới thiệu, Bản đồ** (Leaflet + OpenStreetMap): bản đồ gom cụm marker và có link chỉ đường.
- **Lập lịch trình** (`/trip-planner`):
  - Mẫu 1 ngày, 2N1Đ, 3N2Đ hoặc tự tạo.
  - Kéo thả hoạt động, ước tính chi phí, lưu lịch trình và in.
- **Blog, FAQ, Liên hệ, trang 404.** Form liên hệ chỉ lưu vào thông báo quản trị trong trình duyệt hiện tại, chưa gửi tới email hay kênh có người nhận.
- **Giỏ hàng và đặt dịch vụ qua 9 bước**:
  1. Dịch vụ
  2. Dịch vụ bổ sung
  3. Thông tin khách
  4. Ưu đãi
  5. Xem lại
  6. Phương thức thanh toán
  7. Thanh toán
  8. Xử lý
  9. Xác nhận
- **Tra cứu đơn** (`/booking/lookup`): khách đặt không đăng nhập mở lại đơn bằng mã đơn + email hoặc số điện thoại, trên chính trình duyệt đã đặt (dữ liệu lưu cục bộ). Lối vào ở trang xác nhận, footer (Hỗ trợ), menu mobile và trang Liên hệ.
- **Giỏ hàng**: sửa từng dịch vụ (ngày, phòng, khách; ngày/giờ/số khách nhà hàng; lịch khởi hành và số vé tour), có kiểm tra lại chỗ trống và tính lại giá, voucher.
- **Tài khoản khách**:
  - Hồ sơ, đổi mật khẩu, thông báo, yêu thích, đơn của tôi.
  - Thao tác trên đơn: huỷ (xem trước số tiền hoàn), đổi lịch, đánh giá, khiếu nại, thanh toán lại, in phiếu.

### Kênh đối tác (`/partner`)
- Dashboard.
- Cơ sở lưu trú, loại phòng và phòng.
- Lịch tồn phòng: đóng bán, khoá phòng, giá ghi đè.
- Bảng giá mùa và lễ.
- Booking: xác nhận, từ chối, check-in, check-out, ghi nhận thanh toán, duyệt đổi lịch.
- Nhà hàng, tour, khuyến mãi, phản hồi đánh giá.
- Doanh thu, đối soát, cài đặt.

### Quản trị (`/admin`)
- Dashboard.
- Người dùng: khoá tài khoản, đổi vai trò.
- Đối tác: duyệt, từ chối, tạm khoá, đặt hoa hồng.
- Kiểm duyệt dịch vụ.
- Booking và khiếu nại.
- Thanh toán và hoàn tiền.
- Hoa hồng; đối soát theo các bước nháp → xác nhận → đã trả.
- Kiểm duyệt đánh giá.
- CMS: hero, giới thiệu, liên hệ, footer, FAQ, gallery, banner, điểm đến, blog.
- Báo cáo.
- Nhật ký hệ thống (audit log).
- Cấu hình: phí, thuế, ngày lễ, mùa cao điểm, chính sách huỷ, phương thức thanh toán; sao lưu, khôi phục và reset dữ liệu.

## Công nghệ

| Nhóm | Thư viện |
| --- | --- |
| Nền tảng | React 19, TypeScript (strict), Vite |
| Giao diện | Tailwind CSS v4, Radix UI (shadcn-style), lucide-react, sonner |
| Điều hướng | React Router (HashRouter) |
| Animation | GSAP + ScrollTrigger, Motion, Lenis, Swiper, canvas-confetti |
| State | Zustand (persist LocalStorage) |
| Form | React Hook Form + Zod |
| Bảng / biểu đồ | TanStack Table v8, Recharts |
| Dữ liệu | Dexie (IndexedDB) theo Repository pattern |
| Bản đồ | Leaflet, react-leaflet, react-leaflet-cluster, OpenStreetMap |
| Kéo thả | @dnd-kit |
| Kiểm thử | Vitest + Testing Library + fake-indexeddb, Playwright |

## Bắt đầu nhanh

Yêu cầu: Node.js 20 trở lên.

```bash
npm install
npm run dev          # http://localhost:5173
npm run typecheck
npm run lint
npm test             # Vitest (unit + integration)
npx playwright install chromium   # cài một lần trước khi chạy e2e
npm run test:e2e     # Playwright (tự khởi động dev server)
npm run build && npm run preview
```

Lần mở đầu tiên, ứng dụng tự sinh dữ liệu demo **tất định** vào IndexedDB `quynh-beach-booking`. Dữ liệu gồm:
- 20 cơ sở lưu trú, 50 loại phòng, 100 phòng.
- 15 nhà hàng với 60 món.
- 12 tour và trải nghiệm.
- 15 điểm đến, 20 bài blog.
- 150 booking, 100 đánh giá.
- 50 khách hàng, 10 đối tác, 15 voucher.

## Tài khoản demo

Mật khẩu chung: `Demo@123`. Trang `/login` có sẵn nút đăng nhập nhanh cho từng vai trò.

| Vai trò | Email | Ghi chú |
| --- | --- | --- |
| Khách du lịch | `customer@demo.local` | Có sẵn đơn ở nhiều trạng thái |
| Đối tác | `partner@demo.local` | Đối tác `p_01` đã được duyệt |
| Quản trị viên | `admin@demo.local` | Toàn quyền |

Voucher để thử:
- Dùng được: `BIENXANH10`, `CHAOHE200`, `HAISAN15`, `TOUR50K`, `DEMO100K`.
- Lỗi:
  - `HETHAN2025`: hết hạn.
  - `SAPMO`: chưa đến ngày áp dụng.
  - `HETLUOT`: hết lượt dùng.
  - `TAMNGUNG`: đang tắt.

## Thanh toán mô phỏng

Ứng dụng **không thực hiện giao dịch thật**, **không thu thập số thẻ** và **không có mã QR dẫn đến tài khoản nhận tiền thật**. Mã QR hiển thị là hoa văn minh hoạ, có dấu "MÔ PHỎNG". Ở bước 7, người dùng chọn kịch bản kết quả:

| Kịch bản | Kết quả |
| --- | --- |
| Thành công | Đơn chuyển sang `Paid`, chờ đối tác xác nhận |
| Thanh toán một phần | Thu 30%, đơn chuyển sang `PartiallyPaid` |
| Đang chờ | Ghi giao dịch `pending`; đơn vẫn chưa thanh toán và có thể thanh toán lại (ngay trên trang kết quả) |
| Thất bại | Ghi giao dịch `failed`; đơn vẫn chưa thanh toán và có thể thanh toán lại |
| Hết hạn | Đơn tự huỷ và trả lại chỗ trống |
| Thanh toán tại cơ sở | Bỏ qua bước thanh toán |

Hoàn tiền (khi huỷ hoặc bị từ chối) tạo yêu cầu `RefundPending`. Admin duyệt thì đơn chuyển sang `Refunded`.

## Dữ liệu: reset, sao lưu, khôi phục

Vào **Admin → Cấu hình → Dữ liệu**:
- **Sao lưu**: xuất toàn bộ bảng ra file JSON.
- **Khôi phục**: nhập lại file JSON, có kiểm tra cấu trúc trước khi ghi.
- **Reset**: xoá và sinh lại dữ liệu demo.

Các trang quản trị và đối tác đều có nút xuất CSV (UTF-8 BOM, mở được bằng Excel).

## Cấu trúc thư mục

```
src/
  app/            App, ErrorBoundary, SeoManager
  routes/         AppRoutes (lazy), guards (RequireAuth/RequireRole/RequireApprovedPartner/Can)
  layouts/        PublicLayout, DashboardLayout, Footer
  features/       Trang theo module: home, accommodation, restaurants, tours, destinations,
                  blog, trip-planner, booking, auth, customer, partner, admin, cms
  components/     ui (button, form, dialog, data-table…), animations, booking, media, maps, charts, brand
  services/       Nghiệp vụ: pricing, booking, workflow, inventory, finance, auth, admin, catalog, core
  repositories/   Repository<T> + DexieRepository
  database/       Dexie schema (db.ts), seed/backup (seed.ts)
  data/           Cấu hình mặc định, nội dung seed, bộ sinh dữ liệu tất định
  stores/         Zustand: auth, cart, ui, search
  hooks/          useLive, useSettings, useCms, useFavorites, useNotifications, useMotion
  types/          Model và kiểu giỏ hàng
  utils/          date (Asia/Ho_Chi_Minh), format, id
e2e/              Playwright
docs/             Tài liệu
```

## Lưu ý về nội dung

- **Toạ độ trên bản đồ là ước lượng** quanh khu vực biển Quỳnh (gắn `approximate: true`). Bản đồ có hiển thị chú thích này, nên toạ độ không thể hiện vị trí doanh nghiệp thật.
- **Hình ảnh là minh hoạ** do ứng dụng vẽ bằng SVG (gắn nhãn "Ảnh minh hoạ"). Admin có thể thay bằng URL ảnh thật trong CMS.
- **Tên cơ sở, đánh giá, số liệu và người dùng đều là dữ liệu demo hư cấu**, không phải doanh nghiệp hay khách thật. Nội dung giới thiệu về địa phương **cần được kiểm chứng** trước khi dùng thực tế.
- Không nhập thông tin cá nhân thật hay mật khẩu thật. Mật khẩu demo được băm SHA-256 phía client và chỉ dùng cho mục đích minh hoạ.

## Lộ trình backend (SQL Server)

1. Xây API REST (ASP.NET Core hoặc Node), dùng SQL Server làm CSDL. Gợi ý ánh xạ bảng nằm trong [docs/DATA_MODEL.md](docs/DATA_MODEL.md).
2. Viết `HttpRepository` cùng interface với `Repository<T>`, rồi chuyển các service sang gọi API. Xem [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).
3. Chuyển các quy tắc nghiệp vụ quan trọng (giá, tồn phòng, idempotency, máy trạng thái) lên server. Server là nguồn sự thật, frontend chỉ kiểm tra để có trải nghiệm tốt.
4. Thay cơ chế xác thực demo bằng JWT hoặc cookie và băm mật khẩu phía server (bcrypt hoặc Argon2).
5. Tích hợp cổng thanh toán thật qua backend, kèm webhook.

## Tài liệu

- [ARCHITECTURE](docs/ARCHITECTURE.md)
- [USE_CASES](docs/USE_CASES.md)
- [DATA_MODEL](docs/DATA_MODEL.md)
- [BUSINESS_RULES](docs/BUSINESS_RULES.md)
- [DEPLOYMENT](docs/DEPLOYMENT.md)
- [TEST_CASES](docs/TEST_CASES.md)
- [TASKS](TASKS.md)
