import { useRef } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { ArrowRight, ArrowUpRight, BedDouble, Compass, Map as MapIcon, Route, Sailboat, UtensilsCrossed } from 'lucide-react';
import { SceneImage } from '@/components/media/SceneImage';
import { DestinationCard, SectionHeading } from '@/components/booking/ServiceCards';
import { FloatingParticles, Magnetic, OceanWaves, Reveal, TextReveal, TiltCard } from '@/components/animations/Effects';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/primitives';
import { useLive } from '@/hooks/useData';
import { useReducedMotion } from '@/hooks/useMotion';
import { db } from '@/database/db';
import { usePageTitle } from '@/app/SeoManager';
import type { SceneKind } from '@/types/models';

gsap.registerPlugin(ScrollTrigger);

const PILLARS: { to: string; title: string; text: string; icon: typeof MapIcon; scene: SceneKind; seed: number }[] = [
  { to: '/destinations', title: 'Điểm đến', text: 'Bãi tắm, làng chài, điểm ngắm bình minh và hoàng hôn.', icon: Compass, scene: 'aerial', seed: 41 },
  { to: '/stays', title: 'Lưu trú', text: 'Khách sạn, homestay, resort, villa sát biển.', icon: BedDouble, scene: 'room', seed: 42 },
  { to: '/restaurants', title: 'Nhà hàng', text: 'Hải sản tươi và món ăn dân dã xứ Nghệ.', icon: UtensilsCrossed, scene: 'seafood', seed: 43 },
  { to: '/experiences', title: 'Trải nghiệm', text: 'Đi thuyền, câu cá, cắm trại, BBQ bãi biển.', icon: Sailboat, scene: 'boats', seed: 44 },
  { to: '/map', title: 'Bản đồ', text: 'Xem tất cả dịch vụ và điểm đến trên một bản đồ.', icon: MapIcon, scene: 'lagoon', seed: 45 },
  { to: '/trip-planner', title: 'Lập lịch trình', text: 'Kéo thả hoạt động, ước tính chi phí chuyến đi.', icon: Route, scene: 'sunset', seed: 46 },
];

const MOMENTS: { time: string; title: string; scene: SceneKind; seed: number }[] = [
  { time: '05:00', title: 'Đón bình minh trên mặt biển', scene: 'sunrise', seed: 51 },
  { time: '06:30', title: 'Phiên chợ cá buổi sớm', scene: 'market', seed: 52 },
  { time: '10:00', title: 'Tắm biển & dạo bãi cát', scene: 'beach', seed: 53 },
  { time: '12:00', title: 'Bữa trưa hải sản', scene: 'seafood', seed: 54 },
  { time: '17:30', title: 'Hoàng hôn trên làng chài', scene: 'sunset', seed: 55 },
  { time: '19:30', title: 'Đêm biển & BBQ', scene: 'night', seed: 56 },
];

