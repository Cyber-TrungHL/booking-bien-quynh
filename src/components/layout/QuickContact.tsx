import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { MessageCircle, Phone, X } from 'lucide-react';
import { useCms } from '@/hooks/useData';
import { useReducedMotion } from '@/hooks/useMotion';
import { cn } from '@/utils/format';

/* Chuẩn hoá dữ liệu liên hệ từ CMS thành link bấm được. */
const digits = (s: string) => s.replace(/[^\d+]/g, '');
const zaloHref = (phone: string) => `https://zalo.me/${digits(phone).replace(/^\+84/, '0')}`;
function messengerHref(raw: string) {
  const v = raw.trim();
  if (!v) return '';
  // facebook.com/ten-trang → m.me/ten-trang (mở thẳng khung chat)
  const m = v.match(/(?:facebook|fb)\.com\/(?!profile\.php)([\w.-]+)/i);
  if (m) return `https://m.me/${m[1]}`;
  return /^https?:\/\//.test(v) ? v : `https://m.me/${v.replace(/^@/, '')}`;
}

function ZaloIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden>
      <path fill="currentColor" d="M24 4C12.4 4 3 12.1 3 22.1c0 5.7 3.1 10.8 7.9 14.1L9 43.5l8.1-4c2.2.6 4.5.9 6.9.9 11.6 0 21-8.1 21-18.1S35.6 4 24 4Z" />
      <text x="24" y="27.5" textAnchor="middle" fontSize="11.5" fontWeight="700" fontFamily="Arial, sans-serif" fill="#0068ff">Zalo</text>
    </svg>
  );
}

function MessengerIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path fill="currentColor" d="M12 2C6.36 2 2 6.13 2 11.7c0 2.91 1.19 5.44 3.14 7.17.16.14.26.35.27.57l.05 1.78a.8.8 0 0 0 1.12.71l1.98-.88a.8.8 0 0 1 .53-.04c.91.25 1.87.38 2.91.38 5.64 0 10-4.13 10-9.7S17.64 2 12 2Zm6 7.46-2.94 4.66a1.5 1.5 0 0 1-2.17.4l-2.34-1.75a.6.6 0 0 0-.72 0l-3.16 2.4c-.42.32-.97-.18-.69-.63L8.92 9.88a1.5 1.5 0 0 1 2.17-.4l2.34 1.75a.6.6 0 0 0 .72 0l3.16-2.4c.42-.32.97.18.69.63Z" />
    </svg>
  );
}

type Item = { key: string; label: string; hint: string; href: string; icon: ReactNode; className: string; external?: boolean };

/** Cụm nút liên hệ nhanh nổi góc phải dưới: Zalo · Gọi điện · Messenger. */
export function QuickContact() {
  const contact = useCms('contact');
  const reduced = useReducedMotion();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  // Đóng khi bấm ra ngoài hoặc nhấn Esc.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const items: Item[] = [
    contact.zalo && { key: 'zalo', label: 'Chat Zalo', hint: contact.zalo, href: zaloHref(contact.zalo), icon: <ZaloIcon className="size-7" />, className: 'bg-[#0068ff] text-white', external: true },
    contact.hotline && { key: 'call', label: 'Gọi ngay', hint: contact.hotline, href: `tel:${digits(contact.hotline)}`, icon: <Phone className="size-5" />, className: 'bg-[#16a34a] text-white' },
    contact.messenger && { key: 'messenger', label: 'Messenger', hint: 'Nhắn tin fanpage', href: messengerHref(contact.messenger), icon: <MessengerIcon className="size-6" />, className: 'bg-gradient-to-br from-[#00b2ff] via-[#7a5cff] to-[#ff5c87] text-white', external: true },
  ].filter(Boolean) as Item[];

  if (items.length === 0) return null;

  return (
    <div ref={root} className="no-print fixed right-4 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] z-40 flex flex-col items-end gap-3 md:right-6 md:bottom-6">
      <AnimatePresence>
        {open && (
          <motion.ul id="quick-contact-list" className="flex flex-col items-end gap-3" aria-label="Kênh liên hệ">
            {items.map((it, i) => (
              <motion.li
                key={it.key}
                initial={reduced ? false : { opacity: 0, y: 16, scale: 0.8 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={reduced ? undefined : { opacity: 0, y: 10, scale: 0.85, transition: { duration: 0.15 } }}
                transition={{ type: 'spring', stiffness: 420, damping: 28, delay: (items.length - 1 - i) * 0.05 }}
              >
                <a
                  href={it.href}
                  target={it.external ? '_blank' : undefined}
                  rel={it.external ? 'noopener noreferrer' : undefined}
                  onClick={() => setOpen(false)}
                  className="group flex items-center gap-3"
                >
                  <span className="rounded-2xl bg-white px-3.5 py-2 text-right shadow-lg ring-1 ring-black/5">
                    <span className="block text-sm leading-tight font-semibold text-ink">{it.label}</span>
                    <span className="block text-[11px] leading-tight text-ink/55">{it.hint}</span>
                  </span>
                  <span className={cn('grid size-12 place-items-center rounded-full shadow-lg transition-transform duration-300 group-hover:scale-110', it.className)}>{it.icon}</span>
                </a>
              </motion.li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="quick-contact-list"
        aria-label={open ? 'Đóng liên hệ nhanh' : 'Liên hệ nhanh qua Zalo, điện thoại, Messenger'}
        className="relative grid size-14 place-items-center rounded-full bg-[#0068ff] text-white shadow-[0_12px_30px_-8px_rgb(0_104_255/0.6)] transition hover:bg-[#0058d6] focus-visible:outline-offset-4"
      >
        {/* Vòng "nhịp thở" nhẹ khi đang đóng */}
        {!open && !reduced && <span className="absolute inset-0 animate-[quick-contact-pulse_2.6s_ease-out_infinite] rounded-full bg-[#0068ff]" aria-hidden />}
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={open ? 'x' : 'chat'}
            className="relative"
            initial={reduced ? false : { rotate: -90, opacity: 0 }}
            animate={{ rotate: 0, opacity: 1 }}
            exit={reduced ? undefined : { rotate: 90, opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            {open ? <X className="size-6" /> : <MessageCircle className="size-6" />}
          </motion.span>
        </AnimatePresence>
      </button>
    </div>
  );
}
