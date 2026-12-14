import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BedDouble, CalendarCheck, CalendarClock, ClipboardList, Clock, Hourglass, LogIn, LogOut, Percent, Star, TrendingUp, Wallet, XCircle } from 'lucide-react';
import { Card, CardHeader, PageHeader, StatCard, Badge, EmptyState } from '@/components/ui/primitives';
import { Button } from '@/components/ui/button';
import { AreaTrendChart, LinesChart } from '@/components/charts/Charts';
import { BookingStatusBadge } from '@/components/booking/StatusBadges';
import { BookingManageDrawer } from '@/components/booking/BookingManageDrawer';
import { useLive, useNotifications } from '@/hooks/useData';
import { db } from '@/database/db';
import { isGross, isRevenue, revenueByMonth } from '@/services/financeService';
import { isHolding } from '@/services/inventoryService';
import { addDays, formatDate, formatDateTime, formatMonthKey, todayISO } from '@/utils/date';
import { formatPercent, formatVND, cn } from '@/utils/format';
import { usePartner, usePartnerBookings, usePartnerId } from '../usePartnerData';
import { AdminPartnerPicker, Bar } from '../components/shared';

const RANGES = [
  { days: 7, label: '7 ngày' },
  { days: 30, label: '30 ngày' },
  { days: 90, label: '90 ngày' },
  { days: 365, label: '12 tháng' },
];

