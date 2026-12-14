import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowRight, ChevronDown, Play } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/dialog';
import { FloatingParticles, Magnetic, OceanWaves, TextReveal } from '@/components/animations/Effects';
import { SearchBox } from '@/components/booking/SearchBox';
import { SceneImage } from '@/components/media/SceneImage';
import { useCms } from '@/hooks/useData';
import { useReducedMotion } from '@/hooks/useMotion';
import type { SceneKind } from '@/types/models';
import { photoById, photoCredit, photoUrl } from '@/data/photos';

const HERO_PHOTO = photoById('quy-nhon-boat');

gsap.registerPlugin(ScrollTrigger);

/** Thuyền nhỏ trên mặt biển. */
function Boat({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-22 0 H22 L15 8 H-15 Z" fill="#1e3a5f" />
      <path d="M-14 0 H14 L10 4 H-10 Z" fill="#c2410c" />
      <path d="M0 0 V-26 L13 -3 Z" fill="#fff" opacity=".95" />
    </g>
  );
}

/** Cây dừa đơn giản. */
function Palm({ x, y, s = 1, flip = false }: { x: number; y: number; s?: number; flip?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>
      <path d="M0 0 C 6 -60 18 -110 40 -160" stroke="#8b5e34" strokeWidth="9" fill="none" strokeLinecap="round" />
      <g fill="#15803d" transform="translate(40 -160)">
        <path d="M0 0 C -40 -30 -90 -20 -120 10 C -80 -5 -40 -2 0 0 Z" />
        <path d="M0 0 C 30 -40 80 -45 115 -20 C 75 -25 35 -15 0 0 Z" />
        <path d="M0 0 C -15 -45 -55 -70 -90 -70 C -55 -50 -25 -30 0 0 Z" fill="#16a34a" />
        <path d="M0 0 C 45 -5 90 20 105 55 C 70 25 35 10 0 0 Z" fill="#16a34a" />
        <path d="M0 0 C -35 10 -70 40 -75 75 C -50 40 -25 20 0 0 Z" />
      </g>
    </g>
  );
}

