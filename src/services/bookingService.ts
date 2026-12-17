import { db } from '@/database/db';
import type {
  Booking,
  BookingItem,
  Coupon,
  PaymentMethod,
  PaymentStatus,
  SystemSetting,
} from '@/types/models';
import type { CartItem, CartQuote, CheckoutInput, PaymentScenario } from '@/types/cart';
import { addonAmount, buildBreakdown, evaluateCoupon, quoteStay } from './pricing';
import { cartCapacityIssues, minAvailable, restaurantCapacity, restaurantSlotLoad, scheduleLoad, slotsFor } from './inventoryService';
import { audit, BusinessError, getSettings, notify, type Actor } from './core';
import { diffDays, eachNight, nowHHmm, nowISO, todayISO } from '@/utils/date';
import { bookingCode, uid } from '@/utils/id';
import { formatVND } from '@/utils/format';

/* ====================================================================
 * VALIDATION + QUOTE
 * ==================================================================== */

export async function validateCartItem(item: CartItem, today = todayISO(), nowTime = nowHHmm()): Promise<void> {
  if (item.kind === 'stay') {
    if (!item.checkIn || !item.checkOut) throw new BusinessError('Vui lòng chọn ngày nhận và trả phòng.', 'DATE_REQUIRED');
    if (item.checkIn < today) throw new BusinessError('Không thể đặt ngày nhận phòng trong quá khứ.', 'PAST_DATE');
    if (item.checkOut <= item.checkIn) throw new BusinessError('Ngày trả phòng phải sau ngày nhận phòng.', 'INVALID_RANGE');
    if (diffDays(item.checkIn, item.checkOut) > 30) throw new BusinessError('Thời gian lưu trú tối đa 30 đêm.', 'TOO_LONG');
    if (item.rooms < 1) throw new BusinessError('Số phòng phải từ 1 trở lên.', 'INVALID_ROOMS');
    if (item.adults < 1) throw new BusinessError('Cần ít nhất 1 người lớn.', 'INVALID_GUESTS');
    const [prop, rt] = await Promise.all([db.properties.get(item.propertyId), db.roomTypes.get(item.roomTypeId)]);
    if (!prop || !rt || rt.propertyId !== prop.id) throw new BusinessError('Cơ sở lưu trú hoặc loại phòng không tồn tại.', 'NOT_FOUND');
    if (prop.status !== 'active' || prop.moderation !== 'approved' || rt.status !== 'active')
      throw new BusinessError(`${prop.name} hiện tạm ngừng nhận đặt phòng.`, 'INACTIVE');
    if (item.adults > rt.maxAdults * item.rooms || item.children > rt.maxChildren * item.rooms)
      throw new BusinessError(
        `Vượt quá sức chứa: ${rt.name} tối đa ${rt.maxAdults} người lớn và ${rt.maxChildren} trẻ em mỗi phòng.`,
        'OVER_CAPACITY',
      );
    const avail = await minAvailable(rt.id, item.checkIn, item.checkOut);
    if (avail < item.rooms)
      throw new BusinessError(
        avail === 0
          ? `${rt.name} đã hết phòng trong khoảng ngày đã chọn.`
          : `${rt.name} chỉ còn ${avail} phòng trống trong khoảng ngày đã chọn.`,
        'SOLD_OUT',
      );
    return;
  }
  if (item.kind === 'restaurant') {
    const r = await db.restaurants.get(item.restaurantId);
    if (!r || r.status !== 'active' || r.moderation !== 'approved') throw new BusinessError('Nhà hàng hiện không nhận đặt bàn.', 'INACTIVE');
    if (!item.date || item.date < today) throw new BusinessError('Ngày đặt bàn không hợp lệ (không được ở quá khứ).', 'PAST_DATE');
    if (!slotsFor(r).includes(item.time)) throw new BusinessError('Khung giờ không nằm trong giờ mở cửa.', 'INVALID_TIME');
    if (item.date === today && item.time <= nowTime) throw new BusinessError(`Khung giờ ${item.time} hôm nay đã qua.`, 'PAST_TIME');
    if (item.guests < 1 || item.guests > 30) throw new BusinessError('Số khách từ 1 đến 30.', 'INVALID_GUESTS');
    const cap = await restaurantCapacity(r.id);
    const load = await restaurantSlotLoad(r.id, item.date, item.time);
    if (load + item.guests > cap)
      throw new BusinessError(`Khung giờ ${item.time} chỉ còn ${Math.max(0, cap - load)} chỗ.`, 'SOLD_OUT');
    for (const m of item.menu) {
      const mi = await db.menuItems.get(m.menuItemId);
      if (!mi || mi.soldOut) throw new BusinessError(`Món "${mi?.name ?? m.menuItemId}" đã hết.`, 'SOLD_OUT_MENU');
    }
    return;
  }
  const tour = await db.tours.get(item.tourId);
  const schedule = await db.tourSchedules.get(item.scheduleId);
  if (!tour || tour.status !== 'active' || tour.moderation !== 'approved') throw new BusinessError('Tour hiện không nhận đặt.', 'INACTIVE');
  if (!schedule || schedule.tourId !== tour.id || schedule.status !== 'open') throw new BusinessError('Lịch khởi hành không còn mở.', 'SCHEDULE_CLOSED');
  if (schedule.date < today || (schedule.date === today && schedule.startTime <= nowTime)) throw new BusinessError('Lịch khởi hành đã qua.', 'PAST_DATE');
  if (item.adults < 1) throw new BusinessError('Cần ít nhất 1 người lớn.', 'INVALID_GUESTS');
  if (item.adults + item.children > tour.maxGuests) throw new BusinessError(`Tối đa ${tour.maxGuests} khách mỗi lượt đặt.`, 'OVER_CAPACITY');
  const load = await scheduleLoad(schedule);
  if (load + item.adults + item.children > schedule.capacity)
    throw new BusinessError(`Lịch khởi hành chỉ còn ${Math.max(0, schedule.capacity - load)} chỗ.`, 'SOLD_OUT');
}

