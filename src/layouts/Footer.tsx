import { Link } from 'react-router-dom';
import { Mail, MapPin, Phone, Clock } from 'lucide-react';
import { Logo } from '@/components/brand/Logo';
import { OceanWaves } from '@/components/animations/Effects';
import { useCms, useSettings } from '@/hooks/useData';
import { useUiStore } from '@/stores/uiStore';

export function Footer() {
  const footer = useCms('footer');
  const contact = useCms('contact');
  const settings = useSettings();
  const motionPref = useUiStore((s) => s.motion);
  const setMotion = useUiStore((s) => s.setMotion);
  const cols = [
    { title: 'Khám phá', links: [['Giới thiệu biển Quỳnh', '/about'], ['Điểm đến', '/destinations'], ['Bản đồ khám phá', '/map'], ['Lập lịch trình', '/trip-planner']] },
    { title: 'Đặt dịch vụ', links: [['Lưu trú', '/stays'], ['Nhà hàng & hải sản', '/restaurants'], ['Trải nghiệm biển', '/experiences'], ['Tour du lịch', '/tours']] },
    { title: 'Hỗ trợ', links: [['Tra cứu đơn', '/booking/lookup'], ['Cẩm nang', '/blog'], ['Câu hỏi thường gặp', '/faq'], ['Liên hệ', '/contact'], ['Trở thành đối tác', '/register?type=partner'], ['Nguồn ảnh', '/credits']] },
  ];
  return (
    <footer className="relative mt-24 bg-navy pt-28 text-white">
      <div className="absolute inset-x-0 top-0 h-24 -translate-y-[98%] overflow-hidden" aria-hidden>
        <OceanWaves color="#071C2C" variant="tonal" className="h-full" />
      </div>
      <div className="container-x grid gap-12 pb-12 lg:grid-cols-[1.3fr_2fr]">
        <div>
          <Logo light />
          <p className="mt-5 max-w-sm text-sm leading-7 text-white/65">{footer.about}</p>
          <p className="mt-4 font-serif text-lg text-aqua italic">{settings.slogan}</p>
          <ul className="mt-6 space-y-2.5 text-sm text-white/75">
            <li className="flex gap-2.5"><Phone className="size-4 shrink-0 text-turquoise" /> {contact.hotline}</li>
            <li className="flex gap-2.5"><Mail className="size-4 shrink-0 text-turquoise" /> {contact.email}</li>
            <li className="flex gap-2.5"><MapPin className="size-4 shrink-0 text-turquoise" /> {contact.address}</li>
            <li className="flex gap-2.5"><Clock className="size-4 shrink-0 text-turquoise" /> {contact.workingHours}</li>
          </ul>
        </div>
        <div className="grid gap-8 sm:grid-cols-3">
          {cols.map((c) => (
            <div key={c.title}>
              <h3 className="text-sm font-bold tracking-wider text-white uppercase">{c.title}</h3>
              <ul className="mt-4 space-y-2.5">
                {c.links.map(([label, to]) => (
                  <li key={to}>
                    <Link to={to} className="text-sm text-white/65 transition hover:text-turquoise">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-x flex flex-col gap-3 py-6 text-xs text-white/50 md:flex-row md:items-center md:justify-between">
          <p>{footer.copyright}</p>
          <p className="max-w-2xl">{footer.disclaimer}</p>
          <label className="flex items-center gap-2">
            Hiệu ứng:
            <select
              value={motionPref}
              onChange={(e) => setMotion(e.target.value as typeof motionPref)}
              className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-white/80"
              aria-label="Tuỳ chọn hiệu ứng chuyển động"
            >
              <option value="auto" className="text-ink">Tự động</option>
              <option value="full" className="text-ink">Đầy đủ</option>
              <option value="reduced" className="text-ink">Giảm chuyển động</option>
            </select>
          </label>
        </div>
      </div>
    </footer>
  );
}
