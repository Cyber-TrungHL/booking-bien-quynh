import { useMemo, useState } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import { CheckCircle2, Ban, XCircle, RotateCcw, UserPlus } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { PageHeader, Badge, Tabs, TabsList, TabsTrigger, StatCard, Checkbox } from '@/components/ui/primitives';
import { Button } from '@/components/ui/button';
import { DataTable } from '@/components/ui/data-table';
import { Drawer, Modal } from '@/components/ui/dialog';
import { Field, Input, Textarea } from '@/components/ui/form';
import { useLive } from '@/hooks/useData';
import { db } from '@/database/db';
import { useActor } from '@/stores/authStore';
import { setPartnerCommission, setPartnerStatus } from '@/services/adminService';
import { registerPartner } from '@/services/authService';
import { isGross, isRevenue } from '@/services/financeService';
import { commissionFor } from '@/services/pricing';
import { PARTNER_STATUS_LABEL, SERVICE_KIND_LABEL, MODERATION_LABEL } from '@/constants/labels';
import type { Partner, PartnerStatus, ServiceKind } from '@/types/models';
import { formatDate } from '@/utils/date';
import { exportCSV, formatVND } from '@/utils/format';
import { pct, useRun } from '../shared';

const TONE: Record<PartnerStatus, 'warning' | 'success' | 'danger' | 'neutral'> = { pending: 'warning', approved: 'success', rejected: 'danger', suspended: 'neutral' };

export default function AdminPartners() {
  const partners = useLive(() => db.partners.toArray(), []);
  const [filter, setFilter] = useState<'all' | PartnerStatus>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const rows = useMemo(() => partners?.filter((p) => filter === 'all' || p.status === filter).sort((a, b) => b.createdAt.localeCompare(a.createdAt)), [partners, filter]);

  const columns: ColumnDef<Partner, unknown>[] = [
    { header: 'Đối tác', accessorKey: 'businessName', cell: ({ row }) => <div><p className="font-semibold">{row.original.businessName}</p><p className="text-xs text-muted">{row.original.email}</p></div> },
    { header: 'Dịch vụ', id: 'kinds', cell: ({ row }) => <div className="flex flex-wrap gap-1">{row.original.serviceKinds.map((k) => <Badge key={k} tone="sand">{SERVICE_KIND_LABEL[k]}</Badge>)}</div> },
    { header: 'Hoa hồng', accessorKey: 'commissionRate', cell: ({ row }) => pct(row.original.commissionRate) },
    { header: 'Trạng thái', accessorKey: 'status', cell: ({ row }) => <Badge tone={TONE[row.original.status]} dot>{PARTNER_STATUS_LABEL[row.original.status]}</Badge> },
    { header: 'Đăng ký', accessorKey: 'createdAt', cell: ({ row }) => formatDate(row.original.createdAt) },
  ];

  const count = (s: PartnerStatus) => partners?.filter((p) => p.status === s).length ?? 0;
  return (
    <div>
      <PageHeader
        eyebrow="UC33 · UC38"
        title="Quản lý đối tác"
        description="Kiểm duyệt hồ sơ, phê duyệt/từ chối, tạm khoá và cấu hình tỷ lệ hoa hồng."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => exportCSV('doi-tac.csv', (rows ?? []).map((p) => ({ id: p.id, ten: p.businessName, email: p.email, dien_thoai: p.phone, trang_thai: PARTNER_STATUS_LABEL[p.status], hoa_hong: p.commissionRate })))}>
              Xuất CSV
            </Button>
            <Button size="sm" onClick={() => setCreateOpen(true)}>
              <UserPlus /> Đăng ký đối tác hộ
            </Button>
          </>
        }
      />
      <div className="mb-5 grid gap-4 sm:grid-cols-4">
        <StatCard label="Chờ duyệt" value={count('pending')} tone="sunset" />
        <StatCard label="Đã duyệt" value={count('approved')} tone="teal" />
        <StatCard label="Từ chối" value={count('rejected')} tone="red" />
        <StatCard label="Tạm khoá" value={count('suspended')} tone="navy" />
      </div>
      <Tabs value={filter} onValueChange={(v) => setFilter(v as typeof filter)}>
        <TabsList className="mb-4">
          <TabsTrigger value="all">Tất cả</TabsTrigger>
          <TabsTrigger value="pending">Chờ duyệt ({count('pending')})</TabsTrigger>
          <TabsTrigger value="approved">Đã duyệt</TabsTrigger>
          <TabsTrigger value="rejected">Từ chối</TabsTrigger>
          <TabsTrigger value="suspended">Tạm khoá</TabsTrigger>
        </TabsList>
      </Tabs>
      <DataTable data={rows} columns={columns} searchText={(p) => `${p.businessName} ${p.email} ${p.phone}`} onRowClick={(p) => setSelectedId(p.id)} searchPlaceholder="Tìm đối tác…" />
      <PartnerDrawer key={selectedId ?? 'none'} partnerId={selectedId} onClose={() => setSelectedId(null)} />
      <CreatePartnerModal open={createOpen} onOpenChange={setCreateOpen} />
    </div>
  );
}

