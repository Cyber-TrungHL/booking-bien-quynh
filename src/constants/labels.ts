import type {
  BookingStatus,
  CancellationPolicy,
  ExperienceCategory,
  PaymentMethod,
  PaymentStatus,
  PermissionCode,
  PropertyType,
  Role,
  RoleCode,
  ServiceKind,
  PartnerStatus,
  ModerationStatus,
  RoomStatus,
} from '@/types/models';

export const BRAND = {
  name: 'BOOKING BIỂN QUỲNH',
  nameEn: 'Quynh Beach Booking',
  slogan: 'Chạm vào biển xanh – Khám phá vẻ đẹp quê hương.',
  colors: {
    oceanDeep: '#032B44',
    oceanBlue: '#0077B6',
    turquoise: '#00B4D8',
    aqua: '#90E0EF',
    sand: '#F5E8D3',
    sunset: '#FF9F43',
    pearl: '#FAFAFA',
    navy: '#071C2C',
  },
} as const;

export const DEMO_PASSWORD = 'Demo@123';
export const DEMO_ACCOUNTS = [
  { role: 'customer' as const, email: 'customer@demo.local', label: 'Khách du lịch' },
  { role: 'partner' as const, email: 'partner@demo.local', label: 'Đối tác' },
  { role: 'admin' as const, email: 'admin@demo.local', label: 'Quản trị viên' },
];

export const PROPERTY_TYPE_LABEL: Record<PropertyType, string> = {
  hotel: 'Khách sạn',
  homestay: 'Homestay',
  resort: 'Resort',
  villa: 'Villa',
  guesthouse: 'Nhà nghỉ',
  apartment: 'Căn hộ nghỉ dưỡng',
};

export const SERVICE_KIND_LABEL: Record<ServiceKind, string> = {
  stay: 'Lưu trú',
  restaurant: 'Nhà hàng',
  tour: 'Tour & trải nghiệm',
};

export const BOOKING_STATUS_LABEL: Record<BookingStatus, string> = {
  Pending: 'Chờ xác nhận',
  Confirmed: 'Đã xác nhận',
  CheckedIn: 'Đã nhận phòng',
  CheckedOut: 'Đã trả phòng',
  Completed: 'Hoàn thành',
  Cancelled: 'Đã huỷ',
  Rejected: 'Bị từ chối',
  NoShow: 'Không đến',
};

export const BOOKING_STATUS_TONE: Record<BookingStatus, BadgeTone> = {
  Pending: 'warning',
  Confirmed: 'info',
  CheckedIn: 'primary',
  CheckedOut: 'teal',
  Completed: 'success',
  Cancelled: 'neutral',
  Rejected: 'danger',
  NoShow: 'danger',
};

export const PAYMENT_STATUS_LABEL: Record<PaymentStatus, string> = {
  Unpaid: 'Chưa thanh toán',
  PartiallyPaid: 'Thanh toán một phần',
  Paid: 'Đã thanh toán',
  RefundPending: 'Chờ hoàn tiền',
  Refunded: 'Đã hoàn tiền',
};

export const PAYMENT_STATUS_TONE: Record<PaymentStatus, BadgeTone> = {
  Unpaid: 'neutral',
  PartiallyPaid: 'warning',
  Paid: 'success',
  RefundPending: 'warning',
  Refunded: 'info',
};

export const PAYMENT_METHOD_LABEL: Record<PaymentMethod, string> = {
  pay_at_property: 'Thanh toán tại cơ sở',
  bank_transfer: 'Chuyển khoản ngân hàng (demo)',
  vietqr: 'VietQR (demo)',
  ewallet: 'Ví điện tử (demo)',
  card: 'Thẻ thanh toán (demo)',
};

export const CANCELLATION_LABEL: Record<CancellationPolicy, string> = {
  flexible: 'Linh hoạt',
  moderate: 'Vừa phải',
  strict: 'Nghiêm ngặt',
  non_refundable: 'Không hoàn tiền',
};

export const EXPERIENCE_CATEGORY_LABEL: Record<ExperienceCategory, string> = {
  swimming: 'Tắm biển',
  sunrise: 'Ngắm bình minh',
  fishing_village: 'Khám phá làng chài',
  fishing_with_locals: 'Đánh bắt cùng ngư dân',
  angling: 'Câu cá',
  seafood: 'Thưởng thức hải sản',
  camping: 'Camping',
  bbq: 'BBQ bãi biển',
  photography: 'Chụp ảnh',
  local_tour: 'Tour địa phương',
  vehicle_rental: 'Thuê xe',
  transfer: 'Đưa đón',
};

