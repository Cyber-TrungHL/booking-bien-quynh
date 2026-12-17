import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '@/database/db';
import { seedDatabase } from '@/database/seed';
import { createBookings, processPayment, quoteCartItem, validateCartChange } from './bookingService';
import { transitionBooking } from './bookingWorkflow';
import { cartCapacityIssues, minAvailable, restaurantCapacity, restaurantSlotLoad, scheduleLoad, slotsFor } from './inventoryService';
import { contactMatches, loadBookingGroup, lookupBookingGroup, normalizePhone, summarizeGroup } from './bookingResultService';
import { GUEST_ACTOR, type Actor } from './core';
import { addDays, todayISO } from '@/utils/date';
import type { CartItem, PaymentScenario, RestaurantCartItem, StayCartItem, TourCartItem } from '@/types/cart';
import type { PaymentMethod } from '@/types/models';

const customer: Actor = { id: 'u_cus_001', name: 'Khách Demo', role: 'customer' };
const partner: Actor = { id: 'u_partner_01', name: 'Chủ cơ sở 1', role: 'partner', partnerId: 'p_01' };
const guest = { fullName: 'Nguyễn Văn Test', email: 'test@demo.local', phone: '0900000000' };

const today = todayISO();
const far = addDays(today, 70); // ngoài vùng có booking seed
let seq = 0;
const nextId = () => `ci_${++seq}`;

function stay(over: Partial<StayCartItem> = {}): StayCartItem {
  return { id: nextId(), kind: 'stay', propertyId: 'prop_05', roomTypeId: 'rt_05_1', checkIn: far, checkOut: addDays(far, 2), rooms: 1, adults: 2, children: 0, addons: [], ...over };
}

/** Chụp số bản ghi của các bảng mà createBookings ghi vào – để chứng minh thất bại không để lại dữ liệu dở dang. */
async function snapshot() {
  const coupons = await db.coupons.toArray();
  return {
    bookings: await db.bookings.count(),
    bookingItems: await db.bookingItems.count(),
    bookingHistory: await db.bookingHistory.count(),
    notifications: await db.notifications.count(),
    auditLogs: await db.auditLogs.count(),
    couponUses: coupons.reduce((s, c) => s + c.usedCount, 0),
  };
}

/** Một lịch khởi hành còn mở, còn ít nhất 2 chỗ, cách hôm nay vài ngày (tránh lệch giờ trong ngày). */
async function openSchedule() {
  const tours = await db.tours.filter((t) => t.status === 'active' && t.moderation === 'approved').toArray();
  for (const tour of tours) {
    const schedules = (await db.tourSchedules.where('tourId').equals(tour.id).toArray()).filter((s) => s.status === 'open' && s.date >= addDays(today, 3)).sort((a, b) => a.date.localeCompare(b.date));
    for (const schedule of schedules) {
      const remaining = schedule.capacity - (await scheduleLoad(schedule));
      if (remaining >= 2) return { tour, schedule, remaining };
    }
  }
  throw new Error('Seed không có lịch khởi hành phù hợp');
}

async function openRestaurant() {
  const r = await db.restaurants.filter((x) => x.status === 'active' && x.moderation === 'approved').first();
  if (!r) throw new Error('Seed không có nhà hàng phù hợp');
  const date = addDays(today, 5);
  const [time, otherTime] = slotsFor(r);
  const remaining = (await restaurantCapacity(r.id)) - (await restaurantSlotLoad(r.id, date, time));
  return { r, date, time, otherTime, remaining };
}

/** Chia `total` chỗ thành các mục giỏ, mỗi mục tối đa `perItem`. */
function split(total: number, perItem: number): number[] {
  const out: number[] = [];
  for (let left = total; left > 0; left -= perItem) out.push(Math.min(perItem, left));
  return out;
}

const checkout = (items: CartItem[], idempotencyKey: string, actor: Actor = customer, couponCode: string | null = null, paymentMethod: PaymentMethod = 'card') =>
  createBookings({ items, guest, paymentMethod, couponCode, idempotencyKey }, actor);

beforeEach(async () => {
  await seedDatabase(today);
});

