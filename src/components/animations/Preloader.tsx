import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { LogoMark } from '@/components/brand/Logo';
import { useReducedMotion } from '@/hooks/useMotion';

interface Props {
  progress: number;
  ready: boolean;
  onDone: () => void;
}

/**
 * PRELOADER
 * - Logo vẽ bằng SVG path animation
 * - Sóng chuyển động
 * - Tiến trình 0 → 100% theo tài nguyên thật (seed DB + font), KHÔNG kéo dài giả tạo
 * - Mở màn: hai lớp nước kéo sang hai bên
 */
export function Preloader({ progress, ready, onDone }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(0);
  const reduced = useReducedMotion();
  const counter = useRef({ v: 0 });

  // Đếm số mượt tới progress hiện tại
  useEffect(() => {
    const tween = gsap.to(counter.current, {
      v: progress,
      duration: reduced ? 0 : 0.45,
      ease: 'power2.out',
      onUpdate: () => setShown(Math.round(counter.current.v)),
    });
    return () => {
      tween.kill();
    };
  }, [progress, reduced]);

  // Vẽ logo
  useEffect(() => {
    if (!root.current || reduced) return;
    const paths = root.current.querySelectorAll<SVGPathElement>('.bq-draw');
    paths.forEach((p) => {
      const len = p.getTotalLength?.() ?? 200;
      p.style.strokeDasharray = `${len}`;
      p.style.strokeDashoffset = `${len}`;
    });
    const tl = gsap.timeline();
    tl.to(paths, { strokeDashoffset: 0, duration: 0.9, ease: 'power2.inOut', stagger: 0.12 });
    tl.from(root.current.querySelector('circle'), { scale: 0, transformOrigin: '50% 50%', duration: 0.5, ease: 'back.out(2)' }, 0.25);
    return () => {
      tl.kill();
    };
  }, [reduced]);

  // Giữ onDone mới nhất trong ref để effect mở màn không bị chạy lại/huỷ giữa chừng khi App render lại
  const doneRef = useRef(onDone);
  useEffect(() => {
    doneRef.current = onDone;
  }, [onDone]);
  const started = useRef(false);

  // Mở màn khi sẵn sàng – chỉ chạy đúng một lần
  useEffect(() => {
    if (!ready || shown < 100 || !root.current || started.current) return;
    started.current = true;
    const finish = () => doneRef.current();
    const el = root.current;
    // Dự phòng: dù animation bị gián đoạn, preloader vẫn được gỡ bỏ
    window.setTimeout(finish, 2500);
    if (reduced) {
      gsap.to(el, { autoAlpha: 0, duration: 0.25, onComplete: finish });
      return;
    }
    const tl = gsap.timeline({ onComplete: finish, delay: 0.1 });
    tl.to(el.querySelector('.pl-content'), { y: -24, autoAlpha: 0, duration: 0.45, ease: 'power3.in' })
      .to(el.querySelector('.pl-left'), { xPercent: -101, duration: 0.9, ease: 'expo.inOut' }, '-=0.1')
      .to(el.querySelector('.pl-right'), { xPercent: 101, duration: 0.9, ease: 'expo.inOut' }, '<')
      .to(el.querySelectorAll('.pl-edge'), { autoAlpha: 0, duration: 0.3 }, '-=0.3');
  }, [ready, shown, reduced]);

  const wave = (fill: string) => (
    <svg viewBox="0 0 120 1000" preserveAspectRatio="none" className="pl-edge absolute top-0 h-full w-[60px]" aria-hidden>
      <path d="M0 0 C 60 80, 0 160, 60 240 S 0 400, 60 480 S 0 640, 60 720 S 0 880, 60 1000 L0 1000 Z" fill={fill} />
    </svg>
  );

  return (
    <div ref={root} data-preloader className="fixed inset-0 z-[100] overflow-hidden" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={shown} aria-label="Đang tải BOOKING BIỂN QUỲNH">
      <div className="pl-left absolute inset-y-0 left-0 w-1/2 bg-gradient-to-br from-ocean-deep via-[#04406a] to-ocean">
        <div className="absolute top-0 -right-[59px] h-full">{wave('#0566a0')}</div>
      </div>
      <div className="pl-right absolute inset-y-0 right-0 w-1/2 bg-gradient-to-bl from-ocean-deep via-[#04406a] to-ocean">
        <div className="absolute top-0 -left-[59px] h-full -scale-x-100">{wave('#0566a0')}</div>
      </div>
      <div className="pl-content relative z-10 grid h-full place-items-center text-white">
        <div className="flex flex-col items-center">
          <LogoMark className="size-24 drop-shadow-[0_10px_30px_rgba(0,180,216,0.45)]" animated />
          <p className="mt-6 font-display text-lg font-extrabold tracking-[0.3em]">BOOKING BIỂN QUỲNH</p>
          <p className="mt-2 font-serif text-sm text-white/70 italic">Chạm vào biển xanh – Khám phá vẻ đẹp quê hương</p>
          <div className="relative mt-10 h-14 w-64 overflow-hidden rounded-full border border-white/20 bg-white/5">
            <div className="absolute inset-y-0 left-0 overflow-hidden" style={{ width: `${shown}%`, transition: 'width .2s linear' }}>
              <svg viewBox="0 0 400 56" preserveAspectRatio="none" className="h-full w-[512px] animate-[wave_3s_linear_infinite]" aria-hidden>
                <path d="M0 28 Q 25 14 50 28 T 100 28 T 150 28 T 200 28 T 250 28 T 300 28 T 350 28 T 400 28 V56 H0 Z" fill="#00B4D8" opacity=".85" />
                <path d="M0 34 Q 25 22 50 34 T 100 34 T 150 34 T 200 34 T 250 34 T 300 34 T 350 34 T 400 34 V56 H0 Z" fill="#90E0EF" opacity=".6" />
              </svg>
            </div>
            <span className="absolute inset-0 grid place-items-center font-display text-sm font-bold tabular-nums">{shown}%</span>
          </div>
        </div>
      </div>
    </div>
  );
}
