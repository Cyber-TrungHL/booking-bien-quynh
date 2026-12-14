import { db } from '@/database/db';
import type { Booking, BookingStatus, ISODate, PaymentStatus, PaymentMethod, Review } from '@/types/models';
import { audit, BusinessError, getSettings, notify, type Actor } from './core';
import { commissionFor, quoteRefund, quoteStay, buildBreakdown } from './pricing';
import { minAvailable, restaurantCapacity, restaurantSlotLoad } from './inventoryService';
import { BOOKING_STATUS_LABEL } from '@/constants/labels';
import { diffDays, nowISO, todayISO } from '@/utils/date';
import { uid } from '@/utils/id';
import { formatVND } from '@/utils/format';

/**
 * MÁY TRẠNG THÁI BOOKING
 * Trạng thái thanh toán (PaymentStatus) được quản lý ĐỘC LẬP với trạng thái booking.
 */
export const TRANSITIONS: Record<BookingStatus, BookingStatus[]> = {
  Pending: ['Confirmed', 'Rejected', 'Cancelled'],
  Confirmed: ['CheckedIn', 'Completed', 'Cancelled', 'NoShow'],
  CheckedIn: ['CheckedOut'],
  CheckedOut: ['Completed'],
  Completed: [],
  Cancelled: [],
  Rejected: [],
  NoShow: [],
};

export function canTransition(b: Pick<Booking, 'status' | 'kind'>, to: BookingStatus): boolean {
  if (!TRANSITIONS[b.status].includes(to)) return false;
  // Check-in/Check-out chỉ áp dụng cho lưu trú; nhà hàng/tour hoàn thành trực tiếp
  if ((to === 'CheckedIn' || to === 'CheckedOut') && b.kind !== 'stay') return false;
  if (to === 'Completed' && b.kind === 'stay' && b.status === 'Confirmed') return false;
  return true;
}

export function allowedActions(b: Pick<Booking, 'status' | 'kind'>): BookingStatus[] {
  return TRANSITIONS[b.status].filter((s) => canTransition(b, s));
}

async function writeHistory(b: Booking, to: BookingStatus, actor: Actor, note?: string, paymentStatus?: PaymentStatus) {
  const now = nowISO();
  await db.bookingHistory.add({ id: uid('bh'), bookingId: b.id, fromStatus: b.status, toStatus: to, paymentStatus, actorId: actor.id, actorName: actor.name, note, createdAt: now, updatedAt: now });
}

async function accrueCommission(b: Booking) {
  const exists = await db.commissions.where('bookingId').equals(b.id).first();
  if (exists) return;
  const partner = await db.partners.get(b.partnerId);
  const settings = await getSettings();
  const rate = partner?.commissionRate ?? settings.defaultCommissionRate;
  const now = nowISO();
  await db.commissions.add({ id: uid('cm'), bookingId: b.id, partnerId: b.partnerId, bookingTotal: b.price.total, rate, amount: commissionFor(b.price.total, rate), status: 'accrued', settlementId: null, createdAt: now, updatedAt: now });
}

export interface TransitionOptions {
  note?: string;
  reason?: string;
  today?: ISODate;
}

