import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowLeft, Home } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { OceanWaves } from '@/components/animations/Effects';
import { usePageTitle } from '@/app/SeoManager';

export default function NotFoundPage() {
  usePageTitle('Không tìm thấy trang');
  const navigate = useNavigate();
  return (
    <section className="relative grid min-h-dvh place-items-center overflow-hidden bg-gradient-to-b from-ocean-deep to-ocean px-5 text-center text-white">
      <div>
        <motion.p
          initial={{ y: 40, opacity: 0 }}
          animate={{ y: [0, -12, 0], opacity: 1 }}
          transition={{ y: { duration: 4, repeat: Infinity, ease: 'easeInOut' }, opacity: { duration: 0.6 } }}
          className="font-serif text-[9rem] leading-none font-semibold text-aqua/90 md:text-[12rem]"
        >
          404
        </motion.p>
        <h1 className="mt-2 text-2xl font-bold">Trang này đã trôi ra khơi mất rồi</h1>
        <p className="mx-auto mt-2 max-w-md text-white/70">Đường dẫn không tồn tại hoặc đã được di chuyển. Hãy quay về bờ và khám phá tiếp nhé.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Button variant="glass" onClick={() => navigate(-1)}>
            <ArrowLeft /> Quay lại
          </Button>
          <Button variant="accent" asChild>
            <Link to="/">
              <Home /> Về trang chủ
            </Link>
          </Button>
        </div>
      </div>
      <OceanWaves className="absolute inset-x-0 bottom-0" />
    </section>
  );
}
