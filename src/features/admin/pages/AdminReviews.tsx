import { useMemo, useState } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import { Eye, EyeOff, Star } from 'lucide-react';
import { PageHeader, Badge, Tabs, TabsList, TabsTrigger, StatCard } from '@/components/ui/primitives';
import { Button } from '@/components/ui/button';
import { DataTable } from '@/components/ui/data-table';
import { Modal } from '@/components/ui/dialog';
import { useLive } from '@/hooks/useData';
import { db } from '@/database/db';
import { useActor } from '@/stores/authStore';
import { moderateReview } from '@/services/adminService';
import { SERVICE_KIND_LABEL } from '@/constants/labels';
import type { Review, ReviewReply } from '@/types/models';
import { formatDate, formatDateTime } from '@/utils/date';
import { useRun } from '../shared';

type Row = Review & { serviceName: string; reply?: ReviewReply };

export default function AdminReviews() {
  const actor = useActor();
  const { busy, run } = useRun();
  const [filter, setFilter] = useState<'all' | Review['status']>('all');
  const [open, setOpen] = useState<Row | null>(null);
  const data = useLive(async () => {
    const [reviews, replies, props, rests, tours] = await Promise.all([db.reviews.toArray(), db.reviewReplies.toArray(), db.properties.toArray(), db.restaurants.toArray(), db.tours.toArray()]);
    const names = new Map<string, string>([...props, ...rests, ...tours].map((s) => [s.id, s.name]));
    const rp = new Map(replies.map((r) => [r.reviewId, r]));
    return reviews.map<Row>((r) => ({ ...r, serviceName: names.get(r.serviceId) ?? r.serviceId, reply: rp.get(r.id) })).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, []);
  const rows = useMemo(() => data?.filter((r) => filter === 'all' || r.status === filter), [data, filter]);
  const avg = data?.length ? (data.reduce((s, r) => s + r.rating, 0) / data.length).toFixed(2) : '—';
  const n = (s: Review['status']) => data?.filter((r) => r.status === s).length ?? 0;

  const toggle = (r: Row) => run(() => moderateReview(r.id, r.status === 'hidden' ? 'published' : 'hidden', actor), r.status === 'hidden' ? 'Đã hiển thị lại đánh giá' : 'Đã ẩn đánh giá');

  const cols: ColumnDef<Row, unknown>[] = [
    { header: 'Điểm', accessorKey: 'rating', cell: ({ row }) => <span className="inline-flex items-center gap-1 font-bold text-ocean-deep">{row.original.rating}<Star className="size-3.5 fill-sunset text-sunset" /></span> },
    { header: 'Nội dung', accessorKey: 'title', cell: ({ row }) => <div className="max-w-72"><p className="truncate font-semibold">{row.original.title}</p><p className="truncate text-xs text-muted">{row.original.content}</p></div> },
    { header: 'Dịch vụ', accessorKey: 'serviceName', cell: ({ row }) => <div><p className="max-w-48 truncate">{row.original.serviceName}</p><p className="text-xs text-muted">{SERVICE_KIND_LABEL[row.original.serviceKind]}</p></div> },
    { header: 'Tác giả', accessorKey: 'authorName' },
    { header: 'Ngày', accessorKey: 'createdAt', cell: ({ row }) => formatDate(row.original.createdAt) },
    { header: 'Trạng thái', accessorKey: 'status', cell: ({ row }) => <Badge tone={row.original.status === 'published' ? 'success' : row.original.status === 'reported' ? 'warning' : 'neutral'}>{{ published: 'Hiển thị', reported: 'Bị báo cáo', hidden: 'Đã ẩn' }[row.original.status]}</Badge> },
    {
      id: 'act',
      header: '',
      cell: ({ row }) => (
        <span onClick={(e) => e.stopPropagation()}>
          <Button size="icon-sm" variant="ghost" aria-label={row.original.status === 'hidden' ? 'Hiện' : 'Ẩn'} loading={busy} onClick={() => toggle(row.original)}>
            {row.original.status === 'hidden' ? <Eye /> : <EyeOff />}
          </Button>
        </span>
      ),
    },
  ];

  return (
    <div>
      <PageHeader eyebrow="Kiểm duyệt nội dung" title="Đánh giá khách hàng" description="Xử lý đánh giá bị báo cáo, ẩn nội dung không phù hợp. Điểm trung bình dịch vụ được tính lại tự động." />
      <div className="mb-5 grid gap-4 sm:grid-cols-4">
        <StatCard label="Tổng đánh giá" value={data?.length ?? 0} />
        <StatCard label="Điểm trung bình" value={avg} tone="sunset" />
        <StatCard label="Bị báo cáo" value={n('reported')} tone="red" />
        <StatCard label="Đã ẩn" value={n('hidden')} tone="navy" />
      </div>
      <Tabs value={filter} onValueChange={(v) => setFilter(v as typeof filter)}>
        <TabsList className="mb-4">
          <TabsTrigger value="all">Tất cả</TabsTrigger>
          <TabsTrigger value="reported">Bị báo cáo ({n('reported')})</TabsTrigger>
          <TabsTrigger value="published">Hiển thị</TabsTrigger>
          <TabsTrigger value="hidden">Đã ẩn</TabsTrigger>
        </TabsList>
      </Tabs>
      <DataTable data={rows} columns={cols} searchText={(r) => `${r.title} ${r.content} ${r.serviceName} ${r.authorName}`} onRowClick={setOpen} />
      <Modal
        open={!!open}
        onOpenChange={(o) => !o && setOpen(null)}
        title={open?.title ?? 'Đánh giá'}
        description={open ? `${open.authorName} · ${formatDateTime(open.createdAt)}` : undefined}
        footer={
          open && (
            <>
              {open.status !== 'published' && (
                <Button variant="success" loading={busy} onClick={() => run(() => moderateReview(open.id, 'published', actor), 'Đã hiển thị đánh giá').then(() => setOpen(null))}>
                  Hiển thị
                </Button>
              )}
              {open.status !== 'hidden' && (
                <Button variant="danger" loading={busy} onClick={() => run(() => moderateReview(open.id, 'hidden', actor), 'Đã ẩn đánh giá').then(() => setOpen(null))}>
                  Ẩn đánh giá
                </Button>
              )}
            </>
          )
        }
      >
        {open && (
          <div className="space-y-3 text-sm">
            <p className="flex items-center gap-1 font-bold">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star key={i} className={`size-4 ${i < open.rating ? 'fill-sunset text-sunset' : 'text-slate-300'}`} />
              ))}
            </p>
            <p>{open.content}</p>
            <p className="text-xs text-muted">
              {open.serviceName} · {open.bookingId ? `Booking ${open.bookingId}` : 'Đánh giá demo (không gắn booking)'}
            </p>
            {open.reportReason && <p className="rounded-xl bg-amber-50 p-3 text-amber-800">Lý do báo cáo: {open.reportReason}</p>}
            {open.reply && (
              <div className="rounded-xl bg-aqua/15 p-3">
                <p className="text-xs font-semibold text-ocean">Phản hồi của đối tác</p>
                <p>{open.reply.content}</p>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
