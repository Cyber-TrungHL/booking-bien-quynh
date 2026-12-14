import { useMemo, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { PageHeader, Card, CardHeader, StatCard } from '@/components/ui/primitives';
import { Button } from '@/components/ui/button';
import { NativeSelect } from '@/components/ui/form';
import { AreaTrendChart, BarsChart, DonutChart, LinesChart } from '@/components/charts/Charts';
import { useLive } from '@/hooks/useData';
import { db } from '@/database/db';
import { isGross, isRevenue, revenueByMonth } from '@/services/financeService';
import { commissionFor } from '@/services/pricing';
import { BOOKING_STATUS_LABEL, SERVICE_KIND_LABEL } from '@/constants/labels';
import { formatMonthKey, monthKey } from '@/utils/date';
import { exportCSV, formatPercent, formatVND } from '@/utils/format';

export default function AdminReports() {
  const [months, setMonths] = useState(12);
  const data = useLive(async () => {
    const [bookings, partners, properties] = await Promise.all([db.bookings.toArray(), db.partners.toArray(), db.properties.toArray()]);
    return { bookings, partners, properties };
  }, []);

  const r = useMemo(() => {
    if (!data) return null;
    const rate = new Map(data.partners.map((p) => [p.id, p.commissionRate]));
    const rateOf = (b: { partnerId: string }) => rate.get(b.partnerId) ?? 0.12;
    const monthly = revenueByMonth(data.bookings, rateOf, months);
    const keys = new Set(monthly.map((m) => m.key));
    const inRange = data.bookings.filter((b) => keys.has(monthKey(b.startDate)));
    const gross = inRange.filter(isGross).reduce((s, b) => s + b.price.total, 0);
    const revenue = inRange.filter(isRevenue).reduce((s, b) => s + b.price.total, 0);
    const commission = inRange.filter(isRevenue).reduce((s, b) => s + commissionFor(b.price.total, rateOf(b)), 0);
    const cancelled = inRange.filter((b) => b.status === 'Cancelled' || b.status === 'Rejected').length;
    const cancelRate = monthly.map((m) => {
      const list = inRange.filter((b) => monthKey(b.startDate) === m.key);
      return { label: formatMonthKey(m.key), rate: list.length ? Math.round((list.filter((b) => b.status === 'Cancelled').length / list.length) * 100) : 0 };
    });
    const byKind = (['stay', 'restaurant', 'tour'] as const).map((k) => ({ name: SERVICE_KIND_LABEL[k], value: inRange.filter((b) => b.kind === k && isGross(b)).reduce((s, b) => s + b.price.total, 0) }));
    const byPartner = data.partners
      .map((p) => ({ name: p.businessName.replace(' (Demo)', ''), gross: inRange.filter((b) => b.partnerId === p.id && isGross(b)).reduce((s, b) => s + b.price.total, 0) }))
      .filter((x) => x.gross > 0)
      .sort((a, b) => b.gross - a.gross);
    const area = new Map(data.properties.map((p) => [p.id, p.area.replace(' (demo)', '')]));
    const areaMap = new Map<string, number>();
    inRange.filter((b) => b.kind === 'stay' && isGross(b)).forEach((b) => areaMap.set(area.get(b.serviceId) ?? 'Khác', (areaMap.get(area.get(b.serviceId) ?? 'Khác') ?? 0) + b.price.total));
    const byArea = [...areaMap.entries()].map(([name, gross]) => ({ name, gross }));
    const svc = new Map<string, { name: string; kind: string; count: number; gross: number }>();
    inRange.filter(isGross).forEach((b) => {
      const s = svc.get(b.serviceId) ?? { name: b.serviceSnapshot.name, kind: SERVICE_KIND_LABEL[b.kind], count: 0, gross: 0 };
      s.count += 1;
      s.gross += b.price.total;
      svc.set(b.serviceId, s);
    });
    const top = [...svc.values()].sort((a, b) => b.gross - a.gross).slice(0, 10);
    const byStatus = Object.entries(BOOKING_STATUS_LABEL).map(([k, v]) => ({ name: v, value: inRange.filter((b) => b.status === k).length })).filter((x) => x.value);
    return { monthly: monthly.map((m) => ({ ...m, label: formatMonthKey(m.key) })), gross, revenue, commission, cancelled, total: inRange.length, cancelRate, byKind, byPartner, byArea, top, byStatus };
  }, [data, months]);

  if (!r) return <PageHeader title="Báo cáo" description="Đang tải…" />;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Báo cáo"
        title="Báo cáo kinh doanh nền tảng"
        description="GBV, doanh thu, hoa hồng, booking theo tháng / loại dịch vụ / đối tác / khu vực."
        actions={
          <div className="no-print flex flex-wrap gap-2">
            <NativeSelect className="h-9 w-auto" value={months} onChange={(e) => setMonths(Number(e.target.value))} aria-label="Khoảng thời gian">
              <option value={3}>3 tháng</option>
              <option value={6}>6 tháng</option>
              <option value={12}>12 tháng</option>
            </NativeSelect>
            <Button variant="outline" size="sm" onClick={() => exportCSV('bao-cao-thang.csv', r.monthly.map((m) => ({ thang: m.key, gbv: m.gross, doanh_thu: m.revenue, hoa_hong: m.commission, so_booking: m.bookings })))}>
              <Download /> CSV theo tháng
            </Button>
            <Button variant="outline" size="sm" onClick={() => exportCSV('top-dich-vu.csv', r.top.map((t) => ({ dich_vu: t.name, loai: t.kind, so_booking: t.count, gbv: t.gross })))}>
              <Download /> CSV top dịch vụ
            </Button>
            <Button size="sm" onClick={() => window.print()}>
              <Printer /> In báo cáo
            </Button>
          </div>
        }
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard label="GBV" value={formatVND(r.gross)} />
        <StatCard label="Doanh thu hoàn thành" value={formatVND(r.revenue)} tone="teal" />
        <StatCard label="Hoa hồng nền tảng" value={formatVND(r.commission)} tone="sunset" />
        <StatCard label="Số booking" value={r.total} tone="navy" />
        <StatCard label="Tỷ lệ huỷ/từ chối" value={formatPercent(r.cancelled / Math.max(1, r.total), 1)} tone="red" />
      </div>
      <Card>
        <CardHeader title="Doanh thu theo tháng" />
        <div className="p-4">
          <AreaTrendChart data={r.monthly} xKey="label" series={[{ key: 'gross', name: 'GBV' }, { key: 'revenue', name: 'Doanh thu hoàn thành', color: '#00B4D8' }, { key: 'commission', name: 'Hoa hồng', color: '#FF9F43' }]} />
        </div>
      </Card>
      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader title="Số booking theo tháng" />
          <div className="p-4">
            <BarsChart data={r.monthly} xKey="label" money={false} series={[{ key: 'bookings', name: 'Booking' }]} />
          </div>
        </Card>
        <Card>
          <CardHeader title="Tỷ lệ huỷ theo tháng (%)" />
          <div className="p-4">
            <LinesChart data={r.cancelRate} xKey="label" percent series={[{ key: 'rate', name: 'Tỷ lệ huỷ', color: '#e11d48' }]} />
          </div>
        </Card>
        <Card>
          <CardHeader title="GBV theo loại dịch vụ" />
          <div className="p-4">
            <DonutChart data={r.byKind} money />
          </div>
        </Card>
        <Card>
          <CardHeader title="Booking theo trạng thái" />
          <div className="p-4">
            <DonutChart data={r.byStatus} />
          </div>
        </Card>
        <Card>
          <CardHeader title="GBV theo đối tác" />
          <div className="p-4">
            <BarsChart data={r.byPartner} xKey="name" horizontal height={320} series={[{ key: 'gross', name: 'GBV' }]} />
          </div>
        </Card>
        <Card>
          <CardHeader title="GBV lưu trú theo khu vực" />
          <div className="p-4">
            <BarsChart data={r.byArea} xKey="name" horizontal height={320} series={[{ key: 'gross', name: 'GBV', color: '#00B4D8' }]} />
          </div>
        </Card>
      </div>
      <Card>
        <CardHeader title="Top 10 dịch vụ theo GBV" />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm">
            <thead className="bg-slate-50 text-left text-xs text-muted uppercase">
              <tr>
                <th className="px-4 py-3">#</th>
                <th className="px-4 py-3">Dịch vụ</th>
                <th className="px-4 py-3">Loại</th>
                <th className="px-4 py-3 text-right">Booking</th>
                <th className="px-4 py-3 text-right">GBV</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {r.top.map((t, i) => (
                <tr key={t.name + i}>
                  <td className="px-4 py-3 text-muted">{i + 1}</td>
                  <td className="px-4 py-3 font-medium">{t.name}</td>
                  <td className="px-4 py-3">{t.kind}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{t.count}</td>
                  <td className="px-4 py-3 text-right font-semibold tabular-nums">{formatVND(t.gross)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
