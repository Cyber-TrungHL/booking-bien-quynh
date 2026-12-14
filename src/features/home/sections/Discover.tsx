import { useState, lazy, Suspense, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Swiper, SwiperSlide } from 'swiper/react';
import { FreeMode, Autoplay, A11y } from 'swiper/modules';
import 'swiper/css';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowRight, Clock, MapPinned, Sunrise, Moon, Sun } from 'lucide-react';
import { RestaurantCard, TourCard, SectionHeading } from '@/components/booking/ServiceCards';
import { SceneImage } from '@/components/media/SceneImage';
import { Button } from '@/components/ui/button';
import { Badge, Skeleton } from '@/components/ui/primitives';
import { Reveal } from '@/components/animations/Effects';
import { useLive } from '@/hooks/useData';
import { useIsDesktop, useReducedMotion } from '@/hooks/useMotion';
import { db } from '@/database/db';
import { EXPERIENCE_CATEGORY_LABEL } from '@/constants/labels';
import { cn, formatVND } from '@/utils/format';
import type { ExperienceCategory, MenuItem } from '@/types/models';
import type { MapPoint } from '@/components/maps/MapView';

const MapView = lazy(() => import('@/components/maps/MapView'));

/** 7. Hải sản & ẩm thực – Swiper nhà hàng + danh sách đặc sản Hover Image Reveal */
export function Cuisine() {
  const restaurants = useLive(() => db.restaurants.filter((r) => r.status === 'active' && r.moderation === 'approved').toArray(), []);
  const specialties = useLive(async () => {
    const items = await db.menuItems.filter((m) => m.isLocalSpecialty && !m.soldOut).toArray();
    const seen = new Set<string>();
    return items.filter((m) => (seen.has(m.name) ? false : (seen.add(m.name), true))).slice(0, 6);
  }, []);
  const [hover, setHover] = useState<MenuItem | null>(null);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const desktop = useIsDesktop();
  const reduced = useReducedMotion();

  return (
    <section className="py-24" aria-labelledby="food-title">
      <div className="container-x">
        <SectionHeading
          eyebrow="Hải sản & ẩm thực địa phương"
          title={<span id="food-title">Vị mặn mòi của biển, vị ấm áp của quê</span>}
          action={
            <Button asChild variant="outline">
              <Link to="/restaurants">
                Đặt bàn <ArrowRight />
              </Link>
            </Button>
          }
        />
      </div>
      <div className="container-x">
        {restaurants ? (
          <Swiper modules={[FreeMode, Autoplay, A11y]} freeMode spaceBetween={20} slidesPerView={1.15} autoplay={reduced ? false : { delay: 3800, disableOnInteraction: true, pauseOnMouseEnter: true }} breakpoints={{ 640: { slidesPerView: 2.2 }, 1024: { slidesPerView: 3.3 } }} className="!overflow-visible">
            {restaurants.filter((r) => r.featured).concat(restaurants.filter((r) => !r.featured)).slice(0, 9).map((r) => (
              <SwiperSlide key={r.id} className="!h-auto">
                <RestaurantCard r={r} />
              </SwiperSlide>
            ))}
          </Swiper>
        ) : (
          <div className="grid gap-5 sm:grid-cols-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="aspect-[4/5]" />)}</div>
        )}
      </div>
      <div className="container-x mt-20 grid gap-10 lg:grid-cols-[1fr_1.4fr]">
        <div>
          <p className="eyebrow text-ocean">Đặc sản nên thử</p>
          <h3 className="mt-3 font-serif text-3xl text-ocean-deep">Thực đơn của biển</h3>
          <p className="mt-3 text-muted">Di chuột qua từng món để xem ảnh minh hoạ. Giá tham khảo từ thực đơn demo của các nhà hàng trên nền tảng.</p>
        </div>
        <ul
          className="relative divide-y divide-line border-y border-line"
          onPointerMove={(e) => setPos({ x: e.clientX, y: e.clientY })}
          onPointerLeave={() => setHover(null)}
        >
          {(specialties ?? []).map((m, i) => (
            <li key={m.id} onPointerEnter={() => setHover(m)}>
              <Link to="/restaurants" className="group flex items-center justify-between gap-4 py-5" data-cursor="hover">
                <span className="flex items-center gap-4">
                  <span className="font-mono text-xs text-muted">0{i + 1}</span>
                  <span className="text-xl font-semibold text-ocean-deep transition-transform duration-500 group-hover:translate-x-2 sm:text-2xl">{m.name}</span>
                </span>
                <span className="shrink-0 text-sm font-semibold text-ocean">{formatVND(m.price)}<span className="text-muted">/{m.unit}</span></span>
              </Link>
            </li>
          ))}
          <AnimatePresence>
            {desktop && !reduced && hover && (
              <motion.div
                key={hover.id}
                className="pointer-events-none fixed z-40 h-48 w-64 overflow-hidden rounded-2xl shadow-lift"
                style={{ left: pos.x + 24, top: pos.y - 96 }}
                initial={{ opacity: 0, scale: 0.85, rotate: -4 }}
                animate={{ opacity: 1, scale: 1, rotate: 0 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ duration: 0.3 }}
              >
                <SceneImage image={hover.image} className="size-full" label />
              </motion.div>
            )}
          </AnimatePresence>
        </ul>
      </div>
    </section>
  );
}

