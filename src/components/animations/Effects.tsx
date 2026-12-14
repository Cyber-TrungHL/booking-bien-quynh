import { useEffect, useRef, useState, type CSSProperties, type ElementType, type ReactNode } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motion, useInView, useMotionValue, useSpring, useTransform } from 'motion/react';
import { useIsDesktop, useReducedMotion } from '@/hooks/useMotion';
import { cn } from '@/utils/format';

gsap.registerPlugin(ScrollTrigger);

/* ========================= Magnetic ========================= */
/** Phần tử bị "hút" nhẹ theo con trỏ (desktop). Chỉ dùng transform. */
export function Magnetic({ children, strength = 0.35, className }: { children: ReactNode; strength?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const desktop = useIsDesktop();
  useEffect(() => {
    const el = ref.current;
    if (!el || reduced || !desktop) return;
    const xTo = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'elastic.out(1, 0.4)' });
    const yTo = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'elastic.out(1, 0.4)' });
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      xTo((e.clientX - (r.left + r.width / 2)) * strength);
      yTo((e.clientY - (r.top + r.height / 2)) * strength);
    };
    const leave = () => {
      xTo(0);
      yTo(0);
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', leave);
    return () => {
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerleave', leave);
    };
  }, [reduced, desktop, strength]);
  return (
    <div ref={ref} className={cn('inline-block will-change-transform', className)}>
      {children}
    </div>
  );
}

/* ========================= Cursor follower ========================= */
export function CursorFollower() {
  const dot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const desktop = useIsDesktop();
  const reduced = useReducedMotion();
  useEffect(() => {
    if (!desktop || reduced || !dot.current || !ring.current) return;
    const dx = gsap.quickTo(dot.current, 'x', { duration: 0.12 });
    const dy = gsap.quickTo(dot.current, 'y', { duration: 0.12 });
    const rx = gsap.quickTo(ring.current, 'x', { duration: 0.45, ease: 'power3' });
    const ry = gsap.quickTo(ring.current, 'y', { duration: 0.45, ease: 'power3' });
    const r = ring.current;
    const move = (e: PointerEvent) => {
      dx(e.clientX);
      dy(e.clientY);
      rx(e.clientX);
      ry(e.clientY);
      const t = e.target as HTMLElement | null;
      const interactive = !!t?.closest('a,button,[role=button],[data-cursor="hover"],input,select,textarea,label');
      r.dataset.active = interactive ? '1' : '0';
    };
    const down = () => gsap.to(r, { scale: 0.8, duration: 0.15 });
    const up = () => gsap.to(r, { scale: 1, duration: 0.3 });
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('pointerdown', down);
    window.addEventListener('pointerup', up);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerdown', down);
      window.removeEventListener('pointerup', up);
    };
  }, [desktop, reduced]);
  if (!desktop || reduced) return null;
  return (
    <>
      <div ref={dot} className="cursor-follower pointer-events-none fixed top-0 left-0 z-[90] -mt-1 -ml-1 size-2 rounded-full bg-turquoise mix-blend-difference" aria-hidden />
      <div
        ref={ring}
        className="cursor-follower pointer-events-none fixed top-0 left-0 z-[90] -mt-5 -ml-5 size-10 rounded-full border border-turquoise/60 transition-[width,height,margin,background-color,border-color] duration-300 data-[active='1']:-mt-8 data-[active='1']:-ml-8 data-[active='1']:size-16 data-[active='1']:border-sunset/70 data-[active='1']:bg-sunset/10"
        aria-hidden
      />
    </>
  );
}

/* ========================= Scroll progress ========================= */
export function ScrollProgress() {
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!bar.current) return;
    const st = ScrollTrigger.create({
      start: 0,
      end: 'max',
      onUpdate: (self) => {
        if (bar.current) bar.current.style.transform = `scaleX(${self.progress})`;
      },
    });
    return () => st.kill();
  }, []);
  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-[55] h-[3px]" aria-hidden>
      <div ref={bar} className="h-full origin-left scale-x-0 bg-gradient-to-r from-turquoise via-ocean to-sunset" />
    </div>
  );
}

