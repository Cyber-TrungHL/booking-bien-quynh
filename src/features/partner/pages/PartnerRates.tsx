import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { Plus, Save, Trash2, Pencil } from 'lucide-react';
import { PageHeader, Card, CardHeader, Badge, EmptyState, Switch } from '@/components/ui/primitives';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/dialog';
import { Field, Input, NativeSelect } from '@/components/ui/form';
import { BarsChart } from '@/components/charts/Charts';
import { useLive, useSettings } from '@/hooks/useData';
import { db } from '@/database/db';
import { nightlyPrice } from '@/services/pricing';
import { saveEntity, deleteEntity } from '@/services/catalogService';
import { useActor } from '@/stores/authStore';
import { addDays, formatDate, todayISO, weekdayShort } from '@/utils/date';
import { formatVND } from '@/utils/format';
import type { RoomRate, RoomType } from '@/types/models';
import { errMsg, usePartnerProperties } from '../usePartnerData';
import { AdminPartnerPicker, FormGrid } from '../components/shared';

function PriceRow({ rt }: { rt: RoomType }) {
  const actor = useActor();
  const [v, setV] = useState({ basePrice: rt.basePrice, weekendPrice: rt.weekendPrice, holidayPrice: rt.holidayPrice, peakPrice: rt.peakPrice });
  const [busy, setBusy] = useState(false);
  useEffect(() => setV({ basePrice: rt.basePrice, weekendPrice: rt.weekendPrice, holidayPrice: rt.holidayPrice, peakPrice: rt.peakPrice }), [rt]);
  const dirty = v.basePrice !== rt.basePrice || v.weekendPrice !== rt.weekendPrice || v.holidayPrice !== rt.holidayPrice || v.peakPrice !== rt.peakPrice;
  const save = async () => {
    if (Object.values(v).some((x) => !Number.isFinite(x) || x < 10_000)) return toast.error('Giá phải từ 10.000₫');
    setBusy(true);
    try {
      await saveEntity('roomTypes', { ...rt, ...v }, actor);
      toast.success(`Đã cập nhật giá ${rt.name}. Website khách sẽ hiển thị giá mới ngay.`);
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setBusy(false);
    }
  };
  const field = (k: keyof typeof v, label: string) => (
    <Field label={label}>{(id) => <Input id={id} type="number" step={10000} value={v[k]} onChange={(e) => setV({ ...v, [k]: Number(e.target.value) })} />}</Field>
  );
  return (
    <div className="grid items-end gap-3 border-t border-line px-5 py-4 first:border-0 md:grid-cols-[180px_repeat(4,1fr)_auto]">
      <p className="font-semibold text-ocean-deep">{rt.name}</p>
      {field('basePrice', 'Giá cơ bản')}
      {field('weekendPrice', 'Cuối tuần (T6, T7)')}
      {field('holidayPrice', 'Ngày lễ')}
      {field('peakPrice', 'Mùa cao điểm')}
      <Button disabled={!dirty} loading={busy} onClick={save}><Save /> Lưu</Button>
    </div>
  );
}

const rateSchema = z
  .object({
    name: z.string().trim().min(3, 'Nhập tên giai đoạn'),
    kind: z.enum(['peak', 'holiday']),
    roomTypeId: z.string(),
    startDate: z.string().min(10, 'Chọn ngày'),
    endDate: z.string().min(10, 'Chọn ngày'),
    active: z.boolean(),
  })
  .refine((v) => v.endDate >= v.startDate, { message: 'Ngày kết thúc phải sau ngày bắt đầu', path: ['endDate'] });
type RateForm = z.infer<typeof rateSchema>;

