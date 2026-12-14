import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EmptyState, Skeleton } from '@/components/ui/primitives';
import { DestinationCard, PropertyCard, RestaurantCard, TourCard } from '@/components/booking/ServiceCards';
import { useFavorites, useLive } from '@/hooks/useData';
import { db } from '@/database/db';
import { usePageTitle } from '@/app/SeoManager';

export default function FavoritesPage() {
  usePageTitle('Yêu thích');
  const favs = useFavorites();
  const ids = (k: string) => favs.filter((f) => f.kind === k).map((f) => f.refId);
  const data = useLive(async () => {
    const [stays, restaurants, tours, destinations] = await Promise.all([
      db.properties.bulkGet(ids('stay')),
      db.restaurants.bulkGet(ids('restaurant')),
      db.tours.bulkGet(ids('tour')),
      db.destinations.bulkGet(ids('destination')),
    ]);
    const ok = <T,>(arr: (T | undefined)[]) => arr.filter((x): x is T => !!x);
    return { stays: ok(stays), restaurants: ok(restaurants), tours: ok(tours), destinations: ok(destinations) };
  }, [favs.map((f) => f.refId).join(',')]);

  const total = data ? data.stays.length + data.restaurants.length + data.tours.length + data.destinations.length : 0;

  return (
    <div className="container-x pt-28 pb-20">
      <h1 className="font-serif text-4xl font-semibold text-ocean-deep">Danh sách yêu thích</h1>
      <p className="mt-1 text-muted">Những nơi bạn đã lưu để quay lại sau.</p>
      {!data ? (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-80 rounded-3xl" />
          ))}
        </div>
      ) : total === 0 ? (
        <div className="mt-10">
          <EmptyState icon={<Heart className="size-6" />} title="Chưa có mục yêu thích" description="Nhấn biểu tượng trái tim trên nơi lưu trú, nhà hàng hoặc trải nghiệm để lưu lại." action={<Button asChild><Link to="/explore">Khám phá ngay</Link></Button>} />
        </div>
      ) : (
        <div className="mt-8 space-y-12">
          {data.stays.length > 0 && (
            <Section title="Nơi lưu trú">
              {data.stays.map((p) => (
                <PropertyCard key={p.id} p={p} />
              ))}
            </Section>
          )}
          {data.restaurants.length > 0 && (
            <Section title="Nhà hàng">
              {data.restaurants.map((r) => (
                <RestaurantCard key={r.id} r={r} />
              ))}
            </Section>
          )}
          {data.tours.length > 0 && (
            <Section title="Tour & trải nghiệm">
              {data.tours.map((t) => (
                <TourCard key={t.id} t={t} />
              ))}
            </Section>
          )}
          {data.destinations.length > 0 && (
            <Section title="Điểm đến">
              {data.destinations.map((d) => (
                <DestinationCard key={d.id} d={d} className="aspect-[4/5]" />
              ))}
            </Section>
          )}
        </div>
      )}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mb-4 text-xl font-bold text-ocean-deep">{title}</h2>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{children}</div>
    </section>
  );
}
