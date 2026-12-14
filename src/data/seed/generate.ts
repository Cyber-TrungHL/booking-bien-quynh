import type {
  AddonService,
  AuditLog,
  Banner,
  BlogPost,
  Booking,
  BookingItem,
  BookingStatus,
  BookingStatusHistory,
  CancellationPolicy,
  Commission,
  Coupon,
  Customer,
  Destination,
  GeoPoint,
  ISODate,
  MenuCategory,
  MenuItem,
  Notification,
  Partner,
  Payment,
  PaymentMethod,
  PaymentStatus,
  Property,
  PropertyImage,
  Refund,
  Restaurant,
  RestaurantTable,
  Review,
  ReviewReply,
  Room,
  RoomInventory,
  RoomRate,
  RoomType,
  SceneKind,
  ServiceKind,
  Settlement,
  Tour,
  TourSchedule,
  User,
  Favorite,
  TripPlan,
} from '@/types/models';
import { AMENITIES, DEFAULT_SETTINGS, PLATFORM_ADDONS } from '@/data/defaults';
import { addDays, addMonths, diffDays, eachNight, monthKey } from '@/utils/date';
import { createRng, type Rng } from '@/utils/id';
import { slugify } from '@/utils/format';
import { buildBreakdown, commissionFor, quoteStay } from '@/services/pricing';
import {
  AREAS,
  BASE_PRICE_BY_TYPE,
  BLOG_SEEDS,
  CITIES,
  DEMO_CENTER,
  DESTINATION_SEEDS,
  MENU_CATEGORY_NAMES,
  MENU_ITEM_SEEDS,
  PROPERTY_SEEDS,
  RESTAURANT_SEEDS,
  REVIEW_TEMPLATES,
  ROOM_TYPE_SEEDS,
  TOUR_SEEDS,
  VN_FIRST,
  VN_LAST,
  VN_MID,
} from './content';

export const SEED_VERSION = 3;
const SEED = 20260614;

export interface SeedData {
  users: User[];
  customers: Customer[];
  partners: Partner[];
  properties: Property[];
  propertyImages: PropertyImage[];
  roomTypes: RoomType[];
  rooms: Room[];
  roomInventory: RoomInventory[];
  roomRates: RoomRate[];
  addons: AddonService[];
  restaurants: Restaurant[];
  restaurantTables: RestaurantTable[];
  menuCategories: MenuCategory[];
  menuItems: MenuItem[];
  tours: Tour[];
  tourSchedules: TourSchedule[];
  bookings: Booking[];
  bookingItems: BookingItem[];
  bookingHistory: BookingStatusHistory[];
  payments: Payment[];
  refunds: Refund[];
  coupons: Coupon[];
  reviews: Review[];
  reviewReplies: ReviewReply[];
  favorites: Favorite[];
  tripPlans: TripPlan[];
  notifications: Notification[];
  destinations: Destination[];
  blogPosts: BlogPost[];
  banners: Banner[];
  commissions: Commission[];
  settlements: Settlement[];
  auditLogs: AuditLog[];
}

const pad = (n: number, l = 2) => String(n).padStart(l, '0');

/** ISO datetime tại ngày d, giờ h (giờ Việt Nam). */
function at(d: ISODate, h = 9, m = 0): string {
  return new Date(`${d}T${pad(h)}:${pad(m)}:00+07:00`).toISOString();
}

function geo(rng: Rng, spreadLat = 0.05, spreadLng = 0.012): GeoPoint {
  return {
    lat: +(DEMO_CENTER.lat + (rng.next() - 0.5) * 2 * spreadLat).toFixed(5),
    lng: +(DEMO_CENTER.lng + (rng.next() - 0.5) * 2 * spreadLng).toFixed(5),
    approximate: true,
  };
}

function vnName(rng: Rng) {
  return `${rng.pick(VN_LAST)} ${rng.pick(VN_MID)} ${rng.pick(VN_FIRST)}`;
}

const POLICIES: CancellationPolicy[] = ['flexible', 'moderate', 'strict', 'non_refundable'];

