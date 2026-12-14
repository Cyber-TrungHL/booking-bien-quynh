import type {
  AddonService,
  CancellationPolicy,
  Coupon,
  ISODate,
  PriceBreakdown,
  RoomInventory,
  RoomRate,
  RoomType,
  ServiceKind,
  SystemSetting,
} from '@/types/models';
import { diffDays, eachNight, inMonthDayRange, isWeekendNight } from '@/utils/date';

/**
 * PRICING ENGINE (hàm thuần – không phụ thuộc DB/UI, dễ kiểm thử và chuyển sang backend).
 *
 * Tổng tiền phòng   = Σ(đơn giá từng đêm) × số phòng
 * Tổng thanh toán   = Tiền phòng + dịch vụ + dịch vụ bổ sung + phụ phí + phí dịch vụ + thuế − giảm giá
 */

export interface NightPrice {
  date: ISODate;
  price: number;
  label: string;
}

export interface RateContext {
  rates: RoomRate[];
  overrides: Map<ISODate, RoomInventory> | RoomInventory[];
  settings: Pick<SystemSetting, 'holidays' | 'peakSeasons'>;
}

function overrideFor(ctx: RateContext, date: ISODate, roomTypeId: string): RoomInventory | undefined {
  if (ctx.overrides instanceof Map) return ctx.overrides.get(date);
  return ctx.overrides.find((o) => o.date === date && o.roomTypeId === roomTypeId);
}

/** Độ ưu tiên: Giá ghi đè theo ngày > Ngày lễ > Mùa cao điểm > Cuối tuần > Giá cơ bản */
export function nightlyPrice(rt: RoomType, date: ISODate, ctx: RateContext): NightPrice {
  const ov = overrideFor(ctx, date, rt.id);
  if (ov?.priceOverride && ov.priceOverride > 0) return { date, price: ov.priceOverride, label: 'Giá điều chỉnh' };

  const applicable = ctx.rates.filter(
    (r) => r.active && (r.roomTypeId === null || r.roomTypeId === rt.id) && date >= r.startDate && date <= r.endDate,
  );
  if (ctx.settings.holidays.includes(date) || applicable.some((r) => r.kind === 'holiday'))
    return { date, price: rt.holidayPrice, label: 'Ngày lễ' };
  if (applicable.some((r) => r.kind === 'peak') || ctx.settings.peakSeasons.some((p) => inMonthDayRange(date, p.start, p.end)))
    return { date, price: rt.peakPrice, label: 'Cao điểm' };
  if (isWeekendNight(date)) return { date, price: rt.weekendPrice, label: 'Cuối tuần' };
  return { date, price: rt.basePrice, label: 'Giá thường' };
}

export function stayNightly(rt: RoomType, checkIn: ISODate, checkOut: ISODate, ctx: RateContext): NightPrice[] {
  return eachNight(checkIn, checkOut).map((d) => nightlyPrice(rt, d, ctx));
}

export interface AddonSelection {
  addon: AddonService;
  quantity: number;
}

export function addonAmount(sel: AddonSelection, nights: number, guests: number): number {
  const { addon, quantity } = sel;
  if (addon.unit === 'per_night') return addon.price * quantity * Math.max(1, nights);
  if (addon.unit === 'per_person') return addon.price * quantity * Math.max(1, guests);
  return addon.price * quantity;
}

export type FeeSettings = Pick<SystemSetting, 'serviceFeeRate' | 'taxRate' | 'extraChildFee'>;

export interface BreakdownInput {
  roomSubtotal?: number;
  serviceSubtotal?: number;
  addonSubtotal?: number;
  surcharge?: number;
  discount?: number;
  nightly?: NightPrice[];
  settings: Pick<SystemSetting, 'serviceFeeRate' | 'taxRate'>;
}

/** Ghép các thành phần thành PriceBreakdown hoàn chỉnh. Giảm giá không vượt quá giá trị trước phí. */
export function buildBreakdown(input: BreakdownInput): PriceBreakdown {
  const roomSubtotal = Math.round(input.roomSubtotal ?? 0);
  const serviceSubtotal = Math.round(input.serviceSubtotal ?? 0);
  const addonSubtotal = Math.round(input.addonSubtotal ?? 0);
  const surcharge = Math.round(input.surcharge ?? 0);
  const base = roomSubtotal + serviceSubtotal + addonSubtotal + surcharge;
  const discount = Math.min(Math.round(input.discount ?? 0), base);
  const serviceFee = Math.round((base - discount) * input.settings.serviceFeeRate);
  const tax = Math.round((base - discount + serviceFee) * input.settings.taxRate);
  return {
    roomSubtotal,
    serviceSubtotal,
    addonSubtotal,
    surcharge,
    serviceFee,
    tax,
    discount,
    total: base - discount + serviceFee + tax,
    nightly: input.nightly,
    serviceFeeRate: input.settings.serviceFeeRate,
    taxRate: input.settings.taxRate,
  };
}

