import { t, useMessages } from '@nihon/ui';
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { ActivityApi } from '@nihon/api-client';
import type {
  LibraryCategory,
  NihonServerSettingsFragment,
  PartialSettingsTypeInput,
} from '@nihon/api-client';
import { DEFAULT_AUDIO_PREFERENCES } from '@nihon/audio';
import { DEFAULT_CONTROLS, Dialog, Panel, TabBar, Toast, saveControls } from '@nihon/ui';
import { DEFAULT_APP_SETTINGS, STARTUP_SCREENS } from '../../shared/app-settings';
import type { AppSettingsPatch } from '../../shared/app-settings';
import { CatalogSettings } from '../catalog/CatalogSettings';
import { useCatalogPreferences, defaultCategoryPreferences } from '../catalog/preferences';
import { clearLibrarySnapshot, useLibrarySnapshot } from '../catalog/library-store';
import { DownloadSettings } from '../activity/DownloadSettings';
import { saveAutoDownloadPolicy } from '../activity/store';
import { AudioSettings } from '../audio/AudioSettings';
import { DEFAULT_WALLPAPER, useExperience } from '../audio/preferences';
import { ExtensionTrustSettings } from '../extensions/ExtensionTrustSettings';
import { screenApi, messageOf } from '../extensions/api';
import { useNotice } from '../extensions/use-notice';
import { DEFAULT_READER, useReaderSettings } from '../reader/preferences';
import { ReaderPreferencesDialog } from '../reader/ReaderPreferences';
import { useAppearance } from '../store';
import { BackupSettings } from './BackupSettings';
import { ControlsSettings } from './ControlsSettings';
import { saveAppSettings, useAppSettings } from './preferences';
import styles from './settings.module.css';

