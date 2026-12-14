import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { db } from '@/database/db';
import { exportAllData, importAllData, resetDemoData, seedDatabase } from '@/database/seed';
import { createBookings, processPayment, applyCouponToQuotes, quoteCartItem } from './bookingService';
import { cancelBooking, submitReview, transitionBooking, requestChange, resolveChange } from './bookingWorkflow';
import { minAvailable } from './inventoryService';
import { createSettlement } from './financeService';
import { setPartnerStatus, moderateService } from './adminService';
import { getCms, setCms } from './core';
import { login } from './authService';
import { addDays, todayISO } from '@/utils/date';
import type { Actor } from './core';
import type { StayCartItem } from '@/types/cart';

const customer: Actor = { id: 'u_cus_001', name: 'Khách Demo', role: 'customer' };
const partner: Actor = { id: 'u_partner_01', name: 'Chủ cơ sở 1', role: 'partner', partnerId: 'p_01' };
const admin: Actor = { id: 'u_admin', name: 'Admin', role: 'admin' };
const guest = { fullName: 'Nguyễn Văn Test', email: 'test@demo.local', phone: '0900000000' };

const today = todayISO();
const far = addDays(today, 70); // ngoài vùng có booking seed

function stayItem(over: Partial<StayCartItem> = {}): StayCartItem {
  return { id: `ci_${Math.random()}`, kind: 'stay', propertyId: 'prop_05', roomTypeId: 'rt_05_1', checkIn: far, checkOut: addDays(far, 2), rooms: 1, adults: 2, children: 0, addons: [], ...over };
}

describe('Seed data', () => {
  beforeAll(async () => {
    await seedDatabase();
  });
  it('đủ số lượng yêu cầu', async () => {
    expect(await db.properties.count()).toBe(20);
    expect(await db.roomTypes.count()).toBe(50);
    expect(await db.rooms.count()).toBe(100);
    expect(await db.restaurants.count()).toBe(15);
    expect(await db.menuItems.count()).toBe(60);
    expect(await db.tours.count()).toBe(12);
    expect(await db.destinations.count()).toBe(15);
    expect(await db.blogPosts.count()).toBe(20);
    expect(await db.reviews.count()).toBe(100);
    expect(await db.bookings.count()).toBe(150);
    expect(await db.customers.count()).toBe(50);
    expect(await db.partners.count()).toBe(10);
    expect(await db.coupons.count()).toBe(15);
  });
  it('seed tất định: chạy lại cho kết quả giống nhau', async () => {
    const a = (await db.bookings.toArray()).map((b) => b.code + b.price.total).sort();
    await seedDatabase(today);
    const b = (await db.bookings.toArray()).map((x) => x.code + x.price.total).sort();
    expect(b).toEqual(a);
  });
  it('đăng nhập tài khoản demo', async () => {
    const u = await login('customer@demo.local', 'Demo@123');
    expect(u.role).toBe('customer');
    await expect(login('customer@demo.local', 'sai')).rejects.toThrow();
  });
});

