import { describe, expect, it } from 'vitest';
import { buildBreakdown, evaluateCoupon, nightlyPrice, quoteRefund, quoteStay, commissionFor } from './pricing';
import { DEFAULT_SETTINGS } from '@/data/defaults';
import type { Coupon, RoomType } from '@/types/models';

const rt: RoomType = {
  id: 'rt', propertyId: 'p', partnerId: 'pa', name: 'Test', description: '', maxAdults: 2, maxChildren: 1, areaM2: 20, bedType: '', amenityCodes: [],
  basePrice: 500_000, weekendPrice: 600_000, holidayPrice: 800_000, peakPrice: 700_000, breakfastIncluded: false, status: 'active',
  image: { scene: 'room', seed: 1, alt: '' }, createdAt: '', updatedAt: '',
};
const ctx = { rates: [], overrides: [], settings: { holidays: ['2027-09-02'], peakSeasons: [{ name: 'Hè', start: '06-01', end: '08-20' }] } };
const fees = { serviceFeeRate: 0, taxRate: 0, extraChildFee: 0 };

describe('Pricing engine', () => {
  it('ưu tiên giá: lễ > cao điểm > cuối tuần > thường', () => {
    expect(nightlyPrice(rt, '2027-09-02', ctx).price).toBe(800_000); // lễ
    expect(nightlyPrice(rt, '2027-07-14', ctx).price).toBe(700_000); // cao điểm
    expect(nightlyPrice(rt, '2027-10-15', ctx).price).toBe(600_000); // thứ 6
    expect(nightlyPrice(rt, '2027-10-12', ctx).price).toBe(500_000); // thứ 3
  });

  it('giá ghi đè theo ngày được ưu tiên cao nhất', () => {
    const p = nightlyPrice(rt, '2027-09-02', { ...ctx, overrides: [{ id: 'o', roomTypeId: 'rt', propertyId: 'p', date: '2027-09-02', blocked: 0, adjustment: 0, stopSell: false, priceOverride: 999_000, createdAt: '', updatedAt: '' }] });
    expect(p.price).toBe(999_000);
  });

  it('Tổng tiền phòng = Σ đơn giá từng đêm × số phòng', () => {
    // T3 12/10 + T4 13/10 = 2 đêm thường, 2 phòng
    const q = quoteStay({ roomType: rt, checkIn: '2027-10-12', checkOut: '2027-10-14', rooms: 2, adults: 2, children: 0, ctx, settings: fees });
    expect(q.roomSubtotal).toBe(2 * 500_000 * 2);
    expect(q.total).toBe(2_000_000);
  });

  it('Tổng thanh toán = phòng + dịch vụ + phụ phí + phí + thuế − giảm giá', () => {
    const b = buildBreakdown({ roomSubtotal: 1_000_000, addonSubtotal: 200_000, surcharge: 100_000, discount: 300_000, settings: { serviceFeeRate: 0.1, taxRate: 0.1 } });
    // base 1.3tr, sau giảm 1.0tr, phí 100k, thuế 110k
    expect(b.serviceFee).toBe(100_000);
    expect(b.tax).toBe(110_000);
    expect(b.total).toBe(1_000_000 + 100_000 + 110_000);
  });

  it('giảm giá không vượt quá giá trị đơn', () => {
    const b = buildBreakdown({ serviceSubtotal: 100_000, discount: 500_000, settings: { serviceFeeRate: 0, taxRate: 0 } });
    expect(b.total).toBe(0);
  });
});

const coupon: Coupon = {
  id: 'c', code: 'X', name: '', partnerId: null, discountType: 'percent', value: 10, maxDiscount: 50_000, minOrder: 100_000,
  startDate: '2027-01-01', endDate: '2027-12-31', usageLimit: 10, usedCount: 0, appliesTo: ['stay'], active: true, createdAt: '', updatedAt: '',
};

describe('Voucher', () => {
  it('voucher hợp lệ, có giới hạn mức giảm', () => {
    expect(evaluateCoupon({ coupon, kind: 'stay', partnerId: 'p', subtotal: 1_000_000, today: '2027-06-01' })).toEqual({ ok: true, discount: 50_000 });
  });
  it('voucher hết hạn bị từ chối', () => {
    const r = evaluateCoupon({ coupon, kind: 'stay', partnerId: 'p', subtotal: 1_000_000, today: '2028-01-02' });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toMatch(/hết hạn/);
  });
  it('không đủ giá trị tối thiểu / sai loại dịch vụ / hết lượt', () => {
    expect(evaluateCoupon({ coupon, kind: 'stay', partnerId: 'p', subtotal: 50_000, today: '2027-06-01' }).ok).toBe(false);
    expect(evaluateCoupon({ coupon, kind: 'tour', partnerId: 'p', subtotal: 500_000, today: '2027-06-01' }).ok).toBe(false);
    expect(evaluateCoupon({ coupon: { ...coupon, usedCount: 10 }, kind: 'stay', partnerId: 'p', subtotal: 500_000, today: '2027-06-01' }).ok).toBe(false);
  });
});

describe('Chính sách huỷ & hoa hồng', () => {
  it('huỷ sớm được hoàn 100%, huỷ muộn theo tỷ lệ', () => {
    expect(quoteRefund('moderate', 1_000_000, '2027-06-20', '2027-06-01', DEFAULT_SETTINGS).refundAmount).toBe(1_000_000);
    expect(quoteRefund('moderate', 1_000_000, '2027-06-03', '2027-06-01', DEFAULT_SETTINGS).refundAmount).toBe(300_000);
    expect(quoteRefund('non_refundable', 1_000_000, '2027-12-20', '2027-06-01', DEFAULT_SETTINGS).refundAmount).toBe(0);
  });
  it('tính hoa hồng', () => {
    expect(commissionFor(2_345_000, 0.12)).toBe(281_400);
  });
});
