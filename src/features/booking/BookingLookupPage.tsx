import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Card } from '@/components/ui/primitives';
import { BookingLookupForm } from '@/components/booking/BookingLookupForm';
import { useBookingAccessStore } from '@/stores/bookingAccessStore';
import { useAuthStore } from '@/stores/authStore';
import { usePageTitle } from '@/app/SeoManager';

export default function BookingLookupPage() {
  usePageTitle('Tra cứu đơn');
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const grant = useBookingAccessStore((s) => s.grant);
  const user = useAuthStore((s) => s.user);

  return (
    <div className="container-x max-w-2xl pt-28 pb-20">
      <h1 className="font-serif text-4xl font-semibold text-ocean-deep">Tra cứu đơn</h1>
      <p className="mt-2 text-muted">Mở lại đơn đã đặt mà không cần tài khoản: nhập mã đơn kèm email hoặc số điện thoại bạn đã dùng khi đặt.</p>
      <Card className="mt-6 p-6">
        <BookingLookupForm
          defaultCode={params.get('code') ?? ''}
          onFound={(group) => {
            grant(group);
            navigate(`/booking/success?group=${encodeURIComponent(group)}`);
          }}
        />
      </Card>
      <p className="mt-4 text-sm text-muted">
        {user ? (
          <>
            Đơn bạn đặt khi đã đăng nhập nằm trong{' '}
            <Link to="/account/bookings" className="font-semibold text-ocean underline">
              Đơn của tôi
            </Link>
            . Đơn đặt khi chưa đăng nhập không tự chuyển vào tài khoản, kể cả khi trùng email.
          </>
        ) : (
          <>
            Đã đăng nhập khi đặt? Xem đơn trong{' '}
            <Link to="/login?redirect=/account/bookings" className="font-semibold text-ocean underline">
              Đơn của tôi
            </Link>
            .
          </>
        )}
      </p>
    </div>
  );
}