export async function quoteCartItem(item: CartItem, settings?: SystemSetting): Promise<CartQuote> {
  const s = settings ?? (await getSettings());
  if (item.kind === 'stay') {
    const [prop, rt, rates, overrides, addons] = await Promise.all([
      db.properties.get(item.propertyId),
      db.roomTypes.get(item.roomTypeId),
      db.roomRates.where('propertyId').equals(item.propertyId).toArray(),
      db.roomInventory.where('roomTypeId').equals(item.roomTypeId).toArray(),
      db.addons.toArray(),
    ]);
    if (!prop || !rt) throw new BusinessError('Không tìm thấy dịch vụ lưu trú.', 'NOT_FOUND');
    const sel = item.addons
      .map((a) => ({ addon: addons.find((x) => x.id === a.addonId)!, quantity: a.quantity }))
      .filter((a) => a.addon && a.quantity > 0);
    const breakdown = quoteStay({
      roomType: rt,
      checkIn: item.checkIn,
      checkOut: item.checkOut,
      rooms: item.rooms,
      adults: item.adults,
      children: item.children,
      addons: sel,
      ctx: { rates, overrides, settings: s },
      settings: s,
    });
    const nights = diffDays(item.checkIn, item.checkOut);
    return {
      itemId: item.id,
      kind: 'stay',
      partnerId: prop.partnerId,
      serviceId: prop.id,
      serviceName: prop.name,
      serviceSlug: prop.slug,
      title: `${rt.name} × ${item.rooms}`,
      subtitle: `${nights} đêm · ${item.adults} người lớn${item.children ? `, ${item.children} trẻ em` : ''}`,
      startDate: item.checkIn,
      endDate: item.checkOut,
      time: null,
      baseAmount: breakdown.roomSubtotal + breakdown.addonSubtotal + breakdown.surcharge,
      breakdown,
      deposit: 0,
    };
  }
  if (item.kind === 'restaurant') {
    const r = await db.restaurants.get(item.restaurantId);
    if (!r) throw new BusinessError('Không tìm thấy nhà hàng.', 'NOT_FOUND');
    const menu = await db.menuItems.where('restaurantId').equals(r.id).toArray();
    const menuTotal = item.menu.reduce((sum, m) => sum + (menu.find((x) => x.id === m.menuItemId)?.price ?? 0) * m.quantity, 0);
    const deposit = r.depositPerGuest * item.guests;
    const breakdown = buildBreakdown({ serviceSubtotal: Math.max(menuTotal, deposit), settings: { serviceFeeRate: 0, taxRate: s.taxRate } });
    return {
      itemId: item.id,
      kind: 'restaurant',
      partnerId: r.partnerId,
      serviceId: r.id,
      serviceName: r.name,
      serviceSlug: r.slug,
      title: `Đặt bàn ${item.guests} khách`,
      subtitle: `${item.time} · ${item.menu.length ? `${item.menu.length} món đặt trước` : 'Chưa đặt món trước'}`,
      startDate: item.date,
      endDate: item.date,
      time: item.time,
      baseAmount: breakdown.serviceSubtotal,
      breakdown,
      deposit,
    };
  }
  const tour = await db.tours.get(item.tourId);
  const schedule = await db.tourSchedules.get(item.scheduleId);
  if (!tour || !schedule) throw new BusinessError('Không tìm thấy tour.', 'NOT_FOUND');
  const sub = item.adults * tour.priceAdult + item.children * tour.priceChild;
  const breakdown = buildBreakdown({ serviceSubtotal: sub, settings: s });
  return {
    itemId: item.id,
    kind: 'tour',
    partnerId: tour.partnerId,
    serviceId: tour.id,
    serviceName: tour.name,
    serviceSlug: tour.slug,
    title: `${item.adults} người lớn${item.children ? ` · ${item.children} trẻ em` : ''}`,
    subtitle: `Điểm hẹn: ${tour.meetingPoint}`,
    startDate: schedule.date,
    endDate: schedule.date,
    time: schedule.startTime,
    baseAmount: sub,
    breakdown,
    deposit: 0,
  };
}

