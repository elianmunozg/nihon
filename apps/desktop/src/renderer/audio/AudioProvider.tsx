import { t, useMessages } from '@nihon/ui';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { AudioEngine, MUSIC_CONTEXTS } from '@nihon/audio';
import type { AudioEvent, MusicContext, PackManifest } from '@nihon/audio';
import { FocusProvider } from '@nihon/ui';
import type { LoadedPack, PackSummary } from '../../shared/packs';
import { useExperience } from './preferences';
import { ExperienceContext } from './experience-context';
import type { ExperienceContextValue } from './experience-context';

export function AudioProvider({ children }: { children: ReactNode }) {
  useMessages();
  const [engine] = useState(() => new AudioEngine());
  const [packs, setPacks] = useState<PackSummary[]>([]);
  const [pack, setPack] = useState<LoadedPack | null>(null);
  const [completedKey, setCompletedKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [screen, setScreen] = useState('mainMenu');
  const [previewContext, setPreviewContext] = useState<MusicContext | null>(null);
  const [revision, setRevision] = useState(0);
  const sequence = useRef(0);
  const interacted = useRef(false);
  const { selectedPackId, audio, selectPack } = useExperience();
  const packKey = `${selectedPackId}:${revision}`;
  const loading = completedKey !== packKey;

  const reload = useCallback(async () => {
    try {
      setPacks(await window.nihon.packs.list());
      setRevision((value) => value + 1);
    } catch (cause: unknown) {
      setError(cause instanceof Error ? cause.message : String(cause));
    }
  }, []);

  useEffect(() => {
    let active = true;
    void window.nihon.packs
      .list()
      .then((next) => {
        if (active) setPacks(next);
      })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : String(cause));
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const request = ++sequence.current;
    void window.nihon.packs
      .load(selectedPackId)
      .then(async (loaded) => {
        if (cancelled || request !== sequence.current) return;
        const files = new Map(loaded.files.map((file) => [file.path, file.url]));
        await engine.loadPack(
          loaded.manifest,
          (path) => {
            const url = files.get(path);
            if (!url) throw new Error(`Pack file is missing: ${path}`);
            return url;
          },
          loaded.analysis,
          (analysis) => {
            void window.nihon.packs.saveAnalysis(loaded.id, analysis).catch((cause: unknown) => {
              if (!cancelled)
                setError(
                  t('Audio cache: {{value1}}', {
                    value1: cause instanceof Error ? cause.message : String(cause),
                  }),
                );
            });
          },
        );
        if (!cancelled && request === sequence.current) {
          setPack(loaded);
          setCompletedKey(packKey);
          setError(null);
        }
      })
      .catch((cause: unknown) => {
        if (!cancelled) {
          setError(cause instanceof Error ? cause.message : String(cause));
          setCompletedKey(packKey);
          if (selectedPackId !== 'default') selectPack('default');
        }
      });
    return () => {
      cancelled = true;
    };
  }, [engine, selectedPackId, packKey, selectPack]);

  useEffect(() => {
    engine.setPreferences(audio);
  }, [audio, engine]);
  const musicContext = MUSIC_CONTEXTS.includes(screen as MusicContext)
    ? (screen as MusicContext)
    : 'mainMenu';
  useEffect(() => {
    engine.setContext(previewContext ?? musicContext);
  }, [engine, musicContext, previewContext, pack]);

  useEffect(() => {
    const unlock = () => {
      interacted.current = true;
      void engine.unlock().catch(() => undefined);
    };
    const trustedUnlock = (event: Event) => {
      if (event.isTrusted) unlock();
    };
    const blur = () => engine.setFocused(false);
    const focus = () => engine.setFocused(true);
    window.addEventListener('pointerdown', trustedUnlock, true);
    window.addEventListener('keydown', trustedUnlock, true);
    window.addEventListener('nihon:gamepad-interaction', unlock, true);
    window.addEventListener('blur', blur);
    window.addEventListener('focus', focus);
    return () => {
      window.removeEventListener('pointerdown', trustedUnlock, true);
      window.removeEventListener('keydown', trustedUnlock, true);
      window.removeEventListener('nihon:gamepad-interaction', unlock, true);
      window.removeEventListener('blur', blur);
      window.removeEventListener('focus', focus);
    };
  }, [engine]);

  const play = useCallback(
    (event: AudioEvent, options?: { pageTurnSound?: boolean }) => {
      if (!interacted.current) return;
      void engine.unlock().catch(() => undefined);
      engine.play(event, options);
    },
    [engine],
  );
  const changeScreen = useCallback((next: string) => {
    setScreen(next);
    setPreviewContext(null);
  }, []);
  const saveManifest = useCallback(
    async (manifest: PackManifest) => {
      if (!pack) return;
      const updated = await window.nihon.packs.saveManifest(pack.id, manifest);
      setPack(updated);
      setRevision((value) => value + 1);
      play('success');
    },
    [pack, play],
  );

  const value = useMemo<ExperienceContextValue>(
    () => ({
      engine,
      packs,
      pack,
      loading,
      error,
      screen,
      previewContext,
      setPreviewContext,
      setScreen: changeScreen,
      reload,
      saveManifest,
      play,
    }),
    [
      engine,
      packs,
      pack,
      loading,
      error,
      screen,
      previewContext,
      changeScreen,
      reload,
      saveManifest,
      play,
    ],
  );
  return (
    <ExperienceContext.Provider value={value}>
      <FocusProvider onEvent={play}>{children}</FocusProvider>
    </ExperienceContext.Provider>
  );
}
