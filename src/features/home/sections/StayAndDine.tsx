import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUpRight, Star } from 'lucide-react';
import { SceneImage } from '@/components/media/SceneImage';
import { TextReveal } from '@/components/animations/Effects';
import { useLive } from '@/hooks/useData';
import { db } from '@/database/db';
import { PROPERTY_TYPE_LABEL } from '@/constants/labels';
import { cn, formatVND } from '@/utils/format';
import type { ImageRef } from '@/types/models';

type Item = { id: string; name: string; meta: string; price: string; rating: number; href: string; cover: ImageRef };
type TabId = 'stay' | 'dine';

const TABS: Record<TabId, { label: string; kicker: string; title: string; text: string; all: string; allHref: string }> = {
  stay: {
    label: 'Lưu trú',
    kicker: 'Ngủ cùng tiếng sóng',
    title: 'Những mái nhà nhìn ra biển',
    text: 'Từ homestay của gia đình ngư dân đến villa có hồ bơi riêng – chọn nơi để mỗi sáng mở cửa là thấy biển.',
    all: 'Xem tất cả nơi lưu trú',
    allHref: '/stays',
  },
  dine: {
    label: 'Ẩm thực',
    kicker: 'Tinh hoa xứ Nghệ',
    title: 'Vị mặn mòi, tình đậm đà',
    text: 'Ghẹ hấp, mực nhảy, cháo lươn, nhút Thanh Chương – những món ăn mang trọn cái chân chất của người miền biển Nghệ An.',
    all: 'Xem tất cả nhà hàng',
    allHref: '/restaurants',
  },
};

function useItems() {
  return useLive(async () => {
    const [props, types, rests] = await Promise.all([db.properties.toArray(), db.roomTypes.toArray(), db.restaurants.toArray()]);
    const stay: Item[] = props
      .filter((p) => p.status === 'active' && p.moderation === 'approved')
      .sort((a, b) => Number(b.featured) - Number(a.featured) || b.ratingAvg - a.ratingAvg)
      .slice(0, 4)
      .map((p) => {
        const prices = types.filter((t) => t.propertyId === p.id && t.status === 'active').map((t) => t.basePrice);
        return {
          id: p.id,
          name: p.name,
          meta: `${PROPERTY_TYPE_LABEL[p.type]} · ${p.area}`,
          price: prices.length ? `từ ${formatVND(Math.min(...prices))} / đêm` : 'Liên hệ',
          rating: p.ratingAvg,
          href: `/stays/${p.slug}`,
          cover: p.cover,
        };
      });
    const dine: Item[] = rests
      .filter((r) => r.status === 'active' && r.moderation === 'approved')
      .sort((a, b) => Number(b.featured) - Number(a.featured) || b.ratingAvg - a.ratingAvg)
      .slice(0, 4)
      .map((r) => ({
        id: r.id,
        name: r.name,
        meta: `${r.cuisine} · ${r.openTime}–${r.closeTime}`,
        price: `${formatVND(r.priceFrom)} – ${formatVND(r.priceTo)} / người`,
        rating: r.ratingAvg,
        href: `/restaurants/${r.slug}`,
        cover: r.cover,
      }));
    return { stay, dine };
  }, []);
}

