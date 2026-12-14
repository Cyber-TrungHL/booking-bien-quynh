import { db } from '@/database/db';
import { useLive } from '@/hooks/useData';
import { useAuthStore } from '@/stores/authStore';
import type { Booking, Partner, Property, Restaurant, Tour } from '@/types/models';

/** Partner hiện tại: đối tác đăng nhập hoặc admin xem thử (mặc định p_01, có thể đổi). */
export function usePartnerId(): string {
  const user = useAuthStore((s) => s.user);
  if (user?.role === 'partner' && user.partnerId) return user.partnerId;
  const override = typeof window !== 'undefined' ? window.localStorage.getItem('bq.adminPartnerView') : null;
  return override || 'p_01';
}

export function usePartner(): Partner | undefined {
  const pid = usePartnerId();
  return useLive(() => db.partners.get(pid), [pid]);
}

export function usePartnerBookings(): Booking[] | undefined {
  const pid = usePartnerId();
  return useLive(() => db.bookings.where('partnerId').equals(pid).toArray(), [pid]);
}

export function usePartnerProperties(): Property[] | undefined {
  const pid = usePartnerId();
  return useLive(() => db.properties.where('partnerId').equals(pid).toArray(), [pid]);
}

export function usePartnerRestaurants(): Restaurant[] | undefined {
  const pid = usePartnerId();
  return useLive(() => db.restaurants.where('partnerId').equals(pid).toArray(), [pid]);
}

export function usePartnerTours(): Tour[] | undefined {
  const pid = usePartnerId();
  return useLive(() => db.tours.where('partnerId').equals(pid).toArray(), [pid]);
}

export function errMsg(e: unknown): string {
  return e instanceof Error ? e.message : 'Có lỗi xảy ra';
}
