import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarDays, MapPin, Search, Users } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Stepper } from '@/components/ui/form';
import { Drawer } from '@/components/ui/dialog';
import { Dropdown, DropdownContent, DropdownTrigger } from '@/components/ui/primitives';
import { useSearchStore } from '@/stores/uiStore';
import { AREAS } from '@/data/seed/content';
import { addDays, todayISO } from '@/utils/date';
import { cn } from '@/utils/format';
import { useMediaQuery } from '@/hooks/useMotion';

export function validateDates(checkIn: string, checkOut: string): string | null {
  const today = todayISO();
  if (!checkIn || !checkOut) return 'Vui lòng chọn ngày nhận và trả phòng.';
  if (checkIn < today) return 'Không thể chọn ngày nhận phòng trong quá khứ.';
  if (checkOut <= checkIn) return 'Ngày trả phòng phải sau ngày nhận phòng.';
  return null;
}

function GuestsPicker({ light }: { light?: boolean }) {
  const s = useSearchStore();
  return (
    <Dropdown>
      <DropdownTrigger asChild>
        <button type="button" className={cn('flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left transition', light ? 'hover:bg-white/10' : 'hover:bg-slate-50')}>
          <Users className={cn('size-5 shrink-0', light ? 'text-aqua' : 'text-ocean')} />
          <span>
            <span className={cn('block text-[11px] font-semibold tracking-wider uppercase', light ? 'text-white/60' : 'text-muted')}>Khách & phòng</span>
            <span className={cn('block text-sm font-semibold', light ? 'text-white' : 'text-ink')}>
              {s.adults} NL · {s.children} TE · {s.rooms} phòng
            </span>
          </span>
        </button>
      </DropdownTrigger>
      <DropdownContent align="start">
        <div className="w-72 space-y-4 p-3">
          <Stepper label="Người lớn" value={s.adults} min={1} max={20} onChange={(v) => s.set({ adults: v })} />
          <Stepper label="Trẻ em" value={s.children} min={0} max={10} onChange={(v) => s.set({ children: v })} />
          <Stepper label="Số phòng" value={s.rooms} min={1} max={10} onChange={(v) => s.set({ rooms: v })} />
        </div>
      </DropdownContent>
    </Dropdown>
  );
}

function Fields({ light, stacked }: { light?: boolean; stacked?: boolean }) {
  const s = useSearchStore();
  const today = todayISO();
  const label = cn('block text-[11px] font-semibold tracking-wider uppercase', light ? 'text-white/60' : 'text-muted');
  const input = cn('w-full bg-transparent text-sm font-semibold outline-none [color-scheme:light]', light ? 'text-white [color-scheme:dark]' : 'text-ink');
  const cell = cn('flex items-center gap-3 rounded-2xl px-4 py-3 transition focus-within:ring-2 focus-within:ring-turquoise', light ? 'hover:bg-white/10' : 'hover:bg-slate-50');
  return (
    <div className={cn('grid gap-1', stacked ? 'grid-cols-1' : 'lg:grid-cols-[1.3fr_1fr_1fr_1.2fr]')}>
      <label className={cell}>
        <MapPin className={cn('size-5 shrink-0', light ? 'text-aqua' : 'text-ocean')} />
        <span className="min-w-0 flex-1">
          <span className={label}>Địa điểm</span>
          <select value={s.location} onChange={(e) => s.set({ location: e.target.value })} className={cn(input, 'cursor-pointer appearance-none')} aria-label="Địa điểm">
            <option value="" className="text-ink">Toàn vùng biển Quỳnh</option>
            {AREAS.map((a) => (
              <option key={a} value={a} className="text-ink">
                {a}
              </option>
            ))}
          </select>
        </span>
      </label>
      <label className={cell}>
        <CalendarDays className={cn('size-5 shrink-0', light ? 'text-aqua' : 'text-ocean')} />
        <span className="min-w-0 flex-1">
          <span className={label}>Nhận phòng</span>
          <input
            type="date"
            min={today}
            value={s.checkIn}
            onChange={(e) => s.set({ checkIn: e.target.value, checkOut: s.checkOut && s.checkOut > e.target.value ? s.checkOut : addDays(e.target.value, 1) })}
            className={input}
            aria-label="Ngày nhận phòng"
          />
        </span>
      </label>
      <label className={cell}>
        <CalendarDays className={cn('size-5 shrink-0', light ? 'text-aqua' : 'text-ocean')} />
        <span className="min-w-0 flex-1">
          <span className={label}>Trả phòng</span>
          <input type="date" min={s.checkIn ? addDays(s.checkIn, 1) : addDays(today, 1)} value={s.checkOut} onChange={(e) => s.set({ checkOut: e.target.value })} className={input} aria-label="Ngày trả phòng" />
        </span>
      </label>
      <GuestsPicker light={light} />
    </div>
  );
}

/** Thanh tìm kiếm Booking (glassmorphism trên Hero; fullscreen trên mobile). */
export function SearchBox({ variant = 'glass', className }: { variant?: 'glass' | 'solid'; className?: string }) {
  const navigate = useNavigate();
  const s = useSearchStore();
  const mobile = useMediaQuery('(max-width: 767px)');
  const [open, setOpen] = useState(false);
  const light = variant === 'glass';

  const submit = (e?: FormEvent) => {
    e?.preventDefault();
    let { checkIn, checkOut } = s;
    if (!checkIn || !checkOut) {
      checkIn = addDays(todayISO(), 7);
      checkOut = addDays(checkIn, 2);
      s.set({ checkIn, checkOut });
    }
    const err = validateDates(checkIn, checkOut);
    if (err) {
      toast.error(err);
      return;
    }
    setOpen(false);
    const q = new URLSearchParams({ checkIn, checkOut, adults: String(s.adults), children: String(s.children), rooms: String(s.rooms) });
    if (s.location) q.set('area', s.location);
    navigate(`/stays?${q.toString()}`);
  };

  if (mobile)
    return (
      <>
        <button type="button" onClick={() => setOpen(true)} className={cn('flex w-full items-center gap-3 rounded-full px-5 py-4 text-left shadow-lift', light ? 'glass text-white' : 'bg-white', className)}>
          <Search className="size-5" />
          <span>
            <span className="block text-sm font-semibold">Tìm nơi lưu trú</span>
            <span className={cn('block text-xs', light ? 'text-white/70' : 'text-muted')}>Địa điểm · Ngày · Số khách</span>
          </span>
        </button>
        <Drawer open={open} onOpenChange={setOpen} title="Tìm kiếm nơi lưu trú" side="bottom" footer={<Button className="w-full" size="lg" onClick={() => submit()}><Search /> Tìm kiếm</Button>}>
          <Fields stacked />
        </Drawer>
      </>
    );

  return (
    <form onSubmit={submit} className={cn('flex flex-col gap-2 rounded-[28px] p-2 lg:flex-row lg:items-center', light ? 'glass shadow-glow' : 'border border-line bg-white shadow-lift', className)} role="search" aria-label="Tìm kiếm nơi lưu trú">
      <div className="flex-1">
        <Fields light={light} />
      </div>
      <Button type="submit" size="lg" variant={light ? 'accent' : 'primary'} className="h-14 px-8">
        <Search /> Tìm kiếm
      </Button>
    </form>
  );
}
