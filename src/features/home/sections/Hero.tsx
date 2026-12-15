import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, CalendarDays, Compass, Minus, Plus, Users } from 'lucide-react';
import { toast } from 'sonner';
import { useReducedMotion } from '@/hooks/useMotion';
import { OceanWaves } from '@/components/animations/Effects';
import { useSearchStore } from '@/stores/uiStore';
import { photoById, photoCredit, photoUrl, type StockPhoto } from '@/data/photos';
import { addDays, todayISO } from '@/utils/date';
import { cn } from '@/utils/format';

/** Các khung hình trình chiếu Ken Burns (ảnh minh hoạ, có ghi nguồn). */
const FRAMES: StockPhoto[] = [photoById('cua-lo-sunrise'), photoById('quy-nhon-boat'), photoById('nhon-ly-boats')];
const EASE = [0.16, 1, 0.3, 1] as const;

function KenBurns() {
  const reduced = useReducedMotion();
  const [i, setI] = useState(0);
  useEffect(() => {
    if (reduced) return;
    const id = window.setInterval(() => setI((v) => (v + 1) % FRAMES.length), 7000);
    return () => window.clearInterval(id);
  }, [reduced]);
  const frame = FRAMES[i];
  return (
    <>
      <AnimatePresence initial={false}>
        <motion.div key={frame.id} className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 1.8, ease: 'easeInOut' }}>
          <img
            src={photoUrl(frame)}
            alt={photoCredit(frame)}
            fetchPriority={i === 0 ? 'high' : undefined}
            className="absolute inset-0 size-full object-cover will-change-transform"
            style={{ objectPosition: frame.position ?? '50% 50%', animation: reduced ? undefined : 'kenburns 14s ease-out forwards' }}
          />
        </motion.div>
      </AnimatePresence>
      <p className="absolute top-24 right-4 z-10 hidden max-w-[40%] truncate text-[10px] tracking-wide text-ivory/60 md:block" title={photoCredit(frame)}>
        Ảnh minh hoạ · {frame.place} · {frame.author} ({frame.license})
      </p>
    </>
  );
}

type Kind = 'experience' | 'stay' | 'tour';
const KINDS: { id: Kind; label: string }[] = [
  { id: 'experience', label: 'Trải nghiệm' },
  { id: 'stay', label: 'Lưu trú' },
  { id: 'tour', label: 'Tour' },
];

/** Thanh đặt nhanh nổi ở đáy Hero. */
function QuickBookingBar() {
  const navigate = useNavigate();
  const search = useSearchStore();
  const today = todayISO();
  const [kind, setKind] = useState<Kind>('experience');
  const [date, setDate] = useState(() => (search.checkIn && search.checkIn >= today ? search.checkIn : addDays(today, 7)));
  const [guests, setGuests] = useState(Math.max(1, search.adults));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!date || date < today) {
      toast.error('Vui lòng chọn ngày dự kiến từ hôm nay trở đi.');
      return;
    }
    if (kind === 'stay') {
      const checkOut = search.checkOut && search.checkOut > date ? search.checkOut : addDays(date, 1);
      search.set({ checkIn: date, checkOut, adults: guests });
      const q = new URLSearchParams({ checkIn: date, checkOut, adults: String(guests), children: String(search.children), rooms: String(search.rooms) });
      navigate(`/stays?${q.toString()}`);
      return;
    }
    search.set({ adults: guests });
    navigate(kind === 'tour' ? '/tours' : '/experiences');
  };

  const cell = 'flex items-center gap-3 px-5 py-3 lg:py-0';
  const label = 'block text-[10px] font-medium tracking-[0.2em] text-ivory/55 uppercase';
  return (
    <form
      onSubmit={submit}
      role="search"
      aria-label="Tìm và đặt nhanh"
      className="grid w-full grid-cols-2 overflow-hidden rounded-[28px] border border-white/15 bg-abyss/45 text-ivory shadow-[0_30px_80px_-30px_rgb(0_0_0/0.6)] backdrop-blur-xl lg:flex lg:h-[84px] lg:items-stretch lg:rounded-full lg:pl-3"
    >
      <fieldset className="col-span-2 flex items-center gap-1 border-b border-white/10 p-2 lg:border-r lg:border-b-0 lg:p-0 lg:pr-3">
        <legend className="sr-only">Bạn muốn làm gì?</legend>
        {KINDS.map((k) => (
          <button
            key={k.id}
            type="button"
            aria-pressed={kind === k.id}
            onClick={() => setKind(k.id)}
            className={cn('relative flex-1 rounded-full px-3 py-2.5 text-sm whitespace-nowrap transition-colors sm:px-4 lg:flex-none', kind === k.id ? 'text-abyss' : 'text-ivory/75 hover:text-ivory')}
          >
            {kind === k.id && <motion.span layoutId="qb-kind" className="absolute inset-0 rounded-full bg-ivory" transition={{ type: 'spring', stiffness: 380, damping: 32 }} />}
            <span className="relative font-medium">{k.label}</span>
          </button>
        ))}
      </fieldset>
      <label className={cn(cell, 'border-r border-white/10 lg:min-w-[190px]')}>
        <CalendarDays className="size-5 shrink-0 text-dawn" strokeWidth={1.5} />
        <span className="min-w-0 flex-1">
          <span className={label}>Ngày dự kiến</span>
          <input type="date" min={today} value={date} onChange={(e) => setDate(e.target.value)} className="w-full bg-transparent text-sm font-medium text-ivory outline-none [color-scheme:dark]" aria-label="Ngày dự kiến" />
        </span>
      </label>
      <div className={cn(cell, 'lg:min-w-[190px]')}>
        <Users className="size-5 shrink-0 text-dawn" strokeWidth={1.5} />
        <span className="min-w-0 flex-1">
          <span className={label} id="qb-guests">Số người</span>
          <span className="flex items-center gap-3" role="group" aria-labelledby="qb-guests">
            <button type="button" onClick={() => setGuests((g) => Math.max(1, g - 1))} className="grid size-6 place-items-center rounded-full border border-white/25 transition hover:bg-white/10" aria-label="Bớt một người">
              <Minus className="size-3" />
            </button>
            <span className="w-5 text-center text-sm font-medium tabular-nums" aria-live="polite">{guests}</span>
            <button type="button" onClick={() => setGuests((g) => Math.min(30, g + 1))} className="grid size-6 place-items-center rounded-full border border-white/25 transition hover:bg-white/10" aria-label="Thêm một người">
              <Plus className="size-3" />
            </button>
          </span>
        </span>
      </div>
      <div className="col-span-2 p-2 lg:ml-auto lg:p-2">
        <button type="submit" className="group flex h-full min-h-12 w-full items-center justify-center gap-2 rounded-full bg-dawn px-8 text-sm font-semibold text-abyss transition hover:bg-[#e69a4e] lg:w-auto">
          <Compass className="size-4" /> Khám phá
          <ArrowRight className="size-4 transition-transform duration-500 group-hover:translate-x-1" />
        </button>
      </div>
    </form>
  );
}

