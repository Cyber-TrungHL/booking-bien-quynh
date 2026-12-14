import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { Clock, Mail, MapPin, MessageCircle, Phone, Send } from 'lucide-react';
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

  const onSubmit = form.handleSubmit(async (v) => {
    await notify({ userId: null, audience: 'admin', title: `Liên hệ: ${TOPIC_LABEL[v.topic]}`, message: `${v.name} (${v.email}): ${v.message.slice(0, 160)}`, type: 'system' });
    await audit(actor, 'contact.submit', 'Contact', v.email, undefined, { topic: v.topic });
    toast.success('Đã gửi tin nhắn. Chúng tôi sẽ phản hồi sớm!');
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
          <p className="mt-4 text-xs text-muted">Thông tin liên hệ là dữ liệu demo, quản trị viên có thể chỉnh sửa trong CMS.</p>
        </Reveal>
        <Reveal delay={0.1}>
          <Card className="p-6 md:p-8">
            <h2 className="text-xl font-bold text-ocean-deep">Gửi tin nhắn</h2>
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
                <Send /> Gửi tin nhắn
              </Button>
            </form>
          </Card>
        </Reveal>
      </div>
    </>
  );
}
