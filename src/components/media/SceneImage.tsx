import { memo, useId, useState, type ReactNode } from 'react';
import type { ImageRef, SceneKind } from '@/types/models';
import { createRng } from '@/utils/id';
import { photoCredit, photoFor, photoUrl } from '@/data/photos';
import { cn } from '@/utils/format';

/**
 * ẢNH MINH HOẠ VECTOR (SVG) – tự sinh theo "scene" + "seed".
 * Hợp pháp 100%, nhẹ, không cần mạng, hiển thị nhất quán trên GitHub Pages.
 * Có thể thay bằng ảnh thật qua `image.url` (CMS / Đối tác).
 */

type Palette = { sky: [string, string, string]; sea: [string, string, string]; sun: string; glow: string; sand: string; ink: string };

const PALETTES: Record<'dawn' | 'day' | 'dusk' | 'night', Palette> = {
  dawn: { sky: ['#7cc6ea', '#ffd9c7', '#fff3e0'], sea: ['#4fb8dd', '#1f93c2', '#0e719c'], sun: '#fff4d1', glow: '#ffcfa6', sand: '#f8e8cf', ink: '#1e4b66' },
  day: { sky: ['#38bdf8', '#9fe4f7', '#effbff'], sea: ['#2dd4e8', '#08a5c8', '#0485aa'], sun: '#fffbe6', glow: '#fff3c4', sand: '#fbf1dc', ink: '#164e63' },
  dusk: { sky: ['#7a9be0', '#f7a9a0', '#ffd8a3'], sea: ['#e8a184', '#a3708d', '#56578a'], sun: '#fff0c2', glow: '#ffb46b', sand: '#f3d8b8', ink: '#3a2c4f' },
  night: { sky: ['#030d1a', '#08223a', '#123b5c'], sea: ['#0b2f4a', '#061e33', '#020c17'], sun: '#f5f1e0', glow: '#9cc9e8', sand: '#2a3a48', ink: '#020a12' },
};

const SCENE_TIME: Record<SceneKind, keyof typeof PALETTES> = {
  sunrise: 'dawn', sunset: 'dusk', beach: 'day', village: 'day', boats: 'day', seafood: 'day', room: 'day', pool: 'day',
  villa: 'day', aerial: 'day', night: 'night', market: 'dawn', camping: 'day', food: 'day', lagoon: 'day',
};

function wavePath(y: number, amp: number, len: number, phase: number, w = 1600, h = 520) {
  let d = `M0 ${y}`;
  for (let x = 0; x <= w; x += len / 2) {
    const k = (x / (len / 2)) % 2 === 0 ? 1 : -1;
    d += ` Q ${x + len / 4} ${y + amp * k * (1 + Math.sin(phase + x / 300) * 0.25)} ${x + len / 2} ${y}`;
  }
  return `${d} L ${w} ${h} L 0 ${h} Z`;
}

function Boat({ x, y, s, color }: { x: number; y: number; s: number; color: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-40 0 L40 0 L28 14 L-30 14 Z" fill={color} />
      <path d="M-2 0 L-2 -46" stroke={color} strokeWidth="2.4" />
      <path d="M0 -44 L26 -6 L0 -6 Z" fill={color} opacity=".85" />
    </g>
  );
}

function Palm({ x, y, s, color }: { x: number; y: number; s: number; color: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} fill="none" stroke={color} strokeLinecap="round">
      <path d="M0 0 C 4 -40, 10 -80, 2 -120" strokeWidth="6" />
      <g strokeWidth="5">
        <path d="M2 -120 C -20 -130, -45 -122, -60 -105" />
        <path d="M2 -120 C 25 -132, 50 -124, 62 -104" />
        <path d="M2 -120 C -8 -145, -30 -150, -44 -146" />
        <path d="M2 -120 C 14 -146, 36 -150, 48 -142" />
        <path d="M2 -120 C 0 -140, 4 -158, 10 -164" />
      </g>
    </g>
  );
}

function Casuarina({ x, y, s, color }: { x: number; y: number; s: number; color: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} fill={color}>
      <rect x="-3" y="-60" width="6" height="60" />
      <path d="M0 -150 C 22 -110, 30 -80, 26 -56 L -26 -56 C -30 -80, -22 -110, 0 -150 Z" />
    </g>
  );
}

