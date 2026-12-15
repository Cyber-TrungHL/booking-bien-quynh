import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, ArrowRight, Star } from 'lucide-react';
import { Reveal, TextReveal } from '@/components/animations/Effects';
import { useLive } from '@/hooks/useData';
import { useReducedMotion } from '@/hooks/useMotion';
import { db } from '@/database/db';
import { photoById, photoCredit, photoUrl } from '@/data/photos';
import { formatDate } from '@/utils/date';
import { cn } from '@/utils/format';

/** "Nhật ký hành trình" – cảm nhận du khách trình bày như trang sổ tay du lịch. */
export function Journal() {
  const reduced = useReducedMotion();
  const data = useLive(async () => {
    const all = await db.reviews.where('status').equals('published').toArray();
    const good = all.filter((r) => r.rating >= 4 && r.content.length > 40).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 8);
    const avg = all.length ? all.reduce((s, r) => s + r.rating, 0) / all.length : 0;
    return { list: good, avg, count: all.length };
  }, []);
  const [[page, dir], setPage] = useState<[number, number]>([0, 1]);
  const list = data?.list ?? [];
  const r = list[page];
  const go = (d: number) => list.length && setPage(([p]) => [(p + d + list.length) % list.length, d]);

  return (
    <section className="relative overflow-hidden bg-lagoon py-28 text-ivory lg:py-36" aria-labelledby="journal-title">
      <div aria-hidden className="pointer-events-none absolute inset-0 opacity-[0.07] [background-image:radial-gradient(circle_at_1px_1px,#F7F4EF_1px,transparent_0)] [background-size:22px_22px]" />
      <div className="container-x relative grid gap-14 lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-5">
          <p className="flex items-center gap-3 text-[11px] font-medium tracking-[0.3em] text-dawn uppercase">
            <span className="h-px w-10 bg-dawn" /> Nhật ký hành trình
          </p>
          <h2 id="journal-title" className="mt-6 font-editorial text-[clamp(2.4rem,4.6vw,4.2rem)] leading-[1.02] font-medium">
            <TextReveal text="Những trang viết" className="block" />
            <TextReveal text="từ bờ biển." className="block italic text-ivory/70" delay={0.12} />
          </h2>
          <Reveal delay={0.15}>
            <p className="mt-7 max-w-sm text-[15px] leading-8 font-light text-ivory/75">Mỗi chuyến đi để lại vài dòng. Đây là những điều du khách muốn kể lại sau khi rời Quỳnh.</p>
            {data && data.count > 0 && (
              <div className="mt-10 flex items-end gap-5">
                <span className="font-editorial text-7xl leading-none [font-variant-numeric:lining-nums]">{data.avg.toFixed(1)}</span>
                <span className="pb-2 text-sm text-ivory/70">
                  <span className="flex gap-0.5">
                    {Array.from({ length: 5 }, (_, k) => (
                      <Star key={k} className={cn('size-3.5', k < Math.round(data.avg) ? 'fill-dawn text-dawn' : 'text-ivory/30')} />
                    ))}
                  </span>
                  <span className="mt-1 block">từ {data.count} đánh giá (demo)</span>
                </span>
              </div>
            )}
          </Reveal>
        </div>

        <Reveal delay={0.1} className="lg:col-span-7">
          <div className="mx-auto max-w-2xl">
            <div className="relative [perspective:1600px]">
              {/* Các trang lót phía sau tạo cảm giác sổ tay */}
              <div aria-hidden className="absolute inset-0 translate-x-3 translate-y-3 rotate-[1.5deg] rounded-[6px] bg-[#ebe5da]" />
              <div aria-hidden className="absolute inset-0 translate-x-1.5 translate-y-1.5 rotate-[0.6deg] rounded-[6px] bg-[#f1ece3]" />
              <article
                className="relative min-h-[440px] overflow-hidden rounded-[6px] bg-ivory px-8 pt-10 pb-8 text-abyss shadow-[0_40px_90px_-40px_rgb(0_0_0/0.6)] sm:px-14 sm:pt-12"
                style={{ backgroundImage: 'repeating-linear-gradient(to bottom, transparent 0 35px, rgb(20 69 82 / 0.09) 35px 36px)', backgroundPosition: '0 22px' }}
                aria-live="polite"
              >
                <span aria-hidden className="absolute inset-y-0 left-6 w-px bg-dawn/40 sm:left-10" />
                <AnimatePresence mode="wait" custom={dir}>
                  {r ? (
                    <motion.div
                      key={r.id}
                      custom={dir}
                      initial={reduced ? false : { opacity: 0, rotateY: dir * -12, x: dir * 30 }}
                      animate={{ opacity: 1, rotateY: 0, x: 0 }}
                      exit={reduced ? undefined : { opacity: 0, rotateY: dir * 12, x: dir * -30 }}
                      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                      style={{ transformOrigin: dir > 0 ? 'left center' : 'right center' }}
                    >
                      <div className="flex items-start justify-between gap-4">
                        <p className="text-[11px] tracking-[0.25em] text-lagoon/70 uppercase">Trang {String(page + 1).padStart(2, '0')} / {String(list.length).padStart(2, '0')}</p>
                        <p className="-rotate-3 rounded border border-dawn/60 px-2.5 py-1 text-[11px] tracking-[0.15em] text-dawn uppercase">{formatDate(r.createdAt)}</p>
                      </div>
                      <p className="mt-6 font-editorial text-lg text-lagoon italic">{r.title}</p>
                      <blockquote className="mt-3 font-editorial text-[clamp(1.45rem,2.4vw,2rem)] leading-[1.45] italic">“{r.content}”</blockquote>
                      <footer className="mt-8 flex items-center justify-between gap-4">
                        <span>
                          <span className="block font-editorial text-2xl">— {r.authorName}</span>
                          <span className="mt-1 flex gap-0.5" aria-label={`${r.rating} sao`}>
                            {Array.from({ length: 5 }, (_, k) => (
                              <Star key={k} className={cn('size-3', k < r.rating ? 'fill-dawn text-dawn' : 'text-abyss/15')} />
                            ))}
                          </span>
                        </span>
                        <span className="text-[11px] text-abyss/40">đánh giá demo</span>
                      </footer>
                    </motion.div>
                  ) : (
                    <p className="py-20 text-center font-editorial text-2xl text-abyss/40 italic">Những trang nhật ký đầu tiên đang chờ được viết…</p>
                  )}
                </AnimatePresence>
              </article>
            </div>
            {list.length > 1 && (
              <div className="relative mt-10 flex items-center justify-between">
                <div className="flex gap-1.5" aria-hidden>
                  {list.map((_, k) => (
                    <span key={k} className={cn('h-0.5 rounded-full transition-all duration-500', k === page ? 'w-8 bg-dawn' : 'w-3 bg-ivory/30')} />
                  ))}
                </div>
                <div className="flex gap-2">
                  <button onClick={() => go(-1)} className="grid size-12 place-items-center rounded-full border border-ivory/25 transition hover:border-ivory hover:bg-ivory hover:text-abyss" aria-label="Trang trước">
                    <ArrowLeft className="size-4" />
                  </button>
                  <button onClick={() => go(1)} className="grid size-12 place-items-center rounded-full border border-ivory/25 transition hover:border-ivory hover:bg-ivory hover:text-abyss" aria-label="Trang sau">
                    <ArrowRight className="size-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </Reveal>
      </div>
    </section>
  );
}

const INVITE = photoById('quy-nhon-boat');

/** Lời mời đặt lịch khép lại trang chủ. */
export function Invitation() {
  return (
    <section className="relative isolate overflow-hidden bg-abyss text-ivory md:-mb-24" aria-labelledby="invite-title">
      <img src={photoUrl(INVITE)} alt={photoCredit(INVITE)} loading="lazy" className="absolute inset-0 -z-10 size-full object-cover opacity-55" style={{ objectPosition: INVITE.position }} />
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-abyss via-abyss/50 to-abyss/30" />
      <div className="container-x flex min-h-[80svh] flex-col items-center justify-center py-28 text-center">
        <p className="text-[11px] font-medium tracking-[0.32em] text-dawn uppercase">Hẹn bạn ở Quỳnh</p>
        <h2 id="invite-title" className="mt-6 max-w-4xl font-editorial text-[clamp(2.8rem,7vw,6.5rem)] leading-[0.98] font-medium">
          <TextReveal text="Biển vẫn ở đó," className="block" />
          <TextReveal text="đợi bạn về." className="block italic" delay={0.15} />
        </h2>
        <Reveal delay={0.3}>
          <p className="mx-auto mt-7 max-w-md text-[15px] leading-8 font-light text-ivory/75">Chọn ngày, chọn nhịp – phần còn lại để người Quỳnh lo.</p>
          <div className="mt-10 flex flex-wrap justify-center gap-3">
            <Link to="/stays" className="group inline-flex items-center gap-2 rounded-full bg-dawn px-8 py-4 text-sm font-semibold text-abyss transition hover:bg-[#e69a4e]">
              Đặt lịch ngay <ArrowRight className="size-4 transition-transform duration-500 group-hover:translate-x-1" />
            </Link>
            <Link to="/trip-planner" className="inline-flex items-center gap-2 rounded-full border border-ivory/35 px-8 py-4 text-sm font-semibold transition hover:border-ivory hover:bg-ivory hover:text-abyss">
              Lên lịch trình
            </Link>
          </div>
        </Reveal>
        <p className="absolute top-24 right-4 text-[10px] text-ivory/45" title={photoCredit(INVITE)}>Ảnh minh hoạ · {INVITE.place}</p>
      </div>
    </section>
  );
}
