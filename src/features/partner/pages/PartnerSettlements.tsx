import { useState } from 'react';
import { Download, Eye, Printer, Wallet, Landmark, Hourglass } from 'lucide-react';
import { PageHeader, Card, Badge, EmptyState, StatCard } from '@/components/ui/primitives';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/dialog';
import { useLive } from '@/hooks/useData';
import { db } from '@/database/db';
import type { Booking, Settlement } from '@/types/models';
import { formatDate, formatDateTime } from '@/utils/date';
import { exportCSV, formatVND } from '@/utils/format';
import { BOOKING_STATUS_LABEL } from '@/constants/labels';
import { usePartner, usePartnerId } from '../usePartnerData';
import { AdminPartnerPicker } from '../components/shared';

const STATUS: Record<Settlement['status'], [string, 'warning' | 'info' | 'success']> = {
  draft: ['Chờ xác nhận', 'warning'],
  confirmed: ['Đã xác nhận', 'info'],
  paid: ['Đã thanh toán', 'success'],
};

export default function PartnerSettlements() {
  const pid = usePartnerId();
  const partner = usePartner();
  const settlements = useLive(async () => (await db.settlements.where('partnerId').equals(pid).toArray()).sort((a, b) => b.periodStart.localeCompare(a.periodStart)), [pid]);
  const [detail, setDetail] = useState<Settlement | null>(null);
  const detailBookings = useLive(async () => (detail ? db.bookings.where('id').anyOf(detail.bookingIds).toArray() : ([] as Booking[])), [detail?.id]);
  const commissions = useLive(async () => (detail ? db.commissions.where('settlementId').equals(detail.id).toArray() : []), [detail?.id]);

  const total = (k: 'netPayable') => (settlements ?? []).reduce((s, x) => s + x[k], 0);
  const paid = (settlements ?? []).filter((s) => s.status === 'paid').reduce((s, x) => s + x.netPayable, 0);
  const waiting = (settlements ?? []).filter((s) => s.status !== 'paid').reduce((s, x) => s + x.netPayable, 0);

  const exportList = () =>
    exportCSV('doi-soat.csv', (settlements ?? []).map((s) => ({
      'Kỳ từ': formatDate(s.periodStart), 'Kỳ đến': formatDate(s.periodEnd), 'Số booking': s.bookingIds.length, 'Tổng tiền booking': s.grossAmount,
      'Hoa hồng': s.commissionAmount, 'Hoàn tiền': s.refundAmount, 'Thực nhận': s.netPayable, 'Trạng thái': STATUS[s.status][0],
    })));

  return (
    <div>
      <AdminPartnerPicker />
      <PageHeader
        eyebrow="Tài chính"
        title="Đối soát"
        description={`Các kỳ đối soát do quản trị viên tạo. Hoa hồng hiện áp dụng: ${Math.round((partner?.commissionRate ?? 0) * 100)}%. Thanh toán chỉ mô phỏng.`}
        actions={<Button variant="outline" onClick={exportList} disabled={!settlements?.length}><Download /> Xuất CSV</Button>}
      />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard label="Tổng thực nhận các kỳ" value={formatVND(total('netPayable'))} icon={<Wallet />} />
        <StatCard label="Đã thanh toán" value={formatVND(paid)} icon={<Landmark />} tone="teal" />
        <StatCard label="Chờ thanh toán" value={formatVND(waiting)} icon={<Hourglass />} tone="sunset" />
      </div>
      {settlements?.length === 0 && <EmptyState title="Chưa có kỳ đối soát" description="Quản trị viên sẽ tạo kỳ đối soát định kỳ cho các booking đã hoàn thành." />}
      <div className="space-y-3">
        {(settlements ?? []).map((s) => (
          <Card key={s.id} className="flex flex-wrap items-center justify-between gap-4 p-5">
            <div>
              <p className="font-bold text-ocean-deep">Kỳ {formatDate(s.periodStart)} → {formatDate(s.periodEnd)}</p>
              <p className="text-xs text-muted">{s.bookingIds.length} booking · tạo {formatDateTime(s.createdAt)}{s.paidAt ? ` · thanh toán ${formatDateTime(s.paidAt)}` : ''}</p>
            </div>
            <div className="grid grid-cols-3 gap-6 text-sm">
              <span><span className="block text-xs text-muted">Tổng booking</span><b className="tabular-nums">{formatVND(s.grossAmount)}</b></span>
              <span><span className="block text-xs text-muted">Hoa hồng</span><b className="tabular-nums text-[#b9620a]">−{formatVND(s.commissionAmount)}</b></span>
              <span><span className="block text-xs text-muted">Thực nhận</span><b className="tabular-nums text-emerald-700">{formatVND(s.netPayable)}</b></span>
            </div>
            <div className="flex items-center gap-2">
              <Badge tone={STATUS[s.status][1]}>{STATUS[s.status][0]}</Badge>
              <Button size="sm" variant="outline" onClick={() => setDetail(s)}><Eye /> Chi tiết</Button>
            </div>
          </Card>
        ))}
      </div>
      <Modal
        open={!!detail}
        onOpenChange={(o) => !o && setDetail(null)}
        title={detail ? `Đối soát ${formatDate(detail.periodStart)} → ${formatDate(detail.periodEnd)}` : ''}
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => detail && exportCSV(`doi-soat-${detail.periodStart}.csv`, (detailBookings ?? []).map((b) => ({ 'Mã booking': b.code, 'Dịch vụ': b.serviceSnapshot.name, Ngày: formatDate(b.endDate), 'Tổng tiền': b.price.total, 'Hoa hồng': commissions?.find((c) => c.bookingId === b.id)?.amount ?? 0 })))}><Download /> CSV</Button>
            <Button onClick={() => window.print()}><Printer /> In</Button>
          </>
        }
      >
        {detail && (
          <div className="print-modal space-y-4">
            <div className="grid grid-cols-2 gap-3 rounded-2xl bg-slate-50 p-4 text-sm sm:grid-cols-4">
              <span><span className="block text-xs text-muted">Tổng booking</span><b>{formatVND(detail.grossAmount)}</b></span>
              <span><span className="block text-xs text-muted">Hoa hồng</span><b>{formatVND(detail.commissionAmount)}</b></span>
              <span><span className="block text-xs text-muted">Hoàn tiền</span><b>{formatVND(detail.refundAmount)}</b></span>
              <span><span className="block text-xs text-muted">Thực nhận</span><b className="text-emerald-700">{formatVND(detail.netPayable)}</b></span>
            </div>
            <p className="text-sm">Trạng thái: <Badge tone={STATUS[detail.status][1]}>{STATUS[detail.status][0]}</Badge> {partner && <span className="text-muted">· Tài khoản nhận: {partner.bankInfoMasked}</span>}</p>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] text-sm">
                <thead className="text-left text-xs text-muted"><tr><th className="py-2">Booking</th><th>Dịch vụ</th><th>Ngày</th><th>Trạng thái</th><th className="text-right">Tổng</th><th className="text-right">Hoa hồng</th></tr></thead>
                <tbody className="divide-y divide-line">
                  {(detailBookings ?? []).map((b) => (
                    <tr key={b.id}>
                      <td className="py-2 font-mono text-ocean">{b.code}</td>
                      <td className="max-w-48 truncate">{b.serviceSnapshot.name}</td>
                      <td>{formatDate(b.endDate)}</td>
                      <td>{BOOKING_STATUS_LABEL[b.status]}</td>
                      <td className="text-right tabular-nums">{formatVND(b.price.total)}</td>
                      <td className="text-right tabular-nums">{formatVND(commissions?.find((c) => c.bookingId === b.id)?.amount ?? 0)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-xs text-muted">Bản đối soát mô phỏng – không phát sinh chuyển khoản thật.</p>
          </div>
        )}
      </Modal>
    </div>
  );
}
