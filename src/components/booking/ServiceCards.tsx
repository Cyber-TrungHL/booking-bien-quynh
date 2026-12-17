import type { MouseEvent, ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Clock, Heart, MapPin, Star, Users, Waves } from 'lucide-react';
import { motion } from 'motion/react';
import type { Destination, Property, Restaurant, Tour, ServiceKind } from '@/types/models';
import { SceneImage } from '@/components/media/SceneImage';
import { Badge, DemoBadge } from '@/components/ui/primitives';
import { TiltCard } from '@/components/animations/Effects';
import { useFavorites } from '@/hooks/useData';
import { useAuthStore } from '@/stores/authStore';
import { db } from '@/database/db';
import { uid } from '@/utils/id';
import { nowISO } from '@/utils/date';
import { cn, formatVND } from '@/utils/format';
import { EXPERIENCE_CATEGORY_LABEL, PROPERTY_TYPE_LABEL } from '@/constants/labels';

export function RatingStars({ value, count, className, light }: { value: number; count?: number; className?: string; light?: boolean }) {
  if (!count) return <span className={cn('text-xs', light ? 'text-white/70' : 'text-muted')}>Chưa có đánh giá</span>;
  return (
    <span className={cn('inline-flex items-center gap-1 text-sm', className)} aria-label={`Đánh giá ${value} trên 5, ${count} lượt`}>
      <Star className="size-4 fill-sunset text-sunset" />
      <span className="font-bold">{value.toFixed(1)}</span>
      <span className={light ? 'text-white/70' : 'text-muted'}>({count})</span>
    </span>
  );
}

/** Nút yêu thích – micro-interaction nhịp tim. */
export function FavoriteButton({ kind, refId, className }: { kind: ServiceKind | 'destination'; refId: string; className?: string }) {
  const user = useAuthStore((s) => s.user);
  const favs = useFavorites();
  const navigate = useNavigate();
  const fav = favs.find((f) => f.refId === refId);
  const toggle = async (e: MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      toast.info('Đăng nhập để lưu danh sách yêu thích');
      navigate('/login?redirect=/favorites');
      return;
    }
    if (fav) {
      await db.favorites.delete(fav.id);
      toast('Đã bỏ khỏi yêu thích');
    } else {
      const now = nowISO();
      await db.favorites.add({ id: uid('fav'), userId: user.id, kind, refId, createdAt: now, updatedAt: now, createdBy: user.id });
      toast.success('Đã thêm vào yêu thích');
    }
  };
  return (
    <motion.button
      type="button"
      onClick={toggle}
      whileTap={{ scale: 0.8 }}
      className={cn('grid size-10 place-items-center rounded-full bg-white/85 text-ocean-deep shadow-soft backdrop-blur transition hover:bg-white', className)}
      aria-pressed={!!fav}
      aria-label={fav ? 'Bỏ yêu thích' : 'Thêm vào yêu thích'}
    >
      <motion.span key={fav ? 'on' : 'off'} initial={{ scale: 0.6 }} animate={{ scale: [0.6, 1.3, 1] }} transition={{ duration: 0.4 }}>
        <Heart className={cn('size-[18px]', fav && 'fill-red-500 text-red-500')} />
      </motion.span>
    </motion.button>
  );
}

function CardShell({ to, image, children, badges, fav }: { to: string; image: ReactNode; children: ReactNode; badges?: ReactNode; fav?: ReactNode }) {
  return (
    <TiltCard className="group h-full rounded-3xl">
      <Link to={to} className="flex h-full flex-col overflow-hidden rounded-3xl border border-line/70 bg-white shadow-[0_1px_2px_rgb(3_43_68/0.05)] transition-shadow duration-500 hover:shadow-lift" data-cursor="hover">
        <div className="relative aspect-[4/3] overflow-hidden">
          <div className="absolute inset-0 transition-transform duration-[1.2s] ease-[var(--ease-out-expo)] group-hover:scale-110">{image}</div>
          <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/35 to-transparent" />
          <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">{badges}</div>
          <div className="absolute top-3 right-3">{fav}</div>
        </div>
        <div className="flex flex-1 flex-col p-5">{children}</div>
      </Link>
    </TiltCard>
  );
}

export function PropertyCard({ p, fromPrice, available, query = '' }: { p: Property; fromPrice?: number; available?: number; query?: string }) {
  return (
    <CardShell
      to={`/stays/${p.slug}${query}`}
      image={<SceneImage image={p.cover} className="size-full" label />}
      badges={
        <>
          <Badge tone="primary" className="bg-white/90">{PROPERTY_TYPE_LABEL[p.type]}</Badge>
          <DemoBadge />
        </>
      }
      fav={<FavoriteButton kind="stay" refId={p.id} />}
    >
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-[17px] leading-snug font-bold text-ocean-deep">{p.name}</h3>
        <span className="shrink-0 text-xs text-sunset">{'★'.repeat(p.stars)}</span>
      </div>
      <p className="mt-1 flex items-center gap-1 text-sm text-muted">
        <MapPin className="size-3.5" /> {p.area}
      </p>
      <div className="mt-3 flex flex-wrap gap-1.5">
        <Badge tone="teal">
          <Waves className="size-3" /> {p.distanceToBeachM}m tới biển
        </Badge>
        {p.seaView && <Badge tone="info">Hướng biển</Badge>}
        {available !== undefined && (available > 0 ? <Badge tone="success">Còn {available} phòng</Badge> : <Badge tone="danger">Hết phòng</Badge>)}
      </div>
      <div className="mt-auto flex items-end justify-between gap-2 pt-4">
        <RatingStars value={p.ratingAvg} count={p.ratingCount} />
        {fromPrice !== undefined && (
          <p className="text-right">
            <span className="block text-[11px] text-muted">từ</span>
            <span className="text-lg font-bold text-ocean tabular-nums">{formatVND(fromPrice)}</span>
            <span className="text-xs text-muted">/đêm</span>
          </p>
        )}
      </div>
    </CardShell>
  );
}

