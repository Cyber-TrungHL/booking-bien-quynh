import { useLive, useSettings } from '@/hooks/useData';
import { quoteCartItem, validateCartItem } from '@/services/bookingService';
import type { CartItem, CartQuote } from '@/types/cart';

export interface QuotedItem {
  item: CartItem;
  quote: CartQuote | null;
  error: string | null;
}

/** Báo giá + kiểm tra hợp lệ (ngày, sức chứa, tồn phòng) cho từng mục trong giỏ – cập nhật theo thời gian thực. */
export function useCartQuotes(items: CartItem[]) {
  const settings = useSettings();
  return useLive(async (): Promise<QuotedItem[]> => {
    const out: QuotedItem[] = [];
    for (const item of items) {
      let quote: CartQuote | null = null;
      let error: string | null = null;
      try {
        quote = await quoteCartItem(item, settings);
      } catch (e) {
        error = e instanceof Error ? e.message : String(e);
      }
      try {
        await validateCartItem(item);
      } catch (e) {
        error = e instanceof Error ? e.message : String(e);
      }
      out.push({ item, quote, error });
    }
    return out;
  }, [JSON.stringify(items), settings]);
}
