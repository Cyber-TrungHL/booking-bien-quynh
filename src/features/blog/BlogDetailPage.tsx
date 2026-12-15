import { Fragment, type ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import { motion, useScroll, useSpring } from 'motion/react';
import { toast } from 'sonner';
import { ArrowLeft, Clock, Share2 } from 'lucide-react';
import { SceneImage } from '@/components/media/SceneImage';
import { TextReveal } from '@/components/animations/Effects';
import { SectionHeading } from '@/components/booking/ServiceCards';
import { Button } from '@/components/ui/button';
import { Badge, EmptyState, Skeleton } from '@/components/ui/primitives';
import { useLive } from '@/hooks/useData';
import { db } from '@/database/db';
import { usePageTitle } from '@/app/SeoManager';
import { formatDate } from '@/utils/date';
import { BlogCard } from './BlogPage';

/** Hiển thị markdown đơn giản: `## ` tiêu đề, `- ` danh sách, còn lại là đoạn văn. */
export function SimpleMarkdown({ content }: { content: string }) {
  const blocks: ReactNode[] = [];
  let list: string[] = [];
  const flush = () => {
    if (list.length) {
      const items = list;
      blocks.push(
        <ul key={`ul-${blocks.length}`}>
          {items.map((li, i) => (
            <li key={i}>{li}</li>
          ))}
        </ul>,
      );
      list = [];
    }
  };
  for (const raw of content.split('\n')) {
    const line = raw.trim();
    if (!line) {
      flush();
      continue;
    }
    if (line.startsWith('- ')) {
      list.push(line.slice(2));
      continue;
    }
    flush();
    if (line.startsWith('### ')) blocks.push(<h3 key={blocks.length}>{line.slice(4)}</h3>);
    else if (line.startsWith('## ')) blocks.push(<h2 key={blocks.length}>{line.slice(3)}</h2>);
    else if (line.startsWith('# ')) blocks.push(<h2 key={blocks.length}>{line.slice(2)}</h2>);
    else blocks.push(<p key={blocks.length}>{line}</p>);
  }
  flush();
  return <div className="prose-bq">{blocks.map((b, i) => <Fragment key={i}>{b}</Fragment>)}</div>;
}

export default function BlogDetailPage() {
  const { slug = '' } = useParams();
  const data = useLive(async () => {
    const post = await db.blogPosts.where('slug').equals(slug).first();
    if (!post || post.status !== 'published') return { post: null, related: [] };
    const all = await db.blogPosts.where('status').equals('published').toArray();
    const related = all
      .filter((p) => p.id !== post.id)
      .map((p) => ({ p, score: (p.category === post.category ? 2 : 0) + p.tags.filter((t) => post.tags.includes(t)).length }))
      .sort((a, b) => b.score - a.score || b.p.publishedAt.localeCompare(a.p.publishedAt))
      .slice(0, 3)
      .map((r) => r.p);
    return { post, related };
  }, [slug]);
  usePageTitle(data?.post?.title);
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 30 });

  const share = async () => {
    const url = window.location.href;
    const title = data?.post?.title ?? 'Biển Quỳnh';
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      toast.success('Đã sao chép liên kết bài viết');
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return;
      toast.error('Không thể chia sẻ. Hãy sao chép liên kết trên thanh địa chỉ.');
    }
  };

  if (!data) {
    return (
      <div className="container-x max-w-3xl space-y-4 pt-28 pb-16">
        <Skeleton className="h-12" />
        <Skeleton className="h-80" />
        <Skeleton className="h-40" />
      </div>
    );
  }
  if (!data.post) {
    return (
      <div className="container-x pt-32 pb-20">
        <EmptyState title="Không tìm thấy bài viết" description="Bài viết không tồn tại hoặc đã bị ẩn." action={<Button asChild><Link to="/blog">Về trang cẩm nang</Link></Button>} />
      </div>
    );
  }
  const post = data.post;

  return (
    <article className="pt-24 pb-20">
      <motion.div className="fixed inset-x-0 top-0 z-[60] h-1 origin-left bg-turquoise" style={{ scaleX: progress }} aria-hidden />
      <div className="container-x max-w-3xl">
        <Link to="/blog" className="inline-flex items-center gap-1.5 text-sm font-semibold text-ocean hover:underline">
          <ArrowLeft className="size-4" /> Cẩm nang
        </Link>
        <div className="mt-5 flex flex-wrap items-center gap-3 text-sm text-muted">
          <Badge tone="sand">{post.category}</Badge>
          <span className="inline-flex items-center gap-1">
            <Clock className="size-4" /> {post.readMinutes} phút đọc
          </span>
          <span>
            {post.author} · {formatDate(post.publishedAt.slice(0, 10))}
          </span>
        </div>
        <h1 className="mt-4 font-serif text-4xl leading-tight font-semibold text-ocean-deep sm:text-5xl">
          <TextReveal text={post.title} trigger="mount" />
        </h1>
        <p className="mt-4 text-lg leading-8 text-muted">{post.excerpt}</p>
      </div>
      <div className="container-x mt-8 max-w-5xl">
        <SceneImage image={post.cover} className="aspect-[16/8] rounded-[2rem]" label />
      </div>
      <div className="container-x mt-10 max-w-3xl">
        <SimpleMarkdown content={post.content} />
        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6">
          <div className="flex flex-wrap gap-2">
            {post.tags.map((t) => (
              <Link key={t} to={`/blog?q=${encodeURIComponent(t)}`} className="rounded-full bg-aqua/20 px-3 py-1 text-sm text-ocean-deep hover:bg-aqua/40">
                #{t}
              </Link>
            ))}
          </div>
          <Button variant="outline" onClick={share}>
            <Share2 /> Chia sẻ
          </Button>
        </div>
        <p className="mt-6 text-xs text-muted">Bài viết mang tính tham khảo cho bản thử nghiệm; vui lòng kiểm chứng thông tin trước chuyến đi.</p>
      </div>

      {data.related.length > 0 && (
        <section className="container-x mt-20">
          <SectionHeading eyebrow="Đọc thêm" title="Bài viết liên quan" />
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {data.related.map((p) => (
              <BlogCard key={p.id} post={p} />
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
