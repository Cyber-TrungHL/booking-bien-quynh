import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { CalendarClock, CheckCircle2, LogIn, LogOut, Printer, XCircle, Ban, UserX, Wallet, StickyNote, RotateCcw, AlertTriangle } from 'lucide-react';
import { Drawer, Modal } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Field, Input, NativeSelect, Textarea } from '@/components/ui/form';
import { Badge } from '@/components/ui/primitives';
import { BookingStatusBadge, PaymentStatusBadge } from './StatusBadges';
import { PriceSummary } from './PriceSummary';
import { BookingReceipt } from './BookingReceipt';
import { useLive } from '@/hooks/useData';
import { db } from '@/database/db';
import { useActor } from '@/stores/authStore';
import { allowedActions, processRefund, recordPayment, resolveChange, transitionBooking, updateInternalNote, resolveComplaint } from '@/services/bookingWorkflow';
import { BOOKING_STATUS_LABEL, PAYMENT_METHOD_LABEL, SERVICE_KIND_LABEL } from '@/constants/labels';
import type { BookingStatus, PaymentMethod } from '@/types/models';
import { formatDate, formatDateTime } from '@/utils/date';
import { formatVND } from '@/utils/format';

const ACTION_META: Partial<Record<BookingStatus, { label: string; icon: typeof CheckCircle2; variant: 'primary' | 'success' | 'danger' | 'outline' | 'accent'; needReason?: boolean }>> = {
  Confirmed: { label: 'Xác nhận đơn', icon: CheckCircle2, variant: 'success' },
  Rejected: { label: 'Từ chối', icon: XCircle, variant: 'danger', needReason: true },
  CheckedIn: { label: 'Check-in', icon: LogIn, variant: 'primary' },
  CheckedOut: { label: 'Check-out', icon: LogOut, variant: 'primary' },
  Completed: { label: 'Hoàn thành', icon: CheckCircle2, variant: 'success' },
  NoShow: { label: 'Khách không đến', icon: UserX, variant: 'outline' },
  Cancelled: { label: 'Huỷ đơn', icon: Ban, variant: 'danger', needReason: true },
};

