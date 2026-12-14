/**
 * DATA MODEL – BOOKING BIỂN QUỲNH
 * Toàn bộ entity dùng chung cho 3 phân hệ (Khách – Đối tác – Quản trị).
 * Thiết kế để có thể ánh xạ 1-1 sang bảng SQL Server ở giai đoạn backend.
 * - id: string (UUID/slug ổn định) => NVARCHAR(64) PRIMARY KEY
 * - Ngày giờ: ISO 8601 string => DATETIME2
 * - Ngày lưu trú: 'yyyy-MM-dd' => DATE
 * - Tiền: number (VND, số nguyên) => BIGINT / DECIMAL(18,0)
 */

export type ID = string;
export type ISODate = string; // yyyy-MM-dd
export type ISODateTime = string; // ISO 8601

export interface BaseEntity {
  id: ID;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
  createdBy?: ID | null;
}

/* ============================ AUTH ============================ */
export type RoleCode = 'guest' | 'customer' | 'partner' | 'admin' | 'staff';

export type PermissionCode =
  | 'booking:create'
  | 'booking:view:own'
  | 'booking:manage:partner'
  | 'booking:manage:all'
  | 'property:manage'
  | 'restaurant:manage'
  | 'tour:manage'
  | 'promotion:manage'
  | 'review:create'
  | 'review:reply'
  | 'review:moderate'
  | 'user:manage'
  | 'partner:approve'
  | 'service:moderate'
  | 'finance:view:partner'
  | 'finance:manage'
  | 'cms:manage'
  | 'settings:manage'
  | 'audit:view'
  | 'data:backup';

export interface Permission {
  code: PermissionCode;
  name: string;
  group: string;
}

export interface Role {
  id: RoleCode;
  name: string;
  description: string;
  permissions: PermissionCode[];
}

export type UserStatus = 'active' | 'locked';

export interface User extends BaseEntity {
  email: string;
  /** Băm SHA-256 phía client – CHỈ DÙNG CHO DEMO, không phải bảo mật thực tế. */
  passwordHash: string;
  fullName: string;
  phone: string;
  role: RoleCode;
  status: UserStatus;
  avatarSeed: number;
  partnerId?: ID | null;
  lastLoginAt?: ISODateTime | null;
  isDemo: boolean;
}

export interface Customer extends BaseEntity {
  userId: ID;
  fullName: string;
  email: string;
  phone: string;
  city: string;
  loyaltyPoints: number;
  status: 'active' | 'inactive';
}

export type PartnerStatus = 'pending' | 'approved' | 'rejected' | 'suspended';
export type ServiceKind = 'stay' | 'restaurant' | 'tour';

export interface Partner extends BaseEntity {
  ownerUserId: ID | null;
  businessName: string;
  contactName: string;
  email: string;
  phone: string;
  address: string;
  taxCode: string;
  serviceKinds: ServiceKind[];
  status: PartnerStatus;
  commissionRate: number; // 0..1
  rejectReason?: string | null;
  description: string;
  bankInfoMasked: string;
}

/* ========================= COMMON ========================= */
export type ModerationStatus = 'draft' | 'pending' | 'approved' | 'rejected' | 'hidden';
export type CancellationPolicy = 'flexible' | 'moderate' | 'strict' | 'non_refundable';

export interface GeoPoint {
  lat: number;
  lng: number;
  /** true = toạ độ minh hoạ dùng cho demo, không phải vị trí doanh nghiệp thật */
  approximate: boolean;
}

/** Ảnh minh hoạ tạo bằng SVG (scene + seed) hoặc URL ảnh thật do CMS/đối tác cung cấp. */
export interface ImageRef {
  scene: SceneKind;
  seed: number;
  url?: string | null;
  alt: string;
  credit?: string;
}

export type SceneKind =
  | 'sunrise'
  | 'sunset'
  | 'beach'
  | 'village'
  | 'boats'
  | 'seafood'
  | 'room'
  | 'pool'
  | 'villa'
  | 'aerial'
  | 'night'
  | 'market'
  | 'camping'
  | 'food'
  | 'lagoon';

/* ========================= STAY ========================= */
export type PropertyType = 'hotel' | 'homestay' | 'resort' | 'villa' | 'guesthouse' | 'apartment';

export interface Amenity {
  id: ID;
  code: string;
  name: string;
  icon: string;
  group: 'general' | 'room' | 'outdoor' | 'service';
}

export interface Property extends BaseEntity {
  partnerId: ID;
  slug: string;
  name: string;
  type: PropertyType;
  stars: number;
  shortDescription: string;
  description: string;
  address: string;
  area: string;
  location: GeoPoint;
  distanceToBeachM: number;
  seaView: boolean;
  amenityCodes: string[];
  checkInTime: string;
  checkOutTime: string;
  childPolicy: string;
  cancellationPolicy: CancellationPolicy;
  phone: string;
  email: string;
  status: 'active' | 'inactive';
  moderation: ModerationStatus;
  featured: boolean;
  ratingAvg: number;
  ratingCount: number;
  cover: ImageRef;
  isDemo: true;
}

