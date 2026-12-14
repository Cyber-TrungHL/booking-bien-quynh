import type { Destination } from '@/types/models';

export const DESTINATION_CATEGORY_LABEL: Record<Destination['category'], string> = {
  beach: 'Bãi biển',
  village: 'Làng chài',
  culture: 'Văn hoá',
  food: 'Ẩm thực',
  nature: 'Thiên nhiên',
  viewpoint: 'Điểm ngắm cảnh',
};

/** Khoảng cách xấp xỉ (km) giữa hai toạ độ – dùng cho gợi ý "gần đây" trên dữ liệu demo. */
export function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
