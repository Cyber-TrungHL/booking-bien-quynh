import type { HTMLAttributes, ReactNode } from 'react';
import * as SwitchPrimitive from '@radix-ui/react-switch';
import * as CheckboxPrimitive from '@radix-ui/react-checkbox';
import * as TooltipPrimitive from '@radix-ui/react-tooltip';
import * as TabsPrimitive from '@radix-ui/react-tabs';
import * as DropdownPrimitive from '@radix-ui/react-dropdown-menu';
import { Check, Inbox } from 'lucide-react';
import { cn } from '@/utils/format';
import type { BadgeTone } from '@/constants/labels';

/* ---------------- Card ---------------- */
export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('rounded-2xl border border-line/80 bg-white shadow-[0_1px_2px_rgb(3_43_68/0.04)]', className)} {...props} />;
}
export function CardHeader({ title, description, action, className }: { title: ReactNode; description?: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cn('flex flex-wrap items-start justify-between gap-3 border-b border-line/70 px-5 py-4', className)}>
      <div className="min-w-0">
        <h3 className="text-base font-bold text-ocean-deep">{title}</h3>
        {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
      </div>
      {action}
    </div>
  );
}

/* ---------------- Badge ---------------- */
const TONES: Record<BadgeTone, string> = {
  neutral: 'bg-slate-100 text-slate-700',
  primary: 'bg-ocean/10 text-ocean',
  info: 'bg-sky-100 text-sky-800',
  success: 'bg-emerald-100 text-emerald-800',
  warning: 'bg-amber-100 text-amber-800',
  danger: 'bg-red-100 text-red-700',
  teal: 'bg-teal-100 text-teal-800',
  sand: 'bg-sand text-ocean-deep',
};
export function Badge({ tone = 'neutral', className, children, dot }: { tone?: BadgeTone; className?: string; children: ReactNode; dot?: boolean }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] leading-none font-semibold whitespace-nowrap', TONES[tone], className)}>
      {dot && <span className="size-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}

export function DemoBadge({ className }: { className?: string }) {
  return (
    <Badge tone="sand" className={cn('tracking-wide uppercase', className)}>
      Demo
    </Badge>
  );
}

/* ---------------- Skeleton / Empty ---------------- */
export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('skeleton rounded-xl', className)} aria-hidden />;
}