export interface PropertyImage extends BaseEntity {
  propertyId: ID;
  image: ImageRef;
  sortOrder: number;
  moderation: ModerationStatus;
}

export interface RoomType extends BaseEntity {
  propertyId: ID;
  partnerId: ID;
  name: string;
  description: string;
  maxAdults: number;
  maxChildren: number;
  areaM2: number;
  bedType: string;
  amenityCodes: string[];
  basePrice: number;
  weekendPrice: number;
  holidayPrice: number;
  peakPrice: number;
  breakfastIncluded: boolean;
  status: 'active' | 'inactive';
  image: ImageRef;
}

export type RoomStatus = 'available' | 'occupied' | 'cleaning' | 'maintenance' | 'inactive';

export interface Room extends BaseEntity {
  propertyId: ID;
  roomTypeId: ID;
  code: string;
  floor: number;
  status: RoomStatus;
  note?: string;
}

/** Ghi đè tồn/giá theo ngày cho 1 loại phòng (đóng bán, chặn bảo trì, điều chỉnh). */
export interface RoomInventory extends BaseEntity {
  roomTypeId: ID;
  propertyId: ID;
  date: ISODate;
  /** Số phòng bị khoá thêm (bảo trì / giữ chỗ ngoài hệ thống). */
  blocked: number;
  /** Điều chỉnh tồn (+/-) so với số phòng vật lý khả dụng. */
  adjustment: number;
  stopSell: boolean;
  priceOverride?: number | null;
  note?: string;
}

/** Bảng giá theo mùa / giai đoạn (mùa cao điểm, ngày lễ). */
export interface RoomRate extends BaseEntity {
  roomTypeId: ID | null; // null = áp dụng cho toàn bộ loại phòng của property
  propertyId: ID;
  name: string;
  kind: 'peak' | 'holiday';
  startDate: ISODate;
  endDate: ISODate;
  active: boolean;
}

export interface AddonService extends BaseEntity {
  propertyId: ID | null; // null = dịch vụ dùng chung nền tảng
  name: string;
  description: string;
  price: number;
  unit: 'per_booking' | 'per_night' | 'per_person';
  icon: string;
  active: boolean;
}

/* ========================= RESTAURANT ========================= */
export interface Restaurant extends BaseEntity {
  partnerId: ID;
  slug: string;
  name: string;
  cuisine: string;
  shortDescription: string;
  description: string;
  address: string;
  location: GeoPoint;
  openTime: string;
  closeTime: string;
  priceFrom: number;
  priceTo: number;
  depositPerGuest: number;
  phone: string;
  status: 'active' | 'inactive';
  moderation: ModerationStatus;
  featured: boolean;
  ratingAvg: number;
  ratingCount: number;
  cover: ImageRef;
  isDemo: true;
}

export interface RestaurantTable extends BaseEntity {
  restaurantId: ID;
  code: string;
  seats: number;
  zone: string;
  status: 'available' | 'reserved' | 'occupied' | 'inactive';
}

export interface MenuCategory extends BaseEntity {
  restaurantId: ID;
  name: string;
  sortOrder: number;
}

export interface MenuItem extends BaseEntity {
  restaurantId: ID;
  categoryId: ID;
  name: string;
  description: string;
  price: number;
  unit: string;
  isLocalSpecialty: boolean;
  soldOut: boolean;
  image: ImageRef;
}

/* ========================= TOUR / EXPERIENCE ========================= */
export type ExperienceCategory =
  | 'swimming'
  | 'sunrise'
  | 'fishing_village'
  | 'fishing_with_locals'
  | 'angling'
  | 'seafood'
  | 'camping'
  | 'bbq'
  | 'photography'
  | 'local_tour'
  | 'vehicle_rental'
  | 'transfer';

export interface Tour extends BaseEntity {
  partnerId: ID;
  slug: string;
  name: string;
  kind: 'tour' | 'experience';
  category: ExperienceCategory;
  shortDescription: string;
  description: string;
  durationHours: number;
  maxGuests: number;
  priceAdult: number;
  priceChild: number;
  meetingPoint: string;
  conditions: string;
  includes: string[];
  cancellationPolicy: CancellationPolicy;
  guideName: string;
  location: GeoPoint;
  status: 'active' | 'inactive';
  moderation: ModerationStatus;
  featured: boolean;
  ratingAvg: number;
  ratingCount: number;
  cover: ImageRef;
  isDemo: true;
}