/** Lớp nền hero ban ngày vẽ bằng SVG (ảnh minh hoạ) – parallax nhiều lớp, không cần tải ảnh/video. */
function HeroScene() {
  return (
    <svg viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full" aria-hidden>
      <defs>
        <linearGradient id="h-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#38bdf8" />
          <stop offset=".45" stopColor="#7dd3fc" />
          <stop offset=".75" stopColor="#d6f3ff" />
          <stop offset="1" stopColor="#f0fbff" />
        </linearGradient>
        <radialGradient id="h-sun" cx=".5" cy=".5" r=".5">
          <stop offset="0" stopColor="#fffbe8" />
          <stop offset=".3" stopColor="#fff4c2" stopOpacity=".9" />
          <stop offset="1" stopColor="#fff4c2" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="h-sea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0e7490" />
          <stop offset=".35" stopColor="#0891b2" />
          <stop offset=".75" stopColor="#22d3ee" />
          <stop offset="1" stopColor="#67e8f9" />
        </linearGradient>
        <linearGradient id="h-shallow" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5eead4" stopOpacity=".1" />
          <stop offset="1" stopColor="#99f6e4" stopOpacity=".9" />
        </linearGradient>
        <linearGradient id="h-sand" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fdf6e3" />
          <stop offset="1" stopColor="#f3e2bd" />
        </linearGradient>
        <linearGradient id="h-hill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4d7c4f" />
          <stop offset="1" stopColor="#2f5d3a" />
        </linearGradient>
        <linearGradient id="h-hill2" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7aa7b8" />
          <stop offset="1" stopColor="#5f8fa3" />
        </linearGradient>
      </defs>
      <rect className="hero-sky" width="1600" height="1000" fill="url(#h-sky)" />
      <g className="hero-sun">
        <circle cx="1320" cy="170" r="210" fill="url(#h-sun)" style={{ transformOrigin: '1320px 170px', animation: 'sun-pulse 6s ease-in-out infinite' }} />
        <circle cx="1320" cy="170" r="58" fill="#fffdf2" />
      </g>
      <g className="hero-clouds" fill="#fff">
        <g opacity=".95">
          <ellipse cx="260" cy="190" rx="120" ry="34" />
          <ellipse cx="330" cy="170" rx="80" ry="44" />
          <ellipse cx="200" cy="175" rx="60" ry="30" />
        </g>
        <g opacity=".85">
          <ellipse cx="860" cy="130" rx="110" ry="28" />
          <ellipse cx="910" cy="112" rx="70" ry="36" />
        </g>
        <g opacity=".75">
          <ellipse cx="1080" cy="300" rx="90" ry="20" />
          <ellipse cx="1120" cy="288" rx="55" ry="26" />
        </g>
      </g>
      {/* Núi xa & mũi đất hai bên vịnh */}
      <g className="hero-sea-far">
        <path d="M560 548 C 680 500 780 470 900 505 C 980 480 1060 500 1140 548 Z" fill="url(#h-hill2)" opacity=".8" />
        <rect y="545" width="1600" height="455" fill="url(#h-sea)" />
        <path d="M1050 552 C 1180 470 1300 420 1440 450 C 1520 465 1580 500 1600 520 V600 C 1500 590 1380 585 1250 590 C 1160 585 1090 570 1050 552 Z" fill="url(#h-hill)" />
        <path d="M1200 600 C 1260 560 1330 545 1400 560 L1430 600 Z" fill="#3f7249" />
        <g opacity=".9">
          <Boat x={720} y={600} s={0.7} />
          <Boat x={860} y={640} s={0.85} />
          <Boat x={1010} y={620} s={0.6} />
          <Boat x={640} y={680} s={1} />
          <Boat x={930} y={720} s={1.1} />
        </g>
      </g>
      <g className="hero-sea-mid">
        <path d="M0 560 C 70 520 150 470 260 470 C 360 470 430 520 470 575 C 420 610 300 640 180 650 C 110 655 40 650 0 645 Z" fill="url(#h-hill)" />
        <path d="M0 600 C 60 585 130 590 190 610 L170 660 L0 670 Z" fill="#3f7249" />
        <path d="M0 700 C 300 720 620 760 960 800 C 1200 830 1420 840 1600 830 V1000 H0 Z" fill="url(#h-shallow)" />
      </g>
      <g className="hero-sea-near">
        <path d="M0 760 C 320 790 640 840 980 880 C 1220 905 1440 905 1600 890 V1000 H0 Z" fill="url(#h-sand)" />
        <path d="M0 760 C 320 790 640 840 980 880 C 1220 905 1440 905 1600 890" stroke="#fff" strokeWidth="6" strokeOpacity=".9" fill="none" />
        <path d="M0 745 C 320 775 640 822 980 862 C 1220 888 1440 888 1600 874" stroke="#fff" strokeWidth="3" strokeOpacity=".5" fill="none" />
        <Palm x={90} y={980} s={1.25} />
        <Palm x={210} y={995} s={0.95} flip />
        <Palm x={1500} y={1000} s={1.15} flip />
      </g>
    </svg>
  );
}

const FILM: { scene: SceneKind; caption: string }[] = [
  { scene: 'sunrise', caption: 'Bình minh trên biển' },
  { scene: 'boats', caption: 'Thuyền về bến buổi sớm' },
  { scene: 'market', caption: 'Chợ cá ven biển' },
  { scene: 'seafood', caption: 'Hải sản tươi' },
  { scene: 'pool', caption: 'Nghỉ dưỡng bên biển' },
  { scene: 'sunset', caption: 'Hoàng hôn làng chài' },
];

