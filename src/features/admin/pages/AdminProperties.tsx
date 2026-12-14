import { useMemo, useState } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import { ExternalLink, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageHeader, Badge, Tabs, TabsList, TabsTrigger } from '@/components/ui/primitives';
import { Button } from '@/components/ui/button';
import { DataTable } from '@/components/ui/data-table';
import { Drawer } from '@/components/ui/dialog';
import { SceneImage } from '@/components/media/SceneImage';
import { useLive } from '@/hooks/useData';
import { db } from '@/database/db';
import { useActor } from '@/stores/authStore';
import { saveEntity } from '@/services/catalogService';
import { PROPERTY_TYPE_LABEL, CANCELLATION_LABEL } from '@/constants/labels';
import type { ModerationStatus, Property, PropertyImage } from '@/types/models';
import { formatVND } from '@/utils/format';
import { ModerationActions, ModerationBadge } from '../ModerationActions';
import { useRun } from '../shared';

type Row = Property & { partnerName: string; minPrice: number };

export default function AdminProperties() {
  const [filter, setFilter] = useState<'all' | ModerationStatus>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const data = useLive(async () => {
    const [props, partners, types] = await Promise.all([db.properties.toArray(), db.partners.toArray(), db.roomTypes.toArray()]);
    const pn = new Map(partners.map((p) => [p.id, p.businessName]));
    return props.map<Row>((p) => ({ ...p, partnerName: pn.get(p.partnerId) ?? p.partnerId, minPrice: Math.min(...types.filter((t) => t.propertyId === p.id).map((t) => t.basePrice), Infinity) }));
  }, []);
  const rows = useMemo(() => data?.filter((p) => filter === 'all' || p.moderation === filter), [data, filter]);

  const columns: ColumnDef<Row, unknown>[] = [
    {
      header: 'Cơ sở',
      accessorKey: 'name',
      cell: ({ row }) => (
        <div className="flex items-center gap-3">
          <SceneImage image={row.original.cover} className="size-12 shrink-0 rounded-xl" />
          <div className="min-w-0">
            <p className="flex items-center gap-1 truncate font-semibold">
              {row.original.name} {row.original.featured && <Star className="size-3.5 fill-sunset text-sunset" />}
            </p>
            <p className="truncate text-xs text-muted">{PROPERTY_TYPE_LABEL[row.original.type]} · {row.original.stars}★</p>
          </div>
        </div>
      ),
    },
    { header: 'Đối tác', accessorKey: 'partnerName' },
    { header: 'Giá từ', accessorKey: 'minPrice', cell: ({ row }) => (Number.isFinite(row.original.minPrice) ? formatVND(row.original.minPrice) : '—') },
    { header: 'Kinh doanh', accessorKey: 'status', cell: ({ row }) => <Badge tone={row.original.status === 'active' ? 'success' : 'neutral'}>{row.original.status === 'active' ? 'Hoạt động' : 'Tạm ngừng'}</Badge> },
    { header: 'Kiểm duyệt', accessorKey: 'moderation', cell: ({ row }) => <ModerationBadge status={row.original.moderation} /> },
  ];
  const n = (s: ModerationStatus) => data?.filter((p) => p.moderation === s).length ?? 0;

  return (
    <div>
      <PageHeader eyebrow="UC34" title="Kiểm duyệt cơ sở lưu trú" description="Duyệt, từ chối, ẩn cơ sở vi phạm, đặt nổi bật và kiểm duyệt hình ảnh." />
      <Tabs value={filter} onValueChange={(v) => setFilter(v as typeof filter)}>
        <TabsList className="mb-4">
          <TabsTrigger value="all">Tất cả ({data?.length ?? 0})</TabsTrigger>
          <TabsTrigger value="pending">Chờ duyệt ({n('pending')})</TabsTrigger>
          <TabsTrigger value="approved">Đã duyệt</TabsTrigger>
          <TabsTrigger value="hidden">Đã ẩn ({n('hidden')})</TabsTrigger>
          <TabsTrigger value="rejected">Từ chối</TabsTrigger>
        </TabsList>
      </Tabs>
      <DataTable data={rows} columns={columns} searchText={(p) => `${p.name} ${p.partnerName} ${p.area}`} onRowClick={(p) => setSelectedId(p.id)} searchPlaceholder="Tìm cơ sở, đối tác…" />
      <PropertyDrawer propertyId={selectedId} onClose={() => setSelectedId(null)} />
    </div>
  );
}

function PropertyDrawer({ propertyId, onClose }: { propertyId: string | null; onClose: () => void }) {
  const actor = useActor();
  const { run } = useRun();
  const data = useLive(async () => {
    if (!propertyId) return null;
    const p = await db.properties.get(propertyId);
    if (!p) return null;
    const [images, types] = await Promise.all([db.propertyImages.where('propertyId').equals(propertyId).sortBy('sortOrder'), db.roomTypes.where('propertyId').equals(propertyId).toArray()]);
    return { p, images, types };
  }, [propertyId]);
  const p = data?.p;
  const setImg = (img: PropertyImage, moderation: ModerationStatus) => run(() => saveEntity('propertyImages', { ...img, moderation }, actor), moderation === 'approved' ? 'Đã duyệt ảnh' : 'Đã ẩn ảnh');
  return (
    <Drawer open={!!propertyId} onOpenChange={(o) => !o && onClose()} title={p?.name ?? 'Cơ sở lưu trú'}>
      {p && data && (
        <div className="space-y-6">
          <SceneImage image={p.cover} className="aspect-video rounded-2xl" label />
          <div className="flex flex-wrap gap-2">
            <ModerationBadge status={p.moderation} />
            <Badge tone="sand">{PROPERTY_TYPE_LABEL[p.type]}</Badge>
            <Badge>{CANCELLATION_LABEL[p.cancellationPolicy]}</Badge>
          </div>
          <p className="text-sm text-ink/80">{p.description}</p>
          <p className="text-xs text-muted">{p.address}</p>
          <ModerationActions kind="stay" id={p.id} moderation={p.moderation} featured={p.featured} />
          <Button asChild variant="outline" size="sm">
            <Link to={`/stays/${p.slug}`} target="_blank">
              <ExternalLink /> Xem trên website
            </Link>
          </Button>
          <section>
            <h4 className="mb-2 text-sm font-bold text-ocean-deep">Kiểm duyệt hình ảnh</h4>
            <div className="grid grid-cols-2 gap-3">
              {data.images.map((img) => (
                <div key={img.id} className="overflow-hidden rounded-xl border border-line">
                  <SceneImage image={img.image} className={`aspect-[4/3] ${img.moderation === 'hidden' ? 'opacity-40' : ''}`} />
                  <div className="flex items-center justify-between gap-1 p-2">
                    <ModerationBadge status={img.moderation} />
                    {img.moderation === 'approved' ? (
                      <Button size="sm" variant="ghost" onClick={() => setImg(img, 'hidden')}>Ẩn</Button>
                    ) : (
                      <Button size="sm" variant="ghost" onClick={() => setImg(img, 'approved')}>Duyệt</Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
          <section>
            <h4 className="mb-2 text-sm font-bold text-ocean-deep">Loại phòng ({data.types.length})</h4>
            <ul className="space-y-1 text-sm">
              {data.types.map((t) => (
                <li key={t.id} className="flex justify-between rounded-xl bg-slate-50 px-3 py-2">
                  <span>{t.name}</span>
                  <span className="tabular-nums">{formatVND(t.basePrice)}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}
    </Drawer>
  );
}