/** Chuyển trạng thái theo quy tắc nghiệp vụ. */
export async function transitionBooking(bookingId: string, to: BookingStatus, actor: Actor, opts: TransitionOptions = {}): Promise<Booking> {
  if (to === 'Cancelled') return cancelBooking(bookingId, actor, opts.reason ?? opts.note ?? 'Huỷ đơn', { force: actor.role !== 'customer', today: opts.today });
  return db.transaction('rw', db.tables, async () => {
    const b = await db.bookings.get(bookingId);
    if (!b) throw new BusinessError('Không tìm thấy booking.', 'NOT_FOUND');
    if (actor.role === 'partner' && b.partnerId !== actor.partnerId) throw new BusinessError('Bạn không có quyền với booking này.', 'FORBIDDEN');
    if (!canTransition(b, to))
      throw new BusinessError(`Không thể chuyển từ "${BOOKING_STATUS_LABEL[b.status]}" sang "${BOOKING_STATUS_LABEL[to]}".`, 'INVALID_TRANSITION');
    const today = opts.today ?? todayISO();
    if (to === 'CheckedIn' && b.startDate > today) throw new BusinessError('Chưa đến ngày nhận phòng.', 'TOO_EARLY');
    if (to === 'Rejected' && !opts.reason?.trim()) throw new BusinessError('Vui lòng nhập lý do từ chối.', 'REASON_REQUIRED');

    const patch: Partial<Booking> = { status: to, updatedAt: nowISO() };
    let paymentStatus: PaymentStatus | undefined;
    if (to === 'Rejected') {
      patch.rejectReason = opts.reason;
      if (b.paidAmount > 0) {
        paymentStatus = 'RefundPending';
        patch.paymentStatus = paymentStatus;
        await db.refunds.add({ id: uid('rf'), bookingId: b.id, amount: b.paidAmount, reason: `Đối tác từ chối: ${opts.reason}`, status: 'pending', isSimulated: true, createdAt: nowISO(), updatedAt: nowISO() });
      }
    }
    await db.bookings.update(b.id, patch);
    await writeHistory(b, to, actor, opts.note ?? opts.reason, paymentStatus);
    const updated = { ...b, ...patch } as Booking;
    if (to === 'CheckedOut' || to === 'Completed') await accrueCommission(updated);
    if (b.userId)
      await notify({ userId: b.userId, audience: 'customer', title: `Đơn ${b.code}: ${BOOKING_STATUS_LABEL[to]}`, message: `${b.serviceSnapshot.name}${opts.reason ? ` – ${opts.reason}` : ''}`, link: `/account/bookings/${b.id}`, type: 'booking' });
    await audit(actor, `booking.${to.toLowerCase()}`, 'Booking', b.id, { status: b.status }, { status: to }, opts.reason);
    return updated;
  });
}

/* ---------------- HUỶ ĐƠN + HOÀN TIỀN ---------------- */
export async function previewCancellation(b: Booking, today = todayISO()) {
  const settings = await getSettings();
  return quoteRefund(b.serviceSnapshot.cancellationPolicy, b.paidAmount, b.startDate, today, settings);
}

export async function cancelBooking(
  bookingId: string,
  actor: Actor,
  reason: string,
  opts: { force?: boolean; today?: ISODate } = {},
): Promise<Booking> {
  const settings = await getSettings();
  return db.transaction('rw', db.tables, async () => {
    const b = await db.bookings.get(bookingId);
    if (!b) throw new BusinessError('Không tìm thấy booking.', 'NOT_FOUND');
    if (actor.role === 'customer' && b.userId !== actor.id) throw new BusinessError('Bạn không có quyền huỷ đơn này.', 'FORBIDDEN');
    if (actor.role === 'partner' && b.partnerId !== actor.partnerId) throw new BusinessError('Bạn không có quyền với booking này.', 'FORBIDDEN');
    if (!['Pending', 'Confirmed'].includes(b.status)) throw new BusinessError('Chỉ có thể huỷ đơn đang chờ hoặc đã xác nhận.', 'INVALID_TRANSITION');
    const today = opts.today ?? todayISO();
    if (!opts.force && b.startDate < today) throw new BusinessError('Không thể huỷ đơn đã qua ngày sử dụng.', 'TOO_LATE');
    const quote = quoteRefund(b.serviceSnapshot.cancellationPolicy, b.paidAmount, b.startDate, today, settings);
    // Đối tác/Admin huỷ: hoàn 100%
    const refundAmount = actor.role === 'customer' ? quote.refundAmount : b.paidAmount;
    const now = nowISO();
    let paymentStatus: PaymentStatus = b.paymentStatus;
    if (refundAmount > 0) {
      paymentStatus = 'RefundPending';
      await db.refunds.add({ id: uid('rf'), bookingId: b.id, amount: refundAmount, reason, status: 'pending', isSimulated: true, createdAt: now, updatedAt: now });
    }
    const patch: Partial<Booking> = { status: 'Cancelled', cancelReason: reason, paymentStatus, updatedAt: now };
    await db.bookings.update(b.id, patch);
    await writeHistory(b, 'Cancelled', actor, `${reason}${refundAmount ? ` · Hoàn ${formatVND(refundAmount)}` : ''}`, paymentStatus);
    // Tồn phòng được hoàn tự động vì booking Cancelled không còn giữ tồn (xem inventoryService.HOLDING_STATUSES)
    await notify({ userId: null, audience: 'partner', partnerId: b.partnerId, title: `Đơn ${b.code} đã bị huỷ`, message: `${b.serviceSnapshot.name} · ${reason}`, link: '/partner/bookings', type: 'booking' });
    if (b.userId && actor.role !== 'customer')
      await notify({ userId: b.userId, audience: 'customer', title: `Đơn ${b.code} đã bị huỷ`, message: reason, link: `/account/bookings/${b.id}`, type: 'booking' });
    await audit(actor, 'booking.cancel', 'Booking', b.id, { status: b.status }, { status: 'Cancelled', refundAmount }, reason);
    return { ...b, ...patch } as Booking;
  });
}

