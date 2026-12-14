import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type MotionPreference = 'auto' | 'full' | 'reduced';

interface UiState {
  motion: MotionPreference;
  preloaderSeen: boolean;
  setMotion: (m: MotionPreference) => void;
  setPreloaderSeen: (v: boolean) => void;
}

export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      motion: 'auto',
      preloaderSeen: false,
      setMotion: (motion) => set({ motion }),
      setPreloaderSeen: (preloaderSeen) => set({ preloaderSeen }),
    }),
    { name: 'bq.ui', partialize: (s) => ({ motion: s.motion }) },
  ),
);

export interface SearchState {
  location: string;
  checkIn: string;
  checkOut: string;
  adults: number;
  children: number;
  rooms: number;
  set: (p: Partial<Omit<SearchState, 'set'>>) => void;
}

export const useSearchStore = create<SearchState>()(
  persist(
    (set) => ({
      location: '',
      checkIn: '',
      checkOut: '',
      adults: 2,
      children: 0,
      rooms: 1,
      set: (p) => set(p),
    }),
    { name: 'bq.search' },
  ),
);
