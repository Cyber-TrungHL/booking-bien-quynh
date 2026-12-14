import type { PriceBreakdown } from '@/types/models';
import { formatPercent, formatVND } from '@/utils/format';
import { formatDate, weekdayShort } from '@/utils/date';
import { cn } from '@/utils/format';

/** Bảng chi tiết giá (snapshot) – dùng ở checkout, phiếu xác nhận, chi tiết đơn. */
export function PriceSummary({ price, paidAmount, compact, className }: { price: PriceBreakdown; paidAmount?: number; compact?: boolean; className?: string }) {
  const rows: [string, number, string?][] = [];
  if (price.roomSubtotal) rows.push(['Tiền phòng', price.roomSubtotal]);
  if (price.serviceSubtotal) rows.push(['Dịch vụ', price.serviceSubtotal]);
  if (price.addonSubtotal) rows.push(['Dịch vụ bổ sung', price.addonSubtotal]);
  if (price.surcharge) rows.push(['Phụ phí', price.surcharge]);
  if (price.discount) rows.push(['Giảm giá', -price.discount, 'text-emerald-600']);
  if (price.serviceFee) rows.push([`Phí dịch vụ (${formatPercent(price.serviceFeeRate, 1)})`, price.serviceFee]);
  if (price.tax) rows.push([`Thuế (${formatPercent(price.taxRate)})`, price.tax]);
  return (
    <div className={cn('space-y-2 text-sm', className)}>
      {!compact && price.nightly && price.nightly.length > 0 && (
        <details className="group rounded-xl bg-slate-50 px-3 py-2">
          <summary className="cursor-pointer text-xs font-semibold text-muted">Giá từng đêm ({price.nightly.length} đêm)</summary>
          <ul className="mt-2 space-y-1 text-xs">
            {price.nightly.map((n) => (
              <li key={n.date} className="flex justify-between gap-2">
                <span>
                  {weekdayShort(n.date)} {formatDate(n.date)} · <span className="text-muted">{n.label}</span>
                </span>
                <span className="tabular-nums">{formatVND(n.price)}</span>
              </li>
            ))}
          </ul>
        </details>
      )}
      {rows.map(([label, v, cls]) => (
        <div key={label} className="flex justify-between gap-3">
          <span className="text-muted">{label}</span>
          <span className={cn('font-medium tabular-nums', cls)}>{v < 0 ? `−${formatVND(-v)}` : formatVND(v)}</span>
        </div>
      ))}
      <div className="flex items-end justify-between gap-3 border-t border-dashed border-line pt-3">
        <span className="font-semibold text-ocean-deep">Tổng thanh toán</span>
        <span className="text-xl font-bold text-ocean-deep tabular-nums">{formatVND(price.total)}</span>
      </div>
      {paidAmount !== undefined && (
        <>
          <div className="flex justify-between gap-3 text-xs">
            <span className="text-muted">Đã thanh toán (mô phỏng)</span>
            <span className="font-semibold text-emerald-700 tabular-nums">{formatVND(paidAmount)}</span>
          </div>
          <div className="flex justify-between gap-3 text-xs">
            <span className="text-muted">Còn lại</span>
            <span className="font-semibold tabular-nums">{formatVND(Math.max(0, price.total - paidAmount))}</span>
          </div>
        </>
      )}
    </div>
  );
}
