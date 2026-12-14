import { AirVent, Bike, Bus, Check, Coffee, ConciergeBell, CookingPot, DoorOpen, Flame, ParkingCircle, PawPrint, Trees, Tv, UtensilsCrossed, Waves, WavesLadder, Wifi, type LucideIcon } from 'lucide-react';
import { cn } from '@/utils/format';

/** Ánh xạ tường minh để tree-shaking (không import toàn bộ thư viện icon). */
const MAP: Record<string, LucideIcon> = { Wifi, AirVent, WavesLadder, ParkingCircle, Coffee, PawPrint, Waves, UtensilsCrossed, Flame, Bike, Bus, Trees, CookingPot, Tv, DoorOpen, ConciergeBell };

export function AmenityIcon({ name, className }: { name: string; className?: string }) {
  const I = MAP[name] ?? Check;
  return <I className={cn('size-5 text-ocean', className)} />;
}