export interface TourSchedule extends BaseEntity {
  tourId: ID;
  date: ISODate;
  startTime: string;
  capacity: number;
  guideName: string;
  status: 'open' | 'closed' | 'cancelled' | 'completed';
}

/** Experience = Tour có kind 'experience' (dùng chung bảng để tránh trùng logic). */
export type Experience = Tour & { kind: 'experience' };

/* ========================= BOOKING ========================= */
export type BookingStatus =
  | 'Pending'
  | 'Confirmed'
  | 'CheckedIn'
  | 'CheckedOut'
  | 'Completed'
  | 'Cancelled'
  | 'Rejected'
  | 'NoShow';

export type PaymentStatus = 'Unpaid' | 'PartiallyPaid' | 'Paid' | 'RefundPending' | 'Refunded';

export type PaymentMethod = 'pay_at_property' | 'bank_transfer' | 'vietqr' | 'ewallet' | 'card';

export interface PriceBreakdown {
  roomSubtotal: number;
  serviceSubtotal: number; // tour/restaurant/menu
  addonSubtotal: number;
  surcharge: number;
  serviceFee: number;
  tax: number;
  discount: number;
  total: number;
  /** Chi tiết giá từng đêm (snapshot) */
  nightly?: { date: ISODate; price: number; label: string }[];
  serviceFeeRate: number;
  taxRate: number;
}

export interface BookingGuest {
  fullName: string;
  email: string;
  phone: string;
  note?: string;
}

export interface ChangeRequest {
  newStartDate: ISODate;
  newEndDate: ISODate;
  newTime?: string;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  requestedAt: ISODateTime;
  resolvedAt?: ISODateTime | null;
  resolveNote?: string | null;
}

export interface Booking extends BaseEntity {
  code: string;
  groupCode: string;
  idempotencyKey: string;
  kind: ServiceKind;
  customerId: ID | null;
  userId: ID | null;
  partnerId: ID;
  serviceId: ID; // propertyId | restaurantId | tourId
  /** Snapshot thông tin dịch vụ tại thời điểm đặt */
  serviceSnapshot: { name: string; slug: string; address: string; type: string; cancellationPolicy: CancellationPolicy };
  startDate: ISODate; // check-in / ngày đến / ngày khởi hành
  endDate: ISODate; // check-out (stay) hoặc = startDate
  time?: string | null; // giờ đến (nhà hàng) / giờ khởi hành (tour)
  adults: number;
  children: number;
  guest: BookingGuest;
  status: BookingStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethod;
  price: PriceBreakdown;
  paidAmount: number;
  couponCode?: string | null;
  specialRequest?: string;
  internalNote?: string;
  rejectReason?: string | null;
  cancelReason?: string | null;
  changeRequest?: ChangeRequest | null;
  reviewed: boolean;
  settlementId?: ID | null;
  isDemo: boolean;
}

export type BookingItemType = 'room' | 'addon' | 'menu' | 'table' | 'tour_ticket';

export interface BookingItem extends BaseEntity {
  bookingId: ID;
  type: BookingItemType;
  refId: ID; // roomTypeId / addonId / menuItemId / tourScheduleId
  name: string; // snapshot
  quantity: number;
  unitPrice: number; // snapshot
  nights: number;
  amount: number;
}

export interface BookingStatusHistory extends BaseEntity {
  bookingId: ID;
  fromStatus: BookingStatus | null;
  toStatus: BookingStatus;
  paymentStatus?: PaymentStatus;
  actorId: ID | null;
  actorName: string;
  note?: string;
}

export interface Payment extends BaseEntity {
  bookingId: ID;
  method: PaymentMethod;
  amount: number;
  status: 'success' | 'failed' | 'pending' | 'expired';
  reference: string;
  isSimulated: true;
  note?: string;
}

export interface Refund extends BaseEntity {
  bookingId: ID;
  amount: number;
  reason: string;
  status: 'pending' | 'completed' | 'rejected';
  processedBy?: ID | null;
  isSimulated: true;
}

export interface Complaint extends BaseEntity {
  bookingId: ID;
  userId: ID | null;
  subject: string;
  content: string;
  status: 'open' | 'in_progress' | 'resolved' | 'rejected';
  resolution?: string | null;
}

/* ========================= PROMOTION ========================= */
export interface Coupon extends BaseEntity {
  code: string;
  name: string;
  partnerId: ID | null; // null = voucher toàn nền tảng
  discountType: 'percent' | 'amount';
  value: number;
  maxDiscount?: number | null;
  minOrder: number;
  startDate: ISODate;
  endDate: ISODate;
  usageLimit: number;
  usedCount: number;
  appliesTo: ServiceKind[];
  active: boolean;
}