/* ---------------- HOÀN TIỀN (ADMIN) ---------------- */
export async function processRefund(refundId: string, approve: boolean, actor: Actor, note?: string): Promise<void> {
  await db.transaction('rw', db.tables, async () => {
    const rf = await db.refunds.get(refundId);
    if (!rf || rf.status !== 'pending') throw new BusinessError('Yêu cầu hoàn tiền không hợp lệ.', 'INVALID');
    const b = await db.bookings.get(rf.bookingId);
    if (!b) throw new BusinessError('Không tìm thấy booking.', 'NOT_FOUND');
    const now = nowISO();
    await db.refunds.update(rf.id, { status: approve ? 'completed' : 'rejected', processedBy: actor.id, updatedAt: now });
    const paymentStatus: PaymentStatus = approve ? 'Refunded' : b.paidAmount >= b.price.total ? 'Paid' : b.paidAmount > 0 ? 'PartiallyPaid' : 'Unpaid';
    await db.bookings.update(b.id, { paymentStatus, updatedAt: now });
    await writeHistory(b, b.status, actor, approve ? `Đã hoàn ${formatVND(rf.amount)} (mô phỏng)` : `Từ chối hoàn tiền${note ? `: ${note}` : ''}`, paymentStatus);
    const cm = await db.commissions.where('bookingId').equals(b.id).first();
    if (cm && approve) await db.commissions.update(cm.id, { status: 'reversed', updatedAt: now });
    if (b.userId) await notify({ userId: b.userId, audience: 'customer', title: approve ? 'Đã hoàn tiền' : 'Yêu cầu hoàn tiền bị từ chối', message: `${b.code} · ${formatVND(rf.amount)} (mô phỏng)`, link: `/account/bookings/${b.id}`, type: 'payment' });
    await audit(actor, approve ? 'refund.complete' : 'refund.reject', 'Refund', rf.id, { status: 'pending' }, { status: approve ? 'completed' : 'rejected' }, note);
  });
}

