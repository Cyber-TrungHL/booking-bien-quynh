import type { Booking, BookingItem } from '@/types/models';
import { LogoMark } from '@/components/brand/Logo';
import { PriceSummary } from './PriceSummary';
import { BookingStatusBadge, PaymentStatusBadge } from './StatusBadges';
import { PAYMENT_METHOD_LABEL, SERVICE_KIND_LABEL, CANCELLATION_LABEL } from '@/constants/labels';
import { diffDays, formatDate, formatDateTime } from '@/utils/date';
import { formatVND } from '@/utils/format';

/** Phiếu xác nhận Booking – thân thiện khi in (window.print). */
export function BookingReceipt({ booking, items }: { booking: Booking; items: BookingItem[] }) {
  const nights = booking.kind === 'stay' ? diffDays(booking.startDate, booking.endDate) : 0;
  return (
    <article className="print-area rounded-3xl border border-line bg-white p-6 sm:p-8">
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-dashed border-line pb-5">
        <div className="flex items-center gap-3">
          <LogoMark className="size-11" />
          <div>
            <p className="font-display text-sm font-extrabold tracking-[0.12em] text-ocean-deep">BOOKING BIỂN QUỲNH</p>
            <p className="text-xs text-muted">Phiếu xác nhận đặt dịch vụ · Bản mô phỏng</p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-xs text-muted">Mã booking</p>
          <p className="font-mono text-2xl font-bold tracking-wider text-ocean">{booking.code}</p>
          <p className="text-xs text-muted">Tạo lúc {formatDateTime(booking.createdAt)}</p>
        </div>
      </header>

      <section className="grid gap-6 py-6 sm:grid-cols-2">
        <div className="space-y-1.5 text-sm">
          <p className="eyebrow text-ocean">{SERVICE_KIND_LABEL[booking.kind]}</p>
          <h3 className="text-lg font-bold text-ocean-deep">{booking.serviceSnapshot.name}</h3>
          <p className="text-muted">{booking.serviceSnapshot.address}</p>
          <div className="flex flex-wrap gap-2 pt-1">
            <BookingStatusBadge status={booking.status} />
            <PaymentStatusBadge status={booking.paymentStatus} />
          </div>
        </div>
        <dl className="grid grid-cols-2 gap-3 text-sm">
          <div>
            <dt className="text-xs text-muted">{booking.kind === 'stay' ? 'Nhận phòng' : 'Ngày sử dụng'}</dt>
            <dd className="font-semibold">{formatDate(booking.startDate)}{booking.time ? ` · ${booking.time}` : ''}</dd>
          </div>
          {booking.kind === 'stay' && (
            <div>
              <dt className="text-xs text-muted">Trả phòng</dt>
              <dd className="font-semibold">
                {formatDate(booking.endDate)} · {nights} đêm
              </dd>
            </div>
          )}
          <div>
            <dt className="text-xs text-muted">Số khách</dt>
            <dd className="font-semibold">
              {booking.adults} người lớn{booking.children ? `, ${booking.children} trẻ em` : ''}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted">Thanh toán</dt>
            <dd className="font-semibold">{PAYMENT_METHOD_LABEL[booking.paymentMethod]}</dd>
          </div>
          <div className="col-span-2">
            <dt className="text-xs text-muted">Khách hàng</dt>
            <dd className="font-semibold">
              {booking.guest.fullName} · {booking.guest.phone} · {booking.guest.email}
            </dd>
          </div>
        </dl>
      </section>

      <section className="rounded-2xl bg-slate-50 p-4">
        <table className="w-full text-sm">
          <thead className="text-left text-xs text-muted">
            <tr>
              <th className="pb-2">Hạng mục</th>
              <th className="pb-2 text-right">SL</th>
              <th className="pb-2 text-right">Đơn giá</th>
              <th className="pb-2 text-right">Thành tiền</th>
            </tr>
          </thead>
          <tbody>
            {items.map((i) => (
              <tr key={i.id} className="border-t border-line/70">
                <td className="py-2">
                  {i.name}
                  {i.nights > 0 && i.type === 'room' ? <span className="text-muted"> · {i.nights} đêm</span> : null}
                </td>
                <td className="py-2 text-right tabular-nums">{i.quantity}</td>
                <td className="py-2 text-right tabular-nums">{formatVND(i.unitPrice)}</td>
                <td className="py-2 text-right font-medium tabular-nums">{formatVND(i.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="grid gap-6 pt-6 sm:grid-cols-2">
        <div className="space-y-2 text-xs text-muted">
          <p>
            <strong className="text-ink">Chính sách huỷ:</strong> {CANCELLATION_LABEL[booking.serviceSnapshot.cancellationPolicy]}
          </p>
          {booking.couponCode && (
            <p>
              <strong className="text-ink">Mã khuyến mãi:</strong> {booking.couponCode}
            </p>
          )}
          {booking.specialRequest && (
            <p>
              <strong className="text-ink">Yêu cầu đặc biệt:</strong> {booking.specialRequest}
            </p>
          )}
          <p className="rounded-xl bg-amber-50 p-3 text-amber-800">
            Đây là phiếu xác nhận MÔ PHỎNG phục vụ trình diễn. Không có giá trị sử dụng thực tế và không phát sinh giao dịch tài chính.
          </p>
        </div>
        <PriceSummary price={booking.price} paidAmount={booking.paidAmount} />
      </section>
    </article>
  );
}
