# Quy tắc nghiệp vụ

Nguồn: `src/services/*`. Các giá trị mặc định nằm trong `src/data/defaults.ts` và Admin có thể chỉnh trong **Cấu hình**.

## 1. Giá phòng

### Độ ưu tiên giá từng đêm (`nightlyPrice`)
1. **Giá ghi đè theo ngày**: `roomInventory.priceOverride` do đối tác đặt trên lịch.
2. **Ngày lễ**: ngày nằm trong `settings.holidays`, hoặc có `roomRate` loại `holiday` hiệu lực. Áp `holidayPrice`.
3. **Cao điểm**: có `roomRate` loại `peak`, hoặc ngày nằm trong `settings.peakSeasons` (mặc định 01/06–20/08). Áp `peakPrice`.
4. **Cuối tuần**: đêm thứ Sáu và thứ Bảy. Áp `weekendPrice`.
5. **Giá thường**: áp `basePrice`.

### Công thức (`buildBreakdown`)
```
tiền phòng  = Σ giá từng đêm × số phòng
phụ phí     = phí trẻ em (extraChildFee, mặc định 80.000₫) × trẻ em × số đêm   (chỉ khi loại phòng có ăn sáng)
dịch vụ bổ sung: per_booking = giá × SL; per_night = giá × SL × số đêm; per_person = giá × SL × số khách
base        = tiền phòng + dịch vụ (nhà hàng/tour) + dịch vụ bổ sung + phụ phí
giảm giá    = min(giảm giá, base)
phí DV      = round((base − giảm giá) × serviceFeeRate)        mặc định 3%
thuế        = round((base − giảm giá + phí DV) × taxRate)     mặc định 8%
tổng        = base − giảm giá + phí DV + thuế
```
- Mỗi booking lưu **snapshot giá** (`price`, kèm giá từng đêm) và snapshot dịch vụ (`serviceSnapshot`). Khi đối tác đổi giá sau này, các đơn đã đặt không bị ảnh hưởng.

## 2. Kiểm tra khi đặt (`validateCartItem`)

| Loại | Quy tắc |
| --- | --- |
| Lưu trú | Phải có ngày; nhận phòng không ở quá khứ; trả phòng sau ngày nhận; tối đa 30 đêm; ≥ 1 phòng; ≥ 1 người lớn; không vượt `maxAdults`/`maxChildren` × số phòng; cơ sở và loại phòng đang hoạt động và đã duyệt; đủ phòng trống **mọi đêm** |
| Nhà hàng | Đang hoạt động và đã duyệt; ngày không ở quá khứ; khung giờ nằm trong giờ mở cửa; 1–30 khách; tổng khách trong khung giờ không vượt sức chứa (tổng số ghế các bàn); món đặt trước không hết hàng |
| Tour | Đang hoạt động và đã duyệt; lịch khởi hành `open`, chưa qua; ≥ 1 người lớn; không vượt số chỗ còn lại |

Trong giỏ có nhiều mục cùng loại phòng: tổng số phòng yêu cầu phải ≤ số phòng trống.

## 3. Tồn phòng / chỗ

- Tồn được **tính động**, không trừ cứng vào bảng. Booking chỉ giữ chỗ khi ở `HOLDING_STATUSES = Pending, Confirmed, CheckedIn`.
- Khi huỷ, bị từ chối hoặc khách không đến, chỗ **tự được trả lại**.
- Sức chứa mỗi ngày của một loại phòng = số phòng không ở trạng thái bảo trì hoặc ngừng + điều chỉnh − số phòng bị khoá. Nếu `stopSell` thì sức chứa bằng 0.
- Còn trống = sức chứa − số phòng đã giữ.

## 4. Tạo đơn (`createBookings`)

