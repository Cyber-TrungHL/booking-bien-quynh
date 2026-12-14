import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { ArrowLeft, CalendarClock, CreditCard, MessageSquareWarning, Printer, Star, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Field, Input, NativeSelect, Textarea } from '@/components/ui/form';
import { Card, EmptyState, Skeleton, Badge } from '@/components/ui/primitives';
import { Modal } from '@/components/ui/dialog';
import { BookingReceipt } from '@/components/booking/BookingReceipt';
import { useActor, useAuthStore } from '@/stores/authStore';
import { useLive, useSettings } from '@/hooks/useData';
import { db } from '@/database/db';
import { cancelBooking, fileComplaint, previewCancellation, requestChange, submitReview } from '@/services/bookingWorkflow';
import { processPayment } from '@/services/bookingService';
import { usePageTitle } from '@/app/SeoManager';
import { PAYMENT_METHOD_LABEL, BOOKING_STATUS_LABEL } from '@/constants/labels';
import { addDays, diffDays, formatDate, formatDateTime, todayISO } from '@/utils/date';
import { cn, formatVND } from '@/utils/format';
import type { PaymentMethod } from '@/types/models';
import type { PaymentScenario } from '@/types/cart';
import type { RefundQuote } from '@/services/pricing';
import { DemoPaymentNotice, SCENARIOS } from '@/features/booking/CheckoutPage';

type Dialog = null | 'cancel' | 'change' | 'review' | 'complaint' | 'pay';

const errMsg = (e: unknown) => (e instanceof Error ? e.message : 'Đã có lỗi xảy ra');

