import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { Bell, CalendarCheck, CheckCheck, Heart, KeyRound, LogOut, Save, UserRound } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/form';
import { Card, EmptyState, StatCard, Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/primitives';
import { useAuthStore } from '@/stores/authStore';
import { useFavorites, useLive, useNotifications } from '@/hooks/useData';
import { db } from '@/database/db';
import { changePassword, updateProfile } from '@/services/authService';
import { markNotificationsRead } from '@/services/core';
import { usePageTitle } from '@/app/SeoManager';
import { formatDateTime } from '@/utils/date';
import { cn, formatVND, initials } from '@/utils/format';

const profileSchema = z.object({
  fullName: z.string().trim().min(2, 'Họ tên tối thiểu 2 ký tự'),
  phone: z
    .string()
    .trim()
    .regex(/^(0|\+84)(3|5|7|8|9)\d{8}$/, 'Số điện thoại không hợp lệ'),
  city: z.string().max(60).optional(),
});

const pwSchema = z
  .object({
    current: z.string().min(1, 'Nhập mật khẩu hiện tại'),
    next: z.string().min(6, 'Tối thiểu 6 ký tự').regex(/\d/, 'Cần có chữ số'),
    confirm: z.string(),
  })
  .refine((v) => v.next === v.confirm, { path: ['confirm'], message: 'Không khớp' });

export default function AccountPage() {
  usePageTitle('Tài khoản');
  const { user, setUser, logout } = useAuthStore();
  const favs = useFavorites();
  const notifications = useNotifications('customer');
  const customer = useLive(() => (user ? db.customers.where('userId').equals(user.id).first() : undefined), [user?.id]);
  const stats = useLive(async () => {
    if (!user) return { count: 0, upcoming: 0, spent: 0 };
    const all = await db.bookings.where('userId').equals(user.id).toArray();
    return {
      count: all.length,
      upcoming: all.filter((b) => ['Pending', 'Confirmed'].includes(b.status)).length,
      spent: all.reduce((s, b) => s + b.paidAmount, 0),
    };
  }, [user?.id]);
  const [tab, setTab] = useState('profile');

  const profile = useForm<z.infer<typeof profileSchema>>({
    resolver: zodResolver(profileSchema),
    values: { fullName: user?.fullName ?? '', phone: user?.phone ?? '', city: customer?.city ?? '' },
  });
  const pw = useForm<z.infer<typeof pwSchema>>({ resolver: zodResolver(pwSchema), defaultValues: { current: '', next: '', confirm: '' } });

  if (!user) return null;

  const saveProfile = profile.handleSubmit(async (v) => {
    try {
      setUser(await updateProfile(user.id, { fullName: v.fullName, phone: v.phone, city: v.city }));
      toast.success('Đã cập nhật hồ sơ');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Lỗi cập nhật');
    }
  });

  const savePw = pw.handleSubmit(async (v) => {
    try {
      await changePassword(user.id, v.current, v.next);
      pw.reset();
      toast.success('Đã đổi mật khẩu');
    } catch (e) {
      pw.setError('current', { message: e instanceof Error ? e.message : 'Lỗi' });
    }
  });

  const unread = notifications.filter((n) => !n.read);

  return (
    <div className="container-x pt-28 pb-20">
      <div className="flex flex-wrap items-center gap-5">
        <span className="grid size-16 place-items-center rounded-full bg-gradient-to-br from-ocean to-turquoise text-xl font-bold text-white">{initials(user.fullName)}</span>
        <div className="flex-1">
          <h1 className="font-serif text-3xl font-semibold text-ocean-deep">{user.fullName}</h1>
          <p className="text-muted">{user.email}</p>
        </div>
        <Button variant="outline" onClick={logout}>
          <LogOut /> Đăng xuất
        </Button>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        <StatCard label="Tổng đơn" value={String(stats?.count ?? 0)} icon={<CalendarCheck className="size-5" />} />
        <StatCard label="Sắp tới" value={String(stats?.upcoming ?? 0)} icon={<CalendarCheck className="size-5" />} />
        <StatCard label="Đã thanh toán" value={formatVND(stats?.spent ?? 0)} icon={<Heart className="size-5" />} />
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        <Button asChild variant="secondary">
          <Link to="/account/bookings">
            <CalendarCheck /> Đơn của tôi
          </Link>
        </Button>
        <Button asChild variant="secondary">
          <Link to="/favorites">
            <Heart /> Yêu thích ({favs.length})
          </Link>
        </Button>
        <Button asChild variant="secondary">
          <Link to="/trip-planner">Lịch trình của tôi</Link>
        </Button>
      </div>

      <Tabs value={tab} onValueChange={setTab} className="mt-10">
        <TabsList>
          <TabsTrigger value="profile">
            <UserRound className="size-4" /> Hồ sơ
          </TabsTrigger>
          <TabsTrigger value="password">
            <KeyRound className="size-4" /> Mật khẩu
          </TabsTrigger>
          <TabsTrigger value="notifications">
            <Bell className="size-4" /> Thông báo {unread.length > 0 && `(${unread.length})`}
          </TabsTrigger>
        </TabsList>
        <TabsContent value="profile">
          <Card className="max-w-2xl p-6">
            <form onSubmit={saveProfile} noValidate className="grid gap-4 sm:grid-cols-2">
              <Field label="Họ và tên" required error={profile.formState.errors.fullName?.message} className="sm:col-span-2">
                {(id) => <Input id={id} {...profile.register('fullName')} />}
              </Field>
              <Field label="Số điện thoại" required error={profile.formState.errors.phone?.message}>
                {(id) => <Input id={id} type="tel" {...profile.register('phone')} />}
              </Field>
              <Field label="Thành phố">
                {(id) => <Input id={id} {...profile.register('city')} />}
              </Field>
              <Field label="Email" hint="Email đăng nhập không thể thay đổi">
                {(id) => <Input id={id} value={user.email} disabled readOnly />}
              </Field>
              <div className="flex items-end">
                <Button type="submit" loading={profile.formState.isSubmitting}>
                  <Save /> Lưu thay đổi
                </Button>
              </div>
            </form>
          </Card>
        </TabsContent>
        <TabsContent value="password">
          <Card className="max-w-md p-6">
            <form onSubmit={savePw} noValidate className="space-y-4">
              <Field label="Mật khẩu hiện tại" required error={pw.formState.errors.current?.message}>
                {(id) => <Input id={id} type="password" autoComplete="current-password" {...pw.register('current')} />}
              </Field>
              <Field label="Mật khẩu mới" required error={pw.formState.errors.next?.message}>
                {(id) => <Input id={id} type="password" autoComplete="new-password" {...pw.register('next')} />}
              </Field>
              <Field label="Nhập lại mật khẩu mới" required error={pw.formState.errors.confirm?.message}>
                {(id) => <Input id={id} type="password" autoComplete="new-password" {...pw.register('confirm')} />}
              </Field>
              <Button type="submit" loading={pw.formState.isSubmitting}>
                <KeyRound /> Đổi mật khẩu
              </Button>
            </form>
          </Card>
        </TabsContent>
        <TabsContent value="notifications">
          <Card className="max-w-3xl p-2">
            <div className="flex justify-end p-3">
              <Button size="sm" variant="ghost" disabled={!unread.length} onClick={() => markNotificationsRead(unread.map((n) => n.id))}>
                <CheckCheck /> Đánh dấu tất cả đã đọc
              </Button>
            </div>
            {notifications.length === 0 ? (
              <EmptyState title="Chưa có thông báo" />
            ) : (
              <ul className="divide-y divide-line">
                {notifications.map((n) => (
                  <li key={n.id} className={cn('flex gap-3 p-4', !n.read && 'bg-aqua/10')}>
                    <span className={cn('mt-1.5 size-2 shrink-0 rounded-full', n.read ? 'bg-transparent' : 'bg-turquoise')} />
                    <div className="flex-1">
                      <p className="font-semibold">{n.title}</p>
                      <p className="text-sm text-muted">{n.message}</p>
                      <p className="mt-1 text-xs text-muted">{formatDateTime(n.createdAt)}</p>
                    </div>
                    {n.link && (
                      <Button size="sm" variant="link" asChild>
                        <Link to={n.link} onClick={() => markNotificationsRead([n.id])}>
                          Xem
                        </Link>
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
