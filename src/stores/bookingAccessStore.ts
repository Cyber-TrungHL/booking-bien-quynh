import { create } from 'zustand';
import { persist } from 'zustand/middleware';

const MAX_GROUPS = 50;

/**
 * Quyền xem đơn của khách vãng lai TRÊN TRÌNH DUYỆT NÀY.
 * Một mã nhóm được ghi nhận khi khách vừa đặt xong hoặc tra cứu đúng mã + email/SĐT.
 * Biết mã đơn thôi (vd. qua đường link) không đủ để xem thông tin khách.
 * Ở giai đoạn backend, cơ chế này thay bằng token truy cập do server cấp.
 */
interface BookingAccessState {
  groups: Record<string, number>;
  grant: (groupCode: string) => void;
  revoke: (groupCode: string) => void;
}

export const useBookingAccessStore = create<BookingAccessState>()(
  persist(
    (set) => ({
      groups: {},
      grant: (groupCode) =>
        set((s) => {
          const entries = Object.entries({ ...s.groups, [groupCode]: Date.now() })
            .sort((a, b) => b[1] - a[1])
            .slice(0, MAX_GROUPS);
          return { groups: Object.fromEntries(entries) };
        }),
      revoke: (groupCode) =>
        set((s) => {
          const next = { ...s.groups };
          delete next[groupCode];
          return { groups: next };
        }),
    }),
    { name: 'bq.bookingAccess' },
  ),
);
