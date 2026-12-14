import { useMemo, useState } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import { Download } from 'lucide-react';
import { PageHeader, Badge, Tabs, TabsList, TabsTrigger, TabsContent, Card } from '@/components/ui/primitives';
import { Button } from '@/components/ui/button';
import { DataTable } from '@/components/ui/data-table';
import { Input, NativeSelect } from '@/components/ui/form';
import { BookingStatusBadge, PaymentStatusBadge } from '@/components/booking/StatusBadges';
import { BookingManageDrawer } from '@/components/booking/BookingManageDrawer';
import { useLive } from '@/hooks/useData';
import { db } from '@/database/db';
import { useActor } from '@/stores/authStore';
import { resolveComplaint } from '@/services/bookingWorkflow';
import { BOOKING_STATUS_LABEL, PAYMENT_STATUS_LABEL, SERVICE_KIND_LABEL, PAYMENT_METHOD_LABEL } from '@/constants/labels';
import type { Booking, BookingStatus, Complaint, PaymentStatus, ServiceKind } from '@/types/models';
import { formatDate, formatDateTime } from '@/utils/date';
import { exportCSV, formatVND } from '@/utils/format';
import { useRun } from '../shared';

type Row = Booking & { partnerName: string };

export default function AdminBookings() {
  const data = useLive(async () => {
    const [bookings, partners, complaints] = await Promise.all([db.bookings.toArray(), db.partners.toArray(), db.complaints.toArray()]);
    const pn = new Map(partners.map((p) => [p.id, p.businessName]));
    return {
      bookings: bookings.map<Row>((b) => ({ ...b, partnerName: pn.get(b.partnerId) ?? b.partnerId })).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      partners,
      complaints: complaints.sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    };
  }, []);
  const [partnerId, setPartnerId] = useState('');
  const [kind, setKind] = useState<'' | ServiceKind>('');
  const [status, setStatus] = useState<'' | BookingStatus>('');
  const [pay, setPay] = useState<'' | PaymentStatus>('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [selected, setSelected] = useState<string | null>(null);

  const rows = useMemo(
    () =>
      data?.bookings.filter(
        (b) => (!partnerId || b.partnerId === partnerId) && (!kind || b.kind === kind) && (!status || b.status === status) && (!pay || b.paymentStatus === pay) && (!from || b.startDate >= from) && (!to || b.startDate <= to),
      ),
    [data, partnerId, kind, status, pay, from, to],
  );

  const columns: ColumnDef<Row, unknown>[] = [
    { header: 'Mã', accessorKey: 'code', cell: ({ row }) => <span className="font-mono font-semibold text-ocean">{row.original.code}</span> },
    { header: 'Khách hàng', id: 'guest', accessorFn: (b) => b.guest.fullName, cell: ({ row }) => <div><p className="font-medium">{row.original.guest.fullName}</p><p className="text-xs text-muted">{row.original.guest.phone}</p></div> },
    { header: 'Dịch vụ', id: 'service', accessorFn: (b) => b.serviceSnapshot.name, cell: ({ row }) => <div className="max-w-56"><p className="truncate">{row.original.serviceSnapshot.name}</p><p className="truncate text-xs text-muted">{SERVICE_KIND_LABEL[row.original.kind]} · {row.original.partnerName}</p></div> },
    { header: 'Ngày', accessorKey: 'startDate', cell: ({ row }) => formatDate(row.original.startDate) },
    { header: 'Tổng tiền', id: 'total', accessorFn: (b) => b.price.total, cell: ({ row }) => <span className="font-semibold tabular-nums">{formatVND(row.original.price.total)}</span> },
    { header: 'Trạng thái', accessorKey: 'status', cell: ({ row }) => <BookingStatusBadge status={row.original.status} /> },
    { header: 'Thanh toán', accessorKey: 'paymentStatus', cell: ({ row }) => <PaymentStatusBadge status={row.original.paymentStatus} /> },
  ];

  const doExport = () =>
    exportCSV(
      'booking.csv',
      (rows ?? []).map((b) => ({
        ma: b.code,
        loai: SERVICE_KIND_LABEL[b.kind],
        dich_vu: b.serviceSnapshot.name,
        doi_tac: b.partnerName,
        khach: b.guest.fullName,
        dien_thoai: b.guest.phone,
        ngay_bat_dau: formatDate(b.startDate),
        ngay_ket_thuc: formatDate(b.endDate),
        tong_tien: b.price.total,
        da_thanh_toan: b.paidAmount,
        trang_thai: BOOKING_STATUS_LABEL[b.status],
        thanh_toan: PAYMENT_STATUS_LABEL[b.paymentStatus],
        phuong_thuc: PAYMENT_METHOD_LABEL[b.paymentMethod],
        tao_luc: formatDateTime(b.createdAt),
      })),
    );

  const openComplaints = data?.complaints.filter((c) => !['resolved', 'rejected'].includes(c.status)).length ?? 0;

  return (
    <div>
      <PageHeader
        eyebrow="UC35 · UC36 · UC37"
        title="Quản lý toàn bộ Booking"
        description="Xem, lọc, điều chỉnh trạng thái theo quy tắc, huỷ đơn, hoàn tiền mô phỏng và xử lý khiếu nại."
        actions={
          <Button variant="outline" size="sm" onClick={doExport}>
            <Download /> Xuất CSV
          </Button>
        }
      />
      <Tabs defaultValue="bookings">
        <TabsList className="mb-4">
          <TabsTrigger value="bookings">Booking ({data?.bookings.length ?? 0})</TabsTrigger>
          <TabsTrigger value="complaints">Khiếu nại {openComplaints > 0 ? `(${openComplaints})` : ''}</TabsTrigger>
        </TabsList>
        <TabsContent value="bookings">
          <DataTable
            data={rows}
            columns={columns}
            searchText={(b) => `${b.code} ${b.guest.fullName} ${b.guest.phone} ${b.guest.email} ${b.serviceSnapshot.name}`}
            searchPlaceholder="Mã booking, khách hàng…"
            onRowClick={(b) => setSelected(b.id)}
            toolbar={
              <div className="flex flex-wrap gap-2">
                <NativeSelect className="h-10 w-auto" value={partnerId} onChange={(e) => setPartnerId(e.target.value)} aria-label="Lọc đối tác">
                  <option value="">Mọi đối tác</option>
                  {data?.partners.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.businessName}
                    </option>
                  ))}
                </NativeSelect>
                <NativeSelect className="h-10 w-auto" value={kind} onChange={(e) => setKind(e.target.value as ServiceKind | '')} aria-label="Lọc dịch vụ">
                  <option value="">Mọi dịch vụ</option>
                  {Object.entries(SERVICE_KIND_LABEL).map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </NativeSelect>
                <NativeSelect className="h-10 w-auto" value={status} onChange={(e) => setStatus(e.target.value as BookingStatus | '')} aria-label="Lọc trạng thái">
                  <option value="">Mọi trạng thái</option>
                  {Object.entries(BOOKING_STATUS_LABEL).map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </NativeSelect>
                <NativeSelect className="h-10 w-auto" value={pay} onChange={(e) => setPay(e.target.value as PaymentStatus | '')} aria-label="Lọc thanh toán">
                  <option value="">Mọi thanh toán</option>
                  {Object.entries(PAYMENT_STATUS_LABEL).map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </NativeSelect>
                <Input type="date" className="h-10 w-auto" value={from} onChange={(e) => setFrom(e.target.value)} aria-label="Từ ngày" />
                <Input type="date" className="h-10 w-auto" value={to} onChange={(e) => setTo(e.target.value)} aria-label="Đến ngày" />
              </div>
            }
          />
        </TabsContent>
        <TabsContent value="complaints">
          <ComplaintList complaints={data?.complaints ?? []} bookings={data?.bookings ?? []} onOpen={setSelected} />
        </TabsContent>
      </Tabs>
      <BookingManageDrawer bookingId={selected} onClose={() => setSelected(null)} area="admin" />
    </div>
  );
}

function ComplaintList({ complaints, bookings, onOpen }: { complaints: Complaint[]; bookings: Row[]; onOpen: (id: string) => void }) {
  const actor = useActor();
  const { busy, run } = useRun();
  const [res, setRes] = useState<Record<string, string>>({});
  if (!complaints.length) return <Card className="p-10 text-center text-sm text-muted">Chưa có khiếu nại nào. Khách hàng có thể gửi khiếu nại từ trang chi tiết đơn.</Card>;
  return (
    <div className="space-y-3">
      {complaints.map((c) => {
        const b = bookings.find((x) => x.id === c.bookingId);
        const done = ['resolved', 'rejected'].includes(c.status);
        return (
          <Card key={c.id} className="p-5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="font-bold text-ocean-deep">{c.subject}</p>
                <p className="text-xs text-muted">
                  {formatDateTime(c.createdAt)} · Booking {b?.code ?? c.bookingId} · {b?.guest.fullName}
                </p>
              </div>
              <Badge tone={c.status === 'resolved' ? 'success' : c.status === 'rejected' ? 'danger' : c.status === 'in_progress' ? 'info' : 'warning'}>
                {{ open: 'Mới', in_progress: 'Đang xử lý', resolved: 'Đã giải quyết', rejected: 'Từ chối' }[c.status]}
              </Badge>
            </div>
            <p className="mt-2 text-sm">{c.content}</p>
            {c.resolution && <p className="mt-2 text-sm text-emerald-700">Kết quả: {c.resolution}</p>}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {!done && (
                <>
                  <Input className="h-9 min-w-56 flex-1" placeholder="Nội dung phản hồi / kết quả xử lý" value={res[c.id] ?? ''} onChange={(e) => setRes({ ...res, [c.id]: e.target.value })} />
                  <Button size="sm" variant="outline" loading={busy} onClick={() => run(() => resolveComplaint(c.id, 'in_progress', res[c.id] || 'Đang xác minh với đối tác', actor), 'Đã cập nhật')}>
                    Đang xử lý
                  </Button>
                  <Button size="sm" variant="success" loading={busy} onClick={() => run(() => resolveComplaint(c.id, 'resolved', res[c.id] || 'Đã giải quyết với khách hàng', actor), 'Đã giải quyết')}>
                    Giải quyết
                  </Button>
                  <Button size="sm" variant="ghost" loading={busy} onClick={() => run(() => resolveComplaint(c.id, 'rejected', res[c.id] || 'Khiếu nại không hợp lệ', actor), 'Đã từ chối')}>
                    Từ chối
                  </Button>
                </>
              )}
              {b && (
                <Button size="sm" variant="link" onClick={() => onOpen(b.id)}>
                  Mở booking
                </Button>
              )}
            </div>
          </Card>
        );
      })}
    </div>
  );
}
