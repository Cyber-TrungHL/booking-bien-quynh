import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate, useOutlet } from 'react-router-dom';
import { AnimatePresence, motion, useAnimationControls } from 'motion/react';
import {
  CalendarCheck, Compass, Heart, Home, LayoutDashboard, LogIn, LogOut, Menu, ShieldCheck, ShoppingBag, User, BedDouble, Bell,
} from 'lucide-react';
import { Logo } from '@/components/brand/Logo';
import { Button } from '@/components/ui/button';
import { Drawer } from '@/components/ui/dialog';
import { Dropdown, DropdownContent, DropdownItem, DropdownSeparator, DropdownTrigger } from '@/components/ui/primitives';
import { SmoothScroll, useLenis } from '@/components/animations/SmoothScroll';
import { ScrollProgress } from '@/components/animations/Effects';
import { QuickContact } from '@/components/layout/QuickContact';
import { Footer } from './Footer';
import { useAuthStore } from '@/stores/authStore';
import { useCartStore } from '@/stores/cartStore';
import { useNotifications } from '@/hooks/useData';
import { useReducedMotion } from '@/hooks/useMotion';
import { cn, initials } from '@/utils/format';
import { ErrorBoundary } from '@/app/ErrorBoundary';
import { markNotificationsRead } from '@/services/core';
import { formatDateTime } from '@/utils/date';

export const NAV_LINKS = [
  { to: '/', label: 'Trang chủ', end: true },
  { to: '/explore', label: 'Khám phá' },
  { to: '/stays', label: 'Lưu trú' },
  { to: '/restaurants', label: 'Ẩm thực' },
  { to: '/experiences', label: 'Trải nghiệm' },
  { to: '/tours', label: 'Tour' },
  { to: '/blog', label: 'Cẩm nang' },
  { to: '/contact', label: 'Liên hệ' },
];

/** Trang có hero tối toàn màn hình => navbar trong suốt khi ở đầu trang. */
const DARK_HERO = [/^\/$/, /^\/about$/, /^\/explore$/];

/** Mục hiển thị trên thanh điều hướng desktop ("Liên hệ" nằm trong menu di động và footer). */
const DESKTOP_NAV = NAV_LINKS.filter((l) => l.to !== '/' && l.to !== '/contact');

function useScrolled(threshold = 40) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > threshold);
    fn();
    window.addEventListener('scroll', fn, { passive: true });
    return () => window.removeEventListener('scroll', fn);
  }, [threshold]);
  return scrolled;
}

function CartButton({ light }: { light: boolean }) {
  const count = useCartStore((s) => s.items.length);
  const lastAddedAt = useCartStore((s) => s.lastAddedAt);
  const controls = useAnimationControls();
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    void controls.start({ scale: [1, 1.35, 0.9, 1.1, 1], rotate: [0, -12, 10, -6, 0], transition: { duration: 0.7 } });
  }, [lastAddedAt, controls]);
  return (
    <Button asChild variant="ghost" size="icon" className={cn('relative', light && 'text-white hover:bg-white/10')}>
      <Link to="/cart" aria-label={`Giỏ hàng (${count})`} id="cart-target">
        <motion.span animate={controls} className="inline-flex">
          <ShoppingBag />
        </motion.span>
        {count > 0 && (
          <motion.span key={count} initial={{ scale: 0 }} animate={{ scale: 1 }} className="absolute top-1 right-1 grid min-w-[18px] place-items-center rounded-full bg-sunset px-1 text-[10px] font-bold text-navy">
            {count}
          </motion.span>
        )}
      </Link>
    </Button>
  );
}

