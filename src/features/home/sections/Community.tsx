import { useRef } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import * as Accordion from '@radix-ui/react-accordion';
import { ArrowRight, ChevronDown, Quote, Star } from 'lucide-react';
import { SceneImage } from '@/components/media/SceneImage';
import { SectionHeading } from '@/components/booking/ServiceCards';
import { Button } from '@/components/ui/button';
import { Magnetic, MorphBlob, Reveal } from '@/components/animations/Effects';
import { useCms, useLive } from '@/hooks/useData';
import { useReducedMotion } from '@/hooks/useMotion';
import { db } from '@/database/db';
import { formatDate } from '@/utils/date';
import { cn } from '@/utils/format';

/** 12. Bộ sưu tập ảnh – Image scale reveal theo cuộn */
export function Gallery() {
  const gallery = useCms('gallery');
  const root = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  useGSAP(
    () => {
      if (reduced) return;
      gsap.utils.toArray<HTMLElement>('.g-item').forEach((el, i) => {
        gsap.fromTo(el, { clipPath: 'inset(18% 18% 18% 18% round 32px)', scale: 1.05 }, { clipPath: 'inset(0% 0% 0% 0% round 24px)', scale: 1, ease: 'none', scrollTrigger: { trigger: el, start: 'top 95%', end: 'top 45%', scrub: true } });
        gsap.to(el.querySelector('.g-inner'), { yPercent: i % 2 ? -10 : 10, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } });
      });
    },
    { scope: root, dependencies: [reduced, gallery.length] },
  );
  const spans = ['md:col-span-2 md:row-span-2', '', '', 'md:row-span-2', '', 'md:col-span-2', '', ''];
  return (
    <section ref={root} className="container-x py-24" aria-labelledby="gallery-title">
      <SectionHeading eyebrow="Bộ sưu tập" title={<span id="gallery-title">Biển Quỳnh qua ống kính</span>} description="Ảnh minh hoạ – quản trị viên có thể thay bằng ảnh thật có bản quyền trong CMS." />
      <div className="grid auto-rows-[180px] grid-cols-2 gap-4 md:auto-rows-[220px] md:grid-cols-4">
        {gallery.map((g, i) => (
          <figure key={i} className={cn('g-item relative overflow-hidden rounded-3xl will-change-transform', spans[i % spans.length])}>
            <div className="g-inner absolute -inset-y-[10%] inset-x-0">
              <SceneImage image={{ scene: g.scene, seed: g.seed, url: g.url, alt: g.caption }} className="size-full" />
            </div>
            <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent p-4 text-sm text-white">{g.caption}</figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}

/** 13. Đánh giá khách du lịch – marquee vô hạn */
export function Testimonials() {
  const reviews = useLive(async () => (await db.reviews.where('status').equals('published').toArray()).filter((r) => r.rating >= 4).slice(0, 12), []);
  const reduced = useReducedMotion();
  const list = reviews ?? [];
  const row = (items: typeof list, reverse = false) => (
    <div className="flex w-max gap-5" style={reduced ? undefined : { animation: `wave ${60 + items.length}s linear infinite ${reverse ? 'reverse' : ''}` }}>
      {[...items, ...items].map((r, i) => (
        <figure key={`${r.id}-${i}`} className="w-[320px] shrink-0 rounded-3xl border border-line bg-white p-6 shadow-soft sm:w-[380px]">
          <div className="flex items-center justify-between">
            <span className="flex gap-0.5" aria-label={`${r.rating} sao`}>
              {Array.from({ length: 5 }).map((_, k) => (
                <Star key={k} className={cn('size-4', k < r.rating ? 'fill-sunset text-sunset' : 'text-slate-200')} />
              ))}
            </span>
            <Quote className="size-6 text-aqua" />
          </div>
          <blockquote className="mt-3 line-clamp-3 text-[15px] leading-7 text-ink/80">“{r.content}”</blockquote>
          <figcaption className="mt-4 text-sm">
            <strong className="text-ocean-deep">{r.authorName}</strong> <span className="text-muted">· {formatDate(r.createdAt)} · đánh giá demo</span>
          </figcaption>
        </figure>
      ))}
    </div>
  );
  return (
    <section className="overflow-hidden bg-sand/50 py-24" aria-labelledby="review-title">
      <div className="container-x">
        <SectionHeading align="center" eyebrow="Khách du lịch nói gì" title={<span id="review-title">Những kỷ niệm bên bờ biển</span>} />
      </div>
      <div className="space-y-5 [mask-image:linear-gradient(90deg,transparent,#000_10%,#000_90%,transparent)]">
        {row(list.slice(0, 6))}
        {row(list.slice(6, 12), true)}
      </div>
    </section>
  );
}

/** 14. Blog & cẩm nang */
export function BlogTeaser() {
  const posts = useLive(async () => (await db.blogPosts.where('status').equals('published').toArray()).sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)).slice(0, 4), []);
  const [lead, ...rest] = posts ?? [];
  return (
    <section className="container-x py-24" aria-labelledby="blog-title">
      <SectionHeading
        eyebrow="Cẩm nang du lịch"
        title={<span id="blog-title">Đọc trước khi lên đường</span>}
        action={
          <Button asChild variant="outline">
            <Link to="/blog">
              Tất cả bài viết <ArrowRight />
            </Link>
          </Button>
        }
      />
      <div className="grid gap-8 lg:grid-cols-[1.3fr_1fr]">
        {lead && (
          <Reveal>
            <Link to={`/blog/${lead.slug}`} className="group block" data-cursor="hover">
              <div className="overflow-hidden rounded-[28px]">
                <SceneImage image={lead.cover} className="aspect-[16/10] w-full transition-transform duration-1000 group-hover:scale-105" label />
              </div>
              <p className="eyebrow mt-5 text-ocean">{lead.category}</p>
              <h3 className="mt-2 font-serif text-3xl leading-tight text-ocean-deep group-hover:text-ocean">{lead.title}</h3>
              <p className="mt-2 text-muted">{lead.excerpt}</p>
            </Link>
          </Reveal>
        )}
        <div className="space-y-6">
          {rest.map((p, i) => (
            <Reveal key={p.id} delay={i * 0.08}>
              <Link to={`/blog/${p.slug}`} className="group flex gap-4" data-cursor="hover">
                <div className="size-28 shrink-0 overflow-hidden rounded-2xl">
                  <SceneImage image={p.cover} className="size-full transition-transform duration-700 group-hover:scale-110" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-ocean">{p.category} · {p.readMinutes} phút đọc</p>
                  <h3 className="mt-1 text-lg leading-snug font-bold text-ocean-deep group-hover:text-ocean">{p.title}</h3>
                  <p className="mt-1 line-clamp-2 text-sm text-muted">{p.excerpt}</p>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/** 15. FAQ (nội dung từ CMS) */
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

export function HomeFaq() {
  return (
    <section className="container-x grid gap-10 py-24 lg:grid-cols-[1fr_1.5fr]" aria-labelledby="faq-title">
      <SectionHeading
        eyebrow="Câu hỏi thường gặp"
        title={<span id="faq-title">Bạn cần biết thêm?</span>}
        description="Không thấy câu trả lời? Liên hệ đội ngũ hỗ trợ (demo)."
        action={
          <Button asChild variant="outline">
            <Link to="/faq">Xem tất cả</Link>
          </Button>
        }
      />
      <FaqSection limit={5} />
    </section>
  );
}

/** 16. CTA đặt dịch vụ (banner từ CMS) */
export function BookingCta() {
  const banner = useLive(async () => (await db.banners.where('placement').equals('home_cta').toArray()).find((b) => b.active), []);
  if (!banner) return null;
  return (
    <section className="container-x py-12" aria-label="Ưu đãi">
      <div className="animated-border relative overflow-hidden rounded-[36px] bg-gradient-to-br from-ocean-deep via-ocean to-turquoise px-8 py-16 text-white sm:px-14">
        <MorphBlob className="absolute -top-24 -right-24 size-96 opacity-30" color="#FF9F43" />
        <MorphBlob className="absolute -bottom-32 -left-20 size-80 opacity-20" color="#90E0EF" />
        <div className="relative max-w-2xl">
          <p className="eyebrow text-aqua">Ưu đãi mùa biển</p>
          <h2 className="mt-3 font-serif text-4xl leading-tight sm:text-5xl">{banner.title}</h2>
          <p className="mt-4 text-lg text-white/80">{banner.subtitle}</p>
          <Magnetic className="mt-8">
            <Button asChild size="lg" variant="accent">
              <Link to={banner.ctaLink}>
                {banner.ctaLabel} <ArrowRight />
              </Link>
            </Button>
          </Magnetic>
        </div>
      </div>
    </section>
  );
}
