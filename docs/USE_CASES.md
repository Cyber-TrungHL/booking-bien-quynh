# Use case UC01–UC44

Ký hiệu tác nhân:
- **G**: khách vãng lai (chưa đăng nhập).
- **C**: khách hàng đã đăng nhập.
- **P**: đối tác đã được duyệt.
- **A**: quản trị viên. **S** (nhân viên) dùng một phần quyền quản trị.

Lỗi nghiệp vụ được service ném ra dưới dạng `BusinessError` và UI hiển thị bằng toast hoặc thông báo dưới trường nhập. Quy tắc chi tiết xem [BUSINESS_RULES.md](BUSINESS_RULES.md).

---

## A. Khách vãng lai / khách hàng

### UC01 – Xem trang chủ và khám phá
- **Actor:** G, C
- **Tiền điều kiện:** Dữ liệu đã seed. Lần đầu mở trang, preloader chạy trong lúc seed.
- **Luồng chính:**
  1. Mở `/`.
  2. Xem hero, điểm đến, lưu trú nổi bật, ẩm thực, trải nghiệm, lịch trình mẫu, bản đồ, gallery, blog, FAQ.
  3. Bấm CTA để sang trang tương ứng.
- **Luồng thay thế:** Thiết bị bật giảm chuyển động thì tắt Lenis, pin và parallax, nội dung hiển thị tĩnh.
- **Ngoại lệ:** Một section lỗi thì ErrorBoundary hiển thị thông báo và nút tải lại.
- **Kiểm tra dữ liệu:** Không có.
- **Hậu điều kiện:** Không có thay đổi dữ liệu.

### UC02 – Tìm kiếm nơi lưu trú
- **Actor:** G, C
- **Tiền điều kiện:** Không có.
- **Luồng chính:**
  1. Nhập ngày nhận và trả phòng, số khách ở SearchBox.
  2. Chuyển sang `/stays?checkIn…`.
  3. Danh sách chỉ hiện cơ sở `approved` và `active` còn phòng phù hợp.
- **Luồng thay thế:** Không chọn ngày thì hiện tất cả cơ sở kèm giá "từ".
- **Ngoại lệ:** Không có kết quả thì hiện EmptyState và nút xoá bộ lọc.
- **Kiểm tra dữ liệu:** Nhận phòng không ở quá khứ; trả phòng sau ngày nhận; tối đa 30 đêm; ít nhất 1 người lớn (`validateDates`).
- **Hậu điều kiện:** Tiêu chí được lưu vào `bq.search`.

### UC03 – Lọc, sắp xếp, đổi chế độ xem
- **Actor:** G, C
- **Luồng chính:**
  1. Lọc theo giá, loại hình, hạng sao, tiện ích, hướng biển, khoảng cách tới biển, điểm đánh giá.
  2. Sắp xếp theo giá, đánh giá hoặc khoảng cách.
  3. Chuyển chế độ xem lưới, danh sách hoặc bản đồ.
- **Luồng thay thế:** Trên mobile, bộ lọc mở dạng bottom sheet.
- **Ngoại lệ:** Không có.
- **Hậu điều kiện:** Không có.

### UC04 – Xem chi tiết nơi lưu trú
- **Actor:** G, C
- **Luồng chính:**
  1. Xem gallery, tiện ích, lịch phòng trống và giá theo ngày, các loại phòng, chính sách, bản đồ, đánh giá.
  2. Chọn ngày, số khách và loại phòng.
  3. Xem tạm tính giá.
- **Luồng thay thế:** Slug không tồn tại thì hiện trang không tìm thấy.
- **Ngoại lệ:** Loại phòng hết chỗ trong khoảng ngày đã chọn thì nút chọn bị khoá.
- **Kiểm tra dữ liệu:** Số khách không vượt sức chứa × số phòng.
- **Hậu điều kiện:** Không có.

### UC05 – Đặt bàn nhà hàng
- **Actor:** G, C
- **Luồng chính:**
  1. Ở `/restaurants/:slug`, chọn ngày, khung giờ, số khách.
  2. Tuỳ chọn đặt món trước và ghi yêu cầu đặc biệt.
  3. Thêm vào giỏ hoặc đặt ngay.