function CustomerBell({ light }: { light: boolean }) {
  const list = useNotifications('customer');
  const navigate = useNavigate();
  const unread = list.filter((n) => !n.read);
  return (
    <Dropdown>
      <DropdownTrigger asChild>
        <Button variant="ghost" size="icon" className={cn('relative hidden sm:inline-flex', light && 'text-white hover:bg-white/10')} aria-label={`Thông báo (${unread.length})`}>
          <Bell />
          {unread.length > 0 && <span className="absolute top-2 right-2 size-2 rounded-full bg-sunset" />}
        </Button>
      </DropdownTrigger>
      <DropdownContent>
        <div className="flex w-80 items-center justify-between px-3 py-2">
          <span className="text-sm font-bold text-ocean-deep">Trung tâm thông báo</span>
          {unread.length > 0 && (
            <button className="text-xs font-semibold text-ocean" onClick={() => markNotificationsRead(unread.map((n) => n.id))}>
              Đã đọc tất cả
            </button>
          )}
        </div>
        <div className="max-h-96 overflow-y-auto" data-lenis-prevent>
          {list.length === 0 && <p className="px-3 py-6 text-center text-sm text-muted">Chưa có thông báo</p>}
          {list.slice(0, 12).map((n) => (
            <DropdownItem
              key={n.id}
              onSelect={() => {
                void markNotificationsRead([n.id]);
                if (n.link) navigate(n.link);
              }}
            >
              <div className="min-w-0">
                <p className={cn('truncate text-sm', !n.read && 'font-semibold')}>{n.title}</p>
                <p className="truncate text-xs text-muted">{n.message}</p>
                <p className="text-[11px] text-muted/70">{formatDateTime(n.createdAt)}</p>
              </div>
            </DropdownItem>
          ))}
        </div>
      </DropdownContent>
    </Dropdown>
  );
}

function UserMenu({ light }: { light: boolean }) {
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const navigate = useNavigate();
  if (!user)
    return (
      <Button asChild variant={light ? 'glass' : 'primary'} size="sm" className="hidden sm:inline-flex">
        <Link to="/login">
          <LogIn /> Đăng nhập
        </Link>
      </Button>
    );
  return (
    <Dropdown>
      <DropdownTrigger asChild>
        <button className="grid size-10 place-items-center rounded-full bg-gradient-to-br from-turquoise to-ocean text-xs font-bold text-white ring-2 ring-white/40" aria-label="Menu tài khoản">
          {initials(user.fullName)}
        </button>
      </DropdownTrigger>
      <DropdownContent>
        <div className="px-3 py-2">
          <p className="text-sm font-bold text-ocean-deep">{user.fullName}</p>
          <p className="text-xs text-muted">{user.email}</p>
        </div>
        <DropdownSeparator />
        {user.role === 'customer' && (
          <>
            <DropdownItem onSelect={() => navigate('/account')}>
              <User /> Tài khoản của tôi
            </DropdownItem>
            <DropdownItem onSelect={() => navigate('/account/bookings')}>
              <CalendarCheck /> Đơn đặt của tôi
            </DropdownItem>
            <DropdownItem onSelect={() => navigate('/favorites')}>
              <Heart /> Yêu thích
            </DropdownItem>
          </>
        )}
        {user.role === 'partner' && (
          <DropdownItem onSelect={() => navigate('/partner')}>
            <LayoutDashboard /> Trang đối tác
          </DropdownItem>
        )}
        {(user.role === 'admin' || user.role === 'staff') && (
          <>
            <DropdownItem onSelect={() => navigate('/admin')}>
              <ShieldCheck /> Trang quản trị
            </DropdownItem>
            {user.role === 'admin' && (
              <DropdownItem onSelect={() => navigate('/partner')}>
                <LayoutDashboard /> Trang đối tác (xem thử)
              </DropdownItem>
            )}
          </>
        )}
        <DropdownSeparator />
        <DropdownItem
          danger
          onSelect={() => {
            logout();
            navigate('/');
          }}
        >
          <LogOut /> Đăng xuất
        </DropdownItem>
      </DropdownContent>
    </Dropdown>
  );
}

