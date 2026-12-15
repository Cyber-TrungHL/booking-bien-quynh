import { lazy, Suspense, useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, Clock, ExternalLink, MapPin, Route, Sparkles } from 'lucide-react';
import { Gallery } from '@/components/media/Gallery';
import { DestinationCard, FavoriteButton, PropertyCard, RestaurantCard, SectionHeading, TourCard } from '@/components/booking/ServiceCards';
import { Reveal } from '@/components/animations/Effects';
import { Button } from '@/components/ui/button';
import { Badge, EmptyState, Skeleton } from '@/components/ui/primitives';
import { useLive } from '@/hooks/useData';
import { db } from '@/database/db';
import { usePageTitle } from '@/app/SeoManager';
import { directionsUrl, type MapPoint } from '@/components/maps/MapView';
import type { ImageRef, SceneKind } from '@/types/models';
import { DESTINATION_CATEGORY_LABEL, distanceKm } from './labels';

const MapView = lazy(() => import('@/components/maps/MapView'));

const EXTRA_SCENES: SceneKind[] = ['beach', 'sunrise', 'boats', 'village', 'sunset'];

export default function DestinationDetailPage() {
  const { slug = '' } = useParams();
  const data = useLive(async () => {
    const d = await db.destinations.where('slug').equals(slug).first();
    if (!d || d.status !== 'published') return { d: null };
    const ok = <T extends { status: string; moderation: string }>(x: T) => x.status === 'active' && x.moderation === 'approved';
    const [props, rests, tours, dests] = await Promise.all([db.properties.toArray(), db.restaurants.toArray(), db.tours.toArray(), db.destinations.toArray()]);
    const near = <T extends { location: { lat: number; lng: number } }>(list: T[], n: number) =>
      list
        .map((x) => ({ x, km: distanceKm(d.location, x.location) }))
        .sort((a, b) => a.km - b.km)
        .slice(0, n)
        .map((r) => r.x);
    return {
      d,
      stays: near(props.filter(ok), 3),
      restaurants: near(rests.filter(ok), 3),
      tours: near(tours.filter(ok), 3),
      others: near(
        dests.filter((x) => x.id !== d.id && x.status === 'published'),
        4,
      ),
    };
  }, [slug]);
  usePageTitle(data?.d?.name);

  const images: ImageRef[] = useMemo(() => {
    const d = data?.d;
    if (!d) return [];
    return [d.cover, ...EXTRA_SCENES.filter((s) => s !== d.cover.scene).slice(0, 4).map((scene, i) => ({ scene, seed: d.cover.seed + i + 1, alt: `${d.name} – ảnh minh hoạ ${i + 2}` }))];
  }, [data?.d]);

  if (!data) {
    return (
      <div className="container-x space-y-6 pt-28 pb-16">
        <Skeleton className="h-10 w-1/2" />
        <Skeleton className="h-[420px]" />
      </div>
    );
  }
  if (!data.d) {
    return (
      <div className="container-x pt-32 pb-20">
        <EmptyState title="Không tìm thấy điểm đến" description="Điểm đến không tồn tại hoặc đã bị ẩn." action={<Button asChild><Link to="/destinations">Xem các điểm đến</Link></Button>} />
      </div>
    );
  }

  const d = data.d;
  const point: MapPoint = { id: d.id, kind: 'destination', title: d.name, subtitle: DESTINATION_CATEGORY_LABEL[d.category], location: d.location, link: `/destinations/${d.slug}` };

  return (
    <div className="pt-24 pb-20">
      <div className="container-x">
        <Link to="/destinations" className="inline-flex items-center gap-1.5 text-sm font-semibold text-ocean hover:underline">
          <ArrowLeft className="size-4" /> Tất cả điểm đến
        </Link>
        <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap gap-2">
              <Badge tone="teal">{DESTINATION_CATEGORY_LABEL[d.category]}</Badge>
              {d.needsVerification && <Badge tone="warning">Thông tin cần xác minh</Badge>}
            </div>
            <h1 className="mt-3 font-serif text-4xl font-semibold text-ocean-deep sm:text-5xl">{d.name}</h1>
            <p className="mt-2 max-w-2xl text-lg text-muted">{d.shortDescription}</p>
          </div>
          <FavoriteButton kind="destination" refId={d.id} />
        </div>
        <div className="mt-8">
          <Gallery images={images} />
        </div>

        <div className="mt-12 grid gap-10 lg:grid-cols-[1fr_380px]">
          <div>
            <Reveal>
              <h2 className="font-serif text-2xl font-semibold text-ocean-deep">Giới thiệu</h2>
              <p className="mt-4 text-lg leading-8 text-ink/80">{d.description}</p>
            </Reveal>
            <Reveal className="mt-8">
              <h2 className="font-serif text-2xl font-semibold text-ocean-deep">Điểm nổi bật</h2>
              <ul className="mt-4 flex flex-wrap gap-2">
                {d.highlights.map((h) => (
                  <li key={h} className="inline-flex items-center gap-1.5 rounded-full bg-aqua/20 px-4 py-2 text-sm font-medium text-ocean-deep">
                    <Sparkles className="size-4 text-turquoise" /> {h}
                  </li>
                ))}
              </ul>
            </Reveal>
            <Reveal className="mt-8 rounded-3xl bg-sand/40 p-6">
              <h2 className="font-bold text-ocean-deep">Mẹo cho chuyến đi</h2>
              <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm leading-6 text-ink/80">
                <li>
                  Thời điểm gợi ý: <strong>{d.bestTime}</strong>.
                </li>
                <li>Theo dõi dự báo thời tiết và thuỷ triều trước khi đi, đặc biệt khi tắm biển hoặc đi thuyền.</li>
                <li>Tôn trọng không gian sinh hoạt của người dân địa phương, hỏi ý kiến trước khi chụp ảnh cận cảnh.</li>
                <li>Mang rác về và hạn chế đồ nhựa dùng một lần.</li>
              </ul>
            </Reveal>
            {d.needsVerification && (
              <p className="mt-6 flex gap-2 text-sm text-amber-800">
                <AlertTriangle className="size-4 shrink-0" /> Nội dung mô tả mang tính tham khảo cho bản thử nghiệm; vui lòng kiểm chứng thông tin từ nguồn chính thống.
              </p>
            )}
          </div>
          <aside className="space-y-4">
            <div className="rounded-3xl border border-line bg-white p-5">
              <p className="flex items-center gap-2 text-sm text-muted">
                <Clock className="size-4" /> Thời điểm đẹp: <strong className="text-ink">{d.bestTime}</strong>
              </p>
              <p className="mt-2 flex items-center gap-2 text-sm text-muted">
                <MapPin className="size-4" /> Vị trí minh hoạ trên bản đồ
              </p>
              <div className="mt-4">
                <Suspense fallback={<Skeleton className="h-64" />}>
                  <MapView points={[point]} height={260} cluster={false} />
                </Suspense>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button asChild variant="outline" size="sm">
                  <a href={directionsUrl(d.location)} target="_blank" rel="noopener noreferrer">
                    Chỉ đường <ExternalLink />
                  </a>
                </Button>
                <Button asChild size="sm">
                  <Link to={`/trip-planner?template=custom&add=destination:${d.id}`}>
                    <Route /> Thêm vào lịch trình
                  </Link>
                </Button>
              </div>
            </div>
          </aside>
        </div>
      </div>

      {data.stays && data.stays.length > 0 && (
        <section className="container-x mt-20">
          <SectionHeading eyebrow="Gần đây" title="Lưu trú lân cận" action={<Button asChild variant="outline"><Link to="/stays">Xem tất cả</Link></Button>} />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {data.stays.map((p) => (
              <PropertyCard key={p.id} p={p} />
            ))}
          </div>
        </section>
      )}
      {data.restaurants && data.restaurants.length > 0 && (
        <section className="container-x mt-16">
          <SectionHeading eyebrow="Ăn gì gần đây" title="Nhà hàng lân cận" action={<Button asChild variant="outline"><Link to="/restaurants">Xem tất cả</Link></Button>} />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {data.restaurants.map((r) => (
              <RestaurantCard key={r.id} r={r} />
            ))}
          </div>
        </section>
      )}
      {data.tours && data.tours.length > 0 && (
        <section className="container-x mt-16">
          <SectionHeading eyebrow="Trải nghiệm" title="Tour & hoạt động gần đây" action={<Button asChild variant="outline"><Link to="/experiences">Xem tất cả</Link></Button>} />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {data.tours.map((t) => (
              <TourCard key={t.id} t={t} />
            ))}
          </div>
        </section>
      )}
      {data.others && data.others.length > 0 && (
        <section className="container-x mt-16">
          <SectionHeading eyebrow="Khám phá thêm" title="Điểm đến khác" />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {data.others.map((o) => (
              <DestinationCard key={o.id} d={o} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