function RateFormModal({ propertyId, types, rate, onDone }: { propertyId: string; types: RoomType[]; rate: RoomRate | null; onDone: () => void }) {
  const actor = useActor();
  const { register, handleSubmit, watch, setValue, formState: { errors, isSubmitting } } = useForm<RateForm>({
    resolver: zodResolver(rateSchema),
    defaultValues: rate
      ? { name: rate.name, kind: rate.kind, roomTypeId: rate.roomTypeId ?? '', startDate: rate.startDate, endDate: rate.endDate, active: rate.active }
      : { name: '', kind: 'peak', roomTypeId: '', startDate: todayISO(), endDate: addDays(todayISO(), 7), active: true },
  });
  const submit = async (v: RateForm) => {
    try {
      await saveEntity('roomRates', { ...(rate ?? {}), ...v, propertyId, roomTypeId: v.roomTypeId || null }, actor);
      toast.success('Đã lưu giai đoạn giá');
      onDone();
    } catch (e) {
      toast.error(errMsg(e));
    }
  };
  return (
    <form onSubmit={handleSubmit(submit)} className="space-y-4">
      <Field label="Tên giai đoạn" required error={errors.name?.message}>{(id) => <Input id={id} placeholder="VD: Lễ hội biển" {...register('name')} />}</Field>
      <FormGrid>
        <Field label="Loại giá">{(id) => <NativeSelect id={id} {...register('kind')}><option value="peak">Mùa cao điểm</option><option value="holiday">Ngày lễ</option></NativeSelect>}</Field>
        <Field label="Áp dụng cho">{(id) => (
          <NativeSelect id={id} {...register('roomTypeId')}>
            <option value="">Tất cả loại phòng</option>
            {types.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </NativeSelect>
        )}</Field>
        <Field label="Từ ngày" error={errors.startDate?.message}>{(id) => <Input id={id} type="date" {...register('startDate')} />}</Field>
        <Field label="Đến ngày" error={errors.endDate?.message}>{(id) => <Input id={id} type="date" {...register('endDate')} />}</Field>
      </FormGrid>
      <Switch checked={watch('active')} onCheckedChange={(c) => setValue('active', c)} label="Kích hoạt" />
      <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={onDone}>Huỷ</Button><Button type="submit" loading={isSubmitting}>Lưu</Button></div>
    </form>
  );
}

export default function PartnerRates() {
  const actor = useActor();
  const settings = useSettings();
  const properties = usePartnerProperties();
  const [propertyId, setPropertyId] = useState('');
  const [previewType, setPreviewType] = useState('');
  const [edit, setEdit] = useState<RoomRate | null | 'new'>(null);
  useEffect(() => {
    if (!propertyId && properties?.length) setPropertyId(properties[0].id);
  }, [properties, propertyId]);
  const types = useLive(() => (propertyId ? db.roomTypes.where('propertyId').equals(propertyId).toArray() : []), [propertyId]);
  const rates = useLive(() => (propertyId ? db.roomRates.where('propertyId').equals(propertyId).toArray() : []), [propertyId]);
  useEffect(() => {
    if (types?.length && !types.some((t) => t.id === previewType)) setPreviewType(types[0].id);
  }, [types, previewType]);
  const overrides = useLive(() => (previewType ? db.roomInventory.where('roomTypeId').equals(previewType).toArray() : []), [previewType]);

  const preview = useMemo(() => {
    const rt = types?.find((t) => t.id === previewType);
    if (!rt || !rates || !overrides) return [];
    const today = todayISO();
    return Array.from({ length: 30 }, (_, i) => {
      const d = addDays(today, i);
      const p = nightlyPrice(rt, d, { rates, overrides, settings });
      return { date: d, label: `${weekdayShort(d)} ${formatDate(d).slice(0, 5)}`, price: p.price, kind: p.label };
    });
  }, [types, previewType, rates, overrides, settings]);

  return (
    <div>
      <AdminPartnerPicker />
      <PageHeader
        eyebrow="Lưu trú"
        title="Bảng giá phòng"
        description="Giá cơ bản, cuối tuần, ngày lễ, mùa cao điểm và các giai đoạn giá đặc biệt. Ưu tiên: giá theo ngày > lễ > cao điểm > cuối tuần > cơ bản."
        actions={
          <NativeSelect className="w-auto min-w-64" value={propertyId} onChange={(e) => setPropertyId(e.target.value)} aria-label="Chọn cơ sở">
            {(properties ?? []).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </NativeSelect>
        }
      />
      {properties?.length === 0 ? (
        <EmptyState title="Chưa có cơ sở lưu trú" />
      ) : (
        <div className="space-y-6">
          <Card>
            <CardHeader title="Giá theo loại phòng" description="Thay đổi giá không ảnh hưởng tới các booking đã tạo (giá được lưu snapshot)." />
            {(types ?? []).map((t) => <PriceRow key={t.id} rt={t} />)}
            {types?.length === 0 && <p className="p-5 text-sm text-muted">Chưa có loại phòng.</p>}
          </Card>

          <Card>
            <CardHeader title="Giai đoạn giá đặc biệt" description={`Ngày lễ toàn hệ thống: ${settings.holidays.length} ngày · Mùa cao điểm hệ thống: ${settings.peakSeasons.map((p) => `${p.name} (${p.start} → ${p.end})`).join(', ')}`} action={<Button size="sm" onClick={() => setEdit('new')}><Plus /> Thêm giai đoạn</Button>} />
            <div className="divide-y divide-line">
              {(rates ?? []).length === 0 && <p className="p-5 text-sm text-muted">Chưa có giai đoạn giá riêng của cơ sở.</p>}
              {(rates ?? []).map((r) => (
                <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-sm">
                  <div>
                    <p className="font-semibold">{r.name} <Badge tone={r.kind === 'holiday' ? 'danger' : 'warning'}>{r.kind === 'holiday' ? 'Ngày lễ' : 'Cao điểm'}</Badge> {!r.active && <Badge>Tắt</Badge>}</p>
                    <p className="text-xs text-muted">{formatDate(r.startDate)} → {formatDate(r.endDate)} · {r.roomTypeId ? types?.find((t) => t.id === r.roomTypeId)?.name : 'Tất cả loại phòng'}</p>
                  </div>
                  <div className="flex gap-2">
                    <Switch checked={r.active} onCheckedChange={async (c) => { try { await saveEntity('roomRates', { ...r, active: c }, actor); toast.success('Đã cập nhật'); } catch (e) { toast.error(errMsg(e)); } }} />
                    <Button size="sm" variant="outline" onClick={() => setEdit(r)}><Pencil /> Sửa</Button>
                    <Button size="sm" variant="ghost" onClick={async () => { try { await deleteEntity('roomRates', r.id, actor); toast.success('Đã xoá'); } catch (e) { toast.error(errMsg(e)); } }}><Trash2 /> Xoá</Button>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Xem trước giá 30 ngày tới"
              description="Giá khách nhìn thấy trên website, đã áp dụng toàn bộ quy tắc"
              action={
                <NativeSelect className="h-9 w-auto" value={previewType} onChange={(e) => setPreviewType(e.target.value)} aria-label="Loại phòng xem trước">
                  {(types ?? []).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                </NativeSelect>
              }
            />
            <div className="p-4">
              <BarsChart data={preview} xKey="label" series={[{ key: 'price', name: 'Giá/đêm' }]} height={240} />
              <div className="mt-4 grid grid-cols-2 gap-2 text-xs sm:grid-cols-5 lg:grid-cols-10">
                {preview.map((p) => (
                  <div key={p.date} className="rounded-lg bg-slate-50 p-2">
                    <p className="font-semibold">{p.label}</p>
                    <p className="tabular-nums">{formatVND(p.price)}</p>
                    <p className="text-muted">{p.kind}</p>
                  </div>
                ))}
              </div>
            </div>
          </Card>
        </div>
      )}
      <Modal open={edit !== null} onOpenChange={(o) => !o && setEdit(null)} title={edit === 'new' ? 'Thêm giai đoạn giá' : 'Sửa giai đoạn giá'}>
        {edit !== null && <RateFormModal propertyId={propertyId} types={types ?? []} rate={edit === 'new' ? null : edit} onDone={() => setEdit(null)} />}
      </Modal>
    </div>
  );
}
