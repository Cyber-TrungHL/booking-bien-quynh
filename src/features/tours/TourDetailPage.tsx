import { lazy, Suspense, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { CalendarX2, Check, ChevronLeft, Clock, Flag, MapPin, ShieldCheck, ShoppingBag, UserRound, Users, X } from 'lucide-react';
import { Gallery } from '@/components/media/Gallery';
import { FavoriteButton, RatingStars, TourCard } from '@/components/booking/ServiceCards';
import { ReviewsList } from '@/components/booking/ReviewsList';
import { PriceSummary } from '@/components/booking/PriceSummary';
import { Button } from '@/components/ui/button';
import { Badge, Card, DemoBadge, EmptyState, Skeleton } from '@/components/ui/primitives';
import { Stepper } from '@/components/ui/form';
import { useLive, useSettings } from '@/hooks/useData';
import { db } from '@/database/db';
import { useCartStore } from '@/stores/cartStore';
import { tourScheduleAvailability } from '@/services/inventoryService';
import { quoteCartItem, validateCartItem } from '@/services/bookingService';
import { flyToCart } from '@/components/animations/celebrate';
import { usePageTitle } from '@/app/SeoManager';
import { CANCELLATION_LABEL, EXPERIENCE_CATEGORY_LABEL } from '@/constants/labels';
import { formatDate, todayISO, weekdayShort } from '@/utils/date';
import { cn, formatVND } from '@/utils/format';
import type { TourCartItem } from '@/types/cart';
import type { ImageRef, SceneKind } from '@/types/models';
import type { MapPoint } from '@/components/maps/MapView';

const MapView = lazy(() => import('@/components/maps/MapView'));

const EXTRA_SCENES: SceneKind[] = ['beach', 'boats', 'sunrise', 'village'];

function nowHHmm(): string {
  return new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date());
}

