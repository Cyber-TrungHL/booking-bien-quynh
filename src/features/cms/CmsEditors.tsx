import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown, ArrowUp, ExternalLink, Plus, Save, Trash2, RotateCcw } from 'lucide-react';
import { Card, CardHeader } from '@/components/ui/primitives';
import { Button } from '@/components/ui/button';
import { Field, Input, NativeSelect, Textarea } from '@/components/ui/form';
import { SceneImage } from '@/components/media/SceneImage';
import { useCms, useSettings } from '@/hooks/useData';
import { useActor } from '@/stores/authStore';
import { setCms, updateSettings } from '@/services/core';
import {
  DEFAULT_CMS,
  type CmsKey,
  type CmsValue,
  type FaqItem,
  type GalleryItem,
  type AboutSection,
  type AboutContent,
  type ContactContent,
  type FooterContent,
  type HeroContent,
} from '@/data/defaults';

/** Kiểu nội dung "mở rộng" (DEFAULT_CMS dùng `satisfies` nên kiểu suy luận bị thu hẹp về literal). */
interface CmsTypes {
  hero: HeroContent;
  about: AboutContent;
  contact: ContactContent;
  footer: FooterContent;
  faq: FaqItem[];
  gallery: GalleryItem[];
}
import type { SceneKind } from '@/types/models';
import { SCENES, useRun } from '@/features/admin/shared';

/** Hook soạn thảo 1 khoá CMS: state cục bộ + lưu + khôi phục mặc định. */
function useCmsDraft<K extends CmsKey & keyof CmsTypes>(key: K) {
  const live = useCms(key) as unknown as CmsTypes[K];
  const [draft, setDraft] = useState<CmsTypes[K]>(live);
  const [dirty, setDirty] = useState(false);
  const actor = useActor();
  const { busy, run } = useRun();
  useEffect(() => {
    if (!dirty) setDraft(live);
  }, [live, dirty]);
  const update = (v: CmsTypes[K]) => {
    setDraft(v);
    setDirty(true);
  };
  const save = () => run(() => setCms(actor, key, draft as unknown as CmsValue<K>), 'Đã lưu nội dung – website cập nhật ngay').then((ok) => ok && setDirty(false));
  const restore = () => update(structuredClone(DEFAULT_CMS[key]) as unknown as CmsTypes[K]);
  return { draft, update, save, restore, dirty, busy };
}

function EditorShell({ title, description, previewTo, dirty, busy, onSave, onRestore, children }: { title: string; description?: string; previewTo: string; dirty: boolean; busy: boolean; onSave: () => void; onRestore: () => void; children: ReactNode }) {
  return (
    <Card>
      <CardHeader
        title={title}
        description={description}
        action={
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="ghost" size="sm">
              <Link to={previewTo} target="_blank">
                <ExternalLink /> Xem trang
              </Link>
            </Button>
            <Button variant="outline" size="sm" onClick={onRestore}>
              <RotateCcw /> Mặc định
            </Button>
            <Button size="sm" onClick={onSave} loading={busy} disabled={!dirty}>
              <Save /> Lưu
            </Button>
          </div>
        }
      />
      <div className="space-y-4 p-5">
        {dirty && <p className="rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-800">Có thay đổi chưa lưu. Sau khi lưu, website khách du lịch trong cùng trình duyệt sẽ phản ánh ngay.</p>}
        {children}
      </div>
    </Card>
  );
}