/* ========================= REVIEW ========================= */
export interface Review extends BaseEntity {
  bookingId: ID | null;
  userId: ID | null;
  authorName: string;
  serviceKind: ServiceKind;
  serviceId: ID;
  partnerId: ID;
  rating: number; // 1..5
  title: string;
  content: string;
  status: 'published' | 'reported' | 'hidden';
  reportReason?: string | null;
  isDemo: boolean;
}

export interface ReviewReply extends BaseEntity {
  reviewId: ID;
  partnerId: ID;
  content: string;
}

/* ========================= CUSTOMER TOOLS ========================= */
export interface Favorite extends BaseEntity {
  userId: ID;
  kind: ServiceKind | 'destination';
  refId: ID;
}

export type TripItemKind = 'destination' | 'stay' | 'restaurant' | 'tour' | 'note';

export interface TripPlanItem {
  id: ID;
  day: number;
  kind: TripItemKind;
  refId?: ID | null;
  title: string;
  time: string;
  estimatedCost: number;
  note?: string;
}

export interface TripPlan extends BaseEntity {
  userId: ID | null;
  name: string;
  template: '1d' | '2d1n' | '3d2n' | 'custom';
  days: number;
  startDate?: ISODate | null;
  travelers: number;
  items: TripPlanItem[];
}

export interface Notification extends BaseEntity {
  userId: ID | null; // người nhận
  audience: 'customer' | 'partner' | 'admin';
  partnerId?: ID | null;
  title: string;
  message: string;
  link?: string;
  read: boolean;
  type: 'booking' | 'payment' | 'review' | 'system' | 'partner' | 'complaint';
}

/* ========================= CONTENT ========================= */
export interface Destination extends BaseEntity {
  slug: string;
  name: string;
  category: 'beach' | 'village' | 'culture' | 'food' | 'nature' | 'viewpoint';
  shortDescription: string;
  description: string;
  highlights: string[];
  bestTime: string;
  location: GeoPoint;
  cover: ImageRef;
  featured: boolean;
  needsVerification: boolean;
  status: 'published' | 'hidden';
}

export interface BlogPost extends BaseEntity {
  slug: string;
  title: string;
  category: string;
  excerpt: string;
  content: string; // markdown đơn giản (## tiêu đề, đoạn văn, - danh sách)
  author: string;
  readMinutes: number;
  tags: string[];
  cover: ImageRef;
  featured: boolean;
  status: 'published' | 'draft' | 'hidden';
  publishedAt: ISODateTime;
}

export interface Banner extends BaseEntity {
  placement: 'home_hero' | 'home_cta' | 'promo_strip';
  title: string;
  subtitle: string;
  ctaLabel: string;
  ctaLink: string;
  image: ImageRef;
  active: boolean;
  sortOrder: number;
}

/* ========================= FINANCE ========================= */
export interface Commission extends BaseEntity {
  bookingId: ID;
  partnerId: ID;
  bookingTotal: number;
  rate: number;
  amount: number;
  settlementId?: ID | null;
  status: 'accrued' | 'settled' | 'reversed';
}

export interface Settlement extends BaseEntity {
  partnerId: ID;
  periodStart: ISODate;
  periodEnd: ISODate;
  bookingIds: ID[];
  grossAmount: number;
  commissionAmount: number;
  refundAmount: number;
  netPayable: number;
  status: 'draft' | 'confirmed' | 'paid';
  confirmedAt?: ISODateTime | null;
  paidAt?: ISODateTime | null;
  note?: string;
}

/* ========================= SYSTEM ========================= */
export interface SystemSetting {
  id: 'system';
  siteName: string;
  siteNameEn: string;
  slogan: string;
  logoText: string;
  brandPrimary: string;
  brandAccent: string;
  currency: 'VND';
  serviceFeeRate: number;
  taxRate: number;
  extraChildFee: number;
  defaultCommissionRate: number;
  holidays: ISODate[];
  peakSeasons: { name: string; start: string; end: string }[]; // MM-dd
  cancellation: Record<CancellationPolicy, { label: string; freeBeforeDays: number; refundPercentAfter: number }>;
  paymentMethods: Record<PaymentMethod, boolean>;
  notifications: { emailDemo: boolean; partnerNewBooking: boolean; customerStatusChange: boolean };
  features: { tripPlanner: boolean; map: boolean; blog: boolean; restaurantBooking: boolean; tourBooking: boolean; animations: boolean };
  seo: { title: string; description: string; keywords: string };
  updatedAt: ISODateTime;
}

export interface CmsContent {
  id: string; // key
  value: unknown;
  updatedAt: ISODateTime;
  updatedBy?: ID | null;
}

export interface AuditLog {
  id: ID;
  createdAt: ISODateTime;
  actorId: ID | null;
  actorName: string;
  actorRole: RoleCode;
  action: string;
  entity: string;
  entityId: ID | null;
  before?: unknown;
  after?: unknown;
  note?: string;
}

export interface MetaRecord {
  key: string;
  value: unknown;
}