/** "Video trải nghiệm": phát video từ CMS nếu có, nếu không trình chiếu cinematic Ken Burns từ ảnh minh hoạ. */
function ExperienceFilm({ videoUrl }: { videoUrl: string }) {
  const [i, setI] = useState(0);
  const reduced = useReducedMotion();
  useEffect(() => {
    if (videoUrl) return;
    const id = window.setInterval(() => setI((v) => (v + 1) % FILM.length), 3200);
    return () => window.clearInterval(id);
  }, [videoUrl]);
  if (videoUrl) return <video src={videoUrl} controls autoPlay className="aspect-video w-full rounded-2xl bg-black" />;
  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-navy">
      <AnimatePresence>
        <motion.div key={i} className="absolute inset-0" initial={{ opacity: 0, scale: 1.12 }} animate={{ opacity: 1, scale: reduced ? 1 : 1.0 }} exit={{ opacity: 0 }} transition={{ opacity: { duration: 1 }, scale: { duration: 4, ease: 'linear' } }}>
          <SceneImage scene={FILM[i].scene} seed={40 + i} className="size-full" />
        </motion.div>
      </AnimatePresence>
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-5 text-white">
        <p className="font-serif text-2xl">{FILM[i].caption}</p>
        <p className="text-xs text-white/70">Trình chiếu ảnh minh hoạ · Quản trị viên có thể gắn video thật trong CMS</p>
      </div>
      <div className="absolute top-3 left-3 flex gap-1">
        {FILM.map((_, k) => (
          <span key={k} className={`h-1 w-8 rounded-full ${k === i ? 'bg-white' : 'bg-white/30'}`} />
        ))}
      </div>
    </div>
  );
}

