import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  CreditCard,
  Landmark,
  Lock,
  Pencil,
  QrCode,
  ShieldAlert,
  ShoppingBag,
  TicketPercent,
  Wallet,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Field, Input, Stepper, Textarea } from '@/components/ui/form';
import { Badge, Card, Checkbox, EmptyState, Skeleton } from '@/components/ui/primitives';
import { PriceSummary } from '@/components/booking/PriceSummary';
import { CartItemEditor } from '@/components/booking/CartItemEditor';
import { useBookingAccessStore } from '@/stores/bookingAccessStore';
import { useCartStore } from '@/stores/cartStore';
import { useActor, useAuthStore } from '@/stores/authStore';
import { useLive, useSettings } from '@/hooks/useData';
import { db } from '@/database/db';
import { applyCouponToQuotes, createBookings, processPayment, type CouponAllocation } from '@/services/bookingService';
import { buildBreakdown } from '@/services/pricing';
import { usePageTitle } from '@/app/SeoManager';
import { PAYMENT_METHOD_LABEL, SERVICE_KIND_LABEL } from '@/constants/labels';
import { cn, formatVND } from '@/utils/format';
import { uid } from '@/utils/id';
import type { CartItem, PaymentScenario, StayCartItem } from '@/types/cart';
import type { PaymentMethod, PriceBreakdown } from '@/types/models';
import { useCartQuotes } from './useCartQuotes';
import { itemDates, KIND_ICON } from './CartPage';

/** 9 bước của luồng đặt dịch vụ – bước 8, 9 hiển thị ở trang kết quả. */
export const BOOKING_STEPS = [
  'Dịch vụ',
  'Dịch vụ bổ sung',
  'Thông tin khách',
  'Ưu đãi',
  'Xem lại',
  'Phương thức',
  'Thanh toán',
  'Xử lý',
  'Xác nhận',
] as const;

const guestSchema = z.object({
  fullName: z.string().trim().min(2, 'Vui lòng nhập họ tên (ít nhất 2 ký tự)').max(80, 'Họ tên quá dài'),
  email: z.string().trim().email('Email không hợp lệ'),
  phone: z
    .string()
    .trim()
    .regex(/^(0|\+84)(3|5|7|8|9)\d{8}$/, 'Số điện thoại Việt Nam không hợp lệ (VD: 0912345678)'),
  note: z.string().max(500, 'Ghi chú tối đa 500 ký tự').optional(),
});
type GuestForm = z.infer<typeof guestSchema>;

const METHOD_ICON: Record<PaymentMethod, typeof Wallet> = {
  pay_at_property: Building2,
  bank_transfer: Landmark,
  vietqr: QrCode,
  ewallet: Wallet,
  card: CreditCard,
};

export const SCENARIOS: { value: PaymentScenario; label: string; hint: string }[] = [
  { value: 'success', label: 'Thành công', hint: 'Thanh toán đủ, đơn chờ đối tác xác nhận' },
  { value: 'partial', label: 'Thanh toán một phần', hint: 'Đặt cọc 30% tổng tiền' },
  { value: 'pending', label: 'Đang chờ xử lý', hint: 'Giao dịch treo, có thể thanh toán lại sau' },
  { value: 'failed', label: 'Thất bại', hint: 'Giao dịch bị từ chối, đơn vẫn chưa thanh toán' },
  { value: 'expired', label: 'Hết hạn', hint: 'Quá thời gian giữ chỗ, đơn tự huỷ' },
];

export function DemoPaymentNotice({ className }: { className?: string }) {
  return (
    <div role="note" className={cn('flex gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900', className)}>
      <ShieldAlert className="size-5 shrink-0" />
      <p>
        <strong>Môi trường thanh toán mô phỏng.</strong> Không có giao dịch tiền thật, không cần và không được nhập thông tin thẻ/tài khoản thật. Mã QR chỉ là hình
        minh hoạ, không dẫn đến tài khoản nhận tiền nào.
      </p>
    </div>
  );
}