export const PARTNER_STATUS_LABEL: Record<PartnerStatus, string> = {
  pending: 'Chờ duyệt',
  approved: 'Đã duyệt',
  rejected: 'Từ chối',
  suspended: 'Tạm khoá',
};

export const MODERATION_LABEL: Record<ModerationStatus, string> = {
  draft: 'Nháp',
  pending: 'Chờ kiểm duyệt',
  approved: 'Đã duyệt',
  rejected: 'Từ chối',
  hidden: 'Đã ẩn',
};

export const ROOM_STATUS_LABEL: Record<RoomStatus, string> = {
  available: 'Sẵn sàng',
  occupied: 'Đang sử dụng',
  cleaning: 'Đang dọn',
  maintenance: 'Bảo trì',
  inactive: 'Ngừng sử dụng',
};

export type BadgeTone = 'neutral' | 'primary' | 'info' | 'success' | 'warning' | 'danger' | 'teal' | 'sand';

export const ROLE_LABEL: Record<RoleCode, string> = {
  guest: 'Khách vãng lai',
  customer: 'Khách hàng',
  partner: 'Đối tác',
  admin: 'Quản trị viên',
  staff: 'Nhân viên',
};

export const PERMISSIONS: { code: PermissionCode; name: string; group: string }[] = [
  { code: 'booking:create', name: 'Tạo booking', group: 'Booking' },
  { code: 'booking:view:own', name: 'Xem booking của mình', group: 'Booking' },
  { code: 'booking:manage:partner', name: 'Quản lý booking của đối tác', group: 'Booking' },
  { code: 'booking:manage:all', name: 'Quản lý toàn bộ booking', group: 'Booking' },
  { code: 'property:manage', name: 'Quản lý cơ sở lưu trú', group: 'Dịch vụ' },
  { code: 'restaurant:manage', name: 'Quản lý nhà hàng', group: 'Dịch vụ' },
  { code: 'tour:manage', name: 'Quản lý tour', group: 'Dịch vụ' },
  { code: 'promotion:manage', name: 'Quản lý khuyến mãi', group: 'Dịch vụ' },
  { code: 'review:create', name: 'Viết đánh giá', group: 'Đánh giá' },
  { code: 'review:reply', name: 'Phản hồi đánh giá', group: 'Đánh giá' },
  { code: 'review:moderate', name: 'Kiểm duyệt đánh giá', group: 'Đánh giá' },
  { code: 'user:manage', name: 'Quản lý người dùng', group: 'Hệ thống' },
  { code: 'partner:approve', name: 'Phê duyệt đối tác', group: 'Hệ thống' },
  { code: 'service:moderate', name: 'Kiểm duyệt dịch vụ', group: 'Hệ thống' },
  { code: 'finance:view:partner', name: 'Xem doanh thu đối tác', group: 'Tài chính' },
  { code: 'finance:manage', name: 'Quản lý tài chính', group: 'Tài chính' },
  { code: 'cms:manage', name: 'Quản lý CMS', group: 'Hệ thống' },
  { code: 'settings:manage', name: 'Cấu hình hệ thống', group: 'Hệ thống' },
  { code: 'audit:view', name: 'Xem nhật ký', group: 'Hệ thống' },
  { code: 'data:backup', name: 'Sao lưu / khôi phục', group: 'Hệ thống' },
];

export const ROLES: Role[] = [
  { id: 'guest', name: 'Khách vãng lai', description: 'Chưa đăng nhập', permissions: [] },
  {
    id: 'customer',
    name: 'Khách hàng',
    description: 'Khách du lịch đã đăng ký',
    permissions: ['booking:create', 'booking:view:own', 'review:create'],
  },
  {
    id: 'partner',
    name: 'Đối tác',
    description: 'Đơn vị cung cấp dịch vụ',
    permissions: [
      'booking:manage:partner',
      'property:manage',
      'restaurant:manage',
      'tour:manage',
      'promotion:manage',
      'review:reply',
      'finance:view:partner',
    ],
  },
  {
    id: 'staff',
    name: 'Nhân viên vận hành',
    description: 'Hỗ trợ vận hành nền tảng',
    permissions: ['booking:manage:all', 'service:moderate', 'review:moderate', 'audit:view'],
  },
  {
    id: 'admin',
    name: 'Quản trị viên',
    description: 'Toàn quyền nền tảng',
    permissions: PERMISSIONS.map((p) => p.code),
  },
];

export function roleHasPermission(role: RoleCode, perm: PermissionCode): boolean {
  return ROLES.find((r) => r.id === role)?.permissions.includes(perm) ?? false;
}
