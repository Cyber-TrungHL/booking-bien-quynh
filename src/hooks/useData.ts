import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/database/db';
import { DEFAULT_CMS, DEFAULT_SETTINGS, type CmsKey, type CmsValue } from '@/data/defaults';
import type { SystemSetting } from '@/types/models';
import { useAuthStore } from '@/stores/authStore';

/**
 * Hook dữ liệu reactive: tự cập nhật khi IndexedDB thay đổi
 * (kể cả thay đổi từ phân hệ khác trong cùng trình duyệt / tab khác).
 */
export function useLive<T>(query: () => Promise<T> | T, deps: unknown[] = [], initial?: T): T | undefined {
  return useLiveQuery(query, deps, initial);
}

export function useSettings(): SystemSetting {
  return useLiveQuery(() => db.settings.get('system'), [], DEFAULT_SETTINGS) ?? DEFAULT_SETTINGS;
}

export function useCms<K extends CmsKey>(key: K): CmsValue<K> {
  const row = useLiveQuery(() => db.cms.get(key), [key]);
  return (row?.value as CmsValue<K>) ?? DEFAULT_CMS[key];
}

export function useFavorites() {
  const userId = useAuthStore((s) => s.user?.id);
  return (
    useLiveQuery(() => (userId ? db.favorites.where('userId').equals(userId).toArray() : []), [userId]) ?? []
  );
}

export function useNotifications(audience: 'customer' | 'partner' | 'admin') {
  const user = useAuthStore((s) => s.user);
  return (
    useLiveQuery(async () => {
      if (!user) return [];
      const all = await db.notifications.where('audience').equals(audience).toArray();
      return all
        .filter((n) => (audience === 'partner' ? n.partnerId === user.partnerId : audience === 'customer' ? n.userId === user.id : true))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    }, [user?.id, audience]) ?? []
  );
}