- Có **idempotency key**: nếu key đã tồn tại thì trả về đơn cũ (`duplicated: true`) thay vì tạo đơn mới. Cơ chế này chống bấm thanh toán nhiều lần.
- Toàn bộ chạy trong một transaction: kiểm tra lại mọi mục, tính giá, áp voucher, tạo `bookings`, `bookingItems`, `bookingHistory`, tăng lượt dùng voucher, gửi thông báo cho đối tác.
- Mỗi dịch vụ trong giỏ thành một booking riêng, mã dạng `BQ-XXXXXX`. Các booking cùng lần đặt chung một `groupCode`.

## 5. Voucher (`evaluateCoupon`, `applyCouponToQuotes`)

- Điều kiện:
  - Đang bật.
  - Trong khoảng `startDate`–`endDate`.
  - `usedCount < usageLimit`.
  - Đúng loại dịch vụ (`appliesTo`).
  - Đúng đối tác nếu là voucher của đối tác.
  - Đạt `minOrder`.
- Cách tính: `percent` lấy theo % và bị chặn bởi `maxDiscount`; `amount` là số tiền cố định. Mức giảm không vượt quá giá trị đơn.
- Với giỏ nhiều mục, mức giảm được **phân bổ theo tỷ lệ** giá trị các mục đủ điều kiện. Mỗi lần đặt chỉ dùng 1 mã.

## 6. Trạng thái booking

Trạng thái booking và trạng thái thanh toán (`PaymentStatus`: Unpaid, PartiallyPaid, Paid, RefundPending, Refunded) **độc lập** với nhau.

```
Pending    → Confirmed | Rejected | Cancelled
Confirmed  → CheckedIn | Completed | Cancelled | NoShow
CheckedIn  → CheckedOut
CheckedOut → Completed
Completed, Cancelled, Rejected, NoShow: trạng thái cuối
```
- `CheckedIn` và `CheckedOut` chỉ áp dụng cho lưu trú. Lưu trú không được đi thẳng từ `Confirmed` sang `Completed`. Nhà hàng và tour đi thẳng `Confirmed → Completed`.
- Không check-in được trước ngày nhận phòng.
- Từ chối bắt buộc có lý do. Nếu khách đã trả tiền thì tạo yêu cầu hoàn tiền.
- Đối tác chỉ thao tác được trên booking của mình.
- Mỗi lần chuyển trạng thái ghi `bookingHistory`, gửi thông báo cho khách và ghi audit log.

## 7. Thanh toán mô phỏng (`processPayment`)

| Kịch bản | Hành vi |
| --- | --- |
| `success` | Thu toàn bộ số còn nợ, đơn chuyển sang `Paid` |
| `partial` | Thu 30% số còn nợ, đơn chuyển sang `PartiallyPaid` |
| `pending` | Ghi giao dịch `pending`, đơn giữ nguyên trạng thái |
| `failed` | Ghi giao dịch `failed`, đơn giữ nguyên `Unpaid` |
| `expired` | Ghi giao dịch `expired`. Nếu đơn `Pending` và chưa trả gì thì **tự huỷ** |
| `pay_at_property` | Không thu, chỉ lưu phương thức |

- Mọi giao dịch có `isSimulated: true` và mã tham chiếu `SIM-…`.
- Đối tác có thể **ghi nhận thanh toán** tại quầy (`recordPayment`), nhưng không được vượt số còn phải thu.

## 8. Huỷ và hoàn tiền

| Chính sách | Huỷ miễn phí nếu còn ≥ | Sau mốc đó hoàn |
| --- | --- | --- |
| Linh hoạt | 1 ngày | 50% |
| Vừa phải | 5 ngày | 30% |
| Nghiêm ngặt | 14 ngày | 0% |
| Không hoàn tiền | – | 0% |

- Khách chỉ huỷ được đơn `Pending` hoặc `Confirmed` và chưa qua ngày sử dụng. Số tiền hoàn được tính trên **số tiền đã trả**; khách xem trước được (`previewCancellation`).
- Khi đối tác hoặc admin huỷ đơn, khách được hoàn 100% số đã trả.
- Hoàn tiền tạo `refunds` ở trạng thái `pending`, đơn chuyển sang `RefundPending`. Admin duyệt thì đơn thành `Refunded` và hoa hồng của đơn bị `reversed`. Admin từ chối thì trạng thái thanh toán trở lại như trước.

