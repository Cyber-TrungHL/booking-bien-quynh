import * as Accordion from '@radix-ui/react-accordion';
import { ChevronDown } from 'lucide-react';
import { useCms } from '@/hooks/useData';

/** Danh sách câu hỏi thường gặp (nội dung từ CMS). */
export function FaqSection({ limit }: { limit?: number }) {
  const faq = useCms('faq');
  const items = limit ? faq.slice(0, limit) : faq;
  return (
    <Accordion.Root type="single" collapsible className="divide-y divide-line rounded-3xl border border-line bg-white">
      {items.map((f, i) => (
        <Accordion.Item key={i} value={`q${i}`}>
          <Accordion.Header>
            <Accordion.Trigger className="group flex w-full items-center justify-between gap-4 px-6 py-5 text-left text-base font-semibold text-ocean-deep">
              {f.q}
              <ChevronDown className="size-5 shrink-0 text-ocean transition-transform duration-300 group-data-[state=open]:rotate-180" />
            </Accordion.Trigger>
          </Accordion.Header>
          <Accordion.Content className="overflow-hidden px-6 text-[15px] leading-7 text-muted data-[state=closed]:animate-none">
            <p className="pb-5">{f.a}</p>
          </Accordion.Content>
        </Accordion.Item>
      ))}
    </Accordion.Root>
  );
}
