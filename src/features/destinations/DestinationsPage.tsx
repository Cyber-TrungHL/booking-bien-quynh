import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion } from 'motion/react';
import { Compass, Search } from 'lucide-react';
import { PageHero } from '@/components/layout/PageHero';
import { DestinationCard } from '@/components/booking/ServiceCards';
import { Reveal } from '@/components/animations/Effects';
import { Input } from '@/components/ui/form';
import { Button } from '@/components/ui/button';
import { EmptyState, Skeleton } from '@/components/ui/primitives';
import { useLive } from '@/hooks/useData';
import { db } from '@/database/db';
import { usePageTitle } from '@/app/SeoManager';
import { cn, matchText } from '@/utils/format';
import type { Destination } from '@/types/models';
import { DESTINATION_CATEGORY_LABEL } from './labels';

type Cat = Destination['category'] | 'all';

export default function DestinationsPage() {
  usePageTitle('Điểm đến');
  const [params, setParams] = useSearchParams();
  const cat = (params.get('category') as Cat) ?? 'all';
  const q = params.get('q') ?? '';
  const all = useLive(() => db.destinations.filter((d) => d.status === 'published').toArray(), []);

  const update = (key: string, value: string) => {
    if (value && value !== 'all') params.set(key, value);
    else params.delete(key);
    setParams(params, { replace: true });
  };

  const list = useMemo(
    () => (all ?? []).filter((d) => (cat === 'all' || d.category === cat) && (!q || matchText(`${d.name} ${d.shortDescription} ${d.highlights.join(' ')}`, q))).sort((a, b) => Number(b.featured) - Number(a.featured)),
    [all, cat, q],
  );

  const cats: Cat[] = ['all', ...(Object.keys(DESTINATION_CATEGORY_LABEL) as Destination['category'][])];

  return (
    <>
      <PageHero eyebrow="Điểm đến" title="Những góc biển đáng ghé thăm" description="Bãi tắm, làng chài, điểm ngắm bình minh – thông tin mang tính tham khảo, cần xác minh trước chuyến đi." scene="aerial" seed={17} />
      <div className="container-x py-10">
        <div className="mb-8 flex flex-wrap items-center gap-3">
          <div className="no-scrollbar -mx-1 flex flex-1 gap-2 overflow-x-auto px-1" role="tablist" aria-label="Loại điểm đến">
            {cats.map((c) => (
              <button
                key={c}
                role="tab"
                aria-selected={cat === c}
                onClick={() => update('category', c)}
                className={cn('relative shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition', cat === c ? 'text-white' : 'text-ink/70 hover:text-ocean')}
              >
                {cat === c && <motion.span layoutId="dest-cat" className="absolute inset-0 rounded-full bg-ocean" />}
                <span className="relative">{c === 'all' ? 'Tất cả' : DESTINATION_CATEGORY_LABEL[c]}</span>
              </button>
            ))}
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
            <Input value={q} onChange={(e) => update('q', e.target.value)} placeholder="Tìm điểm đến…" className="pl-9" aria-label="Tìm điểm đến" />
          </div>
        </div>

        {!all ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 8 }, (_, i) => (
              <Skeleton key={i} className="aspect-[3/4]" />
            ))}
          </div>
        ) : list.length === 0 ? (
          <EmptyState
            icon={<Compass className="size-6" />}
            title="Không tìm thấy điểm đến phù hợp"
            description="Thử từ khoá khác hoặc chọn lại loại điểm đến."
            action={<Button variant="outline" onClick={() => setParams({}, { replace: true })}>Xoá bộ lọc</Button>}
          />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {list.map((d, i) => (
              <Reveal key={d.id} delay={(i % 4) * 0.06}>
                <DestinationCard d={d} />
              </Reveal>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
