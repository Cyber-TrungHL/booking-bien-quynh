# Kịch bản kiểm thử (44)

Các file kiểm thử:
- `src/services/pricing.test.ts`: unit test, Vitest.
- `src/services/booking.integration.test.ts`: integration test, Vitest + fake-indexeddb.
- `e2e/*.spec.ts`: Playwright, gồm `public`, `booking`, `roles`, `responsive`.

Lệnh chạy: `npm test` (Vitest); `npx playwright install chromium && npm run test:e2e` (Playwright).

Cột trạng thái:
- **Tự động**: có test trong repository.
- **Thủ công**: chưa có test tự động, cần kiểm tra bằng tay.

Đã chạy ngày 17/12/2026: **21/21 E2E đạt** (Chromium desktop + Pixel 7), **53/53 Vitest đạt**.

> Trên Windows, chạy `npm test` từ đường dẫn có ký tự ổ đĩa viết hoa (`D:\...`). Nếu terminal mở thư mục dạng `d:\...`, Vitest có thể nạp module hai lần và báo `Cannot read properties of undefined (reading 'config')` dù mã không lỗi.

| # | Kịch bản | Loại | File / test | Trạng thái |
| --- | --- | --- | --- | --- |
| 1 | Seed đủ số lượng yêu cầu | Integration | booking.integration › đủ số lượng yêu cầu | Tự động |
| 2 | Seed tất định (chạy lại cho kết quả giống nhau) | Integration | booking.integration › seed tất định | Tự động |
| 3 | Đăng nhập tài khoản demo | Integration | booking.integration › đăng nhập tài khoản demo | Tự động |
| 4 | Đăng nhập sai báo lỗi | E2E | roles.spec › đăng nhập sai báo lỗi | Tự động |
| 5 | Ưu tiên giá: lễ > cao điểm > cuối tuần > thường | Unit | pricing › ưu tiên giá | Tự động |
| 6 | Giá ghi đè theo ngày ưu tiên cao nhất | Unit | pricing › giá ghi đè | Tự động |
| 7 | Tổng tiền phòng = Σ giá từng đêm × số phòng | Unit | pricing › Tổng tiền phòng | Tự động |
| 8 | Tổng thanh toán gồm phí, thuế, giảm giá | Unit | pricing › Tổng thanh toán | Tự động |
| 9 | Giảm giá không vượt quá giá trị đơn | Unit | pricing › giảm giá không vượt | Tự động |
| 10 | Voucher hợp lệ, có giới hạn mức giảm | Unit | pricing › voucher hợp lệ | Tự động |
| 11 | Voucher hết hạn, chưa đủ tối thiểu, sai loại, hết lượt | Unit + Integration | pricing › voucher…; booking.integration › voucher hợp lệ và hết hạn | Tự động |
| 12 | Chính sách huỷ: sớm hoàn 100%, muộn theo tỷ lệ | Unit | pricing › huỷ sớm… | Tự động |
| 13 | Tính hoa hồng | Unit | pricing › tính hoa hồng | Tự động |
| 14 | Ngày không hợp lệ bị chặn | Integration | booking.integration › kiểm tra ngày không hợp lệ | Tự động |
| 15 | Vượt sức chứa bị chặn | Integration | booking.integration › vượt sức chứa bị chặn | Tự động |
| 16 | Đặt thành công, giảm tồn, chống bấm trùng, trả lại tồn khi huỷ | Integration | booking.integration › đặt thành công… | Tự động |
| 17 | Hết phòng thì từ chối đặt | Integration | booking.integration › phòng hết chỗ bị từ chối | Tự động |
| 18 | Thanh toán thành công / thất bại / hết hạn | Integration | booking.integration › thanh toán… | Tự động |
| 19 | Thanh toán một phần (30%) và đang chờ | Integration + E2E | bookingFlow.regression › Kết quả đơn…; booking-flow.spec | Tự động |
| 20 | Đối tác xác nhận → check-in (chặn khi chưa tới ngày) → check-out | Integration | booking.integration › đối tác xác nhận… | Tự động |
| 21 | Khách đánh giá sau khi hoàn thành; chặn đánh giá lần 2 | Integration | (cùng test #20) | Tự động |
| 22 | Hoa hồng phát sinh và tạo kỳ đối soát | Integration | (cùng test #20) | Tự động |
| 23 | Giá booking cũ không đổi khi đối tác đổi giá | Integration | booking.integration › giá booking lịch sử | Tự động |
| 24 | Đổi lịch được đối tác duyệt | Integration | booking.integration › đổi lịch được đối tác duyệt | Tự động |
| 25 | Duyệt đối tác, kiểm duyệt dịch vụ, ghi audit log | Integration | booking.integration › phê duyệt đối tác… | Tự động |
| 26 | CMS cập nhật được phản ánh khi đọc lại | Integration | booking.integration › CMS cập nhật… | Tự động |
| 27 | Sao lưu / khôi phục / reset dữ liệu | Integration | booking.integration › Export / Import / Reset | Tự động |
| 28 | Đặt phòng qua đủ 9 bước với thanh toán mô phỏng (UI) | E2E | booking.spec › khách đặt phòng qua 9 bước | Tự động – đạt |
| 29 | Form khách hàng báo lỗi khi bỏ trống | E2E | booking.spec › form khách hàng báo lỗi | Tự động – đạt |
| 30 | Thêm vào giỏ hàng | E2E | booking.spec › thêm vào giỏ hàng | Tự động – đạt |
| 31 | Trang bảo vệ: chưa đăng nhập bị chuyển về /login; khách không vào được /admin | E2E | roles.spec › chưa đăng nhập…, khách hàng không vào được trang quản trị | Tự động – đạt |
| 32 | Đối tác và admin vào được dashboard | E2E | roles.spec › đối tác…, quản trị viên… | Tự động – đạt |
| 33 | Các trang công khai và 404 hiển thị không lỗi | E2E | public.spec › trang chủ…, tìm kiếm…, các trang công khai…, 404… | Tự động – đạt |
| 34 | Responsive mobile: không tràn ngang, danh sách hiển thị | E2E | responsive.spec (project `mobile`, Pixel 7) | Tự động – đạt |
| 35 | Hai lượt cùng loại phòng không trùng đêm được đặt chung; trùng đêm bị chặn và không để lại dữ liệu | Integration | bookingFlow.regression › Tổng sức chứa… | Tự động |
| 36 | Giỏ nhiều mục cùng lịch tour vượt chỗ: thất bại toàn bộ; vừa khít thì đặt được | Integration | bookingFlow.regression › …lịch khởi hành tour… | Tự động |
| 37 | Giỏ nhiều mục cùng nhà hàng–ngày–khung giờ vượt chỗ bị chặn; khác khung giờ không cộng | Integration | bookingFlow.regression › …nhà hàng… | Tự động |
| 38 | Thất bại vì sức chứa không chiếm idempotency key; thử lại tạo đúng 1 lần | Integration | bookingFlow.regression › thất bại vì sức chứa… | Tự động |
| 39 | Sửa mục trong giỏ: vượt sức chứa bị từ chối kèm lý do; báo giá tour có ngày giờ thật | Integration + E2E | bookingFlow.regression › Chỉnh sửa mục trong giỏ; booking-flow.spec › giỏ hàng… | Tự động – đạt |
| 40 | Kết quả đơn đọc lại từ DB: đủ / cọc / chờ / thất bại / hết hạn / tại cơ sở; đã thanh toán ≠ đối tác xác nhận | Integration + Component | bookingFlow.regression › Kết quả đơn…; BookingSuccessPage.test | Tự động |
| 41 | Tra cứu đơn vãng lai bằng mã + email/SĐT; không gắn vào tài khoản trùng email | Integration + Component | bookingFlow.regression › Tra cứu đơn…; BookingSuccessPage.test | Tự động |
| 42 | Khách vãng lai đặt cọc: tải lại, mở tab mới vẫn đúng; trình duyệt khác phải xác minh; tra cứu mở lại được | E2E | booking-flow.spec › khách vãng lai đặt cọc… | Tự động – đạt |
| 43 | Đang chờ / thất bại giữ đúng sau khi tải lại, thanh toán lại được | E2E | booking-flow.spec › kết quả "Đang chờ xử lý"/"Thất bại"… | Tự động – đạt |
| 44 | Liên hệ báo đúng là chỉ lưu trên trình duyệt; lối vào Tra cứu đơn ở footer; mobile không tràn ngang | E2E | booking-flow.spec, responsive.spec | Tự động – đạt |

## Kiểm tra thủ công nên làm thêm

- Bật "Giảm chuyển động" (hệ điều hành hoặc tuỳ chọn ở footer): Lenis, pin và parallax phải tắt, nội dung vẫn đầy đủ.
- Bàn phím: tab qua menu, dialog, stepper; dialog bẫy focus và đóng được bằng Esc.
- Lịch tồn phòng của đối tác: đóng bán hoặc khoá phòng xong, trang chi tiết lưu trú phải hiển thị hết phòng.
- In phiếu xác nhận từ trang kết quả và từ drawer booking.
- Khôi phục từ file JSON sai cấu trúc phải bị từ chối.
