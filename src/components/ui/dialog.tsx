import type { ReactNode } from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { cn } from '@/utils/format';
import { Button } from './button';
import { useMediaQuery } from '@/hooks/useMotion';

interface ModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

const SIZES = { sm: 'max-w-md', md: 'max-w-xl', lg: 'max-w-3xl', xl: 'max-w-5xl' };

/** Modal có animation (scale + fade). Trên mobile hiển thị dạng bottom sheet. */
export function Modal({ open, onOpenChange, title, description, children, footer, size = 'md' }: ModalProps) {
  const mobile = useMediaQuery('(max-width: 639px)');
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <AnimatePresence>
        {open && (
          <DialogPrimitive.Portal forceMount>
            <DialogPrimitive.Overlay asChild forceMount>
              <motion.div
                className="fixed inset-0 z-[60] bg-navy/50 backdrop-blur-sm"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
              />
            </DialogPrimitive.Overlay>
            <DialogPrimitive.Content asChild forceMount aria-describedby={description ? undefined : undefined}>
              <motion.div
                data-lenis-prevent
                className={cn(
                  'fixed z-[61] flex max-h-[92dvh] w-full flex-col bg-white shadow-lift outline-none',
                  mobile ? 'inset-x-0 bottom-0 rounded-t-3xl' : `top-1/2 left-1/2 ${SIZES[size]} rounded-3xl`,
                )}
                initial={mobile ? { y: '100%' } : { opacity: 0, scale: 0.94, x: '-50%', y: '-46%' }}
                animate={mobile ? { y: 0 } : { opacity: 1, scale: 1, x: '-50%', y: '-50%' }}
                exit={mobile ? { y: '100%' } : { opacity: 0, scale: 0.96, x: '-50%', y: '-48%' }}
                transition={{ type: 'spring', damping: 30, stiffness: 320 }}
              >
                {mobile && <div className="mx-auto mt-2.5 h-1.5 w-12 rounded-full bg-slate-200" aria-hidden />}
                <div className="flex items-start justify-between gap-4 border-b border-line px-6 py-4">
                  <div>
                    <DialogPrimitive.Title className="text-lg font-bold text-ocean-deep">{title}</DialogPrimitive.Title>
                    {description ? (
                      <DialogPrimitive.Description className="mt-0.5 text-sm text-muted">{description}</DialogPrimitive.Description>
                    ) : (
                      <DialogPrimitive.Description className="sr-only">Hộp thoại</DialogPrimitive.Description>
                    )}
                  </div>
                  <DialogPrimitive.Close asChild>
                    <Button variant="ghost" size="icon-sm" aria-label="Đóng">
                      <X />
                    </Button>
                  </DialogPrimitive.Close>
                </div>
                <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
                {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-line px-6 py-4">{footer}</div>}
              </motion.div>
            </DialogPrimitive.Content>
          </DialogPrimitive.Portal>
        )}
      </AnimatePresence>
    </DialogPrimitive.Root>
  );
}

interface DrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  children: ReactNode;
  side?: 'right' | 'left' | 'bottom';
  footer?: ReactNode;
  className?: string;
}

/** Drawer trượt cạnh (desktop) / bottom sheet (mobile). */
export function Drawer({ open, onOpenChange, title, children, side = 'right', footer, className }: DrawerProps) {
  const mobile = useMediaQuery('(max-width: 767px)');
  const s = mobile ? 'bottom' : side;
  const pos = s === 'right' ? 'inset-y-0 right-0 w-full max-w-md' : s === 'left' ? 'inset-y-0 left-0 w-full max-w-sm' : 'inset-x-0 bottom-0 max-h-[88dvh] rounded-t-3xl';
  const from = s === 'right' ? { x: '100%' } : s === 'left' ? { x: '-100%' } : { y: '100%' };
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <AnimatePresence>
        {open && (
          <DialogPrimitive.Portal forceMount>
            <DialogPrimitive.Overlay asChild forceMount>
              <motion.div className="fixed inset-0 z-[60] bg-navy/45 backdrop-blur-[2px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
            </DialogPrimitive.Overlay>
            <DialogPrimitive.Content asChild forceMount>
              <motion.div
                data-lenis-prevent
                className={cn('fixed z-[61] flex flex-col bg-white shadow-lift outline-none', pos, className)}
                initial={from}
                animate={{ x: 0, y: 0 }}
                exit={from}
                transition={{ type: 'spring', damping: 32, stiffness: 300 }}
              >
                {s === 'bottom' && <div className="mx-auto mt-2.5 h-1.5 w-12 rounded-full bg-slate-200" aria-hidden />}
                <div className="flex items-center justify-between border-b border-line px-5 py-4">
                  <DialogPrimitive.Title className="text-lg font-bold text-ocean-deep">{title}</DialogPrimitive.Title>
                  <DialogPrimitive.Description className="sr-only">Bảng điều khiển</DialogPrimitive.Description>
                  <DialogPrimitive.Close asChild>
                    <Button variant="ghost" size="icon-sm" aria-label="Đóng">
                      <X />
                    </Button>
                  </DialogPrimitive.Close>
                </div>
                <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
                {footer && <div className="border-t border-line px-5 py-4">{footer}</div>}
              </motion.div>
            </DialogPrimitive.Content>
          </DialogPrimitive.Portal>
        )}
      </AnimatePresence>
    </DialogPrimitive.Root>
  );
}

/** Hộp xác nhận nhanh có ô lý do (tuỳ chọn). */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = 'Xác nhận',
  danger,
  onConfirm,
  loading,
  children,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  loading?: boolean;
  children?: ReactNode;
}) {
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      description={description}
      size="sm"
      footer={
        <>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Đóng
          </Button>
          <Button variant={danger ? 'danger' : 'primary'} onClick={onConfirm} loading={loading}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      {children ?? <p className="text-sm text-muted">Bạn có chắc chắn muốn thực hiện thao tác này?</p>}
    </Modal>
  );
}