## 9. Đổi lịch

- Khách gửi yêu cầu khi đơn đang `Pending` hoặc `Confirmed`. Mỗi đơn chỉ có 1 yêu cầu đang chờ. Ngày mới không ở quá khứ, phải có lý do.
- Đối tác duyệt thì hệ thống kiểm tra lại chỗ trống cho lịch mới:
  - Lưu trú: kiểm tra phòng trống (không tính chính đơn này) và tính lại tiền phòng theo ngày mới, giữ nguyên giảm giá.
  - Nhà hàng: kiểm tra sức chứa của khung giờ mới.
  - Tour: phải có lịch khởi hành mở vào ngày mới.

## 10. Đánh giá

- Chỉ chủ đơn đánh giá được, khi đơn đã `CheckedOut` hoặc `Completed`. Mỗi đơn 1 lần.
- Điểm 1–5, nội dung tối thiểu 10 ký tự.
- Điểm trung bình được tính lại sau mỗi đánh giá mới và mỗi lần admin ẩn hoặc hiện đánh giá. Đánh giá bị ẩn không được tính.
- Đối tác phản hồi được đánh giá. Đánh giá có thể bị báo cáo vi phạm.

## 11. Hoa hồng và đối soát

- Hoa hồng phát sinh (`accrued`) khi đơn chuyển sang `CheckedOut` hoặc `Completed`: `round(tổng đơn × tỷ lệ hoa hồng của đối tác)`, mặc định 12%. Admin chỉnh được tỷ lệ trong khoảng 0–50%.
- Doanh thu thực chỉ tính đơn `CheckedOut` hoặc `Completed`. Doanh thu gộp tính mọi đơn trừ `Cancelled` và `Rejected`.
- Tạo kỳ đối soát: gom các đơn hoàn thành chưa đối soát có ngày kết thúc nằm trong kỳ.
  - `netPayable = gross − commission − refund`.
  - Hoa hồng của các đơn này chuyển sang `settled`.
- Trạng thái kỳ đối soát: `draft → confirmed → paid`. Mỗi bước đều thông báo cho đối tác.

## 12. Đối tác và kiểm duyệt

- Đối tác mới đăng ký ở trạng thái `pending`. Admin có thể duyệt, từ chối (bắt buộc lý do), tạm khoá hoặc mở lại. Đối tác bị tạm khoá không đăng nhập được.
- Dịch vụ (lưu trú, nhà hàng, tour) có trạng thái kiểm duyệt `draft | pending | approved | rejected | hidden`. Chỉ dịch vụ `approved` và `active` mới hiển thị công khai và nhận đặt.
- Dịch vụ chính không bị xoá cứng mà chuyển sang `inactive`, để giữ lịch sử booking.
- Slug và mã voucher là duy nhất.
- Admin không tự khoá hay tự đổi quyền của chính mình được.

## 13. Phân quyền

| Vai trò | Quyền |
| --- | --- |
| guest | Xem, thêm vào giỏ, đặt với tư cách khách |
| customer | `booking:create`, `booking:view:own`, `review:create` |
| partner | `booking:manage:partner`, `property/restaurant/tour/promotion:manage`, `review:reply`, `finance:view:partner` |
| staff | `booking:manage:all`, `service:moderate`, `review:moderate`, `audit:view` |
| admin | Tất cả quyền, gồm `user:manage`, `partner:approve`, `finance:manage`, `cms:manage`, `settings:manage`, `data:backup` |

Ngoài quyền theo vai trò, service còn kiểm tra **quyền sở hữu**: đối tác chỉ sửa dịch vụ và booking của mình, khách chỉ thao tác trên đơn của mình.