/** Hero toàn màn hình: trình chiếu Ken Burns + tiêu đề bất đối xứng + thanh đặt nhanh. */
export function Hero() {
  const reduced = useReducedMotion();
  const line = (delay: number) => ({
    initial: reduced ? false : { y: '105%' },
    animate: { y: '0%' },
    transition: { duration: 1.2, ease: EASE, delay },
  });
  const fade = (delay: number) => ({
    initial: reduced ? false : { opacity: 0, y: 16 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 1, ease: EASE, delay },
  });

  return (
    <section className="relative isolate flex min-h-[100svh] flex-col overflow-hidden bg-abyss text-ivory" aria-label="Giới thiệu biển Quỳnh">
      <div className="absolute inset-0 -z-10">
        <KenBurns />
        <div className="absolute inset-0 bg-gradient-to-b from-abyss/70 via-abyss/20 to-abyss/85" />
        <div className="absolute inset-0 bg-gradient-to-r from-abyss/60 via-transparent to-transparent" />
      </div>

      <div className="container-x relative z-[2] flex flex-1 flex-col pt-32 pb-24 md:pb-32 lg:pb-40">
        <motion.p {...fade(0.2)} className="flex items-center gap-3 text-[11px] font-medium tracking-[0.32em] text-ivory/80 uppercase">
          <span className="h-px w-10 bg-dawn" /> Bãi Ngang · Quỳnh Lưu · Nghệ An
        </motion.p>

        <h1 className="mt-auto font-editorial leading-[0.92] font-medium tracking-[-0.015em] text-[clamp(3.1rem,9.5vw,9.5rem)]">
          <span className="block overflow-hidden pb-[0.06em]">
            <motion.span className="block" {...line(0.35)}>Chạm vào</motion.span>
          </span>
          <span className="block overflow-hidden pb-[0.08em] md:pl-[14%]">
            <motion.span className="block italic" {...line(0.5)}>
              nhịp thở <span className="text-dawn not-italic">·</span>
            </motion.span>
          </span>
          <span className="block overflow-hidden pb-[0.06em] md:pl-[4%]">
            <motion.span className="block" {...line(0.65)}>của Biển Quỳnh</motion.span>
          </span>
        </h1>

        <div className="mt-8 grid gap-6 md:grid-cols-[1fr_auto] md:items-end">
          <motion.p {...fade(1.1)} className="max-w-md text-[15px] leading-7 font-light text-ivory/80">
            Thức dậy khi thuyền vừa cập bến, ăn bữa hải sản còn vương vị muối, và để những ngày ở đây trôi chậm theo con nước.
          </motion.p>
          <motion.div {...fade(1.3)} className="hidden items-center gap-3 text-[11px] tracking-[0.3em] text-ivory/60 uppercase md:flex">
            Cuộn để bắt đầu
            <span className="relative h-12 w-px overflow-hidden bg-ivory/20">
              <span className="absolute inset-0 bg-ivory" style={{ animation: reduced ? undefined : 'scroll-cue 2.4s ease-in-out infinite' }} />
            </span>
          </motion.div>
        </div>

        <motion.div {...fade(1.45)} className="mt-10">
          <QuickBookingBar />
        </motion.div>
      </div>

      {/* Màu lớp đặc = nền ivory của section "Câu chuyện bản địa" ngay bên dưới. */}
      <OceanWaves color="#f7f4ef" />
    </section>
  );
}