export default function AccountBookingDetailPage() {
  const { id = '' } = useParams();
  const user = useAuthStore((s) => s.user);
  const actor = useActor();
  const settings = useSettings();
  const data = useLive(async () => {
    const b = await db.bookings.get(id);
    if (!b) return { b: null };
    const [items, history, payments, complaints, refunds] = await Promise.all([
      db.bookingItems.where('bookingId').equals(id).toArray(),
      db.bookingHistory.where('bookingId').equals(id).toArray(),
      db.payments.where('bookingId').equals(id).toArray(),
      db.complaints.where('bookingId').equals(id).toArray(),
      db.refunds.where('bookingId').equals(id).toArray(),
    ]);
    return { b, items, history: history.sort((x, y) => x.createdAt.localeCompare(y.createdAt)), payments, complaints, refunds };
  }, [id]);
  usePageTitle(data?.b ? `Đơn ${data.b.code}` : 'Chi tiết đơn');

  const [dialog, setDialog] = useState<Dialog>(null);
  const [busy, setBusy] = useState(false);
  const [reason, setReason] = useState('');
  const [refund, setRefund] = useState<RefundQuote | null>(null);
  const [newStart, setNewStart] = useState('');
  const [newEnd, setNewEnd] = useState('');
  const [newTime, setNewTime] = useState('');
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [method, setMethod] = useState<PaymentMethod>('vietqr');
  const [scenario, setScenario] = useState<PaymentScenario>('success');

  if (!data) return <div className="container-x pt-28"><Skeleton className="h-96" /></div>;
  const { b } = data;
  if (!b || (b.userId !== user?.id && user?.role === 'customer')) {
    return (
      <div className="container-x pt-32 pb-20">
        <EmptyState title="Không tìm thấy đơn" description="Đơn không tồn tại hoặc không thuộc tài khoản của bạn." action={<Button asChild><Link to="/account/bookings">Về danh sách đơn</Link></Button>} />
      </div>
    );
  }

  const canCancel = ['Pending', 'Confirmed'].includes(b.status);
  const canChange = canCancel && b.changeRequest?.status !== 'pending';
  const canReview = ['CheckedOut', 'Completed'].includes(b.status) && !b.reviewed;
  const due = b.price.total - b.paidAmount;
  const canPay = ['Pending', 'Confirmed'].includes(b.status) && due > 0;
  const nights = b.kind === 'stay' ? diffDays(b.startDate, b.endDate) : 0;

  const run = async (fn: () => Promise<unknown>, ok: string) => {
    setBusy(true);
    try {
      await fn();
      toast.success(ok);
      setDialog(null);
      setReason('');
      setTitle('');
      setContent('');
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  const openCancel = async () => {
    setRefund(await previewCancellation(b));
    setDialog('cancel');
  };

  const openChange = () => {
    setNewStart(b.startDate);
    setNewEnd(b.endDate);
    setNewTime(b.time ?? '');
    setDialog('change');
  };

  const enabledMethods = (Object.keys(PAYMENT_METHOD_LABEL) as PaymentMethod[]).filter((m) => m !== 'pay_at_property' && settings.paymentMethods[m]);

  return (
    <div className="container-x max-w-5xl pt-28 pb-20">
      <Button variant="ghost" asChild className="mb-4 -ml-3">
        <Link to="/account/bookings">
          <ArrowLeft /> Đơn của tôi
        </Link>
      </Button>

      {b.changeRequest && (
        <Card className={cn('mb-4 p-4 text-sm', b.changeRequest.status === 'pending' ? 'border-amber-300 bg-amber-50' : 'bg-slate-50')}>
          <p className="font-semibold">
            Yêu cầu đổi lịch:{' '}
            <Badge tone={b.changeRequest.status === 'approved' ? 'success' : b.changeRequest.status === 'rejected' ? 'danger' : 'warning'}>
              {b.changeRequest.status === 'approved' ? 'Đã chấp thuận' : b.changeRequest.status === 'rejected' ? 'Bị từ chối' : 'Chờ đối tác xử lý'}
            </Badge>
          </p>
          <p className="mt-1 text-muted">
            Sang {formatDate(b.changeRequest.newStartDate)}
            {b.changeRequest.newEndDate !== b.changeRequest.newStartDate && ` → ${formatDate(b.changeRequest.newEndDate)}`} · Lý do: {b.changeRequest.reason}
            {b.changeRequest.resolveNote && ` · Phản hồi: ${b.changeRequest.resolveNote}`}
          </p>
        </Card>
      )}

      <div className="no-print mb-6 flex flex-wrap gap-2">
        {canPay && (
          <Button onClick={() => setDialog('pay')}>
            <CreditCard /> Thanh toán {formatVND(due)}
          </Button>
        )}
        {canChange && (
          <Button variant="secondary" onClick={openChange}>
            <CalendarClock /> Đổi lịch
          </Button>
        )}
        {canCancel && (
          <Button variant="outline" onClick={openCancel}>
            <XCircle /> Huỷ đơn
          </Button>
        )}
        {canReview && (
          <Button variant="accent" onClick={() => setDialog('review')}>
            <Star /> Đánh giá
          </Button>
        )}
        <Button variant="ghost" onClick={() => setDialog('complaint')}>
          <MessageSquareWarning /> Gửi khiếu nại
        </Button>
        <Button variant="ghost" onClick={() => window.print()}>
          <Printer /> In phiếu
        </Button>
      </div>

      <BookingReceipt booking={b} items={data.items ?? []} />

      <div className="no-print mt-8 grid gap-6 md:grid-cols-2">
        <Card className="p-5">
          <h2 className="font-bold text-ocean-deep">Lịch sử đơn</h2>
          <ol className="mt-3 space-y-3 border-l border-line pl-4 text-sm">
            {(data.history ?? []).map((h) => (
              <li key={h.id} className="relative">
                <span className="absolute top-1.5 -left-[21px] size-2.5 rounded-full bg-turquoise" />
                <p className="font-semibold">
                  {h.fromStatus !== h.toStatus ? `${h.fromStatus ? BOOKING_STATUS_LABEL[h.fromStatus] : 'Tạo đơn'} → ${BOOKING_STATUS_LABEL[h.toStatus]}` : (h.note ?? 'Cập nhật')}
                </p>
                <p className="text-xs text-muted">
                  {formatDateTime(h.createdAt)} · {h.actorName}
                  {h.note && h.fromStatus !== h.toStatus && ` · ${h.note}`}
                </p>
              </li>
            ))}
          </ol>
        </Card>
        <Card className="p-5">
          <h2 className="font-bold text-ocean-deep">Giao dịch (mô phỏng)</h2>
          {(data.payments ?? []).length === 0 ? (
            <p className="mt-2 text-sm text-muted">Chưa có giao dịch.</p>
          ) : (
            <ul className="mt-3 space-y-2 text-sm">
              {data.payments?.map((p) => (
                <li key={p.id} className="flex justify-between gap-3">
                  <span>
                    {PAYMENT_METHOD_LABEL[p.method]} · <span className="text-muted">{formatDateTime(p.createdAt)}</span>
                  </span>
                  <span className={cn('font-semibold tabular-nums', p.status === 'success' ? 'text-emerald-600' : 'text-red-500')}>
                    {formatVND(p.amount)} · {p.status}
                  </span>
                </li>
              ))}
            </ul>
          )}
          {(data.refunds ?? []).map((r) => (
            <p key={r.id} className="mt-3 rounded-xl bg-sky-50 p-3 text-sm">
              Hoàn tiền {formatVND(r.amount)} – trạng thái: <strong>{r.status}</strong>
            </p>
          ))}
          {(data.complaints ?? []).length > 0 && (
            <>
              <h3 className="mt-5 font-bold text-ocean-deep">Khiếu nại</h3>
              <ul className="mt-2 space-y-2 text-sm">
                {data.complaints?.map((c) => (
                  <li key={c.id} className="rounded-xl bg-slate-50 p-3">
                    <p className="font-semibold">
                      {c.subject} · <span className="text-muted">{c.status}</span>
                    </p>
                    {c.resolution && <p className="text-muted">Phản hồi: {c.resolution}</p>}
                  </li>
                ))}
              </ul>
            </>
          )}
        </Card>
      </div>

      {/* Huỷ đơn */}
      <Modal
        open={dialog === 'cancel'}
        onOpenChange={(o) => !o && setDialog(null)}
        title={`Huỷ đơn ${b.code}`}
        footer={
          <>
            <Button variant="ghost" onClick={() => setDialog(null)}>
              Giữ đơn
            </Button>
            <Button variant="danger" loading={busy} disabled={reason.trim().length < 5} onClick={() => run(() => cancelBooking(b.id, actor, reason), 'Đã huỷ đơn')}>
              Xác nhận huỷ
            </Button>
          </>
        }
      >
        {refund && (
          <div className="rounded-2xl bg-slate-50 p-4 text-sm">
            <p>{refund.message}</p>
            <p className="mt-1">
              Đã thanh toán: <strong>{formatVND(b.paidAmount)}</strong> · Dự kiến hoàn: <strong className="text-emerald-600">{formatVND(refund.refundAmount)}</strong>
            </p>
          </div>
        )}
        <Field label="Lý do huỷ" required hint="Tối thiểu 5 ký tự" className="mt-4">
          {(fid) => <Textarea id={fid} rows={3} value={reason} onChange={(e) => setReason(e.target.value)} />}
        </Field>
      </Modal>

      {/* Đổi lịch */}
      <Modal
        open={dialog === 'change'}
        onOpenChange={(o) => !o && setDialog(null)}
        title="Yêu cầu đổi lịch"
        description="Đối tác sẽ xem xét tình trạng chỗ trống và phản hồi yêu cầu."
        footer={
          <Button
            loading={busy}
            disabled={!newStart || reason.trim().length < 5}
            onClick={() => run(() => requestChange(b.id, actor, newStart, b.kind === 'stay' ? newEnd : newStart, reason, b.kind === 'restaurant' ? newTime : undefined), 'Đã gửi yêu cầu đổi lịch')}
          >
            Gửi yêu cầu
          </Button>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={b.kind === 'stay' ? 'Nhận phòng mới' : 'Ngày mới'} required>
            {(fid) => (
              <Input
                id={fid}
                type="date"
                min={addDays(todayISO(), 1)}
                value={newStart}
                onChange={(e) => {
                  setNewStart(e.target.value);
                  if (b.kind === 'stay') setNewEnd(addDays(e.target.value, Math.max(1, nights)));
                }}
              />
            )}
          </Field>
          {b.kind === 'stay' && (
            <Field label="Trả phòng mới" required>
              {(fid) => <Input id={fid} type="date" min={addDays(newStart || todayISO(), 1)} value={newEnd} onChange={(e) => setNewEnd(e.target.value)} />}
            </Field>
          )}
          {b.kind === 'restaurant' && (
            <Field label="Giờ mới">
              {(fid) => <Input id={fid} type="time" value={newTime} onChange={(e) => setNewTime(e.target.value)} />}
            </Field>
          )}
          <Field label="Lý do" required className="sm:col-span-2">
            {(fid) => <Textarea id={fid} rows={3} value={reason} onChange={(e) => setReason(e.target.value)} />}
          </Field>
        </div>
      </Modal>

      {/* Đánh giá */}
      <Modal
        open={dialog === 'review'}
        onOpenChange={(o) => !o && setDialog(null)}
        title={`Đánh giá ${b.serviceSnapshot.name}`}
        footer={
          <Button loading={busy} disabled={title.trim().length < 3 || content.trim().length < 10} onClick={() => run(() => submitReview(b.id, actor, rating, title, content), 'Cảm ơn bạn đã đánh giá!')}>
            Gửi đánh giá
          </Button>
        }
      >
        <div role="radiogroup" aria-label="Số sao" className="flex gap-1">
          {[1, 2, 3, 4, 5].map((s) => (
            <button key={s} type="button" role="radio" aria-checked={rating === s} aria-label={`${s} sao`} onClick={() => setRating(s)}>
              <Star className={cn('size-8 transition', s <= rating ? 'fill-sunset text-sunset' : 'text-line')} />
            </button>
          ))}
        </div>
        <Field label="Tiêu đề" required className="mt-4">
          {(fid) => <Input id={fid} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={100} />}
        </Field>
        <Field label="Nội dung" required hint="Tối thiểu 10 ký tự" className="mt-4">
          {(fid) => <Textarea id={fid} rows={4} value={content} onChange={(e) => setContent(e.target.value)} maxLength={1000} />}
        </Field>
      </Modal>

      {/* Khiếu nại */}
      <Modal
        open={dialog === 'complaint'}
        onOpenChange={(o) => !o && setDialog(null)}
        title="Gửi khiếu nại"
        description="Quản trị viên sẽ tiếp nhận và phản hồi trong thời gian sớm nhất."
        footer={
          <Button loading={busy} onClick={() => run(() => fileComplaint(b.id, actor, title, content), 'Đã gửi khiếu nại')}>
            Gửi
          </Button>
        }
      >
        <Field label="Tiêu đề" required>
          {(fid) => <Input id={fid} value={title} onChange={(e) => setTitle(e.target.value)} />}
        </Field>
        <Field label="Nội dung" required className="mt-4">
          {(fid) => <Textarea id={fid} rows={4} value={content} onChange={(e) => setContent(e.target.value)} />}
        </Field>
      </Modal>

      {/* Thanh toán lại */}
      <Modal
        open={dialog === 'pay'}
        onOpenChange={(o) => !o && setDialog(null)}
        title={`Thanh toán ${formatVND(due)}`}
        footer={
          <Button
            loading={busy}
            onClick={async () => {
              setBusy(true);
              try {
                const [o] = await processPayment([b.id], method, scenario, actor);
                if (o?.status === 'success') toast.success(o.message);
                else toast.warning(o?.message ?? 'Đã xử lý');
                setDialog(null);
              } catch (e) {
                toast.error(errMsg(e));
              } finally {
                setBusy(false);
              }
            }}
          >
            Thanh toán (mô phỏng)
          </Button>
        }
      >
        <DemoPaymentNotice />
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label="Phương thức">
            {(fid) => (
              <NativeSelect id={fid} value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod)}>
                {enabledMethods.map((m) => (
                  <option key={m} value={m}>
                    {PAYMENT_METHOD_LABEL[m]}
                  </option>
                ))}
              </NativeSelect>
            )}
          </Field>
          <Field label="Kịch bản mô phỏng">
            {(fid) => (
              <NativeSelect id={fid} value={scenario} onChange={(e) => setScenario(e.target.value as PaymentScenario)}>
                {SCENARIOS.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </NativeSelect>
            )}
          </Field>
        </div>
      </Modal>
    </div>
  );
}
