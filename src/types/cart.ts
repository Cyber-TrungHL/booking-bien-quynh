import type { ISODate, PaymentMethod, PriceBreakdown, ServiceKind } from './models';

export interface StayCartItem {
  id: string;
  kind: 'stay';
  propertyId: string;
  roomTypeId: string;
  checkIn: ISODate;
  checkOut: ISODate;
  rooms: number;
  adults: number;
  children: number;
  addons: { addonId: string; quantity: number }[];
}

export interface RestaurantCartItem {
  id: string;
  kind: 'restaurant';
  restaurantId: string;
  date: ISODate;
  time: string;
  guests: number;
  menu: { menuItemId: string; quantity: number }[];
  specialRequest?: string;
}

export interface TourCartItem {
  id: string;
  kind: 'tour';
  tourId: string;
  scheduleId: string;
  adults: number;
  children: number;
}

export type CartItem = StayCartItem | RestaurantCartItem | TourCartItem;

export interface CartQuote {
  itemId: string;
  kind: ServiceKind;
  partnerId: string;
  serviceId: string;
  serviceName: string;
  serviceSlug: string;
  title: string;
  subtitle: string;
  /** Ngày sử dụng thật: nhận phòng / ngày đặt bàn / ngày khởi hành tour */
  startDate: ISODate;
  /** Ngày trả phòng (lưu trú) hoặc bằng startDate */
  endDate: ISODate;
  /** Giờ đặt bàn hoặc giờ khởi hành tour; null với lưu trú */
  time: string | null;
  /** Giá trước giảm giá (dùng tính voucher) */
  baseAmount: number;
  breakdown: PriceBreakdown;
  /** Số tiền cọc tối thiểu (nhà hàng) */
  deposit: number;
}

export type PaymentScenario = 'success' | 'failed' | 'pending' | 'expired' | 'partial';

export interface CheckoutInput {
  items: CartItem[];
  guest: { fullName: string; email: string; phone: string; note?: string };
  couponCode?: string | null;
  paymentMethod: PaymentMethod;
  idempotencyKey: string;
}