- **Luồng thay thế:** Không đặt món trước, chỉ đặt bàn.
- **Ngoại lệ:** Khung giờ kín chỗ, món đã hết, ngày ở quá khứ.
- **Kiểm tra dữ liệu:** Khung giờ nằm trong giờ mở cửa; 1–30 khách; tổng khách không vượt sức chứa.
- **Hậu điều kiện:** Có mục mới trong giỏ, hoặc `directItem` nếu đặt ngay.

### UC06 – Đặt tour / trải nghiệm
- **Actor:** G, C
- **Luồng chính:**
  1. Ở `/tours/:slug` (hoặc `/experiences/:slug`), chọn lịch khởi hành.
  2. Chọn số người lớn và trẻ em.
  3. Thêm vào giỏ hoặc đặt ngay.
- **Luồng thay thế:** Lọc theo danh mục trải nghiệm.
- **Ngoại lệ:** Lịch đã đầy, đã đóng hoặc đã qua.
- **Kiểm tra dữ liệu:** Ít nhất 1 người lớn; không vượt số chỗ còn lại.
- **Hậu điều kiện:** Có mục mới trong giỏ.

### UC07 – Quản lý giỏ hàng
- **Actor:** G, C
- **Luồng chính:**
  1. Mở `/cart`.
  2. Xem báo giá cập nhật theo thời gian thực của từng mục.
  3. Xoá mục.
  4. Bấm "Tiến hành đặt".
- **Luồng thay thế:** Giỏ trống thì hiện EmptyState.
- **Ngoại lệ:** Mục không còn hợp lệ (hết phòng, ngày đã qua) thì hiện cảnh báo và khoá nút đặt.
- **Hậu điều kiện:** Giỏ lưu ở `bq.cart`.

### UC08 – Đặt dịch vụ và thanh toán (9 bước)
- **Actor:** G, C
- **Tiền điều kiện:** Có mục trong giỏ hoặc `directItem`.
- **Luồng chính:**
  1. Kiểm tra lại các dịch vụ.
  2. Chọn dịch vụ bổ sung (áp dụng cho lưu trú).
  3. Nhập thông tin khách.
  4. Nhập voucher.
  5. Xem lại đơn và đồng ý chính sách.
  6. Chọn phương thức thanh toán.
  7. Thanh toán mô phỏng: chọn kịch bản kết quả.
  8. Hệ thống xử lý: `createBookings` rồi `processPayment`.
  9. Hiển thị trang xác nhận.
- **Luồng thay thế:** Thanh toán tại cơ sở thì bỏ qua bước thu tiền.
- **Ngoại lệ:**
  - Hết phòng ở bước cuối thì toast lỗi và không tạo đơn.
  - Bấm thanh toán nhiều lần thì idempotency key trả về đơn cũ, không tạo đơn trùng.
- **Kiểm tra dữ liệu:**
  - Họ tên 2–80 ký tự.
  - Email hợp lệ.
  - Số điện thoại di động Việt Nam hợp lệ.
  - Ghi chú tối đa 500 ký tự.
  - Bắt buộc đồng ý điều khoản.
- **Hậu điều kiện:**
  - Tạo booking `Pending`, `bookingItems`, lịch sử đơn, giao dịch.
  - Tăng lượt dùng voucher.
  - Gửi thông báo cho đối tác.
  - Xoá giỏ hàng.

### UC09 – Áp dụng voucher
- **Actor:** G, C
- **Luồng chính:**
  1. Nhập mã.
  2. Hệ thống kiểm tra điều kiện.
  3. Hiển thị số tiền giảm, phân bổ cho các mục đủ điều kiện.
- **Luồng thay thế:** Bỏ mã đã áp dụng.
- **Ngoại lệ:** Mã không tồn tại, đã tắt, chưa đến hạn, hết hạn, hết lượt, sai loại dịch vụ, sai đối tác, chưa đạt đơn tối thiểu.
- **Hậu điều kiện:** Giá hiển thị được cập nhật. Lượt dùng chỉ tăng khi tạo đơn.

### UC10 – Xem kết quả đặt / in phiếu
- **Actor:** G, C
- **Luồng chính:**
  1. Mở `/booking/success?group=…`.
  2. Xem trạng thái (thành công, đặt cọc, chờ, thất bại, hết hạn) và phiếu xác nhận từng đơn.
  3. In phiếu.
- **Ngoại lệ:** Mã nhóm không tồn tại thì hiện EmptyState.
- **Hậu điều kiện:** Không có.

