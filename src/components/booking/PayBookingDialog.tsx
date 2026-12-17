import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Field, NativeSelect } from '@/components/ui/form';
import { Modal } from '@/components/ui/dialog';
import { useSettings } from '@/hooks/useData';
import { processPayment } from '@/services/bookingService';
import type { Actor } from '@/services/core';
import { PAYMENT_METHOD_LABEL } from '@/constants/labels';
import { formatVND } from '@/utils/format';
import type { Booking, PaymentMethod } from '@/types/models';
import type { PaymentScenario } from '@/types/cart';
import { DemoPaymentNotice, SCENARIOS } from '@/features/booking/CheckoutPage';

/** Thanh toán (lại) phần còn nợ của một đơn – mô phỏng. Dùng ở trang chi tiết đơn và trang kết quả/tra cứu. */
export function PayBookingDialog({ booking, actor, open, onOpenChange }: { booking: Booking; actor: Actor; open: boolean; onOpenChange: (open: boolean) => void }) {
  const settings = useSettings();
  const [method, setMethod] = useState<PaymentMethod>('vietqr');
  const [scenario, setScenario] = useState<PaymentScenario>('success');
  const [busy, setBusy] = useState(false);
  const due = booking.price.total - booking.paidAmount;
  const enabledMethods = (Object.keys(PAYMENT_METHOD_LABEL) as PaymentMethod[]).filter((m) => m !== 'pay_at_property' && settings.paymentMethods[m]);

  const pay = async () => {
    setBusy(true);
    try {
      const [o] = await processPayment([booking.id], method, scenario, actor);
      if (o?.status === 'success') toast.success(o.message);
      else toast.warning(o?.message ?? 'Đã xử lý');
      onOpenChange(false);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Đã có lỗi xảy ra');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={`Thanh toán ${formatVND(due)} · ${booking.code}`}
      footer={
        <Button loading={busy} onClick={pay}>
          Thanh toán (mô phỏng)
        </Button>
      }
    >
      <DemoPaymentNotice />
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Field label="Phương thức">
          {(fid) => (
            <NativeSelect id={fid} value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod)}>
              {enabledMethods.map((m) => (
                <option key={m} value={m}>
                  {PAYMENT_METHOD_LABEL[m]}
                </option>
              ))}
            </NativeSelect>
          )}
        </Field>
        <Field label="Kịch bản mô phỏng">
          {(fid) => (
            <NativeSelect id={fid} value={scenario} onChange={(e) => setScenario(e.target.value as PaymentScenario)}>
              {SCENARIOS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </NativeSelect>
          )}
        </Field>
      </div>
    </Modal>
  );
}
