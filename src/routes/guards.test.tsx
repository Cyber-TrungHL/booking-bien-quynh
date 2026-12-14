import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { Can, RequireAuth, RequireRole } from './guards';
import { useAuthStore } from '@/stores/authStore';
import type { SessionUser } from '@/services/authService';

const user = (role: SessionUser['role']): SessionUser => ({ id: `u_${role}`, email: `${role}@demo.local`, fullName: role, role, partnerId: role === 'partner' ? 'p_01' : null, phone: '0900000000', avatarSeed: 1 });

function renderAt(path: string, element: React.ReactNode) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/login" element={<p>LOGIN PAGE</p>} />
        <Route path="*" element={element} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('route guards', () => {
  beforeEach(() => useAuthStore.getState().logout());

  it('RequireAuth chuyển khách chưa đăng nhập về /login', () => {
    renderAt('/account', <RequireAuth><p>SECRET</p></RequireAuth>);
    expect(screen.getByText('LOGIN PAGE')).toBeInTheDocument();
    expect(screen.queryByText('SECRET')).not.toBeInTheDocument();
  });

  it('RequireAuth cho phép người đã đăng nhập', () => {
    useAuthStore.getState().setUser(user('customer'));
    renderAt('/account', <RequireAuth><p>SECRET</p></RequireAuth>);
    expect(screen.getByText('SECRET')).toBeInTheDocument();
  });

  it('RequireRole chặn khách hàng vào khu vực admin (403)', () => {
    useAuthStore.getState().setUser(user('customer'));
    renderAt('/admin', <RequireRole roles={['admin', 'staff']}><p>ADMIN</p></RequireRole>);
    expect(screen.getByText(/403/)).toBeInTheDocument();
    expect(screen.queryByText('ADMIN')).not.toBeInTheDocument();
  });

  it('RequireRole cho phép admin', () => {
    useAuthStore.getState().setUser(user('admin'));
    renderAt('/admin', <RequireRole roles={['admin']}><p>ADMIN</p></RequireRole>);
    expect(screen.getByText('ADMIN')).toBeInTheDocument();
  });

  it('Can ẩn phần tử khi thiếu quyền', () => {
    useAuthStore.getState().setUser(user('customer'));
    renderAt('/', <Can perm="booking:manage:all" fallback={<p>NO</p>}><p>YES</p></Can>);
    expect(screen.getByText('NO')).toBeInTheDocument();
  });
});