/* ---------------- GHI NHẬN THANH TOÁN (ĐỐI TÁC) ---------------- */
export async function recordPayment(bookingId: string, amount: number, method: PaymentMethod, actor: Actor): Promise<void> {
  if (amount <= 0) throw new BusinessError('Số tiền phải lớn hơn 0.', 'INVALID_AMOUNT');
  await db.transaction('rw', db.tables, async () => {
    const b = await db.bookings.get(bookingId);
    if (!b) throw new BusinessError('Không tìm thấy booking.', 'NOT_FOUND');
    const due = b.price.total - b.paidAmount;
    if (amount > due) throw new BusinessError(`Số tiền vượt quá số còn phải thu (${formatVND(due)}).`, 'INVALID_AMOUNT');
    const paidAmount = b.paidAmount + amount;
    const paymentStatus: PaymentStatus = paidAmount >= b.price.total ? 'Paid' : 'PartiallyPaid';
    const now = nowISO();
    await db.payments.add({ id: uid('pay'), bookingId, method, amount, status: 'success', reference: `REC-${Date.now().toString(36).toUpperCase()}`, isSimulated: true, note: `Ghi nhận bởi ${actor.name}`, createdAt: now, updatedAt: now });
    await db.bookings.update(bookingId, { paidAmount, paymentStatus, updatedAt: now });
    await writeHistory(b, b.status, actor, `Ghi nhận thanh toán ${formatVND(amount)}`, paymentStatus);
    await audit(actor, 'payment.record', 'Booking', bookingId, { paidAmount: b.paidAmount }, { paidAmount, paymentStatus });
  });
}

/* ---------------- ĐỔI LỊCH ---------------- */
export async function requestChange(bookingId: string, actor: Actor, newStartDate: ISODate, newEndDate: ISODate, reason: string, newTime?: string): Promise<void> {
  const b = await db.bookings.get(bookingId);
  if (!b) throw new BusinessError('Không tìm thấy booking.', 'NOT_FOUND');
  if (b.userId !== actor.id && actor.role === 'customer') throw new BusinessError('Bạn không có quyền với đơn này.', 'FORBIDDEN');
  if (!['Pending', 'Confirmed'].includes(b.status)) throw new BusinessError('Chỉ đổi lịch được với đơn đang chờ hoặc đã xác nhận.', 'INVALID');
  if (b.changeRequest?.status === 'pending') throw new BusinessError('Đơn đang có một yêu cầu đổi lịch chờ xử lý.', 'DUPLICATE');
  const today = todayISO();
  if (newStartDate < today) throw new BusinessError('Ngày mới không được ở quá khứ.', 'PAST_DATE');
  if (b.kind === 'stay' && newEndDate <= newStartDate) throw new BusinessError('Ngày trả phòng phải sau ngày nhận phòng.', 'INVALID_RANGE');
  if (!reason.trim()) throw new BusinessError('Vui lòng nhập lý do đổi lịch.', 'REASON_REQUIRED');
  const changeRequest = { newStartDate, newEndDate: b.kind === 'stay' ? newEndDate : newStartDate, newTime, reason, status: 'pending' as const, requestedAt: nowISO() };
  await db.bookings.update(bookingId, { changeRequest, updatedAt: nowISO() });
  await notify({ userId: null, audience: 'partner', partnerId: b.partnerId, title: `Yêu cầu đổi lịch ${b.code}`, message: `${b.guest.fullName}: ${reason}`, link: '/partner/bookings', type: 'booking' });
  await audit(actor, 'booking.change_request', 'Booking', bookingId, undefined, changeRequest);
}