describe('Tổng sức chứa trước khi tạo đơn', () => {
  it('hai lượt cùng loại phòng ở hai khoảng ngày KHÔNG trùng đêm thì không cộng vào nhau', async () => {
    expect(await minAvailable('rt_05_1', far, addDays(far, 4))).toBe(2);
    const a = stay({ rooms: 2, adults: 4, checkIn: far, checkOut: addDays(far, 2) });
    const b = stay({ rooms: 2, adults: 4, checkIn: addDays(far, 2), checkOut: addDays(far, 4) });
    expect(await cartCapacityIssues([a, b])).toEqual([]);
    const r = await checkout([a, b], 'stay-sequential');
    expect(r.bookings).toHaveLength(2);
    expect(await minAvailable('rt_05_1', far, addDays(far, 4))).toBe(0);
  });

  it('hai lượt cùng loại phòng TRÙNG đêm bị chặn, cả lần đặt thất bại nhất quán', async () => {
    const before = await snapshot();
    const a = stay({ rooms: 2, adults: 4, checkIn: far, checkOut: addDays(far, 2) });
    const b = stay({ rooms: 1, adults: 2, checkIn: addDays(far, 1), checkOut: addDays(far, 3) });
    const issues = await cartCapacityIssues([a, b]);
    expect(issues).toHaveLength(1);
    expect(issues[0].itemIds.sort()).toEqual([a.id, b.id].sort());
    await expect(checkout([a, b], 'stay-overlap', customer, 'BIENXANH10')).rejects.toThrow(/đêm .* chỉ còn 2 phòng trống, nhưng giỏ hàng cần 3 phòng/);
    expect(await snapshot()).toEqual(before);
    expect(await minAvailable('rt_05_1', far, addDays(far, 3))).toBe(2);
  });

  it('nhiều mục cùng lịch khởi hành tour vượt số chỗ còn lại: không tạo đơn nào', async () => {
    const { tour, schedule, remaining } = await openSchedule();
    const perItem = Math.min(tour.maxGuests, remaining);
    const sizes = [...split(remaining, perItem), 1]; // tổng = remaining + 1
    const items: TourCartItem[] = sizes.map((n) => ({ id: nextId(), kind: 'tour', tourId: tour.id, scheduleId: schedule.id, adults: n, children: 0 }));
    const before = await snapshot();
    await expect(checkout(items, 'tour-over', customer, 'TOUR50K')).rejects.toThrow(new RegExp(`chỉ còn ${remaining} chỗ, nhưng giỏ hàng cần ${remaining + 1} chỗ`));
    expect(await snapshot()).toEqual(before);
    expect(schedule.capacity - (await scheduleLoad(schedule))).toBe(remaining);

    // Bớt 1 khách: vừa khít số chỗ còn lại thì đặt được
    const fitting = items.slice(0, -1);
    const ok = await checkout(fitting, 'tour-fit');
    expect(ok.bookings).toHaveLength(fitting.length);
    expect(schedule.capacity - (await scheduleLoad(schedule))).toBe(0);
  });

  it('nhiều mục cùng nhà hàng–ngày–khung giờ vượt sức chứa bị chặn; khác khung giờ thì không cộng', async () => {
    const { r, date, time, otherTime, remaining } = await openRestaurant();
    const make = (n: number, t: string): RestaurantCartItem => ({ id: nextId(), kind: 'restaurant', restaurantId: r.id, date, time: t, guests: n, menu: [] });
    const sizes = [...split(remaining, 30), 1];
    const sameSlot = sizes.map((n) => make(n, time));
    const before = await snapshot();
    await expect(checkout(sameSlot, 'table-over')).rejects.toThrow(new RegExp(`${time} chỉ còn ${remaining} chỗ, nhưng giỏ hàng cần ${remaining + 1} chỗ`));
    expect(await snapshot()).toEqual(before);

    // Mục cuối chuyển sang khung giờ khác => không tranh chỗ với các mục còn lại
    const otherRemaining = (await restaurantCapacity(r.id)) - (await restaurantSlotLoad(r.id, date, otherTime));
    expect(otherRemaining).toBeGreaterThan(0);
    const spread = [...sameSlot.slice(0, -1), make(1, otherTime)];
    expect(await cartCapacityIssues(spread)).toEqual([]);
    const ok = await checkout(spread, 'table-spread');
    expect(ok.bookings).toHaveLength(spread.length);
  });

  it('thất bại vì sức chứa không chiếm idempotency key; thử lại sau khi sửa tạo đúng 1 lần', async () => {
    const a = stay({ rooms: 2, adults: 4 });
    const b = stay({ rooms: 1, adults: 2 });
    await expect(checkout([a, b], 'retry-key')).rejects.toThrow(/giỏ hàng cần 3 phòng/);
    expect(await db.bookings.where('idempotencyKey').equals('retry-key').count()).toBe(0);
    const first = await checkout([a], 'retry-key');
    const again = await checkout([a], 'retry-key');
    expect(first.duplicated).toBe(false);
    expect(again.duplicated).toBe(true);
    expect(await db.bookings.where('idempotencyKey').equals('retry-key').count()).toBe(1);
  });
});