/** QR minh hoạ – hoa văn ngẫu nhiên, không mã hoá dữ liệu thanh toán. */
export function DemoQr({ seed }: { seed: string }) {
  const cells = useMemo(() => {
    let h = 0;
    for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    const out: boolean[] = [];
    for (let i = 0; i < 21 * 21; i++) {
      h ^= h << 13;
      h ^= h >>> 17;
      h ^= h << 5;
      out.push((h >>> 0) % 3 === 0);
    }
    return out;
  }, [seed]);
  const finder = (x: number, y: number) => (
    <g key={`${x}-${y}`}>
      <rect x={x} y={y} width={7} height={7} fill="#0b2545" />
      <rect x={x + 1} y={y + 1} width={5} height={5} fill="#fff" />
      <rect x={x + 2} y={y + 2} width={3} height={3} fill="#0b2545" />
    </g>
  );
  return (
    <div className="relative inline-block rounded-2xl border border-line bg-white p-3">
      <svg viewBox="0 0 21 21" className="size-40" shapeRendering="crispEdges" aria-label="Mã QR minh hoạ – không quét được">
        {cells.map((on, i) => {
          const x = i % 21;
          const y = Math.floor(i / 21);
          const inFinder = (x < 8 && y < 8) || (x > 12 && y < 8) || (x < 8 && y > 12);
          return on && !inFinder ? <rect key={i} x={x} y={y} width={1} height={1} fill="#0b2545" /> : null;
        })}
        {finder(0, 0)}
        {finder(14, 0)}
        {finder(0, 14)}
      </svg>
      <span className="absolute inset-x-0 top-1/2 -translate-y-1/2 rotate-[-12deg] bg-red-600/90 py-1 text-center text-xs font-bold tracking-widest text-white">MÔ PHỎNG</span>
    </div>
  );
}

function StepBar({ step }: { step: number }) {
  return (
    <ol className="no-scrollbar flex gap-2 overflow-x-auto pb-1" aria-label="Các bước đặt dịch vụ">
      {BOOKING_STEPS.map((s, i) => {
        const done = i < step;
        const active = i === step;
        return (
          <li key={s} aria-current={active ? 'step' : undefined} className="flex shrink-0 items-center gap-2">
            <span
              className={cn(
                'grid size-7 place-items-center rounded-full text-xs font-bold transition',
                done ? 'bg-turquoise text-white' : active ? 'bg-ocean text-white ring-4 ring-ocean/20' : 'bg-slate-100 text-muted',
              )}
            >
              {done ? <Check className="size-4" /> : i + 1}
            </span>
            <span className={cn('text-xs font-semibold', active ? 'text-ocean-deep' : 'text-muted')}>{s}</span>
            {i < BOOKING_STEPS.length - 1 && <span className="h-px w-5 bg-line" />}
          </li>
        );
      })}
    </ol>
  );
}

