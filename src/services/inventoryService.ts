import { db } from '@/database/db';
import type { Booking, BookingStatus, ISODate, Restaurant, RoomInventory, RoomType, Tour, TourSchedule } from '@/types/models';
import { eachNight } from '@/utils/date';

/** Trạng thái booking còn giữ tồn (phòng/chỗ). Huỷ/Từ chối/Không đến => tự hoàn tồn. */
export const HOLDING_STATUSES: BookingStatus[] = ['Pending', 'Confirmed', 'CheckedIn'];

export function isHolding(b: Pick<Booking, 'status'>): boolean {
  return HOLDING_STATUSES.includes(b.status);
}

export interface DayAvailability {
  date: ISODate;
  capacity: number;
  booked: number;
  available: number;
  stopSell: boolean;
  blocked: number;
  overbooked: boolean;
  priceOverride?: number | null;
}

/**
 * Tính tồn phòng theo ngày cho một loại phòng.
 * capacity = số phòng vật lý khả dụng (không bảo trì/ngừng) + điều chỉnh − khoá
 * available = capacity − số phòng đã giữ bởi booking đang hiệu lực
 */
export async function roomTypeAvailability(
  roomTypeId: string,
  from: ISODate,
  toExclusive: ISODate,
  options: { excludeBookingId?: string } = {},
): Promise<DayAvailability[]> {
  const rt = await db.roomTypes.get(roomTypeId);
  if (!rt) return [];
  const [rooms, overrides, bookings] = await Promise.all([
    db.rooms.where('roomTypeId').equals(roomTypeId).toArray(),
    db.roomInventory.where('roomTypeId').equals(roomTypeId).toArray(),
    db.bookings.where('serviceId').equals(rt.propertyId).toArray(),
  ]);
  const physical = rooms.filter((r) => r.status !== 'inactive' && r.status !== 'maintenance').length;
  const relevant = bookings.filter(
    (b) => isHolding(b) && b.id !== options.excludeBookingId && b.startDate < toExclusive && b.endDate > from,
  );
  const items = relevant.length
    ? await db.bookingItems.where('bookingId').anyOf(relevant.map((b) => b.id)).toArray()
    : [];
  const ovMap = new Map(overrides.map((o) => [o.date, o]));

  return eachNight(from, toExclusive).map((date) => {
    const ov = ovMap.get(date);
    const capacity = Math.max(0, physical + (ov?.adjustment ?? 0) - (ov?.blocked ?? 0));
    let booked = 0;
    for (const b of relevant) {
      if (b.startDate <= date && b.endDate > date) {
        booked += items.filter((i) => i.bookingId === b.id && i.type === 'room' && i.refId === roomTypeId).reduce((s, i) => s + i.quantity, 0);
      }
    }
    const stopSell = ov?.stopSell ?? false;
    const available = stopSell ? 0 : Math.max(0, capacity - booked);
    return { date, capacity, booked, available, stopSell, blocked: ov?.blocked ?? 0, overbooked: booked > capacity, priceOverride: ov?.priceOverride };
  });
}

/** Số phòng tối đa có thể đặt liên tục cho cả khoảng ngày. */
export async function minAvailable(roomTypeId: string, checkIn: ISODate, checkOut: ISODate, excludeBookingId?: string): Promise<number> {
  const days = await roomTypeAvailability(roomTypeId, checkIn, checkOut, { excludeBookingId });
  if (!days.length) return 0;
  return Math.min(...days.map((d) => d.available));
}

export async function propertyAvailability(propertyId: string, checkIn: ISODate, checkOut: ISODate) {
  const types = await db.roomTypes.where('propertyId').equals(propertyId).toArray();
  const res: { roomType: RoomType; available: number }[] = [];
  for (const rt of types.filter((t) => t.status === 'active')) {
    res.push({ roomType: rt, available: await minAvailable(rt.id, checkIn, checkOut) });
  }
  return res;
}

export async function getOverrides(roomTypeId: string): Promise<RoomInventory[]> {
  return db.roomInventory.where('roomTypeId').equals(roomTypeId).toArray();
}

/* ---------------- TOUR ---------------- */
export async function scheduleLoad(schedule: TourSchedule, excludeBookingId?: string): Promise<number> {
  const items = await db.bookingItems.where('refId').equals(schedule.id).toArray();
  const ids = [...new Set(items.map((i) => i.bookingId))].filter((id) => id !== excludeBookingId);
  if (!ids.length) return 0;
  const bks = await db.bookings.where('id').anyOf(ids).toArray();
  return bks.filter(isHolding).reduce((s, b) => s + b.adults + b.children, 0);
}

export async function tourScheduleAvailability(tour: Tour, from: ISODate, days = 30) {
  const schedules = (await db.tourSchedules.where('tourId').equals(tour.id).toArray())
    .filter((s) => s.date >= from && s.status === 'open')
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, days);
  const out: { schedule: TourSchedule; remaining: number }[] = [];
  for (const s of schedules) out.push({ schedule: s, remaining: Math.max(0, s.capacity - (await scheduleLoad(s))) });
  return out;
}

/* ---------------- RESTAURANT ---------------- */
export const RESTAURANT_SLOTS = ['06:00', '06:30', '07:00', '11:00', '11:30', '12:00', '17:30', '18:00', '18:30', '19:00', '19:30', '20:00'];

export function slotsFor(r: Pick<Restaurant, 'openTime' | 'closeTime'>): string[] {
  return RESTAURANT_SLOTS.filter((s) => s >= r.openTime && s < r.closeTime);
}

export async function restaurantCapacity(restaurantId: string): Promise<number> {
  const tables = await db.restaurantTables.where('restaurantId').equals(restaurantId).toArray();
  return tables.filter((t) => t.status !== 'inactive').reduce((s, t) => s + t.seats, 0);
}

export async function restaurantSlotLoad(restaurantId: string, date: ISODate, time: string, excludeBookingId?: string): Promise<number> {
  const bks = await db.bookings.where('serviceId').equals(restaurantId).toArray();
  return bks
    .filter((b) => isHolding(b) && b.startDate === date && b.time === time && b.id !== excludeBookingId)
    .reduce((s, b) => s + b.adults + b.children, 0);
}