function PartnerDrawer({ partnerId, onClose }: { partnerId: string | null; onClose: () => void }) {
  const actor = useActor();
  const { busy, run } = useRun();
  const [reason, setReason] = useState('');
  const [rate, setRate] = useState<string>('');
  const data = useLive(async () => {
    if (!partnerId) return null;
    const p = await db.partners.get(partnerId);
    if (!p) return null;
    const [props, rests, tours, bookings] = await Promise.all([
      db.properties.where('partnerId').equals(partnerId).toArray(),
      db.restaurants.where('partnerId').equals(partnerId).toArray(),
      db.tours.where('partnerId').equals(partnerId).toArray(),
      db.bookings.where('partnerId').equals(partnerId).toArray(),
    ]);
    return { p, props, rests, tours, bookings };
  }, [partnerId]);
  const p = data?.p;
  const gbv = data?.bookings.filter(isGross).reduce((s, b) => s + b.price.total, 0) ?? 0;
  const revenue = data?.bookings.filter(isRevenue).reduce((s, b) => s + b.price.total, 0) ?? 0;

  return (
    <Drawer open={!!partnerId} onOpenChange={(o) => !o && onClose()} title={p?.businessName ?? 'Đối tác'}>
      {p && data && (
        <div className="space-y-6">
          <div className="flex flex-wrap gap-2">
            <Badge tone={TONE[p.status]} dot>{PARTNER_STATUS_LABEL[p.status]}</Badge>
            {p.serviceKinds.map((k) => <Badge key={k} tone="sand">{SERVICE_KIND_LABEL[k]}</Badge>)}
          </div>
          <dl className="grid grid-cols-2 gap-3 rounded-2xl bg-slate-50 p-4 text-sm">
            <div><dt className="text-xs text-muted">Người liên hệ</dt><dd className="font-medium">{p.contactName}</dd></div>
            <div><dt className="text-xs text-muted">Điện thoại</dt><dd className="font-medium">{p.phone}</dd></div>
            <div className="col-span-2"><dt className="text-xs text-muted">Email</dt><dd className="font-medium">{p.email}</dd></div>
            <div className="col-span-2"><dt className="text-xs text-muted">Địa chỉ</dt><dd className="font-medium">{p.address}</dd></div>
            <div><dt className="text-xs text-muted">Mã số thuế</dt><dd className="font-medium">{p.taxCode}</dd></div>
            <div><dt className="text-xs text-muted">Tài khoản</dt><dd className="font-medium">{p.bankInfoMasked}</dd></div>
            <div className="col-span-2"><dt className="text-xs text-muted">Mô tả</dt><dd>{p.description || '—'}</dd></div>
            {p.rejectReason && <div className="col-span-2 text-red-600">Lý do: {p.rejectReason}</div>}
          </dl>

          <section>
            <h4 className="mb-2 text-sm font-bold text-ocean-deep">Kiểm duyệt hồ sơ</h4>
            <Field label="Lý do (bắt buộc khi từ chối/tạm khoá)">{(id) => <Textarea id={id} value={reason} onChange={(e) => setReason(e.target.value)} />}</Field>
            <div className="mt-3 flex flex-wrap gap-2">
              {p.status !== 'approved' && (
                <Button size="sm" variant="success" loading={busy} onClick={() => run(() => setPartnerStatus(p.id, 'approved', actor), 'Đã phê duyệt đối tác')}>
                  {p.status === 'suspended' ? <RotateCcw /> : <CheckCircle2 />} {p.status === 'suspended' ? 'Mở khoá' : 'Phê duyệt'}
                </Button>
              )}
              {p.status === 'pending' && (
                <Button size="sm" variant="danger" loading={busy} onClick={() => run(() => setPartnerStatus(p.id, 'rejected', actor, reason), 'Đã từ chối hồ sơ')}>
                  <XCircle /> Từ chối
                </Button>
              )}
              {p.status === 'approved' && (
                <Button size="sm" variant="outline" loading={busy} onClick={() => run(() => setPartnerStatus(p.id, 'suspended', actor, reason || 'Tạm khoá bởi quản trị viên'), 'Đã tạm khoá đối tác')}>
                  <Ban /> Tạm khoá
                </Button>
              )}
            </div>
          </section>

          <section>
            <h4 className="mb-2 text-sm font-bold text-ocean-deep">Tỷ lệ hoa hồng</h4>
            <div className="flex items-end gap-2">
              <Field label={`Hiện tại: ${pct(p.commissionRate)}`} className="flex-1">
                {(id) => <Input id={id} type="number" step="0.5" min={0} max={50} placeholder="% (vd 12)" value={rate} onChange={(e) => setRate(e.target.value)} />}
              </Field>
              <Button loading={busy} disabled={rate === ''} onClick={() => run(() => setPartnerCommission(p.id, Number(rate) / 100, actor), 'Đã cập nhật hoa hồng').then((ok) => ok && setRate(''))}>
                Lưu
              </Button>
            </div>
          </section>

          <section className="grid grid-cols-2 gap-3">
            <StatCard label="GBV" value={formatVND(gbv)} />
            <StatCard label="Doanh thu đã hoàn thành" value={formatVND(revenue)} />
            <StatCard label="Hoa hồng ước tính" value={formatVND(commissionFor(revenue, p.commissionRate))} tone="sunset" />
            <StatCard label="Số booking" value={data.bookings.length} tone="teal" />
          </section>

          <section>
            <h4 className="mb-2 text-sm font-bold text-ocean-deep">Cơ sở trực thuộc</h4>
            <ul className="space-y-1.5 text-sm">
              {[...data.props.map((x) => ({ ...x, k: 'Lưu trú' })), ...data.rests.map((x) => ({ ...x, k: 'Nhà hàng' })), ...data.tours.map((x) => ({ ...x, k: 'Tour' }))].map((s) => (
                <li key={s.id} className="flex items-center justify-between gap-2 rounded-xl border border-line px-3 py-2">
                  <span className="truncate">
                    <span className="text-xs text-muted">{s.k} · </span>
                    {s.name}
                  </span>
                  <Badge tone={s.moderation === 'approved' ? 'success' : 'warning'}>{MODERATION_LABEL[s.moderation]}</Badge>
                </li>
              ))}
              {data.props.length + data.rests.length + data.tours.length === 0 && <li className="text-muted">Chưa có dịch vụ.</li>}
            </ul>
          </section>
        </div>
      )}
    </Drawer>
  );
}

