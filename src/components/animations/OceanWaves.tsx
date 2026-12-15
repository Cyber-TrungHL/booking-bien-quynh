import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useReducedMotion } from '@/hooks/useMotion';
import { cn } from '@/utils/format';

/* =====================================================================
 * Dải sóng nhiều lớp cho cạnh dưới Hero.
 *
 * - Mỗi lớp là một <div> rộng 2 "ô sóng" (tile), tô màu bằng background và
 *   cắt hình bằng mask-image (SVG). Vì dùng mask nên lớp kính được
 *   backdrop-filter: blur thật theo đúng đường sóng.
 * - Đường sóng là spline Catmull-Rom tuần hoàn: điểm đầu/cuối của mỗi ô có
 *   cùng cao độ và cùng tiếp tuyến, nên trượt -50% sẽ lặp vô tận không lộ mối nối.
 * - Hai chuyển động tách ra hai phần tử để transform không đè nhau:
 *   lớp ngoài nhấp nhô (translateY), lớp trong trôi ngang (translate3d X).
 * ===================================================================== */

const TILE = 1440; // chiều rộng 1 ô sóng trong hệ toạ độ SVG
const H = 120; // chiều cao viewBox

type Pt = readonly [x: number, y: number];

/** Path khép kín cho 2 ô liên tiếp (0 → 2*TILE) từ các điểm của 1 ô. */
function wavePath(points: readonly Pt[], closed = true) {
  const n = points.length;
  // Lặp điểm ra 4 ô (-1..2) để có điểm lân cận cho Catmull-Rom ở hai đầu.
  const pts: Pt[] = [];
  for (let k = -1; k <= 2; k++) for (const [x, y] of points) pts.push([x + k * TILE, y]);
  pts.push([3 * TILE, points[0][1]]);
  const r = (v: number) => Math.round(v * 10) / 10;
  let d = `M0 ${points[0][1]}`;
  for (let i = n; i < 3 * n; i++) {
    const [p0, p1, p2, p3] = [pts[i - 1], pts[i], pts[i + 1], pts[i + 2]];
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C${r(c1x)} ${r(c1y)} ${r(c2x)} ${r(c2y)} ${r(p2[0])} ${r(p2[1])}`;
  }
  return closed ? `${d} V${H} H0 Z` : d;
}

const svgUrl = (inner: string) =>
  `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${TILE * 2} ${H}' preserveAspectRatio='none'>${inner}</svg>`)}")`;

/** Hình dáng các lớp: ít điểm, khoảng cách không đều → sóng dài, thoải, "hữu cơ". */
const SHAPES = {
  back: [[0, 40], [400, 16], [860, 50], [1180, 28]],
  mid: [[0, 58], [330, 74], [760, 38], [1120, 64]],
  glass: [[0, 74], [480, 52], [930, 80], [1250, 62]],
  front: [[0, 92], [540, 80], [1000, 98], [1270, 86]],
} satisfies Record<string, Pt[]>;

const MASKS = Object.fromEntries(
  Object.entries(SHAPES).map(([k, pts]) => [k, svgUrl(`<path d='${wavePath(pts)}' fill='black'/>`)]),
) as Record<keyof typeof SHAPES, string>;
const CREST = wavePath(SHAPES.glass, false);

type Layer = {
  key: keyof typeof SHAPES;
  background: string;
  drift: number; // giây cho 1 ô
  reverse?: boolean;
  bob: number; // giây cho 1 nhịp nhấp nhô
  lift: number; // px
  glass?: boolean;
};

function layersFor(color: string, variant: 'glass' | 'tonal'): Layer[] {
  const mix = (p: number) => `color-mix(in srgb, ${color} ${p}%, transparent)`;
  const light = variant === 'glass';
  return [
    { key: 'back', background: light ? 'rgb(255 255 255 / 0.25)' : mix(25), drift: 24, bob: 7, lift: 5 },
    { key: 'mid', background: light ? 'linear-gradient(to bottom, rgb(214 238 247 / 0.5), rgb(255 255 255 / 0.35))' : mix(45), drift: 14, reverse: true, bob: 5.5, lift: 4 },
    {
      key: 'glass',
      background: light ? 'linear-gradient(to bottom, rgb(255 255 255 / 0.6), rgb(255 255 255 / 0.3) 45%, rgb(255 255 255 / 0.5))' : mix(70),
      drift: 19,
      bob: 6.5,
      lift: 4,
      glass: light,
    },
    { key: 'front', background: color, drift: 32, reverse: true, bob: 8, lift: 2 },
  ];
}

/**
 * Dải sóng chuyển động, đặt ở cạnh dưới một section `relative`.
 * @param color  màu lớp đặc dưới cùng — PHẢI trùng màu nền section kế tiếp.
 * @param variant 'glass' (lớp trắng trong suốt, cho nền ảnh/tối) hoặc 'tonal' (các lớp cùng sắc với `color`).
 * @param className ghi đè chiều cao/vị trí; mặc định 64px (mobile) → 140px (desktop).
 */
export function OceanWaves({ className, color = '#fafafa', variant = 'glass' }: { className?: string; color?: string; variant?: 'glass' | 'tonal' }) {
  const reduced = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);

  // Tạm dừng animation khi dải sóng ra khỏi màn hình (tiết kiệm GPU/pin).
  useEffect(() => {
    const el = ref.current;
    if (!el || reduced || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { rootMargin: '120px' });
    io.observe(el);
    return () => io.disconnect();
  }, [reduced]);

  const play: CSSProperties['animationPlayState'] = visible ? 'running' : 'paused';

  return (
    <div
      ref={ref}
      aria-hidden
      className={cn('pointer-events-none absolute inset-x-0 -bottom-px z-[1] h-16 overflow-hidden sm:h-20 md:h-[110px] lg:h-[140px]', className)}
    >
      {layersFor(color, variant).map((l) => (
        <div
          key={l.key}
          className="absolute inset-x-0 top-0 -bottom-2"
          style={reduced ? undefined : { animation: `wave-bob ${l.bob}s ease-in-out infinite alternate`, animationPlayState: play, ['--wave-lift' as string]: `${-l.lift}px` }}
        >
          <div
            className="absolute inset-y-0 left-0 w-[340%] will-change-transform sm:w-[260%] lg:w-[200%]"
            style={{
              background: l.background,
              maskImage: MASKS[l.key],
              WebkitMaskImage: MASKS[l.key],
              maskSize: '100% 100%',
              WebkitMaskSize: '100% 100%',
              maskRepeat: 'no-repeat',
              WebkitMaskRepeat: 'no-repeat',
              backdropFilter: l.glass ? 'blur(8px) saturate(1.2)' : undefined,
              WebkitBackdropFilter: l.glass ? 'blur(8px) saturate(1.2)' : undefined,
              animation: reduced ? undefined : `wave-drift ${l.drift}s linear infinite${l.reverse ? ' reverse' : ''}`,
              animationPlayState: play,
            }}
          >
            {l.glass && (
              // Viền bọt sáng mảnh trên đỉnh lớp kính.
              <svg viewBox={`0 0 ${TILE * 2} ${H}`} preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible">
                <path d={CREST} fill="none" stroke="rgb(255 255 255 / 0.75)" strokeWidth={1.25} vectorEffect="non-scaling-stroke" />
              </svg>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