export async function resolveChange(bookingId: string, approve: boolean, actor: Actor, note?: string): Promise<void> {
  const settings = await getSettings();
  await db.transaction('rw', db.tables, async () => {
    const b = await db.bookings.get(bookingId);
    if (!b?.changeRequest || b.changeRequest.status !== 'pending') throw new BusinessError('Không có yêu cầu đổi lịch chờ xử lý.', 'INVALID');
    const cr = b.changeRequest;
    const now = nowISO();
    if (!approve) {
      await db.bookings.update(b.id, { changeRequest: { ...cr, status: 'rejected', resolvedAt: now, resolveNote: note ?? null }, updatedAt: now });
    } else {
      const patch: Partial<Booking> = { startDate: cr.newStartDate, endDate: cr.newEndDate, changeRequest: { ...cr, status: 'approved', resolvedAt: now, resolveNote: note ?? null }, updatedAt: now };
      if (b.kind === 'stay') {
        const items = await db.bookingItems.where('bookingId').equals(b.id).toArray();
        const roomItem = items.find((i) => i.type === 'room');
        if (roomItem) {
          const avail = await minAvailable(roomItem.refId, cr.newStartDate, cr.newEndDate, b.id);
          if (avail < roomItem.quantity) throw new BusinessError('Không đủ phòng trống cho ngày mới.', 'SOLD_OUT');
          const rt = await db.roomTypes.get(roomItem.refId);
          if (rt) {
            const [rates, overrides] = await Promise.all([db.roomRates.where('propertyId').equals(rt.propertyId).toArray(), db.roomInventory.where('roomTypeId').equals(rt.id).toArray()]);
            const q = quoteStay({ roomType: rt, checkIn: cr.newStartDate, checkOut: cr.newEndDate, rooms: roomItem.quantity, adults: b.adults, children: b.children, ctx: { rates, overrides, settings }, settings });
            const nights = diffDays(cr.newStartDate, cr.newEndDate);
            const addonSubtotal = b.price.addonSubtotal;
            patch.price = buildBreakdown({ roomSubtotal: q.roomSubtotal, addonSubtotal, surcharge: q.surcharge, discount: b.price.discount, nightly: q.nightly, settings: { serviceFeeRate: b.price.serviceFeeRate, taxRate: b.price.taxRate } });
            await db.bookingItems.update(roomItem.id, { nights, amount: q.roomSubtotal, unitPrice: Math.round(q.roomSubtotal / Math.max(1, nights * roomItem.quantity)), updatedAt: now });
            const newTotal = patch.price.total;
            patch.paymentStatus = b.paidAmount >= newTotal ? 'Paid' : b.paidAmount > 0 ? 'PartiallyPaid' : 'Unpaid';
          }
        }
      } else if (b.kind === 'restaurant') {
        const time = cr.newTime ?? b.time ?? '18:00';
        const cap = await restaurantCapacity(b.serviceId);
        const load = await restaurantSlotLoad(b.serviceId, cr.newStartDate, time, b.id);
        if (load + b.adults + b.children > cap) throw new BusinessError('Khung giờ mới đã kín chỗ.', 'SOLD_OUT');
        patch.time = time;
      } else {
        const t = await db.tours.get(b.serviceId);
        const sched = (await db.tourSchedules.where('tourId').equals(b.serviceId).toArray()).find((s) => s.date === cr.newStartDate && s.status === 'open');
        if (!t || !sched) throw new BusinessError('Không có lịch khởi hành vào ngày mới.', 'SCHEDULE_CLOSED');
        const items = await db.bookingItems.where('bookingId').equals(b.id).toArray();
        for (const it of items) await db.bookingItems.update(it.id, { refId: sched.id, updatedAt: now });
        patch.time = sched.startTime;
      }
      await db.bookings.update(b.id, patch);
      await writeHistory(b, b.status, actor, `Đổi lịch sang ${cr.newStartDate}${b.kind === 'stay' ? ` → ${cr.newEndDate}` : ''}`);
    }
    if (b.userId) await notify({ userId: b.userId, audience: 'customer', title: approve ? 'Yêu cầu đổi lịch được chấp nhận' : 'Yêu cầu đổi lịch bị từ chối', message: `${b.code}${note ? ` – ${note}` : ''}`, link: `/account/bookings/${b.id}`, type: 'booking' });
    await audit(actor, approve ? 'booking.change_approve' : 'booking.change_reject', 'Booking', b.id, { startDate: b.startDate, endDate: b.endDate }, { startDate: cr.newStartDate, endDate: cr.newEndDate });
  });
}

export async function updateInternalNote(bookingId: string, note: string, actor: Actor) {
  const b = await db.bookings.get(bookingId);
  await db.bookings.update(bookingId, { internalNote: note, updatedAt: nowISO() });
  await audit(actor, 'booking.note', 'Booking', bookingId, { internalNote: b?.internalNote }, { internalNote: note });
}

