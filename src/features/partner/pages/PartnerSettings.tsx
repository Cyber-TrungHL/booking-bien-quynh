import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { Info, Save } from 'lucide-react';
import { PageHeader, Card, CardHeader, Badge } from '@/components/ui/primitives';
import { Button } from '@/components/ui/button';
import { Field, Input, Textarea } from '@/components/ui/form';
import { db } from '@/database/db';
import { audit } from '@/services/core';
import { useActor } from '@/stores/authStore';
import { PARTNER_STATUS_LABEL, SERVICE_KIND_LABEL } from '@/constants/labels';
import { formatDate, nowISO } from '@/utils/date';
import { formatPercent } from '@/utils/format';
import { errMsg, usePartner } from '../usePartnerData';
import { AdminPartnerPicker, FormGrid } from '../components/shared';

const schema = z.object({
  businessName: z.string().trim().min(3, 'Tên tối thiểu 3 ký tự'),
  contactName: z.string().trim().min(2, 'Nhập người liên hệ'),
  phone: z.string().trim().min(6, 'Số điện thoại không hợp lệ'),
  email: z.string().trim().email('Email không hợp lệ'),
  address: z.string().trim().min(5, 'Nhập địa chỉ'),
  description: z.string().trim().max(1000),
});
type FormValues = z.infer<typeof schema>;

export default function PartnerSettings() {
  const actor = useActor();
  const partner = usePartner();
  const { register, handleSubmit, reset, formState: { errors, isSubmitting, isDirty } } = useForm<FormValues>({ resolver: zodResolver(schema) });
  useEffect(() => {
    if (partner) reset({ businessName: partner.businessName, contactName: partner.contactName, phone: partner.phone, email: partner.email, address: partner.address, description: partner.description });
  }, [partner, reset]);

  const submit = async (v: FormValues) => {
    if (!partner) return;
    try {
      const before = { businessName: partner.businessName, contactName: partner.contactName, phone: partner.phone, email: partner.email, address: partner.address, description: partner.description };
      await db.partners.update(partner.id, { ...v, updatedAt: nowISO() });
      await audit(actor, 'partner.update_profile', 'Partner', partner.id, before, v);
      toast.success('Đã lưu hồ sơ đối tác');
    } catch (e) {
      toast.error(errMsg(e));
    }
  };

  return (
    <div>
      <AdminPartnerPicker />
      <PageHeader eyebrow="Tài khoản" title="Cài đặt đối tác" description="Thông tin hồ sơ kinh doanh hiển thị với quản trị viên và trên phiếu đối soát." />
      {!partner ? <p className="text-sm text-muted">Đang tải…</p> : (
        <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
          <Card>
            <CardHeader title="Hồ sơ kinh doanh" />
            <form onSubmit={handleSubmit(submit)} className="space-y-4 p-5">
              <FormGrid>
                <Field label="Tên doanh nghiệp / hộ kinh doanh" required error={errors.businessName?.message}>{(id) => <Input id={id} {...register('businessName')} />}</Field>
                <Field label="Người liên hệ" required error={errors.contactName?.message}>{(id) => <Input id={id} {...register('contactName')} />}</Field>
                <Field label="Điện thoại" required error={errors.phone?.message}>{(id) => <Input id={id} {...register('phone')} />}</Field>
                <Field label="Email" required error={errors.email?.message}>{(id) => <Input id={id} type="email" {...register('email')} />}</Field>
              </FormGrid>
              <Field label="Địa chỉ" required error={errors.address?.message}>{(id) => <Input id={id} {...register('address')} />}</Field>
              <Field label="Giới thiệu" error={errors.description?.message}>{(id) => <Textarea id={id} rows={4} {...register('description')} />}</Field>
              <div className="flex justify-end"><Button type="submit" loading={isSubmitting} disabled={!isDirty}><Save /> Lưu hồ sơ</Button></div>
            </form>
          </Card>
          <div className="space-y-6">
            <Card className="space-y-3 p-5 text-sm">
              <p className="font-bold text-ocean-deep">Thông tin hợp tác</p>
              <p className="flex justify-between"><span className="text-muted">Trạng thái</span><Badge tone={partner.status === 'approved' ? 'success' : 'warning'}>{PARTNER_STATUS_LABEL[partner.status]}</Badge></p>
              <p className="flex justify-between"><span className="text-muted">Tỷ lệ hoa hồng</span><b>{formatPercent(partner.commissionRate)}</b></p>
              <p className="flex justify-between"><span className="text-muted">Mã số thuế</span><b>{partner.taxCode}</b></p>
              <p className="flex justify-between"><span className="text-muted">Tài khoản nhận</span><b>{partner.bankInfoMasked}</b></p>
              <p className="flex justify-between"><span className="text-muted">Loại dịch vụ</span><b className="text-right">{partner.serviceKinds.map((k) => SERVICE_KIND_LABEL[k]).join(', ')}</b></p>
              <p className="flex justify-between"><span className="text-muted">Tham gia</span><b>{formatDate(partner.createdAt)}</b></p>
              <p className="text-xs text-muted">Tỷ lệ hoa hồng và trạng thái do quản trị viên cấu hình.</p>
            </Card>
            <Card className="flex gap-3 border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
              <Info className="mt-0.5 size-5 shrink-0" />
              <p>Đây là môi trường thử nghiệm: dữ liệu lưu trên trình duyệt, không lưu thông tin ngân hàng thật và không phát sinh giao dịch tài chính.</p>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
