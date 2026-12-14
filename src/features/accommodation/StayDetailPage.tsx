import { lazy, Suspense, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { toast } from 'sonner';
import { BedDouble, Check, ChevronLeft, Clock, MapPin, Maximize2, ShoppingBag, Users, Waves, Baby, ShieldCheck, CalendarX2 } from 'lucide-react';
import { AmenityIcon } from '@/components/booking/AmenityIcon';
import { Gallery } from '@/components/media/Gallery';
import { SceneImage } from '@/components/media/SceneImage';
import { PropertyCard, RatingStars, FavoriteButton } from '@/components/booking/ServiceCards';
import { ReviewsList } from '@/components/booking/ReviewsList';
import { PriceSummary } from '@/components/booking/PriceSummary';
import { Button } from '@/components/ui/button';
import { Badge, Card, DemoBadge, EmptyState, Skeleton } from '@/components/ui/primitives';
import { Stepper } from '@/components/ui/form';
import { useLive, useSettings } from '@/hooks/useData';
import { db } from '@/database/db';
import { useSearchStore } from '@/stores/uiStore';
import { useCartStore } from '@/stores/cartStore';
import { roomTypeAvailability } from '@/services/inventoryService';
import { quoteStay, nightlyPrice } from '@/services/pricing';
import { AMENITIES } from '@/data/defaults';
import { CANCELLATION_LABEL, PROPERTY_TYPE_LABEL } from '@/constants/labels';
import { addDays, diffDays, formatDate, todayISO, weekdayShort } from '@/utils/date';
import { cn, formatCompactVND, formatVND } from '@/utils/format';
import { flyToCart } from '@/components/animations/celebrate';
import { validateDates } from '@/components/booking/SearchBox';
import { usePageTitle } from '@/app/SeoManager';
import type { MapPoint } from '@/components/maps/MapView';

const MapView = lazy(() => import('@/components/maps/MapView'));

/** Lịch phòng trống 30 ngày với giá theo ngày. */
function AvailabilityCalendar({ roomTypeId, onPick, checkIn }: { roomTypeId: string; onPick: (d: string) => void; checkIn: string }) {
  const settings = useSettings();
  const start = todayISO();
  const data = useLive(async () => {
    const rt = await db.roomTypes.get(roomTypeId);
    if (!rt) return null;
    const [days, rates, overrides] = await Promise.all([
      roomTypeAvailability(roomTypeId, start, addDays(start, 35)),
      db.roomRates.where('propertyId').equals(rt.propertyId).toArray(),
      db.roomInventory.where('roomTypeId').equals(roomTypeId).toArray(),
    ]);
    return days.map((d) => ({ ...d, price: nightlyPrice(rt, d.date, { rates, overrides, settings }).price }));
  }, [roomTypeId, settings]);
  if (!data) return <Skeleton className="h-56" />;
  return (
    <div>
      <div className="grid grid-cols-7 gap-1.5 text-center text-[11px]">
        {data.map((d) => (
          <button
            key={d.date}
            onClick={() => d.available > 0 && onPick(d.date)}
            disabled={d.available === 0}
            className={cn(
              'rounded-xl border px-1 py-2 transition',
              d.available === 0 ? 'cursor-not-allowed border-transparent bg-slate-100 text-slate-400 line-through' : 'border-line bg-white hover:border-ocean',
              d.date === checkIn && 'border-ocean bg-ocean text-white hover:border-ocean',
            )}
            aria-label={`${formatDate(d.date)}: ${d.available > 0 ? `còn ${d.available} phòng, ${formatVND(d.price)}` : 'hết phòng'}`}
          >
            <span className="block font-semibold">{weekdayShort(d.date)}</span>
            <span className="block">{d.date.slice(8)}/{d.date.slice(5, 7)}</span>
            <span className={cn('block font-semibold', d.date === checkIn ? 'text-white' : 'text-ocean')}>{d.available ? formatCompactVND(d.price) : 'Hết'}</span>
          </button>
        ))}
      </div>
      <p className="mt-2 text-xs text-muted">Bấm vào ngày để chọn ngày nhận phòng. Giá đã gồm điều chỉnh cuối tuần / lễ / cao điểm.</p>
    </div>
  );
}

export default function StayDetailPage() {
  const { slug } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const search = useSearchStore();
  const settings = useSettings();
  const cart = useCartStore();
  const addBtn = useRef<HTMLButtonElement>(null);

  const defaultIn = params.get('checkIn') || search.checkIn || addDays(todayISO(), 7);
  const [checkIn, setCheckIn] = useState(defaultIn);
  const [checkOut, setCheckOut] = useState(params.get('checkOut') || (search.checkOut > defaultIn ? search.checkOut : addDays(defaultIn, 2)));
  const [adults, setAdults] = useState(Number(params.get('adults') ?? search.adults ?? 2));
  const [children, setChildren] = useState(Number(params.get('children') ?? search.children ?? 0));
  const [rooms, setRooms] = useState(Number(params.get('rooms') ?? search.rooms ?? 1));
  const [selected, setSelected] = useState<string | null>(null);
  const [calendarFor, setCalendarFor] = useState<string | null>(null);

  const data = useLive(async () => {
    const p = await db.properties.where('slug').equals(slug ?? '').first();
    if (!p) return null;
    const [types, images, rates, overrides, others, allTypes] = await Promise.all([
      db.roomTypes.where('propertyId').equals(p.id).toArray(),
      db.propertyImages.where('propertyId').equals(p.id).toArray(),
      db.roomRates.where('propertyId').equals(p.id).toArray(),
      db.roomInventory.where('propertyId').equals(p.id).toArray(),
      db.properties.filter((x) => x.id !== p.id && x.status === 'active' && x.moderation === 'approved').toArray(),
      db.roomTypes.toArray(),
    ]);
    return { p, types: types.filter((t) => t.status === 'active'), images: images.filter((i) => i.moderation === 'approved').sort((a, b) => a.sortOrder - b.sortOrder), rates, overrides, others, allTypes };
  }, [slug]);

  const dateError = validateDates(checkIn, checkOut);
  const nights = !dateError ? diffDays(checkIn, checkOut) : 0;

  const availability = useLive(async () => {
    if (!data || dateError) return {} as Record<string, number>;
    const out: Record<string, number> = {};
    for (const t of data.types) {
      const days = await roomTypeAvailability(t.id, checkIn, checkOut);
      out[t.id] = days.length ? Math.min(...days.map((d) => d.available)) : 0;
    }
    return out;
  }, [data?.p.id, data?.types.length, checkIn, checkOut, dateError]);

  usePageTitle(data?.p.name);

  const selectedType = data?.types.find((t) => t.id === selected);
  const quote = useMemo(() => {
    if (!data || !selectedType || dateError) return null;
    return quoteStay({ roomType: selectedType, checkIn, checkOut, rooms, adults, children, ctx: { rates: data.rates, overrides: data.overrides.filter((o) => o.roomTypeId === selectedType.id), settings }, settings });
  }, [data, selectedType, checkIn, checkOut, rooms, adults, children, dateError, settings]);

  if (data === undefined) return <div className="container-x space-y-4 py-32"><Skeleton className="h-[460px]" /><Skeleton className="h-10 w-1/2" /></div>;
  if (data === null) return <div className="container-x py-32"><EmptyState title="Không tìm thấy cơ sở lưu trú" action={<Button asChild><Link to="/stays">Quay lại danh sách</Link></Button>} /></div>;
  const { p, types, images } = data;
  const unavailable = p.status !== 'active' || p.moderation !== 'approved';

  const capacityError = selectedType && (adults > selectedType.maxAdults * rooms || children > selectedType.maxChildren * rooms) ? `Vượt sức chứa: tối đa ${selectedType.maxAdults * rooms} NL và ${selectedType.maxChildren * rooms} TE cho ${rooms} phòng.` : null;
  const availError = selectedType && availability && (availability[selectedType.id] ?? 0) < rooms ? `Chỉ còn ${availability[selectedType.id] ?? 0} phòng trống.` : null;
  const blocking = dateError ?? (!selectedType ? 'Vui lòng chọn loại phòng.' : capacityError ?? availError);

  const buildItem = () => ({ kind: 'stay' as const, propertyId: p.id, roomTypeId: selected!, checkIn, checkOut, rooms, adults, children, addons: [] });
  const bookNow = () => {
    if (blocking) return toast.error(blocking);
    search.set({ checkIn, checkOut, adults, children, rooms });
    cart.setDirect(buildItem());
    navigate('/checkout?direct=1');
  };
  const addToCart = () => {
    if (blocking) return toast.error(blocking);
    cart.add(buildItem());
    flyToCart(addBtn.current);
    toast.success('Đã thêm vào giỏ hàng', { action: { label: 'Xem giỏ', onClick: () => navigate('/cart') } });
  };

  const similar = data.others
    .filter((o) => o.type === p.type || Math.abs(o.stars - p.stars) <= 1)
    .slice(0, 3)
    .map((o) => ({ o, from: Math.min(...data.allTypes.filter((t) => t.propertyId === o.id).map((t) => t.basePrice)) }));
  const point: MapPoint = { id: p.id, kind: 'stay', title: p.name, subtitle: p.area, location: p.location, link: `/stays/${p.slug}` };

  return (
    <div className="pt-24 pb-28 lg:pb-12">
      <div className="container-x">
        <Link to="/stays" className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-ocean hover:underline">
          <ChevronLeft className="size-4" /> Danh sách lưu trú
        </Link>
        <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap gap-2">
              <Badge tone="primary">{PROPERTY_TYPE_LABEL[p.type]}</Badge>
              <Badge tone="warning">{'★'.repeat(p.stars)}</Badge>
              <DemoBadge />
              {p.seaView && <Badge tone="info">Hướng biển</Badge>}
            </div>
            <h1 className="mt-3 font-serif text-4xl font-semibold text-ocean-deep sm:text-5xl">{p.name}</h1>
            <p className="mt-2 flex flex-wrap items-center gap-3 text-sm text-muted">
              <span className="inline-flex items-center gap-1"><MapPin className="size-4" /> {p.address}</span>
              <span className="inline-flex items-center gap-1"><Waves className="size-4" /> {p.distanceToBeachM}m tới biển</span>
              <RatingStars value={p.ratingAvg} count={p.ratingCount} />
            </p>
          </div>
          <FavoriteButton kind="stay" refId={p.id} className="border border-line" />
        </div>
        <Gallery images={[p.cover, ...images.map((i) => i.image)]} />
        {unavailable && <p className="mt-4 rounded-2xl bg-amber-50 p-4 text-sm text-amber-800">Cơ sở này hiện tạm ngừng nhận đặt phòng.</p>}
      </div>

      <div className="container-x mt-10 grid gap-10 lg:grid-cols-[1fr_380px]">
        <div className="min-w-0 space-y-12">
          <section>
            <h2 className="text-2xl font-bold text-ocean-deep">Giới thiệu</h2>
            <p className="mt-3 leading-8 text-ink/80">{p.description}</p>
          </section>

          <section aria-labelledby="amen">
            <h2 id="amen" className="text-2xl font-bold text-ocean-deep">Tiện nghi</h2>
            <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {p.amenityCodes.map((c) => {
                const a = AMENITIES.find((x) => x.code === c);
                return a ? (
                  <li key={c} className="flex items-center gap-3 rounded-2xl bg-white p-3 text-sm shadow-[0_1px_2px_rgb(3_43_68/0.05)]">
                    <AmenityIcon name={a.icon} /> {a.name}
                  </li>
                ) : null;
              })}
            </ul>
          </section>

          <section aria-labelledby="dates">
            <h2 id="dates" className="text-2xl font-bold text-ocean-deep">1. Chọn ngày & số khách</h2>
            <Card className="mt-4 grid gap-4 p-5 sm:grid-cols-2">
              <label className="text-sm font-semibold">
                Nhận phòng
                <input type="date" min={todayISO()} value={checkIn} onChange={(e) => { setCheckIn(e.target.value); if (checkOut <= e.target.value) setCheckOut(addDays(e.target.value, 1)); }} className="mt-1.5 h-11 w-full rounded-xl border border-line px-3" />
              </label>
              <label className="text-sm font-semibold">
                Trả phòng
                <input type="date" min={addDays(checkIn, 1)} value={checkOut} onChange={(e) => setCheckOut(e.target.value)} className="mt-1.5 h-11 w-full rounded-xl border border-line px-3" />
              </label>
              <div className="space-y-3 sm:col-span-2 sm:grid sm:grid-cols-3 sm:gap-6 sm:space-y-0">
                <Stepper label="Người lớn" value={adults} min={1} max={30} onChange={setAdults} />
                <Stepper label="Trẻ em" value={children} min={0} max={20} onChange={setChildren} />
                <Stepper label="Số phòng" value={rooms} min={1} max={10} onChange={setRooms} />
              </div>
              {dateError && <p role="alert" className="text-sm font-medium text-red-600 sm:col-span-2">{dateError}</p>}
            </Card>
          </section>

          <section aria-labelledby="rooms">
            <h2 id="rooms" className="text-2xl font-bold text-ocean-deep">2. Chọn loại phòng</h2>
            <ul className="mt-4 space-y-4">
              {types.map((t) => {
                const avail = availability?.[t.id];
                const isSel = selected === t.id;
                const soldOut = avail !== undefined && avail < 1;
                return (
                  <motion.li key={t.id} layout className={cn('relative overflow-hidden rounded-3xl border-2 bg-white transition-colors', isSel ? 'border-ocean shadow-lift' : 'border-transparent shadow-soft')}>
                    <div className="grid gap-4 p-4 sm:grid-cols-[200px_1fr_auto]">
                      <SceneImage image={t.image} className="aspect-[4/3] rounded-2xl sm:aspect-auto sm:h-full" />
                      <div>
                        <h3 className="text-lg font-bold text-ocean-deep">{t.name}</h3>
                        <p className="mt-1 text-sm text-muted">{t.description}</p>
                        <div className="mt-3 flex flex-wrap gap-3 text-xs text-ink/70">
                          <span className="inline-flex items-center gap-1"><Users className="size-3.5" /> {t.maxAdults} NL + {t.maxChildren} TE</span>
                          <span className="inline-flex items-center gap-1"><Maximize2 className="size-3.5" /> {t.areaM2}m²</span>
                          <span className="inline-flex items-center gap-1"><BedDouble className="size-3.5" /> {t.bedType}</span>
                          {t.breakfastIncluded && <Badge tone="success">Gồm ăn sáng</Badge>}
                        </div>
                        <button className="mt-3 text-xs font-semibold text-ocean hover:underline" onClick={() => setCalendarFor(calendarFor === t.id ? null : t.id)}>
                          {calendarFor === t.id ? 'Ẩn lịch phòng trống' : 'Xem lịch phòng trống & giá theo ngày'}
                        </button>
                      </div>
                      <div className="flex flex-row items-end justify-between gap-3 sm:flex-col sm:items-end sm:text-right">
                        <div>
                          <p className="text-xs text-muted">Giá thường từ</p>
                          <p className="text-xl font-bold text-ocean">{formatVND(t.basePrice)}</p>
                          <p className="text-[11px] text-muted">Cuối tuần {formatCompactVND(t.weekendPrice)} · Cao điểm {formatCompactVND(t.peakPrice)}</p>
                          {avail !== undefined && (soldOut ? <Badge tone="danger" className="mt-1">Hết phòng</Badge> : <Badge tone={avail <= 1 ? 'warning' : 'success'} className="mt-1">Còn {avail} phòng</Badge>)}
                        </div>
                        <Button variant={isSel ? 'success' : 'outline'} disabled={soldOut || unavailable} onClick={() => setSelected(isSel ? null : t.id)} aria-pressed={isSel}>
                          <AnimatePresence mode="wait" initial={false}>
                            <motion.span key={isSel ? 'y' : 'n'} initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -10, opacity: 0 }} className="inline-flex items-center gap-1.5">
                              {isSel ? (<><Check /> Đã chọn</>) : 'Chọn phòng'}
                            </motion.span>
                          </AnimatePresence>
                        </Button>
                      </div>
                    </div>
                    <AnimatePresence>
                      {calendarFor === t.id && (
                        <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden border-t border-line">
                          <div className="p-4">
                            <AvailabilityCalendar roomTypeId={t.id} checkIn={checkIn} onPick={(d) => { setCheckIn(d); if (checkOut <= d) setCheckOut(addDays(d, 1)); setSelected(t.id); }} />
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                    {isSel && <motion.span layoutId="room-check" className="absolute top-3 left-3 grid size-8 place-items-center rounded-full bg-ocean text-white shadow-lg"><Check className="size-4" /></motion.span>}
                  </motion.li>
                );
              })}
            </ul>
          </section>

          <section aria-labelledby="policy" className="grid gap-4 sm:grid-cols-2">
            <h2 id="policy" className="text-2xl font-bold text-ocean-deep sm:col-span-2">Chính sách</h2>
            <Card className="p-5 text-sm"><p className="flex items-center gap-2 font-semibold"><Clock className="size-4 text-ocean" /> Nhận / trả phòng</p><p className="mt-2 text-muted">Nhận phòng từ {p.checkInTime} · Trả phòng trước {p.checkOutTime}</p></Card>
            <Card className="p-5 text-sm"><p className="flex items-center gap-2 font-semibold"><Baby className="size-4 text-ocean" /> Trẻ em</p><p className="mt-2 text-muted">{p.childPolicy}</p></Card>
            <Card className="p-5 text-sm sm:col-span-2">
              <p className="flex items-center gap-2 font-semibold"><CalendarX2 className="size-4 text-ocean" /> Huỷ phòng: {CANCELLATION_LABEL[p.cancellationPolicy]}</p>
              <p className="mt-2 text-muted">
                {p.cancellationPolicy === 'non_refundable'
                  ? 'Không hoàn tiền khi huỷ.'
                  : `Huỷ miễn phí trước ${settings.cancellation[p.cancellationPolicy].freeBeforeDays} ngày so với ngày nhận phòng. Sau thời hạn hoàn ${Math.round(settings.cancellation[p.cancellationPolicy].refundPercentAfter * 100)}%.`}
              </p>
            </Card>
          </section>

          <section aria-labelledby="loc">
            <h2 id="loc" className="mb-4 text-2xl font-bold text-ocean-deep">Vị trí</h2>
            <Suspense fallback={<Skeleton className="h-80" />}>
              <MapView points={[point]} height={320} cluster={false} />
            </Suspense>
          </section>

          <section aria-labelledby="rev">
            <h2 id="rev" className="mb-4 text-2xl font-bold text-ocean-deep">Đánh giá</h2>
            <ReviewsList serviceId={p.id} />
          </section>
        </div>

        {/* Sticky Booking Summary */}
        <aside className="hidden lg:block">
          <div className="sticky top-24 space-y-4">
            <Card className="p-5">
              <p className="text-sm text-muted">Tóm tắt đặt phòng</p>
              <p className="mt-1 font-bold text-ocean-deep">{selectedType?.name ?? 'Chưa chọn loại phòng'}</p>
              <p className="mt-1 text-sm text-muted">{!dateError ? `${formatDate(checkIn)} → ${formatDate(checkOut)} · ${nights} đêm` : dateError}</p>
              <p className="text-sm text-muted">{adults} người lớn{children ? `, ${children} trẻ em` : ''} · {rooms} phòng</p>
              <AnimatePresence mode="wait">
                {quote ? (
                  <motion.div key={quote.total} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="mt-4 border-t border-line pt-4">
                    <PriceSummary price={quote} />
                  </motion.div>
                ) : null}
              </AnimatePresence>
              {blocking && selectedType && <p role="alert" className="mt-3 text-sm text-red-600">{blocking}</p>}
              <div className="mt-5 grid gap-2">
                <Button size="lg" onClick={bookNow} disabled={unavailable}>Đặt ngay</Button>
                <Button ref={addBtn} variant="outline" onClick={addToCart} disabled={unavailable}><ShoppingBag /> Thêm vào giỏ</Button>
              </div>
              <p className="mt-3 flex items-center gap-1.5 text-xs text-muted"><ShieldCheck className="size-3.5" /> Thanh toán mô phỏng · không phát sinh giao dịch thật</p>
            </Card>
          </div>
        </aside>
      </div>

      {similar.length > 0 && (
        <section className="container-x mt-16">
          <h2 className="mb-6 text-2xl font-bold text-ocean-deep">Cơ sở lưu trú tương tự</h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {similar.map(({ o, from }) => <PropertyCard key={o.id} p={o} fromPrice={from} />)}
          </div>
        </section>
      )}

      {/* Sticky CTA mobile */}
      <div className="no-print fixed inset-x-0 bottom-[60px] z-30 border-t border-line bg-white/95 p-3 backdrop-blur-xl lg:hidden">
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs text-muted">{selectedType ? `${selectedType.name} · ${nights} đêm` : 'Chọn loại phòng'}</p>
            <p className="text-lg font-bold text-ocean">{quote ? formatVND(quote.total) : '—'}</p>
          </div>
          <Button variant="outline" size="icon" onClick={addToCart} aria-label="Thêm vào giỏ"><ShoppingBag /></Button>
          <Button onClick={bookNow} disabled={unavailable}>Đặt ngay</Button>
        </div>
      </div>
    </div>
  );
}
