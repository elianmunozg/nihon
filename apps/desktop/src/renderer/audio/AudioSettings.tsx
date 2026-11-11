import { t, useMessages } from '@nihon/ui';
import { useEffect, useMemo, useState } from 'react';
import { AUDIO_EVENTS, MUSIC_CONTEXTS, WALLPAPER_SLOTS } from '@nihon/audio';
import type {
  AudioDiagnostics,
  AudioEvent,
  AudioPreferences,
  MusicContext,
  PackManifest,
  WallpaperSlot,
} from '@nihon/audio';
import { Panel, TabBar, useFocusNavigation } from '@nihon/ui';
import type { LoadedPack, PackFileInfo } from '../../shared/packs';
import { useAudioExperience } from './experience-context';
import { useExperience } from './preferences';
import styles from './experience.module.css';

const TABS = [
  { id: 'audio', label: 'Audio' },
  { id: 'mapper', label: 'Sound Mapper' },
  { id: 'wallpaper', label: 'Wallpaper' },
] as const;
type AudioTab = (typeof TABS)[number]['id'];
const label = (name: string) =>
  t(name.replace(/([A-Z])/g, ' $1').replace(/^./, (value) => value.toUpperCase()));

function Range({
  name,
  value,
  onChange,
  max = 100,
  suffix = '%',
}: {
  name: string;
  value: number;
  onChange: (value: number) => void;
  max?: number;
  suffix?: string;
}) {
  useMessages();
  return (
    <div className={styles.row}>
      <label htmlFor={`audio-${name}`}>{t(name)}</label>
      <div className={styles.range}>
        <input
          id={`audio-${name}`}
          aria-label={t(name)}
          type="range"
          min="0"
          max={max}
          value={value}
          onChange={(event) => onChange(Number(event.target.value))}
        />
        <output>
          {Math.round(value)}
          {suffix}
        </output>
      </div>
    </div>
  );
}

function Toggle({
  name,
  value,
  onChange,
}: {
  name: string;
  value: boolean;
  onChange: (value: boolean) => void;
}) {
  useMessages();
  return (
    <label className={`${styles.row} ${styles.switch}`}>
      <span>{t(name)}</span>
      <input
        type="checkbox"
        aria-label={t(name)}
        checked={value}
        onChange={(event) => onChange(event.target.checked)}
      />
    </label>
  );
}

function assignments(manifest: PackManifest, path: string): string[] {
  return [
    ...Object.entries(manifest.sfx)
      .filter(([, candidate]) => candidate === path)
      .map(([event]) => event),
    ...Object.entries(manifest.music)
      .filter(([, candidates]) => candidates.includes(path))
      .map(([context]) => `Music: ${label(context)}`),
    ...Object.entries(manifest.wallpapers)
      .filter(([, candidate]) => candidate === path)
      .map(([slot]) => `Wallpaper: ${label(slot)}`),
  ];
}

