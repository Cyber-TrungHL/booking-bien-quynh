import { useState } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import { Download, Pencil } from 'lucide-react';
import { PageHeader, Badge, Card, CardHeader, StatCard, Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/primitives';
import { Button } from '@/components/ui/button';
import { DataTable } from '@/components/ui/data-table';
import { Modal } from '@/components/ui/dialog';
import { Field, Input } from '@/components/ui/form';
import { BarsChart } from '@/components/charts/Charts';
import { useLive } from '@/hooks/useData';
import { db } from '@/database/db';
import { useActor } from '@/stores/authStore';
import { setPartnerCommission } from '@/services/adminService';
import type { Commission, Partner } from '@/types/models';
import { formatDate } from '@/utils/date';
import { exportCSV, formatVND } from '@/utils/format';
import { pct, useRun } from '../shared';

type Row = Commission & { code: string; partnerName: string; endDate: string };
type Agg = { partner: Partner; count: number; gross: number; accrued: number; settled: number; reversed: number };

export default function AdminCommissions() {
  const actor = useActor();
  const { busy, run } = useRun();
  const [edit, setEdit] = useState<Partner | null>(null);
  const [rate, setRate] = useState('');
  const data = useLive(async () => {
    const [commissions, partners, bookings] = await Promise.all([db.commissions.toArray(), db.partners.toArray(), db.bookings.toArray()]);
    const bm = new Map(bookings.map((b) => [b.id, b]));
    const pn = new Map(partners.map((p) => [p.id, p.businessName]));
    const rows = commissions.map<Row>((c) => ({ ...c, code: bm.get(c.bookingId)?.code ?? c.bookingId, partnerName: pn.get(c.partnerId) ?? c.partnerId, endDate: bm.get(c.bookingId)?.endDate ?? '' })).sort((a, b) => b.endDate.localeCompare(a.endDate));
    const agg: Agg[] = partners
      .filter((p) => p.status !== 'pending')
      .map((p) => {
        const list = commissions.filter((c) => c.partnerId === p.id);
        const sum = (s: Commission['status']) => list.filter((c) => c.status === s).reduce((t, c) => t + c.amount, 0);
        return { partner: p, count: list.length, gross: list.reduce((t, c) => t + c.bookingTotal, 0), accrued: sum('accrued'), settled: sum('settled'), reversed: sum('reversed') };
      });
    return { rows, agg };
  }, []);

  const total = (k: 'accrued' | 'settled' | 'reversed') => data?.agg.reduce((s, a) => s + a[k], 0) ?? 0;
  const cols: ColumnDef<Row, unknown>[] = [
    { header: 'Booking', accessorKey: 'code', cell: ({ row }) => <span className="font-mono font-semibold text-ocean">{row.original.code}</span> },
    { header: 'Đối tác', accessorKey: 'partnerName' },
    { header: 'Ngày hoàn thành', accessorKey: 'endDate', cell: ({ row }) => formatDate(row.original.endDate) },
    { header: 'Giá trị booking', accessorKey: 'bookingTotal', cell: ({ row }) => formatVND(row.original.bookingTotal) },
    { header: 'Tỷ lệ', accessorKey: 'rate', cell: ({ row }) => pct(row.original.rate) },
    { header: 'Hoa hồng', accessorKey: 'amount', cell: ({ row }) => <span className="font-semibold tabular-nums">{formatVND(row.original.amount)}</span> },
    { header: 'Trạng thái', accessorKey: 'status', cell: ({ row }) => <Badge tone={row.original.status === 'settled' ? 'success' : row.original.status === 'accrued' ? 'warning' : 'neutral'}>{{ accrued: 'Tạm tính', settled: 'Đã đối soát', reversed: 'Đã hoàn' }[row.original.status]}</Badge> },
  ];
  const aggCols: ColumnDef<Agg, unknown>[] = [
    { header: 'Đối tác', id: 'name', accessorFn: (a) => a.partner.businessName },
    { header: 'Tỷ lệ', id: 'rate', accessorFn: (a) => a.partner.commissionRate, cell: ({ row }) => pct(row.original.partner.commissionRate) },
    { header: 'Số booking', accessorKey: 'count' },
    { header: 'Giá trị', accessorKey: 'gross', cell: ({ row }) => formatVND(row.original.gross) },
    { header: 'Tạm tính', accessorKey: 'accrued', cell: ({ row }) => formatVND(row.original.accrued) },
    { header: 'Đã đối soát', accessorKey: 'settled', cell: ({ row }) => formatVND(row.original.settled) },
    {
      id: 'edit',
      header: '',
      cell: ({ row }) => (
        <Button size="sm" variant="ghost" onClick={() => { setEdit(row.original.partner); setRate(String(+(row.original.partner.commissionRate * 100).toFixed(2))); }}>
          <Pencil /> Tỷ lệ
        </Button>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        eyebrow="UC38"
        title="Quản lý hoa hồng"
        description="Hoa hồng được ghi nhận khi booking Check-out / Hoàn thành; đảo ngược khi hoàn tiền."
        actions={
          <Button variant="outline" size="sm" onClick={() => exportCSV('hoa-hong.csv', (data?.rows ?? []).map((r) => ({ booking: r.code, doi_tac: r.partnerName, ngay: formatDate(r.endDate), gia_tri: r.bookingTotal, ty_le: r.rate, hoa_hong: r.amount, trang_thai: r.status })))}>
            <Download /> Xuất CSV
          </Button>
        }
      />
      <div className="mb-5 grid gap-4 sm:grid-cols-3">
        <StatCard label="Hoa hồng tạm tính" value={formatVND(total('accrued'))} tone="sunset" />
        <StatCard label="Đã đối soát" value={formatVND(total('settled'))} tone="teal" />
        <StatCard label="Đã đảo ngược (hoàn tiền)" value={formatVND(total('reversed'))} tone="red" />
      </div>
      <Card className="mb-6">
        <CardHeader title="Hoa hồng theo đối tác" />
        <div className="p-4">
          <BarsChart data={(data?.agg ?? []).map((a) => ({ name: a.partner.businessName.replace(' (Demo)', ''), accrued: a.accrued, settled: a.settled }))} xKey="name" horizontal height={320} series={[{ key: 'settled', name: 'Đã đối soát' }, { key: 'accrued', name: 'Tạm tính', color: '#FF9F43' }]} />
        </div>
      </Card>
      <Tabs defaultValue="agg">
        <TabsList className="mb-4">
          <TabsTrigger value="agg">Theo đối tác</TabsTrigger>
          <TabsTrigger value="detail">Chi tiết ({data?.rows.length ?? 0})</TabsTrigger>
        </TabsList>
        <TabsContent value="agg">
          <DataTable data={data?.agg} columns={aggCols} searchText={(a) => a.partner.businessName} />
        </TabsContent>
        <TabsContent value="detail">
          <DataTable data={data?.rows} columns={cols} searchText={(r) => `${r.code} ${r.partnerName}`} />
        </TabsContent>
      </Tabs>
      <Modal
        open={!!edit}
        onOpenChange={(o) => !o && setEdit(null)}
        title="Cấu hình tỷ lệ hoa hồng"
        description={edit?.businessName}
        size="sm"
        footer={
          <Button loading={busy} onClick={() => edit && run(() => setPartnerCommission(edit.id, Number(rate) / 100, actor), 'Đã cập nhật tỷ lệ').then((ok) => ok && setEdit(null))}>
            Lưu
          </Button>
        }
      >
        <Field label="Tỷ lệ hoa hồng (%)" hint="Áp dụng cho các booking hoàn thành sau thời điểm thay đổi.">
          {(id) => <Input id={id} type="number" min={0} max={50} step="0.5" value={rate} onChange={(e) => setRate(e.target.value)} />}
        </Field>
      </Modal>
    </div>
  );
}
