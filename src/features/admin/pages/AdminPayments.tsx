import { useState } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import { CheckCircle2, XCircle, Download, CreditCard, RotateCcw, AlertTriangle, Clock } from 'lucide-react';
import { PageHeader, Badge, Tabs, TabsList, TabsTrigger, TabsContent, StatCard } from '@/components/ui/primitives';
import { Button } from '@/components/ui/button';
import { DataTable } from '@/components/ui/data-table';
import { BookingManageDrawer } from '@/components/booking/BookingManageDrawer';
import { useLive } from '@/hooks/useData';
import { db } from '@/database/db';
import { useActor } from '@/stores/authStore';
import { processRefund } from '@/services/bookingWorkflow';
import { PAYMENT_METHOD_LABEL } from '@/constants/labels';
import type { Payment, Refund } from '@/types/models';
import { formatDateTime } from '@/utils/date';
import { exportCSV, formatVND } from '@/utils/format';
import { useRun } from '../shared';

type P = Payment & { code: string; guest: string };
type R = Refund & { code: string; guest: string };

const PAY_TONE = { success: 'success', failed: 'danger', pending: 'warning', expired: 'neutral' } as const;
const PAY_LABEL = { success: 'Thành công', failed: 'Thất bại', pending: 'Đang chờ', expired: 'Hết hạn' } as const;

