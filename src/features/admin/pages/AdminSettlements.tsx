import { useState } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import { Download, Plus, ArrowRight, Printer } from 'lucide-react';
import { PageHeader, Badge, Card, CardHeader, StatCard, Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/primitives';
import { Button } from '@/components/ui/button';
import { DataTable } from '@/components/ui/data-table';
import { Modal } from '@/components/ui/dialog';
import { Field, Input, NativeSelect } from '@/components/ui/form';
import { useLive } from '@/hooks/useData';
import { db } from '@/database/db';
import { useActor } from '@/stores/authStore';
import { advanceSettlement, createSettlement, isRevenue } from '@/services/financeService';
import { commissionFor } from '@/services/pricing';
import type { Booking, Partner, Settlement } from '@/types/models';
import { addDays, addMonths, formatDate, formatDateTime, monthKey, todayISO } from '@/utils/date';
import { exportCSV, formatVND } from '@/utils/format';
import { useRun } from '../shared';

type Row = Settlement & { partnerName: string };
const ST_LABEL = { draft: 'Nháp', confirmed: 'Đã xác nhận', paid: 'Đã thanh toán' } as const;
const ST_TONE = { draft: 'warning', confirmed: 'info', paid: 'success' } as const;

export default function AdminSettlements() {
  const actor = useActor();
  const { busy, run } = useRun();
  const [createOpen, setCreateOpen] = useState(false);
  const [detail, setDetail] = useState<Row | null>(null);
  const data = useLive(async () => {
    const [settlements, partners, bookings] = await Promise.all([db.settlements.toArray(), db.partners.toArray(), db.bookings.toArray()]);
    const pn = new Map(partners.map((p) => [p.id, p.businessName]));
    return { settlements: settlements.map<Row>((s) => ({ ...s, partnerName: pn.get(s.partnerId) ?? s.partnerId })).sort((a, b) => b.periodStart.localeCompare(a.periodStart)), partners, bookings };
  }, []);

  const debt = (data?.partners ?? [])
    .filter((p) => p.status === 'approved' || p.status === 'suspended')
    .map((p) => {
      const unsettled = (data?.bookings ?? []).filter((b) => b.partnerId === p.id && isRevenue(b) && !b.settlementId);
      const gross = unsettled.reduce((s, b) => s + b.price.total, 0);
      const commission = unsettled.reduce((s, b) => s + commissionFor(b.price.total, p.commissionRate), 0);
      const awaiting = (data?.settlements ?? []).filter((s) => s.partnerId === p.id && s.status !== 'paid').reduce((s, x) => s + x.netPayable, 0);
      return { partner: p, count: unsettled.length, gross, commission, net: gross - commission, awaiting };
    });

  const cols: ColumnDef<Row, unknown>[] = [
    { header: 'Đối tác', accessorKey: 'partnerName' },
    { header: 'Kỳ', id: 'period', accessorFn: (s) => s.periodStart, cell: ({ row }) => `${formatDate(row.original.periodStart)} → ${formatDate(row.original.periodEnd)}` },
    { header: 'Booking', id: 'n', accessorFn: (s) => s.bookingIds.length },
    { header: 'Doanh thu', accessorKey: 'grossAmount', cell: ({ row }) => formatVND(row.original.grossAmount) },
    { header: 'Hoa hồng', accessorKey: 'commissionAmount', cell: ({ row }) => formatVND(row.original.commissionAmount) },
    { header: 'Phải trả đối tác', accessorKey: 'netPayable', cell: ({ row }) => <span className="font-semibold tabular-nums">{formatVND(row.original.netPayable)}</span> },
    { header: 'Trạng thái', accessorKey: 'status', cell: ({ row }) => <Badge tone={ST_TONE[row.original.status]} dot>{ST_LABEL[row.original.status]}</Badge> },
    {
      id: 'act',
      header: '',
      cell: ({ row }) =>
        row.original.status !== 'paid' ? (
          <span onClick={(e) => e.stopPropagation()}>
            <Button size="sm" variant={row.original.status === 'draft' ? 'outline' : 'success'} loading={busy} onClick={() => run(() => advanceSettlement(row.original.id, actor), row.original.status === 'draft' ? 'Đã xác nhận đối soát' : 'Đã ghi nhận thanh toán')}>
              {row.original.status === 'draft' ? 'Xác nhận' : 'Ghi nhận đã trả'} <ArrowRight />
            </Button>
          </span>
        ) : null,
    },
  ];

  const total = (s: Settlement['status']) => data?.settlements.filter((x) => x.status === s).reduce((t, x) => t + x.netPayable, 0) ?? 0;

  return (
    <div>
      <PageHeader
        eyebrow="UC39"
        title="Đối soát đối tác"
        description="Tạo kỳ đối soát, xác nhận và ghi nhận thanh toán cho đối tác (mô phỏng)."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => exportCSV('doi-soat.csv', (data?.settlements ?? []).map((s) => ({ doi_tac: s.partnerName, tu_ngay: formatDate(s.periodStart), den_ngay: formatDate(s.periodEnd), so_booking: s.bookingIds.length, doanh_thu: s.grossAmount, hoa_hong: s.commissionAmount, hoan_tien: s.refundAmount, phai_tra: s.netPayable, trang_thai: ST_LABEL[s.status] })))}>
              <Download /> Xuất CSV
            </Button>
            <Button size="sm" onClick={() => setCreateOpen(true)}>
              <Plus /> Tạo kỳ đối soát
            </Button>
          </>
        }
      />
      <div className="mb-5 grid gap-4 sm:grid-cols-3">
        <StatCard label="Nháp (chờ xác nhận)" value={formatVND(total('draft'))} tone="sunset" />
        <StatCard label="Đã xác nhận – chờ trả" value={formatVND(total('confirmed'))} tone="ocean" />
        <StatCard label="Đã thanh toán" value={formatVND(total('paid'))} tone="teal" />
      </div>
      <Tabs defaultValue="list">
        <TabsList className="mb-4">
          <TabsTrigger value="list">Kỳ đối soát ({data?.settlements.length ?? 0})</TabsTrigger>
          <TabsTrigger value="debt">Công nợ đối tác</TabsTrigger>
        </TabsList>
        <TabsContent value="list">
          <DataTable data={data?.settlements} columns={cols} searchText={(s) => s.partnerName} onRowClick={setDetail} />
        </TabsContent>
        <TabsContent value="debt">
          <Card>
            <CardHeader title="Công nợ đối tác" description="Doanh thu đã hoàn thành chưa đối soát (sau hoa hồng) và số tiền các kỳ chưa thanh toán." />
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-sm">
                <thead className="bg-slate-50 text-left text-xs text-muted uppercase">
                  <tr>
                    <th className="px-4 py-3">Đối tác</th>
                    <th className="px-4 py-3 text-right">Booking chưa ĐS</th>
                    <th className="px-4 py-3 text-right">Doanh thu</th>
                    <th className="px-4 py-3 text-right">Hoa hồng</th>
                    <th className="px-4 py-3 text-right">Tạm tính phải trả</th>
                    <th className="px-4 py-3 text-right">Kỳ chưa thanh toán</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {debt.map((d) => (
                    <tr key={d.partner.id}>
                      <td className="px-4 py-3 font-medium">{d.partner.businessName}</td>
                      <td className="px-4 py-3 text-right tabular-nums">{d.count}</td>
                      <td className="px-4 py-3 text-right tabular-nums">{formatVND(d.gross)}</td>
                      <td className="px-4 py-3 text-right tabular-nums">{formatVND(d.commission)}</td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums">{formatVND(d.net)}</td>
                      <td className="px-4 py-3 text-right tabular-nums">{formatVND(d.awaiting)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </TabsContent>
      </Tabs>
      <CreateSettlementModal open={createOpen} onOpenChange={setCreateOpen} partners={data?.partners ?? []} />
      <SettlementDetail row={detail} bookings={data?.bookings ?? []} onClose={() => setDetail(null)} />
    </div>
  );
}

function CreateSettlementModal({ open, onOpenChange, partners }: { open: boolean; onOpenChange: (v: boolean) => void; partners: Partner[] }) {
  const actor = useActor();
  const { busy, run } = useRun();
  const thisMonth = `${monthKey(todayISO())}-01`;
  const [partnerId, setPartnerId] = useState('');
  const [start, setStart] = useState(addMonths(thisMonth, -1));
  const [end, setEnd] = useState(addDays(thisMonth, -1));
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Tạo kỳ đối soát"
      description="Gom các booking đã Check-out/Hoàn thành trong kỳ và chưa đối soát."
      size="sm"
      footer={
        <Button loading={busy} disabled={!partnerId} onClick={() => run(() => createSettlement(partnerId, start, end, actor), 'Đã tạo kỳ đối soát').then((ok) => ok && onOpenChange(false))}>
          Tạo kỳ
        </Button>
      }
    >
      <div className="space-y-3">
        <Field label="Đối tác" required>
          {(id) => (
            <NativeSelect id={id} value={partnerId} onChange={(e) => setPartnerId(e.target.value)}>
              <option value="">— Chọn đối tác —</option>
              {partners.filter((p) => p.status !== 'pending').map((p) => (
                <option key={p.id} value={p.id}>
                  {p.businessName}
                </option>
              ))}
            </NativeSelect>
          )}
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Từ ngày">{(id) => <Input id={id} type="date" value={start} onChange={(e) => setStart(e.target.value)} />}</Field>
          <Field label="Đến ngày">{(id) => <Input id={id} type="date" value={end} onChange={(e) => setEnd(e.target.value)} />}</Field>
        </div>
      </div>
    </Modal>
  );
}

function SettlementDetail({ row, bookings, onClose }: { row: Row | null; bookings: Booking[]; onClose: () => void }) {
  const list = row ? bookings.filter((b) => row.bookingIds.includes(b.id)) : [];
  return (
    <Modal open={!!row} onOpenChange={(o) => !o && onClose()} title="Chi tiết kỳ đối soát" description={row?.partnerName} size="lg" footer={<Button variant="outline" onClick={() => window.print()}><Printer /> In</Button>}>
      {row && (
        <div className="print-modal space-y-4">
          <div className="grid gap-3 sm:grid-cols-4">
            <StatCard label="Doanh thu" value={formatVND(row.grossAmount)} />
            <StatCard label="Hoa hồng" value={formatVND(row.commissionAmount)} tone="sunset" />
            <StatCard label="Hoàn tiền" value={formatVND(row.refundAmount)} tone="red" />
            <StatCard label="Phải trả" value={formatVND(row.netPayable)} tone="teal" />
          </div>
          <p className="text-sm text-muted">
            Kỳ {formatDate(row.periodStart)} → {formatDate(row.periodEnd)} · {ST_LABEL[row.status]}
            {row.confirmedAt ? ` · xác nhận ${formatDateTime(row.confirmedAt)}` : ''}
            {row.paidAt ? ` · thanh toán ${formatDateTime(row.paidAt)}` : ''}
          </p>
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-muted">
              <tr>
                <th className="py-2">Mã</th>
                <th>Dịch vụ</th>
                <th>Ngày</th>
                <th className="text-right">Giá trị</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {list.map((b) => (
                <tr key={b.id}>
                  <td className="py-2 font-mono">{b.code}</td>
                  <td>{b.serviceSnapshot.name}</td>
                  <td>{formatDate(b.endDate)}</td>
                  <td className="text-right tabular-nums">{formatVND(b.price.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Modal>
  );
}
