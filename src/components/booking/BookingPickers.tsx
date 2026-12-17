import type { TourSchedule } from '@/types/models';
import { formatDate, weekdayShort } from '@/utils/date';
import { cn } from '@/utils/format';

/** Lưới chọn lịch khởi hành tour – dùng ở trang chi tiết tour và khi sửa mục tour trong giỏ. */
export function TourScheduleOptions({
  schedules,
  value,
  onChange,
  isPast,
  disabled,
  className,
}: {
  schedules: { schedule: TourSchedule; remaining: number }[];
  value: string | null;
  onChange: (scheduleId: string) => void;
  isPast: (date: string, time: string) => boolean;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <div className={cn('grid grid-cols-2 gap-2 sm:grid-cols-4', className)} role="radiogroup" aria-label="Lịch khởi hành">
      {schedules.map(({ schedule: s, remaining }) => {
        const past = isPast(s.date, s.startTime);
        const full = remaining < 1;
        const active = value === s.id;
        return (
          <button
            key={s.id}
            type="button"
            role="radio"
            aria-checked={active}
            disabled={past || full || disabled}
            onClick={() => onChange(s.id)}
            className={cn(
              'rounded-2xl border p-3 text-left text-sm transition',
              past || full ? 'cursor-not-allowed border-transparent bg-slate-100 text-slate-400' : active ? 'border-ocean bg-ocean text-white shadow-lift' : 'border-line bg-white hover:border-ocean',
            )}
          >
            <span className="block font-semibold">{weekdayShort(s.date)} {formatDate(s.date)}</span>
            <span className="block text-xs opacity-80">{s.startTime} · HDV {s.guideName}</span>
            <span className={cn('mt-1 block text-xs font-semibold', active ? 'text-white' : past || full ? '' : remaining <= 3 ? 'text-amber-600' : 'text-emerald-600')}>
              {past ? 'Đã qua giờ' : full ? 'Hết chỗ' : `Còn ${remaining} chỗ`}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export interface SlotOption {
  time: string;
  remaining: number;
  past: boolean;
}

/** Lưới chọn khung giờ nhà hàng – dùng ở trang chi tiết nhà hàng và khi sửa mục đặt bàn trong giỏ. */
export function RestaurantSlotOptions({
  slots,
  value,
  onChange,
  disabled,
}: {
  slots: SlotOption[];
  value: string | null;
  onChange: (time: string) => void;
  disabled?: boolean;
}) {
  return (
    <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Khung giờ">
      {slots.map((s) => {
        const off = s.past || s.remaining < 1;
        return (
          <button
            key={s.time}
            type="button"
            role="radio"
            aria-checked={value === s.time}
            disabled={off || disabled}
            onClick={() => onChange(s.time)}
            className={cn(
              'rounded-xl border px-2 py-2 text-sm transition',
              off ? 'cursor-not-allowed border-transparent bg-slate-100 text-slate-400 line-through' : value === s.time ? 'border-ocean bg-ocean text-white' : 'border-line hover:border-ocean',
            )}
          >
            <span className="block font-semibold">{s.time}</span>
            <span className="block text-[10px] opacity-80">{s.past ? 'Đã qua' : s.remaining < 1 ? 'Kín chỗ' : `${s.remaining} chỗ`}</span>
          </button>
        );
      })}
    </div>
  );
}
