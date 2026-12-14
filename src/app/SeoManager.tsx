import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useSettings } from '@/hooks/useData';

const ROUTE_TITLES: [RegExp, string][] = [
  [/^\/$/, ''],
  [/^\/about/, 'Giới thiệu biển Quỳnh'],
  [/^\/explore/, 'Khám phá'],
  [/^\/destinations/, 'Điểm đến'],
  [/^\/stays/, 'Lưu trú'],
  [/^\/restaurants/, 'Ẩm thực & nhà hàng'],
  [/^\/experiences/, 'Trải nghiệm biển'],
  [/^\/tours/, 'Tour du lịch'],
  [/^\/map/, 'Bản đồ khám phá'],
  [/^\/trip-planner/, 'Lập lịch trình'],
  [/^\/blog/, 'Cẩm nang du lịch'],
  [/^\/contact/, 'Liên hệ'],
  [/^\/faq/, 'Câu hỏi thường gặp'],
  [/^\/login/, 'Đăng nhập'],
  [/^\/register/, 'Đăng ký'],
  [/^\/favorites/, 'Yêu thích'],
  [/^\/cart/, 'Giỏ hàng'],
  [/^\/checkout/, 'Thanh toán'],
  [/^\/booking\/success/, 'Đặt dịch vụ thành công'],
  [/^\/account/, 'Tài khoản'],
  [/^\/partner/, 'Đối tác'],
  [/^\/admin/, 'Quản trị'],
];

function setMeta(selector: string, attr: 'content', value: string) {
  const el = document.head.querySelector(selector);
  if (el) el.setAttribute(attr, value);
}

/** Cập nhật title/description theo route và cấu hình SEO trong CMS. */
export function SeoManager() {
  const { pathname } = useLocation();
  const settings = useSettings();
  useEffect(() => {
    const t = ROUTE_TITLES.find(([re]) => re.test(pathname))?.[1];
    const title = t ? `${t} · ${settings.siteName}` : settings.seo.title;
    document.title = title;
    setMeta('meta[name="description"]', 'content', settings.seo.description);
    setMeta('meta[property="og:title"]', 'content', title);
    setMeta('meta[property="og:description"]', 'content', settings.seo.description);
    setMeta('meta[name="twitter:title"]', 'content', title);
  }, [pathname, settings]);
  return null;
}

/** Cho phép trang chi tiết đặt tiêu đề riêng. */
export function usePageTitle(title: string | undefined) {
  const settings = useSettings();
  useEffect(() => {
    if (title) document.title = `${title} · ${settings.siteName}`;
  }, [title, settings.siteName]);
}