export interface StayQuoteInput {
  roomType: RoomType;
  checkIn: ISODate;
  checkOut: ISODate;
  rooms: number;
  adults: number;
  children: number;
  addons?: AddonSelection[];
  discount?: number;
  ctx: RateContext;
  settings: FeeSettings;
}

export function quoteStay(input: StayQuoteInput): PriceBreakdown {
  const nights = diffDays(input.checkIn, input.checkOut);
  const nightly = stayNightly(input.roomType, input.checkIn, input.checkOut, input.ctx);
  const roomSubtotal = nightly.reduce((s, n) => s + n.price, 0) * input.rooms;
  const addonSubtotal = (input.addons ?? []).reduce(
    (s, a) => s + addonAmount(a, nights, input.adults + input.children),
    0,
  );
  // Phụ thu trẻ em (ăn sáng) khi loại phòng có bao gồm ăn sáng
  const surcharge = input.roomType.breakfastIncluded ? input.settings.extraChildFee * input.children * nights : 0;
  return buildBreakdown({
    roomSubtotal,
    addonSubtotal,
    surcharge,
    discount: input.discount,
    nightly,
    settings: input.settings,
  });
}

/* =========================== COUPON =========================== */

export interface CouponCheckInput {
  coupon: Coupon | undefined | null;
  kind: ServiceKind;
  partnerId: string;
  subtotal: number;
  today: ISODate;
}

export type CouponCheckResult = { ok: true; discount: number } | { ok: false; reason: string };

export function evaluateCoupon({ coupon, kind, partnerId, subtotal, today }: CouponCheckInput): CouponCheckResult {
  if (!coupon) return { ok: false, reason: 'Mã khuyến mãi không tồn tại.' };
  if (!coupon.active) return { ok: false, reason: 'Mã khuyến mãi đã bị tắt.' };
  if (today < coupon.startDate) return { ok: false, reason: 'Mã khuyến mãi chưa đến thời gian áp dụng.' };
  if (today > coupon.endDate) return { ok: false, reason: 'Mã khuyến mãi đã hết hạn.' };
  if (coupon.usedCount >= coupon.usageLimit) return { ok: false, reason: 'Mã khuyến mãi đã hết lượt sử dụng.' };
  if (!coupon.appliesTo.includes(kind)) return { ok: false, reason: 'Mã không áp dụng cho loại dịch vụ này.' };
  if (coupon.partnerId && coupon.partnerId !== partnerId) return { ok: false, reason: 'Mã chỉ áp dụng cho dịch vụ của đối tác phát hành.' };
  if (subtotal < coupon.minOrder) return { ok: false, reason: `Đơn tối thiểu ${coupon.minOrder.toLocaleString('vi-VN')}₫ để dùng mã.` };
  let discount = coupon.discountType === 'percent' ? Math.round((subtotal * coupon.value) / 100) : coupon.value;
  if (coupon.maxDiscount) discount = Math.min(discount, coupon.maxDiscount);
  discount = Math.min(discount, subtotal);
  return { ok: true, discount };
}

/* =========================== CANCELLATION =========================== */

export interface RefundQuote {
  refundPercent: number;
  refundAmount: number;
  freeCancellation: boolean;
  message: string;
}

export function quoteRefund(
  policy: CancellationPolicy,
  paidAmount: number,
  startDate: ISODate,
  today: ISODate,
  settings: Pick<SystemSetting, 'cancellation'>,
): RefundQuote {
  const rule = settings.cancellation[policy];
  const daysBefore = diffDays(today, startDate);
  const free = policy !== 'non_refundable' && daysBefore >= rule.freeBeforeDays;
  const refundPercent = free ? 1 : rule.refundPercentAfter;
  const refundAmount = Math.round(paidAmount * refundPercent);
  const message = free
    ? `Huỷ miễn phí (trước ${rule.freeBeforeDays} ngày). Hoàn 100% số tiền đã thanh toán.`
    : refundPercent > 0
      ? `Huỷ muộn: hoàn ${Math.round(refundPercent * 100)}% số tiền đã thanh toán.`
      : 'Chính sách không hoàn tiền cho thời điểm huỷ này.';
  return { refundPercent, refundAmount, freeCancellation: free, message };
}

export function commissionFor(total: number, rate: number): number {
  return Math.round(total * rate);
}