function SoundMapper({ pack, onSaved }: { pack: LoadedPack; onSaved: (message: string) => void }) {
  useMessages();
  const { engine, saveManifest, play } = useAudioExperience();
  const [draft, setDraft] = useState<PackManifest>(() => ({
    ...structuredClone(pack.manifest),
    files: pack.files.map((file) => ({
      path: file.path,
      kind: file.kind,
      bytes: file.bytes,
      ...(file.duration !== undefined ? { duration: file.duration } : {}),
    })),
  }));
  const [previewPath, setPreviewPath] = useState<string | null>(null);
  const [wallPreview, setWallPreview] = useState<PackFileInfo | null>(null);
  const [event, setEvent] = useState<AudioEvent>('cursorMove');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dirty = JSON.stringify(draft) !== JSON.stringify(pack.manifest);
  useEffect(() => {
    if (!previewPath) return;
    const timer = setInterval(() => {
      const current = engine.getDiagnostics().previewPath;
      if (current !== previewPath) setPreviewPath(current);
    }, 120);
    return () => clearInterval(timer);
  }, [engine, previewPath]);
  useEffect(() => () => engine.stopPreview(), [engine]);

  function assign(file: PackFileInfo, target: string) {
    if (!target) return;
    const next = structuredClone(draft);
    const [category, key] = target.split(':');
    if (category === 'sfx' && AUDIO_EVENTS.includes(key as AudioEvent))
      next.sfx[key as AudioEvent] = file.path;
    if (category === 'music' && MUSIC_CONTEXTS.includes(key as MusicContext)) {
      next.music[key as MusicContext] = [
        ...new Set([...(next.music[key as MusicContext] ?? []), file.path]),
      ];
      const entry = next.files?.find((candidate) => candidate.path === file.path);
      if (entry) entry.kind = 'music';
    }
    if (category === 'wall' && WALLPAPER_SLOTS.includes(key as WallpaperSlot))
      next.wallpapers[key as WallpaperSlot] = file.path;
    setDraft(next);
  }

  function clear(path: string) {
    const next = structuredClone(draft);
    for (const key of AUDIO_EVENTS) if (next.sfx[key] === path) delete next.sfx[key];
    for (const key of MUSIC_CONTEXTS)
      if (next.music[key]) next.music[key] = next.music[key]!.filter((value) => value !== path);
    for (const key of WALLPAPER_SLOTS)
      if (next.wallpapers[key] === path) delete next.wallpapers[key];
    setDraft(next);
  }

  async function preview(file: PackFileInfo) {
    setError(null);
    if (file.kind === 'wall') {
      setWallPreview((current) => (current?.path === file.path ? null : file));
      return;
    }
    if (engine.getDiagnostics().previewPath === file.path) {
      engine.stopPreview();
      setPreviewPath(null);
      return;
    }
    try {
      await engine.unlock();
      await engine.preview(file.path, file.kind);
      setPreviewPath(file.path);
    } catch (cause: unknown) {
      setError(cause instanceof Error ? cause.message : String(cause));
    }
  }

  async function save() {
    setSaving(true);
    setError(null);
    try {
      await saveManifest(draft);
      onSaved('Sound mapping saved. Your media files were not changed.');
    } catch (cause: unknown) {
      setError(cause instanceof Error ? cause.message : String(cause));
      play('error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div role="tabpanel" aria-label={t('Sound Mapper')}>
      <div className={styles.mapperHeader}>
        <p className={styles.note}>
          {t('Assign a file to several events. Choosing an event replaces its previous file.')}
        </p>
        <button
          type="button"
          className={`${styles.button} ${styles.primary}`}
          disabled={pack.id === 'default' || saving || !dirty}
          onClick={() => void save()}
        >
          {saving ? t('Saving…') : t('Save mapping')}
        </button>
      </div>
      {error ? (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      ) : null}
      {pack.files.length === 0 ? (
        <p className={styles.note}>
          {t('This pack uses original synth effects. Import your own pack to map files.')}
        </p>
      ) : null}
      {pack.files.map((file) => (
        <div className={styles.file} key={file.path}>
          <div>
            <strong>{file.path}</strong>
            <small>
              {file.kind.toUpperCase()} · {(file.bytes / 1024).toFixed(1)} {t('KiB')}
              {file.duration !== undefined
                ? t(' · {{value1}} s', { value1: file.duration.toFixed(2) })
                : ''}
            </small>
            <div className={styles.chips}>
              {assignments(draft, file.path).map((assignment) => (
                <span className={styles.chip} key={assignment}>
                  {assignment}
                </span>
              ))}
            </div>
            <button
              type="button"
              className={styles.button}
              onClick={() => clear(file.path)}
              aria-label={t('Clear assignments for {{value1}}', { value1: file.path })}
            >
              {t('Clear assignments')}
            </button>
          </div>
          <button
            type="button"
            data-no-confirm-sound
            className={styles.button}
            aria-label={t('Preview {{value1}}', { value1: file.path })}
            onClick={() => void preview(file)}
          >
            {previewPath === file.path || wallPreview?.path === file.path
              ? t('Stop preview')
              : t('Play preview')}
          </button>
          <select
            className={styles.select}
            aria-label={t('Assign {{value1}}', { value1: file.path })}
            value=""
            onChange={(event) => assign(file, event.target.value)}
          >
            <option value="">{t('Assign to…')}</option>
            {file.kind !== 'wall' ? (
              <>
                <optgroup label={t('Sound event')}>
                  {AUDIO_EVENTS.map((event) => (
                    <option key={event} value={`sfx:${event}`}>
                      {event}
                    </option>
                  ))}
                </optgroup>
                <optgroup label={t('Music context')}>
                  {MUSIC_CONTEXTS.map((context) => (
                    <option key={context} value={`music:${context}`}>
                      {label(context)}
                    </option>
                  ))}
                </optgroup>
              </>
            ) : (
              <optgroup label={t('Wallpaper slot')}>
                {WALLPAPER_SLOTS.map((slot) => (
                  <option key={slot} value={`wall:${slot}`}>
                    {label(slot)}
                  </option>
                ))}
              </optgroup>
            )}
          </select>
        </div>
      ))}
      {wallPreview ? (
        /\.(mp4|webm)$/i.test(wallPreview.path) ? (
          <video className={styles.preview} src={wallPreview.url} muted loop autoPlay controls />
        ) : (
          <img
            className={styles.preview}
            src={wallPreview.url}
            alt={t('Preview of {{value1}}', { value1: wallPreview.path })}
          />
        )
      ) : null}
      <div className={styles.testEvent}>
        <select
          aria-label={t('Event to test')}
          className={styles.select}
          value={event}
          onChange={(change) => setEvent(change.target.value as AudioEvent)}
        >
          {AUDIO_EVENTS.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
        <button
          type="button"
          data-no-confirm-sound
          className={styles.button}
          onClick={() => play(event)}
        >
          {t('Test event')}
        </button>
      </div>
      <p className={styles.details}>
        {t(
          'Save applies the mapping and preloads its SFX. Leading-silence offsets and loudness gains live in a private analysis cache; original media stays unchanged.',
        )}
      </p>
    </div>
  );
}

export function AudioSettings() {
  useMessages();
  const { engine, packs, pack, loading, error, reload, previewContext, setPreviewContext } =
    useAudioExperience();
  const { selectedPackId, selectPack, audio, setAudio, wallpaper, setWallpaper } = useExperience();
  const { registerBackHandler } = useFocusNavigation();
  const [tab, setTab] = useState<AudioTab>('audio');
  const [message, setMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [diagnostics, setDiagnostics] = useState<AudioDiagnostics>(() => engine.getDiagnostics());
  useEffect(() => {
    const timer = setInterval(() => setDiagnostics(engine.getDiagnostics()), 300);
    return () => clearInterval(timer);
  }, [engine]);
  useEffect(
    () =>
      registerBackHandler(() => {
        if (tab === 'audio') return false;
        setTab('audio');
        return true;
      }),
    [registerBackHandler, tab],
  );
  const invalidPacks = useMemo(() => packs.filter((candidate) => !candidate.valid), [packs]);
  async function openFolder() {
    try {
      await window.nihon.packs.openFolder();
      setActionError(null);
    } catch (cause: unknown) {
      setActionError(cause instanceof Error ? cause.message : String(cause));
    }
  }
  const volume = (
    key: 'masterVolume' | 'musicVolume' | 'sfxVolume' | 'readerMusicVolume',
    value: number,
  ) => setAudio({ [key]: value / 100 } as Partial<AudioPreferences>);

  return (
    <Panel className={styles.audioPanel} label={t('Audio and wallpaper settings')}>
      <div className={styles.heading}>
        <div>
          <h2>{t('Sound & atmosphere')}</h2>
          <p>{t('Your own sounds, your own sky. Personal packs stay on this device.')}</p>
        </div>
      </div>
      <div className={styles.row}>
        <label htmlFor="audio-pack">{t('Audio pack')}</label>
        <select
          id="audio-pack"
          aria-label={t('Audio pack')}
          className={styles.select}
          value={selectedPackId}
          onChange={(event) => {
            selectPack(event.target.value);
            setMessage(null);
          }}
        >
          {packs.map((candidate) => (
            <option key={candidate.id} value={candidate.id} disabled={!candidate.valid}>
              {candidate.name}
              {candidate.valid ? '' : t(' (invalid)')}
            </option>
          ))}
          {!packs.length ? <option value="default">{t('Nihon Original')}</option> : null}
        </select>
      </div>
      <div className={styles.actions}>
        <button type="button" className={styles.button} onClick={() => void openFolder()}>
          {t('Open packs folder')}
        </button>
        <button type="button" className={styles.button} onClick={() => void reload()}>
          {t('Reload packs')}
        </button>
      </div>
      <p className={styles.status} role="status">
        {loading
          ? t('Preloading sound effects…')
          : t('{{value1}} is ready.', { value1: pack?.manifest.name ?? 'Nihon Original' })}
      </p>
      {error || actionError ? (
        <p className={styles.error} role="alert">
          {error ?? actionError}
        </p>
      ) : null}
      {invalidPacks.map((candidate) => (
        <p className={styles.error} role="alert" key={candidate.id}>
          {candidate.name}: {candidate.error}
        </p>
      ))}
      {pack?.warnings.map((warning) => (
        <p className={styles.error} key={warning}>
          {warning}
        </p>
      ))}
      {diagnostics.warnings.map((warning, index) => (
        <p className={styles.error} role="alert" key={`${index}:${warning}`}>
          {warning}
        </p>
      ))}
      {message ? (
        <p className={styles.status} role="status">
          {message}
        </p>
      ) : null}
      <TabBar tabs={TABS} value={tab} onChange={setTab} label={t('Audio sections')} />
      {tab === 'audio' ? (
        <div role="tabpanel" aria-label={t('Audio mix')} className={styles.controls}>
          <Range
            name="Master volume"
            value={audio.masterVolume * 100}
            onChange={(value) => volume('masterVolume', value)}
          />
          <Range
            name="Music volume"
            value={audio.musicVolume * 100}
            onChange={(value) => volume('musicVolume', value)}
          />
          <Range
            name="SFX volume"
            value={audio.sfxVolume * 100}
            onChange={(value) => volume('sfxVolume', value)}
          />
          <Toggle
            name="Mute master"
            value={audio.masterMuted}
            onChange={(value) => setAudio({ masterMuted: value })}
          />
          <Toggle
            name="Mute music"
            value={audio.musicMuted}
            onChange={(value) => setAudio({ musicMuted: value })}
          />
          <Toggle
            name="Mute SFX"
            value={audio.sfxMuted}
            onChange={(value) => setAudio({ sfxMuted: value })}
          />
          <Toggle
            name="page-turn sound"
            value={audio.pageTurnSound}
            onChange={(value) => setAudio({ pageTurnSound: value })}
          />
          <p className={styles.details}>
            {t(
              'Page turns are silent by default. This toggle reuses cursorMove at 15% volume when no pageTurn file is assigned.',
            )}
          </p>
          <Range
            name="Reader music level"
            value={audio.readerMusicVolume * 100}
            onChange={(value) => volume('readerMusicVolume', value)}
          />
          <Toggle
            name="Mute music in reader"
            value={audio.readerMusicMuted}
            onChange={(value) => setAudio({ readerMusicMuted: value })}
          />
          <Toggle
            name="Pause audio on window blur"
            value={audio.pauseOnBlur}
            onChange={(value) => setAudio({ pauseOnBlur: value })}
          />
          <Toggle
            name="Subtle SFX pitch variation"
            value={audio.pitchVariation}
            onChange={(value) => setAudio({ pitchVariation: value })}
          />
          <Range
            name="Music crossfade"
            value={audio.crossfadeMs}
            max={3000}
            suffix=" ms"
            onChange={(value) => setAudio({ crossfadeMs: value })}
          />
          <div className={styles.row}>
            <label htmlFor="music-preview-context">{t('Music preview context')}</label>
            <select
              id="music-preview-context"
              className={styles.select}
              value={previewContext ?? ''}
              onChange={(event) =>
                setPreviewContext(event.target.value ? (event.target.value as MusicContext) : null)
              }
            >
              <option value="">{t('Follow the screen')}</option>
              {MUSIC_CONTEXTS.map((context) => (
                <option value={context} key={context}>
                  {label(context)}
                </option>
              ))}
            </select>
          </div>
          <p className={styles.details}>
            {t(
              'Music streams from this pack with crossfades and ducking. Missing contexts fall back to mainMenu, then silence.',
            )}
          </p>
          <h3>{t('Muted sound events')}</h3>
          <div className={styles.mutedEvents}>
            {AUDIO_EVENTS.map((event) => (
              <label className={styles.switch} key={event}>
                <input
                  type="checkbox"
                  aria-label={t('Mute {{value1}}', { value1: event })}
                  checked={audio.mutedEvents.includes(event)}
                  onChange={(change) =>
                    setAudio({
                      mutedEvents: change.target.checked
                        ? [...new Set([...audio.mutedEvents, event])]
                        : audio.mutedEvents.filter((value) => value !== event),
                    })
                  }
                />
                {label(event)}
              </label>
            ))}
          </div>
        </div>
      ) : tab === 'mapper' ? (
        pack ? (
          <SoundMapper
            key={`${pack.id}:${JSON.stringify(pack.manifest)}`}
            pack={pack}
            onSaved={setMessage}
          />
        ) : (
          <p className={styles.note}>{t('Load a pack first.')}</p>
        )
      ) : (
        <div role="tabpanel" aria-label={t('Wallpaper settings')}>
          <div className={styles.row}>
            <label htmlFor="wall-fit">{t('Wallpaper fit')}</label>
            <select
              id="wall-fit"
              className={styles.select}
              value={wallpaper.fit}
              onChange={(event) => setWallpaper({ fit: event.target.value as 'cover' | 'contain' })}
            >
              <option value="cover">{t('Cover')}</option>
              <option value="contain">{t('Contain')}</option>
            </select>
          </div>
          <Range
            name="Wallpaper dim"
            value={wallpaper.dim * 100}
            max={90}
            onChange={(value) => setWallpaper({ dim: value / 100 })}
          />
          <Range
            name="Wallpaper blur"
            value={wallpaper.blur}
            max={24}
            suffix=" px"
            onChange={(value) => setWallpaper({ blur: value })}
          />
          <Toggle
            name="Static video frame"
            value={wallpaper.staticVideo}
            onChange={(value) => setWallpaper({ staticVideo: value })}
          />
          <Toggle
            name="Low-CPU starfield"
            value={wallpaper.lowCpu}
            onChange={(value) => setWallpaper({ lowCpu: value })}
          />
          <p className={styles.details}>
            {t(
              'Assign wallpapers in Sound Mapper. Videos are muted and pause when the window loses focus. Simple mode and reduced motion use a still video frame and disable the starfield. A dark overlay protects text contrast.',
            )}
          </p>
        </div>
      )}
      <details className={styles.details}>
        <summary>{t('Audio diagnostics')}</summary>
        <output data-testid="audio-diagnostics">{JSON.stringify(diagnostics)}</output>
      </details>
    </Panel>
  );
}
