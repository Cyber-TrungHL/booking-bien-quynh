import { useState } from 'react';
import { toast } from 'sonner';
import type { ImageRef, SceneKind } from '@/types/models';
import { Field, Input, NativeSelect } from '@/components/ui/form';
import { SceneImage } from '@/components/media/SceneImage';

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
  { value: 'aerial', label: 'Nhìn từ trên cao' },
  { value: 'night', label: 'Đêm biển' },
  { value: 'market', label: 'Chợ cá' },
  { value: 'camping', label: 'Cắm trại' },
  { value: 'lagoon', label: 'Đầm / mặt nước' },
];

/** Chạy tác vụ async kèm toast + trạng thái loading. */
export function useRun() {
  const [busy, setBusy] = useState(false);
  const run = async (fn: () => Promise<unknown>, ok?: string): Promise<boolean> => {
    setBusy(true);
    try {
      await fn();
      if (ok) toast.success(ok);
      return true;
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Có lỗi xảy ra');
      return false;
    } finally {
      setBusy(false);
    }
  };
  return { busy, run };
}

/** Chọn ảnh minh hoạ (scene + seed) hoặc URL ảnh thật, có xem trước. */
export function ImagePicker({ value, onChange, label = 'Hình ảnh' }: { value: ImageRef; onChange: (v: ImageRef) => void; label?: string }) {
  return (
    <div className="grid gap-3 sm:grid-cols-[160px_1fr]">
      <SceneImage image={value} className="aspect-[4/3] rounded-xl" label />
      <div className="grid gap-2 sm:grid-cols-2">
        <Field label={`${label} – cảnh minh hoạ`}>
          {(id) => (
            <NativeSelect id={id} value={value.scene} onChange={(e) => onChange({ ...value, scene: e.target.value as SceneKind })}>
              {SCENES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </NativeSelect>
          )}
        </Field>
        <Field label="Biến thể (seed)">
          {(id) => <Input id={id} type="number" value={value.seed} onChange={(e) => onChange({ ...value, seed: Number(e.target.value) || 1 })} />}
        </Field>
        <Field label="URL ảnh thật (tuỳ chọn)" className="sm:col-span-2" hint="Để trống để dùng ảnh minh hoạ SVG.">
          {(id) => <Input id={id} value={value.url ?? ''} placeholder="https://…" onChange={(e) => onChange({ ...value, url: e.target.value.trim() || null })} />}
        </Field>
        <Field label="Mô tả ảnh (alt)" className="sm:col-span-2">
          {(id) => <Input id={id} value={value.alt} onChange={(e) => onChange({ ...value, alt: e.target.value })} />}
        </Field>
      </div>
    </div>
  );
}

export function pct(v: number) {
  return `${(v * 100).toFixed(1).replace('.', ',')}%`;
}
