import type { Table } from 'dexie';
import { db } from '@/database/db';
import { nowISO } from '@/utils/date';
import { uid } from '@/utils/id';
import type {
  AddonService, Banner, BlogPost, Booking, BookingItem, BookingStatusHistory, Commission, Complaint, Coupon, Customer,
  Destination, Favorite, MenuCategory, MenuItem, Notification, Partner, Payment, Property, PropertyImage, Refund,
  Restaurant, RestaurantTable, Review, ReviewReply, Room, RoomInventory, RoomRate, RoomType, Settlement, Tour,
  TourSchedule, TripPlan, User,
} from '@/types/models';

/**
 * REPOSITORY PATTERN
 * ------------------
 * UI và Service chỉ làm việc với interface `Repository<T>`.
 * Hiện tại: `DexieRepository` (IndexedDB trên trình duyệt).
 * Giai đoạn backend: viết `HttpRepository<T>` gọi REST API (ASP.NET / Node + SQL Server)
 * cùng interface này rồi thay trong `repositories` bên dưới – không phải sửa UI.
 */
export interface Repository<T extends { id: string }> {
  getById(id: string): Promise<T | undefined>;
  list(filter?: (row: T) => boolean): Promise<T[]>;
  where(index: string, value: string | number): Promise<T[]>;
  create(data: Omit<T, 'id' | 'createdAt' | 'updatedAt'> & Partial<Pick<T, 'id'>>): Promise<T>;
  update(id: string, patch: Partial<T>): Promise<T>;
  put(row: T): Promise<T>;
  remove(id: string): Promise<void>;
  count(): Promise<number>;
}

export class DexieRepository<T extends { id: string }> implements Repository<T> {
  constructor(
    private readonly table: Table<T, string>,
    private readonly prefix: string,
  ) {}

  getById(id: string) {
    return this.table.get(id);
  }

  async list(filter?: (row: T) => boolean) {
    const rows = await this.table.toArray();
    return filter ? rows.filter(filter) : rows;
  }

  where(index: string, value: string | number) {
    return this.table.where(index).equals(value).toArray();
  }

  async create(data: Omit<T, 'id' | 'createdAt' | 'updatedAt'> & Partial<Pick<T, 'id'>>) {
    const now = nowISO();
    const row = { ...data, id: data.id ?? uid(this.prefix), createdAt: now, updatedAt: now } as unknown as T;
    await this.table.add(row);
    return row;
  }

  async update(id: string, patch: Partial<T>) {
    const existing = await this.table.get(id);
    if (!existing) throw new Error(`Không tìm thấy bản ghi ${id}`);
    const row = { ...existing, ...patch, id, updatedAt: nowISO() } as T;
    await this.table.put(row);
    return row;
  }

  async put(row: T) {
    await this.table.put(row);
    return row;
  }

  async remove(id: string) {
    await this.table.delete(id);
  }

  count() {
    return this.table.count();
  }
}

export const repositories = {
  users: new DexieRepository<User>(db.users, 'u'),
  customers: new DexieRepository<Customer>(db.customers, 'c'),
  partners: new DexieRepository<Partner>(db.partners, 'p'),
  properties: new DexieRepository<Property>(db.properties, 'prop'),
  propertyImages: new DexieRepository<PropertyImage>(db.propertyImages, 'pimg'),
  roomTypes: new DexieRepository<RoomType>(db.roomTypes, 'rt'),
  rooms: new DexieRepository<Room>(db.rooms, 'room'),
  roomInventory: new DexieRepository<RoomInventory>(db.roomInventory, 'inv'),
  roomRates: new DexieRepository<RoomRate>(db.roomRates, 'rate'),
  addons: new DexieRepository<AddonService>(db.addons, 'ad'),
  restaurants: new DexieRepository<Restaurant>(db.restaurants, 'rest'),
  restaurantTables: new DexieRepository<RestaurantTable>(db.restaurantTables, 'tbl'),
  menuCategories: new DexieRepository<MenuCategory>(db.menuCategories, 'mc'),
  menuItems: new DexieRepository<MenuItem>(db.menuItems, 'mi'),
  tours: new DexieRepository<Tour>(db.tours, 'tour'),
  tourSchedules: new DexieRepository<TourSchedule>(db.tourSchedules, 'ts'),
  bookings: new DexieRepository<Booking>(db.bookings, 'bk'),
  bookingItems: new DexieRepository<BookingItem>(db.bookingItems, 'bi'),
  bookingHistory: new DexieRepository<BookingStatusHistory>(db.bookingHistory, 'bh'),
  payments: new DexieRepository<Payment>(db.payments, 'pay'),
  refunds: new DexieRepository<Refund>(db.refunds, 'rf'),
  complaints: new DexieRepository<Complaint>(db.complaints, 'cpl'),
  coupons: new DexieRepository<Coupon>(db.coupons, 'cp'),
  reviews: new DexieRepository<Review>(db.reviews, 'rv'),
  reviewReplies: new DexieRepository<ReviewReply>(db.reviewReplies, 'rr'),
  favorites: new DexieRepository<Favorite>(db.favorites, 'fav'),
  tripPlans: new DexieRepository<TripPlan>(db.tripPlans, 'trip'),
  notifications: new DexieRepository<Notification>(db.notifications, 'nt'),
  destinations: new DexieRepository<Destination>(db.destinations, 'dest'),
  blogPosts: new DexieRepository<BlogPost>(db.blogPosts, 'blog'),
  banners: new DexieRepository<Banner>(db.banners, 'bn'),
  commissions: new DexieRepository<Commission>(db.commissions, 'cm'),
  settlements: new DexieRepository<Settlement>(db.settlements, 'st'),
};

export type Repositories = typeof repositories;
