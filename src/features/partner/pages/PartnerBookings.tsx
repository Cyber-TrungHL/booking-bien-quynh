import { useMemo, useState } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import { Download, CalendarClock } from 'lucide-react';
import { PageHeader, Badge } from '@/components/ui/primitives';
import { Button } from '@/components/ui/button';
import { Input, NativeSelect } from '@/components/ui/form';
import { DataTable } from '@/components/ui/data-table';
import { BookingStatusBadge, PaymentStatusBadge } from '@/components/booking/StatusBadges';
import { BookingManageDrawer } from '@/components/booking/BookingManageDrawer';
import { BOOKING_STATUS_LABEL, PAYMENT_STATUS_LABEL, SERVICE_KIND_LABEL, PAYMENT_METHOD_LABEL } from '@/constants/labels';
import type { Booking, BookingStatus, PaymentStatus, ServiceKind } from '@/types/models';
import { formatDate, formatDateTime } from '@/utils/date';
import { exportCSV, formatVND } from '@/utils/format';
import { usePartnerBookings } from '../usePartnerData';
import { AdminPartnerPicker } from '../components/shared';

export default function PartnerBookings() {
  const bookings = usePartnerBookings();
  const [status, setStatus] = useState<BookingStatus | ''>('');
  const [payment, setPayment] = useState<PaymentStatus | ''>('');
  const [kind, setKind] = useState<ServiceKind | ''>('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    if (!bookings) return undefined;
    return bookings
      .filter((b) => (!status || b.status === status) && (!payment || b.paymentStatus === payment) && (!kind || b.kind === kind) && (!from || b.startDate >= from) && (!to || b.startDate <= to))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [bookings, status, payment, kind, from, to]);

  const counts = useMemo(() => {
    const m = new Map<BookingStatus, number>();
    (bookings ?? []).forEach((b) => m.set(b.status, (m.get(b.status) ?? 0) + 1));
    return m;
  }, [bookings]);

  const columns: ColumnDef<Booking, unknown>[] = [
    { header: 'Mã', accessorKey: 'code', cell: ({ row }) => (
      <span className="font-mono font-semibold text-ocean">
        {row.original.code}
        {row.original.changeRequest?.status === 'pending' && <CalendarClock className="ml-1 inline size-3.5 text-amber-600" aria-label="Có yêu cầu đổi lịch" />}
      </span>
    ) },
    { header: 'Khách hàng', id: 'guest', accessorFn: (b) => b.guest.fullName, cell: ({ row }) => (
      <div><p className="font-medium">{row.original.guest.fullName}</p><p className="text-xs text-muted">{row.original.guest.phone}</p></div>
    ) },
    { header: 'Dịch vụ', id: 'service', accessorFn: (b) => b.serviceSnapshot.name, cell: ({ row }) => (
      <div><p className="max-w-52 truncate">{row.original.serviceSnapshot.name}</p><p className="text-xs text-muted">{SERVICE_KIND_LABEL[row.original.kind]}</p></div>
    ) },
    { header: 'Ngày', accessorKey: 'startDate', cell: ({ row }) => (
      <span className="whitespace-nowrap">{formatDate(row.original.startDate)}{row.original.kind === 'stay' ? ` → ${formatDate(row.original.endDate)}` : row.original.time ? ` · ${row.original.time}` : ''}</span>
    ) },
    { header: 'Tổng tiền', id: 'total', accessorFn: (b) => b.price.total, cell: ({ getValue }) => <span className="font-semibold tabular-nums">{formatVND(getValue() as number)}</span> },
    { header: 'Trạng thái', accessorKey: 'status', cell: ({ row }) => <BookingStatusBadge status={row.original.status} /> },
    { header: 'Thanh toán', accessorKey: 'paymentStatus', cell: ({ row }) => <PaymentStatusBadge status={row.original.paymentStatus} /> },
  ];

  const doExport = () =>
    exportCSV(
      `booking-doi-tac-${new Date().toISOString().slice(0, 10)}.csv`,
      (filtered ?? []).map((b) => ({
        'Mã booking': b.code,
        'Khách hàng': b.guest.fullName,
        'Điện thoại': b.guest.phone,
        Email: b.guest.email,
        'Dịch vụ': b.serviceSnapshot.name,
        Loại: SERVICE_KIND_LABEL[b.kind],
        'Ngày bắt đầu': formatDate(b.startDate),
        'Ngày kết thúc': formatDate(b.endDate),
        'Số khách': b.adults + b.children,
        'Tổng tiền': b.price.total,
        'Đã thanh toán': b.paidAmount,
        'Trạng thái': BOOKING_STATUS_LABEL[b.status],
        'Thanh toán': PAYMENT_STATUS_LABEL[b.paymentStatus],
        'Phương thức': PAYMENT_METHOD_LABEL[b.paymentMethod],
        'Tạo lúc': formatDateTime(b.createdAt),
      })),
    );

  return (
    <div>
      <AdminPartnerPicker />
      <PageHeader
        eyebrow="Vận hành"
        title="Quản lý đơn đặt"
        description="Xác nhận, từ chối, check-in/check-out, đổi lịch, ghi nhận thanh toán và in phiếu xác nhận."
        actions={<Button variant="outline" onClick={doExport} disabled={!filtered?.length}><Download /> Xuất CSV</Button>}
      />
      <div className="mb-4 flex flex-wrap gap-2">
        <button onClick={() => setStatus('')} className="rounded-full"><Badge tone={status === '' ? 'primary' : 'neutral'}>Tất cả ({bookings?.length ?? 0})</Badge></button>
        {(Object.keys(BOOKING_STATUS_LABEL) as BookingStatus[]).map((s) => (
          <button key={s} onClick={() => setStatus(status === s ? '' : s)} className="rounded-full" aria-pressed={status === s}>
            <Badge tone={status === s ? 'primary' : 'neutral'}>{BOOKING_STATUS_LABEL[s]} ({counts.get(s) ?? 0})</Badge>
          </button>
        ))}
      </div>
      <DataTable
        data={filtered}
        columns={columns}
        searchText={(b) => `${b.code} ${b.guest.fullName} ${b.guest.phone} ${b.guest.email} ${b.serviceSnapshot.name}`}
        searchPlaceholder="Tìm mã booking, khách hàng…"
        onRowClick={(b) => setOpenId(b.id)}
        initialSort={[]}
        toolbar={
          <>
            <NativeSelect className="h-10 w-auto" value={payment} onChange={(e) => setPayment(e.target.value as PaymentStatus | '')} aria-label="Lọc thanh toán">
              <option value="">Mọi trạng thái thanh toán</option>
              {Object.entries(PAYMENT_STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </NativeSelect>
            <NativeSelect className="h-10 w-auto" value={kind} onChange={(e) => setKind(e.target.value as ServiceKind | '')} aria-label="Lọc loại dịch vụ">
              <option value="">Mọi dịch vụ</option>
              {Object.entries(SERVICE_KIND_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </NativeSelect>
            <Input type="date" className="h-10 w-40" value={from} onChange={(e) => setFrom(e.target.value)} aria-label="Từ ngày" />
            <Input type="date" className="h-10 w-40" value={to} onChange={(e) => setTo(e.target.value)} aria-label="Đến ngày" />
            {(from || to || payment || kind || status) && <Button variant="ghost" size="sm" onClick={() => { setFrom(''); setTo(''); setPayment(''); setKind(''); setStatus(''); }}>Xoá lọc</Button>}
          </>
        }
      />
      <BookingManageDrawer bookingId={openId} onClose={() => setOpenId(null)} area="partner" />
    </div>
  );
}
