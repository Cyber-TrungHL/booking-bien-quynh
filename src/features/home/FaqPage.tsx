import { Link } from 'react-router-dom';
import { MessageCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PageHero } from '@/components/layout/PageHero';
import { usePageTitle } from '@/app/SeoManager';
import { FaqSection } from './sections/Community';

export default function FaqPage() {
  usePageTitle('Câu hỏi thường gặp');
  return (
    <>
      <PageHero eyebrow="FAQ" title="Câu hỏi thường gặp" description="Mọi điều bạn cần biết về đặt dịch vụ, thanh toán mô phỏng, huỷ đơn và trở thành đối tác." scene="beach" seed={12} />
      <div className="container-x max-w-3xl py-16">
        <FaqSection />
        <div className="mt-12 rounded-3xl bg-aqua/15 p-8 text-center">
          <p className="text-lg font-semibold text-ocean-deep">Chưa tìm thấy câu trả lời?</p>
          <Button asChild className="mt-4">
            <Link to="/contact">
              <MessageCircle /> Liên hệ với chúng tôi
            </Link>
          </Button>
        </div>
      </div>
    </>
  );
}
