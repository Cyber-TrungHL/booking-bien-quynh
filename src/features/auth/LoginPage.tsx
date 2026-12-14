import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { Eye, EyeOff, LogIn, ShieldCheck, Store, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/form';
import { login, type SessionUser } from '@/services/authService';
import { useAuthStore } from '@/stores/authStore';
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from '@/constants/labels';
import { usePageTitle } from '@/app/SeoManager';
import { AuthShell, homeFor, safeRedirect } from './AuthShell';

const schema = z.object({
  email: z.string().trim().email('Email không hợp lệ'),
  password: z.string().min(1, 'Vui lòng nhập mật khẩu'),
});
type LoginForm = z.infer<typeof schema>;

const DEMO_ICON = { customer: User, partner: Store, admin: ShieldCheck };

export default function LoginPage() {
  usePageTitle('Đăng nhập');
  const [params] = useSearchParams();
  const redirect = safeRedirect(params.get('redirect'));
  const navigate = useNavigate();
  const { user, setUser } = useAuthStore();
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const form = useForm<LoginForm>({ resolver: zodResolver(schema), defaultValues: { email: '', password: '' } });

  if (user && !busy) return <Navigate to={redirect ?? homeFor(user)} replace />;

  const finish = (u: SessionUser) => {
    setUser(u);
    toast.success(`Xin chào, ${u.fullName}!`);
    navigate(redirect ?? homeFor(u), { replace: true });
  };

  const onSubmit = form.handleSubmit(async (v) => {
    setBusy('form');
    try {
      finish(await login(v.email, v.password));
    } catch (e) {
      form.setError('password', { message: e instanceof Error ? e.message : 'Đăng nhập thất bại' });
      setBusy(null);
    }
  });

  const quick = async (email: string) => {
    setBusy(email);
    try {
      finish(await login(email, DEMO_PASSWORD));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Đăng nhập thất bại');
      setBusy(null);
    }
  };

  const errors = form.formState.errors;
  return (
    <AuthShell title="Đăng nhập" subtitle="Chào mừng bạn trở lại với biển Quỳnh.">
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        <Field label="Email" required error={errors.email?.message}>
          {(id) => <Input id={id} type="email" autoComplete="email" {...form.register('email')} aria-invalid={!!errors.email} />}
        </Field>
        <Field label="Mật khẩu" required error={errors.password?.message}>
          {(id) => (
            <div className="relative">
              <Input id={id} type={show ? 'text' : 'password'} autoComplete="current-password" {...form.register('password')} aria-invalid={!!errors.password} className="pr-11" />
              <button type="button" onClick={() => setShow((s) => !s)} className="absolute inset-y-0 right-0 grid w-11 place-items-center text-muted" aria-label={show ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}>
                {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
          )}
        </Field>
        <Button type="submit" size="lg" className="w-full" loading={busy === 'form'} disabled={!!busy}>
          <LogIn /> Đăng nhập
        </Button>
      </form>

      <div className="mt-8 rounded-2xl border border-dashed border-turquoise/50 bg-aqua/10 p-4">
        <p className="text-sm font-semibold text-ocean-deep">Đăng nhập nhanh tài khoản demo</p>
        <p className="text-xs text-muted">Mật khẩu chung: {DEMO_PASSWORD}</p>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          {DEMO_ACCOUNTS.map((a) => {
            const Icon = DEMO_ICON[a.role];
            return (
              <Button key={a.email} variant="secondary" size="sm" onClick={() => quick(a.email)} loading={busy === a.email} disabled={!!busy}>
                <Icon /> {a.label}
              </Button>
            );
          })}
        </div>
      </div>

      <p className="mt-6 text-center text-sm text-muted">
        Chưa có tài khoản?{' '}
        <Link to={`/register${redirect ? `?redirect=${encodeURIComponent(redirect)}` : ''}`} className="font-semibold text-ocean underline">
          Đăng ký
        </Link>{' '}
        ·{' '}
        <Link to="/register?type=partner" className="font-semibold text-ocean underline">
          Trở thành đối tác
        </Link>
      </p>
    </AuthShell>
  );
}
