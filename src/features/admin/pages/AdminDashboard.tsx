import { Link } from 'react-router-dom';
import { Building2, ClipboardList, Coins, Hourglass, Store, Ticket, Users, UtensilsCrossed, XCircle, TrendingUp, Wallet, UserCheck } from 'lucide-react';
import { PageHeader, StatCard, Card, CardHeader, Badge } from '@/components/ui/primitives';
import { Button } from '@/components/ui/button';
import { AreaTrendChart, BarsChart, DonutChart } from '@/components/charts/Charts';
import { useLive } from '@/hooks/useData';
import { db } from '@/database/db';
import { revenueByMonth, isGross } from '@/services/financeService';
import { commissionFor } from '@/services/pricing';
import { addMonths, formatDateTime, formatMonthKey, monthKey, todayISO } from '@/utils/date';
import { formatCompactVND, formatNumber, formatVND } from '@/utils/format';
import { SERVICE_KIND_LABEL, ROLE_LABEL } from '@/constants/labels';

export default function AdminDashboard() {
  const data = useLive(async () => {
    const [users, partners, properties, restaurants, tours, bookings, logs] = await Promise.all([
      db.users.toArray(),
      db.partners.toArray(),
      db.properties.toArray(),
      db.restaurants.toArray(),
      db.tours.toArray(),
      db.bookings.toArray(),
      db.auditLogs.orderBy('createdAt').reverse().limit(12).toArray(),
    ]);
    return { users, partners, properties, restaurants, tours, bookings, logs };
  }, []);

  if (!data) return <PageHeader title="Dashboard quản trị" description="Đang tải dữ liệu…" />;
  const { users, partners, properties, restaurants, tours, bookings, logs } = data;
  const rate = new Map(partners.map((p) => [p.id, p.commissionRate]));
  const rateOf = (b: { partnerId: string }) => rate.get(b.partnerId) ?? 0.12;
  const gbv = bookings.filter(isGross).reduce((s, b) => s + b.price.total, 0);
  const commission = bookings.filter((b) => ['CheckedOut', 'Completed'].includes(b.status)).reduce((s, b) => s + commissionFor(b.price.total, rateOf(b)), 0);
  const pending = bookings.filter((b) => b.status === 'Pending').length;
  const cancelled = bookings.filter((b) => b.status === 'Cancelled').length;
  const pendingPartners = partners.filter((p) => p.status === 'pending').length;

  const revenue = revenueByMonth(bookings, rateOf).map((p) => ({ ...p, label: formatMonthKey(p.key) }));
  const today = todayISO();
  const growth = Array.from({ length: 12 }, (_, i) => {
    const k = monthKey(addMonths(`${monthKey(today)}-01`, i - 11));
    return {
      label: formatMonthKey(k),
      users: users.filter((u) => monthKey(u.createdAt) === k).length,
      bookings: bookings.filter((b) => monthKey(b.createdAt) === k).length,
    };
  });
  const byArea = new Map<string, number>();
  const propArea = new Map(properties.map((p) => [p.id, p.area]));
  bookings.filter(isGross).forEach((b) => {
    const area = b.kind === 'stay' ? (propArea.get(b.serviceId) ?? 'Khác') : b.kind === 'restaurant' ? 'Nhà hàng (toàn khu vực)' : 'Tour (toàn khu vực)';
    byArea.set(area, (byArea.get(area) ?? 0) + b.price.total);
  });
  const areaData = [...byArea.entries()].map(([name, total]) => ({ name: name.replace(' (demo)', ''), total })).sort((a, b) => b.total - a.total);
  const byKind = (['stay', 'restaurant', 'tour'] as const).map((k) => ({ name: SERVICE_KIND_LABEL[k], value: bookings.filter((b) => b.kind === k && isGross(b)).length }));

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Enterprise Admin"
        title="Tổng quan nền tảng"
        description="Số liệu tổng hợp từ toàn bộ dữ liệu demo trong trình duyệt."
        actions={
          <>
            <Button asChild variant="outline" size="sm">
              <Link to="/admin/reports">Xem báo cáo</Link>
            </Button>
            <Button asChild size="sm">
              <Link to="/admin/bookings">Quản lý booking</Link>
            </Button>
          </>
        }
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Tổng người dùng" value={formatNumber(users.length)} icon={<Users />} hint={`${users.filter((u) => u.role === 'customer').length} khách hàng`} />
        <StatCard label="Tổng đối tác" value={formatNumber(partners.length)} icon={<Store />} tone="teal" hint={`${partners.filter((p) => p.status === 'approved').length} đã duyệt`} />
        <StatCard label="Gross Booking Value" value={formatCompactVND(gbv)} icon={<TrendingUp />} tone="navy" hint={formatVND(gbv)} />
        <StatCard label="Doanh thu hoa hồng" value={formatCompactVND(commission)} icon={<Coins />} tone="sunset" hint="Từ booking đã hoàn thành" />
        <StatCard label="Cơ sở lưu trú" value={properties.length} icon={<Building2 />} />
        <StatCard label="Nhà hàng" value={restaurants.length} icon={<UtensilsCrossed />} tone="teal" />
        <StatCard label="Tour & trải nghiệm" value={tours.length} icon={<Ticket />} tone="navy" />
        <StatCard label="Tổng booking" value={formatNumber(bookings.length)} icon={<ClipboardList />} tone="sunset" />
        <StatCard label="Đơn chờ xử lý" value={pending} icon={<Hourglass />} tone="sunset" hint={<Link className="text-ocean hover:underline" to="/admin/bookings">Xem đơn chờ</Link>} />
        <StatCard label="Đơn bị huỷ" value={cancelled} icon={<XCircle />} tone="red" hint={`${((cancelled / Math.max(1, bookings.length)) * 100).toFixed(1)}% tổng đơn`} />
        <StatCard label="Đối tác chờ duyệt" value={pendingPartners} icon={<UserCheck />} tone="teal" hint={<Link className="text-ocean hover:underline" to="/admin/partners">Phê duyệt</Link>} />
        <StatCard label="Hoàn tiền chờ xử lý" value={<RefundCount />} icon={<Wallet />} tone="red" hint={<Link className="text-ocean hover:underline" to="/admin/payments">Xử lý</Link>} />
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title="Doanh thu 12 tháng" description="GBV so với doanh thu hoa hồng nền tảng" />
          <div className="p-4">
            <AreaTrendChart data={revenue} xKey="label" series={[{ key: 'gross', name: 'GBV' }, { key: 'commission', name: 'Hoa hồng', color: '#FF9F43' }]} />
          </div>
        </Card>
        <Card>
          <CardHeader title="Cơ cấu booking theo dịch vụ" />
          <div className="p-4">
            <DonutChart data={byKind} />
          </div>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader title="Biểu đồ tăng trưởng" description="Người dùng mới và booking mới theo tháng" />
          <div className="p-4">
            <BarsChart data={growth} xKey="label" money={false} series={[{ key: 'users', name: 'Người dùng mới' }, { key: 'bookings', name: 'Booking mới', color: '#00B4D8' }]} />
          </div>
        </Card>
        <Card>
          <CardHeader title="Thống kê theo khu vực" description="GBV theo khu vực (demo)" />
          <div className="p-4">
            <BarsChart data={areaData} xKey="name" horizontal series={[{ key: 'total', name: 'GBV' }]} />
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader title="Hoạt động gần đây" action={<Button asChild variant="link" size="sm"><Link to="/admin/audit-logs">Xem tất cả</Link></Button>} />
        <ul className="divide-y divide-line">
          {logs.map((l) => (
            <li key={l.id} className="flex flex-wrap items-center gap-3 px-5 py-3 text-sm">
              <Badge tone="primary">{l.action}</Badge>
              <span className="font-medium">{l.actorName}</span>
              <span className="text-muted">({ROLE_LABEL[l.actorRole]})</span>
              <span className="text-muted">
                {l.entity}
                {l.entityId ? ` · ${l.entityId}` : ''}
              </span>
              <span className="ml-auto text-xs text-muted">{formatDateTime(l.createdAt)}</span>
            </li>
          ))}
          {logs.length === 0 && <li className="px-5 py-6 text-center text-sm text-muted">Chưa có hoạt động</li>}
        </ul>
      </Card>
    </div>
  );
}

function RefundCount() {
  const n = useLive(() => db.refunds.where('status').equals('pending').count(), []);
  return <>{n ?? 0}</>;
}
