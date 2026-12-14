import { Hero, HeroSearch } from './sections/Hero';
import { DestinationsRail, FeaturedStays, IntroStory, ResortVilla } from './sections/Story';
import { Cuisine, Experiences, Itineraries, MapTeaser, Tours } from './sections/Discover';
import { BlogTeaser, BookingCta, Gallery, HomeFaq, Testimonials } from './sections/Community';
import { useLive } from '@/hooks/useData';
import { db } from '@/database/db';
import { Link } from 'react-router-dom';

function PromoStrip() {
  const promo = useLive(async () => (await db.banners.where('placement').equals('promo_strip').toArray()).find((b) => b.active), []);
  if (!promo) return null;
  return (
    <div className="container-x mt-8">
      <Link to={promo.ctaLink} className="flex flex-wrap items-center justify-center gap-2 rounded-full bg-sunset/15 px-5 py-2.5 text-center text-sm font-semibold text-[#9a4f08] transition hover:bg-sunset/25">
        🎁 {promo.title} <span className="underline">{promo.ctaLabel}</span>
      </Link>
    </div>
  );
}

/** Trang chủ – 17 section theo master prompt (Footer nằm trong layout). */
export default function HomePage() {
  return (
    <>
      <Hero />
      <HeroSearch />
      <PromoStrip />
      <IntroStory />
      <DestinationsRail />
      <FeaturedStays />
      <ResortVilla />
      <Cuisine />
      <Experiences />
      <Tours />
      <Itineraries />
      <MapTeaser />
      <Gallery />
      <Testimonials />
      <BlogTeaser />
      <HomeFaq />
      <BookingCta />
    </>
  );
}
