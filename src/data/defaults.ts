import type { AddonService, Amenity, SceneKind, SystemSetting } from '@/types/models';

export const DEFAULT_SETTINGS: SystemSetting = {
  id: 'system',
  siteName: 'BOOKING BIỂN QUỲNH',
  siteNameEn: 'Quynh Beach Booking',
  slogan: 'Chạm vào biển xanh – Khám phá vẻ đẹp quê hương.',
  logoText: 'Biển Quỳnh',
  brandPrimary: '#0077B6',
  brandAccent: '#FF9F43',
  currency: 'VND',
  serviceFeeRate: 0.03,
  taxRate: 0.08,
  extraChildFee: 80_000,
  defaultCommissionRate: 0.12,
  // Danh sách ngày lễ demo (có thể chỉnh trong Cấu hình hệ thống)
  holidays: [
    '2026-01-01', '2026-04-26', '2026-04-30', '2026-05-01', '2026-09-02',
    '2027-01-01', '2027-04-16', '2027-04-30', '2027-05-01', '2027-09-02',
  ],
  peakSeasons: [{ name: 'Mùa hè', start: '06-01', end: '08-20' }],
  cancellation: {
    flexible: { label: 'Linh hoạt', freeBeforeDays: 1, refundPercentAfter: 0.5 },
    moderate: { label: 'Vừa phải', freeBeforeDays: 5, refundPercentAfter: 0.3 },
    strict: { label: 'Nghiêm ngặt', freeBeforeDays: 14, refundPercentAfter: 0 },
    non_refundable: { label: 'Không hoàn tiền', freeBeforeDays: 9999, refundPercentAfter: 0 },
  },
  paymentMethods: { pay_at_property: true, bank_transfer: true, vietqr: true, ewallet: true, card: true },
  notifications: { emailDemo: false, partnerNewBooking: true, customerStatusChange: true },
  features: { tripPlanner: true, map: true, blog: true, restaurantBooking: true, tourBooking: true, animations: true },
  seo: {
    title: 'BOOKING BIỂN QUỲNH – Du lịch biển Quỳnh, Quỳnh Lưu, Nghệ An',
    description:
      'Khám phá biển Quỳnh – Bãi Ngang Quỳnh Lưu, Nghệ An. Đặt nơi lưu trú, nhà hàng hải sản, tour và trải nghiệm biển.',
    keywords: 'biển Quỳnh, Quỳnh Lưu, Nghệ An, du lịch biển, homestay, hải sản, booking',
  },
  updatedAt: '2026-01-01T00:00:00.000Z',
};

export const AMENITIES: Amenity[] = [
  { id: 'am_wifi', code: 'wifi', name: 'Wi-Fi miễn phí', icon: 'Wifi', group: 'general' },
  { id: 'am_ac', code: 'ac', name: 'Điều hoà', icon: 'AirVent', group: 'room' },
  { id: 'am_pool', code: 'pool', name: 'Hồ bơi', icon: 'WavesLadder', group: 'outdoor' },
  { id: 'am_parking', code: 'parking', name: 'Bãi đỗ xe', icon: 'ParkingCircle', group: 'general' },
  { id: 'am_breakfast', code: 'breakfast', name: 'Ăn sáng', icon: 'Coffee', group: 'service' },
  { id: 'am_pet', code: 'pet', name: 'Cho phép vật nuôi', icon: 'PawPrint', group: 'general' },
  { id: 'am_seaview', code: 'seaview', name: 'Hướng biển', icon: 'Waves', group: 'room' },
  { id: 'am_restaurant', code: 'restaurant', name: 'Nhà hàng', icon: 'UtensilsCrossed', group: 'service' },
  { id: 'am_bbq', code: 'bbq', name: 'Khu BBQ', icon: 'Flame', group: 'outdoor' },
  { id: 'am_bike', code: 'bike', name: 'Cho thuê xe đạp', icon: 'Bike', group: 'service' },
  { id: 'am_shuttle', code: 'shuttle', name: 'Đưa đón', icon: 'Bus', group: 'service' },
  { id: 'am_garden', code: 'garden', name: 'Sân vườn', icon: 'Trees', group: 'outdoor' },
  { id: 'am_kitchen', code: 'kitchen', name: 'Bếp riêng', icon: 'CookingPot', group: 'room' },
  { id: 'am_tv', code: 'tv', name: 'TV', icon: 'Tv', group: 'room' },
  { id: 'am_balcony', code: 'balcony', name: 'Ban công', icon: 'DoorOpen', group: 'room' },
  { id: 'am_reception', code: 'reception', name: 'Lễ tân 24/7', icon: 'ConciergeBell', group: 'service' },
];

