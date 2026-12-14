import { useEffect, useState } from 'react';
import { useUiStore } from '@/stores/uiStore';
import { useSettings } from './useData';

function getMql(query: string): MediaQueryList | null {
  return typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(query) : null;
}

export function useMediaQuery(query: string): boolean {
  const [match, setMatch] = useState(() => getMql(query)?.matches ?? false);
  useEffect(() => {
    const mql = getMql(query);
    if (!mql) return;
    const fn = () => setMatch(mql.matches);
    fn();
    mql.addEventListener('change', fn);
    return () => mql.removeEventListener('change', fn);
  }, [query]);
  return match;
}

/** Thiết bị cấu hình thấp (ước lượng): ít nhân CPU hoặc ít RAM. */
export function isLowEndDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const cores = navigator.hardwareConcurrency ?? 8;
  const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
  return cores <= 2 || mem <= 2;
}

/**
 * true => giảm animation: theo prefers-reduced-motion của hệ điều hành,
 * tuỳ chọn người dùng, cấu hình hệ thống, hoặc thiết bị yếu.
 */
export function useReducedMotion(): boolean {
  const pref = useUiStore((s) => s.motion);
  const settings = useSettings();
  const osReduced = useMediaQuery('(prefers-reduced-motion: reduce)');
  if (!settings.features.animations) return true;
  if (pref === 'reduced') return true;
  if (pref === 'full') return false;
  return osReduced || isLowEndDevice();
}

export function useIsDesktop() {
  return useMediaQuery('(min-width: 1024px) and (pointer: fine)');
}