export function Hero() {
  const hero = useCms('hero');
  const root = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const [video, setVideo] = useState(false);
  const [photoFailed, setPhotoFailed] = useState(false);
  const usingPhoto = !hero.videoUrl && !hero.imageUrl && !photoFailed;

  useGSAP(
    () => {
      if (reduced) return;
      const st = { trigger: root.current, start: 'top top', end: 'bottom top', scrub: true };
      gsap.to('.hero-sky', { yPercent: 12, ease: 'none', scrollTrigger: st });
      gsap.to('.hero-sun', { yPercent: 30, ease: 'none', scrollTrigger: st });
      gsap.to('.hero-clouds', { xPercent: -8, ease: 'none', scrollTrigger: st });
      gsap.to('.hero-sea-far', { yPercent: 6, ease: 'none', scrollTrigger: st });
      gsap.to('.hero-sea-mid', { yPercent: -4, ease: 'none', scrollTrigger: st });
      gsap.to('.hero-sea-near', { yPercent: -10, ease: 'none', scrollTrigger: st });
      gsap.to('.hero-content', { yPercent: 35, autoAlpha: 0.1, ease: 'none', scrollTrigger: { ...st, end: '80% top' } });
      gsap.fromTo('.hero-mask', { clipPath: 'inset(8% 8% 8% 8% round 40px)' }, { clipPath: 'inset(0% 0% 0% 0% round 0px)', duration: 1.6, ease: 'expo.out', delay: 0.15 });
      gsap.from('.hero-cta', { y: 30, autoAlpha: 0, stagger: 0.1, duration: 1, ease: 'expo.out', delay: 1.1 });
    },
    { scope: root, dependencies: [reduced] },
  );

  return (
    <section ref={root} className="relative h-[100svh] min-h-[680px] overflow-hidden bg-sky-200 text-ocean-deep" aria-label="Giới thiệu">
      <div className="hero-mask absolute inset-0">
        {hero.videoUrl ? (
          <video className="absolute inset-0 size-full object-cover" src={hero.videoUrl} autoPlay muted loop playsInline poster={hero.imageUrl || undefined} />
        ) : hero.imageUrl ? (
          <img src={hero.imageUrl} alt="Biển Quỳnh" className="absolute inset-0 size-full object-cover" />
        ) : !photoFailed ? (
          <img
            src={photoUrl(HERO_PHOTO)}
            alt={photoCredit(HERO_PHOTO)}
            onError={() => setPhotoFailed(true)}
            fetchPriority="high"
            className="hero-photo absolute inset-0 size-full object-cover"
            style={{ objectPosition: '30% 60%', animation: reduced ? undefined : 'hero-zoom 24s ease-in-out infinite alternate' }}
          />
        ) : (
          <HeroScene />
        )}
        {/* Lớp sáng phía trái giúp chữ dễ đọc trên nền trời */}
        <div className="absolute inset-0 bg-gradient-to-r from-white/80 via-white/45 to-transparent md:via-white/30" />
        <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-white/50 to-transparent" />
        <FloatingParticles className="opacity-60" />
      </div>

      <div className="hero-content relative z-10 flex h-full flex-col justify-center">
        <div className="container-x pt-16 pb-24">
          <motion.p initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3, duration: 0.8 }} className="eyebrow flex items-center gap-3 text-ocean">
            <span className="h-px w-10 bg-ocean" /> {hero.eyebrow}
          </motion.p>
          <h1 className="mt-4 font-serif text-[clamp(3.2rem,10vw,8.5rem)] leading-[0.95] font-medium text-ocean-deep drop-shadow-[0_2px_18px_rgba(255,255,255,0.6)]">
            <TextReveal text={hero.title} trigger="mount" delay={0.35} stagger={0.12} />
          </h1>
          <TextReveal as="p" text={hero.subtitle} trigger="mount" delay={0.8} stagger={0.035} className="mt-4 block max-w-2xl font-serif text-2xl text-ocean italic sm:text-3xl" />
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.2, duration: 1 }} className="mt-4 max-w-xl text-base leading-7 font-medium text-ink/75">
            {hero.description}
          </motion.p>
          <div className="mt-9 flex flex-wrap items-center gap-3">
            <Magnetic className="hero-cta">
              <Button asChild size="lg" variant="accent">
                <Link to="/explore">
                  {hero.primaryCta} <ArrowRight />
                </Link>
              </Button>
            </Magnetic>
            <Magnetic className="hero-cta">
              <Button asChild size="lg" className="bg-white text-ocean-deep shadow-soft hover:bg-white/90">
                <Link to="/stays">{hero.secondaryCta}</Link>
              </Button>
            </Magnetic>
            <Magnetic className="hero-cta">
              <button onClick={() => setVideo(true)} className="group flex items-center gap-3 rounded-full py-2 pr-4 pl-2 text-sm font-semibold text-ocean-deep transition hover:text-ocean" aria-label={hero.videoCta}>
                <span className="relative grid size-12 place-items-center rounded-full bg-ocean text-white shadow-glow">
                  <span className="absolute inset-0 animate-ping rounded-full bg-ocean/30" />
                  <Play className="size-5 fill-white" />
                </span>
                {hero.videoCta}
              </button>
            </Magnetic>
          </div>
        </div>
      </div>

      <a href="#search" className="absolute bottom-24 left-1/2 z-10 hidden -translate-x-1/2 flex-col items-center gap-2 text-xs tracking-[0.3em] text-ocean-deep/70 uppercase lg:flex" aria-label="Cuộn xuống">
        Cuộn
        <span className="relative h-12 w-7 rounded-full border-2 border-ocean-deep/40">
          <motion.span className="absolute top-2 left-1/2 h-2.5 w-1 -translate-x-1/2 rounded-full bg-ocean-deep" animate={reduced ? undefined : { y: [0, 14, 0], opacity: [1, 0.2, 1] }} transition={{ repeat: Infinity, duration: 1.8 }} />
        </span>
        <ChevronDown className="size-4" />
      </a>
      {usingPhoto && (
        <p className="absolute right-3 bottom-20 z-10 max-w-[70%] truncate rounded-full bg-black/30 px-3 py-1 text-[10px] text-white/90 backdrop-blur sm:bottom-24 sm:text-[11px]" title={photoCredit(HERO_PHOTO)}>
          Ảnh minh hoạ · {HERO_PHOTO.place} · {HERO_PHOTO.author} ({HERO_PHOTO.license})
        </p>
      )}
      <OceanWaves />
      <Modal open={video} onOpenChange={setVideo} title="Video trải nghiệm biển Quỳnh" size="xl">
        <ExperienceFilm videoUrl={hero.videoUrl} />
      </Modal>
    </section>
  );
}

export function HeroSearch() {
  return (
    <div id="search" className="relative z-20 -mt-16 scroll-mt-24 md:-mt-14">
      <div className="container-x">
        <div className="rounded-[32px] border border-white bg-white/95 p-3 shadow-lift backdrop-blur">
          <SearchBox variant="solid" />
        </div>
      </div>
    </div>
  );
}
