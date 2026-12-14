import { useEffect, useMemo, useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { BedDouble, Pencil, Plus, Power, Trash2, Users } from 'lucide-react';
import { PageHeader, Card, Badge, EmptyState, Checkbox, Switch, Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/primitives';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/dialog';
import { Field, Input, NativeSelect, Textarea } from '@/components/ui/form';
import { SceneImage } from '@/components/media/SceneImage';
import { AMENITIES } from '@/data/defaults';
import { ROOM_STATUS_LABEL } from '@/constants/labels';
import { saveEntity, deleteEntity } from '@/services/catalogService';
import { useActor } from '@/stores/authStore';
import { useLive } from '@/hooks/useData';
import { db } from '@/database/db';
import type { Room, RoomStatus, RoomType, SceneKind } from '@/types/models';
import { formatVND } from '@/utils/format';
import { errMsg, usePartnerId, usePartnerProperties } from '../usePartnerData';
import { AdminPartnerPicker, FormGrid, ScenePicker } from '../components/shared';

const price = z.number().int().min(0, 'Giá không âm');
const schema = z.object({
  name: z.string().trim().min(3, 'Tên tối thiểu 3 ký tự'),
  description: z.string().trim().min(5, 'Nhập mô tả'),
  maxAdults: z.number().int().min(1, 'Tối thiểu 1'),
  maxChildren: z.number().int().min(0),
  areaM2: z.number().min(5, 'Diện tích không hợp lệ'),
  bedType: z.string().trim().min(2, 'Nhập loại giường'),
  amenityCodes: z.array(z.string()),
  basePrice: price.min(10_000, 'Giá tối thiểu 10.000₫'),
  weekendPrice: price,
  holidayPrice: price,
  peakPrice: price,
  breakfastIncluded: z.boolean(),
  status: z.enum(['active', 'inactive']),
  scene: z.string(),
  roomCount: z.number().int().min(0).max(50),
});
type FormValues = z.infer<typeof schema>;

const ROOM_STATUS_TONE: Record<RoomStatus, 'success' | 'info' | 'warning' | 'danger' | 'neutral'> = {
  available: 'success', occupied: 'info', cleaning: 'warning', maintenance: 'danger', inactive: 'neutral',
};

function RoomTypeForm({ propertyId, roomType, onDone }: { propertyId: string; roomType: RoomType | null; onDone: () => void }) {
  const actor = useActor();
  const pid = usePartnerId();
  const defaults: FormValues = roomType
    ? { ...roomType, scene: roomType.image.scene, roomCount: 0 }
    : { name: '', description: '', maxAdults: 2, maxChildren: 1, areaM2: 25, bedType: '1 giường đôi', amenityCodes: ['wifi', 'ac', 'tv'], basePrice: 600_000, weekendPrice: 720_000, holidayPrice: 900_000, peakPrice: 810_000, breakfastIncluded: false, status: 'active', scene: 'room', roomCount: 2 };
  const { register, handleSubmit, control, reset, formState: { errors, isSubmitting } } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: defaults });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => reset(defaults), [roomType, reset]);

  const submit = async (v: FormValues) => {
    try {
      const { scene, roomCount, ...rest } = v;
      const saved = await saveEntity('roomTypes', {
        ...(roomType ?? {}),
        ...rest,
        propertyId,
        partnerId: pid,
        image: { scene: scene as SceneKind, seed: roomType?.image.seed ?? Math.floor(Math.random() * 900) + 100, alt: `${v.name} – ảnh minh hoạ` },
      }, actor);
      if (!roomType && roomCount > 0) {
        const existing = await db.rooms.where('propertyId').equals(propertyId).count();
        for (let i = 0; i < roomCount; i++) {
          await saveEntity('rooms', { propertyId, roomTypeId: saved.id, code: `P${existing + i + 1}`, floor: 1, status: 'available' }, actor);
        }
      }
      toast.success(roomType ? 'Đã cập nhật loại phòng' : `Đã thêm loại phòng${roomCount ? ` và ${roomCount} phòng` : ''}`);
      onDone();
    } catch (e) {
      toast.error(errMsg(e));
    }
  };

  return (
    <form onSubmit={handleSubmit(submit)} className="space-y-5">
      <FormGrid>
        <Field label="Tên loại phòng" required error={errors.name?.message}>{(id) => <Input id={id} {...register('name')} />}</Field>
        <Field label="Loại giường" required error={errors.bedType?.message}>{(id) => <Input id={id} {...register('bedType')} />}</Field>
      </FormGrid>
      <Field label="Mô tả" error={errors.description?.message}>{(id) => <Textarea id={id} rows={2} {...register('description')} />}</Field>
      <FormGrid cols={3}>
        <Field label="Người lớn tối đa" error={errors.maxAdults?.message}>{(id) => <Input id={id} type="number" min={1} {...register('maxAdults', { valueAsNumber: true })} />}</Field>
        <Field label="Trẻ em tối đa" error={errors.maxChildren?.message}>{(id) => <Input id={id} type="number" min={0} {...register('maxChildren', { valueAsNumber: true })} />}</Field>
        <Field label="Diện tích (m²)" error={errors.areaM2?.message}>{(id) => <Input id={id} type="number" min={5} {...register('areaM2', { valueAsNumber: true })} />}</Field>
      </FormGrid>
      <div className="grid gap-4 sm:grid-cols-4">
        <Field label="Giá cơ bản" error={errors.basePrice?.message}>{(id) => <Input id={id} type="number" step={10000} {...register('basePrice', { valueAsNumber: true })} />}</Field>
        <Field label="Giá cuối tuần" error={errors.weekendPrice?.message}>{(id) => <Input id={id} type="number" step={10000} {...register('weekendPrice', { valueAsNumber: true })} />}</Field>
        <Field label="Giá ngày lễ" error={errors.holidayPrice?.message}>{(id) => <Input id={id} type="number" step={10000} {...register('holidayPrice', { valueAsNumber: true })} />}</Field>
        <Field label="Giá cao điểm" error={errors.peakPrice?.message}>{(id) => <Input id={id} type="number" step={10000} {...register('peakPrice', { valueAsNumber: true })} />}</Field>
      </div>
      <div className="flex flex-wrap gap-6">
        <Controller control={control} name="breakfastIncluded" render={({ field }) => <Switch checked={field.value} onCheckedChange={field.onChange} label="Bao gồm ăn sáng" />} />
        <Controller control={control} name="status" render={({ field }) => <Switch checked={field.value === 'active'} onCheckedChange={(c) => field.onChange(c ? 'active' : 'inactive')} label="Đang mở bán" />} />
      </div>
      <div>
        <p className="mb-2 text-[13px] font-semibold text-ink/80">Tiện nghi phòng</p>
        <Controller control={control} name="amenityCodes" render={({ field }) => (
          <div className="grid grid-cols-2 gap-x-4 sm:grid-cols-3">
            {AMENITIES.map((a) => (
              <Checkbox key={a.code} label={a.name} checked={field.value.includes(a.code)} onCheckedChange={(c) => field.onChange(c ? [...field.value, a.code] : field.value.filter((x) => x !== a.code))} />
            ))}
          </div>
        )} />
      </div>
      <div>
        <p className="mb-2 text-[13px] font-semibold text-ink/80">Hình ảnh (minh hoạ)</p>
        <Controller control={control} name="scene" render={({ field }) => <ScenePicker value={field.value as SceneKind} onChange={field.onChange} seed={roomType?.image.seed ?? 5} />} />
      </div>
      {!roomType && <Field label="Tạo sẵn số phòng vật lý" hint="Có thể thêm/bớt phòng sau." error={errors.roomCount?.message}>{(id) => <Input id={id} type="number" min={0} max={50} {...register('roomCount', { valueAsNumber: true })} />}</Field>}
      <div className="flex justify-end gap-2 border-t border-line pt-4">
        <Button type="button" variant="outline" onClick={onDone}>Huỷ</Button>
        <Button type="submit" loading={isSubmitting}>{roomType ? 'Lưu' : 'Thêm loại phòng'}</Button>
      </div>
    </form>
  );
}

