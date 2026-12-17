import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CalendarDays, ClipboardList } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, EmptyState, Skeleton, Tabs, TabsList, TabsTrigger } from '@/components/ui/primitives';
import { BookingStatusBadge, PaymentStatusBadge } from '@/components/booking/StatusBadges';
import { useAuthStore } from '@/stores/authStore';
import { useLive } from '@/hooks/useData';
import { db } from '@/database/db';
import { usePageTitle } from '@/app/SeoManager';
import { SERVICE_KIND_LABEL } from '@/constants/labels';
import { formatDate } from '@/utils/date';
import { formatVND } from '@/utils/format';
import type { Booking } from '@/types/models';

const GROUPS: { value: string; label: string; match: (b: Booking) => boolean }[] = [
  { value: 'all', label: 'Tất cả', match: () => true },
  { value: 'upcoming', label: 'Sắp tới', match: (b) => ['Pending', 'Confirmed', 'CheckedIn'].includes(b.status) },
  { value: 'done', label: 'Đã hoàn thành', match: (b) => ['CheckedOut', 'Completed'].includes(b.status) },
  { value: 'cancelled', label: 'Đã huỷ', match: (b) => ['Cancelled', 'Rejected', 'NoShow', 'Refunded'].includes(b.status) },
];

export default function AccountBookingsPage() {
  usePageTitle('Đơn của tôi');
  const userId = useAuthStore((s) => s.user?.id);
  const [tab, setTab] = useState('all');
  const bookings = useLive(async () => (userId ? (await db.bookings.where('userId').equals(userId).toArray()).sort((a, b) => b.createdAt.localeCompare(a.createdAt)) : []), [userId]);
  const group = GROUPS.find((g) => g.value === tab) ?? GROUPS[0];
  const list = (bookings ?? []).filter(group.match);

  return (
    <div className="container-x pt-28 pb-20">
      <h1 className="font-serif text-4xl font-semibold text-ocean-deep">Đơn của tôi</h1>
      <p className="mt-2 text-sm text-muted">
        Danh sách gồm các đơn bạn đặt khi đã đăng nhập tài khoản này. Đơn đặt khi chưa đăng nhập không tự chuyển vào đây (kể cả khi trùng email) – mở lại bằng{' '}
        <Link to="/booking/lookup" className="font-semibold text-ocean underline">
          Tra cứu đơn
        </Link>
        .
      </p>
      <Tabs value={tab} onValueChange={setTab} className="mt-6">
        <TabsList>
          {GROUPS.map((g) => (
            <TabsTrigger key={g.value} value={g.value}>
              {g.label} ({(bookings ?? []).filter(g.match).length})
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
      <div className="mt-6 space-y-4">
        {!bookings ? (
          [1, 2, 3].map((i) => <Skeleton key={i} className="h-28" />)
        ) : list.length === 0 ? (
          <EmptyState icon={<ClipboardList className="size-6" />} title="Không có đơn nào" description="Các đơn đặt của bạn sẽ hiển thị tại đây." action={<Button asChild><Link to="/stays">Đặt nơi lưu trú</Link></Button>} />
        ) : (
          list.map((b) => (
            <Card key={b.id} className="flex flex-wrap items-center gap-4 p-5 transition hover:shadow-lift">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-sm font-bold text-ocean">{b.code}</span>
                  <BookingStatusBadge status={b.status} />
                  <PaymentStatusBadge status={b.paymentStatus} />
                </div>
                <p className="mt-1.5 font-bold text-ocean-deep">{b.serviceSnapshot.name}</p>
                <p className="flex items-center gap-1.5 text-sm text-muted">
                  <CalendarDays className="size-4" /> {SERVICE_KIND_LABEL[b.kind]} · {formatDate(b.startDate)}
                  {b.endDate !== b.startDate && ` → ${formatDate(b.endDate)}`}
                  {b.time && ` · ${b.time}`}
                </p>
              </div>
              <div className="text-right">
                <p className="font-bold tabular-nums">{formatVND(b.price.total)}</p>
                <Button asChild size="sm" variant="ghost">
                  <Link to={`/account/bookings/${b.id}`}>
                    Chi tiết <ArrowRight />
                  </Link>
                </Button>
              </div>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
