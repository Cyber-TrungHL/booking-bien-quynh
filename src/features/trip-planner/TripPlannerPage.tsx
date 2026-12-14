import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core';
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { BedDouble, CalendarDays, Compass, FolderOpen, GripVertical, Minus, NotebookPen, Plus, Printer, Save, Search, Ticket, Trash2, Users, UtensilsCrossed } from 'lucide-react';
import { PageHero } from '@/components/layout/PageHero';
import { Button } from '@/components/ui/button';
import { Input, Label, Stepper } from '@/components/ui/form';
import { Badge, Card, EmptyState, Skeleton } from '@/components/ui/primitives';
import { ConfirmDialog, Modal } from '@/components/ui/dialog';
import { useLive } from '@/hooks/useData';
import { useAuthStore } from '@/stores/authStore';
import { db } from '@/database/db';
import { usePageTitle } from '@/app/SeoManager';
import { cn, formatVND, matchText } from '@/utils/format';
import { addDays, formatDate, formatDateTime, nowISO, todayISO } from '@/utils/date';
import { uid } from '@/utils/id';
import type { TripItemKind, TripPlan, TripPlanItem } from '@/types/models';

type Template = TripPlan['template'];
type PickKind = Exclude<TripItemKind, 'note'>;

interface Draft {
  id: string | null;
  name: string;
  template: Template;
  days: number;
  startDate: string;
  travelers: number;
  items: TripPlanItem[];
}

interface CatalogEntry {
  id: string;
  kind: PickKind;
  title: string;
  subtitle: string;
  /** Đơn giá dùng để ước tính: lưu trú = giá phòng thấp nhất/đêm; nhà hàng & tour = giá/người */
  unitPrice: number;
  tag: string;
  link: string;
}

const TEMPLATES: { id: Template; label: string; days: number }[] = [
  { id: '1d', label: '1 ngày', days: 1 },
  { id: '2d1n', label: '2 ngày 1 đêm', days: 2 },
  { id: '3d2n', label: '3 ngày 2 đêm', days: 3 },
  { id: 'custom', label: 'Tự thiết kế', days: 1 },
];

const KIND_META: Record<TripItemKind, { label: string; icon: typeof Compass; color: string }> = {
  destination: { label: 'Điểm đến', icon: Compass, color: 'bg-navy/10 text-navy' },
  stay: { label: 'Lưu trú', icon: BedDouble, color: 'bg-ocean/10 text-ocean' },
  restaurant: { label: 'Ăn uống', icon: UtensilsCrossed, color: 'bg-sunset/15 text-orange-700' },
  tour: { label: 'Trải nghiệm', icon: Ticket, color: 'bg-emerald-100 text-emerald-700' },
  note: { label: 'Ghi chú', icon: NotebookPen, color: 'bg-slate-100 text-slate-600' },
};

const DRAFT_KEY = 'bq.tripDraft';

function costFor(entry: CatalogEntry | undefined, travelers: number, days: number): number {
  if (!entry) return 0;
  if (entry.kind === 'stay') return entry.unitPrice * Math.ceil(travelers / 2) * Math.max(1, days - 1);
  if (entry.kind === 'restaurant' || entry.kind === 'tour') return entry.unitPrice * travelers;
  return 0;
}

function sortByTime(items: TripPlanItem[]) {
  return [...items].sort((a, b) => a.day - b.day || a.time.localeCompare(b.time));
}

