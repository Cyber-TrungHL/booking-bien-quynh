import { useEffect, useMemo, useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { CalendarPlus, CheckCircle2, Lock, Pencil, Plus, Power, Send, Users, XCircle } from 'lucide-react';
import { PageHeader, Card, CardHeader, Badge, EmptyState } from '@/components/ui/primitives';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/dialog';
import { Field, Input, NativeSelect, Textarea } from '@/components/ui/form';
import { SceneImage } from '@/components/media/SceneImage';
import { BookingStatusBadge } from '@/components/booking/StatusBadges';
import { BookingManageDrawer } from '@/components/booking/BookingManageDrawer';
import { CANCELLATION_LABEL, EXPERIENCE_CATEGORY_LABEL, MODERATION_LABEL } from '@/constants/labels';
import { saveEntity } from '@/services/catalogService';
import { transitionBooking } from '@/services/bookingWorkflow';
import { isHolding } from '@/services/inventoryService';
import { useActor } from '@/stores/authStore';
import { useLive } from '@/hooks/useData';
import { db } from '@/database/db';
import type { Booking, SceneKind, Tour, TourSchedule } from '@/types/models';
import { addDays, eachDay, formatDate, todayISO, weekdayShort } from '@/utils/date';
import { formatVND } from '@/utils/format';
import { errMsg, usePartnerId, usePartnerTours } from '../usePartnerData';
import { AdminPartnerPicker, FormGrid, ScenePicker } from '../components/shared';

const tourSchema = z.object({
  name: z.string().trim().min(3, 'Tên tối thiểu 3 ký tự'),
  kind: z.enum(['tour', 'experience']),
  category: z.enum(['swimming', 'sunrise', 'fishing_village', 'fishing_with_locals', 'angling', 'seafood', 'camping', 'bbq', 'photography', 'local_tour', 'vehicle_rental', 'transfer']),
  shortDescription: z.string().trim().min(5, 'Nhập mô tả ngắn'),
  description: z.string().trim().min(20, 'Tối thiểu 20 ký tự'),
  durationHours: z.number().min(0.5, 'Thời lượng không hợp lệ'),
  maxGuests: z.number().int().min(1, 'Tối thiểu 1 khách'),
  priceAdult: z.number().int().min(0),
  priceChild: z.number().int().min(0),
  meetingPoint: z.string().trim().min(3, 'Nhập điểm hẹn'),
  conditions: z.string().trim().min(3, 'Nhập điều kiện tham gia'),
  includes: z.string(),
  cancellationPolicy: z.enum(['flexible', 'moderate', 'strict', 'non_refundable']),
  guideName: z.string().trim().min(2, 'Nhập hướng dẫn viên'),
  scene: z.string(),
});
type TourForm = z.infer<typeof tourSchema>;

function TourFormModal({ tour, onDone }: { tour: Tour | null; onDone: () => void }) {
  const actor = useActor();
  const pid = usePartnerId();
  const { register, handleSubmit, control, formState: { errors, isSubmitting } } = useForm<TourForm>({
    resolver: zodResolver(tourSchema),
    defaultValues: tour
      ? { ...tour, includes: tour.includes.join('\n'), scene: tour.cover.scene }
      : { name: '', kind: 'experience', category: 'sunrise', shortDescription: '', description: '', durationHours: 3, maxGuests: 12, priceAdult: 300_000, priceChild: 150_000, meetingPoint: 'Điểm hẹn gửi khi xác nhận đơn (demo)', conditions: 'Phù hợp mọi lứa tuổi.', includes: 'Hướng dẫn viên\nNước uống', cancellationPolicy: 'moderate', guideName: '', scene: 'sunrise' },
  });
  const submit = async (v: TourForm) => {
    try {
      const { scene, includes, ...rest } = v;
      await saveEntity('tours', {
        ...(tour ?? { status: 'active', moderation: 'pending', featured: false, ratingAvg: 0, ratingCount: 0, isDemo: true, location: { lat: 19.13, lng: 105.725, approximate: true } }),
        ...rest,
        partnerId: pid,
        includes: includes.split('\n').map((s) => s.trim()).filter(Boolean),
        cover: { scene: scene as SceneKind, seed: tour?.cover.seed ?? Math.floor(Math.random() * 900) + 100, alt: `${v.name} – ảnh minh hoạ` },
      }, actor);
      toast.success(tour ? 'Đã cập nhật tour' : 'Đã thêm tour – chờ kiểm duyệt');
      onDone();
    } catch (e) {
      toast.error(errMsg(e));
    }
  };
  return (
    <form onSubmit={handleSubmit(submit)} className="space-y-4">
      <FormGrid>
        <Field label="Tên tour / trải nghiệm" required error={errors.name?.message}>{(id) => <Input id={id} {...register('name')} />}</Field>
        <FormGrid>
          <Field label="Loại">{(id) => <NativeSelect id={id} {...register('kind')}><option value="tour">Tour</option><option value="experience">Trải nghiệm</option></NativeSelect>}</Field>
          <Field label="Nhóm">{(id) => (
            <NativeSelect id={id} {...register('category')}>{Object.entries(EXPERIENCE_CATEGORY_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</NativeSelect>
          )}</Field>
        </FormGrid>
      </FormGrid>
      <Field label="Mô tả ngắn" error={errors.shortDescription?.message}>{(id) => <Input id={id} {...register('shortDescription')} />}</Field>
      <Field label="Mô tả chi tiết" error={errors.description?.message}>{(id) => <Textarea id={id} rows={3} {...register('description')} />}</Field>
      <div className="grid gap-4 sm:grid-cols-4">
        <Field label="Thời lượng (giờ)" error={errors.durationHours?.message}>{(id) => <Input id={id} type="number" step={0.5} {...register('durationHours', { valueAsNumber: true })} />}</Field>
        <Field label="Khách tối đa" error={errors.maxGuests?.message}>{(id) => <Input id={id} type="number" {...register('maxGuests', { valueAsNumber: true })} />}</Field>
        <Field label="Giá người lớn">{(id) => <Input id={id} type="number" step={10000} {...register('priceAdult', { valueAsNumber: true })} />}</Field>
        <Field label="Giá trẻ em">{(id) => <Input id={id} type="number" step={10000} {...register('priceChild', { valueAsNumber: true })} />}</Field>
      </div>
      <FormGrid>
        <Field label="Điểm hẹn" error={errors.meetingPoint?.message}>{(id) => <Input id={id} {...register('meetingPoint')} />}</Field>
        <Field label="Hướng dẫn viên" error={errors.guideName?.message}>{(id) => <Input id={id} {...register('guideName')} />}</Field>
      </FormGrid>
      <Field label="Điều kiện tham gia" error={errors.conditions?.message}>{(id) => <Textarea id={id} rows={2} {...register('conditions')} />}</Field>
      <FormGrid>
        <Field label="Bao gồm / dịch vụ bổ sung (mỗi dòng 1 mục)">{(id) => <Textarea id={id} rows={3} {...register('includes')} />}</Field>
        <Field label="Chính sách huỷ">{(id) => <NativeSelect id={id} {...register('cancellationPolicy')}>{Object.entries(CANCELLATION_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</NativeSelect>}</Field>
      </FormGrid>
      <Controller control={control} name="scene" render={({ field }) => <ScenePicker value={field.value as SceneKind} onChange={field.onChange} seed={tour?.cover.seed ?? 11} />} />
      <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={onDone}>Huỷ</Button><Button type="submit" loading={isSubmitting}>Lưu</Button></div>
    </form>
  );
}

const schedSchema = z
  .object({ from: z.string().min(10, 'Chọn ngày'), to: z.string().min(10, 'Chọn ngày'), startTime: z.string().regex(/^\d{2}:\d{2}$/), capacity: z.number().int().min(1), guideName: z.string().trim().min(2, 'Nhập HDV') })
  .refine((v) => v.to >= v.from, { message: 'Ngày kết thúc phải sau ngày bắt đầu', path: ['to'] })
  .refine((v) => v.from >= todayISO(), { message: 'Không tạo lịch trong quá khứ', path: ['from'] });
type SchedForm = z.infer<typeof schedSchema>;

function ScheduleForm({ tour, onDone }: { tour: Tour; onDone: () => void }) {
  const actor = useActor();
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<SchedForm>({
    resolver: zodResolver(schedSchema),
    defaultValues: { from: addDays(todayISO(), 61), to: addDays(todayISO(), 67), startTime: '06:00', capacity: tour.maxGuests, guideName: tour.guideName },
  });
  const submit = async (v: SchedForm) => {
    try {
      const existing = await db.tourSchedules.where('tourId').equals(tour.id).toArray();
      let n = 0;
      for (const d of eachDay(v.from, v.to)) {
        if (existing.some((s) => s.date === d && s.startTime === v.startTime)) continue;
        await saveEntity('tourSchedules', { tourId: tour.id, date: d, startTime: v.startTime, capacity: v.capacity, guideName: v.guideName, status: 'open' }, actor);
        n++;
      }
      toast.success(`Đã tạo ${n} lịch khởi hành`);
      onDone();
    } catch (e) {
      toast.error(errMsg(e));
    }
  };
  return (
    <form onSubmit={handleSubmit(submit)} className="space-y-4">
      <FormGrid>
        <Field label="Từ ngày" error={errors.from?.message}>{(id) => <Input id={id} type="date" {...register('from')} />}</Field>
        <Field label="Đến ngày" error={errors.to?.message}>{(id) => <Input id={id} type="date" {...register('to')} />}</Field>
        <Field label="Giờ khởi hành">{(id) => <Input id={id} type="time" {...register('startTime')} />}</Field>
        <Field label="Số chỗ" error={errors.capacity?.message}>{(id) => <Input id={id} type="number" {...register('capacity', { valueAsNumber: true })} />}</Field>
      </FormGrid>
      <Field label="Hướng dẫn viên" error={errors.guideName?.message}>{(id) => <Input id={id} {...register('guideName')} />}</Field>
      <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={onDone}>Huỷ</Button><Button type="submit" loading={isSubmitting}>Tạo lịch</Button></div>
    </form>
  );
}

function SchedulesPanel({ tour }: { tour: Tour }) {
  const actor = useActor();
  const [from, setFrom] = useState(todayISO());
  const [addOpen, setAddOpen] = useState(false);
  const [guests, setGuests] = useState<TourSchedule | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const data = useLive(async () => {
    const schedules = (await db.tourSchedules.where('tourId').equals(tour.id).toArray()).filter((s) => s.date >= addDays(from, -1)).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 21);
    const bookings = await db.bookings.where('serviceId').equals(tour.id).toArray();
    const items = bookings.length ? await db.bookingItems.where('bookingId').anyOf(bookings.map((b) => b.id)).toArray() : [];
    const bySchedule = new Map<string, Booking[]>();
    for (const s of schedules) {
      const ids = new Set(items.filter((i) => i.refId === s.id).map((i) => i.bookingId));
      bySchedule.set(s.id, bookings.filter((b) => ids.has(b.id)));
    }
    return { schedules, bySchedule };
  }, [tour.id, from]);

  const setStatus = async (s: TourSchedule, status: TourSchedule['status']) => {
    try {
      const list = data?.bySchedule.get(s.id) ?? [];
      if (status === 'cancelled') {
        for (const b of list.filter((x) => ['Pending', 'Confirmed'].includes(x.status))) await transitionBooking(b.id, 'Cancelled', actor, { reason: 'Đối tác huỷ lịch khởi hành' });
      }
      if (status === 'completed') {
        for (const b of list.filter((x) => x.status === 'Confirmed')) await transitionBooking(b.id, 'Completed', actor);
      }
      await saveEntity('tourSchedules', { ...s, status }, actor);
      toast.success({ open: 'Đã mở lịch', closed: 'Đã đóng nhận khách', cancelled: 'Đã huỷ lịch và huỷ các đơn liên quan', completed: 'Đã hoàn thành tour' }[status]);
    } catch (e) {
      toast.error(errMsg(e));
    }
  };

  const guestList = guests ? data?.bySchedule.get(guests.id) ?? [] : [];
  return (
    <Card>
      <CardHeader
        title="Lịch khởi hành"
        description={tour.name}
        action={
          <div className="flex flex-wrap gap-2">
            <Input type="date" className="h-9 w-40" value={from} onChange={(e) => e.target.value && setFrom(e.target.value)} aria-label="Xem từ ngày" />
            <Button size="sm" onClick={() => setAddOpen(true)}><CalendarPlus /> Thêm lịch</Button>
          </div>
        }
      />
      <div className="overflow-x-auto" data-lenis-prevent>
        <table className="w-full min-w-[640px] text-sm">
          <thead className="bg-slate-50 text-left text-xs text-muted uppercase"><tr><th className="px-4 py-2">Ngày</th><th className="px-4 py-2">Giờ</th><th className="px-4 py-2">Khách</th><th className="px-4 py-2">HDV</th><th className="px-4 py-2">Trạng thái</th><th className="px-4 py-2" /></tr></thead>
          <tbody className="divide-y divide-line">
            {(data?.schedules ?? []).map((s) => {
              const list = data?.bySchedule.get(s.id) ?? [];
              const load = list.filter(isHolding).reduce((t, b) => t + b.adults + b.children, 0);
              return (
                <tr key={s.id}>
                  <td className="px-4 py-2 whitespace-nowrap">{weekdayShort(s.date)} {formatDate(s.date)}</td>
                  <td className="px-4 py-2">{s.startTime}</td>
                  <td className="px-4 py-2"><button className="font-semibold text-ocean hover:underline" onClick={() => setGuests(s)}>{load}/{s.capacity}</button></td>
                  <td className="px-4 py-2">{s.guideName}</td>
                  <td className="px-4 py-2"><Badge tone={s.status === 'open' ? 'success' : s.status === 'completed' ? 'info' : s.status === 'cancelled' ? 'danger' : 'neutral'}>{{ open: 'Đang mở', closed: 'Đã đóng', cancelled: 'Đã huỷ', completed: 'Hoàn thành' }[s.status]}</Badge></td>
                  <td className="px-4 py-2">
                    <div className="flex justify-end gap-1">
                      <Button size="sm" variant="ghost" onClick={() => setGuests(s)}><Users /> Khách</Button>
                      {s.status === 'open' && <Button size="sm" variant="ghost" onClick={() => setStatus(s, 'closed')}><Lock /> Đóng</Button>}
                      {s.status === 'closed' && <Button size="sm" variant="ghost" onClick={() => setStatus(s, 'open')}>Mở lại</Button>}
                      {(s.status === 'open' || s.status === 'closed') && s.date <= todayISO() && <Button size="sm" variant="success" onClick={() => setStatus(s, 'completed')}><CheckCircle2 /> Hoàn thành</Button>}
                      {(s.status === 'open' || s.status === 'closed') && <Button size="sm" variant="ghost" className="text-red-600" onClick={() => setStatus(s, 'cancelled')}><XCircle /> Huỷ lịch</Button>}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {data?.schedules.length === 0 && <p className="p-5 text-sm text-muted">Không có lịch khởi hành từ ngày đã chọn.</p>}
      </div>
      <Modal open={addOpen} onOpenChange={setAddOpen} title="Thêm lịch khởi hành">{addOpen && <ScheduleForm tour={tour} onDone={() => setAddOpen(false)} />}</Modal>
      <Modal open={!!guests} onOpenChange={(o) => !o && setGuests(null)} title={`Danh sách khách · ${guests ? formatDate(guests.date) : ''} ${guests?.startTime ?? ''}`}>
        {guestList.length === 0 ? <p className="text-sm text-muted">Chưa có khách đặt lịch này.</p> : (
          <ul className="divide-y divide-line">
            {guestList.map((b) => (
              <li key={b.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                <button className="text-left" onClick={() => setOpenId(b.id)}>
                  <p className="font-semibold">{b.guest.fullName} · {b.adults} NL{b.children ? ` + ${b.children} TE` : ''}</p>
                  <p className="text-xs text-muted">{b.code} · {b.guest.phone}</p>
                </button>
                <div className="flex items-center gap-2">
                  <BookingStatusBadge status={b.status} />
                  {b.status === 'Pending' && <Button size="sm" variant="success" onClick={async () => { try { await transitionBooking(b.id, 'Confirmed', actor); toast.success('Đã xác nhận'); } catch (e) { toast.error(errMsg(e)); } }}>Xác nhận</Button>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Modal>
      <BookingManageDrawer bookingId={openId} onClose={() => setOpenId(null)} area="partner" />
    </Card>
  );
}

export default function PartnerTours() {
  const actor = useActor();
  const tours = usePartnerTours();
  const [selected, setSelected] = useState('');
  const [edit, setEdit] = useState<Tour | null | 'new'>(null);
  useEffect(() => {
    if ((!selected || !tours?.some((t) => t.id === selected)) && tours?.length) setSelected(tours[0].id);
  }, [tours, selected]);
  const tour = useMemo(() => tours?.find((t) => t.id === selected), [tours, selected]);

  return (
    <div>
      <AdminPartnerPicker />
      <PageHeader eyebrow="Vận hành" title="Tour & trải nghiệm" description="Danh mục tour, lịch khởi hành, giá vé, hướng dẫn viên và danh sách khách." actions={<Button onClick={() => setEdit('new')}><Plus /> Thêm tour</Button>} />
      {tours?.length === 0 && <EmptyState title="Chưa có tour" description="Thêm tour hoặc trải nghiệm đầu tiên." />}
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {(tours ?? []).map((t) => (
          <Card key={t.id} className={`overflow-hidden transition ${t.id === selected ? 'ring-2 ring-ocean' : ''}`}>
            <button className="block w-full text-left" onClick={() => setSelected(t.id)}>
              <SceneImage image={t.cover} className="aspect-[16/8] w-full" />
            </button>
            <div className="space-y-2 p-4">
              <div className="flex flex-wrap gap-2">
                <Badge tone="sand">{EXPERIENCE_CATEGORY_LABEL[t.category]}</Badge>
                <Badge tone={t.moderation === 'approved' ? 'success' : 'warning'}>{MODERATION_LABEL[t.moderation]}</Badge>
                {t.status !== 'active' && <Badge>Tạm ngừng</Badge>}
              </div>
              <button className="text-left font-bold text-ocean-deep hover:underline" onClick={() => setSelected(t.id)}>{t.name}</button>
              <p className="text-xs text-muted">{t.durationHours} giờ · tối đa {t.maxGuests} khách · NL {formatVND(t.priceAdult)} · TE {formatVND(t.priceChild)}</p>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" onClick={() => setEdit(t)}><Pencil /> Sửa</Button>
                {t.moderation !== 'approved' && t.moderation !== 'pending' && <Button size="sm" variant="secondary" onClick={async () => { try { await saveEntity('tours', { ...t, moderation: 'pending' }, actor); toast.success('Đã gửi kiểm duyệt'); } catch (e) { toast.error(errMsg(e)); } }}><Send /> Gửi duyệt</Button>}
                <Button size="sm" variant="ghost" onClick={async () => { try { await saveEntity('tours', { ...t, status: t.status === 'active' ? 'inactive' : 'active' }, actor); toast.success('Đã cập nhật trạng thái'); } catch (e) { toast.error(errMsg(e)); } }}><Power /> {t.status === 'active' ? 'Tạm ngừng' : 'Mở lại'}</Button>
              </div>
            </div>
          </Card>
        ))}
      </div>
      {tour && <SchedulesPanel key={tour.id} tour={tour} />}
      <Modal open={edit !== null} onOpenChange={(o) => !o && setEdit(null)} title={edit === 'new' ? 'Thêm tour / trải nghiệm' : 'Sửa tour'} size="lg">
        {edit !== null && <TourFormModal tour={edit === 'new' ? null : edit} onDone={() => setEdit(null)} />}
      </Modal>
    </div>
  );
}
