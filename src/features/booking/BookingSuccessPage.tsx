import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'motion/react';
import { toast } from 'sonner';
import { AlertTriangle, CheckCircle2, Clock, Copy, CreditCard, EyeOff, Info, Printer, RotateCcw, Search, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge, Card, EmptyState, Skeleton } from '@/components/ui/primitives';
import { BookingReceipt } from '@/components/booking/BookingReceipt';
import { BookingStatusBadge } from '@/components/booking/StatusBadges';
import { BookingLookupForm, LocalDataNotice } from '@/components/booking/BookingLookupForm';
import { PayBookingDialog } from '@/components/booking/PayBookingDialog';
import { celebrate } from '@/components/animations/celebrate';
import { useLive } from '@/hooks/useData';
import { useActor, useAuthStore } from '@/stores/authStore';
import { useBookingAccessStore } from '@/stores/bookingAccessStore';
import { usePageTitle } from '@/app/SeoManager';
import { loadBookingGroup, summarizeGroup, type BookingResult, type GroupResult, type PaymentResult } from '@/services/bookingResultService';
import { BOOKING_STATUS_LABEL, PAYMENT_METHOD_LABEL, PAYMENT_STATUS_LABEL, SERVICE_KIND_LABEL, type BadgeTone } from '@/constants/labels';
import { formatDate } from '@/utils/date';
import { cn, formatVND } from '@/utils/format';
import type { Booking } from '@/types/models';

const HEAD: Record<GroupResult, { title: string; desc: string; icon: typeof CheckCircle2; tone: string }> = {
  paid: { title: 'Đặt dịch vụ thành công!', desc: 'Đã thanh toán đủ (mô phỏng). Thanh toán xong chưa có nghĩa là đối tác đã nhận đơn – theo dõi trạng thái xác nhận của từng dịch vụ bên dưới.', icon: CheckCircle2, tone: 'text-emerald-500 bg-emerald-50' },
  deposit: { title: 'Đã đặt cọc thành công', desc: 'Bạn đã thanh toán một phần (mô phỏng). Phần còn lại thanh toán sau hoặc tại cơ sở.', icon: CheckCircle2, tone: 'text-emerald-500 bg-emerald-50' },
  pay_at_property: { title: 'Đã gửi yêu cầu đặt', desc: 'Bạn chọn thanh toán tại cơ sở, chưa có khoản nào được thu. Đơn đang chờ đối tác xác nhận.', icon: CheckCircle2, tone: 'text-emerald-500 bg-emerald-50' },
  pending: { title: 'Thanh toán đang chờ xử lý', desc: 'Giao dịch mô phỏng đang treo nên đơn chưa được thanh toán. Bạn có thể thanh toán lại bên dưới.', icon: Clock, tone: 'text-amber-500 bg-amber-50' },
  failed: { title: 'Thanh toán thất bại', desc: 'Đơn đã được tạo nhưng chưa thanh toán. Bạn có thể thử thanh toán lại bên dưới.', icon: XCircle, tone: 'text-red-500 bg-red-50' },
  expired: { title: 'Phiên thanh toán đã hết hạn', desc: 'Đơn đã tự động huỷ và trả lại chỗ trống. Vui lòng đặt lại.', icon: AlertTriangle, tone: 'text-red-500 bg-red-50' },
  unpaid: { title: 'Đơn chưa được thanh toán', desc: 'Đơn đã được tạo nhưng chưa có giao dịch thanh toán nào.', icon: Clock, tone: 'text-amber-500 bg-amber-50' },
  refund: { title: 'Đơn đang được hoàn tiền', desc: 'Khoản đã thanh toán đang hoặc đã được hoàn lại.', icon: RotateCcw, tone: 'text-sky-600 bg-sky-50' },
  closed: { title: 'Đơn không còn hiệu lực', desc: 'Đơn đã bị huỷ hoặc bị đối tác từ chối.', icon: XCircle, tone: 'text-red-500 bg-red-50' },
  mixed: { title: 'Đơn đã được tạo', desc: 'Các dịch vụ trong lần đặt này có tình trạng thanh toán khác nhau – xem từng đơn bên dưới.', icon: Info, tone: 'text-sky-600 bg-sky-50' },
};

