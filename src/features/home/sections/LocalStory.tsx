import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { ArrowUpRight } from 'lucide-react';
import { Reveal, TextReveal } from '@/components/animations/Effects';
import { useReducedMotion } from '@/hooks/useMotion';
import { photoById, photoCredit, photoUrl, type StockPhoto } from '@/data/photos';
import { cn } from '@/utils/format';

gsap.registerPlugin(ScrollTrigger);

const CHAPTERS: { no: string; title: string; time: string; text: string; photo: StockPhoto }[] = [
  {
    no: '01',
    title: 'Làng chài buổi sớm',
    time: '04:30 – 06:30',
    text: 'Khi trời còn xanh thẫm, những con thuyền đã lần lượt cập bến. Tiếng gọi nhau, tiếng lưới rũ, mùi muối và gió – một ngày ở Quỳnh bắt đầu như thế.',
    photo: photoById('mui-ne-village'),
  },
  {
    no: '02',
    title: 'Vách đá hang Mắt Rồng',
    time: 'Chiều muộn',
    text: 'Những khối đá bị sóng gió bào mòn qua năm tháng, ôm lấy khoảng nước trong veo. Đến đây khi nắng xiên, ngồi yên và nghe biển vỗ vào lòng đá.',
    photo: photoById('ky-co-bay'),
  },
  {
    no: '03',
    title: 'Hải sản vừa cập bến',
    time: '05:00 – 07:00',
    text: 'Mực còn ánh tím, ghẹ còn quẫy trong thúng. Chọn vài con ở chợ cá, nhờ quán gần bờ hấp sả – bữa sáng đáng nhớ nhất chuyến đi.',
    photo: photoById('seafood-tanks'),
  },
];

function Photo({ p, className, active, dim }: { p: StockPhoto; className?: string; active: boolean; dim: boolean }) {
  return (
    <figure className={cn('group absolute overflow-hidden rounded-[22px] shadow-[0_40px_80px_-40px_rgb(11_37_58/0.55)] transition-[filter,opacity] duration-700', dim && 'opacity-80 saturate-[0.85]', className)}>
      <div className="parallax-inner absolute -inset-y-[12%] inset-x-0">
        <img
          src={photoUrl(p)}
          alt={photoCredit(p)}
          loading="lazy"
          decoding="async"
          className={cn('size-full object-cover transition-transform duration-[1.4s] ease-[var(--ease-out-expo)] group-hover:scale-[1.06]', active && 'scale-[1.04]')}
          style={{ objectPosition: p.position ?? '50% 50%' }}
        />
      </div>
      <figcaption className="absolute bottom-3 left-3 max-w-[85%] truncate rounded-full bg-abyss/45 px-2.5 py-1 text-[10px] text-ivory/90 backdrop-blur" title={photoCredit(p)}>
        Ảnh minh hoạ · {p.place}
      </figcaption>
    </figure>
  );
}

