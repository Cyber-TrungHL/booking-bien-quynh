import { useState } from 'react';
import { Info, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/form';
import { lookupBookingGroup } from '@/services/bookingResultService';

/** Ghi chú phạm vi tra cứu: dữ liệu chỉ nằm trong trình duyệt hiện tại. */
export function LocalDataNotice({ className }: { className?: string }) {
  return (
    <p role="note" className={`flex gap-2 rounded-2xl bg-sky-50 p-3 text-xs leading-5 text-ocean-deep ${className ?? ''}`}>
      <Info className="mt-0.5 size-4 shrink-0" />
      <span>
        Đơn đặt được lưu cục bộ trong trình duyệt bạn đã dùng để đặt. Tra cứu chỉ tìm thấy đơn có trong <strong>trình duyệt hiện tại</strong>; trên máy, trình duyệt khác hoặc sau khi xoá dữ liệu
        duyệt web sẽ không thấy đơn.
      </span>
    </p>
  );
}

/** Tra cứu đơn bằng mã đơn/mã nhóm + email hoặc số điện thoại đã dùng khi đặt. */
export function BookingLookupForm({ defaultCode = '', onFound }: { defaultCode?: string; onFound: (groupCode: string) => void }) {
  const [code, setCode] = useState(defaultCode);
  const [contact, setContact] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      onFound(await lookupBookingGroup(code, contact));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không tra cứu được đơn.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="grid gap-4">
      <Field label="Mã đơn hoặc mã nhóm" required hint="Ví dụ: BQ-7KQ2MX hoặc GR-4HT9PA (in trên phiếu xác nhận)">
        {(id) => <Input id={id} value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} autoComplete="off" spellCheck={false} />}
      </Field>
      <Field label="Email hoặc số điện thoại đã dùng khi đặt" required>
        {(id) => <Input id={id} value={contact} onChange={(e) => setContact(e.target.value)} autoComplete="email" />}
      </Field>
      {error && (
        <p role="alert" className="rounded-2xl bg-red-50 p-3 text-sm font-medium text-red-700">
          {error}
        </p>
      )}
      <Button type="submit" loading={busy} disabled={busy}>
        <Search /> Tra cứu đơn
      </Button>
      <LocalDataNotice />
    </form>
  );
}
