import { lazy, Suspense, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { LayoutGrid, Map as MapIcon, RotateCcw } from 'lucide-react';
import { PageHero } from '@/components/layout/PageHero';
import { RestaurantCard } from '@/components/booking/ServiceCards';
import { Button } from '@/components/ui/button';
import { EmptyState, Skeleton } from '@/components/ui/primitives';
import { Input, NativeSelect } from '@/components/ui/form';
import { useLive } from '@/hooks/useData';
import { db } from '@/database/db';
import { AREAS } from '@/data/seed/content';
import { usePageTitle } from '@/app/SeoManager';
import { cn, formatVND, matchText } from '@/utils/format';
import type { MapPoint } from '@/components/maps/MapView';

const MapView = lazy(() => import('@/components/maps/MapView'));

type Sort = 'featured' | 'price_asc' | 'price_desc' | 'rating';
const DEFAULT = { q: '', cuisine: '', area: '', maxPrice: 0, minRating: 0, sort: 'featured' as Sort };

const restaurantArea = (address: string) => AREAS.find((a) => address.startsWith(a)) ?? '';

export default function RestaurantsPage() {
  usePageTitle('Nhà hàng & ẩm thực');
  const [f, setF] = useState(DEFAULT);
  const [view, setView] = useState<'grid' | 'map'>('grid');
  const set = (p: Partial<typeof DEFAULT>) => setF((s) => ({ ...s, ...p }));

  const all = useLive(() => db.restaurants.filter((r) => r.status === 'active' && r.moderation === 'approved').toArray(), []);
  const cuisines = useMemo(() => [...new Set((all ?? []).map((r) => r.cuisine))].sort(), [all]);

  const results = useMemo(() => {
    if (!all) return undefined;
    const list = all.filter(
      (r) =>
        (!f.q || matchText(`${r.name} ${r.cuisine} ${r.shortDescription}`, f.q)) &&
        (!f.cuisine || r.cuisine === f.cuisine) &&
        (!f.area || restaurantArea(r.address) === f.area) &&
        (!f.maxPrice || r.priceFrom <= f.maxPrice) &&
        (!f.minRating || r.ratingAvg >= f.minRating),
    );
    const sorters: Record<Sort, (a: (typeof list)[number], b: (typeof list)[number]) => number> = {
      featured: (a, b) => Number(b.featured) - Number(a.featured) || b.ratingAvg - a.ratingAvg,
      price_asc: (a, b) => a.priceFrom - b.priceFrom,
      price_desc: (a, b) => b.priceFrom - a.priceFrom,
      rating: (a, b) => b.ratingAvg - a.ratingAvg || b.ratingCount - a.ratingCount,
    };
    return [...list].sort(sorters[f.sort]);
  }, [all, f]);

  const points: MapPoint[] = useMemo(
    () => (results ?? []).map((r) => ({ id: r.id, kind: 'restaurant', title: r.name, subtitle: `${r.cuisine} · từ ${formatVND(r.priceFrom)}`, location: r.location, link: `/restaurants/${r.slug}` })),
    [results],
  );

  return (
    <>
      <PageHero eyebrow="Ẩm thực" title="Hương vị biển Quỳnh" description="Nhà hàng hải sản, quán ăn sáng địa phương và không gian ven biển – dữ liệu demo, đặt bàn trực tuyến." scene="seafood" seed={31} />
      <div className="container-x py-10">
        <div className="mb-6 flex flex-wrap items-end gap-3">
          <Input value={f.q} onChange={(e) => set({ q: e.target.value })} placeholder="Tìm nhà hàng, món ăn…" className="h-10 w-full sm:w-64" aria-label="Tìm kiếm nhà hàng" />
          <NativeSelect value={f.cuisine} onChange={(e) => set({ cuisine: e.target.value })} className="h-10 w-auto" aria-label="Loại ẩm thực">
            <option value="">Mọi loại ẩm thực</option>
            {cuisines.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </NativeSelect>
          <NativeSelect value={f.area} onChange={(e) => set({ area: e.target.value })} className="h-10 w-auto" aria-label="Khu vực">
            <option value="">Mọi khu vực</option>
            {AREAS.map((a) => (
              <option key={a}>{a}</option>
            ))}
          </NativeSelect>
          <NativeSelect value={f.maxPrice} onChange={(e) => set({ maxPrice: Number(e.target.value) })} className="h-10 w-auto" aria-label="Mức giá">
            <option value={0}>Mọi mức giá</option>
            <option value={60_000}>Từ dưới 60.000đ</option>
            <option value={90_000}>Từ dưới 90.000đ</option>
            <option value={120_000}>Từ dưới 120.000đ</option>
          </NativeSelect>
          <NativeSelect value={f.minRating} onChange={(e) => set({ minRating: Number(e.target.value) })} className="h-10 w-auto" aria-label="Đánh giá tối thiểu">
            <option value={0}>Mọi đánh giá</option>
            <option value={4}>Từ 4.0★</option>
            <option value={4.5}>Từ 4.5★</option>
          </NativeSelect>
          <Button variant="ghost" size="sm" onClick={() => setF(DEFAULT)}>
            <RotateCcw /> Đặt lại
          </Button>
          <div className="ml-auto flex items-center gap-3">
            <NativeSelect value={f.sort} onChange={(e) => set({ sort: e.target.value as Sort })} className="h-10 w-auto" aria-label="Sắp xếp">
              <option value="featured">Nổi bật</option>
              <option value="rating">Đánh giá cao</option>
              <option value="price_asc">Giá thấp đến cao</option>
              <option value="price_desc">Giá cao đến thấp</option>
            </NativeSelect>
            <div className="flex rounded-full bg-ocean-deep/5 p-1" role="radiogroup" aria-label="Chế độ xem">
              {([['grid', LayoutGrid, 'Lưới'], ['map', MapIcon, 'Bản đồ']] as const).map(([v, Icon, label]) => (
                <button key={v} role="radio" aria-checked={view === v} aria-label={label} onClick={() => setView(v)} className={cn('relative grid size-9 place-items-center rounded-full transition', view === v ? 'text-white' : 'text-muted')}>
                  {view === v && <motion.span layoutId="rest-view-pill" className="absolute inset-0 rounded-full bg-ocean" />}
                  <Icon className="relative size-4" />
                </button>
              ))}
            </div>
          </div>
        </div>
        <p className="mb-5 text-sm text-muted">{results ? <strong className="text-ocean-deep">{results.length} nhà hàng</strong> : 'Đang tải…'}</p>

        {!results ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="aspect-[4/5]" />)}</div>
        ) : results.length === 0 ? (
          <EmptyState title="Không tìm thấy nhà hàng phù hợp" description="Thử bỏ bớt bộ lọc hoặc đổi từ khoá." action={<Button onClick={() => setF(DEFAULT)}>Xoá bộ lọc</Button>} />
        ) : view === 'map' ? (
          <Suspense fallback={<Skeleton className="h-[600px]" />}>
            <MapView points={points} height={600} />
          </Suspense>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {results.map((r, i) => (
              <motion.div key={r.id} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: (i % 3) * 0.06 }}>
                <RestaurantCard r={r} />
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