export default function ExplorePage() {
  usePageTitle('Khám phá biển Quỳnh');
  const reduced = useReducedMotion();
  const root = useRef<HTMLDivElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const railTrack = useRef<HTMLDivElement>(null);
  const destinations = useLive(() => db.destinations.filter((d) => d.status === 'published').toArray(), []);

  useGSAP(
    () => {
      if (reduced) return;
      const mm = gsap.matchMedia();
      mm.add('(min-width: 1024px)', () => {
        gsap.to('.explore-bg', { yPercent: 25, scale: 1.1, ease: 'none', scrollTrigger: { trigger: '.explore-hero', start: 'top top', end: 'bottom top', scrub: true } });
        const el = railTrack.current;
        if (el) {
          const distance = () => el.scrollWidth - window.innerWidth + 64;
          gsap.to(el, {
            x: () => -distance(),
            ease: 'none',
            scrollTrigger: { trigger: rail.current, start: 'top top', end: () => `+=${distance()}`, pin: true, scrub: 1, invalidateOnRefresh: true, anticipatePin: 1 },
          });
        }
      });
      mm.add('(min-width: 0px)', () => {
        gsap.utils.toArray<HTMLElement>('.moment-card').forEach((card) => {
          gsap.from(card, { y: 60, opacity: 0, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: card, start: 'top 88%' } });
        });
      });
      return () => mm.revert();
    },
    { scope: root, dependencies: [reduced] },
  );

  return (
    <div ref={root}>
      <section className="explore-hero relative flex min-h-[100svh] items-center overflow-hidden bg-navy text-white">
        <div className="explore-bg absolute inset-0 opacity-75">
          <SceneImage scene="aerial" seed={7} className="size-full" label />
        </div>
        <div className="absolute inset-0 bg-gradient-to-b from-navy/70 via-ocean-deep/40 to-navy" />
        <FloatingParticles />
        <div className="container-x relative z-[2] pt-24 pb-32 lg:pb-40">
          <p className="eyebrow text-aqua">Khám phá</p>
          <h1 className="mt-4 max-w-4xl font-serif text-5xl leading-[1.02] font-semibold sm:text-7xl">
            <TextReveal text="Một ngày trọn vẹn bên biển Quỳnh" trigger="mount" />
          </h1>
          <Reveal delay={0.5}>
            <p className="mt-6 max-w-xl text-lg text-white/80">Từ bình minh trên mặt biển đến bữa tối hải sản – chọn hành trình của riêng bạn.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Magnetic>
                <Button asChild size="lg" variant="accent">
                  <Link to="/trip-planner">
                    Lập lịch trình <ArrowRight />
                  </Link>
                </Button>
              </Magnetic>
              <Button asChild size="lg" variant="glass">
                <Link to="/map">Mở bản đồ</Link>
              </Button>
            </div>
          </Reveal>
        </div>
        <OceanWaves />
      </section>

      <section className="container-x py-20">
        <SectionHeading eyebrow="Bắt đầu từ đâu?" title="Mọi thứ bạn cần cho chuyến đi" description="Chọn một mục để bắt đầu – dữ liệu dịch vụ trên website là dữ liệu mẫu." />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {PILLARS.map((p, i) => (
            <Reveal key={p.to} delay={i * 0.06}>
              <TiltCard className="h-full">
                <Link to={p.to} className="group relative flex h-72 flex-col justify-end overflow-hidden rounded-3xl p-6 text-white" data-cursor="hover">
                  <SceneImage scene={p.scene} seed={p.seed} className="absolute inset-0" imgClassName="transition-transform duration-[1.2s] group-hover:scale-110" />
                  <div className="absolute inset-0 bg-gradient-to-t from-navy/90 via-navy/30 to-transparent" />
                  <div className="relative">
                    <p.icon className="size-7 text-aqua" />
                    <h3 className="mt-3 font-serif text-2xl">{p.title}</h3>
                    <p className="mt-1 text-sm text-white/80">{p.text}</p>
                  </div>
                  <ArrowUpRight className="absolute top-5 right-5 size-6 transition group-hover:rotate-45" />
                </Link>
              </TiltCard>
            </Reveal>
          ))}
        </div>
      </section>

      <section ref={rail} className="overflow-hidden bg-ocean-deep py-20 text-white lg:flex lg:h-[100svh] lg:flex-col lg:justify-center lg:py-0">
        <div className="container-x">
          <SectionHeading light eyebrow="Điểm đến" title="Cuộn để đi dọc bờ biển" action={<Button asChild variant="glass"><Link to="/destinations">Xem tất cả <ArrowUpRight /></Link></Button>} />
        </div>
        <div ref={railTrack} className="no-scrollbar flex gap-5 overflow-x-auto px-4 pb-4 sm:px-6 lg:overflow-visible lg:px-[max(2rem,calc((100vw-1320px)/2+2rem))]">
          {!destinations
            ? Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="aspect-[3/4] w-[72vw] shrink-0 sm:w-[320px]" />)
            : destinations.map((d, i) => <DestinationCard key={d.id} d={d} className={`w-[72vw] shrink-0 sm:w-[320px] ${i % 2 ? 'lg:mt-14' : ''}`} />)}
        </div>
      </section>

      <section className="container-x py-20">
        <SectionHeading align="center" eyebrow="Gợi ý" title="Nhịp một ngày bên biển" description="Khung giờ chỉ mang tính gợi ý, phụ thuộc thời tiết và mùa trong năm." />
        <ol className="relative mx-auto max-w-3xl border-l-2 border-dashed border-turquoise/40 pl-8">
          {MOMENTS.map((m) => (
            <li key={m.time} className="moment-card relative mb-10 last:mb-0">
              <span className="absolute top-3 -left-[42px] grid size-5 place-items-center rounded-full bg-turquoise ring-4 ring-turquoise/20" />
              <div className="grid items-center gap-5 sm:grid-cols-[1fr_200px]">
                <div>
                  <p className="font-display text-sm font-bold text-ocean">{m.time}</p>
                  <h3 className="mt-1 font-serif text-2xl text-ocean-deep">{m.title}</h3>
                </div>
                <SceneImage scene={m.scene} seed={m.seed} className="aspect-[4/3] rounded-2xl" label alt={m.title} />
              </div>
            </li>
          ))}
        </ol>
        <div className="mt-12 text-center">
          <Button asChild size="lg">
            <Link to="/trip-planner?template=1d">Dùng lịch trình 1 ngày</Link>
          </Button>
        </div>
      </section>
    </div>
  );
}