export default function TourDetailPage() {
  const { slug } = useParams();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const settings = useSettings();
  const cart = useCartStore();
  const addBtn = useRef<HTMLButtonElement>(null);
  const isExpRoute = pathname.startsWith('/experiences');

  const [scheduleId, setScheduleId] = useState<string | null>(null);
  const [adults, setAdults] = useState(2);
  const [children, setChildren] = useState(0);
  const [busy, setBusy] = useState(false);

  const data = useLive(async () => {
    const t = await db.tours.where('slug').equals(slug ?? '').first();
    if (!t) return null;
    const similar = await db.tours.filter((x) => x.id !== t.id && x.status === 'active' && x.moderation === 'approved' && (x.category === t.category || x.kind === t.kind)).limit(3).toArray();
    return { t, similar };
  }, [slug]);

  const today = todayISO();
  const schedules = useLive(async () => (data ? tourScheduleAvailability(data.t, today, 30) : []), [data?.t.id, today]);

  usePageTitle(data?.t.name);

  const selected = schedules?.find((s) => s.schedule.id === scheduleId);
  const quote = useLive(async () => {
    if (!data || !selected) return null;
    try {
      return await quoteCartItem({ id: 'preview', kind: 'tour', tourId: data.t.id, scheduleId: selected.schedule.id, adults, children }, settings);
    } catch {
      return null;
    }
  }, [data?.t.id, selected?.schedule.id, adults, children, settings]);

  if (data === undefined) return <div className="container-x space-y-4 py-32"><Skeleton className="h-[420px]" /><Skeleton className="h-10 w-1/2" /></div>;
  if (data === null)
    return (
      <div className="container-x py-32">
        <EmptyState title="Không tìm thấy tour / trải nghiệm" action={<Button asChild><Link to={isExpRoute ? '/experiences' : '/tours'}>Quay lại danh sách</Link></Button>} />
      </div>
    );

  const { t, similar } = data;
  const listPath = t.kind === 'tour' ? '/tours' : '/experiences';
  const unavailable = t.status !== 'active' || t.moderation !== 'approved';
  const now = nowHHmm();
  const isPast = (date: string, time: string) => date < today || (date === today && time <= now);
  const guests = adults + children;

  const blocking = !selected
    ? 'Vui lòng chọn lịch khởi hành.'
    : isPast(selected.schedule.date, selected.schedule.startTime)
      ? 'Lịch khởi hành đã qua.'
      : guests > selected.remaining
        ? `Lịch này chỉ còn ${selected.remaining} chỗ.`
        : guests > t.maxGuests
          ? `Tối đa ${t.maxGuests} khách mỗi lượt đặt.`
          : null;

  const check = async (): Promise<Omit<TourCartItem, 'id'> | null> => {
    if (blocking) {
      toast.error(blocking);
      return null;
    }
    const item: Omit<TourCartItem, 'id'> = { kind: 'tour', tourId: t.id, scheduleId: selected!.schedule.id, adults, children };
    try {
      await validateCartItem({ ...item, id: 'check' });
      return item;
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Không thể đặt tour.');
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
    toast.success('Đã thêm vào giỏ hàng', { action: { label: 'Xem giỏ', onClick: () => navigate('/cart') } });
  };

  const gallery: ImageRef[] = [t.cover, ...EXTRA_SCENES.map((scene, i) => ({ scene, seed: t.cover.seed + 17 * (i + 1), alt: `${t.name} – ảnh minh hoạ ${i + 2}` }))];
  const point: MapPoint = { id: t.id, kind: 'tour', title: t.name, subtitle: `Điểm hẹn: ${t.meetingPoint}`, location: t.location, link: `${listPath}/${t.slug}` };
  const startTime = selected?.schedule.startTime ?? schedules?.[0]?.schedule.startTime ?? '—';
  const itinerary = [
    { icon: MapPin, title: 'Tập trung', desc: `${startTime} tại ${t.meetingPoint}. Hướng dẫn viên kiểm tra danh sách và phổ biến an toàn.` },
    { icon: Flag, title: EXPERIENCE_CATEGORY_LABEL[t.category], desc: t.shortDescription },
    { icon: Clock, title: 'Kết thúc', desc: `Chương trình kéo dài khoảng ${t.durationHours} giờ, kết thúc tại điểm hẹn.` },
  ];
  const cancel = settings.cancellation[t.cancellationPolicy];

  return (
    <div className="pt-24 pb-28 lg:pb-12">
      <div className="container-x">
        <Link to={listPath} className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-ocean hover:underline">
          <ChevronLeft className="size-4" /> {t.kind === 'tour' ? 'Danh sách tour' : 'Danh sách trải nghiệm'}
        </Link>
        <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap gap-2">
              <Badge tone="teal">{EXPERIENCE_CATEGORY_LABEL[t.category]}</Badge>
              <Badge tone="primary">{t.kind === 'tour' ? 'Tour' : 'Trải nghiệm'}</Badge>
              <DemoBadge />
            </div>
            <h1 className="mt-3 font-serif text-4xl font-semibold text-ocean-deep sm:text-5xl">{t.name}</h1>
            <p className="mt-2 flex flex-wrap items-center gap-3 text-sm text-muted">
              <span className="inline-flex items-center gap-1"><Clock className="size-4" /> {t.durationHours} giờ</span>
              <span className="inline-flex items-center gap-1"><Users className="size-4" /> Tối đa {t.maxGuests} khách</span>
              <span className="inline-flex items-center gap-1"><UserRound className="size-4" /> HDV: {t.guideName}</span>
              <RatingStars value={t.ratingAvg} count={t.ratingCount} />
            </p>
          </div>
          <FavoriteButton kind="tour" refId={t.id} className="border border-line" />
        </div>
        <Gallery images={gallery} />
        {unavailable && <p className="mt-4 rounded-2xl bg-amber-50 p-4 text-sm text-amber-800">Chương trình này hiện tạm ngừng nhận đặt.</p>}
      </div>

      <div className="container-x mt-10 grid gap-10 lg:grid-cols-[1fr_380px]">
        <div className="min-w-0 space-y-12">
          <section>
            <h2 className="text-2xl font-bold text-ocean-deep">Giới thiệu</h2>
            <p className="mt-3 leading-8 text-ink/80">{t.description}</p>
          </section>

          <section aria-labelledby="itin">
            <h2 id="itin" className="text-2xl font-bold text-ocean-deep">Lịch trình</h2>
            <ol className="relative mt-5 space-y-6 border-l-2 border-dashed border-aqua pl-8">
              {itinerary.map((s) => (
                <li key={s.title} className="relative">
                  <span className="absolute -left-[45px] grid size-8 place-items-center rounded-full bg-ocean text-white shadow-lift">
                    <s.icon className="size-4" />
                  </span>
                  <p className="font-bold text-ocean-deep">{s.title}</p>
                  <p className="text-sm text-muted">{s.desc}</p>
                </li>
              ))}
            </ol>
          </section>

          <section className="grid gap-4 sm:grid-cols-2">
            <Card className="p-5 text-sm">
              <p className="font-semibold text-ocean-deep">Bao gồm</p>
              <ul className="mt-3 space-y-2">
                {t.includes.map((i) => (
                  <li key={i} className="flex gap-2"><Check className="size-4 shrink-0 text-emerald-600" /> {i}</li>
                ))}
              </ul>
            </Card>
            <Card className="p-5 text-sm">
              <p className="font-semibold text-ocean-deep">Không bao gồm</p>
              <ul className="mt-3 space-y-2 text-muted">
                {['Chi phí cá nhân ngoài chương trình', 'Đồ uống, món gọi thêm', 'Tiền tip cho hướng dẫn viên (tuỳ ý)'].map((i) => (
                  <li key={i} className="flex gap-2"><X className="size-4 shrink-0 text-red-500" /> {i}</li>
                ))}
              </ul>
            </Card>
            <Card className="p-5 text-sm sm:col-span-2">
              <p className="font-semibold text-ocean-deep">Điều kiện tham gia</p>
              <p className="mt-2 text-muted">{t.conditions}</p>
              <p className="mt-4 flex items-center gap-2 font-semibold"><CalendarX2 className="size-4 text-ocean" /> Huỷ: {CANCELLATION_LABEL[t.cancellationPolicy]}</p>
              <p className="mt-1 text-muted">
                {t.cancellationPolicy === 'non_refundable'
                  ? 'Không hoàn tiền khi huỷ.'
                  : `Huỷ miễn phí trước ${cancel.freeBeforeDays} ngày so với ngày khởi hành. Sau thời hạn hoàn ${Math.round(cancel.refundPercentAfter * 100)}%.`}
              </p>
            </Card>
          </section>

          <section aria-labelledby="sched">
            <h2 id="sched" className="text-2xl font-bold text-ocean-deep">Chọn lịch khởi hành</h2>
            {!schedules ? (
              <Skeleton className="mt-4 h-40" />
            ) : schedules.length === 0 ? (
              <p className="mt-4 rounded-2xl bg-slate-50 p-4 text-sm text-muted">Hiện chưa có lịch khởi hành mở trong 30 ngày tới.</p>
            ) : (
              <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4" role="radiogroup" aria-label="Lịch khởi hành">
                {schedules.map(({ schedule: s, remaining }) => {
                  const past = isPast(s.date, s.startTime);
                  const full = remaining < 1;
                  const active = scheduleId === s.id;
                  return (
                    <button
                      key={s.id}
                      role="radio"
                      aria-checked={active}
                      disabled={past || full || unavailable}
                      onClick={() => setScheduleId(s.id)}
                      className={cn(
                        'rounded-2xl border p-3 text-left text-sm transition',
                        past || full ? 'cursor-not-allowed border-transparent bg-slate-100 text-slate-400' : active ? 'border-ocean bg-ocean text-white shadow-lift' : 'border-line bg-white hover:border-ocean',
                      )}
                    >
                      <span className="block font-semibold">{weekdayShort(s.date)} {formatDate(s.date)}</span>
                      <span className="block text-xs opacity-80">{s.startTime} · HDV {s.guideName}</span>
                      <span className={cn('mt-1 block text-xs font-semibold', active ? 'text-white' : past || full ? '' : remaining <= 3 ? 'text-amber-600' : 'text-emerald-600')}>
                        {past ? 'Đã qua giờ' : full ? 'Hết chỗ' : `Còn ${remaining} chỗ`}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          <section aria-labelledby="loc">
            <h2 id="loc" className="mb-4 text-2xl font-bold text-ocean-deep">Điểm hẹn</h2>
            <Suspense fallback={<Skeleton className="h-80" />}>
              <MapView points={[point]} height={320} cluster={false} />
            </Suspense>
          </section>

          <section aria-labelledby="rev">
            <h2 id="rev" className="mb-4 text-2xl font-bold text-ocean-deep">Đánh giá</h2>
            <ReviewsList serviceId={t.id} />
          </section>
        </div>

        <aside>
          <Card className="space-y-4 p-5 lg:sticky lg:top-24">
            <div>
              <p className="text-xs text-muted">Giá từ</p>
              <p className="text-2xl font-bold text-ocean">{formatVND(t.priceAdult)} <span className="text-sm font-normal text-muted">/ người lớn</span></p>
              <p className="text-xs text-muted">Trẻ em {formatVND(t.priceChild)}</p>
            </div>
            <p className="text-sm">
              {selected ? (
                <>Khởi hành <strong>{formatDate(selected.schedule.date)} · {selected.schedule.startTime}</strong></>
              ) : (
                <span className="text-muted">Chưa chọn lịch khởi hành</span>
              )}
            </p>
            <Stepper label="Người lớn" value={adults} min={1} max={Math.max(1, Math.min(t.maxGuests, selected?.remaining ?? t.maxGuests) - children)} onChange={setAdults} />
            <Stepper label="Trẻ em" value={children} min={0} max={Math.max(0, Math.min(t.maxGuests, selected?.remaining ?? t.maxGuests) - adults)} onChange={setChildren} />
            {quote ? (
              <div className="border-t border-line pt-4">
                <PriceSummary price={quote.breakdown} />
              </div>
            ) : (
              <p className="text-sm text-muted">Tạm tính: {formatVND(adults * t.priceAdult + children * t.priceChild)} (chưa gồm phí & thuế)</p>
            )}
            {blocking && selected && <p role="alert" className="text-sm text-red-600">{blocking}</p>}
            <div className="grid gap-2">
              <Button size="lg" onClick={bookNow} disabled={unavailable} loading={busy}>Đặt ngay</Button>
              <Button ref={addBtn} variant="outline" onClick={addToCart} disabled={unavailable || busy}><ShoppingBag /> Thêm vào giỏ</Button>
            </div>
            <p className="flex items-center gap-1.5 text-xs text-muted"><ShieldCheck className="size-3.5" /> Thanh toán mô phỏng · không phát sinh giao dịch thật</p>
          </Card>
        </aside>
      </div>

      {similar.length > 0 && (
        <section className="container-x mt-16">
          <h2 className="mb-6 text-2xl font-bold text-ocean-deep">Có thể bạn cũng thích</h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {similar.map((s) => <TourCard key={s.id} t={s} />)}
          </div>
        </section>
      )}

      <div className="no-print fixed inset-x-0 bottom-[60px] z-30 border-t border-line bg-white/95 p-3 backdrop-blur-xl lg:hidden">
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs text-muted">{selected ? `${formatDate(selected.schedule.date)} · ${guests} khách` : 'Chọn lịch khởi hành'}</p>
            <p className="text-lg font-bold text-ocean">{formatVND(quote?.breakdown.total ?? adults * t.priceAdult + children * t.priceChild)}</p>
          </div>
          <Button variant="outline" size="icon" onClick={addToCart} aria-label="Thêm vào giỏ" disabled={unavailable || busy}><ShoppingBag /></Button>
          <Button onClick={() => (selected ? bookNow() : document.getElementById('sched')?.scrollIntoView({ behavior: 'smooth' }))} disabled={unavailable}>Đặt ngay</Button>
        </div>
      </div>
    </div>
  );
}