function ScenePick({ value, onChange, label = 'Cảnh minh hoạ' }: { value: SceneKind; onChange: (v: SceneKind) => void; label?: string }) {
  return (
    <Field label={label}>
      {(id) => (
        <NativeSelect id={id} value={value} onChange={(e) => onChange(e.target.value as SceneKind)}>
          {SCENES.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </NativeSelect>
      )}
    </Field>
  );
}

function moveItem<T>(arr: T[], i: number, d: number): T[] {
  const j = i + d;
  if (j < 0 || j >= arr.length) return arr;
  const c = [...arr];
  [c[i], c[j]] = [c[j], c[i]];
  return c;
}

/* ---------------- HERO ---------------- */
export function HeroEditor() {
  const { draft, update, save, restore, dirty, busy } = useCmsDraft('hero');
  const f = (k: keyof typeof draft, label: string, multi = false, hint?: string) => (
    <Field label={label} hint={hint}>
      {(id) => (multi ? <Textarea id={id} value={draft[k]} onChange={(e) => update({ ...draft, [k]: e.target.value })} /> : <Input id={id} value={draft[k]} onChange={(e) => update({ ...draft, [k]: e.target.value })} />)}
    </Field>
  );
  return (
    <EditorShell title="Hero Section & Banner trang chủ" description="Tiêu đề, slogan, mô tả và CTA phần mở đầu trang chủ." previewTo="/" dirty={dirty} busy={busy} onSave={save} onRestore={restore}>
      <div className="relative overflow-hidden rounded-2xl">
        <SceneImage scene="sunrise" seed={1} image={draft.imageUrl ? { url: draft.imageUrl, scene: 'sunrise', seed: 1, alt: '' } : undefined} className="aspect-[21/9]" />
        <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-navy/80 to-transparent p-5 text-white">
          <p className="text-xs tracking-[0.2em] uppercase opacity-80">{draft.eyebrow}</p>
          <p className="font-display text-3xl font-extrabold">{draft.title}</p>
          <p className="font-serif italic opacity-90">{draft.subtitle}</p>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {f('eyebrow', 'Dòng nhỏ phía trên')}
        {f('title', 'Tiêu đề lớn')}
        {f('subtitle', 'Slogan / phụ đề')}
        {f('primaryCta', 'Nút chính')}
        {f('secondaryCta', 'Nút phụ')}
        {f('videoCta', 'Nút video')}
      </div>
      {f('description', 'Mô tả', true)}
      <div className="grid gap-4 sm:grid-cols-2">
        {f('imageUrl', 'URL ảnh nền (tuỳ chọn)', false, 'Để trống để dùng nền minh hoạ động.')}
        {f('videoUrl', 'URL video nền (tuỳ chọn, .mp4)', false, 'Video có quyền sử dụng hợp pháp.')}
      </div>
    </EditorShell>
  );
}

/* ---------------- ABOUT ---------------- */
export function AboutEditor() {
  const { draft, update, save, restore, dirty, busy } = useCmsDraft('about');
  const setSec = (i: number, p: Partial<AboutSection>) => update({ ...draft, sections: draft.sections.map((s, j) => (j === i ? { ...s, ...p } : s)) });
  return (
    <EditorShell title="Giới thiệu biển Quỳnh" description="Nội dung trang /about (sticky storytelling)." previewTo="/about" dirty={dirty} busy={busy} onSave={save} onRestore={restore}>
      <Field label="Tiêu đề">{(id) => <Input id={id} value={draft.title} onChange={(e) => update({ ...draft, title: e.target.value })} />}</Field>
      <Field label="Đoạn mở đầu">{(id) => <Textarea id={id} rows={3} value={draft.intro} onChange={(e) => update({ ...draft, intro: e.target.value })} />}</Field>
      <div className="space-y-3">
        {draft.sections.map((s, i) => (
          <div key={i} className="grid gap-3 rounded-2xl border border-line p-4 md:grid-cols-[140px_1fr]">
            <SceneImage scene={s.scene} seed={i + 30} className="aspect-[4/3] rounded-xl" />
            <div className="space-y-2">
              <div className="grid gap-2 sm:grid-cols-[1fr_200px]">
                <Field label={`Phần ${i + 1} – tiêu đề`}>{(id) => <Input id={id} value={s.title} onChange={(e) => setSec(i, { title: e.target.value })} />}</Field>
                <ScenePick value={s.scene} onChange={(scene) => setSec(i, { scene })} />
              </div>
              <Textarea value={s.text} onChange={(e) => setSec(i, { text: e.target.value })} aria-label={`Nội dung phần ${i + 1}`} />
              <div className="flex gap-1">
                <Button size="icon-sm" variant="ghost" aria-label="Lên" onClick={() => update({ ...draft, sections: moveItem(draft.sections, i, -1) })}><ArrowUp /></Button>
                <Button size="icon-sm" variant="ghost" aria-label="Xuống" onClick={() => update({ ...draft, sections: moveItem(draft.sections, i, 1) })}><ArrowDown /></Button>
                <Button size="icon-sm" variant="ghost" aria-label="Xoá" onClick={() => update({ ...draft, sections: draft.sections.filter((_, j) => j !== i) })}><Trash2 /></Button>
              </div>
            </div>
          </div>
        ))}
        <Button variant="outline" size="sm" onClick={() => update({ ...draft, sections: [...draft.sections, { title: 'Phần mới', text: '', scene: 'beach' }] })}>
          <Plus /> Thêm phần
        </Button>
      </div>
      <Field label="Ghi chú xác minh nội dung">{(id) => <Textarea id={id} value={draft.note} onChange={(e) => update({ ...draft, note: e.target.value })} />}</Field>
    </EditorShell>
  );
}

/* ---------------- CONTACT + FOOTER ---------------- */
export function ContactEditor() {
  const c = useCmsDraft('contact');
  const ft = useCmsDraft('footer');
  return (
    <div className="space-y-6">
      <EditorShell title="Thông tin liên hệ" previewTo="/contact" dirty={c.dirty} busy={c.busy} onSave={c.save} onRestore={c.restore}>
        <div className="grid gap-4 sm:grid-cols-2">
          {(['hotline', 'email', 'zalo', 'messenger', 'workingHours', 'address'] as const).map((k) => (
            <Field key={k} label={{ hotline: 'Hotline', email: 'Email', zalo: 'Zalo (số điện thoại)', messenger: 'Fanpage Facebook / Messenger (link)', workingHours: 'Giờ làm việc', address: 'Địa chỉ' }[k]} className={k === 'address' ? 'sm:col-span-2' : ''}>
              {(id) => <Input id={id} value={c.draft[k] ?? ''} placeholder={k === 'messenger' ? 'https://facebook.com/ten-fanpage' : undefined} onChange={(e) => c.update({ ...c.draft, [k]: e.target.value })} />}
            </Field>
          ))}
        </div>
      </EditorShell>
      <EditorShell title="Footer" previewTo="/" dirty={ft.dirty} busy={ft.busy} onSave={ft.save} onRestore={ft.restore}>
        <Field label="Giới thiệu ngắn">{(id) => <Textarea id={id} value={ft.draft.about} onChange={(e) => ft.update({ ...ft.draft, about: e.target.value })} />}</Field>
        <Field label="Bản quyền">{(id) => <Input id={id} value={ft.draft.copyright} onChange={(e) => ft.update({ ...ft.draft, copyright: e.target.value })} />}</Field>
        <Field label="Tuyên bố miễn trừ (dữ liệu mẫu)">{(id) => <Textarea id={id} value={ft.draft.disclaimer} onChange={(e) => ft.update({ ...ft.draft, disclaimer: e.target.value })} />}</Field>
      </EditorShell>
    </div>
  );
}

/* ---------------- FAQ ---------------- */
export function FaqEditor() {
  const { draft, update, save, restore, dirty, busy } = useCmsDraft('faq');
  const set = (i: number, p: Partial<FaqItem>) => update(draft.map((x, j) => (j === i ? { ...x, ...p } : x)));
  return (
    <EditorShell title="Câu hỏi thường gặp (FAQ)" previewTo="/faq" dirty={dirty} busy={busy} onSave={save} onRestore={restore}>
      {draft.map((item, i) => (
        <div key={i} className="space-y-2 rounded-2xl border border-line p-4">
          <div className="flex items-center gap-2">
            <Input value={item.q} onChange={(e) => set(i, { q: e.target.value })} aria-label={`Câu hỏi ${i + 1}`} className="font-semibold" />
            <Button size="icon-sm" variant="ghost" aria-label="Lên" onClick={() => update(moveItem(draft, i, -1))}><ArrowUp /></Button>
            <Button size="icon-sm" variant="ghost" aria-label="Xuống" onClick={() => update(moveItem(draft, i, 1))}><ArrowDown /></Button>
            <Button size="icon-sm" variant="ghost" aria-label="Xoá" onClick={() => update(draft.filter((_, j) => j !== i))}><Trash2 /></Button>
          </div>
          <Textarea value={item.a} onChange={(e) => set(i, { a: e.target.value })} aria-label={`Trả lời ${i + 1}`} />
        </div>
      ))}
      <Button variant="outline" size="sm" onClick={() => update([...draft, { q: 'Câu hỏi mới?', a: '' }])}>
        <Plus /> Thêm câu hỏi
      </Button>
    </EditorShell>
  );
}

/* ---------------- GALLERY ---------------- */
export function GalleryEditor() {
  const { draft, update, save, restore, dirty, busy } = useCmsDraft('gallery');
  const set = (i: number, p: Partial<GalleryItem>) => update(draft.map((x, j) => (j === i ? { ...x, ...p } : x)));
  return (
    <EditorShell title="Bộ sưu tập ảnh & video" description="Ảnh minh hoạ SVG hoặc URL ảnh thật có quyền sử dụng." previewTo="/" dirty={dirty} busy={busy} onSave={save} onRestore={restore}>
      <div className="grid gap-4 md:grid-cols-2">
        {draft.map((g, i) => (
          <div key={i} className="space-y-2 rounded-2xl border border-line p-3">
            <SceneImage image={{ scene: g.scene, seed: g.seed, url: g.url, alt: g.caption }} className="aspect-video rounded-xl" label />
            <div className="grid grid-cols-2 gap-2">
              <ScenePick value={g.scene} onChange={(scene) => set(i, { scene })} />
              <Field label="Seed">{(id) => <Input id={id} type="number" value={g.seed} onChange={(e) => set(i, { seed: Number(e.target.value) || 1 })} />}</Field>
            </div>
            <Input value={g.caption} onChange={(e) => set(i, { caption: e.target.value })} aria-label="Chú thích" placeholder="Chú thích" />
            <Input value={g.url ?? ''} onChange={(e) => set(i, { url: e.target.value.trim() || undefined })} aria-label="URL ảnh" placeholder="URL ảnh thật (tuỳ chọn)" />
            <div className="flex gap-1">
              <Button size="icon-sm" variant="ghost" aria-label="Lên" onClick={() => update(moveItem(draft, i, -1))}><ArrowUp /></Button>
              <Button size="icon-sm" variant="ghost" aria-label="Xuống" onClick={() => update(moveItem(draft, i, 1))}><ArrowDown /></Button>
              <Button size="icon-sm" variant="ghost" aria-label="Xoá" onClick={() => update(draft.filter((_, j) => j !== i))}><Trash2 /></Button>
            </div>
          </div>
        ))}
      </div>
      <Button variant="outline" size="sm" onClick={() => update([...draft, { scene: 'beach', seed: draft.length + 20, caption: 'Ảnh minh hoạ' }])}>
        <Plus /> Thêm ảnh
      </Button>
    </EditorShell>
  );
}

/* ---------------- SEO ---------------- */
export function SeoEditor() {
  const settings = useSettings();
  const actor = useActor();
  const { busy, run } = useRun();
  const [seo, setSeo] = useState(settings.seo);
  const [slogan, setSlogan] = useState(settings.slogan);
  useEffect(() => {
    setSeo(settings.seo);
    setSlogan(settings.slogan);
  }, [settings.seo, settings.slogan]);
  const dirty = JSON.stringify(seo) !== JSON.stringify(settings.seo) || slogan !== settings.slogan;
  return (
    <EditorShell
      title="SEO Metadata & Slogan"
      description="Tiêu đề, mô tả và từ khoá cho công cụ tìm kiếm / mạng xã hội."
      previewTo="/"
      dirty={dirty}
      busy={busy}
      onSave={() => run(() => updateSettings(actor, { seo, slogan }), 'Đã lưu SEO')}
      onRestore={() => {
        setSeo({ title: 'BOOKING BIỂN QUỲNH – Du lịch biển Quỳnh, Quỳnh Lưu, Nghệ An', description: settings.seo.description, keywords: settings.seo.keywords });
      }}
    >
      <Field label="Slogan">{(id) => <Input id={id} value={slogan} onChange={(e) => setSlogan(e.target.value)} />}</Field>
      <Field label="Tiêu đề trang (title)" hint={`${seo.title.length}/60 ký tự`}>{(id) => <Input id={id} value={seo.title} onChange={(e) => setSeo({ ...seo, title: e.target.value })} />}</Field>
      <Field label="Mô tả (meta description)" hint={`${seo.description.length}/160 ký tự`}>{(id) => <Textarea id={id} value={seo.description} onChange={(e) => setSeo({ ...seo, description: e.target.value })} />}</Field>
      <Field label="Từ khoá">{(id) => <Input id={id} value={seo.keywords} onChange={(e) => setSeo({ ...seo, keywords: e.target.value })} />}</Field>
      <div className="rounded-2xl border border-line p-4">
        <p className="text-xs text-muted">Xem trước kết quả tìm kiếm</p>
        <p className="mt-1 truncate text-lg text-[#1a0dab]">{seo.title}</p>
        <p className="text-xs text-emerald-700">https://…github.io/booking-bien-quynh/</p>
        <p className="line-clamp-2 text-sm text-ink/70">{seo.description}</p>
      </div>
    </EditorShell>
  );
}
