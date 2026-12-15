import { ExternalLink } from 'lucide-react';
import { PageHero } from '@/components/layout/PageHero';
import { PHOTOS, photoUrl } from '@/data/photos';
import { usePageTitle } from '@/app/SeoManager';

export default function CreditsPage() {
  usePageTitle('Nguồn ảnh');
  return (
    <>
      <PageHero
        eyebrow="Ghi công"
        title="Nguồn ảnh"
        description="Website thử nghiệm dùng ảnh chụp có giấy phép tự do từ Wikimedia Commons làm ảnh minh hoạ. Các ảnh này KHÔNG chụp tại biển Quỳnh – nơi chụp thực tế được ghi rõ bên dưới."
        scene="beach"
        seed={3}
      />
      <div className="container-x py-16">
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {PHOTOS.map((p) => (
            <li key={p.id} className="overflow-hidden rounded-3xl border border-line bg-white shadow-soft">
              <img src={photoUrl(p)} alt={p.place} loading="lazy" className="aspect-[4/3] w-full object-cover" style={p.position ? { objectPosition: p.position } : undefined} />
              <div className="space-y-1 p-5 text-sm">
                <p className="font-bold text-ocean-deep">{p.place}</p>
                <p className="text-muted">Tác giả: {p.author}</p>
                <p className="text-muted">
                  Giấy phép:{' '}
                  <a href={p.licenseUrl} target="_blank" rel="noreferrer" className="font-semibold text-ocean underline">
                    {p.license}
                  </a>
                </p>
                <a href={p.source} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-ocean hover:underline">
                  Xem ảnh gốc trên Wikimedia Commons <ExternalLink className="size-3.5" />
                </a>
              </div>
            </li>
          ))}
        </ul>
        <p className="mt-10 max-w-3xl text-sm text-muted">
          Ảnh được thu nhỏ về chiều rộng 1.280px, không chỉnh sửa nội dung. Ảnh theo giấy phép CC BY-SA được phân phối lại theo cùng giấy phép. Các hình còn lại trên website (phòng, hồ bơi, món ăn…) là hình minh hoạ vẽ bằng SVG. Quản trị viên và đối tác có thể thay bằng ảnh thật của cơ sở trong CMS và trang quản lý dịch vụ.
        </p>
      </div>
    </>
  );
}
