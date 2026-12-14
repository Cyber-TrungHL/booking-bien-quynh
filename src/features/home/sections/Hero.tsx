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

gsap.registerPlugin(ScrollTrigger);

/** Lớp nền hero vẽ bằng SVG – parallax nhiều lớp, không cần tải ảnh/video. */
function HeroScene() {
  return (
    <svg viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full" aria-hidden>
      <defs>
        <linearGradient id="h-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#061a2e" />
          <stop offset=".45" stopColor="#1d4f78" />
          <stop offset=".72" stopColor="#e7889a" />
          <stop offset="1" stopColor="#ffc58a" />
        </linearGradient>
        <radialGradient id="h-sun" cx=".5" cy=".5" r=".5">
          <stop offset="0" stopColor="#fff3cf" />
          <stop offset=".35" stopColor="#ffd38a" stopOpacity=".9" />
          <stop offset="1" stopColor="#ff9f43" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="h-sea1" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3b7fae" />
          <stop offset="1" stopColor="#0b4a75" />
        </linearGradient>
        <linearGradient id="h-sea2" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0d5c8f" />
          <stop offset="1" stopColor="#053456" />
        </linearGradient>
        <linearGradient id="h-sea3" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#063d63" />
          <stop offset="1" stopColor="#021a2c" />
        </linearGradient>
        <linearGradient id="h-shine" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffe2a8" stopOpacity=".85" />
          <stop offset="1" stopColor="#ffe2a8" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect className="hero-sky" width="1600" height="1000" fill="url(#h-sky)" />
      <g className="hero-sun">
        <circle cx="1060" cy="600" r="330" fill="url(#h-sun)" style={{ transformOrigin: '1060px 600px', animation: 'sun-pulse 6s ease-in-out infinite' }} />
        <circle cx="1060" cy="600" r="70" fill="#fff1cc" />
        {Array.from({ length: 14 }).map((_, i) => (
          <rect key={i} x="1058" y="330" width="4" height="150" rx="2" fill="#ffe7b0" opacity=".18" transform={`rotate(${i * (360 / 14)} 1060 600)`} />
        ))}
      </g>
      <g className="hero-clouds" opacity=".5">
        <ellipse cx="300" cy="260" rx="220" ry="22" fill="#fff" opacity=".25" />
        <ellipse cx="760" cy="200" rx="160" ry="14" fill="#fff" opacity=".2" />
        <ellipse cx="1350" cy="310" rx="200" ry="18" fill="#ffd9c0" opacity=".35" />
      </g>
      <g className="hero-sea-far">
        <path d="M0 640 Q 400 628 800 640 T 1600 640 V1000 H0 Z" fill="url(#h-sea1)" />
        <rect x="1000" y="640" width="120" height="360" fill="url(#h-shine)" opacity=".7" />
        <g fill="#061a2e" opacity=".85">
          <path d="M310 650 l60 0 l-8 9 l-46 0 z M338 650 v-30 l18 26 z" />
          <path d="M1290 655 l44 0 l-6 7 l-34 0 z M1310 655 v-22 l14 19 z" />
        </g>
      </g>
      <g className="hero-sea-mid">
        <path d="M0 720 C 200 700 400 740 600 720 S 1000 700 1200 722 S 1500 735 1600 715 V1000 H0 Z" fill="url(#h-sea2)" />
      </g>
      <g className="hero-sea-near">
        <path d="M0 820 C 260 790 520 850 800 815 S 1300 790 1600 830 V1000 H0 Z" fill="url(#h-sea3)" />
        <path d="M0 820 C 260 790 520 850 800 815 S 1300 790 1600 830" stroke="#90E0EF" strokeOpacity=".35" strokeWidth="3" fill="none" />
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
    <section ref={root} className="relative h-[100svh] min-h-[640px] overflow-hidden bg-navy text-white" aria-label="Giới thiệu">
      <div className="hero-mask absolute inset-0">
        {hero.videoUrl ? (
          <video className="absolute inset-0 size-full object-cover" src={hero.videoUrl} autoPlay muted loop playsInline poster={hero.imageUrl || undefined} />
        ) : hero.imageUrl ? (
          <img src={hero.imageUrl} alt="Biển Quỳnh" className="absolute inset-0 size-full object-cover" />
        ) : (
          <HeroScene />
        )}
        {/* Animated gradient overlay */}
        <div className="absolute inset-0 bg-[linear-gradient(120deg,rgba(3,43,68,.75),rgba(3,43,68,.15)_45%,rgba(255,159,67,.18))] bg-[length:200%_200%]" style={reduced ? undefined : { animation: 'shimmer 16s ease-in-out infinite alternate' }} />
        <div className="absolute inset-0 bg-gradient-to-b from-navy/40 via-transparent to-navy/70" />
        <FloatingParticles />
      </div>

      <div className="hero-content relative z-10 flex h-full flex-col justify-center">
        <div className="container-x pt-20">
          <motion.p initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3, duration: 0.8 }} className="eyebrow flex items-center gap-3 text-aqua">
            <span className="h-px w-10 bg-aqua" /> {hero.eyebrow}
          </motion.p>
          <h1 className="mt-5 font-serif text-[clamp(3.6rem,13vw,11rem)] leading-[0.92] font-semibold tracking-tight">
            <TextReveal text={hero.title} trigger="mount" delay={0.35} stagger={0.12} wordClassName="text-gradient" />
          </h1>
          <TextReveal as="p" text={hero.subtitle} trigger="mount" delay={0.8} stagger={0.035} className="mt-5 block max-w-2xl font-serif text-2xl text-white/95 italic sm:text-3xl" />
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.2, duration: 1 }} className="mt-5 max-w-xl text-base leading-7 text-white/75">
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
              <Button asChild size="lg" variant="glass">
                <Link to="/stays">{hero.secondaryCta}</Link>
              </Button>
            </Magnetic>
            <Magnetic className="hero-cta">
              <button onClick={() => setVideo(true)} className="group flex items-center gap-3 rounded-full py-2 pr-4 pl-2 text-sm font-semibold text-white/90 transition hover:text-white" aria-label={hero.videoCta}>
                <span className="relative grid size-12 place-items-center rounded-full bg-white/15 backdrop-blur">
                  <span className="absolute inset-0 animate-ping rounded-full bg-white/20" />
                  <Play className="size-5 fill-white" />
                </span>
                {hero.videoCta}
              </button>
            </Magnetic>
          </div>
        </div>
      </div>

      <a href="#search" className="absolute bottom-28 left-1/2 z-10 hidden -translate-x-1/2 flex-col items-center gap-2 text-xs tracking-[0.3em] text-white/70 uppercase md:flex" aria-label="Cuộn xuống">
        Cuộn
        <span className="relative h-12 w-7 rounded-full border-2 border-white/50">
          <motion.span className="absolute top-2 left-1/2 h-2.5 w-1 -translate-x-1/2 rounded-full bg-white" animate={reduced ? undefined : { y: [0, 14, 0], opacity: [1, 0.2, 1] }} transition={{ repeat: Infinity, duration: 1.8 }} />
        </span>
        <ChevronDown className="size-4" />
      </a>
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
        <div className="rounded-[32px] bg-gradient-to-br from-ocean-deep via-[#064a77] to-ocean p-3 shadow-lift">
          <SearchBox variant="glass" />
        </div>
      </div>
    </div>
  );
}
