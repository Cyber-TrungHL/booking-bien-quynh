import { lazy, Suspense, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { ChevronLeft, Clock, MapPin, Phone, ShieldCheck, ShoppingBag, UtensilsCrossed, Wallet } from 'lucide-react';
import { Gallery } from '@/components/media/Gallery';
import { SceneImage } from '@/components/media/SceneImage';
import { FavoriteButton, RatingStars } from '@/components/booking/ServiceCards';
import { ReviewsList } from '@/components/booking/ReviewsList';
import { Button } from '@/components/ui/button';
import { Badge, Card, DemoBadge, EmptyState, Skeleton } from '@/components/ui/primitives';
import { Stepper, Textarea } from '@/components/ui/form';
import { useLive } from '@/hooks/useData';
import { db } from '@/database/db';
import { useCartStore } from '@/stores/cartStore';
import { restaurantCapacity, restaurantSlotLoad, slotsFor } from '@/services/inventoryService';
import { validateCartItem } from '@/services/bookingService';
import { flyToCart } from '@/components/animations/celebrate';
import { usePageTitle } from '@/app/SeoManager';
import { addDays, formatDate, todayISO } from '@/utils/date';
import { cn, formatVND } from '@/utils/format';
import type { RestaurantCartItem } from '@/types/cart';
import type { MapPoint } from '@/components/maps/MapView';

const MapView = lazy(() => import('@/components/maps/MapView'));

/** Giờ hiện tại theo múi giờ Việt Nam, dạng HH:mm – để ẩn khung giờ đã qua trong ngày hôm nay. */
function nowHHmm(): string {
  return new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date());
}