/** Lịch trình mẫu – gắn với dịch vụ demo đang có trong hệ thống (nếu có). */
function buildTemplate(template: Template, catalog: CatalogEntry[], travelers: number): { days: number; items: TripPlanItem[] } {
  const days = TEMPLATES.find((t) => t.id === template)?.days ?? 1;
  const pick = (kind: PickKind, match?: (c: CatalogEntry) => boolean, skip = 0) => {
    const list = catalog.filter((c) => c.kind === kind && (!match || match(c)));
    return list[skip] ?? catalog.filter((c) => c.kind === kind)[skip];
  };
  const make = (day: number, time: string, kind: TripItemKind, fallbackTitle: string, entry?: CatalogEntry): TripPlanItem => ({
    id: uid('ti'),
    day,
    time,
    kind: entry ? kind : 'note',
    refId: entry?.id ?? null,
    title: entry ? `${fallbackTitle}: ${entry.title}` : fallbackTitle,
    estimatedCost: costFor(entry, travelers, days),
  });
  const beach = pick('destination', (c) => c.tag === 'beach');
  const village = pick('destination', (c) => c.tag === 'village');
  const view = pick('destination', (c) => c.tag === 'viewpoint');
  const food = pick('destination', (c) => c.tag === 'food');
  const stay = pick('stay');
  const lunch = pick('restaurant');
  const dinner = pick('restaurant', undefined, 1);
  const bbq = pick('tour', (c) => c.tag === 'bbq');
  const fishing = pick('tour', (c) => c.tag === 'fishing_with_locals' || c.tag === 'angling');

  if (template === '1d')
    return {
      days,
      items: [
        make(1, '05:00', 'destination', 'Đón bình minh', view ?? beach),
        make(1, '07:00', 'note', 'Ăn sáng món địa phương'),
        make(1, '09:00', 'destination', 'Tắm biển', beach),
        make(1, '12:00', 'restaurant', 'Bữa trưa hải sản', lunch),
        make(1, '16:00', 'destination', 'Dạo làng chài', village),
      ],
    };
  if (template === '2d1n')
    return {
      days,
      items: [
        make(1, '14:00', 'stay', 'Nhận phòng', stay),
        make(1, '16:00', 'destination', 'Tắm biển', beach),
        make(1, '19:00', 'tour', 'BBQ tối', bbq),
        make(2, '05:00', 'destination', 'Ngắm bình minh', view ?? beach),
        make(2, '06:30', 'destination', 'Chợ cá buổi sớm', food ?? village),
        make(2, '09:30', 'restaurant', 'Food tour', lunch),
        make(2, '12:00', 'note', 'Trả phòng'),
      ],
    };
  if (template === '3d2n')
    return {
      days,
      items: [
        make(1, '14:00', 'stay', 'Nhận phòng', stay),
        make(1, '17:00', 'destination', 'Ngắm hoàng hôn', view ?? beach),
        make(1, '19:00', 'restaurant', 'Bữa tối', dinner ?? lunch),
        make(2, '05:00', 'tour', 'Một ngày làm ngư dân', fishing),
        make(2, '12:00', 'restaurant', 'Bữa trưa hải sản', lunch),
        make(2, '19:00', 'tour', 'BBQ bãi biển', bbq),
        make(3, '07:00', 'destination', 'Khám phá làng chài', village),
        make(3, '10:00', 'note', 'Mua đặc sản làm quà'),
        make(3, '12:00', 'note', 'Trả phòng'),
      ],
    };
  return { days: 1, items: [] };
}

function emptyDraft(template: Template = 'custom'): Draft {
  return { id: null, name: 'Chuyến đi biển Quỳnh', template, days: TEMPLATES.find((t) => t.id === template)?.days ?? 1, startDate: addDays(todayISO(), 7), travelers: 2, items: [] };
}

