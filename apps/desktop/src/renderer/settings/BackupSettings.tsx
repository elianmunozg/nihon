import { t, useMessages } from '@nihon/ui';
import { useEffect, useState } from 'react';
import type { NihonServerSettingsFragment, PartialSettingsTypeInput } from '@nihon/api-client';
import { Dialog, Panel, Toast } from '@nihon/ui';
import { backupFlags, parseBackupOptions } from '../../shared/backups';
import type { BackupOptions, BackupTask, ValidatedBackup } from '../../shared/backups';
import { screenApi, messageOf } from '../extensions/api';
import { useNotice } from '../extensions/use-notice';
import { reloadLibrary } from '../catalog/library-store';
import { refreshActivity } from '../activity/store';
import styles from './settings.module.css';

const labels: Record<keyof BackupOptions, string> = {
  includeManga: 'Library',
  includeCategories: 'Categories',
  includeChapters: 'Chapters and progress',
  includeHistory: 'History',
  includeTracking: 'Tracking',
  includeClientData: 'Client metadata',
  includeServerSettings: 'Server settings',
};
export function BackupSettings() {
  useMessages();
  const [options, setOptions] = useState<BackupOptions>({ ...backupFlags });
  const [selected, setSelected] = useState<ValidatedBackup | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [task, setTask] = useState<BackupTask>({ state: 'idle', message: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [settings, setSettings] = useState<NihonServerSettingsFragment | null>(null);
  const { notice, notify, dismiss } = useNotice();
  useEffect(() => {
    let cancelled = false,
      previous = '';
    let timer: ReturnType<typeof setTimeout>;
    async function update() {
      try {
        const next = await window.nihon.backups.getStatus();
        if (cancelled) return;
        setTask(next);
        if (next.state === 'success' && previous === 'restoring') {
          notify(next.message);
          void reloadLibrary().catch((cause) => setError(messageOf(cause)));
          void refreshActivity().catch((cause) => setError(messageOf(cause)));
        }
        if (next.state === 'error' && previous !== next.state) notify(next.message, 'error');
        previous = next.state;
      } catch (cause) {
        if (!cancelled) setError(messageOf(cause));
      }
      if (!cancelled) timer = setTimeout(() => void update(), 750);
    }
    void update();
    void screenApi()
      .then((api) => api.getSettings())
      .then((value) => {
        if (!cancelled) setSettings(value);
      })
      .catch((cause) => {
        if (!cancelled) setError(messageOf(cause));
      });
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [notify]);
  const working = busy || ['creating', 'validating', 'safety', 'restoring'].includes(task.state);
  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (cause) {
      setError(messageOf(cause));
      notify(messageOf(cause), 'error');
    } finally {
      setBusy(false);
    }
  }
  async function save(patch: PartialSettingsTypeInput) {
    await run(async () => {
      setSettings(await (await screenApi()).setSettings(patch));
      notify(t('Backup settings saved'));
    });
  }
  function setOption(key: keyof BackupOptions, value: boolean) {
    setOptions((old) => ({
      ...old,
      [key]: value,
      ...(key === 'includeManga' && !value
        ? { includeChapters: false, includeHistory: false, includeTracking: false }
        : {}),
    }));
  }
  return (
    <Panel label={t('Backup settings')} className={styles.section}>
      <h2>{t('Backup & restore')}</h2>
      <p>
        {t(
          'Create a portable gzip protobuf backup, or restore a Tachiyomi, Mihon or Suwayomi .tachibk / .proto.gz file. Downloaded page files and personal audio packs are not included.',
        )}
      </p>
      <fieldset disabled={working}>
        <legend>{t('Backup sections')}</legend>
        <div className={styles.options}>
          {(Object.keys(labels) as Array<keyof BackupOptions>).map((key) => (
            <label key={key}>
              <input
                type="checkbox"
                checked={options[key]}
                disabled={
                  !options.includeManga &&
                  ['includeChapters', 'includeHistory', 'includeTracking'].includes(key)
                }
                onChange={(event) => setOption(key, event.target.checked)}
              />
              {t(labels[key])}
            </label>
          ))}
        </div>
      </fieldset>
      <div className={styles.actions}>
        <button
          type="button"
          disabled={working}
          onClick={() =>
            void run(async () => {
              parseBackupOptions(options);
              const saved = await window.nihon.backups.export(options);
              if (saved) notify(t('Backup saved'));
            })
          }
        >
          {t('Create backup')}
        </button>
        <button
          type="button"
          disabled={working}
          onClick={() =>
            void run(async () => setSelected(await window.nihon.backups.pickAndValidate()))
          }
        >
          {t('Choose backup to validate…')}
        </button>
        {task.state === 'creating' || task.state === 'validating' ? (
          <button type="button" onClick={() => void run(() => window.nihon.backups.cancel())}>
            {t('Cancel')}
          </button>
        ) : null}
      </div>
      {error ? (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      ) : null}
      {task.message ? (
        <div className={styles.summary} role="status">
          <strong>{t(task.message)}</strong>
          {task.progress ? (
            <>
              <progress
                max={Math.max(1, task.progress.totalManga)}
                value={task.progress.mangaProgress}
              />
              <span>
                {task.progress.state} · {task.progress.mangaProgress} / {task.progress.totalManga}{' '}
                {t('restore steps')}
              </span>
            </>
          ) : null}
          {task.safetyBackup ? (
            <p className={styles.path}>
              {t('Safety backup:')} {task.safetyBackup}
            </p>
          ) : null}
          {task.state === 'restoring' || task.state === 'safety' ? (
            <p>
              {t(
                'Suwayomi cannot cancel an active restore. Closing Nihon waits for it before stopping the server.',
              )}
            </p>
          ) : null}
          {task.report ? (
            <>
              <p>
                {task.report.mangaInFile} {t('manga in the selected file. Missing sources:')}{' '}
                {task.report.missingSources.join(', ') || 'None'}.
              </p>
              <p>{task.report.detail}</p>
            </>
          ) : null}
        </div>
      ) : null}
      {selected ? (
        <section className={styles.summary} aria-label={t('Validated backup')}>
          <h3>{selected.filename}</h3>
          <dl>
            <dt>{t('Manga')}</dt>
            <dd>{selected.summary.manga}</dd>
            <dt>{t('Chapters')}</dt>
            <dd>{selected.summary.chapters}</dd>
            <dt>{t('History records')}</dt>
            <dd>{selected.summary.history}</dd>
            <dt>{t('Categories')}</dt>
            <dd>{selected.summary.categories.length}</dd>
          </dl>
          <p>{selected.summary.categories.join(', ') || 'No categories'}</p>
          {selected.validation.missingSources.length ? (
            <>
              <p role="alert">
                {t('Missing sources / extensions:')}{' '}
                {selected.validation.missingSources.map((source) => source.name).join(', ')}
                {t('. Install their trusted extensions to fetch pages.')}
              </p>
              <button
                type="button"
                onClick={() =>
                  window.dispatchEvent(new CustomEvent('nihon:navigate', { detail: 'extensions' }))
                }
              >
                {t('Open Extensions')}
              </button>
            </>
          ) : (
            <p>{t('No missing sources reported.')}</p>
          )}
          {selected.validation.missingTrackers.length ? (
            <p>
              {t('Missing trackers:')}{' '}
              {selected.validation.missingTrackers.map((tracker) => tracker.name).join(', ')}
            </p>
          ) : null}
          <p className={styles.path}>
            {t('SHA-256:')} {selected.sha256}
          </p>
          <div className={styles.actions}>
            <button
              type="button"
              disabled={working}
              onClick={() => {
                try {
                  parseBackupOptions(options);
                  setConfirm(true);
                } catch (cause) {
                  setError(messageOf(cause));
                }
              }}
            >
              {t('Review restore')}
            </button>
            <button
              type="button"
              disabled={working}
              onClick={() =>
                void run(async () => {
                  await window.nihon.backups.cancel();
                  setSelected(null);
                })
              }
            >
              {t('Cancel selection')}
            </button>
          </div>
        </section>
      ) : null}
      <h3>{t('Automatic backups')}</h3>
      <p>
        {t(
          "Suwayomi schedules backups while Nihon's local service is running. Frequency and retention are in days; zero disables the corresponding limit. Safety backups are separate and retain the newest five files.",
        )}
      </p>
      {settings ? (
        <>
          <label>
            {t('Backup frequency (days)')}
            <input
              aria-label={t('Backup frequency (days)')}
              type="number"
              min={0}
              max={365}
              value={settings.backupInterval}
              disabled={working}
              onChange={(event) =>
                void save({
                  backupInterval: Math.max(0, Math.min(365, Number(event.target.value))),
                })
              }
            />
          </label>
          <label>
            {t('Backup time')}
            <input
              aria-label={t('Backup time')}
              type="time"
              value={settings.backupTime}
              disabled={working}
              onChange={(event) => void save({ backupTime: event.target.value })}
            />
          </label>
          <label>
            {t('Backup retention (days)')}
            <input
              aria-label={t('Backup retention (days)')}
              type="number"
              min={0}
              max={3650}
              value={settings.backupTTL}
              disabled={working}
              onChange={(event) =>
                void save({ backupTTL: Math.max(0, Math.min(3650, Number(event.target.value))) })
              }
            />
          </label>
          <div className={styles.options}>
            {(Object.keys(labels) as Array<keyof BackupOptions>).map((key) => {
              const serverKey =
                `autoBackup${key[0]!.toUpperCase()}${key.slice(1)}` as keyof NihonServerSettingsFragment;
              return (
                <label key={key}>
                  <input
                    type="checkbox"
                    checked={settings[serverKey] === true}
                    disabled={working}
                    onChange={(event) => void save({ [serverKey]: event.target.checked })}
                  />
                  {t(labels[key])}
                </label>
              );
            })}
          </div>
          <button
            type="button"
            disabled={working}
            onClick={() =>
              void save({
                backupInterval: 1,
                backupTime: '00:00',
                backupTTL: 14,
                autoBackupIncludeManga: true,
                autoBackupIncludeCategories: true,
                autoBackupIncludeChapters: true,
                autoBackupIncludeHistory: true,
                autoBackupIncludeTracking: true,
                autoBackupIncludeClientData: true,
                autoBackupIncludeServerSettings: true,
              })
            }
          >
            {t('Restore backup defaults')}
          </button>
        </>
      ) : (
        <p>{t('Reading automatic backup settings…')}</p>
      )}
      <Dialog
        open={confirm}
        title={t('Restore this backup?')}
        onClose={() => setConfirm(false)}
        footer={
          <div className={styles.actions}>
            <button type="button" onClick={() => setConfirm(false)}>
              {t('Cancel')}
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirm(false);
                void run(async () => {
                  if (!selected) return;
                  setTask(await window.nihon.backups.restore(selected.token, options));
                  setSelected(null);
                });
              }}
            >
              {t('Create safety backup and restore')}
            </button>
          </div>
        }
      >
        <p>
          {t(
            'Restoring merges records and may overwrite categories, reading progress and settings. Nihon will first save a safety backup of the current server state. Your selected file remains unchanged.',
          )}
        </p>
      </Dialog>
      {notice ? <Toast {...notice} onDismiss={dismiss} /> : null}
    </Panel>
  );
}