export default function RestaurantDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const cart = useCartStore();
  const addBtn = useRef<HTMLButtonElement>(null);

  const [date, setDate] = useState(addDays(todayISO(), 1));
  const [time, setTime] = useState<string | null>(null);
  const [guests, setGuests] = useState(2);
  const [request, setRequest] = useState('');
  const [menu, setMenu] = useState<Record<string, number>>({});
  const [busy, setBusy] = useState(false);

  const data = useLive(async () => {
    const r = await db.restaurants.where('slug').equals(slug ?? '').first();
    if (!r) return null;
    const [categories, items, capacity] = await Promise.all([
      db.menuCategories.where('restaurantId').equals(r.id).toArray(),
      db.menuItems.where('restaurantId').equals(r.id).toArray(),
      restaurantCapacity(r.id),
    ]);
    return { r, categories: categories.sort((a, b) => a.sortOrder - b.sortOrder), items, capacity };
  }, [slug]);

  usePageTitle(data?.r.name);

  const today = todayISO();
  const dateError = !date ? 'Vui lòng chọn ngày.' : date < today ? 'Không thể đặt bàn cho ngày trong quá khứ.' : date > addDays(today, 90) ? 'Chỉ nhận đặt bàn trong vòng 90 ngày tới.' : null;

  const slots = useLive(async () => {
    if (!data || dateError) return [] as { time: string; remaining: number; past: boolean }[];
    const now = nowHHmm();
    const list = slotsFor(data.r);
    const out: { time: string; remaining: number; past: boolean }[] = [];
    for (const s of list) out.push({ time: s, remaining: Math.max(0, data.capacity - (await restaurantSlotLoad(data.r.id, date, s))), past: date === today && s <= now });
    return out;
  }, [data?.r.id, data?.capacity, date, dateError]);

  const menuTotal = useMemo(() => (data ? Object.entries(menu).reduce((s, [id, q]) => s + (data.items.find((m) => m.id === id)?.price ?? 0) * q, 0) : 0), [data, menu]);

  if (data === undefined) return <div className="container-x space-y-4 py-32"><Skeleton className="h-[420px]" /><Skeleton className="h-10 w-1/2" /></div>;
  if (data === null) return <div className="container-x py-32"><EmptyState title="Không tìm thấy nhà hàng" action={<Button asChild><Link to="/restaurants">Quay lại danh sách</Link></Button>} /></div>;

  const { r, categories, items } = data;
  const unavailable = r.status !== 'active' || r.moderation !== 'approved';
  const deposit = r.depositPerGuest * guests;
  const selectedSlot = slots?.find((s) => s.time === time);
  const blocking =
    dateError ??
    (!time || !selectedSlot ? 'Vui lòng chọn khung giờ.' : selectedSlot.past ? 'Khung giờ đã qua.' : selectedSlot.remaining < guests ? `Khung giờ ${time} chỉ còn ${selectedSlot.remaining} chỗ.` : null);

  const buildItem = (): Omit<RestaurantCartItem, 'id'> => ({
    kind: 'restaurant',
    restaurantId: r.id,
    date,
    time: time!,
    guests,
    menu: Object.entries(menu)
      .filter(([, q]) => q > 0)
      .map(([menuItemId, quantity]) => ({ menuItemId, quantity })),
    specialRequest: request.trim() || undefined,
  });

  const check = async (): Promise<Omit<RestaurantCartItem, 'id'> | null> => {
    if (blocking) {
      toast.error(blocking);
      return null;
    }
    const item = buildItem();
    try {
      await validateCartItem({ ...item, id: 'check' });
      return item;
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Không thể đặt bàn.');
      return null;
    }
  };

  const bookNow = async () => {
    setBusy(true);
    const item = await check();
    setBusy(false);
    if (!item) return;
    cart.setDirect(item);
    navigate('/checkout?direct=1');
  };
  const addToCart = async () => {
    setBusy(true);
    const item = await check();
    setBusy(false);
    if (!item) return;
    cart.add(item);
    flyToCart(addBtn.current);
    toast.success('Đã thêm đặt bàn vào giỏ hàng', { action: { label: 'Xem giỏ', onClick: () => navigate('/cart') } });
  };

  const point: MapPoint = { id: r.id, kind: 'restaurant', title: r.name, subtitle: r.cuisine, location: r.location, link: `/restaurants/${r.slug}` };
  const gallery = [r.cover, ...items.slice(0, 4).map((m) => m.image)];

  return (
    <div className="pt-24 pb-28 lg:pb-12">
      <div className="container-x">
        <Link to="/restaurants" className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-ocean hover:underline">
          <ChevronLeft className="size-4" /> Danh sách nhà hàng
        </Link>
        <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap gap-2">
              <Badge tone="sand">{r.cuisine}</Badge>
              <DemoBadge />
              {r.featured && <Badge tone="primary">Nổi bật</Badge>}
            </div>
            <h1 className="mt-3 font-serif text-4xl font-semibold text-ocean-deep sm:text-5xl">{r.name}</h1>
            <p className="mt-2 flex flex-wrap items-center gap-3 text-sm text-muted">
              <span className="inline-flex items-center gap-1"><MapPin className="size-4" /> {r.address}</span>
              <span className="inline-flex items-center gap-1"><Clock className="size-4" /> {r.openTime} – {r.closeTime}</span>
              <RatingStars value={r.ratingAvg} count={r.ratingCount} />
            </p>
          </div>
          <FavoriteButton kind="restaurant" refId={r.id} className="border border-line" />
        </div>
        <Gallery images={gallery} />
        {unavailable && <p className="mt-4 rounded-2xl bg-amber-50 p-4 text-sm text-amber-800">Nhà hàng hiện tạm ngừng nhận đặt bàn.</p>}
      </div>

      <div className="container-x mt-10 grid gap-10 lg:grid-cols-[1fr_380px]">
        <div className="min-w-0 space-y-12">
          <section>
            <h2 className="text-2xl font-bold text-ocean-deep">Giới thiệu</h2>
            <p className="mt-3 leading-8 text-ink/80">{r.description}</p>
            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              <Card className="p-4 text-sm"><p className="flex items-center gap-2 font-semibold"><Clock className="size-4 text-ocean" /> Giờ mở cửa</p><p className="mt-1 text-muted">{r.openTime} – {r.closeTime} hằng ngày</p></Card>
              <Card className="p-4 text-sm"><p className="flex items-center gap-2 font-semibold"><Wallet className="size-4 text-ocean" /> Mức giá</p><p className="mt-1 text-muted">{formatVND(r.priceFrom)} – {formatVND(r.priceTo)} / người</p></Card>
              <Card className="p-4 text-sm"><p className="flex items-center gap-2 font-semibold"><Phone className="size-4 text-ocean" /> Liên hệ</p><p className="mt-1 text-muted">{r.phone}</p></Card>
            </div>
          </section>

          <section aria-labelledby="menu">
            <h2 id="menu" className="text-2xl font-bold text-ocean-deep">Thực đơn</h2>
            <p className="mt-1 text-sm text-muted">Bạn có thể đặt món trước (không bắt buộc). Giá và món ăn mang tính minh hoạ.</p>
            {categories
              .filter((c) => items.some((m) => m.categoryId === c.id))
              .map((c) => (
                <div key={c.id} className="mt-6">
                  <h3 className="mb-3 text-sm font-bold tracking-wide text-muted uppercase">{c.name}</h3>
                  <ul className="grid gap-3 sm:grid-cols-2">
                    {items
                      .filter((m) => m.categoryId === c.id)
                      .map((m) => (
                        <li key={m.id} className={cn('flex gap-3 rounded-2xl border bg-white p-3', m.soldOut ? 'border-line opacity-60' : menu[m.id] ? 'border-turquoise' : 'border-line')}>
                          <SceneImage image={m.image} className="size-20 shrink-0 rounded-xl" />
                          <div className="min-w-0 flex-1">
                            <p className="font-semibold">
                              {m.name} {m.isLocalSpecialty && <Badge tone="teal">Đặc sản</Badge>}
                            </p>
                            <p className="line-clamp-2 text-xs text-muted">{m.description}</p>
                            <p className="mt-1 text-sm font-bold text-ocean">
                              {formatVND(m.price)} <span className="font-normal text-muted">/ {m.unit}</span>
                            </p>
                            {m.soldOut ? (
                              <Badge tone="danger" className="mt-1">Hết món</Badge>
                            ) : (
                              <div className="mt-1">
                                <Stepper label="Đặt trước" value={menu[m.id] ?? 0} min={0} max={20} onChange={(v) => setMenu((s) => ({ ...s, [m.id]: v }))} />
                              </div>
                            )}
                          </div>
                        </li>
                      ))}
                  </ul>
                </div>
              ))}
            {items.length === 0 && <p className="mt-4 text-sm text-muted">Nhà hàng chưa cập nhật thực đơn.</p>}
          </section>

          <section aria-labelledby="loc">
            <h2 id="loc" className="mb-4 text-2xl font-bold text-ocean-deep">Vị trí</h2>
            <Suspense fallback={<Skeleton className="h-80" />}>
              <MapView points={[point]} height={320} cluster={false} />
            </Suspense>
          </section>

          <section aria-labelledby="rev">
            <h2 id="rev" className="mb-4 text-2xl font-bold text-ocean-deep">Đánh giá</h2>
            <ReviewsList serviceId={r.id} />
          </section>
        </div>

        <aside id="book-table">
          <Card className="space-y-5 p-5 lg:sticky lg:top-24">
            <p className="flex items-center gap-2 text-lg font-bold text-ocean-deep"><UtensilsCrossed className="size-5 text-ocean" /> Đặt bàn</p>
            <label className="block text-sm font-semibold">
              Ngày
              <input type="date" min={today} max={addDays(today, 90)} value={date} onChange={(e) => { setDate(e.target.value); setTime(null); }} className="mt-1.5 h-11 w-full rounded-xl border border-line px-3" />
            </label>
            {dateError && <p role="alert" className="text-sm text-red-600">{dateError}</p>}
            <div>
              <p className="mb-2 text-sm font-semibold">Khung giờ</p>
              {!slots ? (
                <Skeleton className="h-20" />
              ) : slots.length === 0 ? (
                <p className="text-sm text-muted">Không có khung giờ phù hợp.</p>
              ) : (
                <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Khung giờ">
                  {slots.map((s) => {
                    const disabled = s.past || s.remaining < 1;
                    return (
                      <button
                        key={s.time}
                        role="radio"
                        aria-checked={time === s.time}
                        disabled={disabled || unavailable}
                        onClick={() => setTime(s.time)}
                        className={cn(
                          'rounded-xl border px-2 py-2 text-sm transition',
                          disabled ? 'cursor-not-allowed border-transparent bg-slate-100 text-slate-400 line-through' : time === s.time ? 'border-ocean bg-ocean text-white' : 'border-line hover:border-ocean',
                        )}
                      >
                        <span className="block font-semibold">{s.time}</span>
                        <span className="block text-[10px] opacity-80">{s.past ? 'Đã qua' : s.remaining < 1 ? 'Kín chỗ' : `${s.remaining} chỗ`}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
            <Stepper label="Số khách" value={guests} min={1} max={30} onChange={setGuests} />
            <label className="block text-sm font-semibold">
              Yêu cầu đặc biệt
              <Textarea rows={2} maxLength={300} value={request} onChange={(e) => setRequest(e.target.value)} placeholder="VD: bàn gần biển, ghế trẻ em…" className="mt-1.5" />
            </label>
            <div className="space-y-1 rounded-2xl bg-slate-50 p-4 text-sm">
              <p className="flex justify-between"><span className="text-muted">Món đặt trước</span><span className="font-semibold tabular-nums">{formatVND(menuTotal)}</span></p>
              <p className="flex justify-between"><span className="text-muted">Cọc tối thiểu ({formatVND(r.depositPerGuest)}/khách)</span><span className="font-semibold tabular-nums">{formatVND(deposit)}</span></p>
              <p className="pt-1 text-xs text-muted">
                {r.depositPerGuest ? 'Số tiền thanh toán trước = giá trị lớn hơn giữa món đặt trước và tiền cọc; được trừ vào hoá đơn tại nhà hàng.' : 'Nhà hàng không yêu cầu đặt cọc.'}
              </p>
            </div>
            {!dateError && time && <p className="text-sm text-muted">{formatDate(date)} · {time} · {guests} khách</p>}
            <div className="grid gap-2">
              <Button size="lg" onClick={bookNow} disabled={unavailable} loading={busy}>Đặt bàn ngay</Button>
              <Button ref={addBtn} variant="outline" onClick={addToCart} disabled={unavailable || busy}><ShoppingBag /> Thêm vào giỏ</Button>
            </div>
            <p className="flex items-center gap-1.5 text-xs text-muted"><ShieldCheck className="size-3.5" /> Thanh toán mô phỏng · không phát sinh giao dịch thật</p>
          </Card>
        </aside>
      </div>

      <div className="no-print fixed inset-x-0 bottom-[60px] z-30 border-t border-line bg-white/95 p-3 backdrop-blur-xl lg:hidden">
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs text-muted">{time ? `${formatDate(date)} · ${time} · ${guests} khách` : 'Chọn ngày & khung giờ'}</p>
            <p className="text-lg font-bold text-ocean">{formatVND(Math.max(menuTotal, deposit))}</p>
          </div>
          <Button variant="outline" size="icon" onClick={addToCart} aria-label="Thêm vào giỏ" disabled={unavailable || busy}><ShoppingBag /></Button>
          <Button onClick={() => (time ? bookNow() : document.getElementById('book-table')?.scrollIntoView({ behavior: 'smooth' }))} disabled={unavailable}>Đặt bàn</Button>
        </div>
      </div>
    </div>
  );
}