export default function CheckoutPage() {
  usePageTitle('Thanh toán');
  const [params] = useSearchParams();
  const isDirect = params.get('direct') === '1';
  const navigate = useNavigate();
  const cart = useCartStore();
  const user = useAuthStore((s) => s.user);
  const actor = useActor();
  const settings = useSettings();

  const [items, setItems] = useState<CartItem[]>(() => (isDirect && cart.directItem ? [cart.directItem] : cart.items));
  const quotes = useCartQuotes(items);
  const [step, setStep] = useState(0);
  const [couponInput, setCouponInput] = useState('');
  /** Voucher đã áp + khoá giá tại thời điểm áp (để biết khi nào cần đánh giá lại) */
  const [allocation, setAllocation] = useState<(CouponAllocation & { key: string }) | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const grantAccess = useBookingAccessStore((s) => s.grant);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [accepted, setAccepted] = useState(false);
  const [method, setMethod] = useState<PaymentMethod>('vietqr');
  const [scenario, setScenario] = useState<PaymentScenario>('success');
  const [submitting, setSubmitting] = useState(false);
  const [idempotencyKey] = useState(() => uid('idem'));

  const form = useForm<GuestForm>({
    resolver: zodResolver(guestSchema),
    mode: 'onTouched',
    defaultValues: { fullName: user?.fullName ?? '', email: user?.email ?? '', phone: user?.phone ?? '', note: '' },
  });

  const enabledMethods = (Object.keys(PAYMENT_METHOD_LABEL) as PaymentMethod[]).filter((m) => settings.paymentMethods[m]);
  useEffect(() => {
    if (enabledMethods.length && !enabledMethods.includes(method)) setMethod(enabledMethods[0]);
  }, [enabledMethods, method]);

  const stayIds = items.filter((i): i is StayCartItem => i.kind === 'stay').map((i) => i.propertyId);
  const addons = useLive(() => db.addons.filter((a) => a.active && (a.propertyId === null || stayIds.includes(a.propertyId))).toArray(), [stayIds.join(',')], []);

  // Giỏ thay đổi sau khi áp voucher (sửa dịch vụ, thêm dịch vụ bổ sung, giá cập nhật) → đánh giá lại voucher
  const quoteKey = (quotes ?? []).map((q) => `${q.item.id}:${q.quote?.baseAmount}:${q.error ? 'x' : ''}`).join('|');
  useEffect(() => {
    if (!allocation || !quotes || allocation.key === quoteKey) return;
    let cancelled = false;
    const code = allocation.coupon.code;
    const valid = quotes.flatMap((q) => (q.quote && !q.error ? [q.quote] : []));
    applyCouponToQuotes(code, valid)
      .then((res) => {
        if (cancelled) return;
        setAllocation({ ...res, key: quoteKey });
        if (res.totalDiscount !== allocation.totalDiscount) toast.info(`Đã tính lại ưu đãi ${code}: giảm ${formatVND(res.totalDiscount)}`);
      })
      .catch((e) => {
        if (cancelled) return;
        setAllocation(null);
        setCouponError(`Mã ${code} không còn áp dụng sau khi thay đổi: ${e instanceof Error ? e.message : 'không đủ điều kiện'}`);
        toast.warning(`Mã ${code} đã được gỡ vì đơn không còn đủ điều kiện.`);
      });
    return () => {
      cancelled = true;
    };
  }, [quoteKey, allocation, quotes]);

  const priced = useMemo(() => {
    return (quotes ?? []).map((q) => {
      if (!q.quote) return { ...q, price: null as PriceBreakdown | null };
      const discount = allocation?.perItem[q.item.id] ?? 0;
      const b = q.quote.breakdown;
      const price = discount
        ? buildBreakdown({
            roomSubtotal: b.roomSubtotal,
            serviceSubtotal: b.serviceSubtotal,
            addonSubtotal: b.addonSubtotal,
            surcharge: b.surcharge,
            discount,
            nightly: b.nightly,
            settings: { serviceFeeRate: b.serviceFeeRate, taxRate: b.taxRate },
          })
        : b;
      return { ...q, price };
    });
  }, [quotes, allocation]);

  const combined: PriceBreakdown | null = useMemo(() => {
    if (!priced.length || priced.some((p) => !p.price)) return null;
    const sum = (k: keyof PriceBreakdown) => priced.reduce((s, p) => s + Number(p.price?.[k] ?? 0), 0);
    return {
      roomSubtotal: sum('roomSubtotal'),
      serviceSubtotal: sum('serviceSubtotal'),
      addonSubtotal: sum('addonSubtotal'),
      surcharge: sum('surcharge'),
      serviceFee: sum('serviceFee'),
      tax: sum('tax'),
      discount: sum('discount'),
      total: sum('total'),
      serviceFeeRate: settings.serviceFeeRate,
      taxRate: settings.taxRate,
    };
  }, [priced, settings]);

  const hasError = priced.some((p) => p.error);
  const deposit = (quotes ?? []).reduce((s, q) => s + (q.quote?.deposit ?? 0), 0);

  if (!items.length) {
    return (
      <div className="container-x pt-32 pb-20">
        <EmptyState icon={<ShoppingBag className="size-6" />} title="Không có dịch vụ để thanh toán" description="Hãy chọn nơi lưu trú, bàn nhà hàng hoặc tour trước." action={<Button asChild><Link to="/stays">Khám phá dịch vụ</Link></Button>} />
      </div>
    );
  }

  const setAddonQty = (itemId: string, addonId: string, quantity: number) =>
    setItems((prev) =>
      prev.map((it) => {
        if (it.id !== itemId || it.kind !== 'stay') return it;
        const rest = it.addons.filter((a) => a.addonId !== addonId);
        return { ...it, addons: quantity > 0 ? [...rest, { addonId, quantity }] : rest };
      }),
    );

  const saveEdited = (next: CartItem) => {
    setItems((prev) => prev.map((it) => (it.id === next.id ? next : it)));
    if (isDirect) cart.replaceDirect(next);
    else cart.update(next.id, next);
  };

  const applyCoupon = async () => {
    setCouponError(null);
    if (!couponInput.trim()) return setCouponError('Vui lòng nhập mã.');
    try {
      const valid = (quotes ?? []).flatMap((q) => (q.quote ? [q.quote] : []));
      const res = await applyCouponToQuotes(couponInput, valid);
      setAllocation({ ...res, key: quoteKey });
      toast.success(`Đã áp dụng ${res.coupon.code}: giảm ${formatVND(res.totalDiscount)}`);
    } catch (e) {
      setAllocation(null);
      setCouponError(e instanceof Error ? e.message : 'Không áp dụng được mã.');
    }
  };

  const next = async () => {
    if (step === 0 && hasError) return toast.error('Có dịch vụ không còn hợp lệ, vui lòng quay lại giỏ hàng để điều chỉnh.');
    if (step === 2 && !(await form.trigger())) return;
    if (step === 4 && !accepted) return toast.error('Vui lòng đồng ý với chính sách huỷ & điều khoản.');
    setStep((s) => Math.min(6, s + 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const submit = async () => {
    if (submitting) return;
    setSubmitting(true);
    try {
      const guest = form.getValues();
      const result = await createBookings(
        { items, guest: { fullName: guest.fullName, email: guest.email, phone: guest.phone, note: guest.note }, couponCode: allocation?.coupon.code ?? null, paymentMethod: method, idempotencyKey },
        actor,
      );
      const outcomes = await processPayment(
        result.bookings.map((b) => b.id),
        method,
        scenario,
        actor,
      );
      // Khách vãng lai: ghi nhận quyền xem lại đơn trên trình duyệt này (tải lại, mở tab mới)
      if (!actor.id) grantAccess(result.groupCode);
      if (isDirect) cart.setDirect(null);
      else cart.clear();
      navigate(`/booking/success?group=${encodeURIComponent(result.groupCode)}`, { replace: true, state: { fromCheckout: true, outcomes, scenario, method } });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Không thể tạo đơn. Vui lòng thử lại.');
      setSubmitting(false);
    }
  };

  const errors = form.formState.errors;

  return (
    <div className="container-x pt-28 pb-24">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-serif text-3xl font-semibold text-ocean-deep md:text-4xl">Đặt dịch vụ</h1>
        <Badge tone="warning">Thanh toán mô phỏng</Badge>
      </div>
      <div className="mt-5">
        <StepBar step={step} />
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]">
        <div>
          <AnimatePresence mode="wait">
            <motion.section key={step} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.25 }}>
              {step === 0 && (
                <Card className="p-6">
                  <h2 className="text-lg font-bold text-ocean-deep">1. Dịch vụ đã chọn</h2>
                  <ul className="mt-4 divide-y divide-line">
                    {priced.map(({ item, quote, error, price }) => {
                      const Icon = KIND_ICON[item.kind];
                      return (
                        <li key={item.id} className="flex gap-4 py-4">
                          <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-aqua/30 text-ocean">
                            <Icon className="size-5" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="font-bold">{quote?.serviceName}</p>
                            <p className="text-sm text-muted">
                              {SERVICE_KIND_LABEL[item.kind]} · {quote?.title} · {quote?.subtitle}
                            </p>
                            <p className="text-sm font-medium text-ink/80">{itemDates(item, quote)}</p>
                            {error && <p role="alert" className="mt-1 text-sm font-medium text-red-600">{error}</p>}
                          </div>
                          <div className="flex flex-col items-end gap-1">
                            <span className="font-bold text-ocean tabular-nums">{formatVND(price?.total ?? 0)}</span>
                            <Button variant="ghost" size="sm" onClick={() => setEditingId(item.id)}>
                              <Pencil /> Chỉnh sửa
                            </Button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                  {!quotes && <Skeleton className="h-20" />}
                  {!isDirect && (
                    <Button variant="link" asChild className="mt-2 px-0">
                      <Link to="/cart">Quay lại giỏ hàng</Link>
                    </Button>
                  )}
                </Card>
              )}

              {step === 1 && (
                <Card className="p-6">
                  <h2 className="text-lg font-bold text-ocean-deep">2. Dịch vụ bổ sung</h2>
                  {items.some((i) => i.kind === 'stay') ? (
                    items
                      .filter((i): i is StayCartItem => i.kind === 'stay')
                      .map((it) => (
                        <div key={it.id} className="mt-4">
                          <p className="text-sm font-semibold text-muted">Cho: {quotes?.find((q) => q.item.id === it.id)?.quote?.serviceName}</p>
                          <ul className="mt-3 grid gap-3 sm:grid-cols-2">
                            {(addons ?? [])
                              .filter((a) => a.propertyId === null || a.propertyId === it.propertyId)
                              .map((a) => {
                                const qty = it.addons.find((x) => x.addonId === a.id)?.quantity ?? 0;
                                return (
                                  <li key={a.id} className={cn('rounded-2xl border p-4 transition', qty ? 'border-turquoise bg-aqua/10' : 'border-line')}>
                                    <p className="font-semibold">{a.name}</p>
                                    <p className="text-xs text-muted">{a.description}</p>
                                    <p className="mt-1 text-sm font-bold text-ocean">
                                      {formatVND(a.price)} <span className="font-normal text-muted">/ {a.unit === 'per_night' ? 'đêm' : a.unit === 'per_person' ? 'khách' : 'lần'}</span>
                                    </p>
                                    <div className="mt-2">
                                      <Stepper label="Số lượng" value={qty} min={0} max={5} onChange={(v) => setAddonQty(it.id, a.id, v)} />
                                    </div>
                                  </li>
                                );
                              })}
                          </ul>
                        </div>
                      ))
                  ) : (
                    <p className="mt-3 text-sm text-muted">Dịch vụ bổ sung áp dụng cho đơn lưu trú. Bạn có thể bỏ qua bước này.</p>
                  )}
                </Card>
              )}

              {step === 2 && (
                <Card className="p-6">
                  <h2 className="text-lg font-bold text-ocean-deep">3. Thông tin người đặt</h2>
                  {!user && (
                    <div className="mt-3 rounded-2xl bg-sky-50 p-4 text-sm text-ocean-deep">
                      <p>
                        Bạn đang đặt với tư cách khách vãng lai. Để đơn xuất hiện trong <strong>Đơn của tôi</strong>, hãy{' '}
                        <Link to={`/login?redirect=${encodeURIComponent(isDirect ? '/checkout?direct=1' : '/checkout')}`} className="font-semibold text-ocean underline">
                          đăng nhập trước khi đặt
                        </Link>
                        .
                      </p>
                      <p className="mt-1 text-muted">
                        Đơn đặt không đăng nhập sẽ không tự chuyển vào tài khoản sau này, kể cả khi trùng email. Bạn mở lại đơn bằng <strong>mã đơn + email hoặc số điện thoại</strong> ở mục Tra cứu đơn, trên chính trình duyệt này.
                      </p>
                    </div>
                  )}
                  <form className="mt-4 grid gap-4 sm:grid-cols-2" onSubmit={(e) => e.preventDefault()} noValidate>
                    <Field label="Họ và tên" required error={errors.fullName?.message} className="sm:col-span-2">
                      {(id) => <Input id={id} autoComplete="name" {...form.register('fullName')} aria-invalid={!!errors.fullName} />}
                    </Field>
                    <Field label="Email" required error={errors.email?.message}>
                      {(id) => <Input id={id} type="email" autoComplete="email" {...form.register('email')} aria-invalid={!!errors.email} />}
                    </Field>
                    <Field label="Số điện thoại" required error={errors.phone?.message}>
                      {(id) => <Input id={id} type="tel" autoComplete="tel" {...form.register('phone')} aria-invalid={!!errors.phone} />}
                    </Field>
                    <Field label="Yêu cầu đặc biệt" hint="Ví dụ: giờ đến dự kiến, dị ứng thực phẩm…" error={errors.note?.message} className="sm:col-span-2">
                      {(id) => <Textarea id={id} rows={3} {...form.register('note')} />}
                    </Field>
                  </form>
                  <p className="mt-3 text-xs text-muted">Đây là bản thử nghiệm, vui lòng dùng dữ liệu thử nghiệm, không nhập thông tin cá nhân thật.</p>
                </Card>
              )}

              {step === 3 && (
                <Card className="p-6">
                  <h2 className="text-lg font-bold text-ocean-deep">4. Mã ưu đãi</h2>
                  <div className="mt-4 flex gap-2">
                    <Input
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                      placeholder="VD: BIENXANH10"
                      aria-label="Mã khuyến mãi"
                      onKeyDown={(e) => e.key === 'Enter' && applyCoupon()}
                    />
                    <Button onClick={applyCoupon}>
                      <TicketPercent /> Áp dụng
                    </Button>
                  </div>
                  {couponError && <p role="alert" className="mt-2 text-sm text-red-600">{couponError}</p>}
                  {allocation && (
                    <div className="mt-4 flex items-center justify-between rounded-2xl bg-emerald-50 p-4 text-sm text-emerald-800">
                      <span>
                        <strong>{allocation.coupon.code}</strong> – {allocation.coupon.name}: giảm {formatVND(allocation.totalDiscount)}
                      </span>
                      <Button variant="ghost" size="icon-sm" aria-label="Bỏ mã" onClick={() => setAllocation(null)}>
                        <X />
                      </Button>
                    </div>
                  )}
                  <p className="mt-4 text-xs text-muted">Mỗi đơn áp dụng 1 mã. Mã đã kiểm tra điều kiện: thời hạn, giá trị đơn tối thiểu, loại dịch vụ, đối tác và lượt sử dụng.</p>
                </Card>
              )}

              {step === 4 && (
                <Card className="p-6">
                  <h2 className="text-lg font-bold text-ocean-deep">5. Xem lại đơn</h2>
                  <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
                    <div>
                      <dt className="text-muted">Người đặt</dt>
                      <dd className="font-semibold">{form.getValues('fullName')}</dd>
                    </div>
                    <div>
                      <dt className="text-muted">Liên hệ</dt>
                      <dd className="font-semibold">
                        {form.getValues('phone')} · {form.getValues('email')}
                      </dd>
                    </div>
                  </dl>
                  <ul className="mt-5 space-y-4">
                    {priced.map(({ item, quote, price }) => (
                      <li key={item.id} className="rounded-2xl border border-line p-4">
                        <p className="font-bold">{quote?.serviceName}</p>
                        <p className="mb-3 text-sm text-muted">
                          {quote?.title} · {itemDates(item, quote)}
                        </p>
                        {price && <PriceSummary price={price} />}
                      </li>
                    ))}
                  </ul>
                  <div className="mt-5 rounded-2xl bg-slate-50 p-4 text-sm">
                    <p className="font-semibold">Chính sách huỷ</p>
                    <ul className="mt-1 list-disc space-y-1 pl-5 text-muted">
                      {Object.values(settings.cancellation).map((c) => (
                        <li key={c.label}>
                          {c.label}: miễn phí trước {c.freeBeforeDays} ngày; sau đó hoàn {Math.round(c.refundPercentAfter * 100)}%.
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="mt-4">
                    <Checkbox checked={accepted} onCheckedChange={setAccepted} label="Tôi đã đọc và đồng ý với chính sách huỷ, điều khoản sử dụng và hiểu rằng đây là website thử nghiệm." />
                  </div>
                </Card>
              )}

              {step === 5 && (
                <Card className="p-6">
                  <h2 className="text-lg font-bold text-ocean-deep">6. Phương thức thanh toán</h2>
                  <div role="radiogroup" className="mt-4 grid gap-3 sm:grid-cols-2">
                    {enabledMethods.map((m) => {
                      const Icon = METHOD_ICON[m];
                      return (
                        <button
                          key={m}
                          type="button"
                          role="radio"
                          aria-checked={method === m}
                          onClick={() => setMethod(m)}
                          className={cn('flex items-center gap-3 rounded-2xl border p-4 text-left transition', method === m ? 'border-ocean bg-ocean/5 ring-2 ring-ocean/20' : 'border-line hover:border-ocean/50')}
                        >
                          <Icon className="size-5 text-ocean" />
                          <span className="font-semibold">{PAYMENT_METHOD_LABEL[m]}</span>
                        </button>
                      );
                    })}
                  </div>
                  {deposit > 0 && <p className="mt-4 text-sm text-muted">Nhà hàng yêu cầu đặt cọc tối thiểu {formatVND(deposit)}.</p>}
                  <DemoPaymentNotice className="mt-5" />
                </Card>
              )}

              {step === 6 && (
                <Card className="p-6">
                  <h2 className="text-lg font-bold text-ocean-deep">7. Thanh toán · {PAYMENT_METHOD_LABEL[method]}</h2>
                  <DemoPaymentNotice className="mt-4" />
                  {method === 'pay_at_property' ? (
                    <p className="mt-4 text-sm">Bạn sẽ thanh toán trực tiếp tại cơ sở khi sử dụng dịch vụ. Đơn được giữ ở trạng thái chờ xác nhận.</p>
                  ) : (
                    <>
                      <div className="mt-5 flex flex-col items-center gap-4 sm:flex-row sm:items-start">
                        {(method === 'vietqr' || method === 'bank_transfer') && <DemoQr seed={idempotencyKey} />}
                        {method === 'card' && (
                          <div className="w-full max-w-xs rounded-2xl bg-gradient-to-br from-ocean-deep to-ocean p-5 text-white shadow-lift">
                            <p className="text-xs opacity-80">THẺ MÔ PHỎNG</p>
                            <p className="mt-6 font-mono text-lg tracking-widest">•••• •••• •••• 0000</p>
                            <p className="mt-4 text-xs opacity-80">Không cần nhập số thẻ – kết quả theo kịch bản bên dưới</p>
                          </div>
                        )}
                        {method === 'ewallet' && (
                          <div className="w-full max-w-xs rounded-2xl border border-line p-5 text-sm">
                            <Wallet className="size-6 text-ocean" />
                            <p className="mt-2 font-semibold">Ví điện tử (mô phỏng)</p>
                            <p className="text-muted">Không chuyển hướng đến ví thật.</p>
                          </div>
                        )}
                        <dl className="text-sm">
                          <dt className="text-muted">Nội dung</dt>
                          <dd className="font-mono font-semibold">{idempotencyKey.slice(-8).toUpperCase()}</dd>
                          <dt className="mt-2 text-muted">Số tiền</dt>
                          <dd className="text-xl font-bold text-ocean-deep">{formatVND(scenario === 'partial' ? Math.round((combined?.total ?? 0) * 0.3) : combined?.total ?? 0)}</dd>
                        </dl>
                      </div>
                      <fieldset className="mt-6">
                        <legend className="text-sm font-semibold">Kịch bản mô phỏng kết quả</legend>
                        <div className="mt-2 grid gap-2 sm:grid-cols-2">
                          {SCENARIOS.map((s) => (
                            <label key={s.value} className={cn('flex cursor-pointer gap-3 rounded-xl border p-3 text-sm', scenario === s.value ? 'border-ocean bg-ocean/5' : 'border-line')}>
                              <input type="radio" name="scenario" value={s.value} checked={scenario === s.value} onChange={() => setScenario(s.value)} className="mt-1 accent-[var(--color-ocean)]" />
                              <span>
                                <span className="font-semibold">{s.label}</span>
                                <span className="block text-xs text-muted">{s.hint}</span>
                              </span>
                            </label>
                          ))}
                        </div>
                      </fieldset>
                    </>
                  )}
                </Card>
              )}
            </motion.section>
          </AnimatePresence>

          <div className="mt-6 flex justify-between gap-3">
            <Button variant="outline" onClick={() => (step === 0 ? navigate(-1) : setStep((s) => s - 1))} disabled={submitting}>
              <ArrowLeft /> {step === 0 ? 'Quay lại' : 'Bước trước'}
            </Button>
            {step < 6 ? (
              <Button onClick={next} disabled={!quotes || (step === 0 && hasError)}>
                Tiếp tục <ArrowRight />
              </Button>
            ) : (
              <Button variant="accent" size="lg" onClick={submit} loading={submitting} disabled={submitting || hasError || !combined}>
                <Lock /> {method === 'pay_at_property' ? 'Xác nhận đặt' : 'Thanh toán (mô phỏng)'}
              </Button>
            )}
          </div>
        </div>

        <aside>
          <Card className="sticky top-24 p-5">
            <p className="text-sm font-semibold text-muted">Tóm tắt ({items.length} dịch vụ)</p>
            {combined ? <PriceSummary price={combined} compact className="mt-3" /> : <Skeleton className="mt-3 h-32" />}
            {allocation && <p className="mt-2 text-xs text-emerald-700">Đã áp dụng {allocation.coupon.code}</p>}
          </Card>
        </aside>
      </div>
      {editingId && items.some((i) => i.id === editingId) && (
        <CartItemEditor
          key={editingId}
          item={items.find((i) => i.id === editingId)!}
          items={items}
          currentTotal={priced.find((p) => p.item.id === editingId)?.quote?.breakdown.total}
          onClose={() => setEditingId(null)}
          onSave={saveEdited}
        />
      )}
    </div>
  );
}
