# Kiến trúc

## Tổng quan các lớp

```
UI (features/*, components/*)
   │  đọc dữ liệu reactive: useLive (dexie-react-hooks) · trạng thái phiên: Zustand
   ▼
Stores / Hooks   (stores/authStore, cartStore, uiStore · hooks/useData, useMotion)
   │
   ▼
Services (nghiệp vụ)  services/pricing · bookingService · bookingWorkflow · inventoryService
                      financeService · authService · adminService · catalogService · core
   │
   ▼
Repositories  repositories/index.ts  →  Repository<T> (interface) · DexieRepository<T>
   │
   ▼
Dexie / IndexedDB  database/db.ts (38 bảng)  ·  database/seed.ts (seed, backup, import, reset)
```

Mỗi lớp có vai trò riêng:
- **UI** không chứa quy tắc nghiệp vụ. Mỗi thao tác gọi một hàm service, sau đó hiển thị kết quả hoặc `BusinessError.message` qua toast.
- **Services** chứa toàn bộ quy tắc: tính giá, tồn phòng, máy trạng thái, voucher, hoàn tiền, hoa hồng, đối soát, phân quyền theo sở hữu. Thao tác ghi nhiều bảng chạy trong `db.transaction('rw', …)`. Mọi thay đổi quan trọng đều ghi `audit()` và gửi `notify()`.
- **Actor** (`services/core.ts`) đại diện cho người thực hiện (`id`, `name`, `role`, `partnerId`). Service kiểm tra quyền dựa trên actor. Guard ở route chỉ là lớp bảo vệ phía giao diện.
- **Repositories**: `Repository<T>` cung cấp `list`, `get`, `create`, `update`, `remove`… `DexieRepository` là bản cài đặt hiện tại.

## Định tuyến và bảo vệ

- Dùng `HashRouter` để chạy được trên GitHub Pages mà không cần cấu hình rewrite.
- `routes/AppRoutes.tsx` lazy-load mọi trang, mỗi trang thành một chunk riêng. Có 3 khu vực:
  - Public, dùng `PublicLayout`.
  - `/partner`, dùng `DashboardLayout area="partner"`.
  - `/admin`, dùng `DashboardLayout area="admin"`.
- Guard (`routes/guards.tsx`):
  - `RequireAuth`: chuyển về `/login?redirect=…`.
  - `RequireRole`: chặn theo vai trò, hiển thị `Forbidden` nếu không đủ quyền.
  - `RequireApprovedPartner`: đối tác chưa được duyệt chỉ vào được dashboard và trang cài đặt.
  - `Can`: ẩn hoặc hiện phần tử theo permission (`roleHasPermission`).
- Trang đăng nhập chỉ chấp nhận `redirect` là đường dẫn nội bộ (`safeRedirect`), tránh open-redirect.
- `SeoManager` cập nhật `title` và meta theo route và cấu hình SEO trong CMS.

## State

| Store | Khoá LocalStorage | Nội dung |
| --- | --- | --- |
| `authStore` | `bq.session` | Người dùng phiên hiện tại, tự hết hạn sau 7 ngày |
| `cartStore` | `bq.cart` | Giỏ hàng nhiều dịch vụ và `directItem` (mục "Đặt ngay") |
| `uiStore` | `bq.ui` | Tuỳ chọn chuyển động: auto, full, reduced |
| `useSearchStore` | `bq.search` | Tiêu chí tìm kiếm gần nhất |

Dữ liệu nghiệp vụ **không** lưu trong store mà đọc trực tiếp từ IndexedDB qua `useLive`. Vì vậy UI tự cập nhật khi dữ liệu thay đổi, kể cả thay đổi từ tab khác.

## Hệ thống animation

- `Preloader`: vẽ path logo bằng GSAP, chạy bộ đếm tiến trình theo tiến độ seed và tải font, rồi mở màn chia đôi.
- `SmoothScroll`: chạy Lenis đồng bộ với `gsap.ticker`. Tắt khi người dùng giảm chuyển động hoặc dùng thiết bị cảm ứng.
- `Effects.tsx`:
  - Hiệu ứng: `Magnetic`, `CursorFollower`, `ScrollProgress`, `TextReveal`, `Reveal`, `AnimatedCounter`, `TiltCard`, `FloatingParticles`, `OceanWaves`, `MorphBlob`.
  - Pin và cuộn ngang dùng `gsap.matchMedia` để chỉ chạy trên desktop.
- Chuyển trang dùng `AnimatePresence` của Motion và có hiệu ứng sóng. Confetti dùng cho trang đặt thành công. `flyToCart` tạo hiệu ứng thêm vào giỏ.
- **Giảm chuyển động**: `useReducedMotion()` kết hợp ba nguồn:
  - `prefers-reduced-motion` của hệ điều hành.
  - Tuỳ chọn người dùng ở footer.
  - Phát hiện thiết bị yếu.

  Khi bật, ứng dụng dùng `MotionConfig reducedMotion`, thêm lớp `html.reduce-motion`, bỏ qua timeline GSAP và Lenis.

## Chuyển sang backend (SQL Server)

Mục tiêu: thay nguồn dữ liệu mà **không sửa UI**.

1. **API**: dựng ASP.NET Core Web API (hoặc Node/NestJS) với SQL Server. Lược đồ đề xuất nằm trong [DATA_MODEL.md](DATA_MODEL.md#ánh-xạ-sql-server). Mỗi service frontend tương ứng với một nhóm endpoint, ví dụ:
   - `POST /api/bookings` (kèm header `Idempotency-Key`)
   - `POST /api/bookings/{id}/transitions`
   - `POST /api/payments`
   - `GET /api/availability?roomTypeId&from&to`
2. **HttpRepository**: viết lớp cài đặt `Repository<T>` gọi `fetch` tới `/api/{resource}`. Đổi đối tượng `repositories` trong `repositories/index.ts` sang dùng nó, chọn bằng biến môi trường `VITE_API_URL`.
3. **Services**: các hàm tính toán thuần như `pricing.ts`, `evaluateCoupon`, `canTransition` được giữ ở frontend để xem trước. Các hàm ghi dữ liệu (`createBookings`, `transitionBooking`, `processPayment`…) sẽ gọi API. Server là nơi kiểm tra cuối cùng, trong transaction SQL, có khoá phù hợp cho tồn phòng.
4. **Đọc reactive**: thay `useLive` bằng TanStack Query hoặc SWR, làm mới dữ liệu sau mỗi mutation. Nếu cần realtime thì dùng SignalR hoặc WebSocket.
5. **Xác thực**: thay `authService` demo (băm SHA-256 phía client) bằng đăng nhập phía server, dùng JWT hoặc cookie HttpOnly. Chuyển kiểm tra quyền sang policy trên server.
6. **Thanh toán**: tích hợp cổng thanh toán qua backend kèm webhook. Frontend **không** giữ secret key.
