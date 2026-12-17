import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { AlertTriangle } from 'lucide-react';
import { Modal } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Stepper } from '@/components/ui/form';
import { Skeleton } from '@/components/ui/primitives';
import { validateDates } from '@/components/booking/SearchBox';
import { RestaurantSlotOptions, TourScheduleOptions, type SlotOption } from '@/components/booking/BookingPickers';
import { useLive, useSettings } from '@/hooks/useData';
import { db } from '@/database/db';
import { minAvailable, restaurantCapacity, restaurantSlotLoad, slotsFor, tourScheduleAvailability } from '@/services/inventoryService';
import { quoteCartItem, validateCartChange } from '@/services/bookingService';
import { addDays, formatDate, nowHHmm, todayISO } from '@/utils/date';
import { formatVND } from '@/utils/format';
import type { CartItem, RestaurantCartItem, StayCartItem, TourCartItem } from '@/types/cart';

const dateInput = 'mt-1.5 h-11 w-full rounded-xl border border-line px-3';

/**
 * Sửa một dịch vụ trong giỏ (hoặc mục "Đặt ngay").
 * Khi lưu: kiểm tra lại sức chứa của riêng mục và của cả giỏ; giá/phí được tính lại từ dữ liệu mới.
 * Nếu không hợp lệ: báo nguyên nhân, giữ nguyên mục cũ để khách sửa tiếp.
 */
export function CartItemEditor({
  item,
  items,
  onClose,
  onSave,
  currentTotal,
}: {
  item: CartItem;
  /** Toàn bộ mục cùng được đặt (để kiểm tra tổng sức chứa) */
  items: CartItem[];
  onClose: () => void;
  onSave: (next: CartItem) => void;
  currentTotal?: number;
}) {
  const settings = useSettings();
  const [draft, setDraft] = useState<CartItem>(item);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const errorRef = useRef<HTMLParagraphElement>(null);
  // Trên mobile lỗi có thể nằm dưới mép màn hình: cuộn tới để khách thấy nguyên nhân
  useEffect(() => {
    if (error) errorRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [error]);

  const patch = (p: Partial<CartItem>) => {
    setError(null);
    setDraft((d) => ({ ...d, ...p }) as CartItem);
  };

  const preview = useLive(async () => {
    try {
      return (await quoteCartItem(draft, settings)).breakdown.total;
    } catch {
      return null;
    }
  }, [JSON.stringify(draft), settings]);

  const changed = JSON.stringify(draft) !== JSON.stringify(item);
  const incomplete = draft.kind === 'restaurant' && !draft.time;

  const save = async () => {
    if (!changed) return onClose();
    setBusy(true);
    try {
      await validateCartChange(items, draft);
      onSave(draft);
      toast.success('Đã cập nhật dịch vụ. Giá và ưu đãi được tính lại theo lựa chọn mới.');
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Lựa chọn mới không hợp lệ.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open
      onOpenChange={(o) => !o && onClose()}
      size="lg"
      title="Chỉnh sửa dịch vụ"
      description="Thay đổi được kiểm tra lại chỗ trống trước khi lưu."
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            Huỷ
          </Button>
          <Button onClick={save} loading={busy} disabled={busy || incomplete}>
            Lưu thay đổi
          </Button>
        </>
      }
    >
      {draft.kind === 'stay' && <StayFields draft={draft} onChange={patch} />}
      {draft.kind === 'restaurant' && <RestaurantFields draft={draft} onChange={patch} />}
      {draft.kind === 'tour' && <TourFields draft={draft} onChange={patch} />}

      <div className="mt-5 flex flex-wrap items-baseline justify-between gap-2 rounded-2xl bg-slate-50 p-4 text-sm">
        <span className="text-muted">Tạm tính sau khi sửa (gồm phí & thuế, chưa trừ ưu đãi)</span>
        <span className="font-bold text-ocean-deep tabular-nums">
          {preview == null ? '—' : formatVND(preview)}
          {currentTotal != null && changed && preview != null && preview !== currentTotal && <span className="ml-2 text-xs font-normal text-muted line-through">{formatVND(currentTotal)}</span>}
        </span>
      </div>
      {error && (
        <p ref={errorRef} role="alert" className="mt-3 flex gap-2 rounded-2xl bg-red-50 p-3 text-sm font-medium text-red-700">
          <AlertTriangle className="size-4 shrink-0" /> <span>{error} Mục trong giỏ chưa bị thay đổi.</span>
        </p>
      )}
    </Modal>
  );
}

function StayFields({ draft, onChange }: { draft: StayCartItem; onChange: (p: Partial<StayCartItem>) => void }) {
  const rt = useLive(() => db.roomTypes.get(draft.roomTypeId), [draft.roomTypeId]);
  const dateError = validateDates(draft.checkIn, draft.checkOut);
  const available = useLive(async () => (dateError ? null : minAvailable(draft.roomTypeId, draft.checkIn, draft.checkOut)), [draft.roomTypeId, draft.checkIn, draft.checkOut, dateError]);
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {rt && <p className="text-sm font-semibold text-ocean-deep sm:col-span-2">{rt.name} · tối đa {rt.maxAdults} người lớn, {rt.maxChildren} trẻ em mỗi phòng</p>}
      <label className="text-sm font-semibold">
        Nhận phòng
        <input
          type="date"
          min={todayISO()}
          value={draft.checkIn}
          onChange={(e) => onChange({ checkIn: e.target.value, ...(draft.checkOut <= e.target.value ? { checkOut: addDays(e.target.value, 1) } : {}) })}
          className={dateInput}
        />
      </label>
      <label className="text-sm font-semibold">
        Trả phòng
        <input type="date" min={addDays(draft.checkIn, 1)} value={draft.checkOut} onChange={(e) => onChange({ checkOut: e.target.value })} className={dateInput} />
      </label>
      <div className="space-y-3 sm:col-span-2 sm:grid sm:grid-cols-3 sm:gap-6 sm:space-y-0">
        <Stepper label="Số phòng" value={draft.rooms} min={1} max={10} onChange={(v) => onChange({ rooms: v })} />
        <Stepper label="Người lớn" value={draft.adults} min={1} max={30} onChange={(v) => onChange({ adults: v })} />
        <Stepper label="Trẻ em" value={draft.children} min={0} max={20} onChange={(v) => onChange({ children: v })} />
      </div>
      {dateError ? (
        <p role="alert" className="text-sm font-medium text-red-600 sm:col-span-2">{dateError}</p>
      ) : (
        available != null && <p className="text-sm text-muted sm:col-span-2">Còn {available} phòng trống cho cả khoảng ngày này (chưa tính các mục khác trong giỏ).</p>
      )}
    </div>
  );
}

