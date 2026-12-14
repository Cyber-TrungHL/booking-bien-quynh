# Mô hình dữ liệu

- Kiểu dữ liệu định nghĩa ở `src/types/models.ts`; schema Dexie ở `src/database/db.ts`. CSDL IndexedDB có tên `quynh-beach-booking`, version 1, 38 bảng.
- Các thực thể kế thừa `BaseEntity { id, createdAt, updatedAt, createdBy? }`. Ngày lưu dạng `yyyy-MM-dd`, thời điểm lưu dạng ISO 8601.
- Ký hiệu index Dexie:
  - `&`: unique.
  - `[a+b]`: index ghép.

## Bảng và index

### Tài khoản và đối tác
| Bảng | Index | Trường chính |
| --- | --- | --- |
| `users` | `id, &email, role, status, partnerId` | email, passwordHash (SHA-256 demo), fullName, phone, role, status, partnerId, lastLoginAt |
| `customers` | `id, userId, email` | userId → users, city, loyaltyPoints |
| `partners` | `id, ownerUserId, status` | businessName, taxCode, serviceKinds[], status, commissionRate (0..1), rejectReason, bankInfoMasked |

### Lưu trú
| Bảng | Index | Trường chính |
| --- | --- | --- |
| `amenities` | `id, code` | code, name, icon, group |
| `properties` | `id, &slug, partnerId, type, status, moderation, featured` | name, type, stars, address, area, location{lat,lng,approximate}, amenityCodes[], giờ check-in/out, cancellationPolicy, ratingAvg/Count, cover |
| `propertyImages` | `id, propertyId` | image, sortOrder, moderation |
| `roomTypes` | `id, propertyId, partnerId` | maxAdults, maxChildren, basePrice, weekendPrice, holidayPrice, peakPrice, breakfastIncluded |
| `rooms` | `id, propertyId, roomTypeId, status` | code, floor, status (available/occupied/cleaning/maintenance/inactive) |
| `roomInventory` | `id, roomTypeId, propertyId, date, [roomTypeId+date]` | blocked, adjustment, stopSell, priceOverride (ghi đè theo ngày) |
| `roomRates` | `id, propertyId, roomTypeId` | kind (peak/holiday), startDate, endDate, active; roomTypeId null = cả cơ sở |
| `addons` | `id, propertyId` | price, unit (per_booking/per_night/per_person); propertyId null = dùng chung |

### Nhà hàng và tour
| Bảng | Index | Trường chính |
| --- | --- | --- |
| `restaurants` | `id, &slug, partnerId, status, moderation` | cuisine, giờ mở cửa, deposit, location, rating |
| `restaurantTables` | `id, restaurantId` | code, seats, zone, status |
| `menuCategories` | `id, restaurantId` | name, sortOrder |
| `menuItems` | `id, restaurantId, categoryId` | price, unit, isLocalSpecialty, soldOut |
| `tours` | `id, &slug, partnerId, kind, category, status, moderation` | kind (tour/experience), durationHours, maxGuests, priceAdult, priceChild, includes[], cancellationPolicy |
| `tourSchedules` | `id, tourId, date` | startTime, capacity, guideName, status (open/closed/cancelled/completed) |

### Đặt dịch vụ và tài chính
| Bảng | Index | Trường chính |
| --- | --- | --- |
| `bookings` | `id, &code, groupCode, idempotencyKey, kind, userId, partnerId, serviceId, status, paymentStatus, startDate, createdAt, settlementId` | serviceSnapshot, startDate/endDate/time, adults, children, guest{}, status, paymentStatus, paymentMethod, price (PriceBreakdown snapshot), paidAmount, couponCode, changeRequest{}, reviewed, internalNote |
| `bookingItems` | `id, bookingId, refId` | type (room/addon/menu/table/tour_ticket), name & unitPrice snapshot, quantity, nights, amount |
| `bookingHistory` | `id, bookingId, createdAt` | fromStatus, toStatus, paymentStatus, actorId, actorName, note |
| `payments` | `id, bookingId, createdAt` | method, amount, status (success/failed/pending/expired), reference, isSimulated |
| `refunds` | `id, bookingId, status` | amount, reason, status (pending/completed/rejected), processedBy |
| `complaints` | `id, bookingId, userId, status` | subject, content, status, resolution |
| `coupons` | `id, &code, partnerId, active` | discountType, value, maxDiscount, minOrder, startDate, endDate, usageLimit, usedCount, appliesTo[] |
| `commissions` | `id, bookingId, partnerId, settlementId, status` | bookingTotal, rate, amount, status (accrued/settled/reversed) |
| `settlements` | `id, partnerId, status, periodStart` | periodEnd, bookingIds[], grossAmount, commissionAmount, refundAmount, netPayable, status (draft/confirmed/paid) |