export const PLATFORM_ADDONS: Omit<AddonService, 'createdAt' | 'updatedAt'>[] = [
  { id: 'ad_breakfast', propertyId: null, name: 'Bữa sáng hải sản', description: 'Bữa sáng địa phương cho mỗi khách', price: 90_000, unit: 'per_person', icon: 'Coffee', active: true },
  { id: 'ad_transfer', propertyId: null, name: 'Đưa đón ga/bến xe', description: 'Xe đưa đón 1 chiều', price: 250_000, unit: 'per_booking', icon: 'Bus', active: true },
  { id: 'ad_bbq', propertyId: null, name: 'Set BBQ tối bãi biển', description: 'Set nướng cho nhóm, bao gồm than & dụng cụ', price: 450_000, unit: 'per_booking', icon: 'Flame', active: true },
  { id: 'ad_bike', propertyId: null, name: 'Thuê xe đạp', description: 'Xe đạp dạo biển theo đêm lưu trú', price: 60_000, unit: 'per_night', icon: 'Bike', active: true },
  { id: 'ad_late', propertyId: null, name: 'Trả phòng muộn', description: 'Trả phòng muộn đến 15:00 (tuỳ tình trạng phòng)', price: 200_000, unit: 'per_booking', icon: 'Clock', active: true },
  { id: 'ad_decor', propertyId: null, name: 'Trang trí kỷ niệm', description: 'Hoa & bánh nhỏ cho dịp đặc biệt', price: 350_000, unit: 'per_booking', icon: 'Gift', active: true },
];

export interface HeroContent {
  eyebrow: string;
  title: string;
  subtitle: string;
  description: string;
  primaryCta: string;
  secondaryCta: string;
  videoCta: string;
  videoUrl: string;
  imageUrl: string;
}

export interface AboutSection {
  title: string;
  text: string;
  scene: SceneKind;
}

export interface AboutContent {
  title: string;
  intro: string;
  sections: AboutSection[];
  note: string;
}

export interface ContactContent {
  hotline: string;
  email: string;
  address: string;
  workingHours: string;
  zalo: string;
  /** Link fanpage Facebook (vd: https://facebook.com/ten-trang hoặc https://m.me/ten-trang). Để trống = ẩn nút Messenger. */
  messenger?: string;
}

export interface FooterContent {
  about: string;
  copyright: string;
  disclaimer: string;
}

export interface FaqItem {
  q: string;
  a: string;
}

export interface GalleryItem {
  scene: SceneKind;
  seed: number;
  caption: string;
  url?: string;
}

export interface CmsShape {
  hero: HeroContent;
  about: AboutContent;
  contact: ContactContent;
  footer: FooterContent;
  faq: FaqItem[];
  gallery: GalleryItem[];
}

