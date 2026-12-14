import { db } from '@/database/db';
import { useLive } from '@/hooks/useData';
import { minAvailable } from '@/services/inventoryService';
import type { CancellationPolicy, Property, PropertyType, RoomType } from '@/types/models';
import { matchText } from '@/utils/format';

export interface StayFilters {
  q: string;
  area: string;
  checkIn: string;
  checkOut: string;
  adults: number;
  children: number;
  rooms: number;
  priceMin: number;
  priceMax: number;
  types: PropertyType[];
  stars: number[];
  minRating: number;
  maxDistance: number;
  amenities: string[];
  policies: CancellationPolicy[];
  availableOnly: boolean;
  sort: 'relevance' | 'price_asc' | 'price_desc' | 'rating' | 'distance';
}

export const DEFAULT_FILTERS: StayFilters = {
  q: '',
  area: '',
  checkIn: '',
  checkOut: '',
  adults: 2,
  children: 0,
  rooms: 1,
  priceMin: 0,
  priceMax: 10_000_000,
  types: [],
  stars: [],
  minRating: 0,
  maxDistance: 2000,
  amenities: [],
  policies: [],
  availableOnly: false,
  sort: 'relevance',
};

export interface StayResult {
  p: Property;
  types: RoomType[];
  fromPrice: number;
  available?: number; // tổng phòng trống phù hợp sức chứa (khi có ngày)
  fits: boolean;
}

/** Tìm kiếm + lọc + sắp xếp cơ sở lưu trú, tính tồn phòng theo ngày đã chọn. */
export function useStaySearch(f: StayFilters) {
  return useLive(async (): Promise<StayResult[]> => {
    const [props, types] = await Promise.all([db.properties.toArray(), db.roomTypes.toArray()]);
    const hasDates = !!f.checkIn && !!f.checkOut && f.checkOut > f.checkIn;
    const out: StayResult[] = [];
    for (const p of props) {
      if (p.status !== 'active' || p.moderation !== 'approved') continue;
      if (f.q && !matchText(`${p.name} ${p.area} ${p.shortDescription}`, f.q)) continue;
      if (f.area && p.area !== f.area) continue;
      if (f.types.length && !f.types.includes(p.type)) continue;
      if (f.stars.length && !f.stars.includes(p.stars)) continue;
      if (f.minRating && p.ratingAvg < f.minRating) continue;
      if (p.distanceToBeachM > f.maxDistance) continue;
      if (f.amenities.length && !f.amenities.every((a) => p.amenityCodes.includes(a))) continue;
      if (f.policies.length && !f.policies.includes(p.cancellationPolicy)) continue;
      const pts = types.filter((t) => t.propertyId === p.id && t.status === 'active');
      if (!pts.length) continue;
      const fromPrice = Math.min(...pts.map((t) => t.basePrice));
      if (fromPrice < f.priceMin || fromPrice > f.priceMax) continue;
      // Sức chứa: có loại phòng chứa được số khách / số phòng
      const perRoomAdults = Math.ceil(f.adults / Math.max(1, f.rooms));
      const perRoomChildren = Math.ceil(f.children / Math.max(1, f.rooms));
      const fitTypes = pts.filter((t) => t.maxAdults >= perRoomAdults && t.maxChildren >= perRoomChildren);
      let available: number | undefined;
      if (hasDates) {
        available = 0;
        for (const t of fitTypes) available += await minAvailable(t.id, f.checkIn, f.checkOut);
      }
      const fits = fitTypes.length > 0 && (available === undefined || available >= f.rooms);
      if (f.availableOnly && !fits) continue;
      out.push({ p, types: pts, fromPrice, available, fits });
    }
    const sorted = [...out];
    switch (f.sort) {
      case 'price_asc':
        sorted.sort((a, b) => a.fromPrice - b.fromPrice);
        break;
      case 'price_desc':
        sorted.sort((a, b) => b.fromPrice - a.fromPrice);
        break;
      case 'rating':
        sorted.sort((a, b) => b.p.ratingAvg - a.p.ratingAvg || b.p.ratingCount - a.p.ratingCount);
        break;
      case 'distance':
        sorted.sort((a, b) => a.p.distanceToBeachM - b.p.distanceToBeachM);
        break;
      default:
        sorted.sort((a, b) => Number(b.fits) - Number(a.fits) || Number(b.p.featured) - Number(a.p.featured) || b.p.ratingAvg - a.p.ratingAvg);
    }
    return sorted;
  }, [JSON.stringify(f)]);
}
