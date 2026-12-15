import { lazy, Suspense, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ExternalLink, List, Map as MapIcon, MapPinOff, Search } from 'lucide-react';
import { Input } from '@/components/ui/form';
import { Button } from '@/components/ui/button';
import { EmptyState, Skeleton } from '@/components/ui/primitives';
import { useLive } from '@/hooks/useData';
import { db } from '@/database/db';
import { usePageTitle } from '@/app/SeoManager';
import { MAP_KIND_STYLE, directionsUrl, type MapKind, type MapPoint } from '@/components/maps/MapView';
import { PROPERTY_TYPE_LABEL, EXPERIENCE_CATEGORY_LABEL } from '@/constants/labels';
import { cn, formatVND, matchText } from '@/utils/format';
import { DESTINATION_CATEGORY_LABEL } from './labels';

const MapView = lazy(() => import('@/components/maps/MapView'));
const KINDS = Object.keys(MAP_KIND_STYLE) as MapKind[];

export default function MapPage() {
  usePageTitle('Bản đồ khám phá');
  const [params, setParams] = useSearchParams();
  const initialKinds = (params.get('kinds')?.split(',').filter((k): k is MapKind => KINDS.includes(k as MapKind)) ?? []) as MapKind[];
  const [kinds, setKinds] = useState<MapKind[]>(initialKinds.length ? initialKinds : KINDS);
  const [q, setQ] = useState(params.get('q') ?? '');
  const [active, setActive] = useState<MapPoint | null>(null);
  const [mobileView, setMobileView] = useState<'map' | 'list'>('map');

  const points = useLive(async () => {
    const ok = <T extends { status: string; moderation: string }>(x: T) => x.status === 'active' && x.moderation === 'approved';
    const [props, rests, tours, dests] = await Promise.all([db.properties.toArray(), db.restaurants.toArray(), db.tours.toArray(), db.destinations.toArray()]);
    const out: MapPoint[] = [
      ...props.filter(ok).map((p): MapPoint => ({ id: p.id, kind: 'stay', title: p.name, subtitle: `${PROPERTY_TYPE_LABEL[p.type]} · ${p.area}`, location: p.location, link: `/stays/${p.slug}` })),
      ...rests.filter(ok).map((r): MapPoint => ({ id: r.id, kind: 'restaurant', title: r.name, subtitle: `${r.cuisine} · ${formatVND(r.priceFrom)}+`, location: r.location, link: `/restaurants/${r.slug}` })),
      ...tours.filter(ok).map((t): MapPoint => ({ id: t.id, kind: 'tour', title: t.name, subtitle: EXPERIENCE_CATEGORY_LABEL[t.category], location: t.location, link: `/${t.kind === 'tour' ? 'tours' : 'experiences'}/${t.slug}` })),
      ...dests.filter((d) => d.status === 'published').map((d): MapPoint => ({ id: d.id, kind: 'destination', title: d.name, subtitle: DESTINATION_CATEGORY_LABEL[d.category], location: d.location, link: `/destinations/${d.slug}` })),
    ];
    return out;
  }, []);

  const filtered = useMemo(() => (points ?? []).filter((p) => kinds.includes(p.kind) && (!q || matchText(`${p.title} ${p.subtitle ?? ''}`, q))), [points, kinds, q]);

  const toggleKind = (k: MapKind) => {
    const next = kinds.includes(k) ? kinds.filter((x) => x !== k) : [...kinds, k];
    setKinds(next);
    if (next.length === KINDS.length) params.delete('kinds');
    else params.set('kinds', next.join(','));
    setParams(params, { replace: true });
  };

  const select = (p: MapPoint) => {
    setActive(p);
    setMobileView('map');
  };

  const list = (
    <div className="h-full overflow-y-auto pr-1" data-lenis-prevent>
      {!points ? (
        <div className="space-y-3">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-20" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState icon={<MapPinOff className="size-6" />} title="Không có địa điểm phù hợp" description="Thử bật thêm loại địa điểm hoặc đổi từ khoá." action={<Button variant="outline" onClick={() => { setQ(''); setKinds(KINDS); }}>Đặt lại</Button>} />
      ) : (
        <ul className="space-y-2">
          {filtered.map((p) => {
            const s = MAP_KIND_STYLE[p.kind];
            return (
              <li key={p.id}>
                <div className={cn('rounded-2xl border p-3 transition', active?.id === p.id ? 'border-ocean bg-ocean/5' : 'border-line bg-white hover:border-ocean/40')}>
                  <button className="flex w-full items-start gap-3 text-left" onClick={() => select(p)} aria-label={`Xem ${p.title} trên bản đồ`}>
                    <span className="grid size-9 shrink-0 place-items-center rounded-full text-base" style={{ background: `${s.color}22` }} aria-hidden>
                      {s.emoji}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[11px] font-semibold tracking-wider uppercase" style={{ color: s.color }}>
                        {s.label}
                      </span>
                      <span className="block truncate font-semibold text-ocean-deep">{p.title}</span>
                      {p.subtitle && <span className="block truncate text-xs text-muted">{p.subtitle}</span>}
                    </span>
                  </button>
                  <div className="mt-2 flex gap-4 pl-12 text-xs font-semibold">
                    <Link to={p.link} className="text-ocean hover:underline">
                      Chi tiết
                    </Link>
                    <a href={directionsUrl(p.location)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-ocean hover:underline">
                      Chỉ đường <ExternalLink className="size-3" />
                    </a>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );

  return (
    <div className="container-x pt-24 pb-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow text-ocean">Bản đồ</p>
          <h1 className="mt-2 font-serif text-3xl font-semibold text-ocean-deep sm:text-4xl">Khám phá trên bản đồ</h1>
          <p className="mt-1 text-sm text-amber-800">Toạ độ các địa điểm là vị trí minh hoạ cho bản thử nghiệm, không phải vị trí doanh nghiệp thật.</p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
          <Input
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              if (e.target.value) params.set('q', e.target.value);
              else params.delete('q');
              setParams(params, { replace: true });
            }}
            placeholder="Tìm địa điểm…"
            className="pl-9"
            aria-label="Tìm địa điểm"
          />
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        {KINDS.map((k) => {
          const s = MAP_KIND_STYLE[k];
          const on = kinds.includes(k);
          const count = (points ?? []).filter((p) => p.kind === k).length;
          return (
            <button
              key={k}
              onClick={() => toggleKind(k)}
              aria-pressed={on}
              className={cn('inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-semibold transition', on ? 'text-white' : 'border-line bg-white text-ink/70')}
              style={on ? { background: s.color, borderColor: s.color } : undefined}
            >
              <span aria-hidden>{s.emoji}</span> {s.label} <span className="opacity-70">({count})</span>
            </button>
          );
        })}
        <div className="ml-auto flex rounded-full bg-ocean-deep/5 p-1 lg:hidden" role="radiogroup" aria-label="Chế độ xem">
          {([['map', MapIcon, 'Bản đồ'], ['list', List, 'Danh sách']] as const).map(([v, Icon, label]) => (
            <button key={v} role="radio" aria-checked={mobileView === v} onClick={() => setMobileView(v)} className={cn('inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold', mobileView === v ? 'bg-ocean text-white' : 'text-muted')}>
              <Icon className="size-4" /> {label}
            </button>
          ))}
        </div>
      </div>

      <p className="mt-3 text-sm text-muted">{filtered.length} địa điểm</p>

      <div className="mt-3 grid gap-5 lg:grid-cols-[360px_1fr]">
        <aside className={cn('h-[calc(100svh-17rem)] min-h-[420px]', mobileView === 'list' ? 'block' : 'hidden lg:block')}>{list}</aside>
        <div className={cn(mobileView === 'map' ? 'block' : 'hidden lg:block')}>
          <Suspense fallback={<Skeleton className="h-[calc(100svh-17rem)] min-h-[420px]" />}>
            <MapView points={filtered} activeId={active?.id} focus={active} height="calc(100svh - 17rem)" />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
