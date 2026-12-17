import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { seedDatabase } from '@/database/seed';
import { createBookings, processPayment } from '@/services/bookingService';
import { GUEST_ACTOR } from '@/services/core';
import { useAuthStore } from '@/stores/authStore';
import { useBookingAccessStore } from '@/stores/bookingAccessStore';
import { addDays, todayISO } from '@/utils/date';
import type { PaymentScenario } from '@/types/cart';
import BookingSuccessPage from './BookingSuccessPage';

const guest = { fullName: 'Khách Vãng Lai', email: 'vanglai@demo.local', phone: '0987654321' };
let n = 0;

/** Tạo đơn khách vãng lai và thanh toán theo kịch bản; trả về mã nhóm. */
async function guestBooking(scenario: PaymentScenario) {
  const start = addDays(todayISO(), 80 + n * 3);
  n++;
  const r = await createBookings(
    {
      items: [{ id: `ci_${n}`, kind: 'stay', propertyId: 'prop_05', roomTypeId: 'rt_05_2', checkIn: start, checkOut: addDays(start, 1), rooms: 1, adults: 2, children: 0, addons: [] }],
      guest,
      paymentMethod: 'card',
      idempotencyKey: `ui-${scenario}-${n}`,
    },
    GUEST_ACTOR,
  );
  await processPayment(
    r.bookings.map((b) => b.id),
    'card',
    scenario,
    GUEST_ACTOR,
  );
  return { group: r.groupCode, code: r.bookings[0].code };
}

/** Mở trang kết quả như khi tải lại hoặc mở link trong tab mới: chỉ có URL, không có state điều hướng. */
function openLink(group: string) {
  return render(
    <MemoryRouter initialEntries={[`/booking/success?group=${group}`]}>
      <Routes>
        <Route path="/booking/success" element={<BookingSuccessPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

beforeAll(async () => {
  await seedDatabase(todayISO());
});

beforeEach(() => {
  useAuthStore.getState().logout();
  useBookingAccessStore.setState({ groups: {} });
});

describe('Trang kết quả mở lại từ dữ liệu đã lưu', () => {
  it.each([
    ['partial', /Đã đặt cọc thành công/, /Thanh toán phần còn lại/],
    ['pending', /Thanh toán đang chờ xử lý/, /Thanh toán lại/],
    ['failed', /Thanh toán thất bại/, /Thanh toán lại/],
  ] as const)('khách vãng lai mở lại đơn %s: hiển thị đúng trạng thái và hành động', async (scenario, heading, action) => {
    const { group } = await guestBooking(scenario);
    useBookingAccessStore.getState().grant(group);
    openLink(group);
    expect(await screen.findByRole('heading', { level: 1, name: heading })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: action })).toBeInTheDocument();
    // "Đã thanh toán/cọc" và "đối tác đã xác nhận" là hai thông tin riêng
    const status = screen.getByTestId('booking-status');
    expect(within(status).getByText('Xác nhận của đối tác')).toBeInTheDocument();
    expect(within(status).getByText('Đối tác chưa xác nhận đơn.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /In phiếu/ })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Lưu lại để mở lại đơn' })).toBeInTheDocument();
  });

  it('đơn hết hạn: không cho thanh toán, gợi ý đặt lại', async () => {
    const { group } = await guestBooking('expired');
    useBookingAccessStore.getState().grant(group);
    openLink(group);
    expect(await screen.findByRole('heading', { level: 1, name: /Phiên thanh toán đã hết hạn/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Thanh toán/ })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Đặt lại/ })).toBeInTheDocument();
  });

  it('chỉ có mã nhóm trong link thì không lộ thông tin khách; xác minh đúng email/SĐT mới mở được', async () => {
    const user = userEvent.setup();
    const { group, code } = await guestBooking('success');
    openLink(group);
    expect(await screen.findByRole('heading', { name: 'Xem lại đơn đặt' })).toBeInTheDocument();
    expect(screen.queryByText(new RegExp(guest.phone))).not.toBeInTheDocument();
    expect(screen.queryByText(code)).not.toBeInTheDocument();

    await user.type(screen.getByLabelText(/Email hoặc số điện thoại/), 'nguoi-khac@demo.local');
    await user.click(screen.getByRole('button', { name: /Tra cứu đơn/ }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/Không tìm thấy đơn/);

    await user.clear(screen.getByLabelText(/Email hoặc số điện thoại/));
    await user.type(screen.getByLabelText(/Email hoặc số điện thoại/), guest.phone);
    await user.click(screen.getByRole('button', { name: /Tra cứu đơn/ }));
    expect(await screen.findByRole('heading', { level: 1, name: /Đặt dịch vụ thành công/ })).toBeInTheDocument();
    await waitFor(() => expect(screen.getAllByText(code).length).toBeGreaterThan(0));
    expect(useBookingAccessStore.getState().groups[group]).toBeDefined();
  });
});