/** "Lưu trú & Ẩm thực" – màn hình chia đôi, chuyển tab mượt; rê chuột vào từng dòng để đổi ảnh. */
export function StayAndDine() {
  const data = useItems();
  const [tab, setTab] = useState<TabId>('stay');
  const [hover, setHover] = useState(0);
  const items = data?.[tab] ?? [];
  const current = items[Math.min(hover, items.length - 1)];
  const copy = TABS[tab];

  return (
    <section className="bg-ivory text-abyss" aria-labelledby="stay-dine-title">
      <h2 id="stay-dine-title" className="sr-only">Lưu trú và ẩm thực</h2>
      <div className="grid lg:min-h-[100svh] lg:grid-cols-2">
        {/* Nửa trái: ảnh lớn */}
        <div className="relative h-[56svh] overflow-hidden bg-abyss lg:sticky lg:top-0 lg:h-[100svh]">
          <AnimatePresence initial={false}>
            {current && (
              <motion.div
                key={`${tab}-${current.id}`}
                className="absolute inset-0"
                initial={{ opacity: 0, scale: 1.08 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ opacity: { duration: 0.8 }, scale: { duration: 1.6, ease: [0.16, 1, 0.3, 1] } }}
              >
                <SceneImage image={current.cover} className="size-full" />
              </motion.div>
            )}
          </AnimatePresence>
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-abyss/75 via-transparent to-transparent" />
          <AnimatePresence mode="wait">
            {current && (
              <motion.div key={`${tab}-${current.id}-cap`} className="absolute inset-x-6 bottom-6 text-ivory sm:inset-x-10 sm:bottom-10" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.5 }}>
                <p className="text-[11px] tracking-[0.25em] text-ivory/70 uppercase">{current.meta}</p>
                <p className="mt-2 font-editorial text-[clamp(2rem,3.4vw,3.2rem)] leading-tight">{current.name}</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Nửa phải: nội dung */}
        <div className="flex flex-col justify-center px-5 py-20 sm:px-10 lg:px-16 lg:py-28 xl:px-24">
          <div role="tablist" aria-label="Chọn nhóm dịch vụ" className="flex gap-8 border-b border-abyss/10">
            {(Object.keys(TABS) as TabId[]).map((id) => (
              <button
                key={id}
                role="tab"
                id={`tab-${id}`}
                aria-selected={tab === id}
                aria-controls="stay-dine-panel"
                onClick={() => {
                  setTab(id);
                  setHover(0);
                }}
                className={cn('relative pb-4 font-editorial text-2xl transition-colors', tab === id ? 'text-abyss' : 'text-abyss/40 hover:text-abyss/70')}
              >
                {TABS[id].label}
                {tab === id && <motion.span layoutId="sd-tab" className="absolute inset-x-0 -bottom-px h-0.5 bg-dawn" />}
              </button>
            ))}
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={tab}
              id="stay-dine-panel"
              role="tabpanel"
              aria-labelledby={`tab-${tab}`}
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            >
              <p className="mt-12 flex items-center gap-3 text-[11px] font-medium tracking-[0.3em] text-lagoon uppercase">
                <span className="h-px w-10 bg-dawn" /> {copy.kicker}
              </p>
              <h3 className="mt-5 font-editorial text-[clamp(2.2rem,4vw,3.6rem)] leading-[1.04] font-medium">
                <TextReveal text={copy.title} trigger="mount" stagger={0.05} />
              </h3>
              <p className="mt-5 max-w-md text-[15px] leading-8 font-light text-abyss/70">{copy.text}</p>

              <ul className="mt-10 border-t border-abyss/10">
                {items.map((it, i) => (
                  <li key={it.id}>
                    <Link
                      to={it.href}
                      onPointerEnter={() => setHover(i)}
                      onFocus={() => setHover(i)}
                      className="group grid grid-cols-[2.5rem_1fr_auto] items-center gap-x-4 border-b border-abyss/10 py-5"
                    >
                      <span className={cn('font-editorial text-xl italic transition-colors', hover === i ? 'text-dawn' : 'text-abyss/30')}>0{i + 1}</span>
                      <span className="min-w-0">
                        <span className="block truncate font-editorial text-[1.55rem] leading-tight font-medium transition-transform duration-500 group-hover:translate-x-1">{it.name}</span>
                        <span className="mt-1 flex flex-wrap items-center gap-x-3 text-[13px] text-abyss/55">
                          <span>{it.price}</span>
                          {it.rating > 0 && (
                            <span className="inline-flex items-center gap-1">
                              <Star className="size-3 fill-dawn text-dawn" /> {it.rating.toFixed(1)}
                            </span>
                          )}
                        </span>
                      </span>
                      <ArrowUpRight className={cn('size-5 transition-all duration-500', hover === i ? 'text-dawn' : 'text-abyss/25', 'group-hover:translate-x-0.5 group-hover:-translate-y-0.5')} />
                    </Link>
                  </li>
                ))}
              </ul>

              <Link to={copy.allHref} className="group mt-10 inline-flex items-center gap-2 border-b border-abyss/30 pb-1 text-sm font-medium transition hover:border-dawn hover:text-lagoon">
                {copy.all} <ArrowUpRight className="size-4 transition-transform duration-500 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </Link>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