function SceneSvg({ scene, seed, title }: { scene: SceneKind; seed: number; title: string }) {
  const uidv = useId().replace(/:/g, '');
  const rng = createRng(seed * 7919 + scene.length * 31);
  const p = PALETTES[SCENE_TIME[scene]];
  const horizon = 250 + rng.int(-25, 30);
  const sunX = 300 + rng.int(-180, 520);
  const sunY = horizon - rng.int(30, 110);
  const id = (k: string) => `${k}-${uidv}`;
  const stars = scene === 'night' || scene === 'camping' ? Array.from({ length: 60 }, () => [rng.int(0, 1600), rng.int(0, horizon - 20), rng.next() * 1.6 + 0.3]) : [];
  const boats = Array.from({ length: scene === 'boats' || scene === 'village' ? 6 : 2 }, () => ({ x: rng.int(80, 1500), y: horizon + rng.int(10, 60), s: rng.next() * 0.5 + 0.4 }));

  const sky = (
    <>
      <defs>
        <linearGradient id={id('sky')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={p.sky[0]} />
          <stop offset=".62" stopColor={p.sky[1]} />
          <stop offset="1" stopColor={p.sky[2]} />
        </linearGradient>
        <linearGradient id={id('sea')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={p.sea[0]} />
          <stop offset=".5" stopColor={p.sea[1]} />
          <stop offset="1" stopColor={p.sea[2]} />
        </linearGradient>
        <radialGradient id={id('glow')} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={p.glow} stopOpacity=".85" />
          <stop offset="1" stopColor={p.glow} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={id('sand')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={p.sand} />
          <stop offset="1" stopColor="#d9bf98" />
        </linearGradient>
        <linearGradient id={id('shine')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={p.sun} stopOpacity=".7" />
          <stop offset="1" stopColor={p.sun} stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect width="1600" height="1000" fill={`url(#${id('sky')})`} />
      {stars.map(([x, y, r], i) => (
        <circle key={i} cx={x} cy={y} r={r} fill="#fff" opacity={0.4 + (i % 5) * 0.12} />
      ))}
      <circle cx={sunX} cy={sunY} r={210} fill={`url(#${id('glow')})`} />
      <circle cx={sunX} cy={sunY} r={scene === 'night' ? 34 : 52} fill={p.sun} />
      {Array.from({ length: 4 }).map((_, i) => (
        <ellipse key={i} cx={rng.int(0, 1600)} cy={rng.int(40, horizon - 60)} rx={rng.int(90, 220)} ry={rng.int(10, 22)} fill="#fff" opacity={scene === 'night' ? 0.04 : 0.22} />
      ))}
    </>
  );

  const sea = (
    <>
      <path d={wavePath(horizon, 4, 260, rng.next() * 6)} fill={`url(#${id('sea')})`} />
      <rect x={sunX - 60} y={horizon} width="120" height="260" fill={`url(#${id('shine')})`} opacity=".55" />
      <path d={wavePath(horizon + 60, 8, 320, rng.next() * 6)} fill={p.sea[1]} opacity=".45" />
      <path d={wavePath(horizon + 130, 10, 380, rng.next() * 6)} fill={p.sea[2]} opacity=".5" />
    </>
  );

  const beach = (
    <>
      <path d={`M0 ${horizon + 170} C 400 ${horizon + 130}, 900 ${horizon + 210}, 1600 ${horizon + 150} L1600 1000 L0 1000 Z`} fill={`url(#${id('sand')})`} />
      <path d={`M0 ${horizon + 172} C 400 ${horizon + 132}, 900 ${horizon + 212}, 1600 ${horizon + 152}`} stroke="#fff" strokeOpacity=".7" strokeWidth="5" fill="none" />
    </>
  );

  let body: ReactNode;
  switch (scene) {
    case 'room':
      body = (
        <>
          <rect width="1600" height="1000" fill="#efe4d3" />
          <rect x="420" y="90" width="760" height="420" rx="14" fill={`url(#${id('sky')})`} />
          <g clipPath={`url(#${id('win')})`}>
            <clipPath id={id('win')}>
              <rect x="420" y="90" width="760" height="420" rx="14" />
            </clipPath>
            <circle cx="900" cy="250" r="40" fill={p.sun} />
            <path d={`M420 300 Q 800 290 1180 300 L1180 510 L420 510 Z`} fill={`url(#${id('sea')})`} />
          </g>
          <rect x="420" y="90" width="760" height="420" rx="14" fill="none" stroke="#fff" strokeWidth="16" />
          <path d="M800 90 V510" stroke="#fff" strokeWidth="10" />
          <rect x="0" y="640" width="1600" height="360" fill="#d8c3a3" />
          <rect x="360" y="560" width="880" height="180" rx="30" fill="#fff" />
          <rect x="360" y="520" width="880" height="80" rx="30" fill="#e9f4f8" />
          <rect x="430" y="490" width="220" height="80" rx="24" fill="#fff" stroke="#e6e6e6" />
          <rect x="950" y="490" width="220" height="80" rx="24" fill="#fff" stroke="#e6e6e6" />
          <rect x="360" y="620" width="880" height="40" fill={p.sea[0]} opacity=".55" />
          <rect x="180" y="600" width="140" height="140" rx="12" fill="#b99c76" />
          <circle cx="250" cy="560" r="44" fill="#4d8c5b" />
        </>
      );
      break;
    case 'pool':
      body = (
        <>
          {sky}
          {sea}
          <rect x="0" y={horizon + 120} width="1600" height="800" fill="#f3ece2" />
          <path d={`M120 ${horizon + 170} H1480 L1380 ${horizon + 470} H220 Z`} fill="#5fd3ea" />
          <path d={`M120 ${horizon + 170} H1480 L1380 ${horizon + 470} H220 Z`} fill="none" stroke="#fff" strokeWidth="10" />
          {Array.from({ length: 6 }).map((_, i) => (
            <path key={i} d={`M${260 + i * 180} ${horizon + 230 + (i % 2) * 70} q 30 -10 60 0 t 60 0`} stroke="#fff" strokeOpacity=".7" strokeWidth="5" fill="none" />
          ))}
          {[0, 1, 2].map((i) => (
            <g key={i} transform={`translate(${300 + i * 420} ${horizon + 560})`}>
              <rect x="-90" y="0" width="180" height="26" rx="8" fill="#fff" />
              <rect x="40" y="-40" width="60" height="50" rx="8" fill="#fff" transform="rotate(-30 70 -15)" />
            </g>
          ))}
          <Palm x={1500} y={horizon + 520} s={1.6} color="#1f4d3a" />
          <Palm x={90} y={horizon + 540} s={1.3} color="#24573f" />
        </>
      );
      break;
    case 'villa':
      body = (
        <>
          {sky}
          {sea}
          {beach}
          <g transform={`translate(${rng.int(500, 800)} ${horizon + 120})`}>
            <rect x="-260" y="0" width="520" height="220" fill="#fbf4ea" />
            <path d="M-300 0 L0 -140 L300 0 Z" fill={p.ink} opacity=".85" />
            <rect x="-200" y="60" width="120" height="160" fill={p.sea[0]} opacity=".6" />
            <rect x="-40" y="60" width="240" height="90" fill={p.glow} opacity=".55" />
            <rect x="-260" y="210" width="520" height="16" fill="#cbb08c" />
          </g>
          <Palm x={260} y={horizon + 360} s={1.4} color={p.ink} />
          <Palm x={1360} y={horizon + 380} s={1.7} color={p.ink} />
        </>
      );
      break;
    case 'seafood':
    case 'food':
      body = (
        <>
          <rect width="1600" height="1000" fill="#7a5235" />
          {Array.from({ length: 9 }).map((_, i) => (
            <rect key={i} x="0" y={i * 112} width="1600" height="6" fill="#5f3e27" opacity=".6" />
          ))}
          <circle cx="800" cy="500" r="330" fill="#f6efe3" />
          <circle cx="800" cy="500" r="270" fill="#fff" />
          {scene === 'seafood' ? (
            <>
              <g transform="translate(700 470) rotate(-12)">
                <ellipse rx="120" ry="80" fill="#e8613c" />
                {[-1, 1].map((d) => (
                  <g key={d}>
                    <path d={`M${d * 100} -30 q ${d * 70} -60 ${d * 120} -20`} stroke="#d4512f" strokeWidth="16" fill="none" strokeLinecap="round" />
                    <circle cx={d * 225} cy={-52} r="30" fill="#e8613c" />
                    {[0, 1, 2].map((k) => (
                      <path key={k} d={`M${d * 90} ${10 + k * 22} l ${d * 70} ${20 + k * 8}`} stroke="#d4512f" strokeWidth="10" strokeLinecap="round" />
                    ))}
                  </g>
                ))}
              </g>
              {[0, 1, 2].map((k) => (
                <path key={k} d={`M${880 + k * 40} ${560 - k * 50} c 60 -10 110 30 100 80 c -30 -20 -70 -30 -100 -20 z`} fill="#ff9f6b" stroke="#e8613c" strokeWidth="4" />
              ))}
              <circle cx="640" cy="640" r="34" fill="#9bc46b" />
              <circle cx="980" cy="390" r="22" fill="#f7d44c" />
            </>
          ) : (
            <>
              <circle cx="800" cy="500" r="200" fill="#f2c57c" />
              <circle cx="800" cy="500" r="150" fill="#f8e2b6" />
              {Array.from({ length: 8 }).map((_, i) => (
                <circle key={i} cx={800 + Math.cos(i) * 110} cy={500 + Math.sin(i) * 110} r="22" fill={i % 2 ? '#e8613c' : '#7cb35b'} />
              ))}
            </>
          )}
          <rect x="1200" y="260" width="26" height="480" rx="12" fill="#c9c2b6" />
          <rect x="1260" y="260" width="22" height="480" rx="10" fill="#c9c2b6" />
          <circle cx="260" cy="760" r="100" fill="#fff" opacity=".9" />
          <circle cx="260" cy="760" r="70" fill={p.sea[0]} opacity=".35" />
        </>
      );
      break;
    case 'aerial':
      body = (
        <>
          <rect width="1600" height="1000" fill={`url(#${id('sea')})`} />
          <path d={`M0 0 H${560 + rng.int(-60, 60)} C 700 300, 520 600, 760 1000 H0 Z`} fill="#4c8a5c" />
          <path d={`M${560} 0 C 720 300, 560 620, 800 1000 L 900 1000 C 660 620, 820 300, 680 0 Z`} fill={`url(#${id('sand')})`} />
          {Array.from({ length: 7 }).map((_, i) => (
            <path key={i} d={`M${700 + i * 20} ${i * 30} C ${860 + i * 26} ${300 + i * 10}, ${700 + i * 22} ${620}, ${920 + i * 30} 1000`} stroke="#fff" strokeOpacity={0.55 - i * 0.07} strokeWidth={6 - i * 0.6} fill="none" />
          ))}
          {boats.map((b, i) => (
            <ellipse key={i} cx={1000 + (b.x % 500)} cy={(b.y * 2) % 900} rx="18" ry="6" fill="#fff" transform={`rotate(${30 + i * 20} ${1000 + (b.x % 500)} ${(b.y * 2) % 900})`} />
          ))}
          {Array.from({ length: 30 }).map((_, i) => (
            <circle key={i} cx={rng.int(20, 520)} cy={rng.int(20, 980)} r={rng.int(10, 26)} fill="#2f6b46" opacity=".8" />
          ))}
        </>
      );
      break;
    case 'market':
      body = (
        <>
          {sky}
          {sea}
          {beach}
          {[0, 1, 2, 3].map((i) => (
            <g key={i} transform={`translate(${220 + i * 380} ${horizon + 300})`}>
              <path d="M-140 0 Q 0 -110 140 0 Z" fill={i % 2 ? '#ff9f43' : '#0077b6'} />
              <rect x="-4" y="0" width="8" height="150" fill="#6b4a33" />
              <rect x="-120" y="110" width="240" height="40" rx="6" fill="#8b6a4a" />
              {[0, 1, 2, 3].map((k) => (
                <ellipse key={k} cx={-80 + k * 54} cy={106} rx="22" ry="10" fill={k % 2 ? '#c7d8e0' : '#e8a17c'} />
              ))}
            </g>
          ))}
          {boats.slice(0, 3).map((b, i) => (
            <Boat key={i} x={b.x} y={b.y} s={b.s} color={p.ink} />
          ))}
        </>
      );
      break;
    case 'camping':
      body = (
        <>
          {sky}
          {sea}
          {beach}
          {[0, 1, 2].map((i) => (
            <g key={i} transform={`translate(${380 + i * 380} ${horizon + 360 - i * 20})`}>
              <path d="M-120 0 L0 -150 L120 0 Z" fill={['#ff9f43', '#00b4d8', '#f5e8d3'][i]} />
              <path d="M-20 0 L0 -150 L20 0 Z" fill={p.ink} opacity=".35" />
            </g>
          ))}
          <g transform={`translate(800 ${horizon + 470})`}>
            <path d="M-26 0 Q 0 -90 26 0 Z" fill="#ffb347" />
            <path d="M-12 0 Q 0 -50 12 0 Z" fill="#fff3b0" />
            <circle r="140" fill={`url(#${id('glow')})`} opacity=".6" />
          </g>
          <Casuarina x={120} y={horizon + 420} s={1.4} color={p.ink} />
          <Casuarina x={1500} y={horizon + 430} s={1.6} color={p.ink} />
        </>
      );
      break;
    case 'lagoon':
      body = (
        <>
          {sky}
          <rect y={horizon} width="1600" height="800" fill={`url(#${id('sea')})`} />
          <rect x={sunX - 50} y={horizon} width="100" height="500" fill={`url(#${id('shine')})`} opacity=".6" />
          {Array.from({ length: 12 }).map((_, i) => (
            <path key={i} d={`M${rng.int(0, 1500)} ${horizon + 40 + i * 30} h ${rng.int(60, 200)}`} stroke="#fff" strokeOpacity=".3" strokeWidth="3" />
          ))}
          {Array.from({ length: 10 }).map((_, i) => (
            <Casuarina key={i} x={i * 170 + rng.int(-20, 20)} y={horizon + 6} s={0.5 + rng.next() * 0.3} color={p.ink} />
          ))}
          <Boat x={sunX + 180} y={horizon + 120} s={0.9} color={p.ink} />
        </>
      );
      break;
    default:
      body = (
        <>
          {sky}
          {sea}
          {scene !== 'night' && scene !== 'sunset' && scene !== 'sunrise' ? beach : null}
          {(scene === 'sunset' || scene === 'sunrise' || scene === 'night') && (
            <path d={`M0 ${horizon + 230} C 500 ${horizon + 190}, 1100 ${horizon + 260}, 1600 ${horizon + 210} L1600 1000 L0 1000 Z`} fill={p.ink} opacity=".92" />
          )}
          {boats.map((b, i) => (
            <Boat key={i} x={b.x} y={b.y} s={b.s} color={p.ink} />
          ))}
          {scene === 'village' &&
            Array.from({ length: 7 }).map((_, i) => (
              <g key={i} transform={`translate(${100 + i * 220} ${horizon + 300})`}>
                <rect x="-60" y="-50" width="120" height="70" fill={i % 2 ? '#f0d9b5' : '#dfe9ef'} />
                <path d="M-72 -50 L0 -100 L72 -50 Z" fill={i % 3 ? '#b5543c' : p.ink} />
              </g>
            ))}
          {scene === 'boats' &&
            Array.from({ length: 5 }).map((_, i) => (
              <g key={i} transform={`translate(${220 + i * 290} ${horizon + 330})`}>
                <ellipse rx="70" ry="44" fill={['#2a6f97', '#ff9f43', '#0077b6', '#c0392b', '#16a085'][i]} />
                <ellipse rx="56" ry="32" fill="#0d2a40" opacity=".35" />
              </g>
            ))}
          {(scene === 'beach' || scene === 'sunrise') && <Palm x={1460} y={horizon + 400} s={1.5} color={scene === 'beach' ? '#1f4d3a' : p.ink} />}
          {scene === 'sunset' && <Casuarina x={160} y={horizon + 240} s={1.3} color={p.ink} />}
        </>
      );
  }

  return (
    <svg viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full" role="img" aria-label={title}>
      {body}
    </svg>
  );
}

const MemoScene = memo(SceneSvg);

interface SceneImageProps {
  image?: Partial<ImageRef> | null;
  scene?: SceneKind;
  seed?: number;
  alt?: string;
  className?: string;
  /** Hiện nhãn "Ảnh minh hoạ" */
  label?: boolean;
  imgClassName?: string;
}

export function SceneImage({ image, scene, seed, alt, className, label = false, imgClassName }: SceneImageProps) {
  const [failed, setFailed] = useState(false);
  const s = image?.scene ?? scene ?? 'beach';
  const sd = image?.seed ?? seed ?? 1;
  const title = alt ?? image?.alt ?? 'Ảnh minh hoạ biển Quỳnh';
  // Ưu tiên: URL do CMS/đối tác nhập > ảnh chụp minh hoạ (Wikimedia Commons) > hình vẽ SVG
  const photo = !image?.url ? photoFor(s, sd) : null;
  const url = !failed ? (image?.url || (photo ? photoUrl(photo) : null)) : null;
  return (
    <div className={cn('relative overflow-hidden bg-aqua/30', className)}>
      {url ? (
        <img
          src={url}
          alt={photo ? `${title} (${photoCredit(photo)})` : title}
          title={photo ? photoCredit(photo) : undefined}
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          style={photo?.position ? { objectPosition: photo.position } : undefined}
          className={cn('absolute inset-0 size-full object-cover', imgClassName)}
        />
      ) : (
        <div className={cn('absolute inset-0', imgClassName)}>
          <MemoScene scene={s} seed={sd} title={title} />
        </div>
      )}
      {photo && url ? (
        <span className="pointer-events-none absolute top-2 left-2 max-w-[75%] truncate rounded-full bg-black/35 px-2 py-0.5 text-[10px] font-medium text-white/90 backdrop-blur">
          Ảnh minh hoạ · {photo.place}
        </span>
      ) : (
        label &&
        !url && (
          <span className="pointer-events-none absolute right-2 bottom-2 rounded-full bg-black/35 px-2 py-0.5 text-[10px] font-medium text-white/90 backdrop-blur">Ảnh minh hoạ</span>
        )
      )}
    </div>
  );
}
