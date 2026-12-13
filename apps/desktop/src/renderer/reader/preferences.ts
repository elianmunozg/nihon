import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { ImageFit, ReadingDirection, ReadingStyle } from './model';
import type { UpscaleMode } from './upscaling/upscaler';
export interface ReaderPreferences {
  upscaleMode: UpscaleMode;
  sharpness: number;
  style: ReadingStyle;
  direction: ReadingDirection;
  fitByStyle: Record<ReadingStyle, ImageFit>;
  bar: 'simple' | 'sticky';
  gap: number;
  dark: boolean;
  background: string;
  preload: number;
  pageTurnSound: boolean;
  autoAdvance: boolean;
}
export const DEFAULT_FITS: Readonly<Record<ReadingStyle, ImageFit>> = {
  strip: 'width',
  single: 'screen',
  double: 'screen',
  plus: 'screen',
};
export const DEFAULT_READER: ReaderPreferences = {
  upscaleMode: 'off',
  sharpness: 0.4,
  style: 'single',
  direction: 'ltr',
  fitByStyle: { ...DEFAULT_FITS },
  bar: 'sticky',
  gap: 16,
  dark: true,
  background: '#13243a',
  preload: 3,
  pageTurnSound: false,
  autoAdvance: false,
};
export function parseReaderPreferences(value: unknown): ReaderPreferences {
  const data = (value && typeof value === 'object' ? value : {}) as Partial<ReaderPreferences>;
  const number = (value: unknown, fallback: number, max: number) =>
    typeof value === 'number' && Number.isFinite(value)
      ? Math.max(0, Math.min(max, Math.round(value)))
      : fallback;
  return {
    upscaleMode: ['off', 'fast', 'quality'].includes(data.upscaleMode ?? '')
      ? data.upscaleMode!
      : 'off',
    sharpness:
      typeof data.sharpness === 'number' && Number.isFinite(data.sharpness)
        ? Math.max(0, Math.min(1, data.sharpness))
        : 0.4,
    style: ['strip', 'single', 'double', 'plus'].includes(data.style ?? '')
      ? data.style!
      : 'single',
    direction: data.direction === 'rtl' ? 'rtl' : 'ltr',
    fitByStyle: Object.fromEntries(
      Object.entries(DEFAULT_FITS).map(([style, fallback]) => {
        const fit = data.fitByStyle?.[style as ReadingStyle];
        return [
          style,
          ['width', 'height', 'screen', 'original'].includes(fit ?? '') ? fit : fallback,
        ];
      }),
    ) as Record<ReadingStyle, ImageFit>,
    bar: data.bar === 'simple' ? 'simple' : 'sticky',
    gap: number(data.gap, 16, 64),
    dark: data.dark !== false,
    background: /^#[0-9a-f]{6}$/i.test(data.background ?? '')
      ? data.background!
      : DEFAULT_READER.background,
    preload: number(data.preload, 3, 12),
    pageTurnSound: data.pageTurnSound === true,
    autoAdvance: data.autoAdvance === true,
  };
}
interface ReaderSettings {
  global: ReaderPreferences;
  manga: Record<string, ReaderPreferences>;
  update(id: number, patch: Partial<ReaderPreferences>): void;
  override(id: number, enabled: boolean): void;
}
export const useReaderSettings = create<ReaderSettings>()(
  persist(
    (set) => ({
      global: DEFAULT_READER,
      manga: {},
      update: (id, patch) =>
        set((state) =>
          state.manga[id]
            ? {
                manga: {
                  ...state.manga,
                  [id]: parseReaderPreferences({ ...state.manga[id], ...patch }),
                },
              }
            : { global: parseReaderPreferences({ ...state.global, ...patch }) },
        ),
      override: (id, enabled) =>
        set((state) => {
          const manga = { ...state.manga };
          if (enabled) manga[id] = { ...state.global, fitByStyle: { ...state.global.fitByStyle } };
          else delete manga[id];
          return { manga };
        }),
    }),
    {
      name: 'nihon-reader-preferences-v1',
      version: 1,
      // Version 0 had one global fit. Ignore it once, for global and per-manga preferences.
      // Versioned per-style choices then survive every subsequent restart.
      migrate: (saved) => {
        const value = (saved && typeof saved === 'object' ? saved : {}) as Partial<ReaderSettings>;
        return {
          global: parseReaderPreferences(value.global),
          manga: Object.fromEntries(
            Object.entries(value.manga ?? {})
              .filter(([id]) => /^\d+$/.test(id))
              .map(([id, prefs]) => [id, parseReaderPreferences(prefs)]),
          ),
        };
      },
      merge: (saved, current) => {
        const value = (saved && typeof saved === 'object' ? saved : {}) as Partial<ReaderSettings>;
        return {
          ...current,
          global: parseReaderPreferences(value.global),
          manga: Object.fromEntries(
            Object.entries(value.manga ?? {})
              .filter(([id]) => /^\d+$/.test(id))
              .map(([id, prefs]) => [id, parseReaderPreferences(prefs)]),
          ),
        };
      },
    },
  ),
);
