import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { DatabaseBackup, Download, RotateCcw, Save, Upload, Plus, Trash2 } from 'lucide-react';
import { PageHeader, Card, CardHeader, Switch, Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/primitives';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/dialog';
import { Field, Input, Textarea } from '@/components/ui/form';
import { useSettings } from '@/hooks/useData';
import { useActor } from '@/stores/authStore';
import { updateSettings } from '@/services/core';
import { exportAllData, importAllData, resetDemoData, validateBackup } from '@/database/seed';
import { CANCELLATION_LABEL, PAYMENT_METHOD_LABEL } from '@/constants/labels';
import type { CancellationPolicy, PaymentMethod, SystemSetting } from '@/types/models';
import { downloadFile } from '@/utils/format';
import { formatDateTime, todayISO } from '@/utils/date';
import { useRun } from '../shared';

const FEATURE_LABEL: Record<keyof SystemSetting['features'], string> = {
  tripPlanner: 'Lập lịch trình',
  map: 'Bản đồ khám phá',
  blog: 'Blog & cẩm nang',
  restaurantBooking: 'Đặt bàn nhà hàng',
  tourBooking: 'Đặt tour & trải nghiệm',
  animations: 'Hiệu ứng chuyển động cao cấp',
};
const NOTI_LABEL: Record<keyof SystemSetting['notifications'], string> = {
  emailDemo: 'Gửi email mô phỏng',
  partnerNewBooking: 'Báo đối tác khi có booking mới',
  customerStatusChange: 'Báo khách khi đơn đổi trạng thái',
};

export default function AdminSettings() {
  const settings = useSettings();
  const actor = useActor();
  const { busy, run } = useRun();
  const [s, setS] = useState<SystemSetting>(settings);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (!dirty) setS(settings);
  }, [settings, dirty]);

  const patch = (p: Partial<SystemSetting>) => {
    setS((x) => ({ ...x, ...p }));
    setDirty(true);
  };

  const save = () => {
    if (s.serviceFeeRate < 0 || s.serviceFeeRate > 0.3 || s.taxRate < 0 || s.taxRate > 0.3) {
      toast.error('Phí dịch vụ và thuế phải trong khoảng 0% – 30%.');
      return;
    }
    run(() => updateSettings(actor, s), 'Đã lưu cấu hình hệ thống').then((ok) => ok && setDirty(false));
  };

  const pctInput = (label: string, value: number, on: (v: number) => void) => (
    <Field label={label}>{(id) => <Input id={id} type="number" step="0.1" min={0} value={+(value * 100).toFixed(2)} onChange={(e) => on(Number(e.target.value) / 100)} />}</Field>
  );

  return (
    <div>
      <PageHeader
        eyebrow="UC41 · UC43 · UC44"
        title="Cấu hình hệ thống"
        description="Thương hiệu, phí, chính sách, thanh toán mô phỏng, tính năng, SEO và quản lý dữ liệu."
        actions={
          <Button onClick={save} loading={busy} disabled={!dirty}>
            <Save /> Lưu cấu hình
          </Button>
        }
      />
      <p className="-mt-5 mb-6 text-sm text-muted">Lần cập nhật gần nhất: {formatDateTime(settings.updatedAt)} {dirty && <span className="font-semibold text-sunset">· Có thay đổi chưa lưu</span>}</p>
      <Tabs defaultValue="general">
        <TabsList className="mb-5">
          <TabsTrigger value="general">Thương hiệu</TabsTrigger>
          <TabsTrigger value="fees">Phí & giá</TabsTrigger>
          <TabsTrigger value="policy">Chính sách huỷ</TabsTrigger>
          <TabsTrigger value="payment">Thanh toán & thông báo</TabsTrigger>
          <TabsTrigger value="features">Tính năng & SEO</TabsTrigger>
          <TabsTrigger value="data">Dữ liệu</TabsTrigger>
        </TabsList>

        <TabsContent value="general">
          <Card className="grid gap-4 p-5 sm:grid-cols-2">
            <Field label="Tên website">{(id) => <Input id={id} value={s.siteName} onChange={(e) => patch({ siteName: e.target.value })} />}</Field>
            <Field label="Tên tiếng Anh">{(id) => <Input id={id} value={s.siteNameEn} onChange={(e) => patch({ siteNameEn: e.target.value })} />}</Field>
            <Field label="Slogan" className="sm:col-span-2">{(id) => <Input id={id} value={s.slogan} onChange={(e) => patch({ slogan: e.target.value })} />}</Field>
            <Field label="Chữ logo">{(id) => <Input id={id} value={s.logoText} onChange={(e) => patch({ logoText: e.target.value })} />}</Field>
            <Field label="Đơn vị tiền tệ" hint="Nền tảng hiện chỉ hỗ trợ VND.">{(id) => <Input id={id} value="VND – Việt Nam Đồng" disabled />}</Field>
            <Field label="Màu thương hiệu chính">
              {(id) => (
                <div className="flex gap-2">
                  <input id={id} type="color" value={s.brandPrimary} onChange={(e) => patch({ brandPrimary: e.target.value })} className="h-11 w-14 cursor-pointer rounded-xl border border-line" />
                  <Input value={s.brandPrimary} onChange={(e) => patch({ brandPrimary: e.target.value })} aria-label="Mã màu chính" />
                </div>
              )}
            </Field>
            <Field label="Màu nhấn">
              {(id) => (
                <div className="flex gap-2">
                  <input id={id} type="color" value={s.brandAccent} onChange={(e) => patch({ brandAccent: e.target.value })} className="h-11 w-14 cursor-pointer rounded-xl border border-line" />
                  <Input value={s.brandAccent} onChange={(e) => patch({ brandAccent: e.target.value })} aria-label="Mã màu nhấn" />
                </div>
              )}
            </Field>
          </Card>
        </TabsContent>

        <TabsContent value="fees">
          <div className="grid gap-6 xl:grid-cols-2">
            <Card className="grid gap-4 p-5 sm:grid-cols-2">
              {pctInput('Phí dịch vụ (%)', s.serviceFeeRate, (v) => patch({ serviceFeeRate: v }))}
              {pctInput('Thuế áp dụng (%)', s.taxRate, (v) => patch({ taxRate: v }))}
              <Field label="Phụ thu ăn sáng trẻ em / đêm (₫)">{(id) => <Input id={id} type="number" min={0} value={s.extraChildFee} onChange={(e) => patch({ extraChildFee: Number(e.target.value) })} />}</Field>
              {pctInput('Hoa hồng mặc định (%)', s.defaultCommissionRate, (v) => patch({ defaultCommissionRate: v }))}
            </Card>
            <Card>
              <CardHeader title="Mùa cao điểm" description="Định dạng MM-dd, áp dụng giá cao điểm của loại phòng." action={<Button size="sm" variant="outline" onClick={() => patch({ peakSeasons: [...s.peakSeasons, { name: 'Mùa mới', start: '01-01', end: '01-31' }] })}><Plus /> Thêm</Button>} />
              <div className="space-y-2 p-5">
                {s.peakSeasons.map((p, i) => (
                  <div key={i} className="grid grid-cols-[1fr_90px_90px_auto] gap-2">
                    <Input value={p.name} aria-label="Tên mùa" onChange={(e) => patch({ peakSeasons: s.peakSeasons.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)) })} />
                    <Input value={p.start} aria-label="Bắt đầu" pattern="\d{2}-\d{2}" onChange={(e) => patch({ peakSeasons: s.peakSeasons.map((x, j) => (j === i ? { ...x, start: e.target.value } : x)) })} />
                    <Input value={p.end} aria-label="Kết thúc" onChange={(e) => patch({ peakSeasons: s.peakSeasons.map((x, j) => (j === i ? { ...x, end: e.target.value } : x)) })} />
                    <Button size="icon" variant="ghost" aria-label="Xoá" onClick={() => patch({ peakSeasons: s.peakSeasons.filter((_, j) => j !== i) })}><Trash2 /></Button>
                  </div>
                ))}
              </div>
            </Card>
            <Card className="xl:col-span-2">
              <CardHeader title="Ngày lễ" description="Áp dụng giá ngày lễ. Mỗi dòng một ngày yyyy-MM-dd." />
              <div className="p-5">
                <HolidayEditor value={s.holidays} onChange={(holidays) => patch({ holidays })} />
              </div>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="policy">
          <Card className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-sm">
              <thead className="bg-slate-50 text-left text-xs text-muted uppercase">
                <tr>
                  <th className="px-4 py-3">Chính sách</th>
                  <th className="px-4 py-3">Huỷ miễn phí trước (ngày)</th>
                  <th className="px-4 py-3">Hoàn sau thời hạn (%)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {(Object.keys(s.cancellation) as CancellationPolicy[]).map((k) => (
                  <tr key={k}>
                    <td className="px-4 py-3 font-medium">{CANCELLATION_LABEL[k]}</td>
                    <td className="px-4 py-3">
                      <Input type="number" min={0} className="h-9 max-w-32" aria-label={`Số ngày ${k}`} value={s.cancellation[k].freeBeforeDays} disabled={k === 'non_refundable'} onChange={(e) => patch({ cancellation: { ...s.cancellation, [k]: { ...s.cancellation[k], freeBeforeDays: Number(e.target.value) } } })} />
                    </td>
                    <td className="px-4 py-3">
                      <Input type="number" min={0} max={100} className="h-9 max-w-32" aria-label={`Tỷ lệ hoàn ${k}`} value={Math.round(s.cancellation[k].refundPercentAfter * 100)} onChange={(e) => patch({ cancellation: { ...s.cancellation, [k]: { ...s.cancellation[k], refundPercentAfter: Math.min(100, Number(e.target.value)) / 100 } } })} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </TabsContent>

        <TabsContent value="payment">
          <div className="grid gap-6 xl:grid-cols-2">
            <Card>
              <CardHeader title="Phương thức thanh toán mô phỏng" description="Tắt phương thức sẽ ẩn khỏi bước thanh toán." />
              <div className="space-y-3 p-5">
                {(Object.keys(s.paymentMethods) as PaymentMethod[]).map((k) => (
                  <div key={k}><Switch checked={s.paymentMethods[k]} onCheckedChange={(v) => patch({ paymentMethods: { ...s.paymentMethods, [k]: v } })} label={PAYMENT_METHOD_LABEL[k]} /></div>
                ))}
              </div>
            </Card>
            <Card>
              <CardHeader title="Thông báo" />
              <div className="space-y-3 p-5">
                {(Object.keys(s.notifications) as (keyof SystemSetting['notifications'])[]).map((k) => (
                  <div key={k}><Switch checked={s.notifications[k]} onCheckedChange={(v) => patch({ notifications: { ...s.notifications, [k]: v } })} label={NOTI_LABEL[k]} /></div>
                ))}
              </div>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="features">
          <div className="grid gap-6 xl:grid-cols-2">
            <Card>
              <CardHeader title="Bật / tắt tính năng" />
              <div className="space-y-3 p-5">
                {(Object.keys(s.features) as (keyof SystemSetting['features'])[]).map((k) => (
                  <div key={k}><Switch checked={s.features[k]} onCheckedChange={(v) => patch({ features: { ...s.features, [k]: v } })} label={FEATURE_LABEL[k]} /></div>
                ))}
              </div>
            </Card>
            <Card className="space-y-4 p-5">
              <h3 className="font-bold text-ocean-deep">Cấu hình SEO</h3>
              <Field label="Tiêu đề mặc định">{(id) => <Input id={id} value={s.seo.title} onChange={(e) => patch({ seo: { ...s.seo, title: e.target.value } })} />}</Field>
              <Field label="Mô tả (meta description)" hint={`${s.seo.description.length}/160 ký tự`}>{(id) => <Textarea id={id} value={s.seo.description} onChange={(e) => patch({ seo: { ...s.seo, description: e.target.value } })} />}</Field>
              <Field label="Từ khoá">{(id) => <Input id={id} value={s.seo.keywords} onChange={(e) => patch({ seo: { ...s.seo, keywords: e.target.value } })} />}</Field>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="data">
          <DataSection />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function HolidayEditor({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const [text, setText] = useState(value.join('\n'));
  const parsed = text.split(/\s+/).map((x) => x.trim()).filter((x) => /^\d{4}-\d{2}-\d{2}$/.test(x));
  return (
    <>
      <Textarea
        rows={5}
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          onChange(e.target.value.split(/\s+/).map((x) => x.trim()).filter((x) => /^\d{4}-\d{2}-\d{2}$/.test(x)));
        }}
        aria-label="Danh sách ngày lễ"
      />
      <p className="mt-1 text-xs text-muted">{parsed.length} ngày lễ hợp lệ (dòng sai định dạng sẽ bị bỏ qua).</p>
    </>
  );
}

function DataSection() {
  const actor = useActor();
  const { busy, run } = useRun();
  const fileRef = useRef<HTMLInputElement>(null);
  const [pendingImport, setPendingImport] = useState<unknown>(null);
  const [resetOpen, setResetOpen] = useState(false);

  const backup = () =>
    run(async () => {
      const data = await exportAllData();
      downloadFile(`booking-bien-quynh-backup-${todayISO()}.json`, JSON.stringify(data, null, 2));
    }, 'Đã xuất file sao lưu JSON');

  const onFile = async (f: File | undefined) => {
    if (!f) return;
    try {
      const json: unknown = JSON.parse(await f.text());
      if (!validateBackup(json)) throw new Error('File không phải bản sao lưu hợp lệ của BOOKING BIỂN QUỲNH.');
      setPendingImport(json);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Không đọc được file JSON');
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <Card className="p-6">
        <DatabaseBackup className="size-8 text-ocean" />
        <h3 className="mt-3 font-bold text-ocean-deep">Sao lưu (Backup)</h3>
        <p className="mt-1 text-sm text-muted">Xuất toàn bộ dữ liệu IndexedDB ra file JSON.</p>
        <Button className="mt-4" onClick={backup} loading={busy}>
          <Download /> Xuất JSON
        </Button>
      </Card>
      <Card className="p-6">
        <Upload className="size-8 text-teal-600" />
        <h3 className="mt-3 font-bold text-ocean-deep">Khôi phục (Restore)</h3>
        <p className="mt-1 text-sm text-muted">Nhập file JSON đã sao lưu. Dữ liệu hiện tại sẽ bị thay thế.</p>
        <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} aria-label="Chọn file sao lưu" />
        <Button className="mt-4" variant="outline" onClick={() => fileRef.current?.click()}>
          <Upload /> Chọn file JSON
        </Button>
      </Card>
      <Card className="border-red-200 p-6">
        <RotateCcw className="size-8 text-red-600" />
        <h3 className="mt-3 font-bold text-ocean-deep">Đặt lại dữ liệu mẫu</h3>
        <p className="mt-1 text-sm text-muted">Xoá mọi thay đổi và tạo lại bộ dữ liệu mẫu gốc.</p>
        <Button className="mt-4" variant="danger" onClick={() => setResetOpen(true)}>
          <RotateCcw /> Đặt lại dữ liệu
        </Button>
      </Card>

      <ConfirmDialog
        open={!!pendingImport}
        onOpenChange={(o) => !o && setPendingImport(null)}
        title="Khôi phục dữ liệu từ file?"
        danger
        loading={busy}
        confirmLabel="Khôi phục"
        onConfirm={() =>
          run(async () => {
            await importAllData(pendingImport);
            void actor;
          }, 'Đã khôi phục dữ liệu. Đang tải lại…').then((ok) => {
            setPendingImport(null);
            if (ok) setTimeout(() => window.location.reload(), 600);
          })
        }
      >
        <p className="text-sm text-muted">Toàn bộ dữ liệu hiện tại trong trình duyệt sẽ bị thay thế bởi nội dung file sao lưu.</p>
      </ConfirmDialog>
      <ConfirmDialog
        open={resetOpen}
        onOpenChange={setResetOpen}
        title="Đặt lại dữ liệu mẫu?"
        danger
        loading={busy}
        confirmLabel="Đặt lại"
        onConfirm={() =>
          run(() => resetDemoData(), 'Đã đặt lại dữ liệu mẫu. Đang tải lại…').then((ok) => {
            setResetOpen(false);
            if (ok) setTimeout(() => window.location.reload(), 600);
          })
        }
      >
        <p className="text-sm text-muted">Mọi booking, chỉnh sửa và tài khoản mới tạo sẽ bị xoá. Hành động không thể hoàn tác (trừ khi bạn đã sao lưu).</p>
      </ConfirmDialog>
    </div>
  );
}
