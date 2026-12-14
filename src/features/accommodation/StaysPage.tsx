import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'motion/react';
import { LayoutGrid, List, Map as MapIcon, SlidersHorizontal, RotateCcw, MapPin, Waves } from 'lucide-react';
import { PageHero } from '@/components/layout/PageHero';
import { SearchBox } from '@/components/booking/SearchBox';
import { PropertyCard, RatingStars } from '@/components/booking/ServiceCards';
import { SceneImage } from '@/components/media/SceneImage';
import { Button } from '@/components/ui/button';
import { Checkbox, EmptyState, Skeleton, Badge, DemoBadge } from '@/components/ui/primitives';
import { Input, NativeSelect } from '@/components/ui/form';
import { Drawer } from '@/components/ui/dialog';
import { DEFAULT_FILTERS, useStaySearch, type StayFilters } from './useStaySearch';
import { useSearchStore } from '@/stores/uiStore';
import { useMediaQuery } from '@/hooks/useMotion';
import { AMENITIES } from '@/data/defaults';
import { AREAS } from '@/data/seed/content';
import { CANCELLATION_LABEL, PROPERTY_TYPE_LABEL } from '@/constants/labels';
import { cn, formatVND } from '@/utils/format';
import { formatDate, diffDays } from '@/utils/date';
import type { CancellationPolicy, PropertyType } from '@/types/models';
import type { MapPoint } from '@/components/maps/MapView';

const MapView = lazy(() => import('@/components/maps/MapView'));

const FILTER_AMENITIES = ['pool', 'wifi', 'ac', 'parking', 'breakfast', 'pet', 'seaview'];

function toggle<T>(arr: T[], v: T): T[] {
  return arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v];
}