### UC11 – Đăng ký tài khoản khách
- **Actor:** G
- **Luồng chính:**
  1. Mở `/register`.
  2. Điền họ tên, email, số điện thoại, mật khẩu, nhập lại mật khẩu, đồng ý điều khoản.
  3. Hệ thống tạo `users` và `customers`, tự đăng nhập.
- **Ngoại lệ:** Email đã được dùng.
- **Kiểm tra dữ liệu:** Mật khẩu tối thiểu 6 ký tự, có chữ và số; nhập lại phải khớp.
- **Hậu điều kiện:** Phiên mới; ghi audit `auth.register`.

### UC12 – Đăng nhập / đăng xuất
- **Actor:** G, C, P, A
- **Luồng chính:**
  1. Nhập email và mật khẩu, hoặc bấm nút đăng nhập nhanh tài khoản demo.
  2. Hệ thống chuyển tới `redirect`, hoặc trang chính của vai trò: `/account`, `/partner`, `/admin`.
- **Luồng thay thế:** Đăng xuất từ menu người dùng.
- **Ngoại lệ:** Sai email hoặc mật khẩu; tài khoản bị khoá; đối tác bị tạm khoá.
- **Hậu điều kiện:** Phiên lưu trong `bq.session`, hết hạn sau 7 ngày; ghi audit `auth.login`.

### UC13 – Quản lý hồ sơ, mật khẩu, thông báo
- **Actor:** C
- **Luồng chính:**
  - Ở `/account`, sửa họ tên, số điện thoại, thành phố.
  - Đổi mật khẩu.
  - Xem thông báo, đánh dấu đã đọc.
- **Ngoại lệ:** Mật khẩu hiện tại sai.
- **Kiểm tra dữ liệu:** Số điện thoại hợp lệ; mật khẩu mới tối thiểu 6 ký tự và có chữ số.
- **Hậu điều kiện:** Cập nhật `users` và `customers`; ghi audit.

### UC14 – Xem đơn của tôi
- **Actor:** C
- **Luồng chính:**
  1. Mở `/account/bookings`.
  2. Lọc theo nhóm: sắp tới, đã hoàn thành, đã huỷ.
  3. Mở chi tiết đơn để xem phiếu, lịch sử, giao dịch, hoàn tiền, khiếu nại.
- **Ngoại lệ:** Đơn không thuộc tài khoản thì hiện "Không tìm thấy đơn".
- **Hậu điều kiện:** Không có.

### UC15 – Huỷ đơn
- **Actor:** C
- **Tiền điều kiện:** Đơn `Pending` hoặc `Confirmed`, chưa qua ngày sử dụng.
- **Luồng chính:**
  1. Bấm Huỷ.
  2. Xem trước số tiền hoàn theo chính sách.
  3. Nhập lý do và xác nhận.
- **Ngoại lệ:** Trạng thái không cho phép huỷ; đã qua ngày sử dụng.
- **Kiểm tra dữ liệu:** Lý do tối thiểu 5 ký tự.
- **Hậu điều kiện:**
  - Đơn chuyển sang `Cancelled` và trả lại chỗ trống.
  - Nếu có tiền hoàn thì tạo `refunds` (pending) và đơn chuyển sang `RefundPending`.
  - Gửi thông báo cho đối tác.

### UC16 – Yêu cầu đổi lịch
- **Actor:** C
- **Tiền điều kiện:** Đơn `Pending` hoặc `Confirmed`, chưa có yêu cầu đổi lịch đang chờ.
- **Luồng chính:** Chọn ngày mới (thêm giờ mới nếu là nhà hàng), nhập lý do, gửi.
- **Ngoại lệ:** Ngày ở quá khứ; ngày trả phòng không sau ngày nhận; đã có yêu cầu đang chờ.
- **Hậu điều kiện:** `changeRequest.status = pending`; gửi thông báo cho đối tác.

### UC17 – Đánh giá dịch vụ
- **Actor:** C
- **Tiền điều kiện:** Đơn `CheckedOut` hoặc `Completed`, chưa đánh giá.
- **Luồng chính:** Chọn số sao, nhập tiêu đề và nội dung, gửi.
- **Ngoại lệ:** Đã đánh giá; đơn chưa hoàn thành; không phải chủ đơn.
- **Kiểm tra dữ liệu:** 1–5 sao; nội dung tối thiểu 10 ký tự.
- **Hậu điều kiện:** Tạo review `published`, `booking.reviewed = true`, tính lại điểm trung bình, thông báo cho đối tác.

