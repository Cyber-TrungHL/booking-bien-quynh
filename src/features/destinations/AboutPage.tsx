import { useRef } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { ArrowRight, Info, Leaf } from 'lucide-react';
import { SceneImage } from '@/components/media/SceneImage';
import { FloatingParticles, OceanWaves, Reveal, TextReveal } from '@/components/animations/Effects';
import { Button } from '@/components/ui/button';
import { useCms } from '@/hooks/useData';
import { useReducedMotion } from '@/hooks/useMotion';
import { usePageTitle } from '@/app/SeoManager';

gsap.registerPlugin(ScrollTrigger);

export default function AboutPage() {
  usePageTitle('Giới thiệu biển Quỳnh');
  const about = useCms('about');
  const reduced = useReducedMotion();
  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (reduced) return;
      const mm = gsap.matchMedia();
      mm.add('(min-width: 1024px)', () => {
        const panels = gsap.utils.toArray<HTMLElement>('.about-panel');
        const images = gsap.utils.toArray<HTMLElement>('.about-image');
        panels.forEach((panel, i) => {
          ScrollTrigger.create({
            trigger: panel,
            start: 'top center',
            end: 'bottom center',
            onToggle: (self) => {
              if (!self.isActive) return;
              images.forEach((img, j) => gsap.to(img, { autoAlpha: j === i ? 1 : 0, scale: j === i ? 1 : 1.08, duration: 0.9, ease: 'power3.out' }));
            },
          });
        });
        gsap.to('.about-hero-bg', { yPercent: 18, ease: 'none', scrollTrigger: { trigger: '.about-hero', start: 'top top', end: 'bottom top', scrub: true } });
      });
      return () => mm.revert();
    },
    { scope: root, dependencies: [reduced, about.sections.length] },
  );

  return (
    <div ref={root}>
      <section className="about-hero relative flex min-h-[88svh] items-end overflow-hidden bg-navy pb-28 text-white md:pb-40 lg:pb-48">
        <div className="about-hero-bg absolute inset-0 opacity-70">
          <SceneImage scene="sunrise" seed={3} className="size-full" label />
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-navy via-navy/40 to-navy/20" />
        <FloatingParticles />
        <div className="container-x relative z-[2]">
          <p className="eyebrow text-aqua">Giới thiệu</p>
          <h1 className="mt-4 max-w-4xl font-serif text-4xl leading-[1.08] font-semibold sm:text-6xl">
            <TextReveal text={about.title} trigger="mount" />
          </h1>
          <Reveal delay={0.4}>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-white/80">{about.intro}</p>
          </Reveal>
        </div>
        <OceanWaves />
      </section>

      <section className="container-x py-20 lg:py-28" aria-label="Câu chuyện biển Quỳnh">
        <div className="lg:grid lg:grid-cols-2 lg:gap-16">
          <div className="hidden lg:block">
            <div className="sticky top-24 aspect-[4/5] overflow-hidden rounded-[2rem] shadow-lift">
              {about.sections.map((s, i) => (
                <div key={s.title} className="about-image absolute inset-0" style={{ opacity: i === 0 ? 1 : 0 }}>
                  <SceneImage scene={s.scene} seed={i + 11} className="size-full" label alt={s.title} />
                </div>
              ))}
            </div>
          </div>
          <div>
            {about.sections.map((s, i) => (
              <article key={s.title} className="about-panel flex min-h-[60svh] flex-col justify-center py-10">
                <SceneImage scene={s.scene} seed={i + 11} className="mb-6 aspect-video rounded-3xl lg:hidden" label alt={s.title} />
                <Reveal>
                  <p className="font-display text-sm font-bold text-turquoise">{String(i + 1).padStart(2, '0')}</p>
                  <h2 className="mt-2 font-serif text-3xl font-semibold text-ocean-deep sm:text-4xl">{s.title}</h2>
                  <p className="mt-5 text-lg leading-8 text-ink/80">{s.text}</p>
                </Reveal>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-sand/40 py-16">
        <div className="container-x grid gap-6 md:grid-cols-2">
          <Reveal className="flex gap-4 rounded-3xl border border-amber-200 bg-white p-6">
            <Info className="size-6 shrink-0 text-amber-600" />
            <div>
              <h2 className="font-bold text-ocean-deep">Lưu ý về nội dung</h2>
              <p className="mt-2 text-sm leading-6 text-muted">{about.note}</p>
              <p className="mt-2 text-sm leading-6 text-muted">Thông tin địa phương trên website chỉ mang tính tham khảo, vui lòng kiểm chứng trước chuyến đi.</p>
            </div>
          </Reveal>
          <Reveal delay={0.1} className="flex gap-4 rounded-3xl border border-emerald-200 bg-white p-6">
            <Leaf className="size-6 shrink-0 text-emerald-600" />
            <div>
              <h2 className="font-bold text-ocean-deep">Du lịch có trách nhiệm</h2>
              <p className="mt-2 text-sm leading-6 text-muted">Mang rác về, hạn chế đồ nhựa dùng một lần, tôn trọng sinh hoạt của người dân làng chài và chỉ tắm biển ở khu vực an toàn.</p>
            </div>
          </Reveal>
        </div>
        <div className="container-x mt-10 flex flex-wrap gap-3">
          <Button asChild size="lg">
            <Link to="/explore">
              Khám phá ngay <ArrowRight />
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link to="/trip-planner">Lập lịch trình</Link>
          </Button>
        </div>
      </section>
    </div>
  );
}
