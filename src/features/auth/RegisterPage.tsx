import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Field, Input, Textarea } from '@/components/ui/form';
import { Checkbox, Tabs, TabsList, TabsTrigger } from '@/components/ui/primitives';
import { registerCustomer, registerPartner } from '@/services/authService';
import { useAuthStore } from '@/stores/authStore';
import { SERVICE_KIND_LABEL } from '@/constants/labels';
import { usePageTitle } from '@/app/SeoManager';
import type { ServiceKind } from '@/types/models';
import { AuthShell, homeFor, safeRedirect } from './AuthShell';

const phone = z
  .string()
  .trim()
  .regex(/^(0|\+84)(3|5|7|8|9)\d{8}$/, 'Số điện thoại không hợp lệ');

const base = z.object({
  fullName: z.string().trim().min(2, 'Họ tên tối thiểu 2 ký tự'),
  email: z.string().trim().email('Email không hợp lệ'),
  phone,
  password: z
    .string()
    .min(6, 'Mật khẩu tối thiểu 6 ký tự')
    .regex(/[A-Za-z]/, 'Mật khẩu cần có chữ cái')
    .regex(/\d/, 'Mật khẩu cần có chữ số'),
  confirm: z.string(),
  agree: z.literal(true, { error: 'Bạn cần đồng ý điều khoản' }),
});

const partnerExtra = z.object({
  businessName: z.string().trim().min(3, 'Tên cơ sở tối thiểu 3 ký tự'),
  address: z.string().trim().min(5, 'Vui lòng nhập địa chỉ'),
  taxCode: z.string().trim().regex(/^\d{10}(\d{3})?$/, 'Mã số thuế gồm 10 hoặc 13 chữ số (dữ liệu thử nghiệm)'),
  description: z.string().max(500).default(''),
  serviceKinds: z.array(z.enum(['stay', 'restaurant', 'tour'])).min(1, 'Chọn ít nhất 1 loại dịch vụ'),
});

const customerSchema = base.refine((v) => v.password === v.confirm, { path: ['confirm'], message: 'Mật khẩu nhập lại không khớp' });
const partnerSchema = base.and(partnerExtra).refine((v) => v.password === v.confirm, { path: ['confirm'], message: 'Mật khẩu nhập lại không khớp' });

type FormValues = z.input<typeof partnerSchema>;

