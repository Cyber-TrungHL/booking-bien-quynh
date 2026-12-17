import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { CartItem } from '@/types/cart';
import { uid } from '@/utils/id';

type NewCartItem = CartItem extends infer T ? (T extends CartItem ? Omit<T, 'id'> : never) : never;

interface CartState {
  items: CartItem[];
  /** Mục đang thanh toán ngay (Đặt ngay) – nếu có thì checkout chỉ xử lý mục này */
  directItem: CartItem | null;
  lastAddedAt: number;
  add: (item: NewCartItem) => CartItem;
  update: (id: string, patch: Partial<CartItem>) => void;
  remove: (id: string) => void;
  clear: () => void;
  setDirect: (item: NewCartItem | null) => void;
  /** Thay mục đang thanh toán ngay (giữ nguyên id) sau khi khách chỉnh sửa */
  replaceDirect: (item: CartItem) => void;
}

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      directItem: null,
      lastAddedAt: 0,
      add: (item) => {
        const full = { ...item, id: uid('ci') } as CartItem;
        set((s) => ({ items: [...s.items, full], lastAddedAt: Date.now() }));
        return full;
      },
      update: (id, patch) => set((s) => ({ items: s.items.map((i) => (i.id === id ? ({ ...i, ...patch } as CartItem) : i)) })),
      remove: (id) => set((s) => ({ items: s.items.filter((i) => i.id !== id) })),
      clear: () => set({ items: [], directItem: null }),
      setDirect: (item) => set({ directItem: item ? ({ ...item, id: uid('ci') } as CartItem) : null }),
      replaceDirect: (item) => set((s) => (s.directItem?.id === item.id ? { directItem: item } : s)),
    }),
    { name: 'bq.cart' },
  ),
);
