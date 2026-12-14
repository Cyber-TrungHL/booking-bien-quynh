import { useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { Pencil, Plus, TicketPercent } from 'lucide-react';
import { PageHeader, Card, Badge, EmptyState, Switch, Checkbox } from '@/components/ui/primitives';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/dialog';
import { Field, Input, NativeSelect } from '@/components/ui/form';
import { saveEntity } from '@/services/catalogService';
import { useActor } from '@/stores/authStore';
import { useLive } from '@/hooks/useData';
import { db } from '@/database/db';
import { SERVICE_KIND_LABEL } from '@/constants/labels';
import type { Coupon, ServiceKind } from '@/types/models';
import { addDays, formatDate, todayISO } from '@/utils/date';
import { formatVND } from '@/utils/format';
import { errMsg, usePartnerId } from '../usePartnerData';
import { AdminPartnerPicker, Bar, FormGrid } from '../components/shared';

const schema = z
  .object({
    code: z.string().trim().min(3, 'Mã tối thiểu 3 ký tự').max(20).regex(/^[A-Za-z0-9_-]+$/, 'Chỉ gồm chữ, số, - _'),
    name: z.string().trim().min(3, 'Nhập tên chương trình'),
    discountType: z.enum(['percent', 'amount']),
    value: z.number().positive('Giá trị phải > 0'),
    maxDiscount: z.number().min(0),
    minOrder: z.number().min(0),
    startDate: z.string().min(10),
    endDate: z.string().min(10),
    usageLimit: z.number().int().min(1, 'Tối thiểu 1 lượt'),
    appliesTo: z.array(z.enum(['stay', 'restaurant', 'tour'])).min(1, 'Chọn ít nhất 1 loại dịch vụ'),
    active: z.boolean(),
  })
  .refine((v) => v.endDate >= v.startDate, { message: 'Ngày kết thúc phải sau ngày bắt đầu', path: ['endDate'] })
  .refine((v) => v.discountType === 'amount' || v.value <= 100, { message: 'Phần trăm tối đa 100', path: ['value'] });
type FormValues = z.infer<typeof schema>;

function CouponForm({ coupon, onDone }: { coupon: Coupon | null; onDone: () => void }) {
  const actor = useActor();
  const pid = usePartnerId();
  const { register, handleSubmit, control, watch, formState: { errors, isSubmitting } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: coupon
      ? { ...coupon, maxDiscount: coupon.maxDiscount ?? 0 }
      : { code: '', name: '', discountType: 'percent', value: 10, maxDiscount: 200_000, minOrder: 500_000, startDate: todayISO(), endDate: addDays(todayISO(), 30), usageLimit: 100, appliesTo: ['stay'], active: true },
  });
  const submit = async (v: FormValues) => {
    try {
      await saveEntity('coupons', { ...(coupon ?? { usedCount: 0 }), ...v, maxDiscount: v.maxDiscount || null, partnerId: pid }, actor);
      toast.success(coupon ? 'Đã cập nhật voucher' : 'Đã tạo voucher');
      onDone();
    } catch (e) {
      toast.error(errMsg(e));
    }
  };
  return (
    <form onSubmit={handleSubmit(submit)} className="space-y-4">
      <FormGrid>
        <Field label="Mã voucher" required error={errors.code?.message}>{(id) => <Input id={id} className="uppercase" disabled={!!coupon} {...register('code')} />}</Field>
        <Field label="Tên chương trình" required error={errors.name?.message}>{(id) => <Input id={id} {...register('name')} />}</Field>
        <Field label="Hình thức giảm">{(id) => <NativeSelect id={id} {...register('discountType')}><option value="percent">Giảm theo %</option><option value="amount">Giảm số tiền</option></NativeSelect>}</Field>
        <Field label={watch('discountType') === 'percent' ? 'Phần trăm giảm (%)' : 'Số tiền giảm (₫)'} error={errors.value?.message}>{(id) => <Input id={id} type="number" {...register('value', { valueAsNumber: true })} />}</Field>
        <Field label="Giảm tối đa (₫, 0 = không giới hạn)">{(id) => <Input id={id} type="number" step={10000} {...register('maxDiscount', { valueAsNumber: true })} />}</Field>
        <Field label="Giá trị đơn tối thiểu (₫)">{(id) => <Input id={id} type="number" step={10000} {...register('minOrder', { valueAsNumber: true })} />}</Field>
        <Field label="Bắt đầu">{(id) => <Input id={id} type="date" {...register('startDate')} />}</Field>
        <Field label="Kết thúc" error={errors.endDate?.message}>{(id) => <Input id={id} type="date" {...register('endDate')} />}</Field>
        <Field label="Số lượt sử dụng" error={errors.usageLimit?.message}>{(id) => <Input id={id} type="number" {...register('usageLimit', { valueAsNumber: true })} />}</Field>
      </FormGrid>
      <div>
        <p className="mb-1 text-[13px] font-semibold text-ink/80">Áp dụng cho</p>
        <Controller control={control} name="appliesTo" render={({ field }) => (
          <div className="flex flex-wrap gap-4">
            {(Object.keys(SERVICE_KIND_LABEL) as ServiceKind[]).map((k) => (
              <Checkbox key={k} label={SERVICE_KIND_LABEL[k]} checked={field.value.includes(k)} onCheckedChange={(c) => field.onChange(c ? [...field.value, k] : field.value.filter((x) => x !== k))} />
            ))}
          </div>
        )} />
        {errors.appliesTo && <p className="mt-1 text-xs text-red-600">{errors.appliesTo.message}</p>}
      </div>
      <Controller control={control} name="active" render={({ field }) => <Switch checked={field.value} onCheckedChange={field.onChange} label="Bật chương trình" />} />
      <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={onDone}>Huỷ</Button><Button type="submit" loading={isSubmitting}>Lưu voucher</Button></div>
    </form>
  );
}