/** Ném lỗi nếu tổng nhu cầu của cả giỏ vượt sức chứa ở bất kỳ nguồn chỗ nào. */
export async function assertCartCapacity(items: CartItem[]): Promise<void> {
  const [first] = await cartCapacityIssues(items);
  if (first) throw new BusinessError(first.message, 'SOLD_OUT');
}

/**
 * Kiểm tra một mục giỏ hàng sau khi khách chỉnh sửa: hợp lệ riêng lẻ và không làm cả giỏ vượt sức chứa.
 * Chỉ báo vi phạm liên quan tới mục đang sửa, để lỗi ở mục khác không chặn việc lưu.
 */
export async function validateCartChange(items: CartItem[], next: CartItem, today = todayISO()): Promise<void> {
  await validateCartItem(next, today);
  const merged = items.some((i) => i.id === next.id) ? items.map((i) => (i.id === next.id ? next : i)) : [...items, next];
  const issue = (await cartCapacityIssues(merged)).find((x) => x.itemIds.includes(next.id));
  if (issue) throw new BusinessError(issue.message, 'SOLD_OUT');
}

export interface CouponAllocation {
  coupon: Coupon;
  totalDiscount: number;
  perItem: Record<string, number>;
}

/** Áp dụng voucher cho giỏ hàng: tính trên các mục đủ điều kiện, phân bổ giảm giá theo tỷ lệ. */
export async function applyCouponToQuotes(code: string, quotes: CartQuote[], today = todayISO()): Promise<CouponAllocation> {
  const coupon = await db.coupons.where('code').equals(code.trim().toUpperCase()).first();
  if (!coupon) throw new BusinessError('Mã khuyến mãi không tồn tại.', 'COUPON_NOT_FOUND');
  const eligible = quotes.filter((q) => coupon.appliesTo.includes(q.kind) && (!coupon.partnerId || coupon.partnerId === q.partnerId));
  if (!eligible.length) {
    const r = evaluateCoupon({ coupon, kind: quotes[0]?.kind ?? 'stay', partnerId: quotes[0]?.partnerId ?? '', subtotal: 0, today });
    throw new BusinessError(r.ok ? 'Mã không áp dụng cho dịch vụ trong giỏ.' : r.reason, 'COUPON_INVALID');
  }
  const subtotal = eligible.reduce((s, q) => s + q.baseAmount, 0);
  const result = evaluateCoupon({ coupon, kind: eligible[0].kind, partnerId: eligible[0].partnerId, subtotal, today });
  if (!result.ok) throw new BusinessError(result.reason, 'COUPON_INVALID');
  const perItem: Record<string, number> = {};
  let allocated = 0;
  eligible.forEach((q, i) => {
    const share = i === eligible.length - 1 ? result.discount - allocated : Math.round((result.discount * q.baseAmount) / subtotal);
    perItem[q.itemId] = share;
    allocated += share;
  });
  return { coupon, totalDiscount: result.discount, perItem };
}

/* ====================================================================
 * CREATE BOOKINGS (transaction + idempotency)
 * ==================================================================== */

export interface CreateResult {
  bookings: Booking[];
  groupCode: string;
  duplicated: boolean;
}