function SortableItem({ item, onChange, onRemove }: { item: TripPlanItem; onChange: (patch: Partial<TripPlanItem>) => void; onRemove: () => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: item.id });
  const meta = KIND_META[item.kind];
  return (
    <li ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }} className={cn('flex items-start gap-2 rounded-2xl border border-line bg-white p-3', isDragging && 'relative z-10 shadow-lift')}>
      <button className="no-print mt-2 cursor-grab touch-none text-muted active:cursor-grabbing" aria-label={`Kéo để sắp xếp: ${item.title}`} {...attributes} {...listeners}>
        <GripVertical className="size-4" />
      </button>
      <span className={cn('mt-1 grid size-8 shrink-0 place-items-center rounded-xl', meta.color)} title={meta.label}>
        <meta.icon className="size-4" />
      </span>
      <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-[90px_1fr_130px]">
        <Input type="time" value={item.time} onChange={(e) => onChange({ time: e.target.value })} aria-label="Giờ" className="h-9 text-sm" />
        <Input value={item.title} onChange={(e) => onChange({ title: e.target.value })} aria-label="Tên hoạt động" className="h-9 text-sm font-medium" />
        <Input type="number" min={0} step={10000} value={item.estimatedCost} onChange={(e) => onChange({ estimatedCost: Math.max(0, Number(e.target.value) || 0) })} aria-label="Chi phí ước tính (VNĐ)" className="h-9 text-sm tabular-nums" />
        <Input value={item.note ?? ''} onChange={(e) => onChange({ note: e.target.value })} placeholder="Ghi chú…" aria-label="Ghi chú" className="h-9 text-xs sm:col-span-3" />
      </div>
      <button onClick={onRemove} className="no-print mt-2 text-muted transition hover:text-red-600" aria-label={`Xoá ${item.title}`}>
        <Trash2 className="size-4" />
      </button>
    </li>
  );
}

