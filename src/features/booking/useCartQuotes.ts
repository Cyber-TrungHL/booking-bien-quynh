import { useLive, useSettings } from '@/hooks/useData';
import { quoteCartItem, validateCartItem } from '@/services/bookingService';
import { cartCapacityIssues } from '@/services/inventoryService';
import type { CartItem, CartQuote } from '@/types/cart';

export interface QuotedItem {
  item: CartItem;
  quote: CartQuote | null;
  error: string | null;
}

/**
 * Báo giá + kiểm tra hợp lệ (ngày, sức chứa, tồn phòng) cho từng mục trong giỏ – cập nhật theo thời gian thực.
 * Ngoài lỗi riêng của từng mục, còn báo khi TỔNG nhu cầu của nhiều mục vượt chỗ trống
 * (cùng loại phòng trùng đêm, cùng lịch khởi hành, cùng khung giờ nhà hàng).
 */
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
    for (const issue of await cartCapacityIssues(items)) {
      for (const q of out) if (!q.error && issue.itemIds.includes(q.item.id)) q.error = issue.message;
    }
    return out;
  }, [JSON.stringify(items), settings]);
}