### UC18 – Gửi khiếu nại
- **Actor:** C
- **Luồng chính:** Nhập tiêu đề và nội dung, gửi.
- **Ngoại lệ:** Bỏ trống tiêu đề hoặc nội dung.
- **Hậu điều kiện:** Tạo `complaints` (open), thông báo cho admin.

### UC19 – Thanh toán lại đơn chưa thanh toán
- **Actor:** C
- **Tiền điều kiện:** Đơn `Pending` hoặc `Confirmed` còn nợ.
- **Luồng chính:** Chọn phương thức và kịch bản mô phỏng, thanh toán.
- **Ngoại lệ:** Kịch bản thất bại hoặc hết hạn (giống UC08).
- **Hậu điều kiện:** Ghi `payments`; cập nhật `paidAmount` và `paymentStatus`.

### UC20 – Yêu thích
- **Actor:** C
- **Luồng chính:**
  1. Bấm trái tim trên thẻ dịch vụ hoặc điểm đến.
  2. Xem danh sách ở `/favorites`.
- **Luồng thay thế:** Khách chưa đăng nhập bấm trái tim thì được nhắc đăng nhập.
- **Hậu điều kiện:** Thêm hoặc xoá bản ghi `favorites` (unique theo `[userId+refId]`).

### UC21 – Lập lịch trình
- **Actor:** G, C
- **Luồng chính:**
  1. Chọn mẫu 1 ngày, 2N1Đ, 3N2Đ hoặc tự tạo.
  2. Thêm điểm đến, lưu trú, nhà hàng, tour hoặc ghi chú vào từng ngày.
  3. Kéo thả để sắp xếp.
  4. Xem ước tính chi phí.
  5. Lưu lịch trình và in.
- **Luồng thay thế:** Khách chưa đăng nhập vẫn lập được, nhưng phải đăng nhập mới lưu được.
- **Hậu điều kiện:** Ghi `tripPlans`.

### UC22 – Xem điểm đến, bản đồ, blog
- **Actor:** G, C
- **Luồng chính:**
  - Lọc điểm đến theo danh mục.
  - Bản đồ: lọc loại dịch vụ, tìm kiếm, marker gom cụm, mở link chỉ đường OSM.
  - Blog: lọc theo danh mục, đọc bài.
- **Ngoại lệ:** Slug không tồn tại.
- **Hậu điều kiện:** Không có. Bản đồ ghi rõ toạ độ là ước lượng.

### UC23 – Liên hệ
- **Actor:** G, C
- **Luồng chính:** Điền form liên hệ, gửi.
- **Kiểm tra dữ liệu:** Họ tên, email hợp lệ, nội dung 10–1000 ký tự.
- **Hậu điều kiện:** Gửi thông báo cho admin; ghi audit `contact.submit`.

---

## B. Đối tác

### UC24 – Đăng ký đối tác
- **Actor:** G
- **Luồng chính:**
  1. Mở `/register?type=partner`.
  2. Điền thông tin cá nhân, tên cơ sở, địa chỉ, mã số thuế (thử nghiệm), loại dịch vụ.
- **Ngoại lệ:** Email trùng; chưa chọn loại dịch vụ.
- **Kiểm tra dữ liệu:** Mã số thuế gồm 10 hoặc 13 chữ số.
- **Hậu điều kiện:** Tạo `partners` ở trạng thái `pending`; thông báo cho admin. Đối tác chỉ vào được dashboard và trang cài đặt cho đến khi được duyệt.

### UC25 – Dashboard đối tác
- **Actor:** P
- **Luồng chính:** Xem KPI (booking mới, công suất phòng, doanh thu, đánh giá), biểu đồ, việc cần xử lý.
- **Hậu điều kiện:** Không có.

### UC26 – Quản lý cơ sở lưu trú
- **Actor:** P
- **Luồng chính:** Thêm hoặc sửa cơ sở: thông tin, tiện ích, ảnh, chính sách. Gửi duyệt.
- **Luồng thay thế:** Ngừng hoạt động (`inactive`) thay vì xoá.
- **Ngoại lệ:** Sửa dịch vụ của đối tác khác thì bị từ chối (FORBIDDEN).
- **Kiểm tra dữ liệu:** Tên, địa chỉ bắt buộc; slug duy nhất.
- **Hậu điều kiện:** Ghi `properties`; trạng thái kiểm duyệt chuyển sang `pending`; ghi audit.

