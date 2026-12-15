import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  BarChart3, Bell, BedDouble, Building2, CalendarDays, ClipboardList, CreditCard, FileClock, Globe, HandCoins, Home, LayoutDashboard,
  LogOut, Menu, MessageSquareQuote, Percent, Receipt, Settings, ShieldCheck, Store, Tags, Ticket, UtensilsCrossed, Users, Wallet, Layers,
} from 'lucide-react';
import { Logo } from '@/components/brand/Logo';
import { Button } from '@/components/ui/button';
import { Drawer } from '@/components/ui/dialog';
import { Dropdown, DropdownContent, DropdownItem, DropdownSeparator, DropdownTrigger, Badge } from '@/components/ui/primitives';
import { useAuthStore } from '@/stores/authStore';
import { useLive, useNotifications } from '@/hooks/useData';
import { markNotificationsRead } from '@/services/core';
import { db } from '@/database/db';
import { ROLE_LABEL } from '@/constants/labels';
import { cn, initials } from '@/utils/format';
import { formatDateTime } from '@/utils/date';
import { ErrorBoundary } from '@/app/ErrorBoundary';

type NavItem = { to: string; label: string; icon: typeof Home; end?: boolean };

const PARTNER_NAV: { group: string; items: NavItem[] }[] = [
  { group: 'Tổng quan', items: [{ to: '/partner', label: 'Dashboard', icon: LayoutDashboard, end: true }] },
  {
    group: 'Lưu trú',
    items: [
      { to: '/partner/properties', label: 'Cơ sở kinh doanh', icon: Building2 },
      { to: '/partner/rooms', label: 'Loại phòng & phòng', icon: BedDouble },
      { to: '/partner/calendar', label: 'Lịch phòng & tồn', icon: CalendarDays },
      { to: '/partner/rates', label: 'Bảng giá', icon: Tags },
    ],
  },
  {
    group: 'Vận hành',
    items: [
      { to: '/partner/bookings', label: 'Đơn đặt', icon: ClipboardList },
      { to: '/partner/restaurants', label: 'Nhà hàng', icon: UtensilsCrossed },
      { to: '/partner/tours', label: 'Tour & trải nghiệm', icon: Ticket },
      { to: '/partner/promotions', label: 'Khuyến mãi', icon: Percent },
      { to: '/partner/reviews', label: 'Đánh giá', icon: MessageSquareQuote },
    ],
  },
  {
    group: 'Tài chính',
    items: [
      { to: '/partner/revenue', label: 'Doanh thu', icon: BarChart3 },
      { to: '/partner/settlements', label: 'Đối soát', icon: Wallet },
      { to: '/partner/settings', label: 'Cài đặt', icon: Settings },
    ],
  },
];

const ADMIN_NAV: { group: string; items: NavItem[] }[] = [
  { group: 'Tổng quan', items: [{ to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true }, { to: '/admin/reports', label: 'Báo cáo', icon: BarChart3 }] },
  {
    group: 'Người dùng & đối tác',
    items: [
      { to: '/admin/users', label: 'Người dùng', icon: Users },
      { to: '/admin/partners', label: 'Đối tác', icon: Store },
    ],
  },
  {
    group: 'Dịch vụ & đơn',
    items: [
      { to: '/admin/properties', label: 'Cơ sở lưu trú', icon: Building2 },
      { to: '/admin/services', label: 'Nhà hàng & tour', icon: Layers },
      { to: '/admin/bookings', label: 'Booking & khiếu nại', icon: ClipboardList },
      { to: '/admin/reviews', label: 'Đánh giá', icon: MessageSquareQuote },
    ],
  },
  {
    group: 'Tài chính',
    items: [
      { to: '/admin/payments', label: 'Thanh toán & hoàn tiền', icon: CreditCard },
      { to: '/admin/commissions', label: 'Hoa hồng', icon: HandCoins },
      { to: '/admin/settlements', label: 'Đối soát', icon: Receipt },
    ],
  },
  {
    group: 'Hệ thống',
    items: [
      { to: '/admin/cms', label: 'CMS nội dung', icon: Globe },
      { to: '/admin/settings', label: 'Cấu hình', icon: Settings },
      { to: '/admin/audit-logs', label: 'Nhật ký hệ thống', icon: FileClock },
    ],
  },
];