export async function createBookings(input: CheckoutInput, actor: Actor): Promise<CreateResult> {
  if (!input.items.length) throw new BusinessError('Giỏ hàng trống.', 'EMPTY_CART');
  if (!input.guest.fullName.trim() || !input.guest.phone.trim() || !input.guest.email.trim())
    throw new BusinessError('Vui lòng nhập đầy đủ thông tin khách hàng.', 'GUEST_REQUIRED');

  // Chống tạo đơn trùng khi bấm nhiều lần: idempotency key
  const existing = await db.bookings.where('idempotencyKey').equals(input.idempotencyKey).toArray();
  if (existing.length) return { bookings: existing, groupCode: existing[0].groupCode, duplicated: true };

  const settings = await getSettings();
  const today = todayISO();

  return db.transaction('rw', db.tables, async () => {
    // Kiểm tra lại trong transaction (tránh xung đột tồn phòng)
    const again = await db.bookings.where('idempotencyKey').equals(input.idempotencyKey).toArray();
    if (again.length) return { bookings: again, groupCode: again[0].groupCode, duplicated: true };

    for (const item of input.items) await validateCartItem(item, today);
    // Tổng nhu cầu của cả lần đặt (loại phòng–đêm, lịch khởi hành, khung giờ nhà hàng).
    // Ném lỗi ở đây => transaction huỷ toàn bộ, không để lại đơn hay phần giữ chỗ dở dang.
    await assertCartCapacity(input.items);

    const quotes: CartQuote[] = [];
    for (const item of input.items) quotes.push(await quoteCartItem(item, settings));

    let allocation: CouponAllocation | null = null;
    if (input.couponCode?.trim()) allocation = await applyCouponToQuotes(input.couponCode, quotes, today);

    const user = actor.id ? await db.users.get(actor.id) : undefined;
    const customer = user ? await db.customers.where('userId').equals(user.id).first() : undefined;
    const groupCode = bookingCode('GR');
    const now = nowISO();
    const created: Booking[] = [];

    for (const [idx, item] of input.items.entries()) {
      const q = quotes[idx];
      const discount = allocation?.perItem[item.id] ?? 0;
      const breakdown = discount
        ? buildBreakdown({
            roomSubtotal: q.breakdown.roomSubtotal,
            serviceSubtotal: q.breakdown.serviceSubtotal,
            addonSubtotal: q.breakdown.addonSubtotal,
            surcharge: q.breakdown.surcharge,
            discount,
            nightly: q.breakdown.nightly,
            settings: { serviceFeeRate: q.breakdown.serviceFeeRate, taxRate: q.breakdown.taxRate },
          })
        : q.breakdown;

      let code = bookingCode();
      while (await db.bookings.where('code').equals(code).count()) code = bookingCode();

      const id = uid('bk');
      const base = { createdAt: now, updatedAt: now, createdBy: actor.id };
      const items: BookingItem[] = [];
      let snapshotAddress: string;
      let type: string;
      let policy: Booking['serviceSnapshot']['cancellationPolicy'] = 'flexible';
      let startDate: string;
      let endDate: string;
      let time: string | null = null;
      let adults: number;
      let children = 0;

      if (item.kind === 'stay') {
        const prop = (await db.properties.get(item.propertyId))!;
        const rt = (await db.roomTypes.get(item.roomTypeId))!;
        const nights = eachNight(item.checkIn, item.checkOut).length;
        snapshotAddress = prop.address;
        type = prop.type;
        policy = prop.cancellationPolicy;
        startDate = item.checkIn;
        endDate = item.checkOut;
        adults = item.adults;
        children = item.children;
        items.push({ ...base, id: uid('bi'), bookingId: id, type: 'room', refId: rt.id, name: rt.name, quantity: item.rooms, unitPrice: Math.round(breakdown.roomSubtotal / Math.max(1, nights * item.rooms)), nights, amount: breakdown.roomSubtotal });
        const addons = await db.addons.toArray();
        for (const a of item.addons) {
          const ad = addons.find((x) => x.id === a.addonId);
          if (!ad || a.quantity <= 0) continue;
          items.push({ ...base, id: uid('bi'), bookingId: id, type: 'addon', refId: ad.id, name: ad.name, quantity: a.quantity, unitPrice: ad.price, nights, amount: addonAmount({ addon: ad, quantity: a.quantity }, nights, item.adults + item.children) });
        }
      } else if (item.kind === 'restaurant') {
        const r = (await db.restaurants.get(item.restaurantId))!;
        snapshotAddress = r.address;
        type = 'restaurant';
        startDate = endDate = item.date;
        time = item.time;
        adults = item.guests;
        items.push({ ...base, id: uid('bi'), bookingId: id, type: 'table', refId: r.id, name: `Đặt bàn ${item.guests} khách`, quantity: item.guests, unitPrice: r.depositPerGuest, nights: 0, amount: r.depositPerGuest * item.guests });
        for (const m of item.menu) {
          const mi = await db.menuItems.get(m.menuItemId);
          if (mi) items.push({ ...base, id: uid('bi'), bookingId: id, type: 'menu', refId: mi.id, name: mi.name, quantity: m.quantity, unitPrice: mi.price, nights: 0, amount: mi.price * m.quantity });
        }
      } else {
        const t = (await db.tours.get(item.tourId))!;
        const s = (await db.tourSchedules.get(item.scheduleId))!;
        snapshotAddress = t.meetingPoint;
        type = t.kind;
        policy = t.cancellationPolicy;
        startDate = endDate = s.date;
        time = s.startTime;
        adults = item.adults;
        children = item.children;
        items.push({ ...base, id: uid('bi'), bookingId: id, type: 'tour_ticket', refId: s.id, name: `Vé ${t.name} – người lớn`, quantity: item.adults, unitPrice: t.priceAdult, nights: 0, amount: item.adults * t.priceAdult });
        if (item.children) items.push({ ...base, id: uid('bi'), bookingId: id, type: 'tour_ticket', refId: s.id, name: `Vé ${t.name} – trẻ em`, quantity: item.children, unitPrice: t.priceChild, nights: 0, amount: item.children * t.priceChild });
      }

      const booking: Booking = {
        ...base,
        id,
        code,
        groupCode,
        idempotencyKey: input.idempotencyKey,
        kind: item.kind,
        customerId: customer?.id ?? null,
        userId: actor.id,
        partnerId: q.partnerId,
        serviceId: q.serviceId,
        serviceSnapshot: { name: q.serviceName, slug: q.serviceSlug, address: snapshotAddress, type, cancellationPolicy: policy },
        startDate,
        endDate,
        time,
        adults,
        children,
        guest: { ...input.guest },
        status: 'Pending',
        paymentStatus: 'Unpaid',
        paymentMethod: input.paymentMethod,
        price: breakdown,
        paidAmount: 0,
        couponCode: discount ? allocation!.coupon.code : null,
        specialRequest: item.kind === 'restaurant' ? item.specialRequest : input.guest.note,
        reviewed: false,
        isDemo: false,
      };
      await db.bookings.add(booking);
      await db.bookingItems.bulkAdd(items);
      await db.bookingHistory.add({ ...base, id: uid('bh'), bookingId: id, fromStatus: null, toStatus: 'Pending', paymentStatus: 'Unpaid', actorId: actor.id, actorName: actor.name, note: 'Khách tạo đơn' });
      await notify({ userId: null, audience: 'partner', partnerId: q.partnerId, title: 'Booking mới chờ xác nhận', message: `${code} · ${q.serviceName} · ${input.guest.fullName} · ${formatVND(breakdown.total)}`, link: '/partner/bookings', type: 'booking' });
      if (actor.id) await notify({ userId: actor.id, audience: 'customer', title: 'Đặt dịch vụ thành công', message: `${code} · ${q.serviceName} đang chờ xác nhận.`, link: `/account/bookings/${id}`, type: 'booking' });
      await audit(actor, 'booking.create', 'Booking', id, undefined, { code, total: breakdown.total, status: 'Pending' });
      created.push(booking);
    }

    if (allocation) {
      const c = await db.coupons.get(allocation.coupon.id);
      if (c) await db.coupons.update(c.id, { usedCount: c.usedCount + 1, updatedAt: now });
    }
    return { bookings: created, groupCode, duplicated: false };
  });
}

