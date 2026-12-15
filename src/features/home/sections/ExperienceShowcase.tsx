import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, ArrowUpRight, CalendarDays, Clock, Users } from 'lucide-react';
import { SceneImage } from '@/components/media/SceneImage';
import { Reveal, TextReveal } from '@/components/animations/Effects';
import { useLive } from '@/hooks/useData';
import { db } from '@/database/db';
import { EXPERIENCE_CATEGORY_LABEL } from '@/constants/labels';
import { formatDate, todayISO } from '@/utils/date';
import { cn, formatVND } from '@/utils/format';
import type { ExperienceCategory, Tour, TourSchedule } from '@/types/models';

/** Thứ tự trình bày: những trải nghiệm "chậm" và bản địa nhất. */
const PICK: ExperienceCategory[] = ['fishing_village', 'angling', 'fishing_with_locals', 'bbq', 'camping'];

function useShowcase() {
  return useLive(async () => {
    const all = await db.tours.filter((t) => t.status === 'active' && t.moderation === 'approved').toArray();
    const tours = PICK.map((c) => all.filter((t) => t.category === c).sort((a, b) => Number(b.featured) - Number(a.featured) || b.ratingAvg - a.ratingAvg)[0]).filter((t): t is Tour => !!t);
    const today = todayISO();
    const schedules = await db.tourSchedules.where('tourId').anyOf(tours.map((t) => t.id)).toArray();
    const next = new Map<string, TourSchedule>();
    for (const s of schedules) {
      if (s.status !== 'open' || s.date < today) continue;
      const cur = next.get(s.tourId);
      if (!cur || s.date < cur.date || (s.date === cur.date && s.startTime < cur.startTime)) next.set(s.tourId, s);
    }
    return tours.map((t) => ({ t, next: next.get(t.id) }));
  }, []);
}

function hours(h: number) {
  return h >= 24 ? `${Math.round(h / 24)} ngày` : h >= 10 ? `${h} giờ (qua đêm)` : `${h} giờ`;
}

