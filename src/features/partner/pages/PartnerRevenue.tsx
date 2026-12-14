import { useMemo, useState } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import { Download, HandCoins, Printer, RotateCcw, TrendingUp, Wallet, Landmark } from 'lucide-react';
import { PageHeader, Card, CardHeader, StatCard, Badge, Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/primitives';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/form';
import { DataTable } from '@/components/ui/data-table';
import { AreaTrendChart, BarsChart, DonutChart } from '@/components/charts/Charts';
import { useLive } from '@/hooks/useData';
import { db } from '@/database/db';
import { isGross, isRevenue, revenueByDay, revenueByMonth } from '@/services/financeService';
import { commissionFor } from '@/services/pricing';
import { PAYMENT_METHOD_LABEL, SERVICE_KIND_LABEL } from '@/constants/labels';
import type { Payment } from '@/types/models';
import { addDays, formatDate, formatDateTime, formatMonthKey, todayISO } from '@/utils/date';
import { exportCSV, formatPercent, formatVND } from '@/utils/format';
import { usePartner, usePartnerBookings, usePartnerId } from '../usePartnerData';
import { AdminPartnerPicker } from '../components/shared';

type PaymentRow = Payment & { code: string; service: string; guest: string };

export default function PartnerRevenue() {
  const pid = usePartnerId();
  const partner = usePartner();
  const bookings = usePartnerBookings();
  const [from, setFrom] = useState(addDays(todayISO(), -89));
  const [to, setTo] = useState(todayISO());
  const rate = partner?.commissionRate ?? 0.12;

  const extra = useLive(async () => {
    const own = await db.bookings.where('partnerId').equals(pid).toArray();
    const ids = own.map((b) => b.id);
    const [payments, refunds, commissions] = await Promise.all([
      ids.length ? db.payments.where('bookingId').anyOf(ids).toArray() : [],
      ids.length ? db.refunds.where('bookingId').anyOf(ids).toArray() : [],
      db.commissions.where('partnerId').equals(pid).toArray(),
    ]);
    const map = new Map(own.map((b) => [b.id, b]));
    const rows: PaymentRow[] = payments.map((p) => ({ ...p, code: map.get(p.bookingId)?.code ?? '', service: map.get(p.bookingId)?.serviceSnapshot.name ?? '', guest: map.get(p.bookingId)?.guest.fullName ?? '' }));
    return { rows: rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt)), refunds, commissions };
  }, [pid]);

  const s = useMemo(() => {
    if (!bookings || !extra) return null;
    const inRange = bookings.filter((b) => b.startDate >= from && b.startDate <= to);
    const gross = inRange.filter(isGross).reduce((t, b) => t + b.price.total, 0);
    const realized = inRange.filter(isRevenue);
    const revenue = realized.reduce((t, b) => t + b.price.total, 0);
    const commission = realized.reduce((t, b) => t + (extra.commissions.find((c) => c.bookingId === b.id)?.amount ?? commissionFor(b.price.total, rate)), 0);
    const ids = new Set(inRange.map((b) => b.id));
    const refunds = extra.refunds.filter((r) => ids.has(r.bookingId) && r.status === 'completed').reduce((t, r) => t + r.amount, 0);
    const settled = extra.commissions.filter((c) => c.status === 'settled' && realized.some((b) => b.id === c.bookingId));
    const settledGross = settled.reduce((t, c) => t + c.bookingTotal - c.amount, 0);
    const byKind = (['stay', 'restaurant', 'tour'] as const).map((k) => ({ name: SERVICE_KIND_LABEL[k], value: inRange.filter((b) => isGross(b) && b.kind === k).reduce((t, b) => t + b.price.total, 0) })).filter((x) => x.value > 0);
    const svc = new Map<string, number>();
    inRange.filter(isGross).forEach((b) => svc.set(b.serviceSnapshot.name, (svc.get(b.serviceSnapshot.name) ?? 0) + b.price.total));
    const byService = [...svc.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([name, total]) => ({ name, total }));
    const daily = revenueByDay(bookings, from, to).map((d) => ({ ...d, label: formatDate(d.date).slice(0, 5) }));
    const monthly = revenueByMonth(bookings, () => rate, 12).map((m) => ({ ...m, label: formatMonthKey(m.key), net: m.revenue - m.commission }));
    return { inRange, gross, revenue, commission, refunds, net: revenue - commission - refunds, settledGross, pendingSettle: revenue - commission - settledGross, byKind, byService, daily, monthly };
  }, [bookings, extra, from, to, rate]);

  const columns: ColumnDef<PaymentRow, unknown>[] = [
    { header: 'Thời gian', accessorKey: 'createdAt', cell: ({ getValue }) => <span className="whitespace-nowrap">{formatDateTime(getValue() as string)}</span> },
    { header: 'Booking', accessorKey: 'code', cell: ({ getValue }) => <span className="font-mono text-ocean">{getValue() as string}</span> },
    { header: 'Khách', accessorKey: 'guest' },
    { header: 'Dịch vụ', accessorKey: 'service', cell: ({ getValue }) => <span className="block max-w-48 truncate">{getValue() as string}</span> },
    { header: 'Phương thức', accessorKey: 'method', cell: ({ row }) => PAYMENT_METHOD_LABEL[row.original.method] },
    { header: 'Số tiền', accessorKey: 'amount', cell: ({ getValue }) => <span className="font-semibold tabular-nums">{formatVND(getValue() as number)}</span> },
    { header: 'Kết quả', accessorKey: 'status', cell: ({ row }) => <Badge tone={row.original.status === 'success' ? 'success' : row.original.status === 'pending' ? 'warning' : 'danger'}>{{ success: 'Thành công', failed: 'Thất bại', pending: 'Đang chờ', expired: 'Hết hạn' }[row.original.status]}</Badge> },
  ];

  const exportReport = () =>
    exportCSV(`doanh-thu-${from}-${to}.csv`, (s?.inRange ?? []).map((b) => ({
      'Mã booking': b.code, 'Dịch vụ': b.serviceSnapshot.name, Loại: SERVICE_KIND_LABEL[b.kind], Ngày: formatDate(b.startDate), 'Trạng thái': b.status,
      'Tổng tiền': b.price.total, 'Đã thu': b.paidAmount, 'Hoa hồng (ước tính)': isRevenue(b) ? commissionFor(b.price.total, rate) : 0,
    })));

  return (
    <div>
      <AdminPartnerPicker />
      <PageHeader
        eyebrow="Tài chính"
        title="Doanh thu"
        description={`Tỷ lệ hoa hồng nền tảng áp dụng: ${formatPercent(rate)}. Doanh thu thực hiện = đơn đã trả phòng/hoàn thành.`}
        actions={
          <div className="no-print flex flex-wrap gap-2">
            <Input type="date" className="h-10 w-40" value={from} onChange={(e) => e.target.value && setFrom(e.target.value)} aria-label="Từ ngày" />
            <Input type="date" className="h-10 w-40" value={to} onChange={(e) => e.target.value && setTo(e.target.value)} aria-label="Đến ngày" />
            <Button variant="outline" onClick={exportReport}><Download /> Xuất CSV</Button>
            <Button variant="outline" onClick={() => window.print()}><Printer /> In báo cáo</Button>
          </div>
        }
      />
      {!s ? <p className="text-sm text-muted">Đang tải…</p> : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
            <StatCard label="Tổng tiền booking (GBV)" value={formatVND(s.gross)} icon={<Wallet />} />
            <StatCard label="Doanh thu thực hiện" value={formatVND(s.revenue)} icon={<TrendingUp />} tone="teal" />
            <StatCard label="Phí nền tảng / hoa hồng" value={formatVND(s.commission)} icon={<HandCoins />} tone="sunset" />
            <StatCard label="Hoàn tiền" value={formatVND(s.refunds)} icon={<RotateCcw />} tone="red" />
            <StatCard label="Đã đối soát" value={formatVND(s.settledGross)} icon={<Landmark />} tone="navy" />
            <StatCard label="Chờ đối soát" value={formatVND(Math.max(0, s.pendingSettle))} hint={`Thực nhận ước tính: ${formatVND(s.net)}`} icon={<Wallet />} />
          </div>
          <Tabs defaultValue="month">
            <TabsList>
              <TabsTrigger value="month">Theo tháng</TabsTrigger>
              <TabsTrigger value="day">Theo ngày</TabsTrigger>
              <TabsTrigger value="service">Theo dịch vụ</TabsTrigger>
            </TabsList>
            <TabsContent value="month" className="mt-4">
              <Card><CardHeader title="12 tháng gần nhất" description="Doanh thu thực hiện, hoa hồng và thực nhận" />
                <div className="p-4"><BarsChart data={s.monthly} xKey="label" series={[{ key: 'revenue', name: 'Doanh thu' }, { key: 'commission', name: 'Hoa hồng', color: '#FF9F43' }, { key: 'net', name: 'Thực nhận', color: '#10b981' }]} height={320} /></div>
              </Card>
            </TabsContent>
            <TabsContent value="day" className="mt-4">
              <Card><CardHeader title="Doanh thu theo ngày" description={`${formatDate(from)} → ${formatDate(to)}`} />
                <div className="p-4"><AreaTrendChart data={s.daily} xKey="label" series={[{ key: 'total', name: 'Tổng tiền booking' }]} height={300} /></div>
              </Card>
            </TabsContent>
            <TabsContent value="service" className="mt-4">
              <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
                <Card><CardHeader title="Theo dịch vụ" /><div className="p-4"><BarsChart data={s.byService} xKey="name" series={[{ key: 'total', name: 'Doanh thu' }]} horizontal height={320} /></div></Card>
                <Card><CardHeader title="Theo loại hình" /><div className="p-4"><DonutChart data={s.byKind} money /></div></Card>
              </div>
            </TabsContent>
          </Tabs>
          <Card>
            <CardHeader title="Chi tiết giao dịch" description="Giao dịch thanh toán mô phỏng của các booking" action={
              <Button size="sm" variant="outline" className="no-print" onClick={() => exportCSV('giao-dich.csv', (extra?.rows ?? []).map((p) => ({ 'Thời gian': formatDateTime(p.createdAt), Booking: p.code, Khách: p.guest, 'Dịch vụ': p.service, 'Phương thức': PAYMENT_METHOD_LABEL[p.method], 'Số tiền': p.amount, 'Kết quả': p.status, 'Mã tham chiếu': p.reference })))}>
                <Download /> CSV
              </Button>
            } />
            <div className="p-4"><DataTable data={extra?.rows} columns={columns} searchText={(p) => `${p.code} ${p.guest} ${p.service} ${p.reference}`} searchPlaceholder="Tìm giao dịch…" /></div>
          </Card>
        </div>
      )}
    </div>
  );
}