describe('Chỉnh sửa mục trong giỏ', () => {
  it('lựa chọn mới vượt sức chứa của cả giỏ bị từ chối kèm nguyên nhân', async () => {
    const a = stay({ rooms: 1 });
    const b = stay({ rooms: 1, checkIn: addDays(far, 5), checkOut: addDays(far, 6) });
    // Dời b vào trùng đêm với a và tăng lên 2 phòng => 3 phòng > 2 phòng trống
    await expect(validateCartChange([a, b], { ...b, checkIn: far, checkOut: addDays(far, 1), rooms: 2, adults: 4 })).rejects.toThrow(/giỏ hàng cần 3 phòng/);
    // Lựa chọn hợp lệ được chấp nhận
    await expect(validateCartChange([a, b], { ...b, checkIn: addDays(far, 3), checkOut: addDays(far, 5), rooms: 2, adults: 4 })).resolves.toBeUndefined();
  });

  it('tour: vượt số khách tối đa mỗi lượt hoặc số chỗ còn lại đều bị từ chối', async () => {
    const { tour, schedule, remaining } = await openSchedule();
    const item: TourCartItem = { id: nextId(), kind: 'tour', tourId: tour.id, scheduleId: schedule.id, adults: 1, children: 0 };
    await expect(validateCartChange([item], { ...item, adults: tour.maxGuests + 1 })).rejects.toThrow(/Tối đa .* khách mỗi lượt|chỉ còn/);
    const other: TourCartItem = { ...item, id: nextId(), adults: Math.min(tour.maxGuests, remaining) };
    await expect(validateCartChange([item, other], { ...item, adults: 1 })).rejects.toThrow(/giỏ hàng cần/);
  });

  it('báo giá tour mang ngày và giờ khởi hành thật', async () => {
    const { tour, schedule } = await openSchedule();
    const q = await quoteCartItem({ id: 'x', kind: 'tour', tourId: tour.id, scheduleId: schedule.id, adults: 1, children: 0 });
    expect(q.startDate).toBe(schedule.date);
    expect(q.time).toBe(schedule.startTime);
  });
});