const SECTIONS = [
  'General',
  'Library',
  'Reader',
  'Downloads',
  'Audio',
  'Controls',
  'Theme',
  'Language',
  'Backup',
  'Advanced',
  'About',
] as const;
type Section = (typeof SECTIONS)[number];
function SectionPanel({ title, children }: { title: string; children: ReactNode }) {
  useMessages();
  return (
    <Panel label={t('{{value1}} settings', { value1: title })} className={styles.section}>
      <h2>{title}</h2>
      {children}
    </Panel>
  );
}
export function SettingsScreen({
  version,
  serverVersion,
  theme,
  onThemeChange,
}: {
  version: string;
  serverVersion: string;
  theme: string;
  onThemeChange(value: string): void;
}) {
  useMessages();
  const [section, setSection] = useState<Section>('General');
  const { value } = useAppSettings();
  const appearance = useAppearance();
  const experience = useExperience();
  const reader = useReaderSettings();
  const catalog = useCatalogPreferences();
  const library = useLibrarySnapshot();
  const [settings, setSettings] = useState<NihonServerSettingsFragment | null>(null),
    [serverCategories, setServerCategories] = useState<LibraryCategory[]>([]),
    [error, setError] = useState<string | null>(null),
    [busy, setBusy] = useState(false),
    [readerOpen, setReaderOpen] = useState(false),
    [resetOpen, setResetOpen] = useState(false),
    [licenses, setLicenses] = useState<string | null>(null),
    [port, setPort] = useState(value.portOverride?.toString() ?? '');
  const { notice, notify, dismiss } = useNotice();
  useEffect(() => {
    let active = true;
    void screenApi()
      .then((api) => Promise.all([api.getSettings(), api.listCategories()]))
      .then(([next, categories]) => {
        if (active) {
          setSettings(next);
          setServerCategories(categories.nodes);
        }
      })
      .catch((cause) => {
        if (active) setError(messageOf(cause));
      });
    return () => {
      active = false;
    };
  }, []);
  async function run(action: () => Promise<void>, success?: string) {
    setBusy(true);
    setError(null);
    try {
      await action();
      if (success) notify(success);
    } catch (cause) {
      setError(messageOf(cause));
      notify(messageOf(cause), 'error');
    } finally {
      setBusy(false);
    }
  }
  const save = (patch: AppSettingsPatch) => void run(() => saveAppSettings(patch));
  const serverSave = (patch: PartialSettingsTypeInput) =>
    void run(
      async () => setSettings(await (await screenApi()).setSettings(patch)),
      'Server settings saved',
    );
  const resetLocal = (patch: AppSettingsPatch) =>
    void run(() => saveAppSettings(patch), 'Section defaults restored');
  let content: ReactNode;
  if (section === 'General')
    content = (
      <SectionPanel title={t('General')}>
        <label>
          {t('Startup screen')}
          <select
            aria-label={t('Startup screen')}
            value={value.startupScreen}
            onChange={(event) =>
              save({ startupScreen: event.target.value as typeof value.startupScreen })
            }
          >
            {STARTUP_SCREENS.map((screen) => (
              <option key={screen} value={screen}>
                {t(screen[0]!.toUpperCase() + screen.slice(1))}
              </option>
            ))}
          </select>
        </label>
        <label>
          <input
            type="checkbox"
            checked={value.confirmOnExit}
            onChange={(event) => save({ confirmOnExit: event.target.checked })}
          />
          {t('Confirm before closing Nihon')}
        </label>
        <label>
          <input
            type="checkbox"
            checked={catalog.hideNsfw}
            onChange={(event) => catalog.setHideNsfw(event.target.checked)}
          />
          {t('Hide NSFW sources and content in Browse')}
        </label>
        <button
          type="button"
          disabled={busy}
          onClick={() =>
            void run(async () => {
              await (await screenApi()).getServerSummary();
            }, 'Local service is healthy')
          }
        >
          {t('Check server health')}
        </button>
        <ExtensionTrustSettings />
        <button
          type="button"
          onClick={() => {
            catalog.setHideNsfw(true);
            resetLocal({ startupScreen: 'library', confirmOnExit: false });
          }}
        >
          {t('Restore general defaults')}
        </button>
      </SectionPanel>
    );
  else if (section === 'Library')
    content = (
      <>
        <CatalogSettings />
        <SectionPanel title={t('Library defaults')}>
          <label>
            {t('Default category')}
            <select
              aria-label={t('Default category')}
              value={value.defaultCategory ?? ''}
              onChange={(event) =>
                save({ defaultCategory: event.target.value ? Number(event.target.value) : null })
              }
            >
              <option value="">{t('Ask when adding')}</option>
              {(library?.categories ?? serverCategories)
                .filter((category) => !category.isDefaultCategory)
                .map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
            </select>
          </label>
          <label>
            {t('Unread badge style')}
            <select
              aria-label={t('Unread badge style')}
              value={value.unreadBadge}
              onChange={(event) =>
                save({ unreadBadge: event.target.value as typeof value.unreadBadge })
              }
            >
              <option value="count">{t('Count')}</option>
              <option value="dot">{t('Dot')}</option>
              <option value="hidden">{t('Hidden')}</option>
            </select>
          </label>
          {settings ? (
            <>
              <label>
                {t('Library update interval (hours; 0 disables)')}
                <input
                  aria-label={t('Library update interval')}
                  type="number"
                  min={0}
                  max={8760}
                  value={settings.globalUpdateInterval}
                  onChange={(event) => {
                    const hours = Number(event.target.value);
                    if (hours === 0 || hours >= 6) serverSave({ globalUpdateInterval: hours });
                  }}
                />
              </label>
              {(
                [
                  ['excludeCompleted', 'Skip completed titles'],
                  ['excludeNotStarted', 'Skip titles not started'],
                  ['excludeUnreadChapters', 'Skip titles with unread chapters'],
                  ['updateMangas', 'Refresh manga metadata during library updates'],
                ] as const
              ).map(([key, label]) => (
                <label key={key}>
                  <input
                    type="checkbox"
                    checked={settings[key]}
                    onChange={(event) => serverSave({ [key]: event.target.checked })}
                  />
                  {t(label)}
                </label>
              ))}
              <p>
                {t(
                  'The native scheduler runs while the local service is open. Nonzero intervals start at six hours. Network-type and charging restrictions are not exposed by this desktop server.',
                )}
              </p>
            </>
          ) : null}
          <button
            type="button"
            onClick={() => {
              useCatalogPreferences.setState({
                categories: { all: { ...defaultCategoryPreferences } },
                hideEmpty: false,
              });
              resetLocal({ defaultCategory: null, unreadBadge: 'count' });
              serverSave({
                globalUpdateInterval: 12,
                excludeCompleted: true,
                excludeNotStarted: true,
                excludeUnreadChapters: true,
                updateMangas: false,
              });
            }}
          >
            {t('Restore library defaults')}
          </button>
        </SectionPanel>
      </>
    );
  else if (section === 'Reader')
    content = (
      <SectionPanel title={t('Reader')}>
        <p>
          {t(
            'Global defaults apply to titles without a per-manga override. All reading styles, directions, fitting, preload, background, page sounds and optional shader preferences are edited here.',
          )}
        </p>
        <button type="button" onClick={() => setReaderOpen(true)}>
          {t('Edit global reader defaults')}
        </button>
        <p>
          {reader.global.style} · {reader.global.direction} ·{' '}
          {reader.global.fitByStyle[reader.global.style]} {t('· upscale')}{' '}
          {reader.global.upscaleMode}
        </p>
        <button
          type="button"
          onClick={() => {
            useReaderSettings.setState({ global: { ...DEFAULT_READER } });
            notify(t('Reader defaults restored'));
          }}
        >
          {t('Restore reader defaults')}
        </button>
        {readerOpen ? (
          <ReaderPreferencesDialog
            mangaId={0}
            preferences={reader.global}
            globalOnly
            onClose={() => setReaderOpen(false)}
          />
        ) : null}
      </SectionPanel>
    );
  else if (section === 'Downloads')
    content = (
      <>
        <DownloadSettings />
        <SectionPanel title={t('Download defaults')}>
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              void run(async () => {
                const api = await screenApi();
                await api.setSettings({
                  downloadAsCbz: false,
                  downloadsPath: '',
                  maxSourcesInParallel: 6,
                  autoDownloadNewChapters: false,
                  autoDownloadNewChaptersLimit: 0,
                });
                for (const category of (await api.listCategories()).nodes)
                  await new ActivityApi(api).category(category.id, false);
                await window.nihon.downloads.setPolicy({ deleteAfterRead: false });
                saveAutoDownloadPolicy({ enabled: false, onlyOnUpdate: true, categories: [] });
                setSection('General');
                setTimeout(() => setSection('Downloads'), 0);
              }, 'Download defaults restored')
            }
          >
            {t('Restore download defaults')}
          </button>
        </SectionPanel>
      </>
    );
  else if (section === 'Audio')
    content = (
      <>
        <AudioSettings />
        <SectionPanel title={t('Audio defaults')}>
          <button
            type="button"
            onClick={() => {
              experience.setAudio(DEFAULT_AUDIO_PREFERENCES);
              experience.selectPack('default');
              notify(t('Audio defaults restored'));
            }}
          >
            {t('Restore audio defaults')}
          </button>
        </SectionPanel>
      </>
    );
  else if (section === 'Controls') content = <ControlsSettings />;
  else if (section === 'Theme')
    content = (
      <SectionPanel title={t('Theme')}>
        <label>
          {t('Simple mode')}
          <button
            type="button"
            role="switch"
            aria-label={t('Simple mode')}
            aria-checked={appearance.simpleMode}
            onClick={() => appearance.setSimpleMode(!appearance.simpleMode)}
          >
            {appearance.simpleMode ? t('On') : t('Off')}
          </button>
        </label>
        <label>
          {t('Interface scale')}
          <input
            aria-label={t('Interface scale')}
            type="range"
            min={80}
            max={150}
            step={10}
            value={appearance.scale}
            onChange={(event) => appearance.setScale(Number(event.target.value))}
          />
          <output>{appearance.scale}%</output>
        </label>
        <label>
          {t('Menu theme')}
          <select
            aria-label={t('Menu theme')}
            value={theme}
            onChange={(event) => onThemeChange(event.target.value)}
          >
            <option value="starlight">{t('Starlight')}</option>
            <option value="lunar">{t('Lunar violet')}</option>
          </select>
        </label>
        <label>
          {t('Accent color')}
          <select
            aria-label={t('Accent color')}
            value={value.accent}
            onChange={(event) => save({ accent: event.target.value as typeof value.accent })}
          >
            <option value="cyan">{t('Cyan')}</option>
            <option value="blue">{t('Electric blue')}</option>
            <option value="gold">{t('Gold')}</option>
            <option value="violet">{t('Violet')}</option>
          </select>
        </label>
        <label>
          <input
            type="checkbox"
            checked={value.reducedMotion}
            onChange={(event) => save({ reducedMotion: event.target.checked })}
          />
          {t('Always reduce motion')}
        </label>
        <label>
          <input
            type="checkbox"
            checked={appearance.autoSimple}
            onChange={(event) => appearance.setAutoSimple(event.target.checked)}
          />
          {t('Automatically enable Simple mode after sustained slow frames')}
        </label>
        <p>
          {t(
            'System reduced-motion preferences remain respected. Wallpaper assignment and fit are available under Audio → Wallpaper and Sound Mapper.',
          )}
        </p>
        <label>
          {t('Background dim')}
          <input
            aria-label={t('Background dim')}
            type="range"
            min={0}
            max={90}
            value={experience.wallpaper.dim * 100}
            onChange={(event) => experience.setWallpaper({ dim: Number(event.target.value) / 100 })}
          />
        </label>
        <label>
          {t('Background blur')}
          <input
            aria-label={t('Background blur')}
            type="range"
            min={0}
            max={24}
            value={experience.wallpaper.blur}
            onChange={(event) => experience.setWallpaper({ blur: Number(event.target.value) })}
          />
        </label>
        <button
          type="button"
          onClick={() => {
            appearance.setSimpleMode(false);
            appearance.setAutoSimple(true);
            appearance.setScale(100);
            onThemeChange('starlight');
            experience.setWallpaper(DEFAULT_WALLPAPER);
            resetLocal({ accent: 'cyan', reducedMotion: false });
          }}
        >
          {t('Restore theme defaults')}
        </button>
      </SectionPanel>
    );
  else if (section === 'Language')
    content = (
      <SectionPanel title={t('Language')}>
        <label>
          {t('Interface language')}
          <select
            aria-label={t('Interface language')}
            value={value.language}
            onChange={(event) => save({ language: event.target.value === 'es' ? 'es' : 'en' })}
          >
            <option value="en">{t('English')}</option>
            <option value="es">{t('Español')}</option>
          </select>
        </label>
        <p>
          {t(
            'Changes apply immediately. English is the fallback for missing translations. Source titles, repository content and server error messages retain their original language.',
          )}
        </p>
        <button type="button" onClick={() => resetLocal({ language: 'en' })}>
          {t('Restore language defaults')}
        </button>
      </SectionPanel>
    );
  else if (section === 'Backup') content = <BackupSettings />;
  else if (section === 'Advanced')
    content = (
      <SectionPanel title={t('Advanced')}>
        <label>
          {t('Server port override')}
          <input
            aria-label={t('Server port override')}
            type="number"
            min={1024}
            max={65535}
            placeholder={t('Automatic')}
            value={port}
            onChange={(event) => setPort(event.target.value)}
          />
        </label>
        <p>
          {t(
            'Leave blank for an automatically selected loopback port. Changes apply on the next server restart.',
          )}
        </p>
        <button
          type="button"
          disabled={busy}
          onClick={() =>
            void run(
              () => saveAppSettings({ portOverride: port ? Number(port) : null }),
              'Port preference saved',
            )
          }
        >
          {t('Save port preference')}
        </button>
        <p className={styles.path}>
          {t('Data folder:')} {value.dataDirectory ?? 'Dedicated userData/suwayomi/data folder'}
        </p>
        <p>
          {t(
            'Choosing a new parent copies the stopped server into an empty Nihon-data subfolder, preserves the original and restarts it from the copy.',
          )}
        </p>
        <div className={styles.actions}>
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              void run(async () => {
                const changed = await window.nihon.app.chooseDataDirectory();
                if (changed) useAppSettings.setState({ value: changed });
              }, 'Data folder updated')
            }
          >
            {t('Choose data folder…')}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              void run(() => window.nihon.suwayomi.restart(), 'Server restart requested')
            }
          >
            {t('Restart server')}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              void run(async () => {
                await window.nihon.app.clearCaches();
                clearLibrarySnapshot();
                localStorage.removeItem('nihon-activity-cache-v1');
              }, 'Caches cleared')
            }
          >
            {t('Clear covers, reader and library caches')}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              void run(async () => {
                if (await window.nihon.app.exportDiagnostics()) notify(t('Diagnostics exported'));
              })
            }
          >
            {t('Export diagnostic logs (ZIP)')}
          </button>
          <button type="button" disabled={busy} onClick={() => setResetOpen(true)}>
            {t('Reset all settings…')}
          </button>
        </div>
        <button
          type="button"
          onClick={() => {
            setPort('');
            resetLocal({ portOverride: null });
          }}
        >
          {t('Restore advanced defaults')}
        </button>
      </SectionPanel>
    );
  else
    content = (
      <SectionPanel title={t('About Nihon')}>
        <h3>
          {t('Nihon')} <span>v{version}</span>
        </h3>
        <p>
          {t('Suwayomi')} {serverVersion} {t('· native Electron desktop')}
        </p>
        <p>
          {t(
            'Original menu artwork and procedural sound effects. Personal media and third-party extension repositories are user-selected.',
          )}
        </p>
        <div className={styles.actions}>
          <button
            type="button"
            onClick={() => void run(async () => setLicenses(await window.nihon.app.getLicenses()))}
          >
            {t('Licenses & credits')}
          </button>
          <button type="button" onClick={() => void run(() => window.nihon.app.openDocs())}>
            {t('Open documentation')}
          </button>
          <button
            type="button"
            onClick={() => void run(() => saveAppSettings({ onboardingComplete: false }))}
          >
            {t('Run onboarding again')}
          </button>
          <button type="button" onClick={() => resetLocal({ onboardingComplete: false })}>
            {t('Restore About defaults')}
          </button>
        </div>
      </SectionPanel>
    );
  return (
    <div className={styles.stack}>
      <TabBar
        tabs={SECTIONS.map((name) => ({ id: name, label: name }))}
        value={section}
        onChange={setSection}
        label={t('Settings sections')}
      />
      {error ? (
        <p role="alert" className={styles.error}>
          {error}
          <button
            type="button"
            onClick={() =>
              void run(async () => setSettings(await (await screenApi()).getSettings()))
            }
          >
            {t('Retry settings')}
          </button>
        </p>
      ) : null}
      {content}
      {notice ? <Toast {...notice} onDismiss={dismiss} /> : null}
      <Dialog
        open={resetOpen}
        title={t('Reset all settings?')}
        onClose={() => setResetOpen(false)}
        footer={
          <div className={styles.actions}>
            <button type="button" onClick={() => setResetOpen(false)}>
              {t('Cancel')}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                void run(async () => {
                  const {
                    version: ignored,
                    dataDirectory: kept,
                    ...defaults
                  } = DEFAULT_APP_SETTINGS;
                  void ignored;
                  void kept;
                  await saveAppSettings(defaults);
                  for (const key of Object.keys(localStorage))
                    if (key.startsWith('nihon-')) localStorage.removeItem(key);
                  saveControls(DEFAULT_CONTROLS);
                  window.location.reload();
                })
              }
            >
              {t('Reset preferences')}
            </button>
          </div>
        }
      >
        <p>
          {t(
            'This resets local appearance, controls, reader, audio and catalog preferences. Your server library, downloaded chapters, data folder and personal pack files are preserved. Server-managed settings use their own section defaults.',
          )}
        </p>
      </Dialog>
      <Dialog
        open={licenses !== null}
        title={t('Licenses & credits')}
        onClose={() => setLicenses(null)}
      >
        <pre tabIndex={0} style={{ whiteSpace: 'pre-wrap', maxHeight: '60vh', overflow: 'auto' }}>
          {licenses}
        </pre>
      </Dialog>
    </div>
  );
}
