import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { AlertTriangle, ChevronLeft, ChevronRight, Ban, Wrench, X, Tag, CalendarRange } from 'lucide-react';
import { PageHeader, Card, CardHeader, Badge, EmptyState, Switch } from '@/components/ui/primitives';
import { Button } from '@/components/ui/button';
import { Field, Input, NativeSelect } from '@/components/ui/form';
import { BookingManageDrawer } from '@/components/booking/BookingManageDrawer';
import { useLive } from '@/hooks/useData';
import { db } from '@/database/db';
import { roomTypeAvailability, isHolding, type DayAvailability } from '@/services/inventoryService';
import { upsertInventory } from '@/services/catalogService';
import { useActor } from '@/stores/authStore';
import { addDays, dayOfWeek, eachNight, formatDate, parseISODate, todayISO, toISODate, weekdayShort } from '@/utils/date';
import { cn, formatCompactVND } from '@/utils/format';
import type { Booking, BookingItem, ISODate, RoomType } from '@/types/models';
import { errMsg, usePartnerProperties } from '../usePartnerData';
import { AdminPartnerPicker } from '../components/shared';

type Mode = 'day' | 'week' | 'month';
const SPAN: Record<Mode, number> = { day: 1, week: 7, month: 30 };

function cellTone(d: DayAvailability) {
  if (d.overbooked) return 'bg-red-500 text-white';
  if (d.stopSell) return 'bg-slate-300 text-slate-700';
  if (d.available === 0) return 'bg-amber-200 text-amber-900';
  if (d.booked > 0) return 'bg-aqua/50 text-ocean-deep';
  return 'bg-emerald-50 text-emerald-800';
}

