import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { SessionUser } from '@/services/authService';
import { toActor } from '@/services/authService';
import type { PermissionCode } from '@/types/models';
import { roleHasPermission } from '@/constants/labels';

const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 ngày (mô phỏng)

interface AuthState {
  user: SessionUser | null;
  expiresAt: number | null;
  setUser: (u: SessionUser | null) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      expiresAt: null,
      setUser: (user) => set({ user, expiresAt: user ? Date.now() + SESSION_TTL_MS : null }),
      logout: () => set({ user: null, expiresAt: null }),
    }),
    {
      name: 'bq.session',
      onRehydrateStorage: () => (state) => {
        if (state?.expiresAt && state.expiresAt < Date.now()) state.logout();
      },
    },
  ),
);

export function useActor() {
  const user = useAuthStore((s) => s.user);
  return toActor(user);
}

export function useCan(perm: PermissionCode): boolean {
  const role = useAuthStore((s) => s.user?.role ?? 'guest');
  return roleHasPermission(role, perm);
}
