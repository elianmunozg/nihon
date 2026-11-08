import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { DEFAULT_AUDIO_PREFERENCES, audioPreferencesSchema } from '@nihon/audio';
import type { AudioPreferences } from '@nihon/audio';

export interface WallpaperPreferences {
  fit: 'cover' | 'contain';
  dim: number;
  blur: number;
  staticVideo: boolean;
  lowCpu: boolean;
}

export const DEFAULT_WALLPAPER: WallpaperPreferences = {
  fit: 'cover',
  dim: 0.5,
  blur: 0,
  staticVideo: false,
  lowCpu: false,
};

interface ExperienceState {
  selectedPackId: string;
  audio: AudioPreferences;
  wallpaper: WallpaperPreferences;
  selectPack(id: string): void;
  setAudio(change: Partial<AudioPreferences>): void;
  setWallpaper(change: Partial<WallpaperPreferences>): void;
}

export const useExperience = create<ExperienceState>()(
  persist(
    (set) => ({
      selectedPackId: 'default',
      audio: DEFAULT_AUDIO_PREFERENCES,
      wallpaper: DEFAULT_WALLPAPER,
      selectPack: (selectedPackId) => set({ selectedPackId }),
      setAudio: (change) =>
        set((state) => {
          const parsed = audioPreferencesSchema.safeParse({ ...state.audio, ...change });
          return parsed.success ? { audio: parsed.data } : {};
        }),
      setWallpaper: (change) =>
        set((state) => ({
          wallpaper: {
            ...state.wallpaper,
            ...change,
            dim: Math.min(0.9, Math.max(0, change.dim ?? state.wallpaper.dim)),
            blur: Math.min(24, Math.max(0, change.blur ?? state.wallpaper.blur)),
          },
        })),
    }),
    {
      name: 'nihon-experience-v1',
      merge: (saved, current) => {
        if (!saved || typeof saved !== 'object') return current;
        const data = saved as Partial<ExperienceState>;
        const audio = audioPreferencesSchema.safeParse(data.audio ?? {});
        return {
          ...current,
          selectedPackId: typeof data.selectedPackId === 'string' ? data.selectedPackId : 'default',
          audio: audio.success ? audio.data : DEFAULT_AUDIO_PREFERENCES,
          wallpaper: { ...DEFAULT_WALLPAPER, ...(data.wallpaper ?? {}) },
        };
      },
    },
  ),
);