export default function PartnerPromotions() {
  const actor = useActor();
  const pid = usePartnerId();
  const coupons = useLive(() => db.coupons.where('partnerId').equals(pid).toArray(), [pid]);
  const [edit, setEdit] = useState<Coupon | null | 'new'>(null);
  const today = todayISO();
  const stateOf = (c: Coupon) => (!c.active ? ['Đã tắt', 'neutral'] : today > c.endDate ? ['Hết hạn', 'danger'] : today < c.startDate ? ['Chưa bắt đầu', 'info'] : c.usedCount >= c.usageLimit ? ['Hết lượt', 'warning'] : ['Đang chạy', 'success']) as [string, 'neutral' | 'danger' | 'info' | 'warning' | 'success'];

  return (
    <div>
      <AdminPartnerPicker />
      <PageHeader eyebrow="Vận hành" title="Khuyến mãi" description="Tạo voucher riêng cho dịch vụ của bạn. Khách nhập mã ở bước Mã khuyến mãi khi thanh toán." actions={<Button onClick={() => setEdit('new')}><Plus /> Tạo voucher</Button>} />
      {coupons?.length === 0 && <EmptyState icon={<TicketPercent className="size-6" />} title="Chưa có voucher" description="Tạo voucher để thu hút khách đặt dịch vụ." />}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {(coupons ?? []).map((c) => {
          const [label, tone] = stateOf(c);
          return (
            <Card key={c.id} className="relative overflow-hidden p-5">
              <div className="absolute top-0 right-0 h-full w-2 bg-gradient-to-b from-turquoise to-sunset" />
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-mono text-xl font-bold tracking-wider text-ocean">{c.code}</p>
                  <p className="text-sm font-medium">{c.name}</p>
                </div>
                <Badge tone={tone}>{label}</Badge>
              </div>
              <p className="mt-3 text-2xl font-bold text-ocean-deep">{c.discountType === 'percent' ? `−${c.value}%` : `−${formatVND(c.value)}`}</p>
              <p className="text-xs text-muted">
                {c.maxDiscount ? `Tối đa ${formatVND(c.maxDiscount)} · ` : ''}Đơn từ {formatVND(c.minOrder)} · {c.appliesTo.map((k) => SERVICE_KIND_LABEL[k]).join(', ')}
              </p>
              <p className="mt-1 text-xs text-muted">{formatDate(c.startDate)} → {formatDate(c.endDate)}</p>
              <div className="mt-3">
                <div className="mb-1 flex justify-between text-xs"><span>Đã dùng</span><span className="tabular-nums">{c.usedCount}/{c.usageLimit}</span></div>
                <Bar value={c.usedCount} max={c.usageLimit} />
              </div>
              <div className="mt-4 flex items-center justify-between">
                <Switch checked={c.active} onCheckedChange={async (v) => { try { await saveEntity('coupons', { ...c, active: v }, actor); toast.success(v ? 'Đã bật voucher' : 'Đã tắt voucher'); } catch (e) { toast.error(errMsg(e)); } }} label={c.active ? 'Đang bật' : 'Đang tắt'} />
                <Button size="sm" variant="outline" onClick={() => setEdit(c)}><Pencil /> Sửa</Button>
              </div>
            </Card>
          );
        })}
      </div>
      <Modal open={edit !== null} onOpenChange={(o) => !o && setEdit(null)} title={edit === 'new' ? 'Tạo voucher' : 'Sửa voucher'} size="lg">
        {edit !== null && <CouponForm coupon={edit === 'new' ? null : edit} onDone={() => setEdit(null)} />}
      </Modal>
    </div>
  );
}