export const DEFAULT_CMS: CmsShape = {
  hero: {
    eyebrow: 'Bãi Ngang · Quỳnh Lưu · Nghệ An',
    title: 'BIỂN QUỲNH',
    subtitle: 'Một miền biển bình yên đang chờ bạn khám phá.',
    description:
      'Tìm kiếm nơi lưu trú, thưởng thức hải sản tươi ngon và trải nghiệm vẻ đẹp nguyên sơ của vùng biển Bãi Ngang, Nghệ An.',
    primaryCta: 'Khám phá ngay',
    secondaryCta: 'Đặt phòng ngay',
    videoCta: 'Xem video trải nghiệm',
    videoUrl: '',
    imageUrl: '',
  } satisfies HeroContent,
  about: {
    title: 'Biển Quỳnh – nơi biển và người cùng thở chung một nhịp',
    intro:
      'Nằm trên dải bờ biển Bắc Trung Bộ thuộc khu vực Quỳnh Lưu, Nghệ An, vùng biển Quỳnh mang vẻ đẹp mộc mạc của biển miền Trung: bãi cát trải dài, sóng hiền và những làng chài thức dậy từ khi trời còn tối.',
    sections: [
      { title: 'Vẻ đẹp biển miền Trung', text: 'Biển miền Trung mang sắc xanh thay đổi theo từng giờ trong ngày – xanh ngọc buổi sớm, xanh thẫm khi nắng lên và ánh cam khi chiều về. Những dải cát dài, thoáng đãng là không gian lý tưởng để đi dạo, tắm biển và hít thở gió biển trong lành.', scene: 'beach' },
      { title: 'Bình minh trên biển', text: 'Vì nằm ở bờ đông, nơi đây là điểm ngắm mặt trời mọc từ mặt biển. Khoảnh khắc mặt trời nhô lên, nhuộm hồng những con thuyền đang trở về là trải nghiệm đáng để dậy sớm.', scene: 'sunrise' },
      { title: 'Làng chài ven biển', text: 'Cuộc sống làng chài gắn với nhịp con nước: thuyền ra khơi, thuyền cập bến, những phiên chợ cá tấp nập buổi sớm. Du khách có thể quan sát và tìm hiểu nghề biển truyền thống với sự tôn trọng người dân địa phương.', scene: 'village' },
      { title: 'Văn hoá ngư dân', text: 'Nghề đánh bắt hải sản không chỉ là sinh kế mà còn là văn hoá. Những tập quán, lễ nghi liên quan đến biển của cư dân ven biển xứ Nghệ là một phần di sản cần được tìm hiểu từ nguồn tư liệu chính thống.', scene: 'boats' },
      { title: 'Ẩm thực địa phương', text: 'Hải sản tươi được chế biến giản dị: hấp, nướng, nấu cháo, làm gỏi. Bên cạnh đó là các món ăn dân dã của vùng biển xứ Nghệ mà du khách nên thử khi ghé thăm.', scene: 'seafood' },
      { title: 'Du lịch cộng đồng & bảo vệ môi trường', text: 'Tiềm năng du lịch cộng đồng gắn với trải nghiệm cùng người dân. Hãy cùng giữ biển sạch: mang rác về, hạn chế đồ nhựa dùng một lần và tôn trọng không gian sinh hoạt của làng chài.', scene: 'lagoon' },
    ],
    note: 'Nội dung giới thiệu mang tính mô tả chung. Các thông tin lịch sử, số liệu, địa danh hành chính cần được xác minh từ nguồn chính thống trước khi sử dụng thương mại.',
  } satisfies AboutContent,
  contact: {
    hotline: '1900 0000',
    email: 'hello@bienquynh.example',
    address: 'Khu vực ven biển Quỳnh Lưu, Nghệ An',
    workingHours: '07:00 – 21:00 hằng ngày',
    zalo: '0900 000 000',
    messenger: '',
  } satisfies ContactContent,
  footer: {
    about:
      'BOOKING BIỂN QUỲNH là nền tảng thử nghiệm giới thiệu du lịch và đặt dịch vụ tại vùng biển Quỳnh, Bãi Ngang Quỳnh Lưu, Nghệ An.',
    copyright: '© 2026 BOOKING BIỂN QUỲNH · Quynh Beach Booking',
    disclaimer:
      'Toàn bộ cơ sở kinh doanh, giá, đánh giá và đơn đặt là DỮ LIỆU MẪU. Ảnh là ảnh minh hoạ. Thanh toán chỉ mô phỏng, không phát sinh giao dịch thật.',
  } satisfies FooterContent,
  faq: [
    { q: 'Đây có phải website đặt dịch vụ thật không?', a: 'Không. Đây là bản thử nghiệm trình diễn. Toàn bộ dữ liệu cơ sở kinh doanh, giá, đánh giá là dữ liệu mô phỏng và thanh toán không phát sinh giao dịch thật.' },
    { q: 'Thời điểm nào đẹp nhất để đi biển Quỳnh?', a: 'Mùa hè (khoảng tháng 5 – tháng 8) thường là mùa tắm biển. Bạn nên theo dõi dự báo thời tiết và thông báo của chính quyền địa phương trước chuyến đi.' },
    { q: 'Tôi có thể huỷ đặt phòng không?', a: 'Có. Mỗi dịch vụ có chính sách huỷ riêng (Linh hoạt, Vừa phải, Nghiêm ngặt, Không hoàn tiền). Số tiền hoàn được tính tự động theo thời điểm huỷ.' },
    { q: 'Làm sao để áp dụng mã khuyến mãi?', a: 'Ở bước "Mã khuyến mãi" trong quy trình thanh toán, nhập mã (ví dụ BIENXANH10) và bấm Áp dụng. Hệ thống kiểm tra hạn dùng, lượt dùng và giá trị đơn tối thiểu.' },
    { q: 'Dữ liệu của tôi được lưu ở đâu?', a: 'Trong bản thử nghiệm, dữ liệu được lưu trên trình duyệt của bạn (IndexedDB). Bạn có thể xuất/nhập JSON hoặc đặt lại dữ liệu mẫu trong trang quản trị.' },
    { q: 'Tôi muốn trở thành đối tác thì làm thế nào?', a: 'Vào trang Đăng ký và chọn "Đăng ký đối tác". Hồ sơ sẽ ở trạng thái chờ duyệt cho đến khi quản trị viên phê duyệt.' },
    { q: 'Tắm biển có an toàn không?', a: 'Hãy tắm ở khu vực có người giám sát, không tắm khi có cảnh báo sóng lớn, không tắm sau khi ăn no hoặc uống rượu bia và luôn để mắt tới trẻ nhỏ.' },
  ] satisfies FaqItem[],
  gallery: [
    { scene: 'sunrise', seed: 11, caption: 'Bình minh trên biển (ảnh minh hoạ)' },
    { scene: 'boats', seed: 12, caption: 'Thuyền về bến (ảnh minh hoạ)' },
    { scene: 'beach', seed: 13, caption: 'Bãi cát dài (ảnh minh hoạ)' },
    { scene: 'village', seed: 14, caption: 'Làng chài ven biển (ảnh minh hoạ)' },
    { scene: 'seafood', seed: 15, caption: 'Hải sản tươi (ảnh minh hoạ)' },
    { scene: 'sunset', seed: 16, caption: 'Hoàng hôn (ảnh minh hoạ)' },
    { scene: 'aerial', seed: 17, caption: 'Bờ biển nhìn từ trên cao (ảnh minh hoạ)' },
    { scene: 'night', seed: 18, caption: 'Đêm biển (ảnh minh hoạ)' },
  ] satisfies GalleryItem[],
};

export type CmsKey = keyof CmsShape;
export type CmsValue<K extends CmsKey> = CmsShape[K];