function RoomForm({ propertyId, roomTypes, room, onDone }: { propertyId: string; roomTypes: RoomType[]; room: Room | null; onDone: () => void }) {
  const actor = useActor();
  const [code, setCode] = useState(room?.code ?? '');
  const [floor, setFloor] = useState(room?.floor ?? 1);
  const [roomTypeId, setRoomTypeId] = useState(room?.roomTypeId ?? roomTypes[0]?.id ?? '');
  const [status, setStatus] = useState<RoomStatus>(room?.status ?? 'available');
  const [note, setNote] = useState(room?.note ?? '');
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    if (!code.trim()) return toast.error('Nhập số phòng');
    if (!roomTypeId) return toast.error('Chọn loại phòng');
    setBusy(true);
    try {
      const dup = (await db.rooms.where('propertyId').equals(propertyId).toArray()).find((r) => r.code === code.trim() && r.id !== room?.id);
      if (dup) throw new Error('Số phòng đã tồn tại trong cơ sở');
      await saveEntity('rooms', { ...(room ?? {}), propertyId, roomTypeId, code: code.trim(), floor, status, note }, actor);
      toast.success(room ? 'Đã cập nhật phòng' : 'Đã thêm phòng');
      onDone();
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="space-y-4">
      <FormGrid>
        <Field label="Số phòng" required>{(id) => <Input id={id} value={code} onChange={(e) => setCode(e.target.value)} />}</Field>
        <Field label="Tầng">{(id) => <Input id={id} type="number" value={floor} onChange={(e) => setFloor(Number(e.target.value))} />}</Field>
        <Field label="Loại phòng">{(id) => (
          <NativeSelect id={id} value={roomTypeId} onChange={(e) => setRoomTypeId(e.target.value)}>
            {roomTypes.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </NativeSelect>
        )}</Field>
        <Field label="Trạng thái">{(id) => (
          <NativeSelect id={id} value={status} onChange={(e) => setStatus(e.target.value as RoomStatus)}>
            {Object.entries(ROOM_STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </NativeSelect>
        )}</Field>
      </FormGrid>
      <Field label="Ghi chú">{(id) => <Input id={id} value={note} onChange={(e) => setNote(e.target.value)} />}</Field>
      <div className="flex justify-end gap-2"><Button variant="outline" onClick={onDone}>Huỷ</Button><Button loading={busy} onClick={submit}>Lưu phòng</Button></div>
    </div>
  );
}

export default function PartnerRooms() {
  const actor = useActor();
  const properties = usePartnerProperties();
  const [propertyId, setPropertyId] = useState('');
  useEffect(() => {
    if (!propertyId && properties?.length) setPropertyId(properties[0].id);
  }, [properties, propertyId]);
  const roomTypes = useLive(() => (propertyId ? db.roomTypes.where('propertyId').equals(propertyId).toArray() : []), [propertyId]);
  const rooms = useLive(() => (propertyId ? db.rooms.where('propertyId').equals(propertyId).toArray() : []), [propertyId]);
  const [rtEdit, setRtEdit] = useState<RoomType | null | 'new'>(null);
  const [roomEdit, setRoomEdit] = useState<Room | null | 'new'>(null);
  const roomCount = useMemo(() => {
    const m = new Map<string, number>();
    (rooms ?? []).forEach((r) => m.set(r.roomTypeId, (m.get(r.roomTypeId) ?? 0) + 1));
    return m;
  }, [rooms]);

  const setRoomStatus = async (r: Room, status: RoomStatus) => {
    try {
      await saveEntity('rooms', { ...r, status }, actor);
      toast.success(`Phòng ${r.code}: ${ROOM_STATUS_LABEL[status]}`);
    } catch (e) {
      toast.error(errMsg(e));
    }
  };

  const statusCounts = Object.keys(ROOM_STATUS_LABEL).map((s) => [s as RoomStatus, (rooms ?? []).filter((r) => r.status === s).length] as const);

  return (
    <div>
      <AdminPartnerPicker />
      <PageHeader
        eyebrow="Lưu trú"
        title="Loại phòng & phòng"
        description="Quản lý danh mục loại phòng, giá, sức chứa và danh sách phòng vật lý."
        actions={
          <NativeSelect className="w-auto min-w-64" value={propertyId} onChange={(e) => setPropertyId(e.target.value)} aria-label="Chọn cơ sở">
            {(properties ?? []).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </NativeSelect>
        }
      />
      {properties?.length === 0 ? (
        <EmptyState title="Chưa có cơ sở lưu trú" description="Hãy thêm cơ sở trong mục Cơ sở kinh doanh." />
      ) : (
        <Tabs defaultValue="types">
          <TabsList>
            <TabsTrigger value="types">Loại phòng ({roomTypes?.length ?? 0})</TabsTrigger>
            <TabsTrigger value="rooms">Phòng vật lý ({rooms?.length ?? 0})</TabsTrigger>
          </TabsList>
          <TabsContent value="types" className="mt-5">
            <div className="mb-4 flex justify-end"><Button onClick={() => setRtEdit('new')}><Plus /> Thêm loại phòng</Button></div>
            <div className="grid gap-4 lg:grid-cols-2">
              {(roomTypes ?? []).map((t) => (
                <Card key={t.id} className="flex flex-col overflow-hidden sm:flex-row">
                  <SceneImage image={t.image} className="aspect-[16/9] w-full sm:aspect-auto sm:w-44" />
                  <div className="flex-1 space-y-2 p-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-bold text-ocean-deep">{t.name}</h3>
                      <Badge tone={t.status === 'active' ? 'success' : 'neutral'}>{t.status === 'active' ? 'Mở bán' : 'Ngừng bán'}</Badge>
                    </div>
                    <p className="flex flex-wrap gap-3 text-xs text-muted">
                      <span className="inline-flex items-center gap-1"><Users className="size-3.5" /> {t.maxAdults} NL + {t.maxChildren} TE</span>
                      <span className="inline-flex items-center gap-1"><BedDouble className="size-3.5" /> {t.bedType}</span>
                      <span>{t.areaM2}m²</span>
                      <span>{roomCount.get(t.id) ?? 0} phòng</span>
                      {t.breakfastIncluded && <span>Có ăn sáng</span>}
                    </p>
                    <div className="grid grid-cols-2 gap-x-4 text-xs sm:grid-cols-4">
                      <span>Thường<br /><b className="text-sm">{formatVND(t.basePrice)}</b></span>
                      <span>Cuối tuần<br /><b className="text-sm">{formatVND(t.weekendPrice)}</b></span>
                      <span>Lễ<br /><b className="text-sm">{formatVND(t.holidayPrice)}</b></span>
                      <span>Cao điểm<br /><b className="text-sm">{formatVND(t.peakPrice)}</b></span>
                    </div>
                    <div className="flex gap-2 pt-1">
                      <Button size="sm" variant="outline" onClick={() => setRtEdit(t)}><Pencil /> Sửa</Button>
                      <Button size="sm" variant="ghost" onClick={async () => {
                        try { await saveEntity('roomTypes', { ...t, status: t.status === 'active' ? 'inactive' : 'active' }, actor); toast.success('Đã cập nhật trạng thái'); } catch (e) { toast.error(errMsg(e)); }
                      }}><Power /> {t.status === 'active' ? 'Ngừng bán' : 'Mở bán'}</Button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
            {roomTypes?.length === 0 && <EmptyState title="Chưa có loại phòng" />}
          </TabsContent>
          <TabsContent value="rooms" className="mt-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                {statusCounts.map(([s, n]) => <Badge key={s} tone={ROOM_STATUS_TONE[s]} dot>{ROOM_STATUS_LABEL[s]}: {n}</Badge>)}
              </div>
              <Button onClick={() => setRoomEdit('new')} disabled={!roomTypes?.length}><Plus /> Thêm phòng</Button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {(rooms ?? []).sort((a, b) => a.code.localeCompare(b.code)).map((r) => (
                <Card key={r.id} className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-lg font-bold text-ocean-deep">Phòng {r.code}</p>
                      <p className="text-xs text-muted">Tầng {r.floor} · {roomTypes?.find((t) => t.id === r.roomTypeId)?.name ?? '—'}</p>
                    </div>
                    <Badge tone={ROOM_STATUS_TONE[r.status]} dot>{ROOM_STATUS_LABEL[r.status]}</Badge>
                  </div>
                  {r.note && <p className="text-xs text-muted">{r.note}</p>}
                  <NativeSelect className="h-9" value={r.status} onChange={(e) => setRoomStatus(r, e.target.value as RoomStatus)} aria-label={`Trạng thái phòng ${r.code}`}>
                    {Object.entries(ROOM_STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </NativeSelect>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" onClick={() => setRoomEdit(r)}><Pencil /> Sửa</Button>
                    <Button size="sm" variant="ghost" onClick={async () => {
                      try { await deleteEntity('rooms', r.id, actor); toast.success(`Đã xoá phòng ${r.code}`); } catch (e) { toast.error(errMsg(e)); }
                    }}><Trash2 /> Xoá</Button>
                  </div>
                </Card>
              ))}
            </div>
            {rooms?.length === 0 && <EmptyState title="Chưa có phòng vật lý" />}
          </TabsContent>
        </Tabs>
      )}
      <Modal open={rtEdit !== null} onOpenChange={(o) => !o && setRtEdit(null)} title={rtEdit === 'new' ? 'Thêm loại phòng' : 'Sửa loại phòng'} size="lg">
        {rtEdit !== null && <RoomTypeForm propertyId={propertyId} roomType={rtEdit === 'new' ? null : rtEdit} onDone={() => setRtEdit(null)} />}
      </Modal>
      <Modal open={roomEdit !== null} onOpenChange={(o) => !o && setRoomEdit(null)} title={roomEdit === 'new' ? 'Thêm phòng' : 'Sửa phòng'}>
        {roomEdit !== null && <RoomForm propertyId={propertyId} roomTypes={roomTypes ?? []} room={roomEdit === 'new' ? null : roomEdit} onDone={() => setRoomEdit(null)} />}
      </Modal>
    </div>
  );
}