/** "Câu chuyện bản địa" – bố cục editorial bất đối xứng, ảnh chồng lớp trôi theo cuộn. */
export function LocalStory() {
  const root = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const [active, setActive] = useState<number | null>(null);

  useGSAP(
    () => {
      if (reduced) return;
      const mm = gsap.matchMedia();
      mm.add('(min-width: 1024px)', () => {
        gsap.utils.toArray<HTMLElement>('[data-speed]').forEach((el) => {
          gsap.to(el, { yPercent: Number(el.dataset.speed), ease: 'none', scrollTrigger: { trigger: root.current, start: 'top bottom', end: 'bottom top', scrub: true } });
        });
      });
      gsap.utils.toArray<HTMLElement>('.parallax-inner').forEach((el) => {
        gsap.fromTo(el, { yPercent: -6 }, { yPercent: 6, ease: 'none', scrollTrigger: { trigger: el.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
      });
      return () => mm.revert();
    },
    { scope: root, dependencies: [reduced] },
  );

  return (
    <section ref={root} className="relative overflow-hidden bg-ivory py-28 text-abyss lg:py-40" aria-labelledby="story-title">
      <span aria-hidden className="pointer-events-none absolute top-16 -right-8 font-editorial text-[22vw] leading-none text-abyss/[0.035] italic select-none">Quỳnh</span>

      <div className="container-x grid gap-16 lg:grid-cols-12 lg:gap-10">
        <div className="lg:col-span-5">
          <p className="flex items-center gap-3 text-[11px] font-medium tracking-[0.3em] text-lagoon uppercase">
            <span className="h-px w-10 bg-dawn" /> Câu chuyện bản địa
          </p>
          <h2 id="story-title" className="mt-6 font-editorial text-[clamp(2.4rem,4.6vw,4.2rem)] leading-[1.02] font-medium">
            <TextReveal text="Nơi một ngày" className="block" />
            <TextReveal text="bắt đầu bằng" className="block italic text-lagoon" delay={0.1} />
            <TextReveal text="tiếng thuyền về." className="block" delay={0.2} />
          </h2>
          <Reveal delay={0.2}>
            <p className="mt-8 max-w-md text-[15px] leading-8 font-light text-abyss/75">
              Biển Quỳnh không ồn ào. Đây là bãi ngang của những làng chài lâu đời, nơi người ta vẫn sống theo con nước và đón khách như đón người thân đi xa về.
            </p>
          </Reveal>

          <ol className="mt-12 border-t border-abyss/10" onPointerLeave={() => setActive(null)}>
            {CHAPTERS.map((c, i) => (
              <Reveal as="li" key={c.no} delay={0.1 * i}>
                <div
                  onPointerEnter={() => setActive(i)}
                  onFocus={() => setActive(i)}
                  tabIndex={0}
                  className="group grid cursor-default grid-cols-[3rem_1fr] gap-x-4 border-b border-abyss/10 py-6 outline-none"
                >
                  <span className={cn('font-editorial text-2xl italic transition-colors duration-500', active === i ? 'text-dawn' : 'text-abyss/35')}>{c.no}</span>
                  <div>
                    <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                      <h3 className="font-editorial text-[1.7rem] leading-tight font-medium transition-transform duration-500 group-hover:translate-x-1">{c.title}</h3>
                      <span className="text-[11px] tracking-[0.18em] text-abyss/45 uppercase">{c.time}</span>
                    </div>
                    <p className="mt-2 text-sm leading-7 font-light text-abyss/70">{c.text}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </ol>

          <Link to="/about" className="group mt-10 inline-flex items-center gap-2 border-b border-abyss/30 pb-1 text-sm font-medium transition hover:border-dawn hover:text-lagoon">
            Đọc trọn câu chuyện biển Quỳnh <ArrowUpRight className="size-4 transition-transform duration-500 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </Link>
        </div>

        {/* Bố cục ảnh chồng lớp (desktop) */}
        <div className="relative hidden lg:col-span-7 lg:block">
          <div className="sticky top-24 h-[760px]">
            <div data-speed="-8" className="absolute top-0 right-0 h-[62%] w-[70%]">
              <Photo p={CHAPTERS[0].photo} className="inset-0" active={active === 0} dim={active !== null && active !== 0} />
            </div>
            <div data-speed="10" className="absolute top-[40%] left-0 z-10 h-[48%] w-[52%]">
              <Photo p={CHAPTERS[1].photo} className="inset-0 ring-[10px] ring-ivory" active={active === 1} dim={active !== null && active !== 1} />
            </div>
            <div data-speed="-18" className="absolute right-[6%] bottom-0 z-20 h-[34%] w-[36%]">
              <Photo p={CHAPTERS[2].photo} className="inset-0 ring-[10px] ring-ivory" active={active === 2} dim={active !== null && active !== 2} />
            </div>
            <p className="absolute top-[8%] left-[8%] w-40 font-editorial text-lg leading-snug text-abyss/60 italic">“Ở đây, đồng hồ chạy theo con nước.”</p>
          </div>
        </div>

        {/* Mobile/tablet: ảnh xếp so le */}
        <div className="grid grid-cols-6 gap-3 lg:hidden">
          {CHAPTERS.map((c, i) => (
            <div key={c.no} className={cn('relative overflow-hidden rounded-[18px]', i === 0 ? 'col-span-6 aspect-[16/10]' : i === 1 ? 'col-span-3 aspect-[3/4]' : 'col-span-3 mt-10 aspect-[3/4]')}>
              <Photo p={c.photo} className="inset-0 rounded-[18px]" active={false} dim={false} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