describe('Booking flow', () => {
  beforeEach(async () => {
    await seedDatabase(today);
  });

  it('kiểm tra ngày không hợp lệ', async () => {
    await expect(createBookings({ items: [stayItem({ checkIn: addDays(today, -2), checkOut: today })], guest, paymentMethod: 'card', idempotencyKey: 'k1' }, customer)).rejects.toThrow(/quá khứ/);
    await expect(createBookings({ items: [stayItem({ checkOut: far })], guest, paymentMethod: 'card', idempotencyKey: 'k2' }, customer)).rejects.toThrow(/sau ngày nhận/);
  });

  it('vượt sức chứa bị chặn', async () => {
    await expect(createBookings({ items: [stayItem({ adults: 9 })], guest, paymentMethod: 'card', idempotencyKey: 'k3' }, customer)).rejects.toThrow(/sức chứa/);
  });

  it('đặt thành công, giảm tồn, chống double-submit, hoàn tồn khi huỷ', async () => {
    const before = await minAvailable('rt_05_1', far, addDays(far, 2));
    expect(before).toBe(2);
    const input = { items: [stayItem()], guest, paymentMethod: 'card' as const, idempotencyKey: 'same-key' };
    const [r1, r2] = await Promise.all([createBookings(input, customer), createBookings(input, customer).catch(() => null)]);
    const r3 = await createBookings(input, customer);
    expect(r1.bookings).toHaveLength(1);
    expect(r3.duplicated).toBe(true);
    void r2;
    expect(await db.bookings.where('idempotencyKey').equals('same-key').count()).toBe(1);
    expect(await minAvailable('rt_05_1', far, addDays(far, 2))).toBe(1);

    await cancelBooking(r1.bookings[0].id, customer, 'Đổi kế hoạch');
    expect(await minAvailable('rt_05_1', far, addDays(far, 2))).toBe(2);
  });

  it('phòng hết chỗ bị từ chối', async () => {
    await createBookings({ items: [stayItem({ rooms: 2, adults: 4 })], guest, paymentMethod: 'card', idempotencyKey: 'full' }, customer);
    await expect(createBookings({ items: [stayItem()], guest, paymentMethod: 'card', idempotencyKey: 'full2' }, customer)).rejects.toThrow(/hết phòng/);
  });

  it('voucher hợp lệ và hết hạn', async () => {
    const q = await quoteCartItem(stayItem());
    const ok = await applyCouponToQuotes('BIENXANH10', [q]);
    expect(ok.totalDiscount).toBeGreaterThan(0);
    await expect(applyCouponToQuotes('HETHAN2025', [q])).rejects.toThrow(/hết hạn/);
  });

  it('thanh toán thành công / thất bại / hết hạn', async () => {
    const r = await createBookings({ items: [stayItem(), stayItem({ roomTypeId: 'rt_05_2' })], guest, paymentMethod: 'card', idempotencyKey: 'pay' }, customer);
    const [ok] = await processPayment([r.bookings[0].id], 'card', 'success', customer);
    expect(ok.paymentStatus).toBe('Paid');
    const [fail] = await processPayment([r.bookings[1].id], 'card', 'failed', customer);
    expect(fail.status).toBe('failed');
    expect((await db.bookings.get(r.bookings[1].id))?.paymentStatus).toBe('Unpaid');
    const [exp] = await processPayment([r.bookings[1].id], 'card', 'expired', customer);
    expect(exp.status).toBe('expired');
    expect((await db.bookings.get(r.bookings[1].id))?.status).toBe('Cancelled');
  });

  it('đối tác xác nhận → check-in → check-out; khách thấy trạng thái, đánh giá; hoa hồng & đối soát', async () => {
    const start = today;
    const r = await createBookings({ items: [stayItem({ propertyId: 'prop_01', roomTypeId: 'rt_01_3', checkIn: addDays(start, 30), checkOut: addDays(start, 31) })], guest, paymentMethod: 'card', idempotencyKey: 'flow' }, customer);
    const id = r.bookings[0].id;
    const partnerSees = await db.bookings.where('partnerId').equals('p_01').toArray();
    expect(partnerSees.some((b) => b.id === id)).toBe(true);
    await transitionBooking(id, 'Confirmed', partner);
    expect((await db.bookings.get(id))?.status).toBe('Confirmed');
    await expect(transitionBooking(id, 'CheckedIn', partner)).rejects.toThrow(/Chưa đến ngày/);
    await transitionBooking(id, 'CheckedIn', partner, { today: addDays(start, 30) });
    await transitionBooking(id, 'CheckedOut', partner);
    const cm = await db.commissions.where('bookingId').equals(id).first();
    expect(cm?.amount).toBe(Math.round((await db.bookings.get(id))!.price.total * 0.1));
    const review = await submitReview(id, customer, 5, 'Tuyệt', 'Phòng rất đẹp và sạch sẽ');
    expect(review.rating).toBe(5);
    await expect(submitReview(id, customer, 4, 'Lần 2', 'Đánh giá lần thứ hai')).rejects.toThrow();
    const b = (await db.bookings.get(id))!;
    // đẩy ngày trả phòng về quá khứ để đối soát
    const st = await createSettlement('p_01', b.endDate, b.endDate, admin);
    expect(st.bookingIds).toContain(id);
    expect(st.netPayable).toBe(st.grossAmount - st.commissionAmount - st.refundAmount);
  });

  it('giá booking lịch sử không đổi khi đối tác đổi giá', async () => {
    const r = await createBookings({ items: [stayItem()], guest, paymentMethod: 'card', idempotencyKey: 'hist' }, customer);
    const total = r.bookings[0].price.total;
    await db.roomTypes.update('rt_05_1', { basePrice: 99_000_000, weekendPrice: 99_000_000, peakPrice: 99_000_000, holidayPrice: 99_000_000 });
    expect((await db.bookings.get(r.bookings[0].id))?.price.total).toBe(total);
  });

  it('đổi lịch được đối tác duyệt', async () => {
    const r = await createBookings({ items: [stayItem({ propertyId: 'prop_01', roomTypeId: 'rt_01_3' })], guest, paymentMethod: 'card', idempotencyKey: 'chg' }, customer);
    await requestChange(r.bookings[0].id, customer, addDays(far, 5), addDays(far, 7), 'Đổi ngày nghỉ');
    await resolveChange(r.bookings[0].id, true, partner);
    expect((await db.bookings.get(r.bookings[0].id))?.startDate).toBe(addDays(far, 5));
  });
});

describe('Admin, CMS, dữ liệu', () => {
  beforeEach(async () => {
    await seedDatabase(today);
  });
  it('phê duyệt đối tác và kiểm duyệt dịch vụ', async () => {
    await setPartnerStatus('p_09', 'approved', admin);
    expect((await db.partners.get('p_09'))?.status).toBe('approved');
    await moderateService('stay', 'prop_19', 'approved', admin);
    expect((await db.properties.get('prop_19'))?.moderation).toBe('approved');
    expect(await db.auditLogs.where('action').equals('partner.approved').count()).toBe(1);
  });
  it('CMS cập nhật phản ánh khi đọc lại', async () => {
    const hero = await getCms('hero');
    await setCms(admin, 'hero', { ...hero, title: 'BIỂN QUỲNH MỚI' });
    expect((await getCms('hero')).title).toBe('BIỂN QUỲNH MỚI');
  });
  it('Export / Import / Reset', async () => {
    const backup = await exportAllData();
    await db.bookings.clear();
    expect(await db.bookings.count()).toBe(0);
    await importAllData(JSON.parse(JSON.stringify(backup)));
    expect(await db.bookings.count()).toBe(150);
    await expect(importAllData({ foo: 1 })).rejects.toThrow();
    await db.properties.clear();
    await resetDemoData();
    expect(await db.properties.count()).toBe(20);
  });
});