### UC27 – Quản lý loại phòng và phòng
- **Actor:** P
- **Luồng chính:** Thêm hoặc sửa loại phòng (sức chứa, 4 mức giá, ăn sáng) và phòng (mã phòng, tầng, trạng thái: dọn phòng, bảo trì…).
- **Kiểm tra dữ liệu:** Giá > 0; sức chứa ≥ 1.
- **Hậu điều kiện:** Phòng ở trạng thái bảo trì hoặc ngừng làm giảm tồn.

### UC28 – Lịch tồn phòng và giá theo ngày
- **Actor:** P
- **Luồng chính:** Trên lịch, đặt đóng bán, khoá N phòng, điều chỉnh tồn (+/−), giá ghi đè cho một ngày.
- **Ngoại lệ:** Hệ thống cảnh báo khi số phòng đã đặt vượt sức chứa mới (overbooked).
- **Hậu điều kiện:** Ghi `roomInventory` (`upsertInventory`).

### UC29 – Bảng giá mùa / lễ
- **Actor:** P
- **Luồng chính:** Thêm, sửa, bật hoặc tắt `roomRates` loại peak hay holiday cho cả cơ sở hoặc từng loại phòng.
- **Kiểm tra dữ liệu:** Ngày kết thúc ≥ ngày bắt đầu.
- **Hậu điều kiện:** Giá các đơn mới đổi theo. Đơn cũ giữ nguyên snapshot giá.

### UC30 – Xử lý booking
- **Actor:** P
- **Luồng chính:**
  1. Lọc danh sách booking, mở drawer chi tiết.
  2. Thao tác: xác nhận, từ chối (có lý do), check-in, check-out, hoàn thành, không đến, huỷ.
  3. Ghi chú nội bộ, in phiếu.
- **Ngoại lệ:** Chuyển trạng thái không hợp lệ; check-in trước ngày nhận phòng; thiếu lý do từ chối.
- **Hậu điều kiện:** Ghi lịch sử, thông báo cho khách, ghi audit. Check-out hoặc hoàn thành thì phát sinh hoa hồng. Từ chối đơn đã trả tiền thì tạo hoàn tiền.

### UC31 – Ghi nhận thanh toán tại quầy
- **Actor:** P
- **Luồng chính:** Nhập số tiền và phương thức trong drawer booking.
- **Ngoại lệ:** Số tiền ≤ 0 hoặc vượt số còn phải thu.
- **Hậu điều kiện:** Ghi `payments` (success); cập nhật `paidAmount` và `paymentStatus`.

### UC32 – Duyệt yêu cầu đổi lịch
- **Actor:** P
- **Luồng chính:** Chấp thuận hoặc từ chối kèm ghi chú.
- **Ngoại lệ:** Không đủ phòng, chỗ hoặc lịch khởi hành cho ngày mới.
- **Hậu điều kiện:** Cập nhật ngày, giờ và giá (lưu trú); ghi lịch sử; thông báo cho khách.

### UC33 – Quản lý nhà hàng và thực đơn
- **Actor:** P
- **Luồng chính:** Sửa thông tin nhà hàng, giờ mở cửa, cọc mỗi khách; quản lý bàn; quản lý món (đánh dấu hết món, đặc sản).
- **Hậu điều kiện:** Món hết không đặt trước được. Sức chứa nhà hàng tính bằng tổng số ghế.

### UC34 – Quản lý tour và lịch khởi hành
- **Actor:** P
- **Luồng chính:** Thêm hoặc sửa tour, trải nghiệm; tạo lịch khởi hành (ngày, giờ, sức chứa, hướng dẫn viên); đóng lịch.
- **Hậu điều kiện:** Lịch bị đóng không nhận đặt nữa.

### UC35 – Khuyến mãi của đối tác
- **Actor:** P
- **Luồng chính:** Tạo hoặc sửa voucher riêng của đối tác (loại giảm, giá trị, tối thiểu, thời hạn, số lượt, loại dịch vụ áp dụng).
- **Ngoại lệ:** Mã đã tồn tại.
- **Hậu điều kiện:** Voucher chỉ áp dụng cho dịch vụ của đối tác này.

