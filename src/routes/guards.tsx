import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuthStore } from '@/stores/authStore';
import { roleHasPermission } from '@/constants/labels';
import type { PermissionCode, RoleCode } from '@/types/models';
import { Button } from '@/components/ui/button';
import { Link } from 'react-router-dom';
import { useLive } from '@/hooks/useData';
import { db } from '@/database/db';

/** Protected Route: yêu cầu đăng nhập. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const user = useAuthStore((s) => s.user);
  const loc = useLocation();
  if (!user) return <Navigate to={`/login?redirect=${encodeURIComponent(loc.pathname + loc.search)}`} replace />;
  return <>{children}</>;
}

/** Role-based Route: chỉ các vai trò được phép. */
export function RequireRole({ roles, children }: { roles: RoleCode[]; children: ReactNode }) {
  const user = useAuthStore((s) => s.user);
  const loc = useLocation();
  if (!user) return <Navigate to={`/login?redirect=${encodeURIComponent(loc.pathname)}`} replace />;
  if (!roles.includes(user.role)) return <Forbidden />;
  return <>{children}</>;
}

/** Partner Guard: đối tác phải được phê duyệt mới dùng được các chức năng quản lý. */
export function RequireApprovedPartner({ children }: { children: ReactNode }) {
  const user = useAuthStore((s) => s.user);
  const partner = useLive(() => (user?.partnerId ? db.partners.get(user.partnerId) : undefined), [user?.partnerId]);
  if (user?.role === 'admin') return <>{children}</>;
  if (partner === undefined) return null;
  if (partner.status !== 'approved')
    return (
      <div className="mx-auto max-w-lg rounded-3xl border border-amber-200 bg-amber-50 p-8 text-center">
        <ShieldAlert className="mx-auto size-10 text-amber-600" />
        <h2 className="mt-3 text-lg font-bold text-ocean-deep">Hồ sơ đối tác {partner.status === 'pending' ? 'đang chờ phê duyệt' : partner.status === 'rejected' ? 'đã bị từ chối' : 'đang bị tạm khoá'}</h2>
        <p className="mt-2 text-sm text-muted">
          {partner.status === 'pending'
            ? 'Quản trị viên sẽ xem xét hồ sơ của bạn. Bạn có thể đăng nhập bằng tài khoản admin@demo.local để phê duyệt (demo).'
            : partner.rejectReason ?? 'Vui lòng liên hệ quản trị viên.'}
        </p>
      </div>
    );
  return <>{children}</>;
}

/** Permission Guard: ẩn/hiện phần tử theo quyền. */
export function Can({ perm, children, fallback = null }: { perm: PermissionCode; children: ReactNode; fallback?: ReactNode }) {
  const role = useAuthStore((s) => s.user?.role ?? 'guest');
  return <>{roleHasPermission(role, perm) ? children : fallback}</>;
}

export function Forbidden() {
  return (
    <div className="grid min-h-[60vh] place-items-center p-6 text-center">
      <div className="max-w-md">
        <ShieldAlert className="mx-auto size-12 text-red-500" />
        <h1 className="mt-4 text-2xl font-bold text-ocean-deep">403 – Không có quyền truy cập</h1>
        <p className="mt-2 text-sm text-muted">Tài khoản của bạn không có quyền vào khu vực này. Hãy đăng nhập bằng tài khoản phù hợp.</p>
        <div className="mt-6 flex justify-center gap-2">
          <Button asChild variant="outline">
            <Link to="/">Trang chủ</Link>
          </Button>
          <Button asChild>
            <Link to="/login">Đăng nhập tài khoản khác</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
