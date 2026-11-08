import { z } from 'zod';
import { AUDIO_EVENTS } from './manifest';

export const audioPreferencesSchema = z
  .object({
    masterVolume: z.number().min(0).max(1).default(0.8),
    musicVolume: z.number().min(0).max(1).default(0.45),
    sfxVolume: z.number().min(0).max(1).default(0.65),
    masterMuted: z.boolean().default(false),
    musicMuted: z.boolean().default(false),
    sfxMuted: z.boolean().default(false),
    mutedEvents: z.array(z.enum(AUDIO_EVENTS)).default([]),
    pageTurnSound: z.boolean().default(false),
    readerMusicVolume: z.number().min(0).max(1).default(0.25),
    readerMusicMuted: z.boolean().default(false),
    pauseOnBlur: z.boolean().default(true),
    pitchVariation: z.boolean().default(false),
    crossfadeMs: z.number().min(0).max(5000).default(900),
  })
  .strict();

export type AudioPreferences = z.infer<typeof audioPreferencesSchema>;
export const DEFAULT_AUDIO_PREFERENCES: AudioPreferences = audioPreferencesSchema.parse({});

export function equalPowerCrossfade(progress: number): { outgoing: number; incoming: number } {
  const bounded = Math.max(0, Math.min(1, progress));
  return {
    outgoing: Math.cos((bounded * Math.PI) / 2),
    incoming: Math.sin((bounded * Math.PI) / 2),
  };
}

export function musicGain(preferences: AudioPreferences, context: string, ducked: boolean): number {
  if (
    preferences.musicMuted ||
    preferences.masterMuted ||
    (context === 'reader' && preferences.readerMusicMuted)
  )
    return 0;
  return (
    preferences.musicVolume *
    (context === 'reader' ? preferences.readerMusicVolume : 1) *
    (ducked ? 0.3 : 1)
  );
}