/* ---------------- ĐÁNH GIÁ ---------------- */
export async function recalcRating(kind: Review['serviceKind'], serviceId: string) {
  const rs = (await db.reviews.where('serviceId').equals(serviceId).toArray()).filter((r) => r.status !== 'hidden');
  const ratingCount = rs.length;
  const ratingAvg = ratingCount ? +(rs.reduce((a, r) => a + r.rating, 0) / ratingCount).toFixed(1) : 0;
  const table = kind === 'stay' ? db.properties : kind === 'restaurant' ? db.restaurants : db.tours;
  await table.update(serviceId, { ratingAvg, ratingCount });
}

export async function submitReview(bookingId: string, actor: Actor, rating: number, title: string, content: string): Promise<Review> {
  return db.transaction('rw', db.tables, async () => {
    const b = await db.bookings.get(bookingId);
    if (!b) throw new BusinessError('Không tìm thấy booking.', 'NOT_FOUND');
    if (b.userId !== actor.id) throw new BusinessError('Bạn chỉ có thể đánh giá đơn của mình.', 'FORBIDDEN');
    if (!['CheckedOut', 'Completed'].includes(b.status)) throw new BusinessError('Chỉ đánh giá được sau khi hoàn thành dịch vụ.', 'NOT_COMPLETED');
    if (b.reviewed) throw new BusinessError('Bạn đã đánh giá đơn này.', 'DUPLICATE');
    if (rating < 1 || rating > 5) throw new BusinessError('Điểm đánh giá từ 1 đến 5.', 'INVALID');
    if (content.trim().length < 10) throw new BusinessError('Nội dung đánh giá tối thiểu 10 ký tự.', 'INVALID');
    const now = nowISO();
    const review: Review = { id: uid('rv'), bookingId, userId: actor.id, authorName: actor.name, serviceKind: b.kind, serviceId: b.serviceId, partnerId: b.partnerId, rating, title: title.trim() || 'Đánh giá', content: content.trim(), status: 'published', isDemo: false, createdAt: now, updatedAt: now };
    await db.reviews.add(review);
    await db.bookings.update(bookingId, { reviewed: true, updatedAt: now });
    await recalcRating(b.kind, b.serviceId);
    await notify({ userId: null, audience: 'partner', partnerId: b.partnerId, title: `Đánh giá mới ${rating}★`, message: `${b.serviceSnapshot.name}: ${review.title}`, link: '/partner/reviews', type: 'review' });
    await audit(actor, 'review.create', 'Review', review.id, undefined, { rating });
    return review;
  });
}

/* ---------------- KHIẾU NẠI ---------------- */
export async function fileComplaint(bookingId: string, actor: Actor, subject: string, content: string) {
  if (!subject.trim() || !content.trim()) throw new BusinessError('Vui lòng nhập tiêu đề và nội dung khiếu nại.', 'INVALID');
  const now = nowISO();
  const id = uid('cpl');
  await db.complaints.add({ id, bookingId, userId: actor.id, subject, content, status: 'open', createdAt: now, updatedAt: now });
  await notify({ userId: null, audience: 'admin', title: 'Khiếu nại mới', message: subject, link: '/admin/bookings', type: 'complaint' });
  await audit(actor, 'complaint.create', 'Complaint', id, undefined, { subject });
}

export async function resolveComplaint(id: string, status: 'in_progress' | 'resolved' | 'rejected', resolution: string, actor: Actor) {
  const c = await db.complaints.get(id);
  if (!c) throw new BusinessError('Không tìm thấy khiếu nại.', 'NOT_FOUND');
  await db.complaints.update(id, { status, resolution, updatedAt: nowISO() });
  if (c.userId) await notify({ userId: c.userId, audience: 'customer', title: 'Cập nhật khiếu nại', message: `${c.subject}: ${resolution}`, link: `/account/bookings/${c.bookingId}`, type: 'complaint' });
  await audit(actor, 'complaint.update', 'Complaint', id, { status: c.status }, { status, resolution });
}