/* ====================================================================
 * PAYMENT (mô phỏng – không phát sinh giao dịch thật)
 * ==================================================================== */

export interface PaymentOutcome {
  bookingId: string;
  status: 'success' | 'failed' | 'pending' | 'expired' | 'skipped';
  paymentStatus: PaymentStatus;
  amount: number;
  message: string;
}

export async function processPayment(
  bookingIds: string[],
  method: PaymentMethod,
  scenario: PaymentScenario,
  actor: Actor,
): Promise<PaymentOutcome[]> {
  return db.transaction('rw', db.tables, async () => {
    const outcomes: PaymentOutcome[] = [];
    for (const id of bookingIds) {
      const b = await db.bookings.get(id);
      if (!b) continue;
      const due = b.price.total - b.paidAmount;
      const now = nowISO();
      if (method === 'pay_at_property') {
        await db.bookings.update(id, { paymentMethod: method, updatedAt: now });
        outcomes.push({ bookingId: id, status: 'skipped', paymentStatus: b.paymentStatus, amount: 0, message: 'Thanh toán tại cơ sở khi sử dụng dịch vụ.' });
        continue;
      }
      if (due <= 0) {
        outcomes.push({ bookingId: id, status: 'success', paymentStatus: b.paymentStatus, amount: 0, message: 'Đơn đã được thanh toán đủ.' });
        continue;
      }
      const ref = `SIM-${Date.now().toString(36).toUpperCase()}-${id.slice(-4).toUpperCase()}`;
      if (scenario === 'failed') {
        await db.payments.add({ id: uid('pay'), bookingId: id, method, amount: due, status: 'failed', reference: ref, isSimulated: true, note: 'Giao dịch mô phỏng thất bại', createdAt: now, updatedAt: now });
        await audit(actor, 'payment.failed', 'Booking', id, undefined, { amount: due, method });
        outcomes.push({ bookingId: id, status: 'failed', paymentStatus: b.paymentStatus, amount: 0, message: 'Thanh toán thất bại (mô phỏng). Bạn có thể thử lại trong trang đơn đặt.' });
        continue;
      }
      if (scenario === 'pending') {
        await db.payments.add({ id: uid('pay'), bookingId: id, method, amount: due, status: 'pending', reference: ref, isSimulated: true, note: 'Đang chờ xác nhận giao dịch (mô phỏng)', createdAt: now, updatedAt: now });
        outcomes.push({ bookingId: id, status: 'pending', paymentStatus: b.paymentStatus, amount: 0, message: 'Giao dịch đang chờ xử lý (mô phỏng).' });
        continue;
      }
      if (scenario === 'expired') {
        await db.payments.add({ id: uid('pay'), bookingId: id, method, amount: due, status: 'expired', reference: ref, isSimulated: true, note: 'Hết hạn thanh toán (mô phỏng)', createdAt: now, updatedAt: now });
        // Hết hạn thanh toán: tự huỷ đơn, hoàn tồn phòng
        if (b.status === 'Pending' && b.paidAmount === 0) {
          await db.bookings.update(id, { status: 'Cancelled', cancelReason: 'Hết hạn thanh toán', updatedAt: now });
          await db.bookingHistory.add({ id: uid('bh'), bookingId: id, fromStatus: b.status, toStatus: 'Cancelled', actorId: 'system', actorName: 'Hệ thống', note: 'Tự huỷ do hết hạn thanh toán', createdAt: now, updatedAt: now });
        }
        outcomes.push({ bookingId: id, status: 'expired', paymentStatus: b.paymentStatus, amount: 0, message: 'Phiên thanh toán đã hết hạn – đơn đã được huỷ tự động.' });
        continue;
      }
      const amount = scenario === 'partial' ? Math.max(1, Math.round(due * 0.3)) : due;
      const paidAmount = b.paidAmount + amount;
      const paymentStatus: PaymentStatus = paidAmount >= b.price.total ? 'Paid' : 'PartiallyPaid';
      await db.payments.add({ id: uid('pay'), bookingId: id, method, amount, status: 'success', reference: ref, isSimulated: true, note: scenario === 'partial' ? 'Đặt cọc 30% (mô phỏng)' : 'Thanh toán mô phỏng thành công', createdAt: now, updatedAt: now });
      await db.bookings.update(id, { paidAmount, paymentStatus, paymentMethod: method, updatedAt: now });
      await db.bookingHistory.add({ id: uid('bh'), bookingId: id, fromStatus: b.status, toStatus: b.status, paymentStatus, actorId: actor.id, actorName: actor.name, note: `Thanh toán ${formatVND(amount)} (mô phỏng)`, createdAt: now, updatedAt: now });
      await audit(actor, 'payment.success', 'Booking', id, { paidAmount: b.paidAmount }, { paidAmount, paymentStatus });
      outcomes.push({ bookingId: id, status: 'success', paymentStatus, amount, message: paymentStatus === 'Paid' ? 'Thanh toán thành công (mô phỏng).' : 'Đã đặt cọc 30% (mô phỏng).' });
    }
    return outcomes;
  });
}