/* ========================= Text reveal ========================= */
/**
 * Hiệu ứng tách chữ theo từ, mask reveal + stagger. Giữ nguyên văn bản cho trình đọc màn hình.
 */
export function TextReveal({
  text,
  as: Tag = 'span',
  className,
  wordClassName,
  delay = 0,
  stagger = 0.06,
  trigger = 'view',
}: {
  text: string;
  as?: ElementType;
  className?: string;
  wordClassName?: string;
  delay?: number;
  stagger?: number;
  trigger?: 'view' | 'mount';
}) {
  const ref = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const inView = useInView(ref, { once: true, margin: '0px 0px -10% 0px' });
  const show = trigger === 'mount' || inView;
  const words = text.split(' ');
  return (
    <Tag ref={ref} className={className} aria-label={text}>
      {words.map((w, i) => (
        <span key={i} aria-hidden className="inline-block overflow-hidden pb-[0.12em] align-bottom">
          <motion.span
            className={cn('inline-block will-change-transform', wordClassName)}
            initial={reduced ? false : { y: '110%', rotate: 4 }}
            animate={show ? { y: '0%', rotate: 0 } : undefined}
            transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1], delay: delay + i * stagger }}
          >
            {w}
            {i < words.length - 1 ? ' ' : ''}
          </motion.span>
        </span>
      ))}
    </Tag>
  );
}

/* ========================= Fade/slide in ========================= */
export function Reveal({ children, className, delay = 0, y = 28, as = 'div' }: { children: ReactNode; className?: string; delay?: number; y?: number; as?: 'div' | 'section' | 'li' | 'article' }) {
  const reduced = useReducedMotion();
  const M = motion[as];
  return (
    <M
      className={className}
      initial={reduced ? false : { opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '0px 0px -8% 0px' }}
      transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1], delay }}
    >
      {children}
    </M>
  );
}

