import { useState } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import { Star, ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageHeader, Badge, Tabs, TabsList, TabsTrigger, TabsContent, Switch } from '@/components/ui/primitives';
import { Button } from '@/components/ui/button';
import { DataTable } from '@/components/ui/data-table';
import { Drawer } from '@/components/ui/dialog';
import { SceneImage } from '@/components/media/SceneImage';
import { useLive } from '@/hooks/useData';
import { db } from '@/database/db';
import { useActor } from '@/stores/authStore';
import { saveEntity } from '@/services/catalogService';
import { EXPERIENCE_CATEGORY_LABEL } from '@/constants/labels';
import type { Destination, Restaurant, Tour } from '@/types/models';
import { formatVND } from '@/utils/format';
import { ModerationActions, ModerationBadge } from '../ModerationActions';
import { useRun } from '../shared';

type R = Restaurant & { partnerName: string };
type T = Tour & { partnerName: string };

export default function AdminServices() {
  const data = useLive(async () => {
    const [rests, tours, dests, partners] = await Promise.all([db.restaurants.toArray(), db.tours.toArray(), db.destinations.toArray(), db.partners.toArray()]);
    const pn = new Map(partners.map((p) => [p.id, p.businessName]));
    return {
      rests: rests.map<R>((r) => ({ ...r, partnerName: pn.get(r.partnerId) ?? r.partnerId })),
      tours: tours.map<T>((t) => ({ ...t, partnerName: pn.get(t.partnerId) ?? t.partnerId })),
      dests,
    };
  }, []);
  const [sel, setSel] = useState<{ kind: 'restaurant' | 'tour'; id: string } | null>(null);
  const actor = useActor();
  const { run } = useRun();

  const nameCell = (x: { name: string; cover: Destination['cover']; featured: boolean }, sub: string) => (
    <div className="flex items-center gap-3">
      <SceneImage image={x.cover} className="size-11 shrink-0 rounded-xl" />
      <div className="min-w-0">
        <p className="flex items-center gap-1 truncate font-semibold">
          {x.name} {x.featured && <Star className="size-3.5 fill-sunset text-sunset" />}
        </p>
        <p className="truncate text-xs text-muted">{sub}</p>
      </div>
    </div>
  );

  const restCols: ColumnDef<R, unknown>[] = [
    { header: 'Nhà hàng', accessorKey: 'name', cell: ({ row }) => nameCell(row.original, row.original.cuisine) },
    { header: 'Đối tác', accessorKey: 'partnerName' },
    { header: 'Giá', id: 'price', cell: ({ row }) => `${formatVND(row.original.priceFrom)} – ${formatVND(row.original.priceTo)}` },
    { header: 'Đánh giá', accessorKey: 'ratingAvg', cell: ({ row }) => `${row.original.ratingAvg || '—'} (${row.original.ratingCount})` },
    { header: 'Kiểm duyệt', accessorKey: 'moderation', cell: ({ row }) => <ModerationBadge status={row.original.moderation} /> },
  ];
  const tourCols: ColumnDef<T, unknown>[] = [
    { header: 'Tour / trải nghiệm', accessorKey: 'name', cell: ({ row }) => nameCell(row.original, EXPERIENCE_CATEGORY_LABEL[row.original.category]) },
    { header: 'Đối tác', accessorKey: 'partnerName' },
    { header: 'Giá NL', accessorKey: 'priceAdult', cell: ({ row }) => formatVND(row.original.priceAdult) },
    { header: 'Đánh giá', accessorKey: 'ratingAvg', cell: ({ row }) => `${row.original.ratingAvg || '—'} (${row.original.ratingCount})` },
    { header: 'Kiểm duyệt', accessorKey: 'moderation', cell: ({ row }) => <ModerationBadge status={row.original.moderation} /> },
  ];
  const destCols: ColumnDef<Destination, unknown>[] = [
    { header: 'Điểm đến', accessorKey: 'name', cell: ({ row }) => nameCell(row.original, row.original.shortDescription) },
    { header: 'Cần xác minh', accessorKey: 'needsVerification', cell: ({ row }) => (row.original.needsVerification ? <Badge tone="warning">Cần xác minh</Badge> : <Badge tone="success">Đã xác minh</Badge>) },
    {
      header: 'Nổi bật',
      accessorKey: 'featured',
      cell: ({ row }) => <Switch checked={row.original.featured} onCheckedChange={(v) => run(() => saveEntity('destinations', { ...row.original, featured: v }, actor), 'Đã cập nhật')} />,
    },
    {
      header: 'Hiển thị',
      accessorKey: 'status',
      cell: ({ row }) => <Switch checked={row.original.status === 'published'} onCheckedChange={(v) => run(() => saveEntity('destinations', { ...row.original, status: v ? 'published' : 'hidden' }, actor), v ? 'Đã hiển thị' : 'Đã ẩn nội dung')} />,
    },
  ];

  const selected = sel ? (sel.kind === 'restaurant' ? data?.rests.find((r) => r.id === sel.id) : data?.tours.find((t) => t.id === sel.id)) : undefined;

  return (
    <div>
      <PageHeader eyebrow="UC34" title="Quản lý dịch vụ" description="Kiểm duyệt nhà hàng, tour/trải nghiệm và nội dung điểm đến. Ẩn dịch vụ vi phạm, đặt dịch vụ nổi bật." />
      <Tabs defaultValue="restaurants">
        <TabsList className="mb-4">
          <TabsTrigger value="restaurants">Nhà hàng ({data?.rests.length ?? 0})</TabsTrigger>
          <TabsTrigger value="tours">Tour & trải nghiệm ({data?.tours.length ?? 0})</TabsTrigger>
          <TabsTrigger value="destinations">Điểm đến ({data?.dests.length ?? 0})</TabsTrigger>
        </TabsList>
        <TabsContent value="restaurants">
          <DataTable data={data?.rests} columns={restCols} searchText={(r) => `${r.name} ${r.partnerName} ${r.cuisine}`} onRowClick={(r) => setSel({ kind: 'restaurant', id: r.id })} />
        </TabsContent>
        <TabsContent value="tours">
          <DataTable data={data?.tours} columns={tourCols} searchText={(t) => `${t.name} ${t.partnerName}`} onRowClick={(t) => setSel({ kind: 'tour', id: t.id })} />
        </TabsContent>
        <TabsContent value="destinations">
          <DataTable data={data?.dests} columns={destCols} searchText={(d) => d.name} />
          <p className="mt-2 text-xs text-muted">Chỉnh sửa nội dung chi tiết điểm đến tại mục CMS nội dung.</p>
        </TabsContent>
      </Tabs>

      <Drawer open={!!selected} onOpenChange={(o) => !o && setSel(null)} title={selected?.name ?? 'Dịch vụ'}>
        {selected && sel && (
          <div className="space-y-5">
            <SceneImage image={selected.cover} className="aspect-video rounded-2xl" label />
            <ModerationBadge status={selected.moderation} />
            <p className="text-sm text-ink/80">{selected.description}</p>
            <p className="text-xs text-muted">Đối tác: {selected.partnerName}</p>
            <ModerationActions kind={sel.kind} id={selected.id} moderation={selected.moderation} featured={selected.featured} />
            <Button asChild variant="outline" size="sm">
              <Link to={`/${sel.kind === 'restaurant' ? 'restaurants' : 'tours'}/${selected.slug}`} target="_blank">
                <ExternalLink /> Xem trên website
              </Link>
            </Button>
          </div>
        )}
      </Drawer>
    </div>
  );
}
