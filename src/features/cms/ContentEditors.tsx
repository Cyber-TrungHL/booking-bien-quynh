import { useState } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import { Pencil, Plus, Trash2, ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Card, CardHeader, Badge, Switch, Checkbox } from '@/components/ui/primitives';
import { Button } from '@/components/ui/button';
import { DataTable } from '@/components/ui/data-table';
import { Modal, ConfirmDialog } from '@/components/ui/dialog';
import { Field, Input, NativeSelect, Textarea } from '@/components/ui/form';
import { SceneImage } from '@/components/media/SceneImage';
import { useLive } from '@/hooks/useData';
import { db } from '@/database/db';
import { useActor } from '@/stores/authStore';
import { deleteEntity, saveEntity } from '@/services/catalogService';
import type { Banner, BlogPost, Destination } from '@/types/models';
import { formatDate, nowISO } from '@/utils/date';
import { slugify } from '@/utils/format';
import { BLOG_CATEGORIES } from '@/data/seed/content';
import { ImagePicker, useRun } from '@/features/admin/shared';

const DEST_CATEGORY: Record<Destination['category'], string> = { beach: 'Bãi biển', village: 'Làng chài', culture: 'Văn hoá', food: 'Ẩm thực', nature: 'Thiên nhiên', viewpoint: 'Điểm ngắm cảnh' };
const PLACEMENT: Record<Banner['placement'], string> = { home_hero: 'Hero trang chủ', home_cta: 'CTA trang chủ', promo_strip: 'Dải khuyến mãi' };

function DeleteButton({ onConfirm, label }: { onConfirm: () => Promise<boolean>; label: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button size="icon-sm" variant="ghost" aria-label={`Xoá ${label}`} onClick={() => setOpen(true)}>
        <Trash2 />
      </Button>
      <ConfirmDialog open={open} onOpenChange={setOpen} danger title={`Xoá ${label}?`} confirmLabel="Xoá" onConfirm={() => onConfirm().then(() => setOpen(false))}>
        <p className="text-sm text-muted">Nội dung sẽ bị xoá khỏi website. Thao tác được ghi vào nhật ký hệ thống.</p>
      </ConfirmDialog>
    </>
  );
}

