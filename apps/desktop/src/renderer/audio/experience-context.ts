import { createContext, useContext } from 'react';
import type { AudioEngine, AudioEvent, MusicContext, PackManifest } from '@nihon/audio';
import type { LoadedPack, PackSummary } from '../../shared/packs';

export interface ExperienceContextValue {
  engine: AudioEngine;
  packs: PackSummary[];
  pack: LoadedPack | null;
  loading: boolean;
  error: string | null;
  screen: string;
  previewContext: MusicContext | null;
  setPreviewContext(context: MusicContext | null): void;
  setScreen(screen: string): void;
  reload(): Promise<void>;
  saveManifest(manifest: PackManifest): Promise<void>;
  play(event: AudioEvent, options?: { pageTurnSound?: boolean }): void;
}

export const ExperienceContext = createContext<ExperienceContextValue | null>(null);
export function useAudioExperience(): ExperienceContextValue {
  const value = useContext(ExperienceContext);
  if (!value) throw new Error('Audio experience requires its provider.');
  return value;
}