### Đánh giá, tiện ích khách, nội dung, hệ thống
| Bảng | Index | Trường chính |
| --- | --- | --- |
| `reviews` | `id, bookingId, userId, serviceId, partnerId, status, createdAt` | serviceKind, rating 1..5, title, content, status (published/reported/hidden) |
| `reviewReplies` | `id, reviewId, partnerId` | content |
| `favorites` | `id, userId, [userId+refId], refId` | kind (stay/restaurant/tour/destination) |
| `tripPlans` | `id, userId` | template, days, travelers, items[] (day, kind, refId, time, estimatedCost) |
| `notifications` | `id, userId, audience, partnerId, read, createdAt` | title, message, link, type |
| `destinations` | `id, &slug, category, featured` | highlights[], bestTime, location, needsVerification, status |
| `blogPosts` | `id, &slug, category, status, publishedAt` | content (markdown đơn giản), tags[], readMinutes |
| `banners` | `id, placement, active` | placement (home_hero/home_cta/promo_strip), cta, image, sortOrder |
| `settings` | `id` | bản ghi `system` (SystemSetting) |
| `cms` | `id` | key (hero/about/contact/footer/faq/gallery) → value JSON |
| `auditLogs` | `id, createdAt, actorId, entity, action` | actorName, actorRole, before, after, note |
| `meta` | `key` | seedVersion… |

## Quan hệ chính

```
users 1─1 customers                users n─1 partners (partnerId)
partners 1─n properties 1─n roomTypes 1─n rooms
                      roomTypes 1─n roomInventory (theo ngày) · properties 1─n roomRates, propertyImages, addons
partners 1─n restaurants 1─n restaurantTables, menuCategories 1─n menuItems
partners 1─n tours 1─n tourSchedules
bookings n─1 users, n─1 partners, n─1 dịch vụ (serviceId theo kind)
bookings 1─n bookingItems, bookingHistory, payments, refunds, complaints
bookings 1─1 commissions;  settlements 1─n commissions / bookings (settlementId)
bookings 1─1 reviews 1─n reviewReplies
```

`bookings.serviceId` là khoá đa hình: trỏ tới `properties`, `restaurants` hoặc `tours` tuỳ theo `kind`. `bookingItems.refId` cũng đa hình theo `type`.

## Ánh xạ SQL Server

Gợi ý cho giai đoạn backend:
- Khoá chính dùng `NVARCHAR(40)` để giữ nguyên id hiện tại, hoặc chuyển sang `UNIQUEIDENTIFIER` hay `BIGINT IDENTITY`.
- Chuỗi tiếng Việt dùng `NVARCHAR`.

| Kiểu frontend | T-SQL |
| --- | --- |
| ID | `NVARCHAR(40)` PK |
| ISODate | `DATE` |
| ISODateTime | `DATETIME2(3)` (lưu UTC) |
| Tiền VND | `DECIMAL(18,0)` |
| Tỷ lệ (0..1) | `DECIMAL(5,4)` |
| boolean | `BIT` |
| Mảng / object nhỏ (amenityCodes, includes, serviceSnapshot, price.nightly, CMS value, audit before/after) | `NVARCHAR(MAX)` chứa JSON và `CHECK (ISJSON(col)=1)`, hoặc tách thành bảng con |
| Union string (status…) | `NVARCHAR(20)` + `CHECK (col IN (...))` |

