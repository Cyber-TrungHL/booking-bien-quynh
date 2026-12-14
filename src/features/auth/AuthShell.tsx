import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { SceneImage } from '@/components/media/SceneImage';
import { Logo } from '@/components/brand/Logo';
import type { SessionUser } from '@/services/authService';

export function homeFor(user: SessionUser): string {
  if (user.role === 'admin' || user.role === 'staff') return '/admin';
  if (user.role === 'partner') return '/partner';
  return '/account';
}

/** Chỉ chấp nhận đường dẫn nội bộ để tránh open-redirect. */
export function safeRedirect(raw: string | null): string | null {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//')) return null;
  return raw;
}

export function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="grid min-h-dvh pt-20 lg:grid-cols-2">
      <div className="relative hidden overflow-hidden lg:block">
        <SceneImage image={{ scene: 'sunrise', seed: 7, alt: 'Bình minh trên biển – ảnh minh hoạ' }} className="absolute inset-0 size-full" />
        <div className="absolute inset-0 bg-gradient-to-t from-ocean-deep/80 via-ocean-deep/20 to-transparent" />
        <div className="absolute inset-x-10 bottom-12 text-white">
          <p className="eyebrow text-aqua">Booking Biển Quỳnh</p>
          <p className="mt-3 font-serif text-4xl leading-tight">Một nơi đặt trọn chuyến đi biển của bạn.</p>
        </div>
      </div>
      <div className="flex items-center justify-center px-5 py-12">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md">
          <Link to="/" aria-label="Trang chủ" className="lg:hidden">
            <Logo />
          </Link>
          <h1 className="mt-6 font-serif text-3xl font-semibold text-ocean-deep">{title}</h1>
          <p className="mt-1 text-muted">{subtitle}</p>
          <div className="mt-8">{children}</div>
        </motion.div>
      </div>
    </div>
  );
}