function Navbar() {
  const { pathname } = useLocation();
  const scrolled = useScrolled();
  const [open, setOpen] = useState(false);
  const user = useAuthStore((s) => s.user);
  const darkHero = DARK_HERO.some((r) => r.test(pathname));
  const light = darkHero && !scrolled;
  return (
    <header
      className={cn(
        'fixed inset-x-0 top-0 z-50 transition-[background-color,box-shadow,height,backdrop-filter] duration-500',
        light ? 'bg-transparent' : 'glass-light shadow-[0_8px_30px_-18px_rgb(3_43_68/0.25)]',
      )}
    >
      <div className={cn('container-x flex items-center gap-4 transition-[height] duration-500', scrolled ? 'h-16' : 'h-20')}>
        <Link to="/" aria-label="BOOKING BIỂN QUỲNH – Trang chủ" className="shrink-0">
          <Logo light={light} className="[&_span>span:first-child]:text-[13px] sm:[&_span>span:first-child]:text-[15px]" />
        </Link>
        <nav className="mx-auto hidden xl:block" aria-label="Điều hướng chính">
          <ul className="flex items-center gap-0.5 2xl:gap-1">
            {DESKTOP_NAV.map((l) => (
              <li key={l.to}>
                <NavLink
                  to={l.to}
                  end={l.end}
                  className={({ isActive }) =>
                    cn(
                      'relative rounded-full px-3 py-2 text-[14px] font-semibold whitespace-nowrap transition-colors 2xl:px-3.5',
                      light ? 'text-white/85 hover:text-white' : 'text-ink/75 hover:text-ocean',
                      isActive && (light ? 'text-white' : 'text-ocean'),
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      {l.label}
                      {isActive && <motion.span layoutId="nav-underline" className={cn('absolute inset-x-3 -bottom-0.5 h-0.5 rounded-full', light ? 'bg-white' : 'bg-ocean')} />}
                    </>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className="ml-auto flex items-center gap-1 xl:ml-0">
          <Button asChild variant="ghost" size="icon" className={cn('hidden sm:inline-flex', light && 'text-white hover:bg-white/10')}>
            <Link to="/favorites" aria-label="Yêu thích">
              <Heart />
            </Link>
          </Button>
          {user?.role === 'customer' && <CustomerBell light={light} />}
          <CartButton light={light} />
          <UserMenu light={light} />
          <Link
            to="/stays"
            className={cn(
              'ml-2 hidden h-10 items-center rounded-full px-5 text-sm font-semibold whitespace-nowrap transition-colors lg:inline-flex',
              light ? 'bg-ivory text-abyss hover:bg-dawn' : 'bg-abyss text-ivory hover:bg-lagoon',
            )}
          >
            Đặt lịch ngay
          </Link>
          <Button variant="ghost" size="icon" className={cn('xl:hidden', light && 'text-white hover:bg-white/10')} onClick={() => setOpen(true)} aria-label="Mở menu">
            <Menu />
          </Button>
        </div>
      </div>
      <Drawer open={open} onOpenChange={setOpen} title="Menu" side="right">
        <nav aria-label="Menu di động">
          <ul className="space-y-1">
            {[...NAV_LINKS, { to: '/map', label: 'Bản đồ khám phá' }, { to: '/trip-planner', label: 'Lập lịch trình' }, { to: '/about', label: 'Giới thiệu biển Quỳnh' }, { to: '/booking/lookup', label: 'Tra cứu đơn' }, { to: '/faq', label: 'FAQ' }].map((l) => (
              <li key={l.to}>
                <NavLink
                  to={l.to}
                  end={'end' in l ? l.end : false}
                  onClick={() => setOpen(false)}
                  className={({ isActive }) => cn('block rounded-xl px-4 py-3 text-base font-medium', isActive ? 'bg-aqua/25 text-ocean-deep' : 'text-ink/80 hover:bg-slate-50')}
                >
                  {l.label}
                </NavLink>
              </li>
            ))}
          </ul>
          {!user && (
            <Button asChild className="mt-6 w-full" onClick={() => setOpen(false)}>
              <Link to="/login">Đăng nhập / Đăng ký</Link>
            </Button>
          )}
        </nav>
      </Drawer>
    </header>
  );
}

function BottomNav() {
  const user = useAuthStore((s) => s.user);
  const items = [
    { to: '/', label: 'Trang chủ', icon: Home, end: true },
    { to: '/explore', label: 'Khám phá', icon: Compass },
    { to: '/stays', label: 'Lưu trú', icon: BedDouble },
    { to: '/favorites', label: 'Yêu thích', icon: Heart },
    { to: user ? (user.role === 'partner' ? '/partner' : user.role === 'customer' ? '/account' : '/admin') : '/login', label: user ? 'Tài khoản' : 'Đăng nhập', icon: User },
  ];
  return (
    <nav className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/92 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden" aria-label="Điều hướng nhanh">
      <ul className="grid grid-cols-5">
        {items.map((it) => (
          <li key={it.label}>
            <NavLink to={it.to} end={it.end} className={({ isActive }) => cn('flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-medium', isActive ? 'text-ocean' : 'text-muted')}>
              {({ isActive }) => (
                <>
                  <span className="relative">
                    <it.icon className="size-[22px]" strokeWidth={isActive ? 2.4 : 1.8} />
                    {isActive && <motion.span layoutId="bottom-dot" className="absolute -bottom-1.5 left-1/2 size-1 -translate-x-1/2 rounded-full bg-ocean" />}
                  </span>
                  {it.label}
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Lớp sóng biển quét qua khi chuyển giữa các trang chính. */
function WaveTransition({ trigger }: { trigger: string }) {
  const reduced = useReducedMotion();
  const [key, setKey] = useState<string | null>(null);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (!reduced) setKey(trigger);
  }, [trigger, reduced]);
  return (
    <AnimatePresence>
      {key && (
        <motion.div
          key={key}
          className="pointer-events-none fixed inset-0 z-[58]"
          initial={{ y: '100%' }}
          animate={{ y: ['100%', '0%', '-100%'] }}
          transition={{ duration: 1.05, times: [0, 0.45, 1], ease: [0.76, 0, 0.24, 1] }}
          onAnimationComplete={() => setKey(null)}
          aria-hidden
        >
          <svg viewBox="0 0 100 10" preserveAspectRatio="none" className="absolute -top-[6vh] h-[6.1vh] w-full">
            <path d="M0 10 Q 12.5 0 25 6 T 50 6 T 75 6 T 100 4 V10 Z" fill="#0077B6" />
          </svg>
          <div className="h-full w-full bg-gradient-to-b from-ocean via-ocean-deep to-navy" />
          <svg viewBox="0 0 100 10" preserveAspectRatio="none" className="absolute -bottom-[6vh] h-[6.1vh] w-full rotate-180">
            <path d="M0 10 Q 12.5 0 25 6 T 50 6 T 75 6 T 100 4 V10 Z" fill="#071C2C" />
          </svg>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function ScrollToTop() {
  const { pathname } = useLocation();
  const lenis = useLenis();
  useEffect(() => {
    if (lenis) lenis.scrollTo(0, { immediate: true });
    else window.scrollTo(0, 0);
  }, [pathname, lenis]);
  return null;
}

export function PublicLayout() {
  const loc = useLocation();
  const outlet = useOutlet();
  const reduced = useReducedMotion();
  // Sóng chỉ áp dụng khi đổi "khu vực" chính (vd: / → /stays), không áp dụng khi đổi bộ lọc/chi tiết
  const section = '/' + (loc.pathname.split('/')[1] ?? '');
  const waveSections = ['/', '/about', '/explore', '/stays', '/restaurants', '/experiences', '/tours', '/blog'];
  return (
    <SmoothScroll>
      <ScrollToTop />
      <ScrollProgress />
      <a href="#main" className="sr-only z-[100] rounded-full bg-white px-4 py-2 focus:not-sr-only focus:fixed focus:top-3 focus:left-3">
        Bỏ qua tới nội dung chính
      </a>
      <Navbar />
      <WaveTransition trigger={waveSections.includes(section) ? section : 'other'} />
      <main id="main" className="min-h-dvh pb-20 md:pb-0">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={loc.pathname}
            initial={reduced ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? undefined : { opacity: 0, y: -8 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          >
            <ErrorBoundary>{outlet}</ErrorBoundary>
          </motion.div>
        </AnimatePresence>
      </main>
      <Footer />
      <QuickContact />
      <BottomNav />
    </SmoothScroll>
  );
}