function RestaurantFields({ draft, onChange }: { draft: RestaurantCartItem; onChange: (p: Partial<RestaurantCartItem>) => void }) {
  const today = todayISO();
  const r = useLive(() => db.restaurants.get(draft.restaurantId), [draft.restaurantId]);
  const dateError = !draft.date ? 'Vui lòng chọn ngày.' : draft.date < today ? 'Không thể đặt bàn cho ngày trong quá khứ.' : draft.date > addDays(today, 90) ? 'Chỉ nhận đặt bàn trong vòng 90 ngày tới.' : null;
  const slots = useLive(async () => {
    if (!r || dateError) return [] as SlotOption[];
    const capacity = await restaurantCapacity(r.id);
    const now = nowHHmm();
    const out: SlotOption[] = [];
    for (const t of slotsFor(r)) out.push({ time: t, remaining: Math.max(0, capacity - (await restaurantSlotLoad(r.id, draft.date, t))), past: draft.date === today && t <= now });
    return out;
  }, [r?.id, draft.date, dateError, today]);
  return (
    <div className="space-y-4">
      {r && <p className="text-sm font-semibold text-ocean-deep">{r.name}</p>}
      <label className="block text-sm font-semibold">
        Ngày
        <input type="date" min={today} max={addDays(today, 90)} value={draft.date} onChange={(e) => onChange({ date: e.target.value, time: '' })} className={dateInput} />
      </label>
      {dateError && <p role="alert" className="text-sm text-red-600">{dateError}</p>}
      <div>
        <p className="mb-2 text-sm font-semibold">Khung giờ</p>
        {!slots ? <Skeleton className="h-20" /> : slots.length === 0 ? <p className="text-sm text-muted">Không có khung giờ phù hợp.</p> : <RestaurantSlotOptions slots={slots} value={draft.time || null} onChange={(t) => onChange({ time: t })} />}
        {!draft.time && !dateError && <p className="mt-2 text-xs text-muted">Chọn lại khung giờ cho ngày mới.</p>}
      </div>
      <Stepper label="Số khách" value={draft.guests} min={1} max={30} onChange={(v) => onChange({ guests: v })} />
    </div>
  );
}

function TourFields({ draft, onChange }: { draft: TourCartItem; onChange: (p: Partial<TourCartItem>) => void }) {
  const today = todayISO();
  const data = useLive(async () => {
    const tour = await db.tours.get(draft.tourId);
    if (!tour) return null;
    return { tour, schedules: await tourScheduleAvailability(tour, today, 30) };
  }, [draft.tourId, today]);
  if (data === undefined) return <Skeleton className="h-40" />;
  if (data === null) return <p className="text-sm text-red-600">Tour không còn tồn tại.</p>;
  const { tour, schedules } = data;
  const now = nowHHmm();
  const isPast = (date: string, time: string) => date < today || (date === today && time <= now);
  const selected = schedules.find((s) => s.schedule.id === draft.scheduleId);
  const limit = Math.min(tour.maxGuests, selected?.remaining ?? tour.maxGuests);
  return (
    <div className="space-y-4">
      <p className="text-sm font-semibold text-ocean-deep">{tour.name}</p>
      {selected ? (
        <p className="text-sm">
          Khởi hành <strong>{formatDate(selected.schedule.date)} · {selected.schedule.startTime}</strong>
        </p>
      ) : (
        <p className="text-sm text-red-600">Lịch khởi hành đang chọn không còn mở. Vui lòng chọn lịch khác bên dưới.</p>
      )}
      <Stepper label="Người lớn" value={draft.adults} min={1} max={Math.max(1, limit - draft.children)} onChange={(v) => onChange({ adults: v })} />
      <Stepper label="Trẻ em" value={draft.children} min={0} max={Math.max(0, limit - draft.adults)} onChange={(v) => onChange({ children: v })} />
      <p className="text-xs text-muted">Tối đa {tour.maxGuests} khách mỗi lượt đặt{selected ? `; lịch này còn ${selected.remaining} chỗ` : ''}.</p>
      <div>
        <p className="mb-2 text-sm font-semibold">Lịch khởi hành</p>
        {schedules.length === 0 ? (
          <p className="rounded-2xl bg-slate-50 p-4 text-sm text-muted">Hiện chưa có lịch khởi hành mở trong 30 ngày tới.</p>
        ) : (
          <TourScheduleOptions schedules={schedules} value={draft.scheduleId} onChange={(id) => onChange({ scheduleId: id })} isPast={isPast} />
        )}
      </div>
    </div>
  );
}