const CATS: ExperienceCategory[] = ['sunrise', 'fishing_village', 'fishing_with_locals', 'angling', 'camping', 'bbq', 'photography', 'swimming'];

/** 8. Trải nghiệm biển */
export function Experiences() {
  const [cat, setCat] = useState<ExperienceCategory | 'all'>('all');
  const tours = useLive(() => db.tours.filter((t) => t.kind === 'experience' && t.status === 'active' && t.moderation === 'approved').toArray(), []);
  const list = (tours ?? []).filter((t) => cat === 'all' || t.category === cat).slice(0, 6);
  return (
    <section className="bg-gradient-to-b from-pearl to-aqua/20 py-24" aria-labelledby="exp-title">
      <div className="container-x">
        <SectionHeading eyebrow="Trải nghiệm biển" title={<span id="exp-title">Sống chậm cùng nhịp sóng</span>} description="Danh mục trải nghiệm DEMO – không khẳng định dịch vụ đang được cung cấp thực tế tại địa phương." />
        <div className="no-scrollbar -mx-4 mb-8 flex gap-2 overflow-x-auto px-4" role="tablist" aria-label="Lọc trải nghiệm">
          {(['all', ...CATS] as const).map((c) => (
            <button
              key={c}
              role="tab"
              aria-selected={cat === c}
              onClick={() => setCat(c)}
              className={cn('relative shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition', cat === c ? 'text-white' : 'bg-white text-ink/70 hover:text-ocean')}
            >
              {cat === c && <motion.span layoutId="exp-pill" className="absolute inset-0 rounded-full bg-ocean" transition={{ type: 'spring', damping: 26, stiffness: 300 }} />}
              <span className="relative">{c === 'all' ? 'Tất cả' : EXPERIENCE_CATEGORY_LABEL[c]}</span>
            </button>
          ))}
        </div>
        <motion.div layout className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <AnimatePresence mode="popLayout">
            {list.map((t) => (
              <motion.div key={t.id} layout initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.94 }} transition={{ duration: 0.35 }}>
                <TourCard t={t} />
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
        {list.length === 0 && <p className="py-10 text-center text-muted">Chưa có trải nghiệm trong nhóm này.</p>}
        <div className="mt-10 text-center">
          <Button asChild variant="outline">
            <Link to="/experiences">Tất cả trải nghiệm</Link>
          </Button>
        </div>
      </div>
    </section>
  );
}

/** 9. Tour du lịch */
export function Tours() {
  const tours = useLive(() => db.tours.filter((t) => t.kind === 'tour' && t.status === 'active' && t.moderation === 'approved').toArray(), []);
  return (
    <section className="container-x py-24" aria-labelledby="tour-title">
      <SectionHeading
        eyebrow="Tour du lịch"
        title={<span id="tour-title">Hành trình có người dẫn đường</span>}
        action={
          <Button asChild variant="outline">
            <Link to="/tours">
              Xem tour <ArrowRight />
            </Link>
          </Button>
        }
      />
      <div className="grid gap-6 md:grid-cols-3">
        {(tours ?? []).slice(0, 3).map((t, i) => (
          <Reveal key={t.id} delay={i * 0.08}>
            <TourCard t={t} />
          </Reveal>
        ))}
      </div>
    </section>
  );
}

const PLANS = [
  { id: '1d', title: '1 ngày', icon: Sun, scene: 'beach' as const, steps: ['05:00 Đón bình minh', '07:00 Ăn sáng cháo hàu', '09:00 Tắm biển', '12:00 Hải sản trưa', '16:00 Dạo làng chài'] },
  { id: '2d1n', title: '2 ngày 1 đêm', icon: Sunrise, scene: 'sunrise' as const, steps: ['Ngày 1: Nhận phòng, tắm biển, BBQ tối', 'Ngày 2: Bình minh, chợ cá, food tour, trả phòng'] },
  { id: '3d2n', title: '3 ngày 2 đêm', icon: Moon, scene: 'night' as const, steps: ['Ngày 1: Nghỉ dưỡng & hoàng hôn', 'Ngày 2: Một ngày làm ngư dân', 'Ngày 3: Khám phá địa phương, mua đặc sản'] },
];

/** 10. Gợi ý lịch trình – Sticky storytelling */
export function Itineraries() {
  const [active, setActive] = useState(0);
  return (
    <section className="bg-gradient-to-br from-[#e0f7ff] via-white to-sand/50 py-24" aria-labelledby="plan-title">
      <div className="container-x grid gap-12 lg:grid-cols-2">
        <div className="lg:sticky lg:top-24 lg:h-[70svh]">
          <SectionHeading eyebrow="Gợi ý lịch trình" title={<span id="plan-title">Chọn nhịp chuyến đi của bạn</span>} description="Bắt đầu từ lịch trình mẫu, kéo thả để tuỳ chỉnh và ước tính chi phí trong Trip Planner." />
          <div className="relative hidden aspect-[4/3] overflow-hidden rounded-[28px] lg:block">
            <AnimatePresence mode="wait">
              <motion.div key={active} className="absolute inset-0" initial={{ opacity: 0, scale: 1.08 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.7 }}>
                <SceneImage scene={PLANS[active].scene} seed={60 + active} className="size-full" label />
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
        <ol className="space-y-6">
          {PLANS.map((p, i) => (
            <motion.li key={p.id} onViewportEnter={() => setActive(i)} viewport={{ amount: 0.6 }} className={cn('rounded-[28px] border p-7 transition-colors duration-500', active === i ? 'border-turquoise/60 bg-white shadow-lift' : 'border-line bg-white/60')}>
              <div className="flex items-center gap-3">
                <span className="grid size-12 place-items-center rounded-2xl bg-turquoise/15 text-ocean">
                  <p.icon />
                </span>
                <h3 className="font-serif text-3xl text-ocean-deep">{p.title}</h3>
              </div>
              <ul className="mt-5 space-y-3">
                {p.steps.map((s) => (
                  <li key={s} className="flex gap-3 text-ink/75">
                    <Clock className="mt-0.5 size-4 shrink-0 text-ocean" /> {s}
                  </li>
                ))}
              </ul>
              <Button asChild className="mt-6">
                <Link to={`/trip-planner?template=${p.id}`}>Dùng lịch trình này</Link>
              </Button>
            </motion.li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/** 11. Bản đồ khám phá (lazy load Leaflet) */
export function MapTeaser() {
  const points = useLive(async () => {
    const [props, rests, tours, dests] = await Promise.all([db.properties.toArray(), db.restaurants.toArray(), db.tours.toArray(), db.destinations.toArray()]);
    const pts: MapPoint[] = [
      ...props.filter((p) => p.moderation === 'approved' && p.status === 'active').map((p) => ({ id: p.id, kind: 'stay' as const, title: p.name, subtitle: p.area, location: p.location, link: `/stays/${p.slug}` })),
      ...rests.filter((r) => r.moderation === 'approved' && r.status === 'active').map((r) => ({ id: r.id, kind: 'restaurant' as const, title: r.name, subtitle: r.cuisine, location: r.location, link: `/restaurants/${r.slug}` })),
      ...tours.filter((t) => t.moderation === 'approved' && t.status === 'active').map((t) => ({ id: t.id, kind: 'tour' as const, title: t.name, location: t.location, link: `/${t.kind === 'tour' ? 'tours' : 'experiences'}/${t.slug}` })),
      ...dests.map((d) => ({ id: d.id, kind: 'destination' as const, title: d.name, location: d.location, link: `/destinations/${d.slug}` })),
    ];
    return pts;
  }, []);
  const memo = useMemo(() => points ?? [], [points]);
  return (
    <section className="container-x py-24" aria-labelledby="map-title">
      <SectionHeading
        eyebrow="Bản đồ khám phá"
        title={<span id="map-title">Mọi điểm đến trong tầm tay</span>}
        action={
          <Button asChild>
            <Link to="/map">
              <MapPinned /> Mở bản đồ lớn
            </Link>
          </Button>
        }
      />
      <Suspense fallback={<Skeleton className="h-[460px] w-full rounded-3xl" />}>
        <MapView points={memo} height={460} />
      </Suspense>
      <div className="mt-4 flex flex-wrap gap-2 text-xs">
        <Badge tone="primary">🏨 Lưu trú</Badge>
        <Badge tone="warning">🦀 Nhà hàng</Badge>
        <Badge tone="success">🚣 Trải nghiệm</Badge>
        <Badge>🌅 Điểm tham quan</Badge>
      </div>
    </section>
  );
}
