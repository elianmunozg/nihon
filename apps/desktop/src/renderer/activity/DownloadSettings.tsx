import { useCallback, useEffect, useState } from 'react';
import type {
  NihonCategoriesQuery,
  NihonServerSettingsFragment,
  PartialSettingsTypeInput,
} from '@nihon/api-client';
import { Panel, Toast } from '@nihon/ui';
import type { DownloadPolicy, DownloadStorageInfo } from '../../shared/downloads';
import { screenApi, messageOf } from '../extensions/api';
import {
  autoDownloadPolicy,
  saveAutoDownloadPolicy,
  activityAction,
  clearActivityNotice,
  useActivity,
} from './store';
import { bytesLabel } from './format';
import styles from './activity.module.css';

export function DownloadSettings({ showFeedback = true }: { showFeedback?: boolean }) {
  const { busy, queue, error: actionError, notice } = useActivity();
  const [settings, setSettings] = useState<NihonServerSettingsFragment | null>(null);
  const [categories, setCategories] = useState<NihonCategoriesQuery['categories']['nodes']>([]);
  const [policy, setPolicy] = useState<DownloadPolicy>({ deleteAfterRead: false });
  const [auto, setAuto] = useState(autoDownloadPolicy);
  const [storage, setStorage] = useState<DownloadStorageInfo | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const load = useCallback(async () => {
    try {
      const api = await screenApi();
      const [next, cats, local] = await Promise.all([
        api.getSettings(),
        api.listCategories(),
        window.nihon.downloads.getPolicy(),
      ]);
      setSettings(next);
      setCategories(cats.nodes);
      setPolicy(local);
      setError(null);
      const disk = await window.nihon.downloads.storage();
      setStorage(disk);
    } catch (cause) {
      setError(messageOf(cause));
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);
  async function save(patch: PartialSettingsTypeInput) {
    await activityAction('Download settings saved', async () => {
      setSettings(await (await screenApi()).setSettings(patch));
    });
  }
  async function saveAuto(next: typeof auto) {
    const ok = await activityAction('Automatic download policy saved', async (api) => {
      for (const category of categories)
        await api.category(category.id, next.categories.includes(category.id));
      setSettings(
        await (
          await screenApi()
        ).setSettings({ autoDownloadNewChapters: next.enabled && !next.onlyOnUpdate }),
      );
      saveAutoDownloadPolicy(next);
      setAuto(next);
    });
    if (ok) setError(null);
  }
  return (
    <Panel className={`${styles.settings} ${styles.screen}`} label="Download settings">
      <h2>Stories to go</h2>
      <p>
        Downloads are stored by your dedicated Suwayomi service. Existing files are not moved when
        you choose another location.
      </p>
      {error || (showFeedback && actionError) ? (
        <div role="alert" className={styles.error}>
          {error ?? actionError}
          <button
            type="button"
            onClick={() => void activityAction('Download settings reloaded', async () => load())}
          >
            Retry settings
          </button>
        </div>
      ) : null}
      {showFeedback && notice ? (
        <Toast message={notice} tone="success" onDismiss={clearActivityNotice} />
      ) : null}
      {loading ? (
        <p role="status">Reading download settings…</p>
      ) : settings ? (
        <>
          <div className={styles.setting}>
            <div>
              <strong>Download location</strong>
              <p>
                {storage?.path || settings.downloadsPath || 'Dedicated server downloads folder'}
              </p>
            </div>
            <button
              type="button"
              disabled={!!busy || queue.status.queue.length > 0}
              onClick={() =>
                void activityAction('Download location saved', async () => {
                  const chosen = await window.nihon.downloads.chooseLocation();
                  if (chosen) await load();
                })
              }
            >
              Choose location…
            </button>
          </div>
          <div className={styles.setting}>
            <p>
              {storage
                ? `${bytesLabel(storage.bytes)} used${storage.partial ? ' (partial scan)' : ''}${storage.freeBytes === null ? '' : ` · ${bytesLabel(storage.freeBytes)} free`}`
                : 'Disk usage unavailable'}
            </p>
            <button
              type="button"
              disabled={!!busy}
              onClick={() =>
                void activityAction('Disk usage refreshed', async () =>
                  setStorage(await window.nihon.downloads.storage()),
                )
              }
            >
              Refresh disk usage
            </button>
          </div>
          <label>
            <input
              type="checkbox"
              checked={settings.downloadAsCbz}
              disabled={!!busy}
              onChange={(e) => void save({ downloadAsCbz: e.target.checked })}
            />{' '}
            Save new downloads as CBZ
          </label>
          <div className={styles.setting}>
            <label htmlFor="download-parallel">Concurrent sources</label>
            <select
              id="download-parallel"
              value={settings.maxSourcesInParallel}
              disabled={!!busy}
              onChange={(e) => void save({ maxSourcesInParallel: Number(e.target.value) })}
            >
              {[1, 2, 3, 4, 5, 6, 8, 10, 15, 20].map((n) => (
                <option value={n} key={n}>
                  {n}
                </option>
              ))}
            </select>
          </div>
          <p>
            The server downloads one chapter per active source. This setting also limits concurrent
            library-update sources.
          </p>
          <label>
            <input
              type="checkbox"
              checked={policy.deleteAfterRead}
              disabled={!!busy}
              onChange={(e) => {
                const next = { deleteAfterRead: e.target.checked };
                void activityAction('Delete-after-read preference saved', async () =>
                  setPolicy(await window.nihon.downloads.setPolicy(next)),
                );
              }}
            />{' '}
            Delete downloaded chapter files after finishing the chapter
          </label>
          <p>
            Deletion happens only when the reader saves completion. Existing read downloads are kept
            until you delete or finish them again.
          </p>
          <label>
            <input
              type="checkbox"
              checked={auto.enabled}
              disabled={!!busy}
              onChange={(e) => void saveAuto({ ...auto, enabled: e.target.checked })}
            />{' '}
            Automatically download new chapters in chosen categories
          </label>
          <div className={styles.categories}>
            {categories.map((category) => (
              <label key={category.id}>
                <input
                  type="checkbox"
                  checked={auto.categories.includes(category.id)}
                  disabled={!!busy}
                  onChange={(e) =>
                    void saveAuto({
                      ...auto,
                      categories: e.target.checked
                        ? [...auto.categories, category.id]
                        : auto.categories.filter((id) => id !== category.id),
                    })
                  }
                />
                {category.name}
              </label>
            ))}
          </div>
          {!auto.categories.length ? (
            <p>Choose at least one category to enable automatic downloads for its manga.</p>
          ) : null}
          <label>
            <input
              type="checkbox"
              checked={auto.onlyOnUpdate}
              disabled={!!busy}
              onChange={(e) => void saveAuto({ ...auto, onlyOnUpdate: e.target.checked })}
            />{' '}
            Only download automatically during a Nihon library update
          </label>
          <p>
            With this off, the server can also download newly discovered chapters when an individual
            manga is refreshed. With it on, Nihon checks the completed library update; keep the app
            running to finish that policy.
          </p>
          <div className={styles.setting}>
            <label htmlFor="auto-download-limit">Server auto-download limit (0 = unlimited)</label>
            <select
              id="auto-download-limit"
              value={settings.autoDownloadNewChaptersLimit}
              disabled={!!busy}
              onChange={(e) => void save({ autoDownloadNewChaptersLimit: Number(e.target.value) })}
            >
              {[0, 1, 2, 3, 5, 10, 20, 50, 100].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </div>
          <p>
            Offline chapters continue to open through the local service without internet. A failed
            download is retained in the queue for retry; source messages are available in service
            diagnostics.
          </p>
        </>
      ) : null}
    </Panel>
  );
}