/** "Trải nghiệm đặc sắc" – thẻ accordion: rê chuột (desktop) / chạm (mobile) để mở rộng. */
export function ExperienceShowcase() {
  const data = useShowcase();
  const [active, setActive] = useState(0);
  const list = data ?? [];

  return (
    <section className="relative overflow-hidden bg-abyss py-28 text-ivory lg:py-36" aria-labelledby="exp-title">
      <div aria-hidden className="pointer-events-none absolute -top-40 left-1/3 size-[640px] rounded-full bg-lagoon/50 blur-[140px]" />
      <div className="container-x relative">
        <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="flex items-center gap-3 text-[11px] font-medium tracking-[0.3em] text-dawn uppercase">
              <span className="h-px w-10 bg-dawn" /> Trải nghiệm đặc sắc
            </p>
            <h2 id="exp-title" className="mt-6 max-w-3xl font-editorial text-[clamp(2.4rem,5vw,4.6rem)] leading-[1.02] font-medium">
              <TextReveal text="Năm cách để sống chậm" className="block" />
              <TextReveal text="cùng biển." className="block italic text-ivory/70" delay={0.15} />
            </h2>
          </div>
          <Reveal>
            <Link to="/experiences" className="group inline-flex items-center gap-2 border-b border-ivory/30 pb-1 text-sm font-medium text-ivory/85 transition hover:border-dawn hover:text-ivory">
              Tất cả trải nghiệm <ArrowUpRight className="size-4 transition-transform duration-500 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>
          </Reveal>
        </div>

        <Reveal delay={0.1} className="mt-14">
          <ul className="flex flex-col gap-3 lg:h-[580px] lg:flex-row">
            {data === undefined &&
              Array.from({ length: 5 }, (_, i) => <li key={i} className="h-24 animate-pulse rounded-[24px] bg-white/5 lg:h-full lg:flex-1" />)}
            {list.map(({ t, next }, i) => {
              const open = active === i;
              const href = `/${t.kind === 'tour' ? 'tours' : 'experiences'}/${t.slug}`;
              return (
                <li
                  key={t.id}
                  data-active={open}
                  onPointerEnter={(e) => e.pointerType === 'mouse' && setActive(i)}
                  className="group/card relative h-24 overflow-hidden rounded-[24px] transition-[flex-grow,height] duration-[900ms] ease-[var(--ease-out-expo)] data-[active=true]:h-[460px] lg:h-full lg:flex-[1_1_0%] lg:data-[active=true]:h-full lg:data-[active=true]:flex-[4.2_1_0%]"
                >
                  <SceneImage image={t.cover} className={cn('absolute inset-0 size-full [&>span]:transition-opacity [&>span]:duration-500', !open && '[&>span]:opacity-0')} imgClassName="transition-transform duration-[1.6s] ease-[var(--ease-out-expo)] group-hover/card:scale-[1.06]" />
                  <div className={cn('absolute inset-0 transition-opacity duration-700', open ? 'bg-gradient-to-t from-abyss from-15% via-abyss/70 via-50% to-abyss/5' : 'bg-abyss/60')} />

                  {/* Nút mở thẻ (chạm/bàn phím) – phủ toàn thẻ khi đóng */}
                  <button
                    type="button"
                    onClick={() => setActive(i)}
                    aria-expanded={open}
                    aria-controls={`exp-panel-${t.id}`}
                    className={cn('absolute inset-0 z-10 flex items-center gap-4 px-6 text-left lg:flex-col lg:items-start lg:justify-between lg:py-7 transition-opacity duration-300', open && 'pointer-events-none opacity-0')}
                  >
                    <span className="font-editorial text-2xl text-dawn italic">0{i + 1}</span>
                    <span className={cn('font-editorial text-2xl leading-tight transition-opacity duration-500 lg:origin-bottom-left lg:translate-x-7 lg:-rotate-90 lg:text-[1.65rem] lg:whitespace-nowrap', open ? 'opacity-0' : 'opacity-100')}>
                      {t.name}
                    </span>
                  </button>

                  <AnimatePresence>
                    {open && (
                      <motion.div
                        id={`exp-panel-${t.id}`}
                        key="panel"
                        className="absolute inset-x-0 bottom-0 z-20 p-6 sm:p-8 lg:p-10"
                        initial={{ opacity: 0, y: 24 }}
                        animate={{ opacity: 1, y: 0, transition: { delay: 0.3, duration: 0.7, ease: [0.16, 1, 0.3, 1] } }}
                        exit={{ opacity: 0, transition: { duration: 0.15 } }}
                      >
                        <p className="text-[11px] tracking-[0.25em] text-dawn uppercase">{EXPERIENCE_CATEGORY_LABEL[t.category]}</p>
                        <h3 className="mt-3 max-w-xl font-editorial text-[clamp(2rem,3.2vw,3rem)] leading-[1.02] font-medium">{t.name}</h3>
                        <p className="mt-3 line-clamp-2 max-w-lg text-sm leading-7 font-light text-ivory/75">{t.shortDescription}</p>
                        <dl className="mt-6 flex flex-wrap gap-x-7 gap-y-2 text-[13px] text-ivory/80">
                          <div className="flex items-center gap-2">
                            <dt className="sr-only">Lịch khởi hành gần nhất</dt>
                            <CalendarDays className="size-4 text-dawn" strokeWidth={1.5} />
                            <dd>{next ? `${formatDate(next.date)} · ${next.startTime}` : 'Liên hệ để xếp lịch'}</dd>
                          </div>
                          <div className="flex items-center gap-2">
                            <dt className="sr-only">Thời lượng</dt>
                            <Clock className="size-4 text-dawn" strokeWidth={1.5} />
                            <dd>{hours(t.durationHours)}</dd>
                          </div>
                          <div className="flex items-center gap-2">
                            <dt className="sr-only">Số khách tối đa</dt>
                            <Users className="size-4 text-dawn" strokeWidth={1.5} />
                            <dd>Tối đa {t.maxGuests} khách</dd>
                          </div>
                        </dl>
                        <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-t border-ivory/15 pt-6">
                          <p className="text-sm text-ivory/70">
                            từ <span className="font-editorial text-3xl text-ivory [font-variant-numeric:lining-nums]">{formatVND(t.priceAdult)}</span> / người
                          </p>
                          <Link to={href} className="group/btn inline-flex items-center gap-2 rounded-full bg-ivory px-6 py-3 text-sm font-semibold text-abyss transition hover:bg-dawn">
                            Đặt chỗ <ArrowRight className="size-4 transition-transform duration-500 group-hover/btn:translate-x-1" />
                          </Link>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </li>
              );
            })}
          </ul>
        </Reveal>
        <p className="mt-6 text-xs text-ivory/40">Dữ liệu trải nghiệm demo – lịch và giá lấy từ hệ thống đặt chỗ của nền tảng.</p>
      </div>
    </section>
  );
}