export function generateSeed(today: ISODate, passwordHash: string): SeedData {
  const rng = createRng(SEED);
  const created = at(addDays(today, -365), 8);
  const base = { createdAt: created, updatedAt: created, createdBy: 'system' };

  /* ---------------- USERS / PARTNERS ---------------- */
  const users: User[] = [];
  const customers: Customer[] = [];
  const partners: Partner[] = [];

  users.push({ ...base, id: 'u_admin', email: 'admin@demo.local', passwordHash, fullName: 'Quản trị viên Demo', phone: '0900000001', role: 'admin', status: 'active', avatarSeed: 1, isDemo: true });
  users.push({ ...base, id: 'u_staff1', email: 'staff1@demo.local', passwordHash, fullName: 'Nhân viên vận hành 1', phone: '0900000002', role: 'staff', status: 'active', avatarSeed: 2, isDemo: true });
  users.push({ ...base, id: 'u_staff2', email: 'staff2@demo.local', passwordHash, fullName: 'Nhân viên vận hành 2', phone: '0900000003', role: 'staff', status: 'active', avatarSeed: 3, isDemo: true });

  const partnerNames = [
    'Công ty Du lịch Biển Xanh (Demo)',
    'Hộ kinh doanh Sóng Biển (Demo)',
    'Lam Hải Hospitality (Demo)',
    'Ẩm thực Gió Khơi (Demo)',
    'Hợp tác xã Du lịch cộng đồng Làng Biển (Demo)',
    'Bình Minh Resort Group (Demo)',
    'Hải Đăng Travel (Demo)',
    'Nhà hàng Ngư Phủ (Demo)',
    'Homestay Gió Nồm (Demo)',
    'Dịch vụ Thuyền Trăng (Demo)',
  ];
  partnerNames.forEach((name, i) => {
    const pid = `p_${pad(i + 1)}`;
    const uidv = `u_partner_${pad(i + 1)}`;
    const email = i === 0 ? 'partner@demo.local' : `partner${i + 1}@demo.local`;
    const status = i >= 8 ? 'pending' : 'approved';
    users.push({ ...base, id: uidv, email, passwordHash, fullName: `Chủ cơ sở ${i + 1} (Demo)`, phone: `09110000${pad(i + 1)}`, role: 'partner', status: 'active', avatarSeed: 10 + i, partnerId: pid, isDemo: true });
    partners.push({
      ...base,
      createdAt: at(addDays(today, i >= 8 ? -3 + i - 8 : -360 + i * 5), 10),
      id: pid,
      ownerUserId: uidv,
      businessName: name,
      contactName: `Chủ cơ sở ${i + 1}`,
      email,
      phone: `09110000${pad(i + 1)}`,
      address: `${AREAS[i % AREAS.length]}, Quỳnh Lưu, Nghệ An`,
      taxCode: `DEMO-${pad(i + 1, 4)}`,
      serviceKinds: i === 0 ? ['stay', 'restaurant', 'tour'] : i === 3 || i === 7 ? ['restaurant'] : i === 4 || i === 6 ? ['tour', 'stay'] : ['stay'],
      status,
      commissionRate: i === 0 ? 0.1 : DEFAULT_SETTINGS.defaultCommissionRate,
      description: 'Đối tác demo phục vụ trình diễn nền tảng.',
      bankInfoMasked: `Ngân hàng Demo ••••${pad(1000 + i * 37, 4)}`,
    });
  });

  for (let i = 0; i < 50; i++) {
    const uidv = `u_cus_${pad(i + 1, 3)}`;
    const fullName = i === 0 ? 'Khách Demo' : vnName(rng);
    const email = i === 0 ? 'customer@demo.local' : `khach${pad(i + 1, 3)}@demo.local`;
    const c = at(addDays(today, -360 + i * 6), 14);
    users.push({ ...base, createdAt: c, updatedAt: c, id: uidv, email, passwordHash, fullName, phone: `0987${pad(100000 + i * 731, 6)}`, role: 'customer', status: i === 49 ? 'locked' : 'active', avatarSeed: 100 + i, isDemo: true });
    customers.push({ ...base, createdAt: c, updatedAt: c, id: `c_${pad(i + 1, 3)}`, userId: uidv, fullName, email, phone: `0987${pad(100000 + i * 731, 6)}`, city: rng.pick(CITIES), loyaltyPoints: rng.int(0, 1200), status: 'active' });
  }

  /* ---------------- PROPERTIES / ROOMS ---------------- */
  const propertyOwner = (i: number) => {
    if (i < 4) return 'p_01';
    const pool = ['p_02', 'p_03', 'p_05', 'p_06', 'p_07'];
    return pool[i % pool.length];
  };
  const properties: Property[] = [];
  const propertyImages: PropertyImage[] = [];
  const roomTypes: RoomType[] = [];
  const rooms: Room[] = [];
  const amenityPool = AMENITIES.map((a) => a.code);
  const gallery: SceneKind[] = ['room', 'beach', 'pool', 'sunrise', 'food', 'aerial', 'sunset', 'villa'];

  PROPERTY_SEEDS.forEach((ps, i) => {
    const id = `prop_${pad(i + 1)}`;
    const area = AREAS[i % AREAS.length];
    const amen = rng.shuffle(amenityPool).slice(0, rng.int(6, 11));
    if (!amen.includes('wifi')) amen.push('wifi');
    if ((ps.type === 'resort' || ps.type === 'villa') && !amen.includes('pool')) amen.push('pool');
    const distance = ps.type === 'resort' ? rng.int(20, 120) : rng.int(50, 900);
    const seaView = distance < 300 || amen.includes('seaview');
    if (seaView && !amen.includes('seaview')) amen.push('seaview');
    properties.push({
      ...base,
      id,
      partnerId: propertyOwner(i),
      slug: slugify(ps.name),
      name: ps.name,
      type: ps.type,
      stars: ps.stars,
      shortDescription: `${ps.type === 'resort' ? 'Khu nghỉ dưỡng' : ps.type === 'villa' ? 'Biệt thự nghỉ dưỡng' : 'Nơi lưu trú'} cách biển khoảng ${distance}m, không gian thoáng đãng.`,
      description:
        `${ps.name} là cơ sở lưu trú DEMO mô phỏng tại ${area}. Không gian được thiết kế mở, đón gió biển, phù hợp cho gia đình, cặp đôi và nhóm bạn. ` +
        'Từ đây bạn có thể đi bộ ra biển ngắm bình minh, ghé chợ cá buổi sớm và thưởng thức hải sản địa phương. Thông tin, giá và hình ảnh chỉ mang tính minh hoạ.',
      address: `${area}, Quỳnh Lưu, Nghệ An (địa chỉ demo)`,
      area,
      location: geo(rng),
      distanceToBeachM: distance,
      seaView,
      amenityCodes: amen,
      checkInTime: '14:00',
      checkOutTime: '12:00',
      childPolicy: 'Trẻ dưới 6 tuổi ở miễn phí khi dùng giường có sẵn. Phụ thu ăn sáng trẻ em theo cấu hình hệ thống.',
      cancellationPolicy: POLICIES[i % 4 === 3 && i > 10 ? 3 : i % 3],
      phone: `0238 000 ${pad(100 + i, 3)} (demo)`,
      email: `${slugify(ps.name)}@demo.local`,
      status: 'active',
      moderation: i === 18 ? 'pending' : 'approved',
      featured: [0, 2, 4, 6, 12, 19].includes(i),
      ratingAvg: 0,
      ratingCount: 0,
      cover: { scene: ps.scene, seed: 100 + i, alt: `${ps.name} – ảnh minh hoạ` },
      isDemo: true,
    });
    for (let g = 0; g < 5; g++) {
      propertyImages.push({ ...base, id: `pimg_${pad(i + 1)}_${g}`, propertyId: id, image: { scene: gallery[(i + g) % gallery.length], seed: 200 + i * 10 + g, alt: `${ps.name} – ảnh minh hoạ ${g + 1}` }, sortOrder: g, moderation: 'approved' });
    }
    // 50 loại phòng: 10 cơ sở đầu có 3 loại, 10 cơ sở sau có 2 loại
    const typeCount = i < 10 ? 3 : 2;
    const basePrice = BASE_PRICE_BY_TYPE[ps.type] + ps.stars * 40_000;
    for (let t = 0; t < typeCount; t++) {
      const tpl = ROOM_TYPE_SEEDS[(i + t) % ROOM_TYPE_SEEDS.length];
      const rtId = `rt_${pad(i + 1)}_${t + 1}`;
      const price = Math.round((basePrice * tpl.factor) / 10_000) * 10_000;
      roomTypes.push({
        ...base,
        id: rtId,
        propertyId: id,
        partnerId: propertyOwner(i),
        name: tpl.name,
        description: `${tpl.name} rộng ${tpl.area}m², ${tpl.bed}, thiết kế tông màu biển nhẹ nhàng.`,
        maxAdults: tpl.adults,
        maxChildren: tpl.children,
        areaM2: tpl.area,
        bedType: tpl.bed,
        amenityCodes: ['wifi', 'ac', 'tv', ...(tpl.name.includes('biển') ? ['seaview', 'balcony'] : [])],
        basePrice: price,
        weekendPrice: Math.round((price * 1.2) / 10_000) * 10_000,
        holidayPrice: Math.round((price * 1.5) / 10_000) * 10_000,
        peakPrice: Math.round((price * 1.35) / 10_000) * 10_000,
        breakfastIncluded: amen.includes('breakfast'),
        status: 'active',
        image: { scene: t === 1 ? 'room' : t === 2 ? 'villa' : 'room', seed: 300 + i * 3 + t, alt: `${tpl.name} – ảnh minh hoạ` },
      });
      // 100 phòng vật lý: mỗi loại phòng 2 phòng
      for (let r = 0; r < 2; r++) {
        rooms.push({
          ...base,
          id: `room_${pad(i + 1)}_${t + 1}_${r + 1}`,
          propertyId: id,
          roomTypeId: rtId,
          code: `${t + 1}0${r + 1}`,
          floor: t + 1,
          status: 'available',
        });
      }
    }
  });

  const roomRates: RoomRate[] = [
    { ...base, id: 'rate_peak_01', propertyId: 'prop_01', roomTypeId: null, name: 'Lễ hội biển (demo)', kind: 'peak', startDate: addDays(today, 40), endDate: addDays(today, 44), active: true },
    { ...base, id: 'rate_hol_03', propertyId: 'prop_03', roomTypeId: null, name: 'Kỳ nghỉ dài (demo)', kind: 'holiday', startDate: addDays(today, 25), endDate: addDays(today, 27), active: true },
  ];
  const roomInventory: RoomInventory[] = [
    { ...base, id: 'inv_seed_1', roomTypeId: 'rt_01_1', propertyId: 'prop_01', date: addDays(today, 5), blocked: 1, adjustment: 0, stopSell: false, note: 'Bảo trì điều hoà (demo)' },
    { ...base, id: 'inv_seed_2', roomTypeId: 'rt_01_2', propertyId: 'prop_01', date: addDays(today, 7), blocked: 0, adjustment: 0, stopSell: false, priceOverride: 990_000, note: 'Giá sự kiện (demo)' },
    { ...base, id: 'inv_seed_3', roomTypeId: 'rt_02_1', propertyId: 'prop_02', date: addDays(today, 10), blocked: 0, adjustment: 0, stopSell: true, note: 'Đóng bán (demo)' },
  ];
  rooms.find((r) => r.id === 'room_01_1_2')!.status = 'cleaning';
  rooms.find((r) => r.id === 'room_02_2_1')!.status = 'maintenance';

  const addons: AddonService[] = PLATFORM_ADDONS.map((a) => ({ ...a, ...base }));

  /* ---------------- RESTAURANTS ---------------- */
  const restaurants: Restaurant[] = [];
  const restaurantTables: RestaurantTable[] = [];
  const menuCategories: MenuCategory[] = [];
  const menuItems: MenuItem[] = [];
  const restOwner = (i: number) => (i < 2 ? 'p_01' : ['p_04', 'p_08', 'p_04', 'p_08', 'p_02'][i % 5]);
  RESTAURANT_SEEDS.forEach((rs, i) => {
    const id = `rest_${pad(i + 1)}`;
    const area = AREAS[(i + 1) % AREAS.length];
    const priceFrom = rng.int(4, 12) * 10_000;
    restaurants.push({
      ...base,
      id,
      partnerId: restOwner(i),
      slug: slugify(rs.name),
      name: rs.name,
      cuisine: rs.cuisine,
      shortDescription: `${rs.cuisine} – không gian ven biển, phục vụ món địa phương.`,
      description: `${rs.name} là nhà hàng DEMO mô phỏng chuyên ${rs.cuisine.toLowerCase()}. Thực đơn, giá và hình ảnh chỉ mang tính minh hoạ cho nền tảng.`,
      address: `${area}, Quỳnh Lưu, Nghệ An (địa chỉ demo)`,
      location: geo(rng),
      openTime: i === 3 || i === 10 ? '05:30' : '10:00',
      closeTime: i === 3 || i === 10 ? '13:00' : '22:00',
      priceFrom,
      priceTo: priceFrom + rng.int(20, 60) * 10_000,
      depositPerGuest: [50_000, 100_000, 0][i % 3],
      phone: `0238 111 ${pad(100 + i, 3)} (demo)`,
      status: 'active',
      moderation: i === 14 ? 'pending' : 'approved',
      featured: i < 4 || i === 9,
      ratingAvg: 0,
      ratingCount: 0,
      cover: { scene: i % 2 ? 'seafood' : 'food', seed: 400 + i, alt: `${rs.name} – ảnh minh hoạ` },
      isDemo: true,
    });
    for (let t = 0; t < 8; t++) {
      restaurantTables.push({ ...base, id: `tbl_${pad(i + 1)}_${t + 1}`, restaurantId: id, code: `B${t + 1}`, seats: [2, 4, 4, 6, 4, 2, 8, 6][t], zone: t < 4 ? 'Trong nhà' : 'Sân hướng biển', status: 'available' });
    }
    MENU_CATEGORY_NAMES.forEach((cn, ci) => menuCategories.push({ ...base, id: `mc_${pad(i + 1)}_${ci + 1}`, restaurantId: id, name: cn, sortOrder: ci }));
    // 60 món: 4 món / nhà hàng
    for (let m = 0; m < 4; m++) {
      const tpl = MENU_ITEM_SEEDS[(i * 4 + m) % MENU_ITEM_SEEDS.length];
      menuItems.push({
        ...base,
        id: `mi_${pad(i + 1)}_${m + 1}`,
        restaurantId: id,
        categoryId: `mc_${pad(i + 1)}_${tpl.local ? 1 : 2}`,
        name: tpl.name,
        description: tpl.desc,
        price: tpl.price + rng.int(-2, 4) * 10_000,
        unit: tpl.unit,
        isLocalSpecialty: tpl.local,
        soldOut: i === 0 && m === 3,
        image: { scene: 'seafood', seed: 500 + i * 4 + m, alt: `${tpl.name} – ảnh minh hoạ` },
      });
    }
  });

  /* ---------------- TOURS ---------------- */
  const tours: Tour[] = [];
  const tourSchedules: TourSchedule[] = [];
  const tourOwner = (i: number) => (i < 3 ? 'p_01' : i % 2 ? 'p_05' : 'p_07');
  TOUR_SEEDS.forEach((ts, i) => {
    const id = `tour_${pad(i + 1)}`;
    tours.push({
      ...base,
      id,
      partnerId: tourOwner(i),
      slug: slugify(ts.name),
      name: ts.name,
      kind: ts.kind,
      category: ts.category,
      shortDescription: `${ts.hours >= 24 ? '1 ngày' : `${ts.hours} giờ`} · tối đa ${ts.max} khách · khởi hành ${ts.time}`,
      description: `${ts.name} là dịch vụ DEMO trong danh mục trải nghiệm của nền tảng. Nội dung mô phỏng chức năng đặt dịch vụ, không khẳng định dịch vụ đang được cung cấp thực tế tại địa phương.`,
      durationHours: ts.hours,
      maxGuests: ts.max,
      priceAdult: ts.adult,
      priceChild: ts.child,
      meetingPoint: 'Điểm hẹn sẽ được gửi khi xác nhận đơn (demo)',
      conditions: ts.category === 'fishing_with_locals' ? 'Từ 12 tuổi trở lên, biết bơi, sức khoẻ tốt. Hoạt động phụ thuộc thời tiết.' : 'Phù hợp mọi lứa tuổi. Trẻ em dưới 12 tuổi đi cùng người lớn.',
      includes: ['Hướng dẫn viên địa phương (demo)', 'Nước uống', 'Bảo hiểm du lịch (demo)'],
      cancellationPolicy: POLICIES[i % 3],
      guideName: `HDV ${rng.pick(VN_FIRST)}`,
      location: geo(rng),
      status: 'active',
      moderation: i === 11 ? 'pending' : 'approved',
      featured: i < 6,
      ratingAvg: 0,
      ratingCount: 0,
      cover: { scene: ts.scene, seed: 600 + i, alt: `${ts.name} – ảnh minh hoạ` },
      isDemo: true,
    });
    for (let d = 0; d <= 60; d++) {
      tourSchedules.push({ ...base, id: `ts_${pad(i + 1)}_${d}`, tourId: id, date: addDays(today, d), startTime: ts.time, capacity: ts.max, guideName: `HDV ${VN_FIRST[(i + d) % VN_FIRST.length]}`, status: 'open' });
    }
  });

  /* ---------------- COUPONS ---------------- */
  const allKinds: ServiceKind[] = ['stay', 'restaurant', 'tour'];
  const cp = (o: Partial<Coupon> & Pick<Coupon, 'code' | 'name' | 'discountType' | 'value'>): Coupon => ({
    ...base,
    id: `cp_${o.code.toLowerCase()}`,
    partnerId: null,
    maxDiscount: null,
    minOrder: 0,
    startDate: addDays(today, -60),
    endDate: addDays(today, 180),
    usageLimit: 500,
    usedCount: 0,
    appliesTo: allKinds,
    active: true,
    ...o,
  });
  const coupons: Coupon[] = [
    cp({ code: 'BIENXANH10', name: 'Giảm 10% toàn nền tảng', discountType: 'percent', value: 10, maxDiscount: 300_000, minOrder: 500_000, usedCount: 37 }),
    cp({ code: 'CHAOHE200', name: 'Chào hè giảm 200K lưu trú', discountType: 'amount', value: 200_000, minOrder: 1_500_000, appliesTo: ['stay'], usedCount: 12 }),
    cp({ code: 'HAISAN15', name: 'Giảm 15% đặt bàn hải sản', discountType: 'percent', value: 15, maxDiscount: 150_000, appliesTo: ['restaurant'] }),
    cp({ code: 'TOUR50K', name: 'Giảm 50K mọi tour', discountType: 'amount', value: 50_000, minOrder: 200_000, appliesTo: ['tour'] }),
    cp({ code: 'BINHMINH12', name: 'Ưu đãi riêng Biển Xanh', discountType: 'percent', value: 12, maxDiscount: 400_000, partnerId: 'p_01', minOrder: 800_000 }),
    cp({ code: 'GIADINH8', name: 'Gia đình vui hè', discountType: 'percent', value: 8, minOrder: 1_000_000, appliesTo: ['stay', 'tour'] }),
    cp({ code: 'SVBIEN', name: 'Sinh viên đi biển', discountType: 'amount', value: 100_000, minOrder: 500_000, usageLimit: 100, usedCount: 64 }),
    cp({ code: 'CUOITUAN7', name: 'Cuối tuần thảnh thơi', discountType: 'percent', value: 7, appliesTo: ['stay'] }),
    cp({ code: 'VIP500', name: 'Giảm 500K đơn lớn', discountType: 'amount', value: 500_000, minOrder: 5_000_000 }),
    cp({ code: 'LANDAU5', name: 'Lần đầu đặt dịch vụ', discountType: 'percent', value: 5, maxDiscount: 100_000 }),
    cp({ code: 'DEMO100K', name: 'Mã demo 100K', discountType: 'amount', value: 100_000, minOrder: 300_000 }),
    cp({ code: 'HETHAN2025', name: 'Mã đã hết hạn (demo)', discountType: 'percent', value: 20, startDate: addDays(today, -400), endDate: addDays(today, -30) }),
    cp({ code: 'SAPMO', name: 'Mã chưa đến hạn (demo)', discountType: 'percent', value: 20, startDate: addDays(today, 30), endDate: addDays(today, 90) }),
    cp({ code: 'HETLUOT', name: 'Mã đã hết lượt (demo)', discountType: 'amount', value: 150_000, usageLimit: 20, usedCount: 20 }),
    cp({ code: 'TAMNGUNG', name: 'Mã đã tắt (demo)', discountType: 'percent', value: 30, active: false }),
  ];

  /* ---------------- BOOKINGS ---------------- */
  const bookings: Booking[] = [];
  const bookingItems: BookingItem[] = [];
  const bookingHistory: BookingStatusHistory[] = [];
  const payments: Payment[] = [];
  const refunds: Refund[] = [];
  const commissions: Commission[] = [];
  const occupancy = new Map<string, number>(); // roomTypeId|date -> booked
  const tourLoad = new Map<string, number>();
  const ctx = { rates: roomRates, overrides: roomInventory, settings: DEFAULT_SETTINGS };
  const activeProps = properties.filter((p) => p.moderation === 'approved');
  const activeRests = restaurants.filter((r) => r.moderation === 'approved');
  const activeTours = tours.filter((t) => t.moderation === 'approved');
  let codeCounter = 1000;

  type Plan = { kind: ServiceKind; start: ISODate; nights: number; customerIdx: number; status: BookingStatus; partnerId?: string; serviceIdx?: number };

  function decideStatus(kind: ServiceKind, start: ISODate, end: ISODate): BookingStatus {
    const lastDay = kind === 'stay' ? end : start;
    if (lastDay < today) {
      const r = rng.next();
      return r < 0.78 ? 'Completed' : r < 0.9 ? 'Cancelled' : r < 0.96 ? 'NoShow' : 'Rejected';
    }
    if (kind === 'stay' && start <= today && end > today) return 'CheckedIn';
    if (start === today) return 'Confirmed';
    const r = rng.next();
    return r < 0.35 ? 'Pending' : r < 0.9 ? 'Confirmed' : 'Cancelled';
  }

  function addHistory(b: Booking, chain: BookingStatus[], startAt: string) {
    let prev: BookingStatus | null = null;
    const t0 = new Date(startAt).getTime();
    chain.forEach((s, idx) => {
      const createdAt = new Date(t0 + idx * 3_600_000 * 6).toISOString();
      bookingHistory.push({ id: `bh_${b.id}_${idx}`, bookingId: b.id, createdAt, updatedAt: createdAt, fromStatus: prev, toStatus: s, actorId: idx === 0 ? b.userId : 'system', actorName: idx === 0 ? b.guest.fullName : 'Hệ thống (seed)', note: idx === 0 ? 'Tạo đơn' : undefined });
      prev = s;
    });
  }

  function chainFor(kind: ServiceKind, status: BookingStatus): BookingStatus[] {
    switch (status) {
      case 'Pending': return ['Pending'];
      case 'Confirmed': return ['Pending', 'Confirmed'];
      case 'CheckedIn': return ['Pending', 'Confirmed', 'CheckedIn'];
      case 'CheckedOut': return ['Pending', 'Confirmed', 'CheckedIn', 'CheckedOut'];
      case 'Completed': return kind === 'stay' ? ['Pending', 'Confirmed', 'CheckedIn', 'CheckedOut', 'Completed'] : ['Pending', 'Confirmed', 'Completed'];
      case 'Cancelled': return ['Pending', 'Cancelled'];
      case 'Rejected': return ['Pending', 'Rejected'];
      case 'NoShow': return ['Pending', 'Confirmed', 'NoShow'];
    }
  }

  function makeBooking(plan: Plan): boolean {
    const cust = customers[plan.customerIdx];
    const user = users.find((u) => u.id === cust.userId)!;
    const id = `bk_${pad(bookings.length + 1, 4)}`;
    const createdAt = at(addDays(plan.start, -rng.int(2, 20)), rng.int(8, 21), rng.int(0, 59));
    const createdClamped = createdAt > at(today, 23) ? at(today, 8) : createdAt;
    const guest = { fullName: cust.fullName, email: cust.email, phone: cust.phone };
    const method: PaymentMethod = rng.pick(['pay_at_property', 'bank_transfer', 'vietqr', 'ewallet', 'card'] as const);
    let b: Booking | null = null;
    const items: BookingItem[] = [];

    if (plan.kind === 'stay') {
      const candidates = plan.partnerId ? activeProps.filter((p) => p.partnerId === plan.partnerId) : activeProps;
      const prop = candidates[(plan.serviceIdx ?? rng.int(0, candidates.length - 1)) % candidates.length];
      const types = roomTypes.filter((r) => r.propertyId === prop.id);
      const rt = rng.pick(types);
      const end = addDays(plan.start, plan.nights);
      const nights = eachNight(plan.start, end);
      const qty = 1;
      const consumes = !['Cancelled', 'Rejected'].includes(plan.status) && end > today;
      if (consumes && nights.some((d) => (occupancy.get(`${rt.id}|${d}`) ?? 0) + qty > 2 - (d === addDays(today, 5) && rt.id === 'rt_01_1' ? 1 : 0))) return false;
      if (consumes) nights.forEach((d) => occupancy.set(`${rt.id}|${d}`, (occupancy.get(`${rt.id}|${d}`) ?? 0) + qty));
      const adults = rng.int(1, rt.maxAdults);
      const children = rng.int(0, rt.maxChildren);
      const addonPick = rng.chance(0.35) ? [{ addon: addons[rng.int(0, addons.length - 1)], quantity: 1 }] : [];
      const price = quoteStay({ roomType: rt, checkIn: plan.start, checkOut: end, rooms: qty, adults, children, addons: addonPick, ctx, settings: DEFAULT_SETTINGS });
      b = {
        id, code: `BQ-${codeCounter++}`, groupCode: `G-${codeCounter}`, idempotencyKey: `seed-${id}`, kind: 'stay', customerId: cust.id, userId: user.id,
        partnerId: prop.partnerId, serviceId: prop.id,
        serviceSnapshot: { name: prop.name, slug: prop.slug, address: prop.address, type: prop.type, cancellationPolicy: prop.cancellationPolicy },
        startDate: plan.start, endDate: end, time: null, adults, children, guest, status: plan.status, paymentStatus: 'Unpaid', paymentMethod: method,
        price, paidAmount: 0, reviewed: false, isDemo: true, createdAt: createdClamped, updatedAt: createdClamped, createdBy: user.id,
      };
      items.push({ id: `bi_${id}_1`, bookingId: id, type: 'room', refId: rt.id, name: `${rt.name}`, quantity: qty, unitPrice: Math.round(price.roomSubtotal / Math.max(1, nights.length) / qty), nights: nights.length, amount: price.roomSubtotal, createdAt: createdClamped, updatedAt: createdClamped });
      addonPick.forEach((a, k) => items.push({ id: `bi_${id}_a${k}`, bookingId: id, type: 'addon', refId: a.addon.id, name: a.addon.name, quantity: a.quantity, unitPrice: a.addon.price, nights: nights.length, amount: price.addonSubtotal, createdAt: createdClamped, updatedAt: createdClamped }));
    } else if (plan.kind === 'restaurant') {
      const candidates = plan.partnerId ? activeRests.filter((r) => r.partnerId === plan.partnerId) : activeRests;
      const rest = candidates[(plan.serviceIdx ?? rng.int(0, candidates.length - 1)) % candidates.length];
      const guests = rng.int(2, 8);
      const menu = menuItems.filter((m) => m.restaurantId === rest.id && !m.soldOut);
      const pre = rng.chance(0.6) ? rng.shuffle(menu).slice(0, rng.int(1, 3)) : [];
      const menuTotal = pre.reduce((s, m) => s + m.price, 0);
      const deposit = rest.depositPerGuest * guests;
      const price = buildBreakdown({ serviceSubtotal: Math.max(menuTotal, deposit), settings: { serviceFeeRate: 0, taxRate: DEFAULT_SETTINGS.taxRate } });
      b = {
        id, code: `BQ-${codeCounter++}`, groupCode: `G-${codeCounter}`, idempotencyKey: `seed-${id}`, kind: 'restaurant', customerId: cust.id, userId: user.id,
        partnerId: rest.partnerId, serviceId: rest.id,
        serviceSnapshot: { name: rest.name, slug: rest.slug, address: rest.address, type: 'restaurant', cancellationPolicy: 'flexible' },
        startDate: plan.start, endDate: plan.start, time: rng.pick(['11:00', '11:30', '18:00', '18:30', '19:00', '19:30']), adults: guests, children: 0, guest,
        status: plan.status, paymentStatus: 'Unpaid', paymentMethod: method, price, paidAmount: 0, reviewed: false, isDemo: true,
        specialRequest: rng.chance(0.3) ? 'Bàn gần biển nếu có thể' : undefined, createdAt: createdClamped, updatedAt: createdClamped, createdBy: user.id,
      };
      items.push({ id: `bi_${id}_t`, bookingId: id, type: 'table', refId: rest.id, name: `Đặt bàn ${guests} khách`, quantity: guests, unitPrice: rest.depositPerGuest, nights: 0, amount: deposit, createdAt: createdClamped, updatedAt: createdClamped });
      pre.forEach((m, k) => items.push({ id: `bi_${id}_m${k}`, bookingId: id, type: 'menu', refId: m.id, name: m.name, quantity: 1, unitPrice: m.price, nights: 0, amount: m.price, createdAt: createdClamped, updatedAt: createdClamped }));
    } else {
      const candidates = plan.partnerId ? activeTours.filter((t) => t.partnerId === plan.partnerId) : activeTours;
      const tour = candidates[(plan.serviceIdx ?? rng.int(0, candidates.length - 1)) % candidates.length];
      const adults = rng.int(1, 4);
      const children = tour.priceChild > 0 ? rng.int(0, 2) : 0;
      const tsIdx = TOUR_SEEDS.findIndex((t) => t.name === tour.name);
      const offset = diffDays(today, plan.start);
      let scheduleId = `ts_${pad(tsIdx + 1)}_${offset}`;
      if (offset < 0) {
        scheduleId = `ts_${pad(tsIdx + 1)}_past_${-offset}`;
        if (!tourSchedules.some((s) => s.id === scheduleId))
          tourSchedules.push({ ...base, id: scheduleId, tourId: tour.id, date: plan.start, startTime: TOUR_SEEDS[tsIdx].time, capacity: tour.maxGuests, guideName: tour.guideName, status: 'completed' });
      }
      const key = scheduleId;
      if ((tourLoad.get(key) ?? 0) + adults + children > tour.maxGuests) return false;
      if (!['Cancelled', 'Rejected'].includes(plan.status)) tourLoad.set(key, (tourLoad.get(key) ?? 0) + adults + children);
      const sub = adults * tour.priceAdult + children * tour.priceChild;
      const price = buildBreakdown({ serviceSubtotal: sub, settings: DEFAULT_SETTINGS });
      b = {
        id, code: `BQ-${codeCounter++}`, groupCode: `G-${codeCounter}`, idempotencyKey: `seed-${id}`, kind: 'tour', customerId: cust.id, userId: user.id,
        partnerId: tour.partnerId, serviceId: tour.id,
        serviceSnapshot: { name: tour.name, slug: tour.slug, address: tour.meetingPoint, type: tour.kind, cancellationPolicy: tour.cancellationPolicy },
        startDate: plan.start, endDate: plan.start, time: TOUR_SEEDS[tsIdx].time, adults, children, guest, status: plan.status, paymentStatus: 'Unpaid',
        paymentMethod: method, price, paidAmount: 0, reviewed: false, isDemo: true, createdAt: createdClamped, updatedAt: createdClamped, createdBy: user.id,
      };
      items.push({ id: `bi_${id}_1`, bookingId: id, type: 'tour_ticket', refId: scheduleId, name: `Vé ${tour.name} – người lớn`, quantity: adults, unitPrice: tour.priceAdult, nights: 0, amount: adults * tour.priceAdult, createdAt: createdClamped, updatedAt: createdClamped });
      if (children) items.push({ id: `bi_${id}_2`, bookingId: id, type: 'tour_ticket', refId: scheduleId, name: `Vé ${tour.name} – trẻ em`, quantity: children, unitPrice: tour.priceChild, nights: 0, amount: children * tour.priceChild, createdAt: createdClamped, updatedAt: createdClamped });
    }

    // Thanh toán
    const total = b.price.total;
    let paid = 0;
    let ps: PaymentStatus = 'Unpaid';
    if (b.status === 'Completed' || b.status === 'CheckedIn' || b.status === 'CheckedOut') {
      paid = total;
      ps = 'Paid';
    } else if (b.status === 'Confirmed') {
      const r = rng.next();
      if (method === 'pay_at_property') ps = 'Unpaid';
      else if (r < 0.7) { paid = total; ps = 'Paid'; }
      else { paid = Math.round(total * 0.3); ps = 'PartiallyPaid'; }
    } else if (b.status === 'Cancelled' && method !== 'pay_at_property' && rng.chance(0.5)) {
      paid = total;
      ps = 'Refunded';
    } else if (b.status === 'NoShow' && method !== 'pay_at_property') {
      paid = Math.round(total * 0.3);
      ps = 'PartiallyPaid';
    }
    if (method === 'pay_at_property' && ps === 'Paid') b.paymentMethod = 'pay_at_property';
    b.paymentStatus = ps;
    b.paidAmount = ps === 'Refunded' ? total : paid;
    if (paid > 0 || ps === 'Refunded') {
      payments.push({ id: `pay_${id}`, bookingId: id, method: b.paymentMethod, amount: ps === 'Refunded' ? total : paid, status: 'success', reference: `SIM-${id.toUpperCase()}`, isSimulated: true, createdAt: b.createdAt, updatedAt: b.createdAt });
    }
    if (ps === 'Refunded') {
      refunds.push({ id: `rf_${id}`, bookingId: id, amount: total, reason: 'Khách huỷ trong thời hạn miễn phí', status: 'completed', processedBy: 'u_admin', isSimulated: true, createdAt: b.createdAt, updatedAt: b.createdAt });
      b.cancelReason = 'Thay đổi kế hoạch';
    }
    if (b.status === 'Cancelled' && !b.cancelReason) b.cancelReason = 'Khách thay đổi kế hoạch';
    if (b.status === 'Rejected') b.rejectReason = 'Cơ sở hết phòng/chỗ vào thời điểm này';

    addHistory(b, chainFor(b.kind, b.status), b.createdAt);
    bookings.push(b);
    bookingItems.push(...items);

    if (b.status === 'Completed' || b.status === 'CheckedOut') {
      const partner = partners.find((p) => p.id === b!.partnerId)!;
      commissions.push({ id: `cm_${id}`, bookingId: id, partnerId: partner.id, bookingTotal: total, rate: partner.commissionRate, amount: commissionFor(total, partner.commissionRate), status: 'accrued', settlementId: null, createdAt: at(b.endDate, 13), updatedAt: at(b.endDate, 13) });
    }
    return true;
  }

  // Booking có chủ đích để trình diễn
  const scripted: Plan[] = [
    // customer@demo.local
    { kind: 'stay', start: addDays(today, -40), nights: 2, customerIdx: 0, status: 'Completed', partnerId: 'p_01', serviceIdx: 0 },
    { kind: 'tour', start: addDays(today, -20), nights: 0, customerIdx: 0, status: 'Completed', partnerId: 'p_01', serviceIdx: 0 },
    { kind: 'restaurant', start: addDays(today, -19), nights: 0, customerIdx: 0, status: 'Completed', partnerId: 'p_01', serviceIdx: 0 },
    { kind: 'stay', start: addDays(today, 12), nights: 2, customerIdx: 0, status: 'Confirmed', partnerId: 'p_01', serviceIdx: 1 },
    { kind: 'stay', start: addDays(today, 20), nights: 3, customerIdx: 0, status: 'Pending', partnerId: 'p_01', serviceIdx: 2 },
    // partner p_01: check-in hôm nay, check-out hôm nay, đơn chờ xác nhận
    { kind: 'stay', start: today, nights: 2, customerIdx: 3, status: 'Confirmed', partnerId: 'p_01', serviceIdx: 0 },
    { kind: 'stay', start: addDays(today, -2), nights: 2, customerIdx: 4, status: 'CheckedIn', partnerId: 'p_01', serviceIdx: 3 },
    { kind: 'stay', start: addDays(today, -1), nights: 3, customerIdx: 5, status: 'CheckedIn', partnerId: 'p_01', serviceIdx: 2 },
    { kind: 'stay', start: addDays(today, 3), nights: 1, customerIdx: 6, status: 'Pending', partnerId: 'p_01', serviceIdx: 1 },
    { kind: 'stay', start: addDays(today, 6), nights: 2, customerIdx: 7, status: 'Pending', partnerId: 'p_01', serviceIdx: 3 },
    { kind: 'restaurant', start: addDays(today, 1), nights: 0, customerIdx: 8, status: 'Pending', partnerId: 'p_01', serviceIdx: 1 },
    { kind: 'tour', start: addDays(today, 2), nights: 0, customerIdx: 9, status: 'Pending', partnerId: 'p_01', serviceIdx: 1 },
    { kind: 'restaurant', start: today, nights: 0, customerIdx: 10, status: 'Confirmed', partnerId: 'p_01', serviceIdx: 0 },
  ];
  scripted.forEach((p) => makeBooking(p));

  let guard = 0;
  while (bookings.length < 150 && guard++ < 2000) {
    const r = rng.next();
    const kind: ServiceKind = r < 0.6 ? 'stay' : r < 0.8 ? 'restaurant' : 'tour';
    // Phân bố 12 tháng qua + 50 ngày tới, dày hơn vào mùa hè
    const offset = rng.chance(0.25) ? rng.int(1, 50) : -rng.int(1, 335);
    const start = addDays(today, offset);
    const nights = kind === 'stay' ? rng.int(1, 3) : 0;
    const end = addDays(start, nights);
    const status = decideStatus(kind, start, end);
    makeBooking({ kind, start, nights, customerIdx: rng.int(1, 48), status, partnerId: rng.chance(0.25) ? 'p_01' : undefined });
  }

  /* ---------------- SETTLEMENTS ---------------- */
  const settlements: Settlement[] = [];
  const thisMonth = monthKey(today);
  const lastMonth = monthKey(addMonths(`${thisMonth}-01`, -1));
  const byPartnerMonth = new Map<string, Commission[]>();
  commissions.forEach((c) => {
    const b = bookings.find((x) => x.id === c.bookingId)!;
    const mk = monthKey(b.endDate);
    if (mk >= thisMonth) return;
    const key = `${c.partnerId}|${mk}`;
    byPartnerMonth.set(key, [...(byPartnerMonth.get(key) ?? []), c]);
  });
  [...byPartnerMonth.entries()].sort().forEach(([key, list]) => {
    const [partnerId, mk] = key.split('|');
    const id = `st_${partnerId}_${mk}`;
    const gross = list.reduce((s, c) => s + c.bookingTotal, 0);
    const commission = list.reduce((s, c) => s + c.amount, 0);
    const periodEnd = addDays(addMonths(`${mk}-01`, 1), -1);
    const isLast = mk === lastMonth;
    // Tháng gần nhất để ở trạng thái nháp/đã xác nhận để demo quy trình
    const status: Settlement['status'] = isLast ? (partnerId === 'p_01' ? 'draft' : 'confirmed') : 'paid';
    settlements.push({
      ...base,
      createdAt: at(addDays(periodEnd, 3), 9),
      updatedAt: at(addDays(periodEnd, 5), 9),
      id,
      partnerId,
      periodStart: `${mk}-01`,
      periodEnd,
      bookingIds: list.map((c) => c.bookingId),
      grossAmount: gross,
      commissionAmount: commission,
      refundAmount: 0,
      netPayable: gross - commission,
      status,
      confirmedAt: status !== 'draft' ? at(addDays(periodEnd, 4), 9) : null,
      paidAt: status === 'paid' ? at(addDays(periodEnd, 6), 9) : null,
    });
    list.forEach((c) => {
      c.settlementId = id;
      c.status = 'settled';
      const b = bookings.find((x) => x.id === c.bookingId)!;
      b.settlementId = id;
    });
  });

  /* ---------------- REVIEWS ---------------- */
  const reviews: Review[] = [];
  const reviewReplies: ReviewReply[] = [];
  const reviewable = bookings.filter((b) => b.status === 'Completed' && b.customerId !== 'c_001');
  const serviceOf = (kind: ServiceKind, id: string) =>
    kind === 'stay' ? properties.find((p) => p.id === id) : kind === 'restaurant' ? restaurants.find((r) => r.id === id) : tours.find((t) => t.id === id);
  let ri = 0;
  for (const b of reviewable) {
    if (reviews.length >= 70) break;
    const tpl = REVIEW_TEMPLATES[ri++ % REVIEW_TEMPLATES.length];
    const createdAt = at(addDays(b.endDate, 1), 20);
    reviews.push({ id: `rv_${pad(reviews.length + 1, 3)}`, bookingId: b.id, userId: b.userId, authorName: b.guest.fullName, serviceKind: b.kind, serviceId: b.serviceId, partnerId: b.partnerId, rating: tpl.rating, title: tpl.title, content: tpl.content, status: 'published', isDemo: true, createdAt, updatedAt: createdAt });
    b.reviewed = true;
  }
  // Bổ sung đánh giá demo (không gắn booking) cho đủ 100
  while (reviews.length < 100) {
    const kind: ServiceKind = rng.pick(['stay', 'stay', 'restaurant', 'tour'] as const);
    const svc = kind === 'stay' ? rng.pick(activeProps) : kind === 'restaurant' ? rng.pick(activeRests) : rng.pick(activeTours);
    const tpl = REVIEW_TEMPLATES[ri++ % REVIEW_TEMPLATES.length];
    const createdAt = at(addDays(today, -rng.int(5, 330)), 19);
    reviews.push({ id: `rv_${pad(reviews.length + 1, 3)}`, bookingId: null, userId: null, authorName: vnName(rng), serviceKind: kind, serviceId: svc.id, partnerId: svc.partnerId, rating: tpl.rating, title: tpl.title, content: tpl.content, status: reviews.length === 97 ? 'reported' : 'published', reportReason: reviews.length === 97 ? 'Nội dung không liên quan (demo)' : null, isDemo: true, createdAt, updatedAt: createdAt });
  }
  reviews.slice(0, 18).forEach((rv, k) => {
    if (k % 2) return;
    reviewReplies.push({ id: `rr_${rv.id}`, reviewId: rv.id, partnerId: rv.partnerId, content: 'Cảm ơn quý khách đã tin tưởng lựa chọn. Hẹn gặp lại quý khách vào mùa biển tới!', createdAt: rv.createdAt, updatedAt: rv.createdAt });
  });
  const allServices = [...properties, ...restaurants, ...tours];
  allServices.forEach((s) => {
    const rs = reviews.filter((r) => r.serviceId === s.id && r.status !== 'hidden');
    s.ratingCount = rs.length;
    s.ratingAvg = rs.length ? +(rs.reduce((a, r) => a + r.rating, 0) / rs.length).toFixed(1) : 0;
    void serviceOf;
  });

  /* ---------------- CONTENT ---------------- */
  const destinations: Destination[] = DESTINATION_SEEDS.map((d, i) => ({
    ...base,
    id: `dest_${pad(i + 1)}`,
    slug: slugify(d.name),
    name: d.name,
    category: d.category,
    shortDescription: d.shortDescription,
    description: d.description,
    highlights: d.highlights,
    bestTime: d.bestTime,
    location: geo(rng, 0.06, 0.01),
    cover: { scene: d.scene, seed: 700 + i, alt: `${d.name} – ảnh minh hoạ` },
    featured: i < 8,
    needsVerification: d.needsVerification,
    status: 'published',
  }));

  const blogPosts: BlogPost[] = BLOG_SEEDS.map((b, i) => {
    const publishedAt = at(addDays(today, -i * 12 - 3), 8);
    return {
      ...base,
      createdAt: publishedAt,
      updatedAt: publishedAt,
      id: `blog_${pad(i + 1)}`,
      slug: slugify(b.title),
      title: b.title,
      category: b.category,
      excerpt: b.excerpt,
      content: b.sections.map(([h, p]) => `## ${h}\n${p}`).join('\n\n') + '\n\n> Bài viết mang tính tham khảo, thông tin thực tế cần được kiểm chứng trước chuyến đi.',
      author: 'Ban biên tập Biển Quỳnh (Demo)',
      readMinutes: 3 + (i % 5),
      tags: b.tags,
      cover: { scene: b.scene, seed: 800 + i, alt: `${b.title} – ảnh minh hoạ` },
      featured: i < 4,
      status: 'published',
      publishedAt,
    };
  });

  const banners: Banner[] = [
    { ...base, id: 'bn_hero', placement: 'home_hero', title: 'BIỂN QUỲNH', subtitle: 'Một miền biển bình yên đang chờ bạn khám phá.', ctaLabel: 'Khám phá ngay', ctaLink: '/explore', image: { scene: 'sunrise', seed: 1, alt: 'Bình minh trên biển – ảnh minh hoạ' }, active: true, sortOrder: 0 },
    { ...base, id: 'bn_cta', placement: 'home_cta', title: 'Mùa biển đã về', subtitle: 'Nhập mã BIENXANH10 để giảm 10% cho mọi dịch vụ (demo).', ctaLabel: 'Đặt ngay', ctaLink: '/stays', image: { scene: 'sunset', seed: 2, alt: 'Hoàng hôn – ảnh minh hoạ' }, active: true, sortOrder: 0 },
    { ...base, id: 'bn_promo', placement: 'promo_strip', title: 'Ưu đãi hè: giảm đến 300.000₫ với mã BIENXANH10', subtitle: '', ctaLabel: 'Xem ưu đãi', ctaLink: '/stays', image: { scene: 'beach', seed: 3, alt: '' }, active: true, sortOrder: 0 },
  ];

  /* ---------------- MISC ---------------- */
  const notifications: Notification[] = [];
  bookings
    .filter((b) => b.partnerId === 'p_01' && b.status === 'Pending')
    .forEach((b) => notifications.push({ id: `nt_p_${b.id}`, userId: 'u_partner_01', audience: 'partner', partnerId: 'p_01', title: 'Booking mới chờ xác nhận', message: `${b.code} · ${b.serviceSnapshot.name} · ${b.guest.fullName}`, link: '/partner/bookings', read: false, type: 'booking', createdAt: b.createdAt, updatedAt: b.createdAt }));
  bookings
    .filter((b) => b.userId === 'u_cus_001')
    .forEach((b) => notifications.push({ id: `nt_c_${b.id}`, userId: 'u_cus_001', audience: 'customer', title: b.status === 'Confirmed' ? 'Đơn đã được xác nhận' : 'Đặt dịch vụ thành công', message: `${b.code} · ${b.serviceSnapshot.name}`, link: `/account/bookings/${b.id}`, read: b.status === 'Completed', type: 'booking', createdAt: b.createdAt, updatedAt: b.createdAt }));
  partners
    .filter((p) => p.status === 'pending')
    .forEach((p) => notifications.push({ id: `nt_a_${p.id}`, userId: null, audience: 'admin', title: 'Đối tác mới chờ duyệt', message: p.businessName, link: '/admin/partners', read: false, type: 'partner', createdAt: p.createdAt, updatedAt: p.createdAt }));

  const favorites: Favorite[] = [
    { ...base, id: 'fav_1', userId: 'u_cus_001', kind: 'stay', refId: 'prop_03' },
    { ...base, id: 'fav_2', userId: 'u_cus_001', kind: 'restaurant', refId: 'rest_02' },
    { ...base, id: 'fav_3', userId: 'u_cus_001', kind: 'tour', refId: 'tour_01' },
  ];

  const tripPlans: TripPlan[] = [
    {
      ...base,
      id: 'trip_demo_1',
      userId: 'u_cus_001',
      name: 'Cuối tuần biển Quỳnh (mẫu)',
      template: '2d1n',
      days: 2,
      startDate: addDays(today, 12),
      travelers: 2,
      items: [
        { id: 'ti1', day: 1, kind: 'stay', refId: 'prop_02', title: 'Nhận phòng Lam Hải Boutique Hotel', time: '14:00', estimatedCost: 900_000 },
        { id: 'ti2', day: 1, kind: 'destination', refId: 'dest_01', title: 'Tắm biển bãi tắm trung tâm', time: '16:00', estimatedCost: 0 },
        { id: 'ti3', day: 1, kind: 'restaurant', refId: 'rest_02', title: 'Ăn tối hải sản', time: '18:30', estimatedCost: 600_000 },
        { id: 'ti4', day: 2, kind: 'tour', refId: 'tour_01', title: 'Đón bình minh trên biển', time: '04:45', estimatedCost: 300_000 },
        { id: 'ti5', day: 2, kind: 'destination', refId: 'dest_04', title: 'Ghé chợ cá buổi sớm', time: '06:30', estimatedCost: 200_000 },
      ],
    },
  ];

  const auditLogs: AuditLog[] = [
    { id: 'al_seed_1', createdAt: created, actorId: 'system', actorName: 'Hệ thống', actorRole: 'admin', action: 'seed', entity: 'database', entityId: null, note: `Khởi tạo dữ liệu demo v${SEED_VERSION}` },
  ];

  return {
    users, customers, partners, properties, propertyImages, roomTypes, rooms, roomInventory, roomRates, addons,
    restaurants, restaurantTables, menuCategories, menuItems, tours, tourSchedules, bookings, bookingItems,
    bookingHistory, payments, refunds, coupons, reviews, reviewReplies, favorites, tripPlans, notifications,
    destinations, blogPosts, banners, commissions, settlements, auditLogs,
  };
}