function SideNav({ area, onNavigate }: { area: 'partner' | 'admin'; onNavigate?: () => void }) {
  const nav = area === 'partner' ? PARTNER_NAV : ADMIN_NAV;
  const pendingBookings = useLive(async () => {
    const u = useAuthStore.getState().user;
    if (area !== 'partner' || !u?.partnerId) return 0;
    return (await db.bookings.where('partnerId').equals(u.partnerId).toArray()).filter((b) => b.status === 'Pending').length;
  }, [area]);
  const pendingPartners = useLive(async () => (area === 'admin' ? db.partners.where('status').equals('pending').count() : 0), [area]);
  return (
    <nav className="space-y-6" aria-label={area === 'partner' ? 'Menu đối tác' : 'Menu quản trị'}>
      {nav.map((g) => (
        <div key={g.group}>
          <p className="mb-2 px-3 text-[11px] font-semibold tracking-[0.16em] text-white/40 uppercase">{g.group}</p>
          <ul className="space-y-0.5">
            {g.items.map((it) => (
              <li key={it.to}>
                <NavLink
                  to={it.to}
                  end={it.end}
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    cn(
                      'group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                      isActive ? 'bg-white/12 text-white' : 'text-white/65 hover:bg-white/6 hover:text-white',
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      {isActive && <motion.span layoutId={`nav-${area}`} className="absolute inset-y-1.5 left-0 w-1 rounded-r-full bg-turquoise" />}
                      <it.icon className="size-[18px]" />
                      <span className="flex-1">{it.label}</span>
                      {it.to === '/partner/bookings' && !!pendingBookings && <Badge tone="warning">{pendingBookings}</Badge>}
                      {it.to === '/admin/partners' && !!pendingPartners && <Badge tone="warning">{pendingPartners}</Badge>}
                    </>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function NotificationBell({ area }: { area: 'partner' | 'admin' }) {
  const list = useNotifications(area);
  const unread = list.filter((n) => !n.read);
  const navigate = useNavigate();
  return (
    <Dropdown>
      <DropdownTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={`Thông báo (${unread.length} chưa đọc)`} className="relative">
          <Bell />
          {unread.length > 0 && <span className="absolute top-1.5 right-1.5 grid min-w-4 place-items-center rounded-full bg-sunset px-1 text-[10px] font-bold text-navy">{unread.length > 9 ? '9+' : unread.length}</span>}
        </Button>
      </DropdownTrigger>
      <DropdownContent>
        <div className="flex w-80 items-center justify-between px-3 py-2">
          <span className="text-sm font-bold text-ocean-deep">Thông báo</span>
          {unread.length > 0 && (
            <button className="text-xs font-semibold text-ocean hover:underline" onClick={() => markNotificationsRead(unread.map((n) => n.id))}>
              Đánh dấu đã đọc
            </button>
          )}
        </div>
        <div className="max-h-96 overflow-y-auto" data-lenis-prevent>
          {list.length === 0 && <p className="px-3 py-6 text-center text-sm text-muted">Chưa có thông báo</p>}
          {list.slice(0, 15).map((n) => (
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
              {!n.read && <span className="ml-auto size-2 shrink-0 rounded-full bg-ocean" />}
            </DropdownItem>
          ))}
        </div>
      </DropdownContent>
    </Dropdown>
  );
}

export function DashboardLayout({ area }: { area: 'partner' | 'admin' }) {
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const navigate = useNavigate();
  const loc = useLocation();
  const [open, setOpen] = useState(false);
  const partner = useLive(() => (user?.partnerId ? db.partners.get(user.partnerId) : undefined), [user?.partnerId]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [loc.pathname]);

  const sidebar = (
    <div className="flex h-full flex-col">
      <Link to="/" className="mb-8 block px-2" aria-label="Về trang chủ">
        <Logo light />
      </Link>
      <div className="mb-6 rounded-2xl bg-white/6 p-3">
        <p className="text-[11px] tracking-wider text-white/50 uppercase">{area === 'partner' ? 'Kênh đối tác' : 'Quản trị nền tảng'}</p>
        <p className="mt-0.5 truncate text-sm font-semibold text-white">{area === 'partner' ? (partner?.businessName ?? 'Đối tác') : 'BOOKING BIỂN QUỲNH'}</p>
      </div>
      <div className="flex-1 overflow-y-auto pr-1" data-lenis-prevent>
        <SideNav area={area} onNavigate={() => setOpen(false)} />
      </div>
      <div className="mt-6 space-y-1 border-t border-white/10 pt-4">
        <Link to="/" className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-white/65 hover:bg-white/6 hover:text-white">
          <Home className="size-[18px]" /> Website khách du lịch
        </Link>
        {user?.role === 'admin' && area === 'partner' && (
          <Link to="/admin" className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-white/65 hover:bg-white/6 hover:text-white">
            <ShieldCheck className="size-[18px]" /> Trang quản trị
          </Link>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-dvh bg-[#f4f7fa]">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-72 bg-gradient-to-b from-navy via-ocean-deep to-[#06375a] p-5 lg:block">{sidebar}</aside>
      <Drawer open={open} onOpenChange={setOpen} title="Menu" side="left" className="bg-ocean-deep">
        <div className="-mx-5 -my-4 h-full bg-gradient-to-b from-navy to-ocean-deep p-5">{sidebar}</div>
      </Drawer>
      <div className="lg:pl-72">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-line bg-white/85 px-4 backdrop-blur-xl sm:px-6">
          <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setOpen(true)} aria-label="Mở menu">
            <Menu />
          </Button>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-ocean-deep">{area === 'partner' ? 'Trang quản lý đối tác' : 'Enterprise Admin'}</p>
            <p className="hidden text-xs text-muted sm:block">Môi trường thử nghiệm · dữ liệu lưu trên trình duyệt</p>
          </div>
          <NotificationBell area={area} />
          <Dropdown>
            <DropdownTrigger asChild>
              <button className="flex items-center gap-2 rounded-full p-1 pr-3 transition hover:bg-slate-100" aria-label="Tài khoản">
                <span className="grid size-9 place-items-center rounded-full bg-gradient-to-br from-turquoise to-ocean text-xs font-bold text-white">{initials(user?.fullName ?? '?')}</span>
                <span className="hidden text-left sm:block">
                  <span className="block max-w-40 truncate text-sm font-semibold text-ocean-deep">{user?.fullName}</span>
                  <span className="block text-[11px] text-muted">{user ? ROLE_LABEL[user.role] : ''}</span>
                </span>
              </button>
            </DropdownTrigger>
            <DropdownContent>
              <DropdownItem onSelect={() => navigate(area === 'partner' ? '/partner/settings' : '/admin/settings')}>
                <Settings /> Cài đặt
              </DropdownItem>
              <DropdownItem onSelect={() => navigate('/')}>
                <Home /> Về website
              </DropdownItem>
              <DropdownSeparator />
              <DropdownItem
                danger
                onSelect={() => {
                  logout();
                  navigate('/login');
                }}
              >
                <LogOut /> Đăng xuất
              </DropdownItem>
            </DropdownContent>
          </Dropdown>
        </header>
        <main className="px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <AnimatePresence mode="wait">
            <motion.div key={loc.pathname} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.25 }}>
              <ErrorBoundary>
                <Outlet />
              </ErrorBoundary>
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
