import { cn } from '@/utils/format';

/**
 * Logo vector: chữ Q cách điệu = vòng mặt trời + đường bờ biển,
 * đuôi chữ Q là con sóng.
 */
export function LogoMark({ className, animated = false }: { className?: string; animated?: boolean }) {
  return (
    <svg viewBox="0 0 64 64" className={cn('shrink-0', className)} aria-hidden>
      <defs>
        <linearGradient id="bq-sun" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFB86B" />
          <stop offset="1" stopColor="#FF9F43" />
        </linearGradient>
        <linearGradient id="bq-sea" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#00B4D8" />
          <stop offset="1" stopColor="#0077B6" />
        </linearGradient>
      </defs>
      {/* Vòng chữ Q */}
      <path
        className={animated ? 'bq-draw' : undefined}
        d="M32 6a26 26 0 1 0 17.4 45.3"
        fill="none"
        stroke="url(#bq-sea)"
        strokeWidth="5.5"
        strokeLinecap="round"
      />
      {/* Mặt trời */}
      <circle cx="32" cy="28" r="9" fill="url(#bq-sun)" />
      {/* Đường bờ biển / sóng */}
      <path className={animated ? 'bq-draw' : undefined} d="M14 38c4-3 8-3 12 0s8 3 12 0 8-3 12 0" fill="none" stroke="#00B4D8" strokeWidth="3.6" strokeLinecap="round" />
      <path className={animated ? 'bq-draw' : undefined} d="M18 45c3.4-2.4 6.8-2.4 10.2 0s6.8 2.4 10.2 0" fill="none" stroke="#0077B6" strokeWidth="3.2" strokeLinecap="round" />
      {/* Đuôi chữ Q = con sóng */}
      <path className={animated ? 'bq-draw' : undefined} d="M44 48c4 1 8 5 14 4" fill="none" stroke="url(#bq-sea)" strokeWidth="5.5" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ className, light = false, compact = false }: { className?: string; light?: boolean; compact?: boolean }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <LogoMark className="size-9" />
      {!compact && (
        <span className="leading-none">
          <span className={cn('block font-display text-[15px] font-extrabold tracking-[0.08em]', light ? 'text-white' : 'text-ocean-deep')}>BOOKING BIỂN QUỲNH</span>
          <span className={cn('mt-1 block text-[10px] font-medium tracking-[0.28em] uppercase', light ? 'text-white/70' : 'text-muted')}>Quynh Beach Booking</span>
        </span>
      )}
    </span>
  );
}
