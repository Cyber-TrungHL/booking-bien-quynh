import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { AlertTriangle, ArrowRight, BedDouble, Pencil, Ticket, Trash2, UtensilsCrossed, ShoppingBag } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, EmptyState, Skeleton, Badge } from '@/components/ui/primitives';
import { CartItemEditor } from '@/components/booking/CartItemEditor';
import { useCartStore } from '@/stores/cartStore';
import { useCartQuotes } from './useCartQuotes';
import { formatDate } from '@/utils/date';
import { formatVND } from '@/utils/format';
import { SERVICE_KIND_LABEL } from '@/constants/labels';
import type { CartItem, CartQuote } from '@/types/cart';

/** Ngày/giờ sử dụng của một mục. Với tour, lấy ngày và giờ khởi hành thật từ báo giá (lịch khởi hành). */
export function itemDates(item: CartItem, quote?: CartQuote | null): string {
  if (item.kind === 'stay') return `${formatDate(item.checkIn)} → ${formatDate(item.checkOut)}`;
  if (item.kind === 'restaurant') return `${formatDate(item.date)} · ${item.time}`;
  return quote ? `Khởi hành ${formatDate(quote.startDate)} · ${quote.time}` : 'Lịch khởi hành không còn khả dụng';
}

export const KIND_ICON = { stay: BedDouble, restaurant: UtensilsCrossed, tour: Ticket };

export default function CartPage() {
  const items = useCartStore((s) => s.items);
  const remove = useCartStore((s) => s.remove);
  const update = useCartStore((s) => s.update);
  const quotes = useCartQuotes(items);
  const navigate = useNavigate();
  const [editingId, setEditingId] = useState<string | null>(null);
  const editing = items.find((i) => i.id === editingId) ?? null;
  const total = (quotes ?? []).reduce((s, q) => s + (q.quote?.breakdown.total ?? 0), 0);
  const hasError = (quotes ?? []).some((q) => q.error);

  return (
    <div className="container-x pt-28 pb-16">
      <h1 className="font-serif text-4xl font-semibold text-ocean-deep">Giỏ hàng</h1>
      <p className="mt-1 text-muted">Bạn có thể đặt nhiều dịch vụ (lưu trú, nhà hàng, tour) trong một lần thanh toán.</p>
      {items.length === 0 ? (
        <div className="mt-10">
          <EmptyState icon={<ShoppingBag className="size-6" />} title="Giỏ hàng đang trống" description="Khám phá nơi lưu trú, nhà hàng và trải nghiệm để bắt đầu chuyến đi." action={<Button asChild><Link to="/stays">Tìm nơi lưu trú</Link></Button>} />
        </div>
      ) : (
        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_360px]">
          <ul className="space-y-4">
            <AnimatePresence initial={false}>
              {items.map((item) => {
                const q = quotes?.find((x) => x.item.id === item.id);
                const Icon = KIND_ICON[item.kind];
                return (
                  <motion.li key={item.id} layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: -40, height: 0 }} transition={{ duration: 0.3 }}>
                    <Card className="flex gap-4 p-5" data-testid="cart-item">
                      <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-aqua/30 text-ocean">
                        <Icon className="size-5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        {!q ? (
                          <Skeleton className="h-12" />
                        ) : (
                          <>
                            <Badge tone="sand">{SERVICE_KIND_LABEL[item.kind]}</Badge>
                            <p className="mt-1.5 font-bold text-ocean-deep">{q.quote?.serviceName ?? 'Dịch vụ'}</p>
                            <p className="text-sm text-muted">
                              {q.quote?.title} · {q.quote?.subtitle}
                            </p>
                            <p className="text-sm font-medium text-ink/80">{itemDates(item, q.quote)}</p>
                            {q.error && (
                              <p role="alert" className="mt-2 flex items-start gap-1.5 text-sm font-medium text-red-600">
                                <AlertTriangle className="mt-0.5 size-4 shrink-0" /> <span>{q.error}</span>
                              </p>
                            )}
                          </>
                        )}
                      </div>
                      <div className="flex flex-col items-end justify-between gap-2">
                        <p className="font-bold text-ocean tabular-nums">{formatVND(q?.quote?.breakdown.total ?? 0)}</p>
                        <div className="flex gap-1">
                          <Button variant="ghost" size="icon-sm" onClick={() => setEditingId(item.id)} aria-label="Chỉnh sửa dịch vụ">
                            <Pencil />
                          </Button>
                          <Button variant="ghost" size="icon-sm" onClick={() => remove(item.id)} aria-label="Xoá khỏi giỏ">
                            <Trash2 />
                          </Button>
                        </div>
                      </div>
                    </Card>
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ul>
          <aside>
            <Card className="sticky top-24 p-5">
              <p className="text-sm text-muted">{items.length} dịch vụ</p>
              <p className="mt-2 flex items-end justify-between">
                <span className="font-semibold">Tạm tính</span>
                <span className="text-2xl font-bold text-ocean-deep tabular-nums">{formatVND(total)}</span>
              </p>
              <p className="mt-1 text-xs text-muted">Đã gồm phí dịch vụ & thuế theo cấu hình. Mã giảm giá áp dụng ở bước thanh toán.</p>
              {hasError && <p className="mt-3 text-sm text-red-600">Vui lòng sửa hoặc xoá các mục không hợp lệ trước khi thanh toán.</p>}
              <Button size="lg" className="mt-5 w-full" disabled={hasError || !quotes} onClick={() => navigate('/checkout')}>
                Tiến hành đặt <ArrowRight />
              </Button>
            </Card>
          </aside>
        </div>
      )}
      {editing && (
        <CartItemEditor
          key={editing.id}
          item={editing}
          items={items}
          currentTotal={quotes?.find((q) => q.item.id === editing.id)?.quote?.breakdown.total}
          onClose={() => setEditingId(null)}
          onSave={(next) => update(next.id, next)}
        />
      )}
    </div>
  );
}
