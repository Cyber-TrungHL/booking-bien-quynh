# Triển khai

Ứng dụng là site tĩnh: `npm run build` tạo thư mục `dist/`. Không cần server ứng dụng hay CSDL phía server, vì dữ liệu nằm trong IndexedDB của trình duyệt.

> Trạng thái hiện tại: workflow triển khai đã có sẵn, nhưng **chưa đẩy lên repository remote và chưa triển khai**. Cần chủ repository thực hiện các bước bên dưới.

## Chạy và xem thử ở máy

```bash
npm ci
npm run build
npm run preview     # http://localhost:4173
```

## Đường dẫn: HashRouter và base tương đối

- Router dùng `HashRouter`, nên URL có dạng `https://<user>.github.io/<repo>/#/stays`. Chỉ cần phục vụ `index.html`, không phải cấu hình rewrite trên server.
- `vite.config.ts` đặt `base: process.env.VITE_BASE ?? './'`. Base tương đối giúp bản build chạy được dưới mọi tên repository hay thư mục con.
- Nếu muốn base tuyệt đối:

  ```bash
  VITE_BASE=/booking-bien-quynh/ npm run build
  ```

## GitHub Pages bằng GitHub Actions

Workflow: `.github/workflows/deploy.yml`.

1. Đẩy code lên GitHub, nhánh `main`.
2. Vào **Settings → Pages → Build and deployment → Source**, chọn **GitHub Actions**.
3. Mỗi lần push vào `main`, hoặc chạy tay bằng *Run workflow*, job `build` sẽ:
   1. Chạy `npm ci`.
   2. Kiểm tra lần lượt: `typecheck`, `lint`, `test` (Vitest). Bước nào lỗi thì dừng, không triển khai.
   3. Chạy `npm run build`.
   4. Sao chép `index.html` thành `404.html`.
   5. Tải artifact lên Pages.
4. Job `deploy` chạy `actions/deploy-pages` và in URL của site.

Workflow không chạy Playwright vì cần cài trình duyệt. Nếu muốn chạy, thêm bước `npx playwright install --with-deps chromium && npm run test:e2e`.

## SEO

- `index.html` đã có meta OG/Twitter, JSON-LD, `favicon.svg` và `og-image.svg`. `SeoManager` cập nhật `title` và description theo từng trang.
- `public/sitemap.xml` đang dùng domain mẫu `https://example.github.io/booking-bien-quynh/`. **Thay bằng URL thật** sau khi triển khai.
- Với HashRouter, công cụ tìm kiếm chủ yếu index trang gốc. Khi cần SEO đầy đủ, chuyển sang BrowserRouter kết hợp prerender hoặc SSR ở giai đoạn có backend.

## Lưu ý

- Mỗi trình duyệt có bộ dữ liệu demo riêng. Dữ liệu không đồng bộ giữa các máy.
- Không đặt secret key hay API key trả phí vào biến môi trường `VITE_*`, vì mọi giá trị đó đều lộ ra ở frontend.