const schema = z.object({
  businessName: z.string().min(3, 'Nhập tên doanh nghiệp'),
  fullName: z.string().min(2, 'Nhập tên người liên hệ'),
  email: z.string().email('Email không hợp lệ'),
  phone: z.string().min(9, 'SĐT không hợp lệ'),
  address: z.string().min(3, 'Nhập địa chỉ'),
  taxCode: z.string().min(1, 'Nhập mã số thuế'),
  description: z.string(),
});
type FormValues = z.infer<typeof schema>;

function CreatePartnerModal({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const { busy, run } = useRun();
  const [kinds, setKinds] = useState<ServiceKind[]>(['stay']);
  const { register, handleSubmit, formState, reset } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: { description: '' } });
  const submit = handleSubmit((v) =>
    run(() => registerPartner({ ...v, password: 'Demo@123', serviceKinds: kinds }), 'Đã tạo hồ sơ đối tác (chờ duyệt). Mật khẩu mặc định: Demo@123').then((ok) => {
      if (ok) {
        reset();
        onOpenChange(false);
      }
    }),
  );
  const e = formState.errors;
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Đăng ký đối tác"
      description="Tạo hồ sơ đối tác mới ở trạng thái chờ duyệt (UC17)."
      footer={<Button loading={busy} onClick={submit}>Tạo hồ sơ</Button>}
    >
      <form className="grid gap-3 sm:grid-cols-2" onSubmit={submit}>
        <Field label="Tên doanh nghiệp" error={e.businessName?.message} required className="sm:col-span-2">{(id) => <Input id={id} {...register('businessName')} />}</Field>
        <Field label="Người liên hệ" error={e.fullName?.message} required>{(id) => <Input id={id} {...register('fullName')} />}</Field>
        <Field label="Email đăng nhập" error={e.email?.message} required>{(id) => <Input id={id} type="email" {...register('email')} />}</Field>
        <Field label="Điện thoại" error={e.phone?.message} required>{(id) => <Input id={id} {...register('phone')} />}</Field>
        <Field label="Mã số thuế" error={e.taxCode?.message} required>{(id) => <Input id={id} {...register('taxCode')} />}</Field>
        <Field label="Địa chỉ" error={e.address?.message} required className="sm:col-span-2">{(id) => <Input id={id} {...register('address')} />}</Field>
        <div className="sm:col-span-2">
          <p className="mb-1 text-[13px] font-semibold text-ink/80">Loại dịch vụ</p>
          <div className="flex flex-wrap gap-4">
            {(['stay', 'restaurant', 'tour'] as ServiceKind[]).map((k) => (
              <Checkbox key={k} label={SERVICE_KIND_LABEL[k]} checked={kinds.includes(k)} onCheckedChange={(v) => setKinds((s) => (v ? [...s, k] : s.filter((x) => x !== k)))} />
            ))}
          </div>
        </div>
        <Field label="Mô tả" className="sm:col-span-2">{(id) => <Textarea id={id} {...register('description')} />}</Field>
      </form>
    </Modal>
  );
}
