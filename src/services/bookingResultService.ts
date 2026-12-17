import { db } from '@/database/db';
import type { Booking, BookingItem, Payment } from '@/types/models';
import { BusinessError } from './core';

/**
 * KẾT QUẢ ĐƠN ĐÃ LƯU
 * Trang kết quả và trang tra cứu không dựa vào state điều hướng (mất khi tải lại / mở tab mới)
 * mà suy ra từ booking + bản ghi thanh toán trong IndexedDB.
 */

/** Tình trạng thanh toán của một đơn, tách bạch với việc đối tác đã xác nhận hay chưa. */
export type PaymentResult =
  | 'paid' // đã thanh toán đủ
  | 'deposit' // đã cọc / thanh toán một phần
  | 'pending' // giao dịch gần nhất đang chờ
  | 'failed' // giao dịch gần nhất thất bại
  | 'expired' // phiên thanh toán hết hạn
  | 'pay_at_property' // chọn trả tại cơ sở
  | 'unpaid' // chưa có giao dịch
  | 'refund'; // đang hoặc đã hoàn tiền

/** Tình trạng phía đối tác (trạng thái booking). */
export type PartnerResult = 'awaiting' | 'confirmed' | 'rejected' | 'cancelled' | 'closed';

export interface BookingResult {
  booking: Booking;
  items: BookingItem[];
  payments: Payment[];
  lastAttempt: Payment | null;
  payment: PaymentResult;
  partner: PartnerResult;
  due: number;
  /** Còn có thể thanh toán (đơn còn hiệu lực, còn nợ, không chọn trả tại cơ sở) */
  canPay: boolean;
  /** Đơn bị huỷ do hết hạn thanh toán: gợi ý đặt lại */
  canRebook: boolean;
}

const sortByTime = (a: Payment, b: Payment) => a.createdAt.localeCompare(b.createdAt);

export function deriveBookingResult(booking: Booking, payments: Payment[], items: BookingItem[] = []): BookingResult {
  const sorted = [...payments].sort(sortByTime);
  const lastAttempt = sorted[sorted.length - 1] ?? null;
  const due = Math.max(0, booking.price.total - booking.paidAmount);
  const expiredCancel = booking.status === 'Cancelled' && (lastAttempt?.status === 'expired' || booking.cancelReason === 'Hết hạn thanh toán');

  let payment: PaymentResult;
  if (booking.paymentStatus === 'RefundPending' || booking.paymentStatus === 'Refunded') payment = 'refund';
  else if (expiredCancel) payment = 'expired';
  else if (booking.paymentStatus === 'Paid') payment = 'paid';
  else if (booking.paymentStatus === 'PartiallyPaid') payment = 'deposit';
  else if (lastAttempt && lastAttempt.status !== 'success') payment = lastAttempt.status;
  else if (booking.paymentMethod === 'pay_at_property') payment = 'pay_at_property';
  else payment = 'unpaid';

  const partner: PartnerResult =
    booking.status === 'Pending'
      ? 'awaiting'
      : booking.status === 'Rejected'
        ? 'rejected'
        : booking.status === 'Cancelled'
          ? 'cancelled'
          : booking.status === 'NoShow'
            ? 'closed'
            : 'confirmed';

  const active = booking.status === 'Pending' || booking.status === 'Confirmed';
  return {
    booking,
    items,
    payments: sorted,
    lastAttempt,
    payment,
    partner,
    due,
    canPay: active && due > 0 && payment !== 'pay_at_property' && payment !== 'refund',
    canRebook: payment === 'expired',
  };
}

/** Tình trạng chung của một lần đặt (nhiều dịch vụ). `mixed` khi các đơn khác nhau. */
export type GroupResult = PaymentResult | 'mixed' | 'closed';

export function summarizeGroup(results: BookingResult[]): GroupResult {
  if (!results.length) return 'unpaid';
  const kinds = new Set(results.map((r) => r.payment));
  if (kinds.size === 1) {
    const [only] = kinds;
    // Đơn đã kết thúc vì lý do khác hết hạn (huỷ, từ chối) mà không có tiền liên quan
    if (only !== 'expired' && only !== 'refund' && results.every((r) => r.partner === 'cancelled' || r.partner === 'rejected' || r.partner === 'closed')) return 'closed';
    return only;
  }
  return 'mixed';
}

export async function loadBookingGroup(groupCode: string): Promise<BookingResult[]> {
  if (!groupCode) return [];
  const bookings = (await db.bookings.where('groupCode').equals(groupCode).toArray()).sort((a, b) => a.code.localeCompare(b.code));
  if (!bookings.length) return [];
  const ids = bookings.map((b) => b.id);
  const [payments, items] = await Promise.all([db.payments.where('bookingId').anyOf(ids).toArray(), db.bookingItems.where('bookingId').anyOf(ids).toArray()]);
  return bookings.map((b) =>
    deriveBookingResult(
      b,
      payments.filter((p) => p.bookingId === b.id),
      items.filter((i) => i.bookingId === b.id),
    ),
  );
}

/* ====================================================================
 * TRA CỨU ĐƠN (khách vãng lai)
 * ==================================================================== */

/** Chuẩn hoá số điện thoại VN để so khớp: bỏ ký tự không phải số, +84/84 → 0. */
export function normalizePhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  return digits.startsWith('84') && digits.length === 11 ? `0${digits.slice(2)}` : digits;
}

export function contactMatches(guest: Booking['guest'], contact: string): boolean {
  const c = contact.trim();
  if (!c) return false;
  if (c.includes('@')) return guest.email.trim().toLowerCase() === c.toLowerCase();
  const phone = normalizePhone(c);
  return phone.length >= 9 && normalizePhone(guest.phone) === phone;
}

const NOT_FOUND =
  'Không tìm thấy đơn khớp với mã và email/số điện thoại đã nhập trong dữ liệu của trình duyệt này. Kiểm tra lại thông tin, hoặc mở trên đúng trình duyệt đã dùng để đặt.';

/**
 * Tra cứu bằng mã đơn (BQ-…) hoặc mã nhóm (GR-…) KÈM email hoặc số điện thoại đã dùng khi đặt.
 * Chỉ mã đơn thôi không đủ để xem thông tin khách. Không thay đổi chủ sở hữu đơn
 * (không gắn đơn vào tài khoản dù trùng email). Trả về mã nhóm để mở trang kết quả.
 */
export async function lookupBookingGroup(code: string, contact: string): Promise<string> {
  const normalized = code.trim().toUpperCase();
  if (!/^(BQ|GR)-[A-Z0-9]{4,}$/.test(normalized)) throw new BusinessError('Mã đơn có dạng BQ-XXXXXX hoặc mã nhóm GR-XXXXXX.', 'LOOKUP_INVALID');
  if (!contact.trim()) throw new BusinessError('Vui lòng nhập email hoặc số điện thoại đã dùng khi đặt.', 'LOOKUP_INVALID');
  const bookings = normalized.startsWith('GR-')
    ? await db.bookings.where('groupCode').equals(normalized).toArray()
    : await db.bookings.where('code').equals(normalized).toArray();
  const match = bookings.find((b) => contactMatches(b.guest, contact));
  if (!match) throw new BusinessError(NOT_FOUND, 'LOOKUP_NOT_FOUND');
  return match.groupCode;
}