export default function RegisterPage() {
  const [params, setParams] = useSearchParams();
  const type = params.get('type') === 'partner' ? 'partner' : 'customer';
  usePageTitle(type === 'partner' ? 'Đăng ký đối tác' : 'Đăng ký');
  const redirect = safeRedirect(params.get('redirect'));
  const navigate = useNavigate();
  const setUser = useAuthStore((s) => s.setUser);
  const [busy, setBusy] = useState(false);

  const form = useForm<FormValues>({
    // Schema đổi theo loại tài khoản – cast vì 2 schema khác kiểu đầu ra
    resolver: zodResolver((type === 'partner' ? partnerSchema : customerSchema) as typeof partnerSchema),
    defaultValues: { fullName: '', email: '', phone: '', password: '', confirm: '', businessName: '', address: '', taxCode: '', description: '', serviceKinds: ['stay'] } as Partial<FormValues>,
  });
  const errors = form.formState.errors as Partial<Record<keyof FormValues, { message?: string }>>;
  const kinds = form.watch('serviceKinds') ?? [];
  const agree = form.watch('agree') === true;

  const onSubmit = form.handleSubmit(async (v) => {
    setBusy(true);
    try {
      const common = { fullName: v.fullName, email: v.email, phone: v.phone, password: v.password };
      const u =
        type === 'partner'
          ? await registerPartner({ ...common, businessName: v.businessName, address: v.address, taxCode: v.taxCode, description: v.description ?? '', serviceKinds: v.serviceKinds as ServiceKind[] })
          : await registerCustomer(common);
      setUser(u);
      toast.success(type === 'partner' ? 'Đã gửi hồ sơ đối tác – chờ quản trị viên duyệt.' : 'Tạo tài khoản thành công!');
      navigate(redirect ?? homeFor(u), { replace: true });
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Đăng ký thất bại';
      if (msg.includes('Email')) form.setError('email', { message: msg });
      else toast.error(msg);
      setBusy(false);
    }
  });

  return (
    <AuthShell
      title={type === 'partner' ? 'Trở thành đối tác' : 'Tạo tài khoản'}
      subtitle={type === 'partner' ? 'Đăng ký cơ sở lưu trú, nhà hàng hoặc tour. Hồ sơ cần được duyệt trước khi đăng dịch vụ.' : 'Lưu yêu thích, theo dõi đơn và đánh giá sau chuyến đi.'}
    >
      <Tabs value={type} onValueChange={(v) => setParams(v === 'partner' ? { type: 'partner' } : {}, { replace: true })}>
        <TabsList className="mb-6 w-full">
          <TabsTrigger value="customer">
            Khách du lịch
          </TabsTrigger>
          <TabsTrigger value="partner">
            Đối tác
          </TabsTrigger>
        </TabsList>
      </Tabs>
      <form onSubmit={onSubmit} noValidate className="grid gap-4 sm:grid-cols-2">
        <Field label="Họ và tên" required error={errors.fullName?.message} className="sm:col-span-2">
          {(id) => <Input id={id} autoComplete="name" {...form.register('fullName')} />}
        </Field>
        <Field label="Email" required error={errors.email?.message}>
          {(id) => <Input id={id} type="email" autoComplete="email" {...form.register('email')} />}
        </Field>
        <Field label="Số điện thoại" required error={errors.phone?.message}>
          {(id) => <Input id={id} type="tel" autoComplete="tel" {...form.register('phone')} />}
        </Field>
        <Field label="Mật khẩu" required error={errors.password?.message} hint="Tối thiểu 6 ký tự, có chữ và số">
          {(id) => <Input id={id} type="password" autoComplete="new-password" {...form.register('password')} />}
        </Field>
        <Field label="Nhập lại mật khẩu" required error={errors.confirm?.message}>
          {(id) => <Input id={id} type="password" autoComplete="new-password" {...form.register('confirm')} />}
        </Field>
        {type === 'partner' && (
          <>
            <Field label="Tên cơ sở kinh doanh" required error={errors.businessName?.message} className="sm:col-span-2">
              {(id) => <Input id={id} {...form.register('businessName')} />}
            </Field>
            <Field label="Địa chỉ" required error={errors.address?.message} className="sm:col-span-2">
              {(id) => <Input id={id} {...form.register('address')} />}
            </Field>
            <Field label="Mã số thuế (thử nghiệm)" required error={errors.taxCode?.message}>
              {(id) => <Input id={id} inputMode="numeric" {...form.register('taxCode')} />}
            </Field>
            <div>
              <p className="mb-1.5 text-sm font-semibold">Loại dịch vụ *</p>
              {(['stay', 'restaurant', 'tour'] as const).map((k) => (
                <Checkbox
                  key={k}
                  label={SERVICE_KIND_LABEL[k]}
                  checked={kinds.includes(k)}
                  onCheckedChange={(on) => form.setValue('serviceKinds', on ? [...kinds, k] : kinds.filter((x) => x !== k), { shouldValidate: true })}
                />
              ))}
              {errors.serviceKinds?.message && <p className="text-xs text-red-600">{errors.serviceKinds.message}</p>}
            </div>
            <Field label="Giới thiệu ngắn" className="sm:col-span-2">
              {(id) => <Textarea id={id} rows={3} {...form.register('description')} />}
            </Field>
          </>
        )}
        <div className="sm:col-span-2">
          <Checkbox label="Tôi đồng ý với điều khoản sử dụng và hiểu đây là website thử nghiệm." checked={agree} onCheckedChange={(on) => form.setValue('agree', on as true, { shouldValidate: true })} />
          {errors.agree?.message && <p className="text-xs text-red-600">{errors.agree.message}</p>}
        </div>
        <Button type="submit" size="lg" className="sm:col-span-2" loading={busy}>
          <UserPlus /> {type === 'partner' ? 'Gửi hồ sơ đối tác' : 'Tạo tài khoản'}
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-muted">
        Đã có tài khoản?{' '}
        <Link to={`/login${redirect ? `?redirect=${encodeURIComponent(redirect)}` : ''}`} className="font-semibold text-ocean underline">
          Đăng nhập
        </Link>
      </p>
    </AuthShell>
  );
}
