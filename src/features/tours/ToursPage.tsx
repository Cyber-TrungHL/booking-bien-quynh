import { useMemo, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import { motion } from 'motion/react';
import { RotateCcw } from 'lucide-react';
import { PageHero } from '@/components/layout/PageHero';
import { TourCard } from '@/components/booking/ServiceCards';
import { Button } from '@/components/ui/button';
import { EmptyState, Skeleton } from '@/components/ui/primitives';
import { Input, NativeSelect } from '@/components/ui/form';
import { useLive } from '@/hooks/useData';
import { db } from '@/database/db';
import { EXPERIENCE_CATEGORY_LABEL } from '@/constants/labels';
import { usePageTitle } from '@/app/SeoManager';
import { cn, matchText } from '@/utils/format';
import type { ExperienceCategory } from '@/types/models';

type Sort = 'featured' | 'price_asc' | 'price_desc' | 'rating' | 'duration';
type Duration = '' | 'short' | 'half' | 'full';
const DURATION: Record<Exclude<Duration, ''>, [number, number, string]> = {
  short: [0, 3, 'Dưới 3 giờ'],
  half: [3, 6, '3 – 6 giờ'],
  full: [6, 99, 'Từ 6 giờ'],
};

export default function ToursPage() {
  const { pathname } = useLocation();
  const isExp = pathname.startsWith('/experiences');
  const [params, setParams] = useSearchParams();
  usePageTitle(isExp ? 'Trải nghiệm biển' : 'Tour du lịch');

  const category = (params.get('category') ?? '') as ExperienceCategory | '';
  const [q, setQ] = useState('');
  const [maxPrice, setMaxPrice] = useState(0);
  const [duration, setDuration] = useState<Duration>('');
  const [sort, setSort] = useState<Sort>('featured');

  const setCategory = (c: ExperienceCategory | '') => {
    const next = new URLSearchParams(params);
    if (c) next.set('category', c);
    else next.delete('category');
    setParams(next, { replace: true });
  };
  const reset = () => {
    setQ('');
    setMaxPrice(0);
    setDuration('');
    setSort('featured');
    setCategory('');
  };

  const all = useLive(() => db.tours.filter((t) => t.status === 'active' && t.moderation === 'approved').toArray(), []);
  const scoped = useMemo(() => (all ?? []).filter((t) => (isExp ? true : t.kind === 'tour')), [all, isExp]);
  const categories = useMemo(() => [...new Set(scoped.map((t) => t.category))], [scoped]);

  const results = useMemo(() => {
    if (!all) return undefined;
    const list = scoped.filter((t) => {
      if (category && t.category !== category) return false;
      if (q && !matchText(`${t.name} ${t.shortDescription} ${EXPERIENCE_CATEGORY_LABEL[t.category]}`, q)) return false;
      if (maxPrice && t.priceAdult > maxPrice) return false;
      if (duration) {
        const [min, max] = DURATION[duration];
        if (t.durationHours < min || t.durationHours >= max) return false;
      }
      return true;
    });
    const sorters: Record<Sort, (a: (typeof list)[number], b: (typeof list)[number]) => number> = {
      featured: (a, b) => Number(b.featured) - Number(a.featured) || b.ratingAvg - a.ratingAvg,
      price_asc: (a, b) => a.priceAdult - b.priceAdult,
      price_desc: (a, b) => b.priceAdult - a.priceAdult,
      rating: (a, b) => b.ratingAvg - a.ratingAvg || b.ratingCount - a.ratingCount,
      duration: (a, b) => a.durationHours - b.durationHours,
    };
    return [...list].sort(sorters[sort]);
  }, [all, scoped, category, q, maxPrice, duration, sort]);

  return (
    <>
      <PageHero
        eyebrow={isExp ? 'Trải nghiệm' : 'Tour'}
        title={isExp ? 'Sống chậm cùng biển Quỳnh' : 'Tour khám phá biển Quỳnh'}
        description={
          isExp
            ? 'Ngắm bình minh, theo chân ngư dân, câu cá, BBQ bãi biển, camping… – các trải nghiệm demo có lịch khởi hành và số chỗ thực tế trong hệ thống.'
            : 'Tour ngắn ngày có hướng dẫn viên, lịch khởi hành cố định và giới hạn số khách – dữ liệu demo.'
        }
        scene={isExp ? 'sunrise' : 'boats'}
        seed={isExp ? 41 : 42}
      />
      <div className="container-x py-10">
        {categories.length > 1 && (
          <div className="no-scrollbar -mx-1 mb-6 flex gap-2 overflow-x-auto px-1 pb-1" role="tablist" aria-label="Danh mục">
            {(['', ...categories] as (ExperienceCategory | '')[]).map((c) => {
              const active = category === c;
              return (
                <button
                  key={c || 'all'}
                  role="tab"
                  aria-selected={active}
                  onClick={() => setCategory(c)}
                  className={cn('relative shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition', active ? 'text-white' : 'bg-white text-ink/70 ring-1 ring-line hover:text-ocean')}
                >
                  {active && <motion.span layoutId="tour-cat-pill" className="absolute inset-0 rounded-full bg-ocean" transition={{ type: 'spring', stiffness: 400, damping: 32 }} />}
                  <span className="relative">{c ? EXPERIENCE_CATEGORY_LABEL[c] : 'Tất cả'}</span>
                </button>
              );
            })}
          </div>
        )}

        <div className="mb-6 flex flex-wrap items-center gap-3">
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={isExp ? 'Tìm trải nghiệm…' : 'Tìm tour…'} className="h-10 w-full sm:w-64" aria-label="Tìm kiếm" />
          <NativeSelect value={maxPrice} onChange={(e) => setMaxPrice(Number(e.target.value))} className="h-10 w-auto" aria-label="Giá người lớn tối đa">
            <option value={0}>Mọi mức giá</option>
            <option value={200_000}>≤ 200.000đ</option>
            <option value={400_000}>≤ 400.000đ</option>
            <option value={700_000}>≤ 700.000đ</option>
          </NativeSelect>
          <NativeSelect value={duration} onChange={(e) => setDuration(e.target.value as Duration)} className="h-10 w-auto" aria-label="Thời lượng">
            <option value="">Mọi thời lượng</option>
            {(Object.keys(DURATION) as Exclude<Duration, ''>[]).map((d) => (
              <option key={d} value={d}>{DURATION[d][2]}</option>
            ))}
          </NativeSelect>
          <Button variant="ghost" size="sm" onClick={reset}>
            <RotateCcw /> Đặt lại
          </Button>
          <NativeSelect value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="ml-auto h-10 w-auto" aria-label="Sắp xếp">
            <option value="featured">Nổi bật</option>
            <option value="rating">Đánh giá cao</option>
            <option value="price_asc">Giá thấp đến cao</option>
            <option value="price_desc">Giá cao đến thấp</option>
            <option value="duration">Thời lượng ngắn nhất</option>
          </NativeSelect>
        </div>
        <p className="mb-5 text-sm text-muted">{results ? <strong className="text-ocean-deep">{results.length} {isExp ? 'trải nghiệm' : 'tour'}</strong> : 'Đang tải…'}</p>

        {!results ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="aspect-[4/5]" />)}</div>
        ) : results.length === 0 ? (
          <EmptyState title="Chưa có kết quả phù hợp" description="Thử chọn danh mục khác hoặc bỏ bớt bộ lọc." action={<Button onClick={reset}>Xoá bộ lọc</Button>} />
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {results.map((t, i) => (
              <motion.div key={t.id} layout initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: (i % 6) * 0.04 }}>
                <TourCard t={t} />
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