/** Drawer quản lý booking dùng chung cho Đối tác & Admin. */
export function BookingManageDrawer({ bookingId, onClose, area }: { bookingId: string | null; onClose: () => void; area: 'partner' | 'admin' }) {
  const actor = useActor();
  const data = useLive(async () => {
    if (!bookingId) return null;
    const booking = await db.bookings.get(bookingId);
    if (!booking) return null;
    const [items, history, payments, refunds, complaints] = await Promise.all([
      db.bookingItems.where('bookingId').equals(bookingId).toArray(),
      db.bookingHistory.where('bookingId').equals(bookingId).sortBy('createdAt'),
      db.payments.where('bookingId').equals(bookingId).toArray(),
      db.refunds.where('bookingId').equals(bookingId).toArray(),
      db.complaints.where('bookingId').equals(bookingId).toArray(),
    ]);
    return { booking, items, history, payments, refunds, complaints };
  }, [bookingId]);

  const [pending, setPending] = useState<BookingStatus | null>(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const [payAmount, setPayAmount] = useState(0);
  const [payMethod, setPayMethod] = useState<PaymentMethod>('pay_at_property');
  const [printOpen, setPrintOpen] = useState(false);

  useEffect(() => {
    if (data?.booking) {
      setNote(data.booking.internalNote ?? '');
      setPayAmount(Math.max(0, data.booking.price.total - data.booking.paidAmount));
    }
  }, [data?.booking]);

  const run = async (fn: () => Promise<unknown>, ok: string) => {
    setBusy(true);
    try {
      await fn();
      toast.success(ok);
      return true;
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Có lỗi xảy ra');
      return false;
    } finally {
      setBusy(false);
    }
  };

  const doAction = async (to: BookingStatus) => {
    const meta = ACTION_META[to];
    if (meta?.needReason && !reason.trim()) {
      toast.error('Vui lòng nhập lý do.');
      return;
    }
    const ok = await run(() => transitionBooking(bookingId!, to, actor, { reason: reason.trim() || undefined }), `Đã chuyển sang "${BOOKING_STATUS_LABEL[to]}"`);
    if (ok) {
      setPending(null);
      setReason('');
    }
  };

  const b = data?.booking;
  return (
    <>
      <Drawer open={!!bookingId} onOpenChange={(o) => !o && onClose()} title={b ? `Booking ${b.code}` : 'Booking'} className="sm:max-w-xl md:max-w-xl">
        {!b ? (
          <p className="text-sm text-muted">Đang tải…</p>
        ) : (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center gap-2">
              <BookingStatusBadge status={b.status} />
              <PaymentStatusBadge status={b.paymentStatus} />
              <Badge tone="sand">{SERVICE_KIND_LABEL[b.kind]}</Badge>
              {b.isDemo && <Badge>Dữ liệu demo</Badge>}
            </div>

            <section className="rounded-2xl bg-slate-50 p-4 text-sm">
              <p className="font-bold text-ocean-deep">{b.serviceSnapshot.name}</p>
              <p className="mt-1 text-muted">
                {formatDate(b.startDate)}
                {b.kind === 'stay' ? ` → ${formatDate(b.endDate)}` : b.time ? ` · ${b.time}` : ''} · {b.adults} NL{b.children ? `, ${b.children} TE` : ''}
              </p>
              <p className="mt-2">
                <span className="font-semibold">{b.guest.fullName}</span> · {b.guest.phone} · {b.guest.email}
              </p>
              {b.specialRequest && <p className="mt-1 text-muted">Yêu cầu: {b.specialRequest}</p>}
              {b.rejectReason && <p className="mt-1 text-red-600">Lý do từ chối: {b.rejectReason}</p>}
              {b.cancelReason && <p className="mt-1 text-red-600">Lý do huỷ: {b.cancelReason}</p>}
              <ul className="mt-3 space-y-1 border-t border-line pt-3">
                {data.items.map((i) => (
                  <li key={i.id} className="flex justify-between gap-2">
                    <span>
                      {i.name} × {i.quantity}
                    </span>
                    <span className="tabular-nums">{formatVND(i.amount)}</span>
                  </li>
                ))}
              </ul>
            </section>

            {b.changeRequest?.status === 'pending' && (
              <section className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm">
                <p className="flex items-center gap-2 font-semibold text-amber-900">
                  <CalendarClock className="size-4" /> Yêu cầu đổi lịch
                </p>
                <p className="mt-1">
                  Sang {formatDate(b.changeRequest.newStartDate)}
                  {b.kind === 'stay' ? ` → ${formatDate(b.changeRequest.newEndDate)}` : ''}
                  {b.changeRequest.newTime ? ` · ${b.changeRequest.newTime}` : ''}
                </p>
                <p className="text-muted">Lý do: {b.changeRequest.reason}</p>
                <div className="mt-3 flex gap-2">
                  <Button size="sm" variant="success" loading={busy} onClick={() => run(() => resolveChange(b.id, true, actor), 'Đã chấp nhận đổi lịch')}>
                    Chấp nhận
                  </Button>
                  <Button size="sm" variant="outline" loading={busy} onClick={() => run(() => resolveChange(b.id, false, actor, 'Không còn chỗ trống phù hợp'), 'Đã từ chối đổi lịch')}>
                    Từ chối
                  </Button>
                </div>
              </section>
            )}

            <section>
              <h4 className="mb-2 text-sm font-bold text-ocean-deep">Xử lý đơn</h4>
              <div className="flex flex-wrap gap-2">
                {allowedActions(b).map((to) => {
                  const m = ACTION_META[to];
                  if (!m) return null;
                  return (
                    <Button key={to} size="sm" variant={m.variant} loading={busy && pending === to} onClick={() => (m.needReason ? setPending(to) : (setPending(to), doAction(to)))}>
                      <m.icon /> {m.label}
                    </Button>
                  );
                })}
                <Button size="sm" variant="outline" onClick={() => setPrintOpen(true)}>
                  <Printer /> In phiếu
                </Button>
              </div>
              {allowedActions(b).length === 0 && <p className="mt-2 text-xs text-muted">Đơn đã ở trạng thái cuối – không còn thao tác chuyển trạng thái.</p>}
              {pending && ACTION_META[pending]?.needReason && (
                <div className="mt-3 space-y-2 rounded-2xl border border-red-200 bg-red-50/60 p-3">
                  <Field label={`Lý do ${ACTION_META[pending]?.label.toLowerCase()}`} required>
                    {(id) => <Textarea id={id} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Nhập lý do…" />}
                  </Field>
                  <div className="flex gap-2">
                    <Button size="sm" variant="danger" loading={busy} onClick={() => doAction(pending)}>
                      Xác nhận {ACTION_META[pending]?.label.toLowerCase()}
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setPending(null)}>
                      Đóng
                    </Button>
                  </div>
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-line p-4">
              <h4 className="mb-3 flex items-center gap-2 text-sm font-bold text-ocean-deep">
                <Wallet className="size-4" /> Thanh toán (mô phỏng)
              </h4>
              <PriceSummary price={b.price} paidAmount={b.paidAmount} compact />
              {b.price.total - b.paidAmount > 0 && !['Cancelled', 'Rejected'].includes(b.status) && (
                <div className="mt-4 grid gap-2 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
                  <Field label="Số tiền ghi nhận">{(id) => <Input id={id} type="number" min={0} value={payAmount} onChange={(e) => setPayAmount(Number(e.target.value))} />}</Field>
                  <Field label="Phương thức">
                    {(id) => (
                      <NativeSelect id={id} value={payMethod} onChange={(e) => setPayMethod(e.target.value as PaymentMethod)}>
                        {Object.entries(PAYMENT_METHOD_LABEL).map(([k, v]) => (
                          <option key={k} value={k}>
                            {v}
                          </option>
                        ))}
                      </NativeSelect>
                    )}
                  </Field>
                  <Button size="md" loading={busy} onClick={() => run(() => recordPayment(b.id, payAmount, payMethod, actor), 'Đã ghi nhận thanh toán')}>
                    Ghi nhận
                  </Button>
                </div>
              )}
              {data.payments.length > 0 && (
                <ul className="mt-4 space-y-1 border-t border-line pt-3 text-xs">
                  {data.payments.map((p) => (
                    <li key={p.id} className="flex justify-between gap-2">
                      <span>
                        {formatDateTime(p.createdAt)} · {PAYMENT_METHOD_LABEL[p.method]} · <span className={p.status === 'success' ? 'text-emerald-700' : 'text-red-600'}>{p.status}</span>
                      </span>
                      <span className="tabular-nums">{formatVND(p.amount)}</span>
                    </li>
                  ))}
                </ul>
              )}
              {data.refunds.map((r) => (
                <div key={r.id} className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-amber-50 p-3 text-xs">
                  <span>
                    <RotateCcw className="mr-1 inline size-3.5" /> Hoàn {formatVND(r.amount)} · {r.reason} · <strong>{r.status}</strong>
                  </span>
                  {area === 'admin' && r.status === 'pending' && (
                    <span className="flex gap-1">
                      <Button size="sm" variant="success" onClick={() => run(() => processRefund(r.id, true, actor), 'Đã hoàn tiền (mô phỏng)')}>
                        Duyệt hoàn
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => run(() => processRefund(r.id, false, actor, 'Không đủ điều kiện'), 'Đã từ chối hoàn tiền')}>
                        Từ chối
                      </Button>
                    </span>
                  )}
                </div>
              ))}
            </section>

            {data.complaints.length > 0 && (
              <section className="rounded-2xl border border-red-200 p-4">
                <h4 className="mb-2 flex items-center gap-2 text-sm font-bold text-red-700">
                  <AlertTriangle className="size-4" /> Khiếu nại
                </h4>
                {data.complaints.map((c) => (
                  <div key={c.id} className="space-y-1 border-t border-line py-2 text-sm first:border-0">
                    <p className="font-semibold">
                      {c.subject} <Badge tone={c.status === 'resolved' ? 'success' : c.status === 'rejected' ? 'danger' : 'warning'}>{c.status}</Badge>
                    </p>
                    <p className="text-muted">{c.content}</p>
                    {c.resolution && <p className="text-xs text-emerald-700">Kết quả: {c.resolution}</p>}
                    {area === 'admin' && !['resolved', 'rejected'].includes(c.status) && (
                      <div className="flex flex-wrap gap-1 pt-1">
                        <Button size="sm" variant="outline" onClick={() => run(() => resolveComplaint(c.id, 'in_progress', 'Đang xác minh với đối tác', actor), 'Đã cập nhật')}>
                          Đang xử lý
                        </Button>
                        <Button size="sm" variant="success" onClick={() => run(() => resolveComplaint(c.id, 'resolved', 'Đã liên hệ và giải quyết với khách hàng', actor), 'Đã giải quyết')}>
                          Đã giải quyết
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => run(() => resolveComplaint(c.id, 'rejected', 'Khiếu nại không hợp lệ', actor), 'Đã từ chối')}>
                          Từ chối
                        </Button>
                      </div>
                    )}
                  </div>
                ))}
              </section>
            )}

            <section>
              <h4 className="mb-2 flex items-center gap-2 text-sm font-bold text-ocean-deep">
                <StickyNote className="size-4" /> Ghi chú nội bộ
              </h4>
              <Textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="Chỉ nội bộ đối tác/quản trị nhìn thấy" />
              <Button size="sm" variant="outline" className="mt-2" loading={busy} onClick={() => run(() => updateInternalNote(b.id, note, actor), 'Đã lưu ghi chú')}>
                Lưu ghi chú
              </Button>
            </section>

            <section>
              <h4 className="mb-3 text-sm font-bold text-ocean-deep">Lịch sử thay đổi</h4>
              <ol className="relative space-y-4 border-l-2 border-aqua/50 pl-5">
                {data.history.map((h) => (
                  <li key={h.id} className="relative text-sm">
                    <span className="absolute top-1 -left-[27px] size-3 rounded-full border-2 border-white bg-ocean" />
                    <p className="font-semibold">
                      {h.fromStatus && h.fromStatus !== h.toStatus ? `${BOOKING_STATUS_LABEL[h.fromStatus]} → ` : ''}
                      {BOOKING_STATUS_LABEL[h.toStatus]}
                    </p>
                    <p className="text-xs text-muted">
                      {formatDateTime(h.createdAt)} · {h.actorName}
                    </p>
                    {h.note && <p className="text-xs text-ink/70">{h.note}</p>}
                  </li>
                ))}
              </ol>
            </section>
          </div>
        )}
      </Drawer>
      <Modal
        open={printOpen}
        onOpenChange={setPrintOpen}
        title="Phiếu xác nhận"
        size="lg"
        footer={
          <Button onClick={() => window.print()}>
            <Printer /> In phiếu
          </Button>
        }
      >
        {b && data && (
          <div className="print-modal">
            <BookingReceipt booking={b} items={data.items} />
          </div>
        )}
      </Modal>
    </>
  );
}
