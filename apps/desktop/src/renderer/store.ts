import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface AppearanceState {
  simpleMode: boolean;
  scale: number;
  autoSimple: boolean;
  lowEndDismissed: boolean;
  setAutoSimple(value: boolean): void;
  dismissLowEnd(): void;
  setSimpleMode: (value: boolean) => void;
  setScale: (value: number) => void;
}

export const useAppearance = create<AppearanceState>()(
  persist(
    (set) => ({
      simpleMode: false,
      scale: 100,
      autoSimple: true,
      lowEndDismissed: false,
      setAutoSimple: (autoSimple) => set({ autoSimple, lowEndDismissed: false }),
      dismissLowEnd: () => set({ lowEndDismissed: true }),
      setSimpleMode: (simpleMode) => set({ simpleMode }),
      setScale: (scale) => set({ scale: Math.min(150, Math.max(80, scale)) }),
    }),
    {
      name: 'nihon-appearance-v1',
      merge: (saved, current) => {
        const value = (saved && typeof saved === 'object' ? saved : {}) as Partial<AppearanceState>;
        return {
          ...current,
          simpleMode: value.simpleMode === true,
          scale:
            typeof value.scale === 'number' && Number.isFinite(value.scale)
              ? Math.max(80, Math.min(150, value.scale))
              : 100,
          autoSimple: value.autoSimple !== false,
          lowEndDismissed: value.lowEndDismissed === true,
        };
      },
    },
  ),
);
