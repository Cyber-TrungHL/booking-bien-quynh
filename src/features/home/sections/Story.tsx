import { useRef } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { SceneImage } from '@/components/media/SceneImage';
import { AnimatedCounter, Reveal } from '@/components/animations/Effects';
import { DestinationCard, PropertyCard, SectionHeading } from '@/components/booking/ServiceCards';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/primitives';
import { useCms, useLive } from '@/hooks/useData';
import { useReducedMotion } from '@/hooks/useMotion';
import { db } from '@/database/db';
import { PROPERTY_TYPE_LABEL } from '@/constants/labels';
import { formatVND } from '@/utils/format';
import type { Property } from '@/types/models';

gsap.registerPlugin(ScrollTrigger);

/** 3. Giới thiệu biển Quỳnh – text scrubbing + image scale reveal + bộ đếm (đếm dữ liệu thực có trên nền tảng). */
export function IntroStory() {
  const about = useCms('about');
  const root = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const counts = useLive(async () => ({
    stays: await db.properties.where('moderation').equals('approved').count(),
    restaurants: await db.restaurants.where('moderation').equals('approved').count(),
    tours: await db.tours.where('moderation').equals('approved').count(),
    destinations: await db.destinations.count(),
  }));

  useGSAP(
    () => {
      if (reduced) return;
      gsap.fromTo(
        '.scrub-word',
        { opacity: 0.15 },
        { opacity: 1, stagger: 0.05, ease: 'none', scrollTrigger: { trigger: '.scrub-text', start: 'top 80%', end: 'bottom 45%', scrub: true } },
      );
      gsap.fromTo('.scale-reveal', { scale: 0.72, borderRadius: '48px' }, { scale: 1, borderRadius: '28px', ease: 'none', scrollTrigger: { trigger: '.scale-reveal', start: 'top 95%', end: 'top 30%', scrub: true } });
      gsap.to('.scale-reveal-img', { yPercent: -12, ease: 'none', scrollTrigger: { trigger: '.scale-reveal', start: 'top bottom', end: 'bottom top', scrub: true } });
    },
    { scope: root, dependencies: [reduced] },
  );

  const words = about.intro.split(' ');
  return (
    <section ref={root} className="container-x py-24 lg:py-32" aria-labelledby="intro-title">
      <p className="eyebrow text-ocean">Biển Quỳnh · Nghệ An</p>
      <h2 id="intro-title" className="sr-only">
        Giới thiệu biển Quỳnh
      </h2>
      <p className="scrub-text mt-6 max-w-5xl font-serif text-[clamp(1.6rem,3.6vw,3.2rem)] leading-[1.25] text-ocean-deep">
        {words.map((w, i) => (
          <span key={i} className="scrub-word">
            {w}{' '}
          </span>
        ))}
      </p>
      <div className="mt-14 grid gap-10 lg:grid-cols-[1.5fr_1fr] lg:items-end">
        <div className="scale-reveal relative aspect-[16/10] overflow-hidden rounded-[28px] will-change-transform">
          <div className="scale-reveal-img absolute -inset-y-[8%] inset-x-0">
            <SceneImage scene="aerial" seed={5} className="size-full" label alt="Bờ biển nhìn từ trên cao – ảnh minh hoạ" />
          </div>
        </div>
        <div>
          <dl className="grid grid-cols-2 gap-6">
            {[
              ['Cơ sở lưu trú', counts?.stays ?? 0],
              ['Nhà hàng & quán', counts?.restaurants ?? 0],
              ['Tour & trải nghiệm', counts?.tours ?? 0],
              ['Điểm khám phá', counts?.destinations ?? 0],
            ].map(([label, n]) => (
              <div key={label as string} className="border-t border-line pt-4">
                <dd className="font-display text-5xl font-extrabold text-ocean-deep">
                  <AnimatedCounter value={n as number} suffix="+" />
                </dd>
                <dt className="mt-1 text-sm text-muted">{label}</dt>
              </div>
            ))}
          </dl>
          <p className="mt-4 text-xs text-muted">* Số liệu đếm từ dữ liệu demo trên nền tảng.</p>
          <Button asChild variant="outline" className="mt-8">
            <Link to="/about">
              Câu chuyện biển Quỳnh <ArrowRight />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
}

/** 4. Địa điểm nổi bật – Horizontal Scroll Gallery được pin (desktop), vuốt ngang (mobile). */
export function DestinationsRail() {
  const destinations = useLive(() => db.destinations.filter((d) => d.featured && d.status === 'published').toArray(), []);
  const root = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  useGSAP(
    () => {
      if (reduced || !track.current || !destinations?.length) return;
      const mm = gsap.matchMedia();
      mm.add('(min-width: 1024px)', () => {
        const el = track.current!;
        const distance = () => el.scrollWidth - window.innerWidth + 64;
        gsap.to(el, {
          x: () => -distance(),
          ease: 'none',
          scrollTrigger: { trigger: root.current, start: 'top top', end: () => `+=${distance()}`, pin: true, scrub: 1, invalidateOnRefresh: true, anticipatePin: 1 },
        });
      });
      return () => mm.revert();
    },
    { scope: root, dependencies: [reduced, destinations?.length] },
  );

  return (
    <section ref={root} className="overflow-hidden bg-gradient-to-b from-[#e6f7fb] via-[#f2fbfd] to-pearl py-20 lg:flex lg:h-[100svh] lg:flex-col lg:justify-center lg:py-0" aria-labelledby="dest-title">
      <div className="container-x">
        <SectionHeading
          eyebrow="Địa điểm nổi bật"
          title={<span id="dest-title">Những khoảnh khắc chờ bạn ghé thăm</span>}
          description="Từ bình minh trên bờ kè đến phiên chợ cá buổi sớm – cuộn để khám phá."
          action={
            <Button asChild variant="outline">
              <Link to="/destinations">
                Tất cả điểm đến <ArrowUpRight />
              </Link>
            </Button>
          }
        />
      </div>
      <div ref={track} className="no-scrollbar flex gap-5 overflow-x-auto px-4 pb-4 sm:px-6 lg:overflow-visible lg:px-[max(2rem,calc((100vw-1320px)/2+2rem))]">
        {(destinations ?? []).map((d, i) => (
          <DestinationCard key={d.id} d={d} className={`w-[72vw] shrink-0 sm:w-[340px] ${i % 2 ? 'lg:mt-16' : ''}`} />
        ))}
      </div>
    </section>
  );
}

function useStayPrices() {
  return useLive(async () => {
    const [props, types] = await Promise.all([db.properties.toArray(), db.roomTypes.toArray()]);
    const visible = props.filter((p) => p.status === 'active' && p.moderation === 'approved');
    return visible.map((p) => ({ p, from: Math.min(...types.filter((t) => t.propertyId === p.id && t.status === 'active').map((t) => t.basePrice)) }));
  }, []);
}

/** 5. Khách sạn & Homestay nổi bật */
export function FeaturedStays() {
  const data = useStayPrices();
  const list = (data ?? []).filter(({ p }) => ['hotel', 'homestay', 'guesthouse', 'apartment'].includes(p.type)).sort((a, b) => Number(b.p.featured) - Number(a.p.featured) || b.p.ratingAvg - a.p.ratingAvg).slice(0, 6);
  return (
    <section className="container-x py-24" aria-labelledby="stays-title">
      <SectionHeading
        eyebrow="Khách sạn & Homestay"
        title={<span id="stays-title">Ngủ cùng tiếng sóng</span>}
        description="Những nơi lưu trú gần biển, ấm cúng và đậm chất địa phương (dữ liệu demo)."
        action={
          <Button asChild variant="outline">
            <Link to="/stays">
              Xem tất cả <ArrowRight />
            </Link>
          </Button>
        }
      />
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {list.map(({ p, from }, i) => (
          <Reveal key={p.id} delay={(i % 3) * 0.08}>
            <PropertyCard p={p} fromPrice={from} />
          </Reveal>
        ))}
      </div>
    </section>
  );
}

/** 6. Resort & Villa – editorial, sticky image */
export function ResortVilla() {
  const data = useStayPrices();
  const list = (data ?? []).filter(({ p }) => p.type === 'resort' || p.type === 'villa').slice(0, 5);
  const first: Property | undefined = list[0]?.p;
  return (
    <section className="bg-sand/60 py-24" aria-labelledby="resort-title">
      <div className="container-x grid gap-12 lg:grid-cols-2">
        <div className="lg:sticky lg:top-24 lg:h-[calc(100svh-8rem)]">
          <SectionHeading eyebrow="Resort & Villa" title={<span id="resort-title">Nghỉ dưỡng riêng tư bên bờ biển</span>} description="Hồ bơi hướng biển, không gian xanh và dịch vụ chu đáo cho những kỳ nghỉ trọn vẹn." />
          {first && (
            <div className="relative hidden aspect-[4/3] overflow-hidden rounded-[28px] lg:block">
              <SceneImage image={first.cover} className="size-full" label />
              <div className="absolute inset-0 bg-gradient-to-t from-navy/60 to-transparent" />
              <p className="absolute bottom-5 left-5 font-serif text-3xl text-white">{first.name}</p>
            </div>
          )}
        </div>
        <ul className="space-y-5">
          {list.map(({ p, from }, i) => (
            <Reveal as="li" key={p.id} delay={i * 0.05}>
              <Link to={`/stays/${p.slug}`} className="group flex gap-5 rounded-3xl bg-white p-4 shadow-soft transition hover:shadow-lift" data-cursor="hover">
                <div className="relative size-32 shrink-0 overflow-hidden rounded-2xl sm:size-40">
                  <SceneImage image={p.cover} className="size-full transition-transform duration-700 group-hover:scale-110" />
                </div>
                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="flex flex-wrap gap-1.5">
                    <Badge tone="sand">{PROPERTY_TYPE_LABEL[p.type]}</Badge>
                    <Badge>{'★'.repeat(p.stars)}</Badge>
                  </div>
                  <h3 className="mt-2 text-xl font-bold text-ocean-deep group-hover:text-ocean">{p.name}</h3>
                  <p className="mt-1 line-clamp-2 text-sm text-muted">{p.shortDescription}</p>
                  <p className="mt-auto pt-2 text-sm">
                    từ <strong className="text-lg text-ocean">{formatVND(from)}</strong>/đêm
                  </p>
                </div>
                <ArrowUpRight className="hidden size-6 shrink-0 text-ocean transition group-hover:translate-x-1 group-hover:-translate-y-1 sm:block" />
              </Link>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}
