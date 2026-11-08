import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface AppearanceState {
  simpleMode: boolean;
  scale: number;
  setSimpleMode: (value: boolean) => void;
  setScale: (value: number) => void;
}

export const useAppearance = create<AppearanceState>()(
  persist(
    (set) => ({
      simpleMode: false,
      scale: 100,
      setSimpleMode: (simpleMode) => set({ simpleMode }),
      setScale: (scale) => set({ scale: Math.min(150, Math.max(80, scale)) }),
    }),
    { name: 'nihon-appearance-v1' },
  ),
);