/* ====================== BANNERS ====================== */
export function BannersEditor() {
  const banners = useLive(() => db.banners.toArray(), []);
  const actor = useActor();
  const { busy, run } = useRun();
  const [edit, setEdit] = useState<Partial<Banner> | null>(null);
  const blank: Partial<Banner> = { placement: 'promo_strip', title: '', subtitle: '', ctaLabel: 'Xem ngay', ctaLink: '/stays', image: { scene: 'beach', seed: 5, alt: '' }, active: true, sortOrder: 0 };
  const save = () => {
    if (!edit?.title?.trim()) return run(async () => { throw new Error('Vui lòng nhập tiêu đề banner.'); });
    return run(() => saveEntity('banners', { ...(edit as Banner) }, actor), 'Đã lưu banner').then((ok) => ok && setEdit(null));
  };
  return (
    <Card>
      <CardHeader title="Banner" description="Banner hero, CTA và dải khuyến mãi trên trang chủ." action={<Button size="sm" onClick={() => setEdit(blank)}><Plus /> Thêm banner</Button>} />
      <div className="divide-y divide-line">
        {banners?.map((b) => (
          <div key={b.id} className="flex flex-wrap items-center gap-4 px-5 py-4">
            <SceneImage image={b.image} className="h-16 w-28 shrink-0 rounded-xl" />
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{b.title}</p>
              <p className="truncate text-xs text-muted">{b.subtitle}</p>
              <Badge tone="sand" className="mt-1">{PLACEMENT[b.placement]}</Badge>
            </div>
            <Switch checked={b.active} onCheckedChange={(v) => run(() => saveEntity('banners', { ...b, active: v }, actor), v ? 'Đã bật banner' : 'Đã tắt banner')} label={b.active ? 'Đang bật' : 'Đang tắt'} />
            <Button size="icon-sm" variant="ghost" aria-label="Sửa" onClick={() => setEdit(b)}><Pencil /></Button>
            <DeleteButton label="banner" onConfirm={() => run(() => deleteEntity('banners', b.id, actor), 'Đã xoá banner')} />
          </div>
        ))}
      </div>
      <Modal open={!!edit} onOpenChange={(o) => !o && setEdit(null)} title={edit?.id ? 'Sửa banner' : 'Thêm banner'} size="lg" footer={<Button loading={busy} onClick={save}>Lưu banner</Button>}>
        {edit && (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Vị trí">
                {(id) => (
                  <NativeSelect id={id} value={edit.placement} onChange={(e) => setEdit({ ...edit, placement: e.target.value as Banner['placement'] })}>
                    {Object.entries(PLACEMENT).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </NativeSelect>
                )}
              </Field>
              <Field label="Thứ tự">{(id) => <Input id={id} type="number" value={edit.sortOrder ?? 0} onChange={(e) => setEdit({ ...edit, sortOrder: Number(e.target.value) })} />}</Field>
              <Field label="Tiêu đề" required className="sm:col-span-2">{(id) => <Input id={id} value={edit.title ?? ''} onChange={(e) => setEdit({ ...edit, title: e.target.value })} />}</Field>
              <Field label="Mô tả" className="sm:col-span-2">{(id) => <Input id={id} value={edit.subtitle ?? ''} onChange={(e) => setEdit({ ...edit, subtitle: e.target.value })} />}</Field>
              <Field label="Nhãn nút">{(id) => <Input id={id} value={edit.ctaLabel ?? ''} onChange={(e) => setEdit({ ...edit, ctaLabel: e.target.value })} />}</Field>
              <Field label="Liên kết (vd /stays)">{(id) => <Input id={id} value={edit.ctaLink ?? ''} onChange={(e) => setEdit({ ...edit, ctaLink: e.target.value })} />}</Field>
            </div>
            <ImagePicker value={edit.image!} onChange={(image) => setEdit({ ...edit, image })} />
            <Switch checked={edit.active ?? true} onCheckedChange={(v) => setEdit({ ...edit, active: v })} label="Hiển thị" />
          </div>
        )}
      </Modal>
    </Card>
  );
}

/* ====================== DESTINATIONS ====================== */
export function DestinationsEditor() {
  const list = useLive(() => db.destinations.toArray(), []);
  const actor = useActor();
  const { busy, run } = useRun();
  const [edit, setEdit] = useState<Partial<Destination> | null>(null);
  const blank: Partial<Destination> = { name: '', category: 'beach', shortDescription: '', description: '', highlights: [], bestTime: '', location: { lat: 19.13, lng: 105.72, approximate: true }, cover: { scene: 'beach', seed: 900, alt: '' }, featured: false, needsVerification: true, status: 'published' };
  const save = () => {
    if (!edit?.name?.trim()) return run(async () => { throw new Error('Vui lòng nhập tên điểm đến.'); });
    return run(() => saveEntity('destinations', { ...({ ...edit, slug: edit.slug || slugify(edit.name!) } as Destination) }, actor), 'Đã lưu điểm đến').then((ok) => ok && setEdit(null));
  };
  const cols: ColumnDef<Destination, unknown>[] = [
    { header: 'Điểm đến', accessorKey: 'name', cell: ({ row }) => <div className="flex items-center gap-3"><SceneImage image={row.original.cover} className="size-11 shrink-0 rounded-xl" /><span className="font-semibold">{row.original.name}</span></div> },
    { header: 'Loại', accessorKey: 'category', cell: ({ row }) => DEST_CATEGORY[row.original.category] },
    { header: 'Nổi bật', accessorKey: 'featured', cell: ({ row }) => <Switch checked={row.original.featured} onCheckedChange={(v) => run(() => saveEntity('destinations', { ...row.original, featured: v }, actor), 'Đã cập nhật')} /> },
    { header: 'Trạng thái', accessorKey: 'status', cell: ({ row }) => <Badge tone={row.original.status === 'published' ? 'success' : 'neutral'}>{row.original.status === 'published' ? 'Hiển thị' : 'Ẩn'}</Badge> },
    {
      id: 'act',
      header: '',
      cell: ({ row }) => (
        <div className="flex justify-end gap-1">
          <Button asChild size="icon-sm" variant="ghost" aria-label="Xem"><Link to={`/destinations/${row.original.slug}`} target="_blank"><ExternalLink /></Link></Button>
          <Button size="icon-sm" variant="ghost" aria-label="Sửa" onClick={() => setEdit(row.original)}><Pencil /></Button>
          <DeleteButton label="điểm đến" onConfirm={() => run(() => deleteEntity('destinations', row.original.id, actor), 'Đã xoá điểm đến')} />
        </div>
      ),
    },
  ];
  return (
    <Card>
      <CardHeader title="Địa điểm nổi bật / điểm đến" description="Nội dung chưa có nguồn xác thực nên đánh dấu “Cần xác minh”." action={<Button size="sm" onClick={() => setEdit(blank)}><Plus /> Thêm điểm đến</Button>} />
      <div className="p-4">
        <DataTable data={list} columns={cols} searchText={(d) => d.name} />
      </div>
      <Modal open={!!edit} onOpenChange={(o) => !o && setEdit(null)} title={edit?.id ? 'Sửa điểm đến' : 'Thêm điểm đến'} size="lg" footer={<Button loading={busy} onClick={save}>Lưu</Button>}>
        {edit && (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Tên" required>{(id) => <Input id={id} value={edit.name ?? ''} onChange={(e) => setEdit({ ...edit, name: e.target.value })} />}</Field>
              <Field label="Loại">
                {(id) => (
                  <NativeSelect id={id} value={edit.category} onChange={(e) => setEdit({ ...edit, category: e.target.value as Destination['category'] })}>
                    {Object.entries(DEST_CATEGORY).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </NativeSelect>
                )}
              </Field>
              <Field label="Mô tả ngắn" className="sm:col-span-2">{(id) => <Input id={id} value={edit.shortDescription ?? ''} onChange={(e) => setEdit({ ...edit, shortDescription: e.target.value })} />}</Field>
              <Field label="Mô tả chi tiết" className="sm:col-span-2">{(id) => <Textarea id={id} rows={4} value={edit.description ?? ''} onChange={(e) => setEdit({ ...edit, description: e.target.value })} />}</Field>
              <Field label="Điểm nổi bật (phân cách bằng dấu phẩy)">{(id) => <Input id={id} value={(edit.highlights ?? []).join(', ')} onChange={(e) => setEdit({ ...edit, highlights: e.target.value.split(',').map((x) => x.trim()).filter(Boolean) })} />}</Field>
              <Field label="Thời điểm đẹp">{(id) => <Input id={id} value={edit.bestTime ?? ''} onChange={(e) => setEdit({ ...edit, bestTime: e.target.value })} />}</Field>
              <Field label="Vĩ độ (minh hoạ)">{(id) => <Input id={id} type="number" step="0.0001" value={edit.location?.lat ?? 0} onChange={(e) => setEdit({ ...edit, location: { ...edit.location!, lat: Number(e.target.value) } })} />}</Field>
              <Field label="Kinh độ (minh hoạ)">{(id) => <Input id={id} type="number" step="0.0001" value={edit.location?.lng ?? 0} onChange={(e) => setEdit({ ...edit, location: { ...edit.location!, lng: Number(e.target.value) } })} />}</Field>
            </div>
            <ImagePicker value={edit.cover!} onChange={(cover) => setEdit({ ...edit, cover })} />
            <div className="flex flex-wrap gap-5">
              <Checkbox checked={!!edit.featured} onCheckedChange={(v) => setEdit({ ...edit, featured: v })} label="Nổi bật trên trang chủ" />
              <Checkbox checked={!!edit.needsVerification} onCheckedChange={(v) => setEdit({ ...edit, needsVerification: v })} label="Nội dung cần xác minh" />
              <Checkbox checked={edit.status === 'published'} onCheckedChange={(v) => setEdit({ ...edit, status: v ? 'published' : 'hidden' })} label="Hiển thị" />
            </div>
          </div>
        )}
      </Modal>
    </Card>
  );
}

/* ====================== BLOG ====================== */
export function BlogEditor() {
  const posts = useLive(() => db.blogPosts.orderBy('publishedAt').reverse().toArray(), []);
  const actor = useActor();
  const { busy, run } = useRun();
  const [edit, setEdit] = useState<Partial<BlogPost> | null>(null);
  const blank = (): Partial<BlogPost> => ({ title: '', category: BLOG_CATEGORIES[0], excerpt: '', content: '## Tiêu đề mục\nNội dung đoạn văn…', author: 'Ban biên tập Biển Quỳnh (Demo)', readMinutes: 3, tags: [], cover: { scene: 'beach', seed: 950, alt: '' }, featured: false, status: 'draft', publishedAt: nowISO() });
  const save = () => {
    if (!edit?.title?.trim() || !edit.content?.trim()) return run(async () => { throw new Error('Vui lòng nhập tiêu đề và nội dung.'); });
    const words = edit.content.split(/\s+/).length;
    return run(() => saveEntity('blogPosts', { ...({ ...edit, slug: edit.slug || slugify(edit.title!), readMinutes: Math.max(1, Math.round(words / 200)) } as BlogPost) }, actor), 'Đã lưu bài viết').then((ok) => ok && setEdit(null));
  };
  const cols: ColumnDef<BlogPost, unknown>[] = [
    { header: 'Bài viết', accessorKey: 'title', cell: ({ row }) => <div className="flex items-center gap-3"><SceneImage image={row.original.cover} className="size-11 shrink-0 rounded-xl" /><div className="min-w-0 max-w-80"><p className="truncate font-semibold">{row.original.title}</p><p className="truncate text-xs text-muted">{row.original.excerpt}</p></div></div> },
    { header: 'Danh mục', accessorKey: 'category' },
    { header: 'Ngày đăng', accessorKey: 'publishedAt', cell: ({ row }) => formatDate(row.original.publishedAt) },
    { header: 'Trạng thái', accessorKey: 'status', cell: ({ row }) => <Badge tone={row.original.status === 'published' ? 'success' : row.original.status === 'draft' ? 'warning' : 'neutral'}>{{ published: 'Đã đăng', draft: 'Nháp', hidden: 'Ẩn' }[row.original.status]}</Badge> },
    {
      id: 'act',
      header: '',
      cell: ({ row }) => (
        <div className="flex justify-end gap-1">
          <Button asChild size="icon-sm" variant="ghost" aria-label="Xem"><Link to={`/blog/${row.original.slug}`} target="_blank"><ExternalLink /></Link></Button>
          <Button size="icon-sm" variant="ghost" aria-label="Sửa" onClick={() => setEdit(row.original)}><Pencil /></Button>
          <DeleteButton label="bài viết" onConfirm={() => run(() => deleteEntity('blogPosts', row.original.id, actor), 'Đã xoá bài viết')} />
        </div>
      ),
    },
  ];
  return (
    <Card>
      <CardHeader title="Bài viết & cẩm nang" description="Nội dung hỗ trợ cú pháp đơn giản: “## ” cho tiêu đề mục, “- ” cho danh sách, “> ” cho trích dẫn." action={<Button size="sm" onClick={() => setEdit(blank())}><Plus /> Viết bài mới</Button>} />
      <div className="p-4">
        <DataTable data={posts} columns={cols} searchText={(p) => `${p.title} ${p.category} ${p.tags.join(' ')}`} />
      </div>
      <Modal open={!!edit} onOpenChange={(o) => !o && setEdit(null)} title={edit?.id ? 'Sửa bài viết' : 'Bài viết mới'} size="xl" footer={<Button loading={busy} onClick={save}>Lưu bài viết</Button>}>
        {edit && (
          <div className="space-y-4">
            <Field label="Tiêu đề" required>{(id) => <Input id={id} value={edit.title ?? ''} onChange={(e) => setEdit({ ...edit, title: e.target.value })} />}</Field>
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Danh mục">
                {(id) => (
                  <NativeSelect id={id} value={edit.category} onChange={(e) => setEdit({ ...edit, category: e.target.value })}>
                    {BLOG_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </NativeSelect>
                )}
              </Field>
              <Field label="Trạng thái">
                {(id) => (
                  <NativeSelect id={id} value={edit.status} onChange={(e) => setEdit({ ...edit, status: e.target.value as BlogPost['status'] })}>
                    <option value="draft">Nháp</option>
                    <option value="published">Đăng</option>
                    <option value="hidden">Ẩn</option>
                  </NativeSelect>
                )}
              </Field>
              <Field label="Tác giả">{(id) => <Input id={id} value={edit.author ?? ''} onChange={(e) => setEdit({ ...edit, author: e.target.value })} />}</Field>
            </div>
            <Field label="Tóm tắt">{(id) => <Textarea id={id} value={edit.excerpt ?? ''} onChange={(e) => setEdit({ ...edit, excerpt: e.target.value })} />}</Field>
            <Field label="Nội dung">{(id) => <Textarea id={id} rows={12} className="font-mono text-[13px]" value={edit.content ?? ''} onChange={(e) => setEdit({ ...edit, content: e.target.value })} />}</Field>
            <Field label="Thẻ (phân cách bằng dấu phẩy)">{(id) => <Input id={id} value={(edit.tags ?? []).join(', ')} onChange={(e) => setEdit({ ...edit, tags: e.target.value.split(',').map((x) => x.trim()).filter(Boolean) })} />}</Field>
            <ImagePicker value={edit.cover!} onChange={(cover) => setEdit({ ...edit, cover })} label="Ảnh bìa" />
            <Checkbox checked={!!edit.featured} onCheckedChange={(v) => setEdit({ ...edit, featured: v })} label="Bài viết nổi bật" />
          </div>
        )}
      </Modal>
    </Card>
  );
}
