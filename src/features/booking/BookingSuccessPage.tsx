import { useEffect } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { motion } from 'motion/react';
import { AlertTriangle, CheckCircle2, Clock, Printer, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EmptyState, Skeleton } from '@/components/ui/primitives';
import { BookingReceipt } from '@/components/booking/BookingReceipt';
import { celebrate } from '@/components/animations/celebrate';
import { useLive } from '@/hooks/useData';
import { useAuthStore } from '@/stores/authStore';
import { db } from '@/database/db';
import { usePageTitle } from '@/app/SeoManager';
import type { PaymentOutcome } from '@/services/bookingService';
import type { PaymentScenario } from '@/types/cart';
import { cn } from '@/utils/format';

const RESULT: Record<string, { title: string; desc: string; icon: typeof CheckCircle2; tone: string }> = {
  success: { title: 'Đặt dịch vụ thành công!', desc: 'Thanh toán (mô phỏng) đã hoàn tất. Đối tác sẽ xác nhận đơn của bạn sớm.', icon: CheckCircle2, tone: 'text-emerald-500 bg-emerald-50' },
  partial: { title: 'Đã đặt cọc thành công', desc: 'Bạn đã thanh toán một phần. Phần còn lại thanh toán tại cơ sở hoặc trong tài khoản.', icon: CheckCircle2, tone: 'text-emerald-500 bg-emerald-50' },
  skipped: { title: 'Đã gửi yêu cầu đặt', desc: 'Bạn chọn thanh toán tại cơ sở. Đơn đang chờ đối tác xác nhận.', icon: CheckCircle2, tone: 'text-emerald-500 bg-emerald-50' },
  pending: { title: 'Thanh toán đang chờ xử lý', desc: 'Giao dịch mô phỏng đang treo. Bạn có thể thanh toán lại trong mục Đơn của tôi.', icon: Clock, tone: 'text-amber-500 bg-amber-50' },
  failed: { title: 'Thanh toán thất bại', desc: 'Giao dịch mô phỏng bị từ chối. Đơn đã tạo nhưng chưa được thanh toán – bạn có thể thử lại.', icon: XCircle, tone: 'text-red-500 bg-red-50' },
  expired: { title: 'Phiên thanh toán đã hết hạn', desc: 'Đơn đã tự động huỷ và trả lại chỗ trống. Vui lòng đặt lại.', icon: AlertTriangle, tone: 'text-red-500 bg-red-50' },
};

export default function BookingSuccessPage() {
  usePageTitle('Kết quả đặt dịch vụ');
  const [params] = useSearchParams();
  const group = params.get('group') ?? '';
  const location = useLocation();
  const state = location.state as { outcomes?: PaymentOutcome[]; scenario?: PaymentScenario } | null;
  const user = useAuthStore((s) => s.user);

  const data = useLive(async () => {
    const bookings = await db.bookings.where('groupCode').equals(group).toArray();
    const items = await db.bookingItems.where('bookingId').anyOf(bookings.map((b) => b.id)).toArray();
    return { bookings, items };
  }, [group]);

  const outcomeKey =
    state?.outcomes?.[0]?.status === 'success' && state.scenario === 'partial'
      ? 'partial'
      : (state?.outcomes?.[0]?.status ??
        (data?.bookings[0]?.status === 'Cancelled' ? 'expired' : data?.bookings[0]?.paymentStatus === 'Unpaid' ? 'skipped' : 'success'));
  const r = RESULT[outcomeKey] ?? RESULT.success;
  const positive = ['success', 'partial', 'skipped'].includes(outcomeKey);

  useEffect(() => {
    if (positive && data?.bookings.length) celebrate();
  }, [positive, data?.bookings.length]);

  if (data && !data.bookings.length) {
    return (
      <div className="container-x pt-32 pb-20">
        <EmptyState title="Không tìm thấy đơn" description="Mã nhóm đơn không tồn tại hoặc đã bị xoá khỏi dữ liệu demo." action={<Button asChild><Link to="/">Về trang chủ</Link></Button>} />
      </div>
    );
  }

  const Icon = r.icon;
  return (
    <div className="container-x max-w-4xl pt-28 pb-24">
      <ol className="mb-8 flex justify-center gap-6 text-xs font-semibold text-muted" aria-label="Tiến trình">
        <li className="text-turquoise">✓ 1–7 Đặt & thanh toán</li>
        <li className="text-turquoise">✓ 8 Xử lý</li>
        <li aria-current="step" className="text-ocean-deep">9 Xác nhận</li>
      </ol>
      <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} className="text-center">
        <motion.span
          initial={{ scale: 0, rotate: -30 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: 'spring', stiffness: 260, damping: 16, delay: 0.15 }}
          className={cn('mx-auto grid size-20 place-items-center rounded-full', r.tone)}
        >
          <Icon className="size-10" />
        </motion.span>
        <h1 className="mt-5 font-serif text-3xl font-semibold text-ocean-deep md:text-4xl">{r.title}</h1>
        <p className="mx-auto mt-2 max-w-xl text-muted">{r.desc}</p>
        <p className="mt-3 text-sm">
          Mã nhóm đơn: <span className="font-mono font-bold text-ocean">{group}</span>
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {user ? (
            <Button asChild>
              <Link to="/account/bookings">Xem đơn của tôi</Link>
            </Button>
          ) : (
            <Button asChild>
              <Link to="/login?redirect=/account/bookings">Đăng nhập để quản lý đơn</Link>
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

      <div className="mt-10 space-y-6">
        {!data ? (
          <Skeleton className="h-80" />
        ) : (
          data.bookings.map((b, i) => (
            <motion.div key={b.id} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 + i * 0.1 }}>
              <BookingReceipt booking={b} items={data.items.filter((it) => it.bookingId === b.id)} />
            </motion.div>
          ))
        )}
      </div>
    </div>
  );
}
