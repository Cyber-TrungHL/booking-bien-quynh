import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Flag, MessageSquare, Star } from 'lucide-react';
import { PageHeader, Card, Badge, EmptyState } from '@/components/ui/primitives';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/dialog';
import { Field, NativeSelect, Textarea } from '@/components/ui/form';
import { useLive } from '@/hooks/useData';
import { db } from '@/database/db';
import { replyReview, reportReview } from '@/services/adminService';
import { useActor } from '@/stores/authStore';
import { SERVICE_KIND_LABEL } from '@/constants/labels';
import type { Review } from '@/types/models';
import { formatDate } from '@/utils/date';
import { cn } from '@/utils/format';
import { errMsg, usePartnerId } from '../usePartnerData';
import { AdminPartnerPicker, Bar } from '../components/shared';

function Stars({ n }: { n: number }) {
  return (
    <span className="inline-flex" aria-label={`${n} sao`}>
      {[1, 2, 3, 4, 5].map((i) => <Star key={i} className={cn('size-4', i <= n ? 'fill-sunset text-sunset' : 'text-slate-300')} />)}
    </span>
  );
}

export default function PartnerReviews() {
  const actor = useActor();
  const pid = usePartnerId();
  const data = useLive(async () => {
    const reviews = (await db.reviews.where('partnerId').equals(pid).toArray()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const replies = await db.reviewReplies.where('partnerId').equals(pid).toArray();
    const [props, rests, tours] = await Promise.all([
      db.properties.where('partnerId').equals(pid).toArray(),
      db.restaurants.where('partnerId').equals(pid).toArray(),
      db.tours.where('partnerId').equals(pid).toArray(),
    ]);
    const names = new Map<string, string>([...props, ...rests, ...tours].map((s) => [s.id, s.name]));
    return { reviews, replies, names };
  }, [pid]);
  const [stars, setStars] = useState(0);
  const [service, setService] = useState('');
  const [onlyUnreplied, setOnlyUnreplied] = useState(false);
  const [replyFor, setReplyFor] = useState<Review | null>(null);
  const [reportFor, setReportFor] = useState<Review | null>(null);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);

  const published = (data?.reviews ?? []).filter((r) => r.status !== 'hidden');
  const avg = published.length ? published.reduce((s, r) => s + r.rating, 0) / published.length : 0;
  const dist = [5, 4, 3, 2, 1].map((n) => [n, published.filter((r) => r.rating === n).length] as const);
  const repliedIds = new Set((data?.replies ?? []).map((r) => r.reviewId));
  const list = useMemo(
    () => (data?.reviews ?? []).filter((r) => (!stars || r.rating === stars) && (!service || r.serviceId === service) && (!onlyUnreplied || !repliedIds.has(r.id))),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data, stars, service, onlyUnreplied],
  );

  const submit = async () => {
    setBusy(true);
    try {
      if (replyFor) {
        await replyReview(replyFor.id, pid, text.trim(), actor);
        toast.success('Đã gửi phản hồi');
        setReplyFor(null);
      } else if (reportFor) {
        await reportReview(reportFor.id, text.trim(), actor);
        toast.success('Đã báo cáo nội dung tới quản trị viên');
        setReportFor(null);
      }
      setText('');
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <AdminPartnerPicker />
      <PageHeader eyebrow="Vận hành" title="Đánh giá khách hàng" description="Theo dõi điểm đánh giá, phản hồi khách và báo cáo nội dung không phù hợp." />
      <div className="mb-6 grid gap-4 lg:grid-cols-[280px_1fr]">
        <Card className="p-6 text-center">
          <p className="text-5xl font-bold text-ocean-deep tabular-nums">{avg.toFixed(1)}</p>
          <div className="mt-2 flex justify-center"><Stars n={Math.round(avg)} /></div>
          <p className="mt-1 text-sm text-muted">{published.length} đánh giá</p>
        </Card>
        <Card className="space-y-2 p-6">
          {dist.map(([n, c]) => (
            <button key={n} onClick={() => setStars(stars === n ? 0 : n)} className={cn('flex w-full items-center gap-3 rounded-lg px-2 py-1 text-sm hover:bg-slate-50', stars === n && 'bg-aqua/20')}>
              <span className="w-10 text-left">{n} ★</span>
              <Bar value={c} max={published.length} className="flex-1" />
              <span className="w-10 text-right tabular-nums text-muted">{c}</span>
            </button>
          ))}
        </Card>
      </div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <NativeSelect className="h-10 w-auto min-w-60" value={service} onChange={(e) => setService(e.target.value)} aria-label="Lọc theo dịch vụ">
          <option value="">Tất cả dịch vụ</option>
          {[...(data?.names.entries() ?? [])].map(([id, n]) => <option key={id} value={id}>{n}</option>)}
        </NativeSelect>
        <Button size="sm" variant={onlyUnreplied ? 'primary' : 'outline'} onClick={() => setOnlyUnreplied(!onlyUnreplied)}>Chưa phản hồi</Button>
        {stars > 0 && <Button size="sm" variant="ghost" onClick={() => setStars(0)}>Bỏ lọc {stars}★</Button>}
      </div>
      {list.length === 0 && <EmptyState title="Không có đánh giá phù hợp" />}
      <div className="space-y-3">
        {list.map((r) => {
          const reply = data?.replies.find((x) => x.reviewId === r.id);
          return (
            <Card key={r.id} className="p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2"><Stars n={r.rating} /><span className="font-semibold">{r.title}</span></div>
                  <p className="text-xs text-muted">{r.authorName} · {formatDate(r.createdAt)} · {data?.names.get(r.serviceId) ?? r.serviceId} · {SERVICE_KIND_LABEL[r.serviceKind]}</p>
                </div>
                <div className="flex gap-2">
                  {r.status === 'reported' && <Badge tone="warning">Đã báo cáo</Badge>}
                  {r.status === 'hidden' && <Badge tone="danger">Đã ẩn</Badge>}
                  {r.isDemo && <Badge>Demo</Badge>}
                </div>
              </div>
              <p className="mt-3 text-sm leading-6 text-ink/80">{r.content}</p>
              {reply && (
                <div className="mt-3 rounded-xl border-l-4 border-ocean bg-aqua/10 p-3 text-sm">
                  <p className="text-xs font-semibold text-ocean">Phản hồi của bạn · {formatDate(reply.updatedAt)}</p>
                  <p className="mt-1">{reply.content}</p>
                </div>
              )}
              <div className="mt-3 flex flex-wrap gap-2">
                <Button size="sm" variant="outline" onClick={() => { setReplyFor(r); setText(reply?.content ?? ''); }}><MessageSquare /> {reply ? 'Sửa phản hồi' : 'Phản hồi'}</Button>
                {r.status === 'published' && <Button size="sm" variant="ghost" onClick={() => { setReportFor(r); setText(''); }}><Flag /> Báo cáo</Button>}
              </div>
            </Card>
          );
        })}
      </div>
      <Modal
        open={!!replyFor || !!reportFor}
        onOpenChange={(o) => { if (!o) { setReplyFor(null); setReportFor(null); } }}
        title={replyFor ? 'Phản hồi đánh giá' : 'Báo cáo nội dung không phù hợp'}
        description={(replyFor ?? reportFor)?.title}
        footer={<Button loading={busy} onClick={submit} variant={reportFor ? 'danger' : 'primary'}>{replyFor ? 'Gửi phản hồi' : 'Gửi báo cáo'}</Button>}
      >
        <Field label={replyFor ? 'Nội dung phản hồi' : 'Lý do báo cáo'} required>
          {(id) => <Textarea id={id} rows={4} value={text} onChange={(e) => setText(e.target.value)} placeholder={replyFor ? 'Cảm ơn quý khách…' : 'VD: Nội dung xúc phạm / không liên quan'} />}
        </Field>
      </Modal>
    </div>
  );
}