export default function PartnerDashboard() {
  const pid = usePartnerId();
  const partner = usePartner();
  const bookings = usePartnerBookings();
  const [days, setDays] = useState(30);
  const [openId, setOpenId] = useState<string | null>(null);
  const today = todayISO();
  const from = addDays(today, -days + 1);
  const notifications = useNotifications('partner');

  const extra = useLive(async () => {
    const props = await db.properties.where('partnerId').equals(pid).toArray();
    const propIds = props.map((p) => p.id);
    const rooms = propIds.length ? await db.rooms.where('propertyId').anyOf(propIds).toArray() : [];
    const stayBookings = (await db.bookings.where('partnerId').equals(pid).toArray()).filter((b) => b.kind === 'stay');
    const items = stayBookings.length ? await db.bookingItems.where('bookingId').anyOf(stayBookings.map((b) => b.id)).toArray() : [];
    const reviews = (await db.reviews.where('partnerId').equals(pid).toArray()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return { rooms, items, reviews };
  }, [pid]);

  const stats = useMemo(() => {
    if (!bookings || !extra) return null;
    const inRange = bookings.filter((b) => b.startDate >= from && b.startDate <= today);
    const gross = inRange.filter(isGross).reduce((s, b) => s + b.price.total, 0);
    const realized = inRange.filter(isRevenue).reduce((s, b) => s + b.price.total, 0);
    const todayRevenue = bookings.filter((b) => isGross(b) && (b.startDate === today || b.createdAt.slice(0, 10) === today)).reduce((s, b) => s + b.price.total, 0);
    const totalRooms = extra.rooms.filter((r) => r.status !== 'inactive').length;
    const roomQty = (bookingId: string) => extra.items.filter((i) => i.bookingId === bookingId && i.type === 'room').reduce((s, i) => s + i.quantity, 0);
    const occupiedOn = (d: string) =>
      bookings
        .filter((b) => b.kind === 'stay' && !['Cancelled', 'Rejected', 'NoShow'].includes(b.status) && b.startDate <= d && b.endDate > d)
        .reduce((s, b) => s + roomQty(b.id), 0);
    const occToday = totalRooms ? occupiedOn(today) / totalRooms : 0;
    const chartDays = Math.min(days, 30);
    const occSeries = Array.from({ length: chartDays }, (_, i) => {
      const d = addDays(today, -chartDays + 1 + i);
      return { date: formatDate(d).slice(0, 5), occupancy: totalRooms ? Math.round((occupiedOn(d) / totalRooms) * 100) : 0 };
    });
    const staying = bookings.filter((b) => b.kind === 'stay' && b.status === 'CheckedIn');
    const arriving = bookings.filter((b) => b.kind === 'stay' && b.status === 'Confirmed' && b.startDate >= today && b.startDate <= addDays(today, 3)).sort((a, b) => a.startDate.localeCompare(b.startDate));
    const departing = bookings.filter((b) => b.kind === 'stay' && b.status === 'CheckedIn' && b.endDate <= addDays(today, 1)).sort((a, b) => a.endDate.localeCompare(b.endDate));
    const top = new Map<string, number>();
    inRange.filter(isGross).forEach((b) => top.set(b.serviceSnapshot.name, (top.get(b.serviceSnapshot.name) ?? 0) + b.price.total));
    const topServices = [...top.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
    const rate = partner?.commissionRate ?? 0.12;
    const months = revenueByMonth(bookings, () => rate, days >= 365 ? 12 : Math.max(3, Math.ceil(days / 30) + 1), today).map((m) => ({ ...m, label: formatMonthKey(m.key) }));
    return {
      gross,
      realized,
      todayRevenue,
      total: inRange.length,
      pending: bookings.filter((b) => b.status === 'Pending').length,
      confirmed: inRange.filter((b) => b.status === 'Confirmed').length,
      cancelled: inRange.filter((b) => b.status === 'Cancelled' || b.status === 'Rejected').length,
      occToday,
      totalRooms,
      staying,
      arriving,
      departing,
      occSeries,
      topServices,
      months,
      guestsStaying: staying.reduce((s, b) => s + b.adults + b.children, 0),
      holding: bookings.filter(isHolding).length,
    };
  }, [bookings, extra, from, today, days, partner?.commissionRate]);

  return (
    <div>
      <AdminPartnerPicker />
      <PageHeader
        eyebrow="Tổng quan"
        title={`Xin chào, ${partner?.businessName ?? 'đối tác'}`}
        description="Hoạt động kinh doanh của bạn trên BOOKING BIỂN QUỲNH (dữ liệu demo)."
        actions={
          <div className="inline-flex rounded-full bg-ocean-deep/5 p-1" role="group" aria-label="Khoảng thời gian">
            {RANGES.map((r) => (
              <button
                key={r.days}
                onClick={() => setDays(r.days)}
                aria-pressed={days === r.days}
                className={cn('rounded-full px-3.5 py-1.5 text-sm font-semibold transition', days === r.days ? 'bg-white text-ocean-deep shadow-sm' : 'text-muted')}
              >
                {r.label}
              </button>
            ))}
          </div>
        }
      />

      {!stats ? (
        <p className="text-sm text-muted">Đang tải dữ liệu…</p>
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            <StatCard label="Tổng doanh thu (GBV)" value={formatVND(stats.gross)} hint={`Đã thực hiện: ${formatVND(stats.realized)}`} icon={<Wallet />} />
            <StatCard label="Doanh thu hôm nay" value={formatVND(stats.todayRevenue)} icon={<TrendingUp />} tone="teal" />
            <StatCard label="Tổng số đơn" value={stats.total} hint={`Trong ${days} ngày`} icon={<ClipboardList />} tone="navy" />
            <StatCard label="Chờ xác nhận" value={stats.pending} icon={<Hourglass />} tone="sunset" hint={<Link to="/partner/bookings" className="font-semibold text-ocean hover:underline">Xử lý ngay →</Link>} />
            <StatCard label="Đã xác nhận" value={stats.confirmed} icon={<CalendarCheck />} />
            <StatCard label="Đã huỷ / từ chối" value={stats.cancelled} icon={<XCircle />} tone="red" />
            <StatCard label="Công suất phòng hôm nay" value={formatPercent(stats.occToday)} hint={`${stats.totalRooms} phòng vật lý`} icon={<Percent />} tone="teal" />
            <StatCard label="Khách đang lưu trú" value={stats.guestsStaying} hint={`${stats.staying.length} đơn`} icon={<BedDouble />} tone="navy" />
            <StatCard label="Sắp nhận phòng (3 ngày)" value={stats.arriving.length} icon={<LogIn />} />
            <StatCard label="Sắp trả phòng" value={stats.departing.length} icon={<LogOut />} tone="sunset" />
          </div>

          <div className="grid gap-6 xl:grid-cols-3">
            <Card className="xl:col-span-2">
              <CardHeader title="Doanh thu theo tháng" description="GBV (đơn hiệu lực) và doanh thu đã thực hiện" />
              <div className="p-4">
                <AreaTrendChart data={stats.months} xKey="label" series={[{ key: 'gross', name: 'GBV' }, { key: 'revenue', name: 'Đã thực hiện' }]} />
              </div>
            </Card>
            <Card>
              <CardHeader title="Tỷ lệ lấp đầy" description="% phòng có khách mỗi ngày" />
              <div className="p-4">
                <LinesChart data={stats.occSeries} xKey="date" series={[{ key: 'occupancy', name: 'Lấp đầy' }]} percent />
              </div>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader title="Khách sắp nhận phòng" action={<CalendarClock className="size-5 text-muted" />} />
              <ul className="divide-y divide-line">
                {stats.arriving.length === 0 && <li className="p-5 text-sm text-muted">Không có khách nhận phòng trong 3 ngày tới.</li>}
                {stats.arriving.slice(0, 6).map((b) => (
                  <li key={b.id}>
                    <button className="flex w-full items-center justify-between gap-3 px-5 py-3 text-left text-sm hover:bg-aqua/10" onClick={() => setOpenId(b.id)}>
                      <span className="min-w-0">
                        <span className="block truncate font-semibold">{b.guest.fullName}</span>
                        <span className="block truncate text-xs text-muted">
                          {b.code} · {b.serviceSnapshot.name}
                        </span>
                      </span>
                      <Badge tone="info">{formatDate(b.startDate)}</Badge>
                    </button>
                  </li>
                ))}
              </ul>
            </Card>
            <Card>
              <CardHeader title="Khách sắp trả phòng / đang lưu trú" action={<Clock className="size-5 text-muted" />} />
              <ul className="divide-y divide-line">
                {stats.staying.length === 0 && <li className="p-5 text-sm text-muted">Hiện chưa có khách đang lưu trú.</li>}
                {stats.staying.slice(0, 6).map((b) => (
                  <li key={b.id}>
                    <button className="flex w-full items-center justify-between gap-3 px-5 py-3 text-left text-sm hover:bg-aqua/10" onClick={() => setOpenId(b.id)}>
                      <span className="min-w-0">
                        <span className="block truncate font-semibold">{b.guest.fullName}</span>
                        <span className="block truncate text-xs text-muted">
                          {b.code} · {b.serviceSnapshot.name}
                        </span>
                      </span>
                      <Badge tone={b.endDate <= today ? 'warning' : 'teal'}>Trả {formatDate(b.endDate)}</Badge>
                    </button>
                  </li>
                ))}
              </ul>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <Card>
              <CardHeader title="Top dịch vụ" description={`Theo doanh thu ${days} ngày`} />
              <div className="space-y-4 p-5">
                {stats.topServices.length === 0 && <p className="text-sm text-muted">Chưa có dữ liệu.</p>}
                {stats.topServices.map(([name, v]) => (
                  <div key={name}>
                    <div className="mb-1 flex justify-between gap-2 text-sm">
                      <span className="truncate font-medium">{name}</span>
                      <span className="tabular-nums text-muted">{formatVND(v)}</span>
                    </div>
                    <Bar value={v} max={stats.topServices[0][1]} />
                  </div>
                ))}
              </div>
            </Card>
            <Card>
              <CardHeader title="Đánh giá gần đây" action={<Button asChild size="sm" variant="ghost"><Link to="/partner/reviews">Xem tất cả</Link></Button>} />
              <ul className="divide-y divide-line">
                {(extra?.reviews ?? []).slice(0, 4).map((r) => (
                  <li key={r.id} className="px-5 py-3 text-sm">
                    <p className="flex items-center gap-1 font-semibold">
                      <Star className="size-3.5 fill-sunset text-sunset" /> {r.rating} · {r.title}
                    </p>
                    <p className="line-clamp-2 text-xs text-muted">{r.content}</p>
                  </li>
                ))}
                {(extra?.reviews ?? []).length === 0 && <li className="p-5 text-sm text-muted">Chưa có đánh giá.</li>}
              </ul>
            </Card>
            <Card>
              <CardHeader title="Thông báo mới" />
              {notifications.length === 0 ? (
                <div className="p-4">
                  <EmptyState title="Chưa có thông báo" />
                </div>
              ) : (
                <ul className="divide-y divide-line">
                  {notifications.slice(0, 5).map((n) => (
                    <li key={n.id} className="px-5 py-3 text-sm">
                      <p className={cn('truncate', !n.read && 'font-semibold')}>{n.title}</p>
                      <p className="truncate text-xs text-muted">{n.message}</p>
                      <p className="text-[11px] text-muted/70">{formatDateTime(n.createdAt)}</p>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>

          <Card>
            <CardHeader title="Đơn chờ xác nhận" action={<Button asChild size="sm" variant="outline"><Link to="/partner/bookings">Quản lý đơn</Link></Button>} />
            <ul className="divide-y divide-line">
              {(bookings ?? []).filter((b) => b.status === 'Pending').length === 0 && <li className="p-5 text-sm text-muted">Không có đơn chờ xác nhận.</li>}
              {(bookings ?? [])
                .filter((b) => b.status === 'Pending')
                .slice(0, 6)
                .map((b) => (
                  <li key={b.id}>
                    <button className="flex w-full flex-wrap items-center justify-between gap-3 px-5 py-3 text-left text-sm hover:bg-aqua/10" onClick={() => setOpenId(b.id)}>
                      <span>
                        <span className="font-mono font-semibold text-ocean">{b.code}</span> · {b.guest.fullName} · {b.serviceSnapshot.name}
                      </span>
                      <span className="flex items-center gap-2">
                        <span className="tabular-nums">{formatVND(b.price.total)}</span>
                        <BookingStatusBadge status={b.status} />
                      </span>
                    </button>
                  </li>
                ))}
            </ul>
          </Card>
        </div>
      )}
      <BookingManageDrawer bookingId={openId} onClose={() => setOpenId(null)} area="partner" />
    </div>
  );
}