const POSITIVE: GroupResult[] = ['paid', 'deposit', 'pay_at_property'];

const PAYMENT_TONE: Record<PaymentResult, BadgeTone> = {
  paid: 'success',
  deposit: 'warning',
  pending: 'warning',
  failed: 'danger',
  expired: 'danger',
  pay_at_property: 'info',
  unpaid: 'neutral',
  refund: 'info',
};

function paymentText(r: BookingResult): { label: string; detail: string } {
  const b = r.booking;
  switch (r.payment) {
    case 'paid':
      return { label: 'Đã thanh toán đủ', detail: `Đã thanh toán ${formatVND(b.paidAmount)} qua ${PAYMENT_METHOD_LABEL[b.paymentMethod]} (mô phỏng).` };
    case 'deposit':
      return { label: 'Đã cọc một phần', detail: `Đã thanh toán ${formatVND(b.paidAmount)}, còn lại ${formatVND(r.due)}.` };
    case 'pending':
      return { label: 'Thanh toán đang chờ', detail: `Giao dịch ${formatVND(r.lastAttempt?.amount ?? r.due)} đang chờ xử lý, chưa được ghi nhận. Còn phải thanh toán ${formatVND(r.due)}.` };
    case 'failed':
      return { label: 'Thanh toán thất bại', detail: `Giao dịch gần nhất bị từ chối. Còn phải thanh toán ${formatVND(r.due)}.` };
    case 'expired':
      return { label: 'Hết hạn thanh toán', detail: b.status === 'Cancelled' ? 'Đơn đã tự huỷ và trả lại chỗ trống.' : `Phiên thanh toán hết hạn. Còn phải thanh toán ${formatVND(r.due)}.` };
    case 'pay_at_property':
      return { label: 'Thanh toán tại cơ sở', detail: `Chưa thu khoản nào. Thanh toán ${formatVND(r.due)} khi sử dụng dịch vụ.` };
    case 'refund':
      return { label: PAYMENT_STATUS_LABEL[b.paymentStatus], detail: `Đã thanh toán ${formatVND(b.paidAmount)}.` };
    default:
      return { label: 'Chưa thanh toán', detail: `Còn phải thanh toán ${formatVND(r.due)}.` };
  }
}

function partnerText(b: Booking): string {
  switch (b.status) {
    case 'Pending':
      return 'Đối tác chưa xác nhận đơn.';
    case 'Rejected':
      return `Đối tác đã từ chối${b.rejectReason ? `: ${b.rejectReason}` : '.'}`;
    case 'Cancelled':
      return `Đơn đã huỷ${b.cancelReason ? `: ${b.cancelReason}` : '.'}`;
    case 'NoShow':
      return 'Đối tác ghi nhận khách không đến.';
    default:
      return `Đối tác đã xác nhận (${BOOKING_STATUS_LABEL[b.status].toLowerCase()}).`;
  }
}

function servicePath(b: Booking): string {
  if (b.kind === 'stay') return `/stays/${b.serviceSnapshot.slug}`;
  if (b.kind === 'restaurant') return `/restaurants/${b.serviceSnapshot.slug}`;
  return `${b.serviceSnapshot.type === 'experience' ? '/experiences' : '/tours'}/${b.serviceSnapshot.slug}`;
}