describe('Kết quả đơn suy ra từ dữ liệu đã lưu (tải lại / mở link)', () => {
  const scenarios: [PaymentScenario | 'pay_at_property', string, boolean][] = [
    ['success', 'paid', false],
    ['partial', 'deposit', true],
    ['pending', 'pending', true],
    ['failed', 'failed', true],
    ['expired', 'expired', false],
    ['pay_at_property', 'pay_at_property', false],
  ];

  it.each(scenarios)('kịch bản %s → %s', async (scenario, expected, canPay) => {
    const method: PaymentMethod = scenario === 'pay_at_property' ? 'pay_at_property' : 'card';
    const r = await checkout([stay()], `res-${scenario}`, GUEST_ACTOR, null, method);
    await processPayment(
      r.bookings.map((b) => b.id),
      method,
      scenario === 'pay_at_property' ? 'success' : scenario,
      GUEST_ACTOR,
    );
    // Không dùng gì từ lần gọi trên – chỉ đọc lại từ IndexedDB như khi tải lại trang
    const [res] = await loadBookingGroup(r.groupCode);
    expect(res.payment).toBe(expected);
    expect(res.canPay).toBe(canPay);
    expect(res.canRebook).toBe(expected === 'expired');
    expect(summarizeGroup([res])).toBe(expected);
    if (expected === 'deposit') expect(res.booking.paidAmount).toBeGreaterThan(0);
    if (expected === 'expired') expect(res.booking.status).toBe('Cancelled');
    else expect(res.partner).toBe('awaiting');
  });

  it('"đã thanh toán" tách bạch với "đối tác đã xác nhận"; nhiều dịch vụ hiển thị trạng thái từng đơn', async () => {
    const r = await checkout([stay({ propertyId: 'prop_01', roomTypeId: 'rt_01_3' }), stay()], 'res-mixed', GUEST_ACTOR);
    const [paid, failed] = r.bookings;
    await processPayment([paid.id], 'card', 'success', GUEST_ACTOR);
    await processPayment([failed.id], 'card', 'failed', GUEST_ACTOR);
    let results = await loadBookingGroup(r.groupCode);
    expect(summarizeGroup(results)).toBe('mixed');
    const byId = (id: string) => results.find((x) => x.booking.id === id)!;
    expect(byId(paid.id)).toMatchObject({ payment: 'paid', partner: 'awaiting', canPay: false });
    expect(byId(failed.id)).toMatchObject({ payment: 'failed', partner: 'awaiting', canPay: true });

    await transitionBooking(paid.id, 'Confirmed', partner);
    results = await loadBookingGroup(r.groupCode);
    expect(byId(paid.id)).toMatchObject({ payment: 'paid', partner: 'confirmed' });
  });
});

describe('Tra cứu đơn khách vãng lai', () => {
  it('cần mã đơn + email/SĐT khớp; không lộ việc mã có tồn tại; không gắn đơn vào tài khoản trùng email', async () => {
    const r = await createBookings({ items: [stay()], guest: { ...guest, email: 'customer@demo.local', phone: '0912345678' }, paymentMethod: 'card', idempotencyKey: 'guest-lookup' }, GUEST_ACTOR);
    const [b] = r.bookings;
    expect(b.userId).toBeNull();

    expect(await lookupBookingGroup(b.code.toLowerCase(), ' CUSTOMER@demo.local ')).toBe(r.groupCode);
    expect(await lookupBookingGroup(r.groupCode, '+84 912 345 678')).toBe(r.groupCode);

    const wrong = await lookupBookingGroup(b.code, 'nguoi-khac@demo.local').catch((e: Error) => e.message);
    const missing = await lookupBookingGroup('BQ-ZZZZZZ', 'customer@demo.local').catch((e: Error) => e.message);
    expect(wrong).toMatch(/Không tìm thấy đơn/);
    expect(missing).toBe(wrong);
    await expect(lookupBookingGroup(b.code, '')).rejects.toThrow(/email hoặc số điện thoại/);
    await expect(lookupBookingGroup('123', 'customer@demo.local')).rejects.toThrow(/BQ-XXXXXX/);

    // Không tự gắn vào tài khoản customer@demo.local (u_cus_001)
    expect((await db.bookings.get(b.id))?.userId).toBeNull();
    const own = await db.bookings.where('userId').equals('u_cus_001').toArray();
    expect(own.some((x) => x.id === b.id)).toBe(false);
  });

  it('khách đã đăng nhập khi đặt vẫn thấy đơn trong "Đơn của tôi"', async () => {
    const r = await checkout([stay()], 'logged-in', customer);
    const own = await db.bookings.where('userId').equals('u_cus_001').toArray();
    expect(own.some((x) => x.id === r.bookings[0].id)).toBe(true);
  });

  it('chuẩn hoá số điện thoại và so khớp liên hệ', () => {
    expect(normalizePhone('+84 912-345-678')).toBe('0912345678');
    expect(contactMatches({ ...guest, phone: '0912345678' }, '0912 345 678')).toBe(true);
    expect(contactMatches(guest, '345')).toBe(false);
  });
});