### Ràng buộc quan trọng
```sql
ALTER TABLE Users      ADD CONSTRAINT UQ_Users_Email UNIQUE (Email);
ALTER TABLE Properties ADD CONSTRAINT UQ_Properties_Slug UNIQUE (Slug);   -- tương tự Restaurants, Tours, Destinations, BlogPosts
ALTER TABLE Coupons    ADD CONSTRAINT UQ_Coupons_Code UNIQUE (Code);
ALTER TABLE Bookings   ADD CONSTRAINT UQ_Bookings_Code UNIQUE (Code);
-- Idempotency: 1 key sinh ra nhiều booking (một lần đặt giỏ nhiều mục) → tách bảng riêng
CREATE TABLE IdempotencyKeys (
  [Key] NVARCHAR(64) PRIMARY KEY, GroupCode NVARCHAR(20) NOT NULL, CreatedAt DATETIME2(3) NOT NULL);
ALTER TABLE RoomInventory ADD CONSTRAINT UQ_RoomInventory_Type_Date UNIQUE (RoomTypeId, [Date]);
ALTER TABLE Favorites     ADD CONSTRAINT UQ_Favorites_User_Ref UNIQUE (UserId, RefId);
ALTER TABLE Reviews       ADD CONSTRAINT UQ_Reviews_Booking UNIQUE (BookingId) -- dùng filtered index WHERE BookingId IS NOT NULL
ALTER TABLE Commissions   ADD CONSTRAINT UQ_Commissions_Booking UNIQUE (BookingId);
ALTER TABLE Reviews       ADD CONSTRAINT CK_Reviews_Rating CHECK (Rating BETWEEN 1 AND 5);
ALTER TABLE Bookings      ADD CONSTRAINT CK_Bookings_Dates CHECK (EndDate >= StartDate);
```

### Khoá ngoại
- `Customers.UserId → Users`; `Users.PartnerId → Partners`.
- `Properties/Restaurants/Tours.PartnerId → Partners`.
- `RoomTypes.PropertyId → Properties`; `Rooms.RoomTypeId → RoomTypes`; `RoomInventory.RoomTypeId → RoomTypes`.
- `MenuItems.CategoryId → MenuCategories`; `TourSchedules.TourId → Tours`.
- `Bookings.UserId → Users`, `Bookings.PartnerId → Partners`, `Bookings.SettlementId → Settlements`.
- `BookingItems/BookingHistory/Payments/Refunds/Complaints.BookingId → Bookings`.
- `Commissions.BookingId → Bookings`, `Commissions.SettlementId → Settlements`.
- `Reviews.BookingId → Bookings`; `ReviewReplies.ReviewId → Reviews`.

Cột `Bookings.ServiceId` là khoá đa hình, có hai cách xử lý:
- Giữ nguyên cột và kiểm tra ở tầng ứng dụng.
- Tách thành 3 cột nullable `PropertyId`, `RestaurantId`, `TourId` kèm `CHECK` đúng một cột có giá trị.

### Index đề xuất
- `Bookings(PartnerId, Status, StartDate)`.
- `Bookings(UserId, CreatedAt DESC)`.
- `Bookings(ServiceId, Status) INCLUDE (StartDate, EndDate)`: phục vụ tính tồn.
- `Payments(BookingId)`.
- `Notifications(Audience, UserId, IsRead)`.
- `AuditLogs(CreatedAt DESC)`.

### Tồn phòng trên server
Tạo booking trong transaction `SERIALIZABLE`, hoặc khoá `UPDLOCK, HOLDLOCK` trên các dòng `RoomInventory` và booking đang giữ chỗ của loại phòng trong khoảng ngày cần đặt. Sau đó tính lại số phòng trống như `inventoryService.roomTypeAvailability` rồi mới chèn booking. Cách này chặn tình trạng bán quá số phòng khi nhiều người đặt cùng lúc.
