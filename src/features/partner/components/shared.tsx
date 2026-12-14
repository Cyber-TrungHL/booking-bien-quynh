import type { ReactNode } from 'react';
import { NativeSelect } from '@/components/ui/form';
import { SceneImage } from '@/components/media/SceneImage';
import type { SceneKind } from '@/types/models';
import { cn } from '@/utils/format';
import { useAuthStore } from '@/stores/authStore';
import { useLive } from '@/hooks/useData';
import { db } from '@/database/db';
import { usePartnerId } from '../usePartnerData';

export const SCENES: { value: SceneKind; label: string }[] = [
  { value: 'sunrise', label: 'Bình minh' },
  { value: 'sunset', label: 'Hoàng hôn' },
  { value: 'beach', label: 'Bãi biển' },
  { value: 'village', label: 'Làng chài' },
  { value: 'boats', label: 'Thuyền' },
  { value: 'seafood', label: 'Hải sản' },
  { value: 'food', label: 'Món ăn' },
  { value: 'room', label: 'Phòng nghỉ' },
  { value: 'pool', label: 'Hồ bơi' },
  { value: 'villa', label: 'Villa' },
  { value: 'aerial', label: 'Toàn cảnh' },
  { value: 'night', label: 'Đêm biển' },
  { value: 'market', label: 'Chợ' },
  { value: 'camping', label: 'Cắm trại' },
  { value: 'lagoon', label: 'Đầm/biển lặng' },
];

/** Chọn ảnh minh hoạ (scene) có xem trước. */
export function ScenePicker({ value, onChange, seed = 1 }: { value: SceneKind; onChange: (s: SceneKind) => void; seed?: number }) {
  return (
    <div className="grid grid-cols-5 gap-2 sm:grid-cols-8">
      {SCENES.map((s) => (
        <button
          type="button"
          key={s.value}
          onClick={() => onChange(s.value)}
          title={s.label}
          aria-label={`Ảnh minh hoạ: ${s.label}`}
          aria-pressed={value === s.value}
          className={cn('overflow-hidden rounded-lg border-2 transition', value === s.value ? 'border-ocean ring-2 ring-ocean/30' : 'border-transparent opacity-80 hover:opacity-100')}
        >
          <SceneImage scene={s.value} seed={seed} className="aspect-[4/3] w-full" />
        </button>
      ))}
    </div>
  );
}

export function FormGrid({ children, cols = 2 }: { children: ReactNode; cols?: 1 | 2 | 3 }) {
  return <div className={cn('grid gap-4', cols === 2 && 'sm:grid-cols-2', cols === 3 && 'sm:grid-cols-3')}>{children}</div>;
}

/** Admin xem kênh đối tác: chọn đối tác để xem. */
export function AdminPartnerPicker() {
  const user = useAuthStore((s) => s.user);
  const pid = usePartnerId();
  const partners = useLive(() => db.partners.where('status').equals('approved').toArray(), []);
  if (user?.role !== 'admin') return null;
  return (
    <div className="mb-4 flex flex-wrap items-center gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm">
      <span className="font-semibold text-amber-900">Admin đang xem kênh đối tác:</span>
      <NativeSelect
        className="h-9 w-auto min-w-60"
        value={pid}
        aria-label="Chọn đối tác"
        onChange={(e) => {
          window.localStorage.setItem('bq.adminPartnerView', e.target.value);
          window.location.reload();
        }}
      >
        {(partners ?? []).map((p) => (
          <option key={p.id} value={p.id}>
            {p.businessName}
          </option>
        ))}
      </NativeSelect>
    </div>
  );
}

/** Thanh tiến trình nhỏ */
export function Bar({ value, max, className }: { value: number; max: number; className?: string }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  return (
    <div className={cn('h-2 w-full overflow-hidden rounded-full bg-slate-100', className)}>
      <div className="h-full rounded-full bg-gradient-to-r from-turquoise to-ocean" style={{ width: `${pct}%` }} />
    </div>
  );
}
