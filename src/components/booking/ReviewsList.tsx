import { useState } from 'react';
import { MessageSquareReply, Star } from 'lucide-react';
import { useLive } from '@/hooks/useData';
import { db } from '@/database/db';
import { Button } from '@/components/ui/button';
import { EmptyState, Badge } from '@/components/ui/primitives';
import { formatDate } from '@/utils/date';
import { cn, initials } from '@/utils/format';

/** Danh sách đánh giá + phân bố sao + phản hồi đối tác. */
export function ReviewsList({ serviceId }: { serviceId: string }) {
  const [limit, setLimit] = useState(5);
  const data = useLive(async () => {
    const reviews = (await db.reviews.where('serviceId').equals(serviceId).toArray()).filter((r) => r.status === 'published').sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const replies = await db.reviewReplies.where('reviewId').anyOf(reviews.map((r) => r.id)).toArray();
    return { reviews, replies };
  }, [serviceId]);
  if (!data) return null;
  const { reviews, replies } = data;
  if (!reviews.length) return <EmptyState title="Chưa có đánh giá" description="Hãy là người đầu tiên đánh giá sau khi sử dụng dịch vụ." />;
  const avg = reviews.reduce((s, r) => s + r.rating, 0) / reviews.length;
  const dist = [5, 4, 3, 2, 1].map((s) => ({ s, n: reviews.filter((r) => r.rating === s).length }));
  return (
    <div className="grid gap-8 lg:grid-cols-[240px_1fr]">
      <div>
        <p className="font-display text-5xl font-extrabold text-ocean-deep">{avg.toFixed(1)}</p>
        <div className="mt-1 flex gap-0.5">
          {Array.from({ length: 5 }).map((_, i) => (
            <Star key={i} className={cn('size-4', i < Math.round(avg) ? 'fill-sunset text-sunset' : 'text-slate-200')} />
          ))}
        </div>
        <p className="mt-1 text-sm text-muted">{reviews.length} đánh giá</p>
        <ul className="mt-4 space-y-1.5">
          {dist.map(({ s, n }) => (
            <li key={s} className="flex items-center gap-2 text-xs">
              <span className="w-6">{s}★</span>
              <span className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                <span className="block h-full rounded-full bg-sunset" style={{ width: `${(n / reviews.length) * 100}%` }} />
              </span>
              <span className="w-6 text-right text-muted">{n}</span>
            </li>
          ))}
        </ul>
      </div>
      <ul className="space-y-5">
        {reviews.slice(0, limit).map((r) => {
          const reply = replies.find((x) => x.reviewId === r.id);
          return (
            <li key={r.id} className="rounded-2xl border border-line bg-white p-5">
              <div className="flex items-center gap-3">
                <span className="grid size-10 place-items-center rounded-full bg-aqua/40 text-sm font-bold text-ocean-deep">{initials(r.authorName)}</span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-ocean-deep">{r.authorName}</p>
                  <p className="text-xs text-muted">{formatDate(r.createdAt)}</p>
                </div>
                <Badge tone="warning">{r.rating}★</Badge>
                {r.isDemo && <Badge>Demo</Badge>}
              </div>
              <p className="mt-3 font-semibold">{r.title}</p>
              <p className="mt-1 text-sm leading-6 text-ink/80">{r.content}</p>
              {reply && (
                <div className="mt-3 rounded-xl bg-slate-50 p-3 text-sm">
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-ocean">
                    <MessageSquareReply className="size-3.5" /> Phản hồi từ cơ sở
                  </p>
                  <p className="mt-1 text-ink/75">{reply.content}</p>
                </div>
              )}
            </li>
          );
        })}
        {limit < reviews.length && (
          <Button variant="outline" onClick={() => setLimit((l) => l + 5)}>
            Xem thêm đánh giá
          </Button>
        )}
      </ul>
    </div>
  );
}