export default function BookingSuccessPage() {
  usePageTitle('Kết quả đặt dịch vụ');
  const [params] = useSearchParams();
  const group = params.get('group') ?? '';
  const navigate = useNavigate();
  const location = useLocation();
  const fromCheckout = !!(location.state as { fromCheckout?: boolean } | null)?.fromCheckout;
  const user = useAuthStore((s) => s.user);
  const actor = useActor();
  const granted = useBookingAccessStore((s) => !!s.groups[group]);
  const grant = useBookingAccessStore((s) => s.grant);
  const revoke = useBookingAccessStore((s) => s.revoke);
  const [paying, setPaying] = useState<Booking | null>(null);

  const results = useLive(() => loadBookingGroup(group), [group]);
  const ownsAll = !!user && !!results?.length && results.every((r) => r.booking.userId === user.id);
  const canView = granted || ownsAll;
  const summary = results?.length ? summarizeGroup(results) : null;
  const positive = !!summary && POSITIVE.includes(summary);

  useEffect(() => {
    if (fromCheckout && positive && canView) celebrate();
  }, [fromCheckout, positive, canView]);

  if (results === undefined) {
    return (
      <div className="container-x max-w-4xl pt-28 pb-24">
        <Skeleton className="h-80" />
      </div>
    );
  }

  // Không đủ căn cứ để hiện thông tin khách: yêu cầu xác minh, và không tiết lộ mã có tồn tại hay không.
  if (!canView) {
    return (
      <div className="container-x max-w-xl pt-28 pb-24">
        <h1 className="font-serif text-3xl font-semibold text-ocean-deep">Xem lại đơn đặt</h1>
        <p className="mt-2 text-muted">Để bảo vệ thông tin người đặt, vui lòng nhập email hoặc số điện thoại đã dùng khi đặt.</p>
        <Card className="mt-6 p-6">
          <BookingLookupForm
            defaultCode={group}
            onFound={(g) => {
              grant(g);
              if (g !== group) navigate(`/booking/success?group=${encodeURIComponent(g)}`, { replace: true });
            }}
          />
        </Card>
      </div>
    );
  }

  if (!results.length || !summary) {
    return (
      <div className="container-x pt-32 pb-20">
        <EmptyState
          title="Không tìm thấy đơn"
          description="Không có đơn với mã nhóm này trong dữ liệu của trình duyệt hiện tại (có thể dữ liệu đã được đặt lại)."
          action={
            <Button asChild>
              <Link to="/booking/lookup">Tra cứu đơn</Link>
            </Button>
          }
        />
      </div>
    );
  }

  const head = HEAD[summary];
  const Icon = head.icon;
  const guestBookings = results.filter((r) => !r.booking.userId);
  const first = results[0].booking;
  const codes = results.map((r) => r.booking.code).join(', ');

  const copyCodes = async () => {
    try {
      await navigator.clipboard.writeText(`Mã nhóm: ${group} · Mã đơn: ${codes}`);
      toast.success('Đã sao chép mã đơn');
    } catch {
      toast.error('Không sao chép được, vui lòng ghi lại mã đơn.');
    }
  };

  return (
    <div className="container-x max-w-4xl pt-28 pb-24">
      {fromCheckout && (
        <ol className="no-print mb-8 flex justify-center gap-6 text-xs font-semibold text-muted" aria-label="Tiến trình">
          <li className="text-turquoise">✓ 1–7 Đặt & thanh toán</li>
          <li className="text-turquoise">✓ 8 Xử lý</li>
          <li aria-current="step" className="text-ocean-deep">
            9 Xác nhận
          </li>
        </ol>
      )}
      <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} className="text-center">
        <motion.span
          initial={{ scale: 0, rotate: -30 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: 'spring', stiffness: 260, damping: 16, delay: 0.15 }}
          className={cn('mx-auto grid size-20 place-items-center rounded-full', head.tone)}
        >
          <Icon className="size-10" />
        </motion.span>
        <h1 className="mt-5 font-serif text-3xl font-semibold text-ocean-deep md:text-4xl">{head.title}</h1>
        <p className="mx-auto mt-2 max-w-xl text-muted">{head.desc}</p>
        <p className="mt-3 text-sm">
          Mã nhóm đơn: <span className="font-mono font-bold text-ocean">{group}</span>
        </p>
        <div className="no-print mt-6 flex flex-wrap justify-center gap-3">
          {ownsAll ? (
            <Button asChild>
              <Link to="/account/bookings">Xem đơn của tôi</Link>
            </Button>
          ) : (
            <Button asChild>
              <Link to="/booking/lookup">
                <Search /> Tra cứu đơn
              </Link>
            </Button>
          )}
          <Button variant="outline" onClick={() => window.print()}>
            <Printer /> In phiếu
          </Button>
          <Button variant="ghost" asChild>
            <Link to="/">Về trang chủ</Link>
          </Button>
        </div>
      </motion.div>

      {guestBookings.length > 0 && (
        <Card className="no-print mt-8 p-5" aria-labelledby="save-info">
          <h2 id="save-info" className="font-bold text-ocean-deep">
            Lưu lại để mở lại đơn
          </h2>
          <p className="mt-1 text-sm text-muted">Đơn này được đặt khi chưa đăng nhập. Để xem lại sau, hãy lưu:</p>
          <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
            <div className="rounded-2xl bg-slate-50 p-3">
              <dt className="text-xs text-muted">Mã đơn (hoặc mã nhóm)</dt>
              <dd className="font-mono font-bold text-ocean">{codes}</dd>
              <dd className="font-mono text-xs text-muted">{group}</dd>
            </div>
            <div className="rounded-2xl bg-slate-50 p-3">
              <dt className="text-xs text-muted">Kèm email hoặc số điện thoại đã dùng khi đặt</dt>
              <dd className="font-semibold">{first.guest.email}</dd>
              <dd className="font-semibold">{first.guest.phone}</dd>
            </div>
          </dl>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-muted">
            <li>
              Mở lại đơn tại mục <strong>Tra cứu đơn</strong> (cuối trang, phần Hỗ trợ) hoặc in phiếu xác nhận.
            </li>
            <li>
              Đơn này <strong>không xuất hiện trong “Đơn của tôi”</strong> và không tự gắn vào tài khoản nào, kể cả khi bạn đăng nhập hoặc đăng ký bằng cùng email.
            </li>
          </ul>
          <LocalDataNotice className="mt-3" />
          <div className="mt-4 flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={copyCodes}>
              <Copy /> Sao chép mã đơn
            </Button>
            {granted && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  revoke(group);
                  toast.success('Đã ẩn đơn khỏi trình duyệt này. Dùng Tra cứu đơn để mở lại.');
                }}
              >
                <EyeOff /> Ẩn đơn trên trình duyệt này
              </Button>
            )}
          </div>
        </Card>
      )}

      <section className="no-print mt-8 space-y-3" aria-label="Trạng thái từng đơn">
        {results.map((r) => {
          const b = r.booking;
          const pay = paymentText(r);
          return (
            <Card key={b.id} className="p-5" data-testid="booking-status">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-bold text-ocean-deep">
                  <span className="font-mono text-ocean">{b.code}</span> · {b.serviceSnapshot.name}
                </p>
                <span className="text-xs text-muted">
                  {SERVICE_KIND_LABEL[b.kind]} · {formatDate(b.startDate)}
                  {b.time ? ` · ${b.time}` : ''}
                </span>
              </div>
              <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-xs text-muted">Thanh toán</dt>
                  <dd className="mt-1">
                    <Badge tone={PAYMENT_TONE[r.payment]}>{pay.label}</Badge>
                  </dd>
                  <dd className="mt-1 text-muted">{pay.detail}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted">Xác nhận của đối tác</dt>
                  <dd className="mt-1">
                    <BookingStatusBadge status={b.status} />
                  </dd>
                  <dd className="mt-1 text-muted">{partnerText(b)}</dd>
                </div>
              </dl>
              {(r.canPay || r.canRebook || ownsAll) && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {r.canPay && (
                    <Button size="sm" onClick={() => setPaying(b)}>
                      <CreditCard /> {r.payment === 'deposit' ? 'Thanh toán phần còn lại' : 'Thanh toán lại'} {formatVND(r.due)}
                    </Button>
                  )}
                  {r.canRebook && (
                    <Button size="sm" variant="secondary" asChild>
                      <Link to={servicePath(b)}>
                        <RotateCcw /> Đặt lại
                      </Link>
                    </Button>
                  )}
                  {ownsAll && (
                    <Button size="sm" variant="ghost" asChild>
                      <Link to={`/account/bookings/${b.id}`}>Quản lý đơn</Link>
                    </Button>
                  )}
                </div>
              )}
            </Card>
          );
        })}
      </section>

      <div className="mt-10 space-y-6">
        {results.map((r, i) => (
          <motion.div key={r.booking.id} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 + i * 0.1 }}>
            <BookingReceipt booking={r.booking} items={r.items} />
          </motion.div>
        ))}
      </div>

      {paying && <PayBookingDialog booking={paying} actor={actor} open onOpenChange={(o) => !o && setPaying(null)} />}
    </div>
  );
}