### UC36 – Phản hồi đánh giá
- **Actor:** P
- **Luồng chính:** Viết phản hồi cho đánh giá, hoặc báo cáo đánh giá vi phạm.
- **Hậu điều kiện:** Ghi `reviewReplies`. Đánh giá bị báo cáo chuyển sang `reported` để admin kiểm duyệt.

### UC37 – Doanh thu và đối soát (đối tác)
- **Actor:** P
- **Luồng chính:** Xem doanh thu theo tháng (gộp và thực), hoa hồng, các kỳ đối soát; xuất CSV.
- **Hậu điều kiện:** Không có.

---

## C. Quản trị

### UC38 – Dashboard quản trị và báo cáo
- **Actor:** A, S
- **Luồng chính:** Xem KPI toàn nền tảng, doanh thu và tăng trưởng, thống kê theo khu vực và loại dịch vụ, hoạt động gần đây; báo cáo 3, 6 hoặc 12 tháng; xuất CSV.

### UC39 – Quản lý người dùng
- **Actor:** A
- **Luồng chính:** Tìm người dùng, khoá hoặc mở khoá, đổi vai trò, xem lịch sử booking và nhật ký.
- **Ngoại lệ:** Tự khoá hoặc tự đổi quyền của chính mình; đổi sang vai trò partner khi tài khoản chưa có hồ sơ đối tác.
- **Hậu điều kiện:** Tài khoản bị khoá không đăng nhập được; ghi audit.

### UC40 – Duyệt đối tác và đặt hoa hồng
- **Actor:** A
- **Luồng chính:** Duyệt, từ chối (bắt buộc lý do), tạm khoá hoặc mở khoá đối tác; sửa tỷ lệ hoa hồng.
- **Ngoại lệ:** Tỷ lệ hoa hồng ngoài khoảng 0–50%.
- **Hậu điều kiện:** Cập nhật trạng thái đối tác; thông báo cho đối tác; ghi audit.

### UC41 – Kiểm duyệt dịch vụ và đánh giá
- **Actor:** A, S
- **Luồng chính:**
  - Dịch vụ: duyệt, từ chối (có lý do), ẩn vi phạm, đặt nổi bật.
  - Đánh giá: ẩn hoặc hiện lại.
- **Hậu điều kiện:** Chỉ dịch vụ `approved` hiển thị công khai. Điểm đánh giá được tính lại. Thông báo cho đối tác.

### UC42 – Quản lý booking, khiếu nại, hoàn tiền
- **Actor:** A, S
- **Luồng chính:**
  1. Lọc booking theo đối tác, loại dịch vụ, trạng thái, thanh toán, khoảng ngày.
  2. Thao tác như đối tác (UC30).
  3. Xử lý khiếu nại: đang xử lý, đã giải quyết, từ chối.
  4. Duyệt hoặc từ chối hoàn tiền.
- **Hậu điều kiện:** Duyệt hoàn tiền thì đơn chuyển sang `Refunded` và hoa hồng bị `reversed`.

### UC43 – Hoa hồng và đối soát
- **Actor:** A
- **Luồng chính:** Xem hoa hồng theo đối tác; tạo kỳ đối soát; chuyển kỳ qua các bước nháp → xác nhận → đã trả; in chi tiết; xem bảng công nợ.
- **Ngoại lệ:** Kỳ không hợp lệ; kỳ không có booking nào hoàn thành mà chưa đối soát.
- **Hậu điều kiện:** Hoa hồng của các đơn trong kỳ chuyển sang `settled`; booking được gắn `settlementId`; thông báo cho đối tác.

### UC44 – CMS, cấu hình hệ thống, nhật ký, dữ liệu
- **Actor:** A
- **Luồng chính:**
  - Sửa CMS: hero, giới thiệu, liên hệ, footer, FAQ, gallery, SEO, banner, điểm đến, blog.
  - Cấu hình: phí dịch vụ, thuế, phụ thu trẻ em, hoa hồng mặc định, ngày lễ, mùa cao điểm, chính sách huỷ, phương thức thanh toán, bật hoặc tắt tính năng.
  - Xem nhật ký hệ thống, so sánh giá trị trước và sau.
  - Sao lưu, khôi phục hoặc reset dữ liệu.
- **Ngoại lệ:** File khôi phục sai cấu trúc thì bị từ chối (`validateBackup`).
- **Hậu điều kiện:** Thay đổi hiển thị ngay trên website. Mọi thay đổi đều ghi audit.