export default function PartnerCalendar() {
  const actor = useActor();
  const properties = usePartnerProperties();
  const [propertyId, setPropertyId] = useState('');
  const [mode, setMode] = useState<Mode>('week');
  const [start, setStart] = useState<ISODate>(todayISO());
  const [focusType, setFocusType] = useState('');
  const [selected, setSelected] = useState<Set<ISODate>>(new Set());
  const [openId, setOpenId] = useState<string | null>(null);
  const [blocked, setBlocked] = useState(1);
  const [adjustment, setAdjustment] = useState(0);
  const [stopSell, setStopSell] = useState(false);
  const [priceOverride, setPriceOverride] = useState<number | ''>('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [monthCursor, setMonthCursor] = useState(() => todayISO().slice(0, 7));

  useEffect(() => {
    if (!propertyId && properties?.length) setPropertyId(properties[0].id);
  }, [properties, propertyId]);

  const span = SPAN[mode];
  const end = addDays(start, span);
  const days = eachNight(start, end);

  const data = useLive(async () => {
    if (!propertyId) return null;
    const types = (await db.roomTypes.where('propertyId').equals(propertyId).toArray()).filter((t) => t.status === 'active');
    const avail: Record<string, DayAvailability[]> = {};
    for (const t of types) avail[t.id] = await roomTypeAvailability(t.id, start, end);
    const bookings = (await db.bookings.where('serviceId').equals(propertyId).toArray()).filter((b) => b.startDate < end && b.endDate > start && b.status !== 'Rejected');
    const items = bookings.length ? await db.bookingItems.where('bookingId').anyOf(bookings.map((b) => b.id)).toArray() : [];
    return { types, avail, bookings, items };
  }, [propertyId, start, end]);

  useEffect(() => {
    if (data?.types.length && !data.types.some((t) => t.id === focusType)) setFocusType(data.types[0].id);
  }, [data, focusType]);

  const monthStart = `${monthCursor}-01`;
  const monthDays = useMemo(() => {
    const d = parseISODate(monthStart);
    const next = new Date(d);
    next.setUTCMonth(next.getUTCMonth() + 1);
    return eachNight(monthStart, toISODate(next));
  }, [monthStart]);
  const monthAvail = useLive(
    async () => (focusType ? roomTypeAvailability(focusType, monthDays[0], addDays(monthDays[monthDays.length - 1], 1)) : []),
    [focusType, monthDays],
  );

  const toggle = (d: ISODate) =>
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(d)) n.delete(d);
      else n.add(d);
      return n;
    });

  const apply = async (patch: Parameters<typeof upsertInventory>[2], msg: string) => {
    if (!focusType) return toast.error('Chọn loại phòng');
    if (!selected.size) return toast.error('Chọn ít nhất 1 ngày trên lịch');
    setBusy(true);
    try {
      await upsertInventory(focusType, [...selected], patch, actor);
      toast.success(msg);
      setSelected(new Set());
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  const barsFor = (t: RoomType) => {
    if (!data) return [] as { b: Booking; item: BookingItem }[];
    return data.items
      .filter((i) => i.type === 'room' && i.refId === t.id)
      .map((item) => ({ item, b: data.bookings.find((x) => x.id === item.bookingId)! }))
      .filter((x) => x.b)
      .sort((a, z) => a.b.startDate.localeCompare(z.b.startDate));
  };

  const overbookingDays = data ? Object.values(data.avail).flat().filter((d) => d.overbooked) : [];
  const focusName = data?.types.find((t) => t.id === focusType)?.name ?? '';

  return (
    <div>
      <AdminPartnerPicker />
      <PageHeader
        eyebrow="Lưu trú"
        title="Lịch phòng & tồn phòng"
        description="Theo dõi phòng trống, phòng đã đặt; chặn phòng bảo trì, đóng bán, điều chỉnh tồn và giá theo ngày."
        actions={
          <NativeSelect className="w-auto min-w-64" value={propertyId} onChange={(e) => { setPropertyId(e.target.value); setSelected(new Set()); }} aria-label="Chọn cơ sở">
            {(properties ?? []).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </NativeSelect>
        }
      />
      {properties?.length === 0 && <EmptyState title="Chưa có cơ sở lưu trú" />}

      {overbookingDays.length > 0 && (
        <div role="alert" className="mb-4 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <AlertTriangle className="mt-0.5 size-5 shrink-0" />
          <div>
            <p className="font-bold">Cảnh báo Overbooking</p>
            <p>Có {overbookingDays.length} ngày số phòng đã đặt vượt quá số phòng khả dụng ({[...new Set(overbookingDays.map((d) => formatDate(d.date)))].slice(0, 5).join(', ')}). Hãy điều chỉnh tồn hoặc liên hệ khách để đổi phòng.</p>
          </div>
        </div>
      )}

      <Card className="mb-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
          <div className="flex items-center gap-2">
            <Button size="icon-sm" variant="outline" onClick={() => setStart(addDays(start, -span))} aria-label="Lùi"><ChevronLeft /></Button>
            <Button size="sm" variant="outline" onClick={() => setStart(todayISO())}>Hôm nay</Button>
            <Button size="icon-sm" variant="outline" onClick={() => setStart(addDays(start, span))} aria-label="Tiến"><ChevronRight /></Button>
            <Input type="date" className="h-9 w-40" value={start} onChange={(e) => e.target.value && setStart(e.target.value)} aria-label="Ngày bắt đầu" />
          </div>
          <div className="inline-flex rounded-full bg-ocean-deep/5 p-1" role="group" aria-label="Chế độ xem">
            {(['day', 'week', 'month'] as Mode[]).map((m) => (
              <button key={m} aria-pressed={mode === m} onClick={() => setMode(m)} className={cn('rounded-full px-3.5 py-1.5 text-sm font-semibold', mode === m ? 'bg-white text-ocean-deep shadow-sm' : 'text-muted')}>
                {m === 'day' ? 'Ngày' : m === 'week' ? 'Tuần' : 'Tháng'}
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap gap-2 px-5 pt-4 text-xs">
          <Badge tone="success">Còn trống</Badge>
          <Badge tone="info">Có đặt</Badge>
          <Badge tone="warning">Hết phòng</Badge>
          <Badge tone="neutral">Đóng bán</Badge>
          <Badge tone="danger">Overbooking</Badge>
          <span className="text-muted">· Ô hiển thị: còn trống/tổng · bấm ô để chọn ngày điều chỉnh</span>
        </div>
        <div className="overflow-x-auto p-5" data-lenis-prevent>
          {!data ? (
            <p className="text-sm text-muted">Đang tải…</p>
          ) : (
            <div className="min-w-fit" style={{ display: 'grid', gridTemplateColumns: `200px repeat(${days.length}, minmax(${mode === 'month' ? 52 : 92}px, 1fr))` }}>
              <div className="sticky left-0 z-10 bg-white" />
              {days.map((d) => (
                <div key={d} className={cn('px-1 pb-2 text-center text-[11px] font-semibold', d === todayISO() ? 'text-ocean' : 'text-muted', (dayOfWeek(d) === 0 || dayOfWeek(d) === 6) && 'text-sunset')}>
                  {weekdayShort(d)}<br />{formatDate(d).slice(0, 5)}
                </div>
              ))}
              {data.types.map((t) => (
                <TimelineRow
                  key={t.id}
                  type={t}
                  days={days}
                  avail={data.avail[t.id] ?? []}
                  bars={barsFor(t)}
                  focused={focusType === t.id}
                  selected={selected}
                  onSelectCell={(d) => {
                    if (focusType !== t.id) {
                      setFocusType(t.id);
                      setSelected(new Set([d]));
                    } else toggle(d);
                  }}
                  onOpenBooking={setOpenId}
                  compact={mode === 'month'}
                />
              ))}
            </div>
          )}
          {data?.types.length === 0 && <p className="text-sm text-muted">Cơ sở chưa có loại phòng đang mở bán.</p>}
        </div>
      </Card>

      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <Card>
          <CardHeader
            title={`Lịch tháng · ${focusName}`}
            description="Bấm ngày để chọn/bỏ chọn"
            action={
              <div className="flex items-center gap-1">
                <NativeSelect className="h-9 w-auto" value={focusType} onChange={(e) => { setFocusType(e.target.value); setSelected(new Set()); }} aria-label="Loại phòng">
                  {(data?.types ?? []).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                </NativeSelect>
                <Button size="icon-sm" variant="outline" aria-label="Tháng trước" onClick={() => { const d = parseISODate(monthStart); d.setUTCMonth(d.getUTCMonth() - 1); setMonthCursor(toISODate(d).slice(0, 7)); }}><ChevronLeft /></Button>
                <span className="w-20 text-center text-sm font-semibold">{monthCursor.slice(5)}/{monthCursor.slice(0, 4)}</span>
                <Button size="icon-sm" variant="outline" aria-label="Tháng sau" onClick={() => { const d = parseISODate(monthStart); d.setUTCMonth(d.getUTCMonth() + 1); setMonthCursor(toISODate(d).slice(0, 7)); }}><ChevronRight /></Button>
              </div>
            }
          />
          <div className="grid grid-cols-7 gap-1.5 p-4 text-center">
            {['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((w) => <div key={w} className="pb-1 text-xs font-semibold text-muted">{w}</div>)}
            {Array.from({ length: (dayOfWeek(monthDays[0]) + 6) % 7 }).map((_, i) => <div key={`e${i}`} />)}
            {monthDays.map((d) => {
              const a = monthAvail?.find((x) => x.date === d);
              const isSel = selected.has(d);
              return (
                <button
                  key={d}
                  onClick={() => toggle(d)}
                  aria-pressed={isSel}
                  className={cn('rounded-xl p-1.5 text-left text-[11px] transition hover:ring-2 hover:ring-ocean/40', a ? cellTone(a) : 'bg-slate-50', isSel && 'ring-2 ring-ocean', d < todayISO() && 'opacity-50')}
                >
                  <span className="block text-sm font-bold">{Number(d.slice(8))}</span>
                  {a && (
                    <span className="block leading-tight">
                      {a.stopSell ? 'Đóng' : `${a.available}/${a.capacity}`}
                      {a.priceOverride ? <span className="block font-semibold">{formatCompactVND(a.priceOverride)}</span> : null}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </Card>

        <Card className="h-fit">
          <CardHeader title="Điều chỉnh tồn & giá" description={`${focusName || 'Chọn loại phòng'} · ${selected.size} ngày đã chọn`} />
          <div className="space-y-4 p-5">
            {selected.size > 0 && (
              <div className="flex flex-wrap gap-1">
                {[...selected].sort().map((d) => (
                  <button key={d} onClick={() => toggle(d)} className="inline-flex items-center gap-1 rounded-full bg-ocean/10 px-2 py-0.5 text-xs text-ocean">
                    {formatDate(d).slice(0, 5)} <X className="size-3" />
                  </button>
                ))}
              </div>
            )}
            <div className="grid grid-cols-2 gap-3">
              <Field label="Số phòng khoá (bảo trì)">{(id) => <Input id={id} type="number" min={0} value={blocked} onChange={(e) => setBlocked(Math.max(0, Number(e.target.value)))} />}</Field>
              <Field label="Điều chỉnh tồn (+/−)">{(id) => <Input id={id} type="number" value={adjustment} onChange={(e) => setAdjustment(Number(e.target.value))} />}</Field>
            </div>
            <Field label="Giá theo ngày (để trống = giá tự động)">{(id) => <Input id={id} type="number" step={10000} min={0} value={priceOverride} onChange={(e) => setPriceOverride(e.target.value === '' ? '' : Number(e.target.value))} />}</Field>
            <Switch checked={stopSell} onCheckedChange={setStopSell} label="Đóng bán các ngày đã chọn" />
            <Field label="Ghi chú">{(id) => <Input id={id} value={note} onChange={(e) => setNote(e.target.value)} placeholder="VD: Bảo trì điều hoà" />}</Field>
            <div className="grid gap-2">
              <Button loading={busy} onClick={() => apply({ blocked, adjustment, stopSell, priceOverride: priceOverride === '' ? null : priceOverride, note }, 'Đã cập nhật tồn & giá')}>
                <CalendarRange /> Áp dụng tất cả thiết lập
              </Button>
              <div className="grid grid-cols-2 gap-2">
                <Button variant="outline" size="sm" loading={busy} onClick={() => apply({ blocked: Math.max(1, blocked), note: note || 'Bảo trì' }, 'Đã chặn phòng bảo trì')}><Wrench /> Chặn bảo trì</Button>
                <Button variant="outline" size="sm" loading={busy} onClick={() => apply({ stopSell: true, note: note || 'Đóng bán' }, 'Đã đóng bán')}><Ban /> Đóng bán</Button>
                <Button variant="outline" size="sm" loading={busy} disabled={priceOverride === ''} onClick={() => apply({ priceOverride: priceOverride === '' ? null : priceOverride }, 'Đã đặt giá theo ngày')}><Tag /> Chỉ đổi giá</Button>
                <Button variant="ghost" size="sm" loading={busy} onClick={() => apply({ blocked: 0, adjustment: 0, stopSell: false, priceOverride: null, note: '' }, 'Đã xoá điều chỉnh')}><X /> Xoá điều chỉnh</Button>
              </div>
            </div>
          </div>
        </Card>
      </div>

      <BookingManageDrawer bookingId={openId} onClose={() => setOpenId(null)} area="partner" />
    </div>
  );
}

function TimelineRow({
  type, days, avail, bars, focused, selected, onSelectCell, onOpenBooking, compact,
}: {
  type: RoomType;
  days: ISODate[];
  avail: DayAvailability[];
  bars: { b: Booking; item: BookingItem }[];
  focused: boolean;
  selected: Set<ISODate>;
  onSelectCell: (d: ISODate) => void;
  onOpenBooking: (id: string) => void;
  compact: boolean;
}) {
  const first = days[0];
  const last = days[days.length - 1];
  return (
    <>
      <div style={{ gridColumn: 1 }} className={cn('sticky left-0 z-10 flex items-center border-t border-line bg-white py-2 pr-3 text-sm font-semibold', focused && 'text-ocean')}>
        <span className="truncate">{type.name}</span>
      </div>
      {days.map((d) => {
        const a = avail.find((x) => x.date === d);
        return (
          <div key={d} className="border-t border-line p-0.5">
            <button
              onClick={() => onSelectCell(d)}
              title={a ? `Trống ${a.available}/${a.capacity} · Đã đặt ${a.booked}${a.blocked ? ` · Khoá ${a.blocked}` : ''}${a.stopSell ? ' · Đóng bán' : ''}` : ''}
              aria-pressed={focused && selected.has(d)}
              className={cn('h-full min-h-11 w-full rounded-lg px-1 text-[11px] leading-tight font-semibold transition hover:ring-2 hover:ring-ocean/40', a ? cellTone(a) : 'bg-slate-50', focused && selected.has(d) && 'ring-2 ring-ocean')}
            >
              {a ? (a.stopSell ? 'Đóng' : `${a.available}/${a.capacity}`) : '—'}
              {!compact && a?.blocked ? <span className="block font-normal">Khoá {a.blocked}</span> : null}
              {!compact && a?.priceOverride ? <span className="block font-normal">{formatCompactVND(a.priceOverride)}</span> : null}
              {a?.overbooked ? <AlertTriangle className="mx-auto size-3" /> : null}
            </button>
          </div>
        );
      })}
      {bars.map(({ b, item }) => {
        const s = b.startDate < first ? first : b.startDate;
        const lastNight = addDays(b.endDate, -1);
        const e = lastNight > last ? last : lastNight;
        const colStart = days.indexOf(s) + 2;
        const colEnd = days.indexOf(e) + 3;
        if (colStart < 2 || colEnd < 3) return null;
        const holding = isHolding(b) || b.status === 'CheckedOut' || b.status === 'Completed';
        return (
          <div key={item.id} className="contents">
            <div style={{ gridColumn: 1 }} className="sticky left-0 z-10 bg-white" />
            <button
              onClick={() => onOpenBooking(b.id)}
              style={{ gridColumn: `${colStart} / ${colEnd}` }}
              className={cn(
                'mx-0.5 my-0.5 truncate rounded-full px-3 py-1 text-left text-[11px] font-semibold text-white shadow-sm transition hover:brightness-110',
                b.status === 'Pending' ? 'bg-sunset text-navy' : b.status === 'CheckedIn' ? 'bg-ocean-deep' : holding ? 'bg-ocean' : 'bg-slate-400 line-through',
              )}
              title={`${b.code} · ${b.guest.fullName} · ${formatDate(b.startDate)} → ${formatDate(b.endDate)}`}
            >
              {b.code} · {b.guest.fullName} ×{item.quantity}
            </button>
          </div>
        );
      })}
    </>
  );
}