export function EmptyState({ title, description, action, icon }: { title: string; description?: ReactNode; action?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-white/60 px-6 py-14 text-center">
      <div className="mb-4 grid size-14 place-items-center rounded-2xl bg-aqua/25 text-ocean">{icon ?? <Inbox className="size-6" />}</div>
      <h3 className="text-base font-bold text-ocean-deep">{title}</h3>
      {description && <p className="mt-1 max-w-md text-sm text-muted">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

/* ---------------- Switch / Checkbox ---------------- */
export function Switch({ checked, onCheckedChange, label, id }: { checked: boolean; onCheckedChange: (v: boolean) => void; label?: string; id?: string }) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm">
      <SwitchPrimitive.Root
        id={id}
        checked={checked}
        onCheckedChange={onCheckedChange}
        className="relative h-6 w-11 shrink-0 rounded-full bg-slate-300 transition-colors data-[state=checked]:bg-ocean"
      >
        <SwitchPrimitive.Thumb className="block size-5 translate-x-0.5 rounded-full bg-white shadow transition-transform duration-300 ease-[var(--ease-out-expo)] data-[state=checked]:translate-x-[22px]" />
      </SwitchPrimitive.Root>
      {label && <span className="text-ink/80">{label}</span>}
    </label>
  );
}

export function Checkbox({ checked, onCheckedChange, label }: { checked: boolean; onCheckedChange: (v: boolean) => void; label: ReactNode }) {
  return (
    <label className="flex cursor-pointer items-center gap-2.5 py-1 text-sm text-ink/80 select-none">
      <CheckboxPrimitive.Root
        checked={checked}
        onCheckedChange={(v) => onCheckedChange(v === true)}
        className="grid size-5 shrink-0 place-items-center rounded-md border border-slate-300 bg-white transition data-[state=checked]:border-ocean data-[state=checked]:bg-ocean"
      >
        <CheckboxPrimitive.Indicator>
          <Check className="size-3.5 text-white" strokeWidth={3} />
        </CheckboxPrimitive.Indicator>
      </CheckboxPrimitive.Root>
      {label}
    </label>
  );
}

/* ---------------- Tooltip ---------------- */
export function Tooltip({ content, children }: { content: ReactNode; children: ReactNode }) {
  return (
    <TooltipPrimitive.Root delayDuration={200}>
      <TooltipPrimitive.Trigger asChild>{children}</TooltipPrimitive.Trigger>
      <TooltipPrimitive.Portal>
        <TooltipPrimitive.Content sideOffset={6} className="z-[80] max-w-xs rounded-lg bg-navy px-2.5 py-1.5 text-xs text-white shadow-lift data-[state=delayed-open]:animate-in">
          {content}
          <TooltipPrimitive.Arrow className="fill-navy" />
        </TooltipPrimitive.Content>
      </TooltipPrimitive.Portal>
    </TooltipPrimitive.Root>
  );
}
export const TooltipProvider = TooltipPrimitive.Provider;

/* ---------------- Tabs ---------------- */
export const Tabs = TabsPrimitive.Root;
export function TabsList({ className, children }: { className?: string; children: ReactNode }) {
  return <TabsPrimitive.List className={cn('no-scrollbar inline-flex max-w-full gap-1 overflow-x-auto rounded-full bg-ocean-deep/5 p-1', className)}>{children}</TabsPrimitive.List>;
}
export function TabsTrigger({ value, children }: { value: string; children: ReactNode }) {
  return (
    <TabsPrimitive.Trigger
      value={value}
      className="rounded-full px-4 py-2 text-sm font-semibold whitespace-nowrap text-muted transition data-[state=active]:bg-white data-[state=active]:text-ocean-deep data-[state=active]:shadow-sm"
    >
      {children}
    </TabsPrimitive.Trigger>
  );
}
export const TabsContent = TabsPrimitive.Content;

/* ---------------- Dropdown ---------------- */
export const Dropdown = DropdownPrimitive.Root;
export const DropdownTrigger = DropdownPrimitive.Trigger;
export function DropdownContent({ children, align = 'end' }: { children: ReactNode; align?: 'start' | 'end' | 'center' }) {
  return (
    <DropdownPrimitive.Portal>
      <DropdownPrimitive.Content align={align} sideOffset={8} className="z-[70] min-w-52 rounded-2xl border border-line bg-white p-1.5 shadow-lift">
        {children}
      </DropdownPrimitive.Content>
    </DropdownPrimitive.Portal>
  );
}
export function DropdownItem({ children, onSelect, danger }: { children: ReactNode; onSelect?: () => void; danger?: boolean }) {
  return (
    <DropdownPrimitive.Item
      onSelect={onSelect}
      className={cn('flex cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-sm outline-none data-[highlighted]:bg-ocean-deep/5 [&_svg]:size-4', danger ? 'text-red-600' : 'text-ink')}
    >
      {children}
    </DropdownPrimitive.Item>
  );
}
export const DropdownSeparator = () => <DropdownPrimitive.Separator className="my-1 h-px bg-line" />;

/* ---------------- Stat ---------------- */
export function StatCard({ label, value, hint, icon, tone = 'ocean' }: { label: string; value: ReactNode; hint?: ReactNode; icon?: ReactNode; tone?: 'ocean' | 'sunset' | 'teal' | 'navy' | 'red' }) {
  const toneCls = { ocean: 'bg-ocean/10 text-ocean', sunset: 'bg-sunset/15 text-[#b9620a]', teal: 'bg-teal-100 text-teal-700', navy: 'bg-ocean-deep/10 text-ocean-deep', red: 'bg-red-100 text-red-600' }[tone];
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[13px] font-medium text-muted">{label}</p>
          <p className="mt-1.5 truncate text-2xl font-bold tracking-tight text-ocean-deep tabular-nums">{value}</p>
        </div>
        {icon && <div className={cn('grid size-10 shrink-0 place-items-center rounded-xl [&_svg]:size-5', toneCls)}>{icon}</div>}
      </div>
      {hint && <p className="mt-2 text-xs text-muted">{hint}</p>}
    </Card>
  );
}

export function PageHeader({ title, description, actions, eyebrow }: { title: ReactNode; description?: ReactNode; actions?: ReactNode; eyebrow?: string }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {eyebrow && <p className="eyebrow mb-1.5 text-ocean">{eyebrow}</p>}
        <h1 className="text-2xl font-bold text-ocean-deep sm:text-[28px]">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-sm text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
