import { useEffect, useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { Images, MapPin, Pencil, Plus, Send, Star, Trash2, Power } from 'lucide-react';
import { PageHeader, Card, Badge, EmptyState, Checkbox, Switch } from '@/components/ui/primitives';
import { Button } from '@/components/ui/button';
import { Modal, ConfirmDialog } from '@/components/ui/dialog';
import { Field, Input, NativeSelect, Textarea } from '@/components/ui/form';
import { SceneImage } from '@/components/media/SceneImage';
import { AMENITIES } from '@/data/defaults';
import { CANCELLATION_LABEL, MODERATION_LABEL, PROPERTY_TYPE_LABEL } from '@/constants/labels';
import { saveEntity, deleteEntity } from '@/services/catalogService';
import { useActor } from '@/stores/authStore';
import { useLive } from '@/hooks/useData';
import { db } from '@/database/db';
import type { ModerationStatus, Property, PropertyImage, SceneKind } from '@/types/models';
import { errMsg, usePartnerId, usePartnerProperties } from '../usePartnerData';
import { AdminPartnerPicker, FormGrid, ScenePicker } from '../components/shared';

const schema = z.object({
  name: z.string().trim().min(3, 'Tên tối thiểu 3 ký tự'),
  type: z.enum(['hotel', 'homestay', 'resort', 'villa', 'guesthouse', 'apartment']),
  stars: z.number().int().min(1).max(5),
  shortDescription: z.string().trim().min(10, 'Mô tả ngắn tối thiểu 10 ký tự'),
  description: z.string().trim().min(20, 'Mô tả tối thiểu 20 ký tự'),
  address: z.string().trim().min(5, 'Nhập địa chỉ'),
  area: z.string().trim().min(2, 'Nhập khu vực'),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  distanceToBeachM: z.number().int().min(0, 'Không âm'),
  seaView: z.boolean(),
  amenityCodes: z.array(z.string()),
  checkInTime: z.string().regex(/^\d{2}:\d{2}$/, 'Định dạng HH:mm'),
  checkOutTime: z.string().regex(/^\d{2}:\d{2}$/, 'Định dạng HH:mm'),
  childPolicy: z.string().trim().min(3, 'Nhập chính sách trẻ em'),
  cancellationPolicy: z.enum(['flexible', 'moderate', 'strict', 'non_refundable']),
  phone: z.string().trim().min(6, 'Số điện thoại không hợp lệ'),
  email: z.string().trim().email('Email không hợp lệ'),
  scene: z.string(),
  imageUrl: z.union([z.literal(''), z.string().url('URL không hợp lệ')]),
});
type FormValues = z.infer<typeof schema>;

const EMPTY: FormValues = {
  name: '', type: 'homestay', stars: 3, shortDescription: '', description: '', address: 'Khu vực ven biển Quỳnh Lưu, Nghệ An (địa chỉ demo)',
  area: 'Khu bãi tắm trung tâm (demo)', lat: 19.13, lng: 105.725, distanceToBeachM: 200, seaView: true, amenityCodes: ['wifi', 'ac'],
  checkInTime: '14:00', checkOutTime: '12:00', childPolicy: 'Trẻ dưới 6 tuổi ở miễn phí khi dùng giường có sẵn.', cancellationPolicy: 'moderate',
  phone: '', email: '', scene: 'room', imageUrl: '',
};

function toForm(p: Property): FormValues {
  return {
    name: p.name, type: p.type, stars: p.stars, shortDescription: p.shortDescription, description: p.description, address: p.address, area: p.area,
    lat: p.location.lat, lng: p.location.lng, distanceToBeachM: p.distanceToBeachM, seaView: p.seaView, amenityCodes: p.amenityCodes,
    checkInTime: p.checkInTime, checkOutTime: p.checkOutTime, childPolicy: p.childPolicy, cancellationPolicy: p.cancellationPolicy,
    phone: p.phone, email: p.email, scene: p.cover.scene, imageUrl: p.cover.url ?? '',
  };
}

const MOD_TONE: Record<ModerationStatus, 'success' | 'warning' | 'danger' | 'neutral'> = { approved: 'success', pending: 'warning', rejected: 'danger', hidden: 'danger', draft: 'neutral' };

function PropertyForm({ property, onDone }: { property: Property | null; onDone: () => void }) {
  const actor = useActor();
  const pid = usePartnerId();
  const { register, handleSubmit, control, reset, formState: { errors, isSubmitting } } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: property ? toForm(property) : EMPTY });
  useEffect(() => reset(property ? toForm(property) : EMPTY), [property, reset]);

  const submit = async (v: FormValues) => {
    try {
      const base: Partial<Property> = property ?? {
        partnerId: pid, status: 'active', moderation: 'pending', featured: false, ratingAvg: 0, ratingCount: 0, isDemo: true,
      };
      await saveEntity('properties', {
        ...base,
        partnerId: pid,
        name: v.name, type: v.type, stars: v.stars, shortDescription: v.shortDescription, description: v.description, address: v.address, area: v.area,
        location: { lat: v.lat, lng: v.lng, approximate: true }, distanceToBeachM: v.distanceToBeachM, seaView: v.seaView, amenityCodes: v.amenityCodes,
        checkInTime: v.checkInTime, checkOutTime: v.checkOutTime, childPolicy: v.childPolicy, cancellationPolicy: v.cancellationPolicy, phone: v.phone, email: v.email,
        cover: { scene: v.scene as SceneKind, seed: property?.cover.seed ?? Math.floor(Math.random() * 900) + 100, url: v.imageUrl || null, alt: `${v.name} – ảnh minh hoạ` },
      }, actor);
      toast.success(property ? 'Đã cập nhật cơ sở' : 'Đã thêm cơ sở – đang chờ kiểm duyệt');
      onDone();
    } catch (e) {
      toast.error(errMsg(e));
    }
  };

  return (
    <form id="property-form" onSubmit={handleSubmit(submit)} className="space-y-5">
      <FormGrid>
        <Field label="Tên cơ sở" required error={errors.name?.message}>{(id) => <Input id={id} {...register('name')} />}</Field>
        <FormGrid>
          <Field label="Loại hình">
            {(id) => (
              <NativeSelect id={id} {...register('type')}>
                {Object.entries(PROPERTY_TYPE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </NativeSelect>
            )}
          </Field>
          <Field label="Hạng sao" error={errors.stars?.message}>{(id) => <Input id={id} type="number" min={1} max={5} {...register('stars', { valueAsNumber: true })} />}</Field>
        </FormGrid>
      </FormGrid>
      <Field label="Mô tả ngắn" required error={errors.shortDescription?.message}>{(id) => <Input id={id} {...register('shortDescription')} />}</Field>
      <Field label="Mô tả chi tiết" required error={errors.description?.message}>{(id) => <Textarea id={id} rows={4} {...register('description')} />}</Field>
      <FormGrid>
        <Field label="Địa chỉ" required error={errors.address?.message}>{(id) => <Input id={id} {...register('address')} />}</Field>
        <Field label="Khu vực" required error={errors.area?.message}>{(id) => <Input id={id} {...register('area')} />}</Field>
      </FormGrid>
      <FormGrid cols={3}>
        <Field label="Vĩ độ (lat)" error={errors.lat?.message} hint="Toạ độ minh hoạ (demo)">{(id) => <Input id={id} type="number" step="0.00001" {...register('lat', { valueAsNumber: true })} />}</Field>
        <Field label="Kinh độ (lng)" error={errors.lng?.message}>{(id) => <Input id={id} type="number" step="0.00001" {...register('lng', { valueAsNumber: true })} />}</Field>
        <Field label="Khoảng cách tới biển (m)" error={errors.distanceToBeachM?.message}>{(id) => <Input id={id} type="number" min={0} {...register('distanceToBeachM', { valueAsNumber: true })} />}</Field>
      </FormGrid>
      <Controller control={control} name="seaView" render={({ field }) => <Switch checked={field.value} onCheckedChange={field.onChange} label="Có hướng nhìn ra biển" />} />
      <div>
        <p className="mb-2 text-[13px] font-semibold text-ink/80">Tiện nghi</p>
        <Controller
          control={control}
          name="amenityCodes"
          render={({ field }) => (
            <div className="grid grid-cols-2 gap-x-4 sm:grid-cols-3">
              {AMENITIES.map((a) => (
                <Checkbox key={a.code} label={a.name} checked={field.value.includes(a.code)} onCheckedChange={(c) => field.onChange(c ? [...field.value, a.code] : field.value.filter((x) => x !== a.code))} />
              ))}
            </div>
          )}
        />
      </div>
      <FormGrid cols={3}>
        <Field label="Giờ nhận phòng" error={errors.checkInTime?.message}>{(id) => <Input id={id} type="time" {...register('checkInTime')} />}</Field>
        <Field label="Giờ trả phòng" error={errors.checkOutTime?.message}>{(id) => <Input id={id} type="time" {...register('checkOutTime')} />}</Field>
        <Field label="Chính sách huỷ">
          {(id) => (
            <NativeSelect id={id} {...register('cancellationPolicy')}>
              {Object.entries(CANCELLATION_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </NativeSelect>
          )}
        </Field>
      </FormGrid>
      <Field label="Chính sách trẻ em" error={errors.childPolicy?.message}>{(id) => <Textarea id={id} rows={2} {...register('childPolicy')} />}</Field>
      <FormGrid>
        <Field label="Điện thoại liên hệ" required error={errors.phone?.message}>{(id) => <Input id={id} {...register('phone')} />}</Field>
        <Field label="Email liên hệ" required error={errors.email?.message}>{(id) => <Input id={id} type="email" {...register('email')} />}</Field>
      </FormGrid>
      <div>
        <p className="mb-2 text-[13px] font-semibold text-ink/80">Ảnh đại diện (ảnh minh hoạ)</p>
        <Controller control={control} name="scene" render={({ field }) => <ScenePicker value={field.value as SceneKind} onChange={field.onChange} seed={property?.cover.seed ?? 7} />} />
      </div>
      <Field label="Hoặc URL ảnh thật (tuỳ chọn)" error={errors.imageUrl?.message} hint="Chỉ dùng ảnh bạn có quyền sử dụng.">{(id) => <Input id={id} placeholder="https://…" {...register('imageUrl')} />}</Field>
      <div className="flex justify-end gap-2 border-t border-line pt-4">
        <Button type="button" variant="outline" onClick={onDone}>Huỷ</Button>
        <Button type="submit" loading={isSubmitting}>{property ? 'Lưu thay đổi' : 'Thêm cơ sở'}</Button>
      </div>
    </form>
  );
}

function GalleryManager({ property }: { property: Property }) {
  const actor = useActor();
  const images = useLive(() => db.propertyImages.where('propertyId').equals(property.id).sortBy('sortOrder'), [property.id]);
  const [scene, setScene] = useState<SceneKind>('beach');
  const [url, setUrl] = useState('');
  const add = async () => {
    try {
      await saveEntity('propertyImages', {
        propertyId: property.id, partnerId: property.partnerId, sortOrder: images?.length ?? 0, moderation: 'pending',
        image: { scene, seed: Math.floor(Math.random() * 900) + 100, url: url.trim() || null, alt: `${property.name} – ảnh minh hoạ` },
      } as Partial<PropertyImage> & { partnerId: string }, actor);
      setUrl('');
      toast.success('Đã thêm ảnh (chờ kiểm duyệt)');
    } catch (e) {
      toast.error(errMsg(e));
    }
  };
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {(images ?? []).map((img) => (
          <div key={img.id} className="group relative overflow-hidden rounded-xl">
            <SceneImage image={img.image} className="aspect-[4/3] w-full" />
            <div className="absolute top-2 left-2"><Badge tone={MOD_TONE[img.moderation]}>{MODERATION_LABEL[img.moderation]}</Badge></div>
            <Button size="icon-sm" variant="danger" className="absolute top-2 right-2" aria-label="Xoá ảnh" onClick={async () => {
              try { await deleteEntity('propertyImages', img.id, actor); toast.success('Đã xoá ảnh'); } catch (e) { toast.error(errMsg(e)); }
            }}>
              <Trash2 />
            </Button>
          </div>
        ))}
        {images?.length === 0 && <p className="col-span-full text-sm text-muted">Chưa có ảnh.</p>}
      </div>
      <div className="space-y-3 rounded-2xl border border-line p-4">
        <p className="text-sm font-semibold">Thêm ảnh</p>
        <ScenePicker value={scene} onChange={setScene} seed={31} />
        <Input placeholder="URL ảnh thật (tuỳ chọn)" value={url} onChange={(e) => setUrl(e.target.value)} aria-label="URL ảnh" />
        <Button size="sm" onClick={add}><Plus /> Thêm ảnh</Button>
      </div>
    </div>
  );
}

export default function PartnerProperties() {
  const actor = useActor();
  const properties = usePartnerProperties();
  const [editing, setEditing] = useState<Property | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [gallery, setGallery] = useState<Property | null>(null);
  const [toggle, setToggle] = useState<Property | null>(null);

  const submitReview = async (p: Property) => {
    try {
      await saveEntity('properties', { ...p, moderation: 'pending' }, actor);
      toast.success('Đã gửi yêu cầu kiểm duyệt tới quản trị viên');
    } catch (e) {
      toast.error(errMsg(e));
    }
  };
  const toggleStatus = async () => {
    if (!toggle) return;
    try {
      await saveEntity('properties', { ...toggle, status: toggle.status === 'active' ? 'inactive' : 'active' }, actor);
      toast.success(toggle.status === 'active' ? 'Đã tạm ngừng hoạt động' : 'Đã mở lại hoạt động');
      setToggle(null);
    } catch (e) {
      toast.error(errMsg(e));
    }
  };

  return (
    <div>
      <AdminPartnerPicker />
      <PageHeader
        eyebrow="Lưu trú"
        title="Cơ sở kinh doanh"
        description="Quản lý thông tin, hình ảnh, tiện nghi và chính sách của các cơ sở lưu trú."
        actions={<Button onClick={() => { setEditing(null); setFormOpen(true); }}><Plus /> Thêm cơ sở</Button>}
      />
      {properties?.length === 0 && <EmptyState title="Chưa có cơ sở lưu trú" description="Thêm cơ sở đầu tiên để bắt đầu nhận đặt phòng." />}
      <div className="grid gap-5 md:grid-cols-2 2xl:grid-cols-3">
        {(properties ?? []).map((p) => (
          <Card key={p.id} className="overflow-hidden">
            <SceneImage image={p.cover} className="aspect-[16/9] w-full" label />
            <div className="space-y-3 p-5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="sand">{PROPERTY_TYPE_LABEL[p.type]}</Badge>
                <Badge tone={MOD_TONE[p.moderation]}>{MODERATION_LABEL[p.moderation]}</Badge>
                <Badge tone={p.status === 'active' ? 'success' : 'neutral'} dot>{p.status === 'active' ? 'Đang hoạt động' : 'Tạm ngừng'}</Badge>
              </div>
              <div>
                <h3 className="text-lg font-bold text-ocean-deep">{p.name}</h3>
                <p className="flex items-center gap-1 text-xs text-muted"><MapPin className="size-3.5" /> {p.address}</p>
                <p className="mt-1 flex items-center gap-1 text-sm">
                  <Star className="size-4 fill-sunset text-sunset" /> {p.ratingAvg || '—'} <span className="text-muted">({p.ratingCount} đánh giá) · {p.stars} sao · {p.distanceToBeachM}m tới biển</span>
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" onClick={() => { setEditing(p); setFormOpen(true); }}><Pencil /> Sửa</Button>
                <Button size="sm" variant="outline" onClick={() => setGallery(p)}><Images /> Hình ảnh</Button>
                {p.moderation !== 'approved' && p.moderation !== 'pending' && <Button size="sm" variant="secondary" onClick={() => submitReview(p)}><Send /> Gửi kiểm duyệt</Button>}
                {p.moderation === 'approved' && <Button size="sm" variant="ghost" onClick={() => submitReview(p)}><Send /> Gửi duyệt lại</Button>}
                <Button size="sm" variant={p.status === 'active' ? 'ghost' : 'success'} onClick={() => setToggle(p)}><Power /> {p.status === 'active' ? 'Tạm ngừng' : 'Mở lại'}</Button>
              </div>
            </div>
          </Card>
        ))}
      </div>

      <Modal open={formOpen} onOpenChange={setFormOpen} title={editing ? `Sửa: ${editing.name}` : 'Thêm cơ sở lưu trú'} description="Thông tin mới/chỉnh sửa có thể cần quản trị viên kiểm duyệt." size="lg">
        <PropertyForm property={editing} onDone={() => setFormOpen(false)} />
      </Modal>
      <Modal open={!!gallery} onOpenChange={(o) => !o && setGallery(null)} title={`Hình ảnh: ${gallery?.name ?? ''}`} size="lg">
        {gallery && <GalleryManager property={gallery} />}
      </Modal>
      <ConfirmDialog
        open={!!toggle}
        onOpenChange={(o) => !o && setToggle(null)}
        title={toggle?.status === 'active' ? 'Tạm ngừng hoạt động?' : 'Mở lại hoạt động?'}
        danger={toggle?.status === 'active'}
        onConfirm={toggleStatus}
        confirmLabel={toggle?.status === 'active' ? 'Tạm ngừng' : 'Mở lại'}
      >
        <p className="text-sm text-muted">
          {toggle?.status === 'active'
            ? 'Cơ sở sẽ không hiển thị và không nhận đặt phòng mới. Các booking lịch sử vẫn được giữ nguyên.'
            : 'Cơ sở sẽ hiển thị lại trên website (nếu đã được kiểm duyệt).'}
        </p>
      </ConfirmDialog>
    </div>
  );
}
