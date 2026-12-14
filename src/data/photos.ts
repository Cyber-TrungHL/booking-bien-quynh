import type { SceneKind } from '@/types/models';

/**
 * Ảnh chụp thật dùng làm ẢNH MINH HOẠ (không phải ảnh tại biển Quỳnh).
 * Nguồn: Wikimedia Commons – giấy phép tự do, ghi công đầy đủ tại trang /credits.
 * Ảnh được thu nhỏ về chiều rộng 1280px, không chỉnh sửa nội dung.
 */
export interface StockPhoto {
  id: string;
  file: string;
  /** Nơi chụp thực tế – luôn hiển thị để không gây hiểu nhầm là biển Quỳnh */
  place: string;
  author: string;
  license: string;
  licenseUrl: string;
  source: string;
  /** Căn khung ảnh khi cắt (CSS object-position) */
  position?: string;
}

export const PHOTOS: StockPhoto[] = [
  {
    id: 'quy-nhon-boat',
    file: 'bien-quy-nhon-thuyen.jpg',
    place: 'Biển Quy Nhơn, Bình Định',
    author: 'Liv Doan',
    license: 'CC0 1.0',
    licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
    source: 'https://commons.wikimedia.org/wiki/File:Bi%E1%BB%83n_Quy_nh%C6%A1n.jpg',
    position: '40% 50%',
  },
  {
    id: 'nhon-ly-boats',
    file: 'nhon-ly-thuyen-ca.jpg',
    place: 'Nhơn Lý, Quy Nhơn, Bình Định',
    author: 'Pulencio from Tarlac, Philippines',
    license: 'CC BY 2.0',
    licenseUrl: 'https://creativecommons.org/licenses/by/2.0/',
    source: 'https://commons.wikimedia.org/wiki/File:Nhon_Ly,_Quy_Nhon,_Vietnam_(53001404016).jpg',
  },
  {
    id: 'ky-co-bay',
    file: 'ky-co-nhon-ly-vinh.jpg',
    place: 'Kỳ Co – Nhơn Lý, Bình Định',
    author: 'Boconganh Phan',
    license: 'Public domain',
    licenseUrl: 'https://commons.wikimedia.org/wiki/File:Ky_Co_-_Nhon_Ly_-_Quy_Nhon_-_Binh_Dinh_-_Viet_Nam.jpg',
    source: 'https://commons.wikimedia.org/wiki/File:Ky_Co_-_Nhon_Ly_-_Quy_Nhon_-_Binh_Dinh_-_Viet_Nam.jpg',
    position: '35% 40%',
  },
  {
    id: 'bai-xep',
    file: 'bai-xep-phu-yen.jpg',
    place: 'Bãi Xép, Phú Yên',
    author: 'Christophe95',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
    source: 'https://commons.wikimedia.org/wiki/File:B%C3%A3i_X%C3%A9p_1.jpg',
    position: '50% 45%',
  },
  {
    id: 'mui-ne-village',
    file: 'mui-ne-lang-chai.jpg',
    place: 'Làng chài Mũi Né, Bình Thuận',
    author: 'Erwin Verbruggen',
    license: 'CC BY-SA 2.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/2.0/',
    source: 'https://commons.wikimedia.org/wiki/File:Fishing_village_(14429136897).jpg',
  },
  {
    id: 'cua-lo-sunrise',
    file: 'cua-lo-binh-minh.jpg',
    place: 'Bình minh biển Cửa Lò, Nghệ An',
    author: 'Handyhuy',
    license: 'CC BY-SA 3.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0/',
    source: 'https://commons.wikimedia.org/wiki/File:Sun_rise_at_CuaLo.jpg',
  },
  {
    id: 'seafood-tanks',
    file: 'hai-san-tuoi.jpg',
    place: 'Hải sản tươi tại một nhà hàng ở Đà Nẵng',
    author: 'Jpatokal',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
    source: 'https://commons.wikimedia.org/wiki/File:Live_seafood_tanks_in_Danang.jpg',
  },
];

const byId = Object.fromEntries(PHOTOS.map((p) => [p.id, p])) as Record<string, StockPhoto>;

/** Cảnh nào dùng ảnh chụp nào; cảnh không có ảnh phù hợp (phòng, hồ bơi, món ăn, đêm…) giữ hình minh hoạ vẽ. */
const SCENE_PHOTOS: Partial<Record<SceneKind, string[]>> = {
  beach: ['quy-nhon-boat', 'bai-xep', 'ky-co-bay'],
  aerial: ['ky-co-bay', 'bai-xep'],
  lagoon: ['ky-co-bay', 'quy-nhon-boat'],
  boats: ['nhon-ly-boats', 'quy-nhon-boat'],
  village: ['mui-ne-village', 'nhon-ly-boats'],
  sunrise: ['cua-lo-sunrise'],
  market: ['seafood-tanks'],
  seafood: ['seafood-tanks'],
};

export function photoUrl(p: StockPhoto): string {
  return `${import.meta.env.BASE_URL}images/photos/${p.file}`;
}

export function photoFor(scene: SceneKind, seed: number): StockPhoto | null {
  const ids = SCENE_PHOTOS[scene];
  if (!ids?.length) return null;
  return byId[ids[Math.abs(seed) % ids.length]] ?? null;
}

export function photoById(id: string): StockPhoto {
  return byId[id];
}

export function photoCredit(p: StockPhoto): string {
  return `Ảnh minh hoạ – ${p.place}. Ảnh: ${p.author} (${p.license}), Wikimedia Commons`;
}