export function RestaurantCard({ r }: { r: Restaurant }) {
  return (
    <CardShell
      to={`/restaurants/${r.slug}`}
      image={<SceneImage image={r.cover} className="size-full" label />}
      badges={
        <>
          <Badge tone="sand">{r.cuisine}</Badge>
          <DemoBadge />
        </>
      }
      fav={<FavoriteButton kind="restaurant" refId={r.id} />}
    >
      <h3 className="text-[17px] leading-snug font-bold text-ocean-deep">{r.name}</h3>
      <p className="mt-1 line-clamp-2 text-sm text-muted">{r.shortDescription}</p>
      <p className="mt-3 flex items-center gap-1.5 text-xs text-muted">
        <Clock className="size-3.5" /> {r.openTime} – {r.closeTime}
      </p>
      <div className="mt-auto flex items-end justify-between gap-2 pt-4">
        <RatingStars value={r.ratingAvg} count={r.ratingCount} />
        <span className="text-sm font-semibold text-ocean tabular-nums">
          {formatVND(r.priceFrom)} – {formatVND(r.priceTo)}
        </span>
      </div>
    </CardShell>
  );
}

/** `search`: query string (không có "?") chuyển ngày/số khách đã chọn sang trang chi tiết. */
export function TourCard({ t, search }: { t: Tour; search?: string }) {
  const base = t.kind === 'tour' ? '/tours' : '/experiences';
  return (
    <CardShell
      to={`${base}/${t.slug}${search ? `?${search}` : ''}`}
      image={<SceneImage image={t.cover} className="size-full" label />}
      badges={
        <>
          <Badge tone="primary" className="bg-white/90">{EXPERIENCE_CATEGORY_LABEL[t.category]}</Badge>
          <DemoBadge />
        </>
      }
      fav={<FavoriteButton kind="tour" refId={t.id} />}
    >
      <h3 className="text-[17px] leading-snug font-bold text-ocean-deep">{t.name}</h3>
      <p className="mt-2 flex flex-wrap gap-3 text-xs text-muted">
        <span className="inline-flex items-center gap-1">
          <Clock className="size-3.5" /> {t.durationHours >= 24 ? '1 ngày' : `${t.durationHours} giờ`}
        </span>
        <span className="inline-flex items-center gap-1">
          <Users className="size-3.5" /> Tối đa {t.maxGuests}
        </span>
      </p>
      <div className="mt-auto flex items-end justify-between gap-2 pt-4">
        <RatingStars value={t.ratingAvg} count={t.ratingCount} />
        <p className="text-right">
          <span className="text-lg font-bold text-ocean tabular-nums">{formatVND(t.priceAdult)}</span>
          <span className="text-xs text-muted">/người</span>
        </p>
      </div>
    </CardShell>
  );
}

export function DestinationCard({ d, className }: { d: Destination; className?: string }) {
  return (
    <Link to={`/destinations/${d.slug}`} className={cn('group relative block overflow-hidden rounded-3xl', className)} data-cursor="hover">
      <SceneImage image={d.cover} className="aspect-[3/4] w-full" imgClassName="transition-transform duration-[1.4s] ease-[var(--ease-out-expo)] group-hover:scale-110" />
      <div className="absolute inset-0 bg-gradient-to-t from-navy/85 via-navy/10 to-transparent" />
      <div className="absolute top-3 right-3">
        <FavoriteButton kind="destination" refId={d.id} />
      </div>
      <div className="absolute inset-x-0 bottom-0 p-5 text-white">
        <p className="eyebrow text-aqua">{d.bestTime}</p>
        <h3 className="mt-1.5 font-serif text-2xl leading-tight">{d.name}</h3>
        <p className="mt-1.5 line-clamp-2 max-h-0 text-sm text-white/80 opacity-0 transition-all duration-500 group-hover:max-h-12 group-hover:opacity-100">{d.shortDescription}</p>
      </div>
    </Link>
  );
}

export function SectionHeading({ eyebrow, title, description, action, light, align = 'left' }: { eyebrow?: string; title: ReactNode; description?: ReactNode; action?: ReactNode; light?: boolean; align?: 'left' | 'center' }) {
  return (
    <div className={cn('mb-10 flex flex-wrap items-end justify-between gap-6', align === 'center' && 'flex-col items-center text-center')}>
      <div className={cn('max-w-2xl', align === 'center' && 'mx-auto')}>
        {eyebrow && <p className={cn('eyebrow mb-3', light ? 'text-aqua' : 'text-ocean')}>{eyebrow}</p>}
        <h2 className={cn('font-serif text-3xl leading-[1.1] font-semibold sm:text-4xl lg:text-5xl', light ? 'text-white' : 'text-ocean-deep')}>{title}</h2>
        {description && <p className={cn('mt-4 text-base leading-7', light ? 'text-white/70' : 'text-muted')}>{description}</p>}
      </div>
      {action}
    </div>
  );
}
