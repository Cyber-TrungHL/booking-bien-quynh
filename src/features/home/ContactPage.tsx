import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { Clock, Info, Mail, MapPin, MessageCircle, Phone, Search, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Field, Input, NativeSelect, Textarea } from '@/components/ui/form';
import { Card } from '@/components/ui/primitives';
import { PageHero } from '@/components/layout/PageHero';
import { Reveal } from '@/components/animations/Effects';
import { useCms } from '@/hooks/useData';
import { useActor, useAuthStore } from '@/stores/authStore';
import { audit, notify } from '@/services/core';
import { usePageTitle } from '@/app/SeoManager';

const schema = z.object({
  name: z.string().trim().min(2, 'Vui lòng nhập họ tên'),
  email: z.string().trim().email('Email không hợp lệ'),
  topic: z.enum(['booking', 'partner', 'feedback', 'other']),
  message: z.string().trim().min(10, 'Nội dung tối thiểu 10 ký tự').max(1000, 'Tối đa 1000 ký tự'),
});
type ContactForm = z.infer<typeof schema>;

const TOPIC_LABEL: Record<ContactForm['topic'], string> = {
  booking: 'Hỗ trợ đặt dịch vụ',
  partner: 'Hợp tác đối tác',
  feedback: 'Góp ý website',
  other: 'Khác',
};

export default function ContactPage() {
  usePageTitle('Liên hệ');
  const contact = useCms('contact');
  const user = useAuthStore((s) => s.user);
  const actor = useActor();
  const form = useForm<ContactForm>({ resolver: zodResolver(schema), defaultValues: { name: user?.fullName ?? '', email: user?.email ?? '', topic: 'booking', message: '' } });
  const errors = form.formState.errors;
  const [saved, setSaved] = useState(false);

  const onSubmit = form.handleSubmit(async (v) => {
    await notify({ userId: null, audience: 'admin', title: `Liên hệ: ${TOPIC_LABEL[v.topic]}`, message: `${v.name} (${v.email}): ${v.message.slice(0, 160)}`, type: 'system' });
    await audit(actor, 'contact.submit', 'Contact', v.email, undefined, { topic: v.topic });
    // Bản hiện tại không có máy chủ: tin nhắn chỉ được lưu vào thông báo quản trị trong trình duyệt này,
    // chưa được chuyển tới email hay kênh hỗ trợ có người nhận nên không hứa phản hồi.
    toast.success('Đã lưu tin nhắn trên trình duyệt này.', { description: 'Tin nhắn chưa được gửi tới email hay bộ phận hỗ trợ nào.' });
    setSaved(true);
    form.reset({ ...form.getValues(), message: '' });
  });

  const info = [
    { icon: Phone, label: 'Hotline', value: contact.hotline },
    { icon: Mail, label: 'Email', value: contact.email },
    { icon: MapPin, label: 'Địa chỉ', value: contact.address },
    { icon: Clock, label: 'Giờ làm việc', value: contact.workingHours },
    { icon: MessageCircle, label: 'Zalo', value: contact.zalo },
  ];

  return (
    <>
      <PageHero eyebrow="Liên hệ" title="Chúng tôi luôn sẵn sàng lắng nghe" description="Hỏi về đặt phòng, hợp tác đối tác hay góp ý cho website – gửi cho chúng tôi một tin nhắn." scene="boats" seed={4} />
      <div className="container-x grid gap-8 py-16 lg:grid-cols-[1fr_1.3fr]">
        <Reveal>
          <ul className="space-y-4">
            {info.map(({ icon: Icon, label, value }) => (
              <li key={label} className="flex gap-4 rounded-2xl border border-line bg-white p-5">
                <span className="grid size-11 place-items-center rounded-xl bg-aqua/30 text-ocean">
                  <Icon className="size-5" />
                </span>
                <div>
                  <p className="text-sm text-muted">{label}</p>
                  <p className="font-semibold text-ocean-deep">{value}</p>
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-xs text-muted">Thông tin liên hệ là dữ liệu mẫu, quản trị viên có thể chỉnh sửa trong CMS.</p>
          <Link to="/booking/lookup" className="mt-4 flex items-center gap-3 rounded-2xl border border-line bg-white p-5 transition hover:border-ocean">
            <span className="grid size-11 place-items-center rounded-xl bg-aqua/30 text-ocean">
              <Search className="size-5" />
            </span>
            <span>
              <span className="block font-semibold text-ocean-deep">Tra cứu đơn đã đặt</span>
              <span className="block text-sm text-muted">Mở lại đơn bằng mã đơn và email hoặc số điện thoại đã dùng khi đặt.</span>
            </span>
          </Link>
        </Reveal>
        <Reveal delay={0.1}>
          <Card className="p-6 md:p-8">
            <h2 className="text-xl font-bold text-ocean-deep">Gửi tin nhắn</h2>
            <p role="note" className="mt-3 flex gap-2 rounded-2xl bg-amber-50 p-3 text-sm text-amber-900">
              <Info className="mt-0.5 size-4 shrink-0" />
              <span>
                Website đang chạy thử nghiệm, chưa kết nối máy chủ. Tin nhắn chỉ được lưu trong trình duyệt này (hiển thị ở mục thông báo của trang quản trị trên cùng trình duyệt) và{' '}
                <strong>chưa được chuyển tới email hay người phụ trách nào</strong>. Nếu cần hỗ trợ, vui lòng liên hệ trực tiếp qua thông tin bên cạnh.
              </span>
            </p>
            <form onSubmit={onSubmit} noValidate className="mt-5 grid gap-4 sm:grid-cols-2">
              <Field label="Họ tên" required error={errors.name?.message}>
                {(id) => <Input id={id} autoComplete="name" {...form.register('name')} />}
              </Field>
              <Field label="Email" required error={errors.email?.message}>
                {(id) => <Input id={id} type="email" autoComplete="email" {...form.register('email')} />}
              </Field>
              <Field label="Chủ đề" className="sm:col-span-2">
                {(id) => (
                  <NativeSelect id={id} {...form.register('topic')}>
                    {Object.entries(TOPIC_LABEL).map(([k, l]) => (
                      <option key={k} value={k}>
                        {l}
                      </option>
                    ))}
                  </NativeSelect>
                )}
              </Field>
              <Field label="Nội dung" required error={errors.message?.message} className="sm:col-span-2">
                {(id) => <Textarea id={id} rows={5} {...form.register('message')} />}
              </Field>
              <Button type="submit" size="lg" loading={form.formState.isSubmitting} className="sm:col-span-2">
                <Send /> Lưu tin nhắn
              </Button>
              {saved && (
                <p role="status" className="rounded-2xl bg-emerald-50 p-3 text-sm text-emerald-800 sm:col-span-2">
                  Đã lưu tin nhắn trên trình duyệt này. Tin nhắn chưa được gửi đi nên sẽ không có phản hồi qua email.
                </p>
              )}
            </form>
          </Card>
        </Reveal>
      </div>
    </>
  );
}