export default function AdminPayments() {
  const actor = useActor();
  const { busy, run } = useRun();
  const [open, setOpen] = useState<string | null>(null);
  const data = useLive(async () => {
    const [payments, refunds, bookings] = await Promise.all([db.payments.toArray(), db.refunds.toArray(), db.bookings.toArray()]);
    const bm = new Map(bookings.map((b) => [b.id, b]));
    return {
      payments: payments.map<P>((p) => ({ ...p, code: bm.get(p.bookingId)?.code ?? p.bookingId, guest: bm.get(p.bookingId)?.guest.fullName ?? '' })).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      refunds: refunds.map<R>((r) => ({ ...r, code: bm.get(r.bookingId)?.code ?? r.bookingId, guest: bm.get(r.bookingId)?.guest.fullName ?? '' })).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    };
  }, []);

  const success = data?.payments.filter((p) => p.status === 'success').reduce((s, p) => s + p.amount, 0) ?? 0;
  const failed = data?.payments.filter((p) => p.status === 'failed').length ?? 0;
  const pendingRefund = data?.refunds.filter((r) => r.status === 'pending') ?? [];
  const refunded = data?.refunds.filter((r) => r.status === 'completed').reduce((s, r) => s + r.amount, 0) ?? 0;

  const payCols: ColumnDef<P, unknown>[] = [
    { header: 'Thời gian', accessorKey: 'createdAt', cell: ({ row }) => formatDateTime(row.original.createdAt) },
    { header: 'Booking', accessorKey: 'code', cell: ({ row }) => <span className="font-mono font-semibold text-ocean">{row.original.code}</span> },
    { header: 'Khách', accessorKey: 'guest' },
    { header: 'Phương thức', accessorKey: 'method', cell: ({ row }) => PAYMENT_METHOD_LABEL[row.original.method] },
    { header: 'Số tiền', accessorKey: 'amount', cell: ({ row }) => <span className="font-semibold tabular-nums">{formatVND(row.original.amount)}</span> },
    { header: 'Kết quả', accessorKey: 'status', cell: ({ row }) => <Badge tone={PAY_TONE[row.original.status]}>{PAY_LABEL[row.original.status]}</Badge> },
    { header: 'Mã GD', accessorKey: 'reference', cell: ({ row }) => <span className="font-mono text-xs">{row.original.reference}</span> },
  ];
  const refundCols: ColumnDef<R, unknown>[] = [
    { header: 'Thời gian', accessorKey: 'createdAt', cell: ({ row }) => formatDateTime(row.original.createdAt) },
    { header: 'Booking', accessorKey: 'code', cell: ({ row }) => <span className="font-mono font-semibold text-ocean">{row.original.code}</span> },
    { header: 'Khách', accessorKey: 'guest' },
    { header: 'Lý do', accessorKey: 'reason', cell: ({ row }) => <span className="line-clamp-2 max-w-64">{row.original.reason}</span> },
    { header: 'Số tiền', accessorKey: 'amount', cell: ({ row }) => <span className="font-semibold tabular-nums">{formatVND(row.original.amount)}</span> },
    { header: 'Trạng thái', accessorKey: 'status', cell: ({ row }) => <Badge tone={row.original.status === 'completed' ? 'success' : row.original.status === 'pending' ? 'warning' : 'danger'}>{{ pending: 'Chờ duyệt', completed: 'Đã hoàn', rejected: 'Từ chối' }[row.original.status]}</Badge> },
    {
      id: 'act',
      header: '',
      cell: ({ row }) =>
        row.original.status === 'pending' ? (
          <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
            <Button size="sm" variant="success" loading={busy} onClick={() => run(() => processRefund(row.original.id, true, actor), 'Đã hoàn tiền (mô phỏng)')}>
              <CheckCircle2 /> Duyệt
            </Button>
            <Button size="sm" variant="outline" loading={busy} onClick={() => run(() => processRefund(row.original.id, false, actor, 'Không đủ điều kiện hoàn tiền'), 'Đã từ chối hoàn tiền')}>
              <XCircle />
            </Button>
          </div>
        ) : null,
    },
  ];

  return (
    <div>
      <PageHeader
        eyebrow="UC37 · Thanh toán mô phỏng"
        title="Thanh toán & hoàn tiền"
        description="Toàn bộ giao dịch là MÔ PHỎNG – không phát sinh giao dịch tài chính thật."
        actions={
          <Button variant="outline" size="sm" onClick={() => exportCSV('thanh-toan.csv', (data?.payments ?? []).map((p) => ({ thoi_gian: formatDateTime(p.createdAt), booking: p.code, khach: p.guest, phuong_thuc: PAYMENT_METHOD_LABEL[p.method], so_tien: p.amount, ket_qua: PAY_LABEL[p.status], ma_gd: p.reference })))}>
            <Download /> Xuất CSV
          </Button>
        }
      />
      <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Đã thu (mô phỏng)" value={formatVND(success)} icon={<CreditCard />} />
        <StatCard label="Giao dịch thất bại" value={failed} icon={<AlertTriangle />} tone="red" />
        <StatCard label="Hoàn tiền chờ duyệt" value={pendingRefund.length} hint={formatVND(pendingRefund.reduce((s, r) => s + r.amount, 0))} icon={<Clock />} tone="sunset" />
        <StatCard label="Đã hoàn tiền" value={formatVND(refunded)} icon={<RotateCcw />} tone="teal" />
      </div>
      <Tabs defaultValue={pendingRefund.length ? 'refunds' : 'payments'}>
        <TabsList className="mb-4">
          <TabsTrigger value="payments">Giao dịch ({data?.payments.length ?? 0})</TabsTrigger>
          <TabsTrigger value="refunds">Hoàn tiền ({data?.refunds.length ?? 0})</TabsTrigger>
        </TabsList>
        <TabsContent value="payments">
          <DataTable data={data?.payments} columns={payCols} searchText={(p) => `${p.code} ${p.guest} ${p.reference}`} onRowClick={(p) => setOpen(p.bookingId)} />
        </TabsContent>
        <TabsContent value="refunds">
          <DataTable data={data?.refunds} columns={refundCols} searchText={(r) => `${r.code} ${r.guest}`} onRowClick={(r) => setOpen(r.bookingId)} />
        </TabsContent>
      </Tabs>
      <BookingManageDrawer bookingId={open} onClose={() => setOpen(null)} area="admin" />
    </div>
  );
}
