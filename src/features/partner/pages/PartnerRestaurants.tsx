import { useEffect, useMemo, useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { CheckCircle2, ChevronLeft, ChevronRight, Pencil, Plus, Power, Send, Trash2, UtensilsCrossed } from 'lucide-react';
import { PageHeader, Card, CardHeader, Badge, EmptyState, Switch, Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/primitives';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/dialog';
import { Field, Input, NativeSelect, Textarea } from '@/components/ui/form';
import { SceneImage } from '@/components/media/SceneImage';
import { BookingStatusBadge } from '@/components/booking/StatusBadges';
import { BookingManageDrawer } from '@/components/booking/BookingManageDrawer';
import { MODERATION_LABEL } from '@/constants/labels';
import { saveEntity, deleteEntity } from '@/services/catalogService';
import { transitionBooking } from '@/services/bookingWorkflow';
import { slotsFor, isHolding } from '@/services/inventoryService';
import { useActor } from '@/stores/authStore';
import { useLive } from '@/hooks/useData';
import { db } from '@/database/db';
import type { MenuCategory, MenuItem, Restaurant, RestaurantTable, SceneKind } from '@/types/models';
import { addDays, formatDate, todayISO } from '@/utils/date';
import { formatVND } from '@/utils/format';
import { errMsg, usePartnerId, usePartnerRestaurants } from '../usePartnerData';
import { AdminPartnerPicker, FormGrid, ScenePicker } from '../components/shared';

const restSchema = z
  .object({
    name: z.string().trim().min(3, 'Tên tối thiểu 3 ký tự'),
    cuisine: z.string().trim().min(2, 'Nhập phong cách ẩm thực'),
    shortDescription: z.string().trim().min(10, 'Tối thiểu 10 ký tự'),
    description: z.string().trim().min(20, 'Tối thiểu 20 ký tự'),
    address: z.string().trim().min(5, 'Nhập địa chỉ'),
    lat: z.number(),
    lng: z.number(),
    openTime: z.string().regex(/^\d{2}:\d{2}$/),
    closeTime: z.string().regex(/^\d{2}:\d{2}$/),
    priceFrom: z.number().int().min(0),
    priceTo: z.number().int().min(0),
    depositPerGuest: z.number().int().min(0),
    phone: z.string().trim().min(6, 'Số điện thoại không hợp lệ'),
    scene: z.string(),
    imageUrl: z.union([z.literal(''), z.string().url('URL không hợp lệ')]),
  })
  .refine((v) => v.closeTime > v.openTime, { message: 'Giờ đóng cửa phải sau giờ mở cửa', path: ['closeTime'] })
  .refine((v) => v.priceTo >= v.priceFrom, { message: 'Giá đến phải ≥ giá từ', path: ['priceTo'] });
type RestForm = z.infer<typeof restSchema>;

function RestaurantForm({ restaurant, onDone }: { restaurant: Restaurant | null; onDone: () => void }) {
  const actor = useActor();
  const pid = usePartnerId();
  const { register, handleSubmit, control, formState: { errors, isSubmitting } } = useForm<RestForm>({
    resolver: zodResolver(restSchema),
    defaultValues: restaurant
      ? { ...restaurant, lat: restaurant.location.lat, lng: restaurant.location.lng, scene: restaurant.cover.scene, imageUrl: restaurant.cover.url ?? '' }
      : { name: '', cuisine: 'Hải sản', shortDescription: '', description: '', address: 'Khu vực ven biển Quỳnh Lưu, Nghệ An (địa chỉ demo)', lat: 19.13, lng: 105.725, openTime: '10:00', closeTime: '22:00', priceFrom: 80_000, priceTo: 400_000, depositPerGuest: 50_000, phone: '', scene: 'seafood', imageUrl: '' },
  });
  const submit = async (v: RestForm) => {
    try {
      const { lat, lng, scene, imageUrl, ...rest } = v;
      await saveEntity('restaurants', {
        ...(restaurant ?? { status: 'active', moderation: 'pending', featured: false, ratingAvg: 0, ratingCount: 0, isDemo: true }),
        ...rest,
        partnerId: pid,
        location: { lat, lng, approximate: true },
        cover: { scene: scene as SceneKind, seed: restaurant?.cover.seed ?? Math.floor(Math.random() * 900) + 100, url: imageUrl || null, alt: `${v.name} – ảnh minh hoạ` },
      }, actor);
      toast.success(restaurant ? 'Đã cập nhật nhà hàng' : 'Đã thêm nhà hàng – chờ kiểm duyệt');
      onDone();
    } catch (e) {
      toast.error(errMsg(e));
    }
  };
  return (
    <form onSubmit={handleSubmit(submit)} className="space-y-4">
      <FormGrid>
        <Field label="Tên nhà hàng" required error={errors.name?.message}>{(id) => <Input id={id} {...register('name')} />}</Field>
        <Field label="Phong cách ẩm thực" error={errors.cuisine?.message}>{(id) => <Input id={id} {...register('cuisine')} />}</Field>
      </FormGrid>
      <Field label="Mô tả ngắn" error={errors.shortDescription?.message}>{(id) => <Input id={id} {...register('shortDescription')} />}</Field>
      <Field label="Mô tả" error={errors.description?.message}>{(id) => <Textarea id={id} rows={3} {...register('description')} />}</Field>
      <Field label="Địa chỉ" error={errors.address?.message}>{(id) => <Input id={id} {...register('address')} />}</Field>
      <FormGrid cols={3}>
        <Field label="Vĩ độ" hint="Toạ độ minh hoạ">{(id) => <Input id={id} type="number" step="0.00001" {...register('lat', { valueAsNumber: true })} />}</Field>
        <Field label="Kinh độ">{(id) => <Input id={id} type="number" step="0.00001" {...register('lng', { valueAsNumber: true })} />}</Field>
        <Field label="Điện thoại" error={errors.phone?.message}>{(id) => <Input id={id} {...register('phone')} />}</Field>
        <Field label="Giờ mở cửa">{(id) => <Input id={id} type="time" {...register('openTime')} />}</Field>
        <Field label="Giờ đóng cửa" error={errors.closeTime?.message}>{(id) => <Input id={id} type="time" {...register('closeTime')} />}</Field>
        <Field label="Đặt cọc / khách (demo)">{(id) => <Input id={id} type="number" step={10000} {...register('depositPerGuest', { valueAsNumber: true })} />}</Field>
        <Field label="Giá tham khảo từ">{(id) => <Input id={id} type="number" step={10000} {...register('priceFrom', { valueAsNumber: true })} />}</Field>
        <Field label="Giá tham khảo đến" error={errors.priceTo?.message}>{(id) => <Input id={id} type="number" step={10000} {...register('priceTo', { valueAsNumber: true })} />}</Field>
      </FormGrid>
      <Controller control={control} name="scene" render={({ field }) => <ScenePicker value={field.value as SceneKind} onChange={field.onChange} seed={restaurant?.cover.seed ?? 9} />} />
      <Field label="URL ảnh thật (tuỳ chọn)" error={errors.imageUrl?.message}>{(id) => <Input id={id} {...register('imageUrl')} />}</Field>
      <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={onDone}>Huỷ</Button><Button type="submit" loading={isSubmitting}>Lưu</Button></div>
    </form>
  );
}

const itemSchema = z.object({
  name: z.string().trim().min(2, 'Nhập tên món'),
  description: z.string().trim(),
  categoryId: z.string().min(1, 'Chọn danh mục'),
  price: z.number().int().min(1000, 'Giá tối thiểu 1.000₫'),
  unit: z.string().trim().min(1, 'Nhập đơn vị'),
  isLocalSpecialty: z.boolean(),
  soldOut: z.boolean(),
});
type ItemForm = z.infer<typeof itemSchema>;

function MenuItemForm({ restaurantId, categories, item, onDone }: { restaurantId: string; categories: MenuCategory[]; item: MenuItem | null; onDone: () => void }) {
  const actor = useActor();
  const { register, handleSubmit, control, formState: { errors, isSubmitting } } = useForm<ItemForm>({
    resolver: zodResolver(itemSchema),
    defaultValues: item ?? { name: '', description: '', categoryId: categories[0]?.id ?? '', price: 100_000, unit: 'đĩa', isLocalSpecialty: false, soldOut: false },
  });
  const submit = async (v: ItemForm) => {
    try {
      await saveEntity('menuItems', { ...(item ?? { image: { scene: 'seafood', seed: Math.floor(Math.random() * 900) + 100, alt: `${v.name} – ảnh minh hoạ` } }), ...v, restaurantId }, actor);
      toast.success('Đã lưu món ăn');
      onDone();
    } catch (e) {
      toast.error(errMsg(e));
    }
  };
  return (
    <form onSubmit={handleSubmit(submit)} className="space-y-4">
      <FormGrid>
        <Field label="Tên món" required error={errors.name?.message}>{(id) => <Input id={id} {...register('name')} />}</Field>
        <Field label="Danh mục" error={errors.categoryId?.message}>{(id) => (
          <NativeSelect id={id} {...register('categoryId')}>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</NativeSelect>
        )}</Field>
        <Field label="Giá bán" error={errors.price?.message}>{(id) => <Input id={id} type="number" step={5000} {...register('price', { valueAsNumber: true })} />}</Field>
        <Field label="Đơn vị" error={errors.unit?.message}>{(id) => <Input id={id} {...register('unit')} />}</Field>
      </FormGrid>
      <Field label="Mô tả">{(id) => <Textarea id={id} rows={2} {...register('description')} />}</Field>
      <div className="flex flex-wrap gap-6">
        <Controller control={control} name="isLocalSpecialty" render={({ field }) => <Switch checked={field.value} onCheckedChange={field.onChange} label="Đặc sản địa phương" />} />
        <Controller control={control} name="soldOut" render={({ field }) => <Switch checked={field.value} onCheckedChange={field.onChange} label="Món hết hàng" />} />
      </div>
      <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={onDone}>Huỷ</Button><Button type="submit" loading={isSubmitting}>Lưu món</Button></div>
    </form>
  );
}

function MenuTab({ restaurant }: { restaurant: Restaurant }) {
  const actor = useActor();
  const categories = useLive(() => db.menuCategories.where('restaurantId').equals(restaurant.id).sortBy('sortOrder'), [restaurant.id]);
  const items = useLive(() => db.menuItems.where('restaurantId').equals(restaurant.id).toArray(), [restaurant.id]);
  const [newCat, setNewCat] = useState('');
  const [edit, setEdit] = useState<MenuItem | null | 'new'>(null);
  const addCat = async () => {
    if (!newCat.trim()) return;
    try {
      await saveEntity('menuCategories', { restaurantId: restaurant.id, name: newCat.trim(), sortOrder: categories?.length ?? 0 }, actor);
      setNewCat('');
      toast.success('Đã thêm danh mục');
    } catch (e) {
      toast.error(errMsg(e));
    }
  };
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end gap-2">
        <Field label="Thêm danh mục món" className="min-w-60 flex-1 sm:max-w-sm">{(id) => <Input id={id} value={newCat} onChange={(e) => setNewCat(e.target.value)} placeholder="VD: Món nướng" />}</Field>
        <Button variant="outline" onClick={addCat}><Plus /> Thêm danh mục</Button>
        <Button onClick={() => setEdit('new')} disabled={!categories?.length} className="ml-auto"><Plus /> Thêm món</Button>
      </div>
      {(categories ?? []).map((c) => {
        const list = (items ?? []).filter((i) => i.categoryId === c.id);
        return (
          <Card key={c.id}>
            <CardHeader
              title={c.name}
              description={`${list.length} món`}
              action={
                <Button size="sm" variant="ghost" disabled={list.length > 0} title={list.length ? 'Chỉ xoá được danh mục trống' : undefined} onClick={async () => { try { await deleteEntity('menuCategories', c.id, actor); toast.success('Đã xoá danh mục'); } catch (e) { toast.error(errMsg(e)); } }}>
                  <Trash2 /> Xoá
                </Button>
              }
            />
            <ul className="divide-y divide-line">
              {list.map((m) => (
                <li key={m.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-sm">
                  <div className="min-w-0">
                    <p className="font-semibold">{m.name} {m.isLocalSpecialty && <Badge tone="sand">Đặc sản</Badge>} {m.soldOut && <Badge tone="danger">Hết hàng</Badge>}</p>
                    <p className="text-xs text-muted">{m.description}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-semibold tabular-nums">{formatVND(m.price)}/{m.unit}</span>
                    <Switch checked={!m.soldOut} onCheckedChange={async (c2) => { try { await saveEntity('menuItems', { ...m, soldOut: !c2 }, actor); toast.success(c2 ? 'Món đã có lại' : 'Đã đánh dấu hết hàng'); } catch (e) { toast.error(errMsg(e)); } }} label="Còn món" />
                    <Button size="icon-sm" variant="outline" aria-label="Sửa món" onClick={() => setEdit(m)}><Pencil /></Button>
                    <Button size="icon-sm" variant="ghost" aria-label="Xoá món" onClick={async () => { try { await deleteEntity('menuItems', m.id, actor); toast.success('Đã xoá món'); } catch (e) { toast.error(errMsg(e)); } }}><Trash2 /></Button>
                  </div>
                </li>
              ))}
              {list.length === 0 && <li className="px-5 py-3 text-sm text-muted">Chưa có món.</li>}
            </ul>
          </Card>
        );
      })}
      <Modal open={edit !== null} onOpenChange={(o) => !o && setEdit(null)} title={edit === 'new' ? 'Thêm món' : 'Sửa món'}>
        {edit !== null && <MenuItemForm restaurantId={restaurant.id} categories={categories ?? []} item={edit === 'new' ? null : edit} onDone={() => setEdit(null)} />}
      </Modal>
    </div>
  );
}

function TablesTab({ restaurant }: { restaurant: Restaurant }) {
  const actor = useActor();
  const tables = useLive(() => db.restaurantTables.where('restaurantId').equals(restaurant.id).toArray(), [restaurant.id]);
  const [form, setForm] = useState<{ id?: string; code: string; seats: number; zone: string; status: RestaurantTable['status'] }>({ code: '', seats: 4, zone: 'Trong nhà', status: 'available' });
  const save = async () => {
    if (!form.code.trim() || form.seats < 1) return toast.error('Nhập mã bàn và số ghế hợp lệ');
    try {
      const existing = form.id ? tables?.find((t) => t.id === form.id) : undefined;
      await saveEntity('restaurantTables', { ...(existing ?? {}), ...form, restaurantId: restaurant.id }, actor);
      setForm({ code: '', seats: 4, zone: 'Trong nhà', status: 'available' });
      toast.success('Đã lưu bàn');
    } catch (e) {
      toast.error(errMsg(e));
    }
  };
  const capacity = (tables ?? []).filter((t) => t.status !== 'inactive').reduce((s, t) => s + t.seats, 0);
  return (
    <div className="space-y-5">
      <Card className="p-5">
        <p className="mb-3 text-sm">Sức chứa hiện tại: <b>{capacity} khách</b> / khung giờ (dùng để kiểm tra đặt bàn).</p>
        <div className="grid items-end gap-3 sm:grid-cols-5">
          <Field label="Mã bàn">{(id) => <Input id={id} value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />}</Field>
          <Field label="Số ghế">{(id) => <Input id={id} type="number" min={1} value={form.seats} onChange={(e) => setForm({ ...form, seats: Number(e.target.value) })} />}</Field>
          <Field label="Khu vực">{(id) => <Input id={id} value={form.zone} onChange={(e) => setForm({ ...form, zone: e.target.value })} />}</Field>
          <Field label="Trạng thái">{(id) => (
            <NativeSelect id={id} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as RestaurantTable['status'] })}>
              <option value="available">Sẵn sàng</option><option value="reserved">Đã giữ</option><option value="occupied">Đang phục vụ</option><option value="inactive">Ngừng dùng</option>
            </NativeSelect>
          )}</Field>
          <Button onClick={save}>{form.id ? 'Cập nhật' : <><Plus /> Thêm bàn</>}</Button>
        </div>
      </Card>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {(tables ?? []).map((t) => (
          <Card key={t.id} className="space-y-2 p-4">
            <div className="flex items-center justify-between"><p className="text-lg font-bold text-ocean-deep">Bàn {t.code}</p><Badge tone={t.status === 'available' ? 'success' : t.status === 'inactive' ? 'neutral' : 'warning'}>{{ available: 'Sẵn sàng', reserved: 'Đã giữ', occupied: 'Đang phục vụ', inactive: 'Ngừng dùng' }[t.status]}</Badge></div>
            <p className="text-sm text-muted">{t.seats} ghế · {t.zone}</p>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" onClick={() => setForm({ id: t.id, code: t.code, seats: t.seats, zone: t.zone, status: t.status })}><Pencil /> Sửa</Button>
              <Button size="sm" variant="ghost" onClick={async () => { try { await deleteEntity('restaurantTables', t.id, actor); toast.success('Đã xoá bàn'); } catch (e) { toast.error(errMsg(e)); } }}><Trash2 /> Xoá</Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

function ReservationsTab({ restaurant }: { restaurant: Restaurant }) {
  const actor = useActor();
  const [date, setDate] = useState(todayISO());
  const [openId, setOpenId] = useState<string | null>(null);
  const bookings = useLive(() => db.bookings.where('serviceId').equals(restaurant.id).toArray(), [restaurant.id]);
  const tables = useLive(() => db.restaurantTables.where('restaurantId').equals(restaurant.id).toArray(), [restaurant.id]);
  const capacity = (tables ?? []).filter((t) => t.status !== 'inactive').reduce((s, t) => s + t.seats, 0);
  const slots = slotsFor(restaurant);
  const dayBookings = useMemo(() => (bookings ?? []).filter((b) => b.startDate === date), [bookings, date]);
  const act = async (id: string, to: 'Confirmed' | 'Completed' | 'NoShow') => {
    try {
      await transitionBooking(id, to, actor);
      toast.success(to === 'Confirmed' ? 'Đã xác nhận khách' : to === 'Completed' ? 'Đã phục vụ xong' : 'Đã ghi nhận khách không đến');
    } catch (e) {
      toast.error(errMsg(e));
    }
  };
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button size="icon-sm" variant="outline" aria-label="Ngày trước" onClick={() => setDate(addDays(date, -1))}><ChevronLeft /></Button>
        <Input type="date" className="h-9 w-44" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} aria-label="Ngày" />
        <Button size="icon-sm" variant="outline" aria-label="Ngày sau" onClick={() => setDate(addDays(date, 1))}><ChevronRight /></Button>
        <Button size="sm" variant="ghost" onClick={() => setDate(todayISO())}>Hôm nay</Button>
        <span className="text-sm text-muted">{dayBookings.length} lượt đặt · sức chứa {capacity} khách/khung giờ</span>
      </div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {slots.map((s) => {
          const list = dayBookings.filter((b) => b.time === s);
          const load = list.filter(isHolding).reduce((t, b) => t + b.adults + b.children, 0);
          return (
            <Card key={s}>
              <CardHeader title={`Khung ${s}`} description={`${load}/${capacity} khách`} />
              <ul className="divide-y divide-line">
                {list.length === 0 && <li className="px-5 py-3 text-sm text-muted">Trống</li>}
                {list.map((b) => (
                  <li key={b.id} className="space-y-2 px-5 py-3 text-sm">
                    <button className="w-full text-left" onClick={() => setOpenId(b.id)}>
                      <p className="font-semibold">{b.guest.fullName} · {b.adults + b.children} khách</p>
                      <p className="text-xs text-muted">{b.code} · {b.guest.phone}{b.specialRequest ? ` · ${b.specialRequest}` : ''}</p>
                    </button>
                    <div className="flex flex-wrap items-center gap-2">
                      <BookingStatusBadge status={b.status} />
                      {b.status === 'Pending' && <Button size="sm" variant="success" onClick={() => act(b.id, 'Confirmed')}><CheckCircle2 /> Xác nhận</Button>}
                      {b.status === 'Confirmed' && <Button size="sm" onClick={() => act(b.id, 'Completed')}><UtensilsCrossed /> Đã phục vụ</Button>}
                      {b.status === 'Confirmed' && <Button size="sm" variant="ghost" onClick={() => act(b.id, 'NoShow')}>Không đến</Button>}
                    </div>
                  </li>
                ))}
              </ul>
            </Card>
          );
        })}
      </div>
      <BookingManageDrawer bookingId={openId} onClose={() => setOpenId(null)} area="partner" />
    </div>
  );
}

export default function PartnerRestaurants() {
  const actor = useActor();
  const restaurants = usePartnerRestaurants();
  const [id, setId] = useState('');
  const [edit, setEdit] = useState<Restaurant | null | 'new'>(null);
  useEffect(() => {
    if ((!id || !restaurants?.some((r) => r.id === id)) && restaurants?.length) setId(restaurants[0].id);
  }, [restaurants, id]);
  const r = restaurants?.find((x) => x.id === id);

  return (
    <div>
      <AdminPartnerPicker />
      <PageHeader
        eyebrow="Vận hành"
        title="Quản lý nhà hàng"
        description="Thông tin nhà hàng, thực đơn, bàn ăn, lịch đặt bàn và trạng thái phục vụ."
        actions={
          <>
            {!!restaurants?.length && (
              <NativeSelect className="w-auto min-w-60" value={id} onChange={(e) => setId(e.target.value)} aria-label="Chọn nhà hàng">
                {restaurants.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
              </NativeSelect>
            )}
            <Button onClick={() => setEdit('new')}><Plus /> Thêm nhà hàng</Button>
          </>
        }
      />
      {restaurants?.length === 0 && <EmptyState title="Chưa có nhà hàng" description="Thêm nhà hàng để nhận đặt bàn trên website." />}
      {r && (
        <>
          <Card className="mb-6 flex flex-col overflow-hidden md:flex-row">
            <SceneImage image={r.cover} className="aspect-[16/9] w-full md:aspect-auto md:w-72" label />
            <div className="flex-1 space-y-2 p-5">
              <div className="flex flex-wrap gap-2">
                <Badge tone={r.moderation === 'approved' ? 'success' : 'warning'}>{MODERATION_LABEL[r.moderation]}</Badge>
                <Badge tone={r.status === 'active' ? 'success' : 'neutral'} dot>{r.status === 'active' ? 'Đang hoạt động' : 'Tạm ngừng'}</Badge>
              </div>
              <h2 className="text-xl font-bold text-ocean-deep">{r.name}</h2>
              <p className="text-sm text-muted">{r.cuisine} · {r.openTime}–{r.closeTime} · {formatVND(r.priceFrom)} – {formatVND(r.priceTo)} · cọc {formatVND(r.depositPerGuest)}/khách</p>
              <p className="text-sm text-muted">{r.address}</p>
              <div className="flex flex-wrap gap-2 pt-1">
                <Button size="sm" variant="outline" onClick={() => setEdit(r)}><Pencil /> Sửa thông tin</Button>
                {r.moderation !== 'approved' && r.moderation !== 'pending' && <Button size="sm" variant="secondary" onClick={async () => { try { await saveEntity('restaurants', { ...r, moderation: 'pending' }, actor); toast.success('Đã gửi kiểm duyệt'); } catch (e) { toast.error(errMsg(e)); } }}><Send /> Gửi kiểm duyệt</Button>}
                <Button size="sm" variant="ghost" onClick={async () => { try { await saveEntity('restaurants', { ...r, status: r.status === 'active' ? 'inactive' : 'active' }, actor); toast.success('Đã cập nhật trạng thái'); } catch (e) { toast.error(errMsg(e)); } }}><Power /> {r.status === 'active' ? 'Tạm ngừng' : 'Mở lại'}</Button>
              </div>
            </div>
          </Card>
          <Tabs defaultValue="reservations">
            <TabsList>
              <TabsTrigger value="reservations">Lịch đặt bàn</TabsTrigger>
              <TabsTrigger value="menu">Thực đơn</TabsTrigger>
              <TabsTrigger value="tables">Bàn ăn</TabsTrigger>
            </TabsList>
            <TabsContent value="reservations" className="mt-5"><ReservationsTab restaurant={r} /></TabsContent>
            <TabsContent value="menu" className="mt-5"><MenuTab restaurant={r} /></TabsContent>
            <TabsContent value="tables" className="mt-5"><TablesTab restaurant={r} /></TabsContent>
          </Tabs>
          <p className="mt-6 text-xs text-muted">Cập nhật lần cuối: {formatDate(r.updatedAt)}</p>
        </>
      )}
      <Modal open={edit !== null} onOpenChange={(o) => !o && setEdit(null)} title={edit === 'new' ? 'Thêm nhà hàng' : 'Sửa nhà hàng'} size="lg">
        {edit !== null && <RestaurantForm restaurant={edit === 'new' ? null : edit} onDone={() => setEdit(null)} />}
      </Modal>
    </div>
  );
}
