import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'motion/react';
import { BookOpen, Clock, Search } from 'lucide-react';
import { PageHero } from '@/components/layout/PageHero';
import { SceneImage } from '@/components/media/SceneImage';
import { Reveal } from '@/components/animations/Effects';
import { Input } from '@/components/ui/form';
import { Button } from '@/components/ui/button';
import { Badge, EmptyState, Skeleton } from '@/components/ui/primitives';
import { useLive } from '@/hooks/useData';
import { db } from '@/database/db';
import { usePageTitle } from '@/app/SeoManager';
import { cn, matchText } from '@/utils/format';
import { formatDate } from '@/utils/date';
import type { BlogPost } from '@/types/models';

export function BlogCard({ post, large }: { post: BlogPost; large?: boolean }) {
  return (
    <Link to={`/blog/${post.slug}`} className="group flex h-full flex-col overflow-hidden rounded-3xl border border-line bg-white transition hover:-translate-y-1 hover:shadow-lift" data-cursor="hover">
      <SceneImage image={post.cover} className={cn('w-full', large ? 'aspect-[16/9]' : 'aspect-[4/3]')} imgClassName="transition-transform duration-700 group-hover:scale-105" label />
      <div className="flex flex-1 flex-col p-5">
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
          <Badge tone="sand">{post.category}</Badge>
          <span className="inline-flex items-center gap-1">
            <Clock className="size-3.5" /> {post.readMinutes} phút đọc
          </span>
        </div>
        <h3 className={cn('mt-3 font-serif leading-snug font-semibold text-ocean-deep group-hover:text-ocean', large ? 'text-3xl' : 'text-xl')}>{post.title}</h3>
        <p className="mt-2 line-clamp-3 text-sm leading-6 text-muted">{post.excerpt}</p>
        <p className="mt-auto pt-4 text-xs text-muted">
          {post.author} · {formatDate(post.publishedAt.slice(0, 10))}
        </p>
      </div>
    </Link>
  );
}

export default function BlogPage() {
  usePageTitle('Cẩm nang du lịch');
  const [params, setParams] = useSearchParams();
  const cat = params.get('category') ?? '';
  const q = params.get('q') ?? '';
  const posts = useLive(async () => (await db.blogPosts.where('status').equals('published').toArray()).sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)), []);

  const categories = useMemo(() => Array.from(new Set((posts ?? []).map((p) => p.category))), [posts]);
  const list = useMemo(() => (posts ?? []).filter((p) => (!cat || p.category === cat) && (!q || matchText(`${p.title} ${p.excerpt} ${p.tags.join(' ')}`, q))), [posts, cat, q]);
  const update = (key: string, v: string) => {
    if (v) params.set(key, v);
    else params.delete(key);
    setParams(params, { replace: true });
  };
  const [lead, ...rest] = list;
  const showLead = !cat && !q && lead;

  return (
    <>
      <PageHero eyebrow="Cẩm nang" title="Kinh nghiệm du lịch biển Quỳnh" description="Mẹo di chuyển, ẩm thực, lịch trình và những lưu ý an toàn cho chuyến đi biển." scene="village" seed={33} />
      <div className="container-x py-10">
        <div className="mb-8 flex flex-wrap items-center gap-3">
          <div className="no-scrollbar -mx-1 flex flex-1 gap-2 overflow-x-auto px-1" role="tablist" aria-label="Chuyên mục">
            {['', ...categories].map((c) => (
              <button key={c || 'all'} role="tab" aria-selected={cat === c} onClick={() => update('category', c)} className={cn('relative shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition', cat === c ? 'text-white' : 'text-ink/70 hover:text-ocean')}>
                {cat === c && <motion.span layoutId="blog-cat" className="absolute inset-0 rounded-full bg-ocean" />}
                <span className="relative">{c || 'Tất cả'}</span>
              </button>
            ))}
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
            <Input value={q} onChange={(e) => update('q', e.target.value)} placeholder="Tìm bài viết…" className="pl-9" aria-label="Tìm bài viết" />
          </div>
        </div>

        {!posts ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} className="h-96" />
            ))}
          </div>
        ) : list.length === 0 ? (
          <EmptyState icon={<BookOpen className="size-6" />} title="Không có bài viết phù hợp" action={<Button variant="outline" onClick={() => setParams({}, { replace: true })}>Xoá bộ lọc</Button>} />
        ) : (
          <>
            {showLead && (
              <Reveal className="mb-8">
                <BlogCard post={lead} large />
              </Reveal>
            )}
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {(showLead ? rest : list).map((p, i) => (
                <Reveal key={p.id} delay={(i % 3) * 0.06}>
                  <BlogCard post={p} />
                </Reveal>
              ))}
            </div>
          </>
        )}
      </div>
    </>
  );
}