export default function TripPlannerPage() {
  usePageTitle('Lập lịch trình');
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const [draft, setDraft] = useState<Draft>(() => emptyDraft((params.get('template') as Template) ?? 'custom'));
  const [picker, setPicker] = useState<{ day: number } | null>(null);
  const [pickKind, setPickKind] = useState<PickKind>('destination');
  const [pickQ, setPickQ] = useState('');
  const [toDelete, setToDelete] = useState<TripPlan | null>(null);
  const [saving, setSaving] = useState(false);
  const initKey = useRef<string | null>(null);

  const catalog = useLive(async () => {
    const ok = <T extends { status: string; moderation: string }>(x: T) => x.status === 'active' && x.moderation === 'approved';
    const [props, types, rests, tours, dests] = await Promise.all([db.properties.toArray(), db.roomTypes.toArray(), db.restaurants.toArray(), db.tours.toArray(), db.destinations.toArray()]);
    const out: CatalogEntry[] = [
      ...dests.filter((d) => d.status === 'published').map((d): CatalogEntry => ({ id: d.id, kind: 'destination', title: d.name, subtitle: d.shortDescription, unitPrice: 0, tag: d.category, link: `/destinations/${d.slug}` })),
      ...props.filter(ok).map((p): CatalogEntry => {
        const prices = types.filter((t) => t.propertyId === p.id && t.status === 'active').map((t) => t.basePrice);
        return { id: p.id, kind: 'stay', title: p.name, subtitle: p.area, unitPrice: prices.length ? Math.min(...prices) : 0, tag: p.type, link: `/stays/${p.slug}` };
      }),
      ...rests.filter(ok).map((r): CatalogEntry => ({ id: r.id, kind: 'restaurant', title: r.name, subtitle: r.cuisine, unitPrice: r.priceFrom, tag: 'restaurant', link: `/restaurants/${r.slug}` })),
      ...tours.filter(ok).map((t): CatalogEntry => ({ id: t.id, kind: 'tour', title: t.name, subtitle: t.shortDescription, unitPrice: t.priceAdult, tag: t.category, link: `/${t.kind === 'tour' ? 'tours' : 'experiences'}/${t.slug}` })),
    ];
    return out;
  }, []);
  const byId = useMemo(() => new Map((catalog ?? []).map((c) => [c.id, c])), [catalog]);

  const saved = useLive(async () => (user ? (await db.tripPlans.where('userId').equals(user.id).toArray()).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)) : []), [user?.id]);

  // Khởi tạo theo ?template, ?restore=1 (sau khi đăng nhập), ?add=kind:id (từ trang chi tiết)
  const template = (params.get('template') as Template | null) ?? null;
  const restore = params.get('restore') === '1';
  const add = params.get('add');
  useEffect(() => {
    if (!catalog) return;
    const key = `${template}|${restore}|${add}`;
    if (initKey.current === key) return;
    initKey.current = key;
    let next: Draft | null = null;
    if (restore) {
      try {
        const raw = sessionStorage.getItem(DRAFT_KEY);
        if (raw) next = JSON.parse(raw) as Draft;
      } catch {
        next = null;
      }
    }
    if (!next && template && TEMPLATES.some((t) => t.id === template)) {
      const base = emptyDraft(template);
      const built = buildTemplate(template, catalog, base.travelers);
      next = { ...base, name: `Lịch trình ${TEMPLATES.find((t) => t.id === template)?.label}`, days: built.days, items: built.items };
    }
    if (add) {
      const [, refId] = add.split(':');
      const entry = catalog.find((c) => c.id === refId);
      const target = next ?? null;
      if (entry) {
        const item: TripPlanItem = { id: uid('ti'), day: 1, time: '09:00', kind: entry.kind, refId: entry.id, title: entry.title, estimatedCost: 0 };
        if (target) next = { ...target, items: [...target.items, { ...item, estimatedCost: costFor(entry, target.travelers, target.days) }] };
        else setDraft((d) => ({ ...d, items: [...d.items, { ...item, estimatedCost: costFor(entry, d.travelers, d.days) }] }));
        toast.success(`Đã thêm "${entry.title}" vào ngày 1`);
      }
    }
    if (next) setDraft(next);
    if (restore || add) {
      params.delete('restore');
      params.delete('add');
      setParams(params, { replace: true });
    }
  }, [catalog, template, restore, add, params, setParams]);

  const patch = (p: Partial<Draft>) => setDraft((d) => ({ ...d, ...p }));

  const setTravelers = (travelers: number) =>
    setDraft((d) => ({ ...d, travelers, items: d.items.map((it) => (it.refId && byId.get(it.refId) ? { ...it, estimatedCost: costFor(byId.get(it.refId), travelers, d.days) } : it)) }));

  const setDays = (days: number) =>
    setDraft((d) => ({
      ...d,
      days,
      template: d.template === 'custom' ? 'custom' : d.template,
      items: d.items.filter((it) => it.day <= days).map((it) => (it.kind === 'stay' && it.refId ? { ...it, estimatedCost: costFor(byId.get(it.refId), d.travelers, days) } : it)),
    }));

  const applyTemplate = (t: Template) => {
    if (!catalog) return;
    const built = buildTemplate(t, catalog, draft.travelers);
    setDraft((d) => ({ ...d, template: t, days: built.days, items: built.items }));
    params.set('template', t);
    initKey.current = `${t}|false|null`;
    setParams(params, { replace: true });
  };

  const updateItem = (id: string, p: Partial<TripPlanItem>) => setDraft((d) => ({ ...d, items: d.items.map((it) => (it.id === id ? { ...it, ...p } : it)) }));
  const removeItem = (id: string) => setDraft((d) => ({ ...d, items: d.items.filter((it) => it.id !== id) }));
  const addNote = (day: number) => setDraft((d) => ({ ...d, items: [...d.items, { id: uid('ti'), day, time: '12:00', kind: 'note', refId: null, title: 'Hoạt động mới', estimatedCost: 0 }] }));
  const addEntry = (entry: CatalogEntry, day: number) => {
    setDraft((d) => {
      const last = d.items.filter((it) => it.day === day).at(-1);
      const time = last ? `${String(Math.min(22, Number(last.time.slice(0, 2)) + 2)).padStart(2, '0')}:00` : '08:00';
      return { ...d, items: [...d.items, { id: uid('ti'), day, time, kind: entry.kind, refId: entry.id, title: entry.title, estimatedCost: costFor(entry, d.travelers, d.days) }] };
    });
    toast.success(`Đã thêm vào ngày ${day}`);
  };

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  const onDragEnd = (day: number) => (e: DragEndEvent) => {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    setDraft((d) => {
      const dayItems = d.items.filter((it) => it.day === day);
      const from = dayItems.findIndex((it) => it.id === active.id);
      const to = dayItems.findIndex((it) => it.id === over.id);
      if (from < 0 || to < 0) return d;
      const moved = arrayMove(dayItems, from, to);
      // Giữ khung giờ theo vị trí: hoạt động được kéo lên trước nhận giờ của vị trí mới
      const times = dayItems.map((it) => it.time);
      const retimed = moved.map((it, i) => ({ ...it, time: times[i] }));
      return { ...d, items: [...d.items.filter((it) => it.day !== day), ...retimed] };
    });
  };

  const total = draft.items.reduce((s, it) => s + it.estimatedCost, 0);
  const byKind = (Object.keys(KIND_META) as TripItemKind[]).map((k) => ({ k, sum: draft.items.filter((it) => it.kind === k).reduce((s, it) => s + it.estimatedCost, 0) })).filter((x) => x.sum > 0);

  const save = async () => {
    if (!draft.name.trim()) return toast.error('Vui lòng đặt tên lịch trình.');
    if (!user) {
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
      navigate(`/login?redirect=${encodeURIComponent('/trip-planner?restore=1')}`);
      return;
    }
    setSaving(true);
    try {
      const now = nowISO();
      const existing = draft.id ? await db.tripPlans.get(draft.id) : undefined;
      const id = existing && existing.userId === user.id ? existing.id : uid('trip');
      const row: TripPlan = {
        id,
        userId: user.id,
        name: draft.name.trim(),
        template: draft.template,
        days: draft.days,
        startDate: draft.startDate || null,
        travelers: draft.travelers,
        items: sortByTime(draft.items),
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
        createdBy: user.id,
      };
      await db.tripPlans.put(row);
      sessionStorage.removeItem(DRAFT_KEY);
      setDraft((d) => ({ ...d, id }));
      toast.success(existing ? 'Đã cập nhật lịch trình' : 'Đã lưu lịch trình vào tài khoản');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Không thể lưu lịch trình');
    } finally {
      setSaving(false);
    }
  };

  const load = (p: TripPlan) => {
    setDraft({ id: p.id, name: p.name, template: p.template, days: p.days, startDate: p.startDate ?? '', travelers: p.travelers, items: p.items });
    window.scrollTo({ top: 0, behavior: 'smooth' });
    toast.success(`Đã mở "${p.name}"`);
  };

  const confirmDelete = async () => {
    if (!toDelete) return;
    await db.tripPlans.delete(toDelete.id);
    if (draft.id === toDelete.id) setDraft((d) => ({ ...d, id: null }));
    toast.success('Đã xoá lịch trình');
    setToDelete(null);
  };

  const pickList = (catalog ?? []).filter((c) => c.kind === pickKind && (!pickQ || matchText(`${c.title} ${c.subtitle}`, pickQ)));

  return (
    <>
      <div className="no-print">
        <PageHero eyebrow="Trip Planner" title="Lập lịch trình chuyến đi" description="Chọn lịch trình mẫu, kéo thả để sắp xếp, thêm điểm đến – lưu trú – nhà hàng – trải nghiệm và ước tính chi phí." scene="sunset" seed={27} />
      </div>
      <div className="container-x py-10">
        <div className="no-print mb-8 flex flex-wrap gap-2" role="radiogroup" aria-label="Lịch trình mẫu">
          {TEMPLATES.map((t) => (
            <button
              key={t.id}
              role="radio"
              aria-checked={draft.template === t.id}
              onClick={() => applyTemplate(t.id)}
              disabled={!catalog}
              className={cn('rounded-full border px-4 py-2 text-sm font-semibold transition disabled:opacity-50', draft.template === t.id ? 'border-ocean bg-ocean text-white' : 'border-line bg-white hover:border-ocean')}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
          <div className="print-area min-w-0">
            <Card className="p-5">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="sm:col-span-2">
                  <Label htmlFor="trip-name">Tên lịch trình</Label>
                  <Input id="trip-name" value={draft.name} onChange={(e) => patch({ name: e.target.value })} maxLength={80} />
                </div>
                <div>
                  <Label htmlFor="trip-start">Ngày bắt đầu</Label>
                  <Input id="trip-start" type="date" value={draft.startDate} min={todayISO()} onChange={(e) => patch({ startDate: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Stepper label="Số khách" value={draft.travelers} min={1} max={30} onChange={setTravelers} />
                  <Stepper label="Số ngày" value={draft.days} min={1} max={7} onChange={setDays} />
                </div>
              </div>
            </Card>

            {!catalog ? (
              <Skeleton className="mt-6 h-72" />
            ) : (
              <div className="mt-6 space-y-6">
                {Array.from({ length: draft.days }, (_, i) => i + 1).map((day) => {
                  const dayItems = draft.items.filter((it) => it.day === day);
                  return (
                    <section key={day} className="rounded-3xl border border-line bg-slate-50/60 p-4 sm:p-5" aria-labelledby={`day-${day}`}>
                      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                        <h2 id={`day-${day}`} className="flex items-center gap-2 font-serif text-xl font-semibold text-ocean-deep">
                          <CalendarDays className="size-5 text-turquoise" /> Ngày {day}
                          {draft.startDate && <span className="font-sans text-sm font-normal text-muted">· {formatDate(addDays(draft.startDate, day - 1))}</span>}
                        </h2>
                        <span className="text-sm font-semibold text-ocean tabular-nums">{formatVND(dayItems.reduce((s, it) => s + it.estimatedCost, 0))}</span>
                      </div>
                      {dayItems.length === 0 ? (
                        <p className="rounded-2xl border border-dashed border-line p-6 text-center text-sm text-muted">Chưa có hoạt động. Thêm từ danh sách dịch vụ hoặc tạo ghi chú.</p>
                      ) : (
                        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd(day)}>
                          <SortableContext items={dayItems.map((it) => it.id)} strategy={verticalListSortingStrategy}>
                            <ul className="space-y-2">
                              {dayItems.map((it) => (
                                <SortableItem key={it.id} item={it} onChange={(p) => updateItem(it.id, p)} onRemove={() => removeItem(it.id)} />
                              ))}
                            </ul>
                          </SortableContext>
                        </DndContext>
                      )}
                      <div className="no-print mt-3 flex flex-wrap gap-2">
                        <Button size="sm" variant="outline" onClick={() => setPicker({ day })}>
                          <Plus /> Thêm dịch vụ / điểm đến
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => addNote(day)}>
                          <NotebookPen /> Thêm ghi chú
                        </Button>
                      </div>
                    </section>
                  );
                })}
                <div className="no-print flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => setDays(Math.min(7, draft.days + 1))} disabled={draft.days >= 7}>
                    <Plus /> Thêm ngày
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => setDays(Math.max(1, draft.days - 1))} disabled={draft.days <= 1}>
                    <Minus /> Bớt ngày cuối
                  </Button>
                </div>
              </div>
            )}
          </div>

          <aside className="space-y-5">
            <Card className="sticky top-24 p-5">
              <p className="text-sm font-semibold text-muted">Chi phí ước tính</p>
              <p className="mt-1 text-3xl font-bold text-ocean-deep tabular-nums">{formatVND(total)}</p>
              <p className="flex items-center gap-1 text-sm text-muted">
                <Users className="size-4" /> {draft.travelers} khách · ~{formatVND(Math.round(total / Math.max(1, draft.travelers)))}/người
              </p>
              {byKind.length > 0 && (
                <ul className="mt-4 space-y-1.5 border-t border-dashed border-line pt-4 text-sm">
                  {byKind.map(({ k, sum }) => (
                    <li key={k} className="flex justify-between">
                      <span className="text-muted">{KIND_META[k].label}</span>
                      <span className="font-medium tabular-nums">{formatVND(sum)}</span>
                    </li>
                  ))}
                </ul>
              )}
              <p className="mt-3 text-xs leading-5 text-muted">Ước tính dựa trên giá dịch vụ demo (lưu trú: giá phòng thấp nhất × số phòng × số đêm; nhà hàng & tour: giá/người). Chưa gồm phí, thuế và di chuyển.</p>
              <div className="no-print mt-5 grid gap-2">
                <Button onClick={save} loading={saving}>
                  <Save /> {user ? (draft.id ? 'Cập nhật lịch trình' : 'Lưu lịch trình') : 'Đăng nhập để lưu'}
                </Button>
                <Button variant="outline" onClick={() => window.print()}>
                  <Printer /> In lịch trình
                </Button>
                <Button variant="ghost" onClick={() => setDraft({ ...emptyDraft('custom'), travelers: draft.travelers, startDate: draft.startDate })}>
                  Bắt đầu lịch trình trống
                </Button>
              </div>
            </Card>

            <Card className="no-print p-5">
              <h2 className="flex items-center gap-2 font-bold text-ocean-deep">
                <FolderOpen className="size-4" /> Lịch trình đã lưu
              </h2>
              {!user ? (
                <p className="mt-2 text-sm text-muted">
                  <Link to={`/login?redirect=${encodeURIComponent('/trip-planner')}`} className="font-semibold text-ocean underline">
                    Đăng nhập
                  </Link>{' '}
                  để lưu và xem lại lịch trình.
                </p>
              ) : !saved ? (
                <Skeleton className="mt-3 h-16" />
              ) : saved.length === 0 ? (
                <p className="mt-2 text-sm text-muted">Bạn chưa lưu lịch trình nào.</p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {saved.map((p) => (
                    <li key={p.id} className={cn('flex items-center gap-2 rounded-xl border p-3', draft.id === p.id ? 'border-ocean bg-ocean/5' : 'border-line')}>
                      <button className="min-w-0 flex-1 text-left" onClick={() => load(p)}>
                        <span className="block truncate text-sm font-semibold">{p.name}</span>
                        <span className="block text-xs text-muted">
                          {p.days} ngày · {p.items.length} hoạt động · {formatDateTime(p.updatedAt)}
                        </span>
                      </button>
                      <button onClick={() => setToDelete(p)} className="text-muted hover:text-red-600" aria-label={`Xoá ${p.name}`}>
                        <Trash2 className="size-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </aside>
        </div>
      </div>

      <Modal open={!!picker} onOpenChange={(o) => !o && setPicker(null)} title={`Thêm vào ngày ${picker?.day ?? 1}`} description="Chọn từ dữ liệu điểm đến và dịch vụ demo." size="lg">
        <div className="flex flex-wrap gap-2">
          {(['destination', 'stay', 'restaurant', 'tour'] as PickKind[]).map((k) => {
            const Icon = KIND_META[k].icon;
            return (
              <button key={k} onClick={() => setPickKind(k)} aria-pressed={pickKind === k} className={cn('inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-semibold', pickKind === k ? 'border-ocean bg-ocean text-white' : 'border-line')}>
                <Icon className="size-4" /> {KIND_META[k].label}
              </button>
            );
          })}
        </div>
        <div className="relative mt-4">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
          <Input value={pickQ} onChange={(e) => setPickQ(e.target.value)} placeholder="Tìm theo tên…" className="pl-9" aria-label="Tìm dịch vụ" />
        </div>
        <ul className="mt-4 max-h-[50svh] space-y-2 overflow-y-auto pr-1" data-lenis-prevent>
          {pickList.length === 0 ? (
            <EmptyState title="Không có kết quả" />
          ) : (
            pickList.map((c) => (
              <li key={c.id} className="flex items-center gap-3 rounded-2xl border border-line p-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{c.title}</p>
                  <p className="truncate text-xs text-muted">{c.subtitle}</p>
                </div>
                {c.unitPrice > 0 && (
                  <Badge tone="sand">
                    {formatVND(c.unitPrice)}
                    {c.kind === 'stay' ? '/đêm' : '/người'}
                  </Badge>
                )}
                <Button size="sm" onClick={() => picker && addEntry(c, picker.day)}>
                  <Plus /> Thêm
                </Button>
              </li>
            ))
          )}
        </ul>
      </Modal>

      <ConfirmDialog open={!!toDelete} onOpenChange={(o) => !o && setToDelete(null)} title="Xoá lịch trình?" description={toDelete?.name} danger confirmLabel="Xoá" onConfirm={confirmDelete}>
        <p className="text-sm text-muted">Lịch trình sẽ bị xoá khỏi tài khoản và không thể khôi phục.</p>
      </ConfirmDialog>
    </>
  );
}
