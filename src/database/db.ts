import Dexie, { type Table } from 'dexie';
import type {
  AddonService,
  AuditLog,
  Banner,
  BlogPost,
  Booking,
  BookingItem,
  BookingStatusHistory,
  CmsContent,
  Commission,
  Complaint,
  Coupon,
  Customer,
  Destination,
  Favorite,
  MenuCategory,
  MenuItem,
  MetaRecord,
  Notification,
  Partner,
  Payment,
  Property,
  PropertyImage,
  Refund,
  Restaurant,
  RestaurantTable,
  Review,
  ReviewReply,
  Room,
  RoomInventory,
  RoomRate,
  RoomType,
  Settlement,
  SystemSetting,
  Tour,
  TourSchedule,
  TripPlan,
  User,
  Amenity,
} from '@/types/models';

/**
 * IndexedDB (Dexie) – CSDL mô phỏng trên trình duyệt.
 * Lưu ý: dữ liệu chỉ chia sẻ giữa các phân hệ trong CÙNG trình duyệt / profile.
 * Ở giai đoạn backend (SQL Server), mỗi Table tương ứng 1 bảng SQL.
 */
export class QuynhBeachDB extends Dexie {
  meta!: Table<MetaRecord, string>;
  users!: Table<User, string>;
  customers!: Table<Customer, string>;
  partners!: Table<Partner, string>;
  amenities!: Table<Amenity, string>;
  properties!: Table<Property, string>;
  propertyImages!: Table<PropertyImage, string>;
  roomTypes!: Table<RoomType, string>;
  rooms!: Table<Room, string>;
  roomInventory!: Table<RoomInventory, string>;
  roomRates!: Table<RoomRate, string>;
  addons!: Table<AddonService, string>;
  restaurants!: Table<Restaurant, string>;
  restaurantTables!: Table<RestaurantTable, string>;
  menuCategories!: Table<MenuCategory, string>;
  menuItems!: Table<MenuItem, string>;
  tours!: Table<Tour, string>;
  tourSchedules!: Table<TourSchedule, string>;
  bookings!: Table<Booking, string>;
  bookingItems!: Table<BookingItem, string>;
  bookingHistory!: Table<BookingStatusHistory, string>;
  payments!: Table<Payment, string>;
  refunds!: Table<Refund, string>;
  complaints!: Table<Complaint, string>;
  coupons!: Table<Coupon, string>;
  reviews!: Table<Review, string>;
  reviewReplies!: Table<ReviewReply, string>;
  favorites!: Table<Favorite, string>;
  tripPlans!: Table<TripPlan, string>;
  notifications!: Table<Notification, string>;
  destinations!: Table<Destination, string>;
  blogPosts!: Table<BlogPost, string>;
  banners!: Table<Banner, string>;
  commissions!: Table<Commission, string>;
  settlements!: Table<Settlement, string>;
  settings!: Table<SystemSetting, string>;
  cms!: Table<CmsContent, string>;
  auditLogs!: Table<AuditLog, string>;

  constructor(name = 'quynh-beach-booking') {
    super(name);
    this.version(1).stores({
      meta: 'key',
      users: 'id, &email, role, status, partnerId',
      customers: 'id, userId, email',
      partners: 'id, ownerUserId, status',
      amenities: 'id, code',
      properties: 'id, &slug, partnerId, type, status, moderation, featured',
      propertyImages: 'id, propertyId',
      roomTypes: 'id, propertyId, partnerId',
      rooms: 'id, propertyId, roomTypeId, status',
      roomInventory: 'id, roomTypeId, propertyId, date, [roomTypeId+date]',
      roomRates: 'id, propertyId, roomTypeId',
      addons: 'id, propertyId',
      restaurants: 'id, &slug, partnerId, status, moderation',
      restaurantTables: 'id, restaurantId',
      menuCategories: 'id, restaurantId',
      menuItems: 'id, restaurantId, categoryId',
      tours: 'id, &slug, partnerId, kind, category, status, moderation',
      tourSchedules: 'id, tourId, date',
      bookings: 'id, &code, groupCode, idempotencyKey, kind, userId, partnerId, serviceId, status, paymentStatus, startDate, createdAt, settlementId',
      bookingItems: 'id, bookingId, refId',
      bookingHistory: 'id, bookingId, createdAt',
      payments: 'id, bookingId, createdAt',
      refunds: 'id, bookingId, status',
      complaints: 'id, bookingId, userId, status',
      coupons: 'id, &code, partnerId, active',
      reviews: 'id, bookingId, userId, serviceId, partnerId, status, createdAt',
      reviewReplies: 'id, reviewId, partnerId',
      favorites: 'id, userId, [userId+refId], refId',
      tripPlans: 'id, userId',
      notifications: 'id, userId, audience, partnerId, read, createdAt',
      destinations: 'id, &slug, category, featured',
      blogPosts: 'id, &slug, category, status, publishedAt',
      banners: 'id, placement, active',
      commissions: 'id, bookingId, partnerId, settlementId, status',
      settlements: 'id, partnerId, status, periodStart',
      settings: 'id',
      cms: 'id',
      auditLogs: 'id, createdAt, actorId, entity, action',
    });
  }
}

export const db = new QuynhBeachDB();

/** Danh sách bảng dùng cho Export/Import JSON. */
export const ALL_TABLES = [
  'meta',
  'users',
  'customers',
  'partners',
  'amenities',
  'properties',
  'propertyImages',
  'roomTypes',
  'rooms',
  'roomInventory',
  'roomRates',
  'addons',
  'restaurants',
  'restaurantTables',
  'menuCategories',
  'menuItems',
  'tours',
  'tourSchedules',
  'bookings',
  'bookingItems',
  'bookingHistory',
  'payments',
  'refunds',
  'complaints',
  'coupons',
  'reviews',
  'reviewReplies',
  'favorites',
  'tripPlans',
  'notifications',
  'destinations',
  'blogPosts',
  'banners',
  'commissions',
  'settlements',
  'settings',
  'cms',
  'auditLogs',
] as const;

export type TableName = (typeof ALL_TABLES)[number];