/* ========================= Counter ========================= */
export function AnimatedCounter({ value, duration = 1.6, suffix = '', className }: { value: number; duration?: number; suffix?: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const reduced = useReducedMotion();
  const [n, setN] = useState(reduced ? value : 0);
  useEffect(() => {
    if (!inView || reduced) {
      setN(value);
      return;
    }
    const o = { v: 0 };
    const t = gsap.to(o, { v: value, duration, ease: 'power3.out', onUpdate: () => setN(Math.round(o.v)) });
    return () => {
      t.kill();
    };
  }, [inView, value, duration, reduced]);
  return (
    <span ref={ref} className={cn('tabular-nums', className)}>
      {n.toLocaleString('vi-VN')}
      {suffix}
    </span>
  );
}

/* ========================= Tilt card ========================= */
export function TiltCard({ children, className, max = 7 }: { children: ReactNode; className?: string; max?: number }) {
  const desktop = useIsDesktop();
  const reduced = useReducedMotion();
  const mx = useMotionValue(0.5);
  const my = useMotionValue(0.5);
  const rx = useSpring(useTransform(my, [0, 1], [max, -max]), { stiffness: 200, damping: 20 });
  const ry = useSpring(useTransform(mx, [0, 1], [-max, max]), { stiffness: 200, damping: 20 });
  const glare = useTransform([mx, my], ([x, y]) => `radial-gradient(circle at ${Number(x) * 100}% ${Number(y) * 100}%, rgba(255,255,255,.28), transparent 55%)`);
  const enabled = desktop && !reduced;
  return (
    <motion.div
      className={cn('relative [transform-style:preserve-3d]', className)}
      style={enabled ? { rotateX: rx, rotateY: ry, transformPerspective: 900 } : undefined}
      onPointerMove={(e) => {
        if (!enabled) return;
        const r = e.currentTarget.getBoundingClientRect();
        mx.set((e.clientX - r.left) / r.width);
        my.set((e.clientY - r.top) / r.height);
      }}
      onPointerLeave={() => {
        mx.set(0.5);
        my.set(0.5);
      }}
    >
      {children}
      {enabled && (
        <motion.div
          aria-hidden
          className="pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          style={{ background: glare }}
        />
      )}
    </motion.div>
  );
}

/* ========================= Floating particles ========================= */
export function FloatingParticles({ count = 22, className }: { count?: number; className?: string }) {
  const reduced = useReducedMotion();
  const [items] = useState(() =>
    Array.from({ length: count }, (_, i) => ({
      left: `${(i * 37) % 100}%`,
      size: 2 + ((i * 7) % 5),
      delay: (i * 0.73) % 12,
      dur: 12 + ((i * 3) % 10),
      dx: `${((i * 13) % 60) - 30}px`,
    })),
  );
  if (reduced) return null;
  return (
    <div className={cn('pointer-events-none absolute inset-0 overflow-hidden', className)} aria-hidden>
      {items.map((p, i) => (
        <span
          key={i}
          className="absolute bottom-[-10px] rounded-full bg-white/70 blur-[0.5px]"
          style={{ left: p.left, width: p.size, height: p.size, animation: `drift ${p.dur}s linear ${p.delay}s infinite`, ['--dx' as string]: p.dx } as CSSProperties}
        />
      ))}
    </div>
  );
}

/* ========================= Ocean wave SVG ========================= */
export function OceanWaves({ className, color = '#FAFAFA' }: { className?: string; color?: string }) {
  const reduced = useReducedMotion();
  const layer = (opacity: number, dur: number, y: number, reverse = false) => (
    <svg viewBox="0 0 2880 120" preserveAspectRatio="none" className="absolute bottom-0 left-0 h-full w-[200%]" style={{ animation: reduced ? undefined : `wave ${dur}s linear infinite ${reverse ? 'reverse' : ''}`, transform: `translateY(${y}px)` }} aria-hidden>
      <path d="M0 60 C 240 10 480 110 720 60 S 1200 10 1440 60 S 1920 110 2160 60 S 2640 10 2880 60 V120 H0 Z" fill={color} opacity={opacity} />
    </svg>
  );
  return (
    <div className={cn('pointer-events-none absolute inset-x-0 bottom-0 h-24 overflow-hidden', className)} aria-hidden>
      {layer(0.35, 22, 6, true)}
      {layer(0.6, 16, 12)}
      {layer(1, 11, 22, true)}
    </div>
  );
}

/* ========================= Morphing blob ========================= */
const BLOBS = [
  'M421,309Q404,368,352,404Q300,440,237,437Q174,434,121,397Q68,360,62,295Q56,230,90,172Q124,114,187,82Q250,50,316,74Q382,98,410,164Q438,230,421,309Z',
  'M440,316Q410,382,346,410Q282,438,214,426Q146,414,103,358Q60,302,74,236Q88,170,137,121Q186,72,256,66Q326,60,377,111Q428,162,449,239Q470,316,440,316Z',
  'M402,301Q392,352,348,388Q304,424,244,428Q184,432,136,393Q88,354,80,292Q72,230,101,170Q130,110,192,92Q254,74,314,97Q374,120,393,185Q412,250,402,301Z',
];
export function MorphBlob({ className, color = '#00B4D8' }: { className?: string; color?: string }) {
  const ref = useRef<SVGPathElement>(null);
  const reduced = useReducedMotion();
  useEffect(() => {
    if (!ref.current || reduced) return;
    // Morph bằng cách nội suy giữa các path có cùng cấu trúc lệnh
    const el = ref.current;
    let i = 0;
    const id = window.setInterval(() => {
      i = (i + 1) % BLOBS.length;
      el.animate([{ d: `path("${el.getAttribute('d')}")` }, { d: `path("${BLOBS[i]}")` }] as unknown as Keyframe[], { duration: 3800, easing: 'ease-in-out', fill: 'forwards' });
      el.setAttribute('d', BLOBS[i]);
    }, 4000);
    return () => window.clearInterval(id);
  }, [reduced]);
  return (
    <svg viewBox="0 0 500 500" className={className} aria-hidden>
      <path ref={ref} d={BLOBS[0]} fill={color} />
    </svg>
  );
}