function FilterPanel({ f, set, reset }: { f: StayFilters; set: (p: Partial<StayFilters>) => void; reset: () => void }) {
  return (
    <div className="space-y-7">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-bold text-ocean-deep">Bộ lọc</h2>
        <button onClick={reset} className="inline-flex items-center gap-1 text-xs font-semibold text-ocean hover:underline">
          <RotateCcw className="size-3.5" /> Đặt lại
        </button>
      </div>
      <fieldset>
        <legend className="mb-2 text-sm font-semibold">Khoảng giá / đêm</legend>
        <div className="grid grid-cols-2 gap-2">
          <Input type="number" min={0} step={50000} value={f.priceMin} onChange={(e) => set({ priceMin: Number(e.target.value) })} aria-label="Giá tối thiểu" />
          <Input type="number" min={0} step={50000} value={f.priceMax} onChange={(e) => set({ priceMax: Number(e.target.value) })} aria-label="Giá tối đa" />
        </div>
        <input type="range" min={0} max={10_000_000} step={100_000} value={f.priceMax} onChange={(e) => set({ priceMax: Number(e.target.value) })} className="mt-3 w-full accent-ocean" aria-label="Giá tối đa" />
        <p className="text-xs text-muted">Tối đa {formatVND(f.priceMax)}</p>
      </fieldset>
      <fieldset>
        <legend className="mb-2 text-sm font-semibold">Loại hình lưu trú</legend>
        {(Object.keys(PROPERTY_TYPE_LABEL) as PropertyType[]).map((t) => (
          <Checkbox key={t} checked={f.types.includes(t)} onCheckedChange={() => set({ types: toggle(f.types, t) })} label={PROPERTY_TYPE_LABEL[t]} />
        ))}
      </fieldset>
      <fieldset>
        <legend className="mb-2 text-sm font-semibold">Hạng sao</legend>
        <div className="flex flex-wrap gap-2">
          {[2, 3, 4, 5].map((s) => (
            <button key={s} onClick={() => set({ stars: toggle(f.stars, s) })} className={cn('rounded-full border px-3 py-1.5 text-sm transition', f.stars.includes(s) ? 'border-ocean bg-ocean text-white' : 'border-line hover:border-ocean')} aria-pressed={f.stars.includes(s)}>
              {s}★
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-2 text-sm font-semibold">Điểm đánh giá</legend>
        <NativeSelect value={f.minRating} onChange={(e) => set({ minRating: Number(e.target.value) })} aria-label="Điểm đánh giá tối thiểu">
          <option value={0}>Tất cả</option>
          <option value={3}>Từ 3.0</option>
          <option value={3.5}>Từ 3.5</option>
          <option value={4}>Từ 4.0</option>
          <option value={4.5}>Từ 4.5</option>
        </NativeSelect>
      </fieldset>
      <fieldset>
        <legend className="mb-2 text-sm font-semibold">Khoảng cách đến biển: ≤ {f.maxDistance}m</legend>
        <input type="range" min={50} max={2000} step={50} value={f.maxDistance} onChange={(e) => set({ maxDistance: Number(e.target.value) })} className="w-full accent-ocean" aria-label="Khoảng cách tối đa đến biển" />
      </fieldset>
      <fieldset>
        <legend className="mb-2 text-sm font-semibold">Tiện nghi</legend>
        {FILTER_AMENITIES.map((code) => (
          <Checkbox key={code} checked={f.amenities.includes(code)} onCheckedChange={() => set({ amenities: toggle(f.amenities, code) })} label={AMENITIES.find((a) => a.code === code)?.name ?? code} />
        ))}
      </fieldset>
      <fieldset>
        <legend className="mb-2 text-sm font-semibold">Chính sách huỷ phòng</legend>
        {(Object.keys(CANCELLATION_LABEL) as CancellationPolicy[]).map((c) => (
          <Checkbox key={c} checked={f.policies.includes(c)} onCheckedChange={() => set({ policies: toggle(f.policies, c) })} label={CANCELLATION_LABEL[c]} />
        ))}
      </fieldset>
      <Checkbox checked={f.availableOnly} onCheckedChange={(v) => set({ availableOnly: v })} label={<span className="font-semibold">Chỉ hiện nơi còn phòng trống</span>} />
    </div>
  );
}

export default function StaysPage() {
  const [params, setParams] = useSearchParams();
  const search = useSearchStore();
  const [f, setF] = useState<StayFilters>(() => ({
    ...DEFAULT_FILTERS,
    area: params.get('area') ?? '',
    checkIn: params.get('checkIn') ?? search.checkIn,
    checkOut: params.get('checkOut') ?? search.checkOut,
    adults: Number(params.get('adults') ?? search.adults),
    children: Number(params.get('children') ?? search.children),
    rooms: Number(params.get('rooms') ?? search.rooms),
    types: (params.get('type')?.split(',').filter(Boolean) as PropertyType[]) ?? [],
  }));
  const [view, setView] = useState<'grid' | 'list' | 'map'>((params.get('view') as 'grid' | 'list' | 'map') ?? 'grid');
  const [sheet, setSheet] = useState(false);
  const desktop = useMediaQuery('(min-width: 1024px)');
  const set = (p: Partial<StayFilters>) => setF((s) => ({ ...s, ...p }));

  // Đồng bộ khi thanh tìm kiếm điều hướng tới trang với query mới
  useEffect(() => {
    setF((s) => ({
      ...s,
      area: params.get('area') ?? s.area,
      checkIn: params.get('checkIn') ?? s.checkIn,
      checkOut: params.get('checkOut') ?? s.checkOut,
      adults: Number(params.get('adults') ?? s.adults),
      children: Number(params.get('children') ?? s.children),
      rooms: Number(params.get('rooms') ?? s.rooms),
    }));
  }, [params]);

  const results = useStaySearch(f);
  const nights = f.checkIn && f.checkOut ? diffDays(f.checkIn, f.checkOut) : 0;
  const points: MapPoint[] = useMemo(() => (results ?? []).map((r) => ({ id: r.p.id, kind: 'stay', title: r.p.name, subtitle: `từ ${formatVND(r.fromPrice)}/đêm`, location: r.p.location, link: `/stays/${r.p.slug}` })), [results]);
  const qs = f.checkIn && f.checkOut ? `?checkIn=${f.checkIn}&checkOut=${f.checkOut}&adults=${f.adults}&children=${f.children}&rooms=${f.rooms}` : '';
  const activeCount = f.types.length + f.stars.length + f.amenities.length + f.policies.length + (f.minRating ? 1 : 0) + (f.availableOnly ? 1 : 0);

  return (
    <>
      <PageHero eyebrow="Lưu trú" title="Tìm nơi nghỉ bên biển" description="Khách sạn, homestay, resort, villa, nhà nghỉ và căn hộ nghỉ dưỡng – dữ liệu demo." scene="pool" seed={21}>
        <div className="mt-8 max-w-5xl">
          <SearchBox variant="glass" />
        </div>
      </PageHero>
      <div className="container-x py-10">
        <div className="mb-6 flex flex-wrap items-center gap-3">
          <div className="mr-auto">
            <p className="text-sm text-muted">
              {results ? <strong className="text-ocean-deep">{results.length} cơ sở</strong> : 'Đang tìm…'}
              {nights > 0 && (
                <>
                  {' '}· {formatDate(f.checkIn)} → {formatDate(f.checkOut)} ({nights} đêm) · {f.adults} NL{f.children ? `, ${f.children} TE` : ''} · {f.rooms} phòng
                </>
              )}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              <NativeSelect value={f.area} onChange={(e) => set({ area: e.target.value })} className="h-9 w-auto text-xs" aria-label="Khu vực">
                <option value="">Mọi khu vực</option>
                {AREAS.map((a) => (
                  <option key={a}>{a}</option>
                ))}
              </NativeSelect>
              <Input value={f.q} onChange={(e) => set({ q: e.target.value })} placeholder="Tìm theo tên…" className="h-9 w-48 text-xs" aria-label="Tìm theo tên" />
            </div>
          </div>
          <Button variant="outline" size="sm" className="lg:hidden" onClick={() => setSheet(true)}>
            <SlidersHorizontal /> Bộ lọc {activeCount > 0 && <Badge tone="primary">{activeCount}</Badge>}
          </Button>
          <NativeSelect value={f.sort} onChange={(e) => set({ sort: e.target.value as StayFilters['sort'] })} className="h-9 w-auto text-sm" aria-label="Sắp xếp">
            <option value="relevance">Phù hợp nhất</option>
            <option value="price_asc">Giá thấp đến cao</option>
            <option value="price_desc">Giá cao đến thấp</option>
            <option value="rating">Đánh giá tốt nhất</option>
            <option value="distance">Gần biển nhất</option>
          </NativeSelect>
          <div className="flex rounded-full bg-ocean-deep/5 p-1" role="radiogroup" aria-label="Chế độ xem">
            {([['grid', LayoutGrid, 'Lưới'], ['list', List, 'Danh sách'], ['map', MapIcon, 'Bản đồ']] as const).map(([v, Icon, label]) => (
              <button
                key={v}
                role="radio"
                aria-checked={view === v}
                aria-label={label}
                onClick={() => {
                  setView(v);
                  params.set('view', v);
                  setParams(params, { replace: true });
                }}
                className={cn('relative grid size-9 place-items-center rounded-full transition', view === v ? 'text-white' : 'text-muted')}
              >
                {view === v && <motion.span layoutId="view-pill" className="absolute inset-0 rounded-full bg-ocean" />}
                <Icon className="relative size-4" />
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-8 lg:grid-cols-[280px_1fr]">
          {desktop && (
            <aside className="sticky top-24 h-fit max-h-[calc(100svh-7rem)] overflow-y-auto rounded-3xl border border-line bg-white p-5" data-lenis-prevent>
              <FilterPanel f={f} set={set} reset={() => setF({ ...DEFAULT_FILTERS, checkIn: f.checkIn, checkOut: f.checkOut, adults: f.adults, children: f.children, rooms: f.rooms })} />
            </aside>
          )}
          <div className="min-w-0">
            {!results ? (
              <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="aspect-[4/5]" />)}</div>
            ) : results.length === 0 ? (
              <EmptyState title="Không tìm thấy nơi lưu trú phù hợp" description="Thử nới rộng khoảng giá, bỏ bớt tiện nghi hoặc đổi ngày." action={<Button onClick={() => setF({ ...DEFAULT_FILTERS })}>Xoá bộ lọc</Button>} />
            ) : view === 'map' ? (
              <div className="grid gap-5 xl:grid-cols-[1fr_340px]">
                <Suspense fallback={<Skeleton className="h-[640px]" />}>
                  <MapView points={points} height={640} />
                </Suspense>
                <ul className="max-h-[640px] space-y-3 overflow-y-auto pr-1" data-lenis-prevent>
                  {results.map((r) => (
                    <li key={r.p.id}>
                      <Link to={`/stays/${r.p.slug}${qs}`} className="flex gap-3 rounded-2xl border border-line bg-white p-3 hover:border-ocean">
                        <SceneImage image={r.p.cover} className="size-20 shrink-0 rounded-xl" />
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-ocean-deep">{r.p.name}</p>
                          <RatingStars value={r.p.ratingAvg} count={r.p.ratingCount} className="text-xs" />
                          <p className="text-sm font-bold text-ocean">{formatVND(r.fromPrice)}</p>
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ) : view === 'list' ? (
              <ul className="space-y-4">
                {results.map((r) => (
                  <motion.li key={r.p.id} layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
                    <Link to={`/stays/${r.p.slug}${qs}`} className="group grid gap-4 overflow-hidden rounded-3xl border border-line bg-white p-3 transition hover:shadow-lift sm:grid-cols-[260px_1fr_auto]" data-cursor="hover">
                      <div className="relative aspect-[4/3] overflow-hidden rounded-2xl sm:aspect-auto sm:h-full">
                        <SceneImage image={r.p.cover} className="size-full transition-transform duration-700 group-hover:scale-110" label />
                      </div>
                      <div className="py-2">
                        <div className="flex flex-wrap gap-1.5">
                          <Badge tone="primary">{PROPERTY_TYPE_LABEL[r.p.type]}</Badge>
                          <DemoBadge />
                          {r.p.seaView && <Badge tone="info">Hướng biển</Badge>}
                        </div>
                        <h3 className="mt-2 text-xl font-bold text-ocean-deep">{r.p.name}</h3>
                        <p className="mt-1 flex items-center gap-1 text-sm text-muted">
                          <MapPin className="size-3.5" /> {r.p.area} · <Waves className="size-3.5" /> {r.p.distanceToBeachM}m tới biển
                        </p>
                        <p className="mt-2 line-clamp-2 text-sm text-muted">{r.p.shortDescription}</p>
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {r.p.amenityCodes.slice(0, 5).map((c) => (
                            <span key={c} className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] text-muted">
                              {AMENITIES.find((a) => a.code === c)?.name}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div className="flex flex-col items-end justify-between gap-3 p-2 text-right">
                        <RatingStars value={r.p.ratingAvg} count={r.p.ratingCount} />
                        <div>
                          {r.available !== undefined && (r.available > 0 ? <Badge tone="success">Còn {r.available} phòng</Badge> : <Badge tone="danger">Hết phòng</Badge>)}
                          <p className="mt-2 text-xs text-muted">từ</p>
                          <p className="text-2xl font-bold text-ocean">{formatVND(r.fromPrice)}</p>
                          <p className="text-xs text-muted">/đêm · {CANCELLATION_LABEL[r.p.cancellationPolicy]}</p>
                        </div>
                      </div>
                    </Link>
                  </motion.li>
                ))}
              </ul>
            ) : (
              <motion.div layout className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {results.map((r) => (
                  <motion.div key={r.p.id} layout initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }}>
                    <PropertyCard p={r.p} fromPrice={r.fromPrice} available={r.available} query={qs} />
                  </motion.div>
                ))}
              </motion.div>
            )}
          </div>
        </div>
      </div>
      <Drawer open={sheet} onOpenChange={setSheet} title="Bộ lọc" side="bottom" footer={<Button className="w-full" onClick={() => setSheet(false)}>Xem {results?.length ?? 0} kết quả</Button>}>
        <FilterPanel f={f} set={set} reset={() => setF({ ...DEFAULT_FILTERS })} />
      </Drawer>
    </>
  );
}
