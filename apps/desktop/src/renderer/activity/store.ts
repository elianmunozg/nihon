import { t } from '@nihon/ui';
import { useEffect, useSyncExternalStore } from 'react';
import {
  ActivityApi,
  MangaApi,
  parseLibrarySnapshot,
  queueReducer,
  timestampMilliseconds,
  automaticDownloadIds,
} from '@nihon/api-client';
import type { ActivityChapter, ActivityStatus, QueueState } from '@nihon/api-client';
import type { AudioEvent } from '@nihon/audio';
import { screenApi, messageOf } from '../extensions/api';
import { reloadLibrary } from '../catalog/library-store';
import { useAudioExperience } from '../audio/experience-context';

const CACHE_KEY = 'nihon-activity-cache-v1';
const SEEN_KEY = 'nihon-updates-seen-v1';
const SEEN_IDS_KEY = 'nihon-updates-seen-ids-v1';
const RUN_KEY = 'nihon-update-run-v1';
const POLICY_KEY = 'nihon-auto-download-v1';
export interface AutoDownloadPolicy {
  enabled: boolean;
  onlyOnUpdate: boolean;
  categories: number[];
}
export function autoDownloadPolicy(): AutoDownloadPolicy {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(POLICY_KEY) ?? 'null');
    if (
      value &&
      typeof value === 'object' &&
      'enabled' in value &&
      'onlyOnUpdate' in value &&
      'categories' in value &&
      typeof value.enabled === 'boolean' &&
      typeof value.onlyOnUpdate === 'boolean' &&
      Array.isArray(value.categories) &&
      value.categories.every((id) => Number.isSafeInteger(id) && id >= 0)
    )
      return value as AutoDownloadPolicy;
  } catch {
    /* Invalid private preferences use safe defaults. */
  }
  return { enabled: false, onlyOnUpdate: true, categories: [] };
}
export function saveAutoDownloadPolicy(policy: AutoDownloadPolicy) {
  localStorage.setItem(POLICY_KEY, JSON.stringify(policy));
}

interface Feeds {
  updates: ActivityChapter[];
  history: ActivityChapter[];
  downloaded: ActivityChapter[];
}
interface State extends Feeds {
  queue: QueueState;
  updater: ActivityStatus['updateStatus'] | null;
  loading: boolean;
  error: string | null;
  busy: string | null;
  seen: number;
  notice: string | null;
}
function readCache(): Feeds {
  const empty: Feeds = { updates: [], history: [], downloaded: [] };
  try {
    const json = localStorage.getItem(CACHE_KEY);
    if (!json || json.length > 6_000_000) return empty;
    const value: unknown = JSON.parse(json);
    if (!value || typeof value !== 'object') return empty;
    for (const key of ['updates', 'history', 'downloaded'] as const) {
      if (!(key in value)) continue;
      const items: unknown = value[key as keyof typeof value];
      if (!Array.isArray(items) || items.length > 500) continue;
      const valid = items.every((item: unknown) => {
        if (!item || typeof item !== 'object') return false;
        const chapter = item as Record<string, unknown>;
        return (
          ['id', 'mangaId', 'lastPageRead', 'pageCount', 'sourceOrder'].every(
            (k) => Number.isSafeInteger(chapter[k]) && Number(chapter[k]) >= 0,
          ) &&
          typeof chapter.chapterNumber === 'number' &&
          ['name', 'uploadDate', 'fetchedAt', 'lastReadAt'].every(
            (k) => typeof chapter[k] === 'string',
          ) &&
          ['isRead', 'isDownloaded', 'isBookmarked'].every(
            (k) => typeof chapter[k] === 'boolean',
          ) &&
          (chapter.scanlator === null || typeof chapter.scanlator === 'string') &&
          Array.isArray(chapter.meta) &&
          chapter.meta.every(
            (m: unknown) =>
              !!m &&
              typeof m === 'object' &&
              'key' in m &&
              'value' in m &&
              typeof m.key === 'string' &&
              typeof m.value === 'string',
          ) &&
          !!parseLibrarySnapshot({ version: 1, mangas: [chapter.manga], categories: [] })
        );
      });
      if (valid) empty[key] = items as ActivityChapter[];
    }
  } catch {
    /* Cached metadata is optional; the server remains authoritative. */
  }
  return empty;
}
function numberPreference(key: string) {
  try {
    const value = Number(localStorage.getItem(key));
    return Number.isFinite(value) && value >= 0 ? value : 0;
  } catch {
    return 0;
  }
}
let state: State = {
  ...readCache(),
  queue: { status: { state: 'STOPPED', queue: [] }, completed: [] },
  updater: null,
  loading: true,
  error: null,
  busy: null,
  seen: numberPreference(SEEN_KEY),
  notice: null,
};
const listeners = new Set<() => void>();
function publish(patch: Partial<State>) {
  state = { ...state, ...patch };
  for (const listener of listeners) listener();
}
export function useActivity() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => state,
  );
}
export async function activityApi() {
  return new ActivityApi(await screenApi());
}
let playback: ((event: AudioEvent) => void) | undefined;
let completionAt = 0;
const seenIds = new Set<number>();
try {
  const ids: unknown = JSON.parse(localStorage.getItem(SEEN_IDS_KEY) ?? '[]');
  if (Array.isArray(ids))
    for (const id of ids.slice(0, 100_000)) if (Number.isSafeInteger(id) && id > 0) seenIds.add(id);
} catch {
  /* The next visit records the currently visible feed IDs. */
}
let feedsPending: Promise<void> | null = null;
let feedsSignal: AbortSignal | undefined;
let refreshedAt = 0;
const recoveredUpdates = new Map<number, { id: number; title: string }>();
export function unseenUpdates(updates = state.updates) {
  return updates.filter((chapter) => !seenIds.has(chapter.id)).length;
}
export function seeUpdates() {
  const seen = Math.max(
    Date.now(),
    ...state.updates.map((chapter) => timestampMilliseconds(chapter.fetchedAt)),
  );
  for (const chapter of state.updates) seenIds.add(chapter.id);
  try {
    localStorage.setItem(SEEN_KEY, String(seen));
    localStorage.setItem(SEEN_IDS_KEY, JSON.stringify([...seenIds].slice(-100_000)));
  } catch {
    /* Memory preference remains usable. */
  }
  publish({ seen });
}
export function clearActivityNotice() {
  publish({ notice: null });
}
function cacheFeeds() {
  try {
    localStorage.setItem(
      CACHE_KEY,
      JSON.stringify({
        updates: state.updates.slice(0, 500),
        history: state.history.slice(0, 500),
        downloaded: state.downloaded.slice(0, 500),
      }),
    );
  } catch {
    /* Storage quotas must not prevent fresh metadata display. */
  }
}
export async function refreshActivity(signal?: AbortSignal): Promise<void> {
  if (feedsPending && !feedsSignal?.aborted) return feedsPending;
  const task = (async () => {
    const api = await activityApi();
    const keys = ['updates', 'history', 'downloaded'] as const;
    const results = await Promise.allSettled(keys.map((key) => api.chapters(key, signal)));
    signal?.throwIfAborted();
    const patch: Partial<State> = { loading: false, error: null };
    const errors: string[] = [];
    results.forEach((result, i) => {
      const key = keys[i]!;
      if (result.status === 'fulfilled') patch[key] = result.value;
      else errors.push(`${key}: ${messageOf(result.reason)}`);
    });
    if (errors.length) patch.error = errors.join('\n');
    publish(patch);
    refreshedAt = Date.now();
    cacheFeeds();
  })();
  feedsPending = task;
  feedsSignal = signal;
  try {
    await task;
  } finally {
    if (feedsPending === task) feedsPending = null;
  }
}
export async function activityAction(
  label: string,
  action: (api: ActivityApi) => Promise<unknown>,
): Promise<boolean> {
  if (state.busy) return false;
  publish({ busy: label, error: null, notice: null });
  try {
    await action(await activityApi());
    await refreshActivity();
    publish({ notice: label });
    playback?.('success');
    return true;
  } catch (error) {
    publish({ error: messageOf(error) });
    playback?.('error');
    return false;
  } finally {
    publish({ busy: null });
  }
}
export function enqueueDownloads(ids: number[]) {
  return activityAction(t('Chapters added to download queue'), async (api) => {
    const queued = new Set(state.queue.status.queue.map((item) => item.chapter.id));
    const saved = new Set(state.downloaded.map((chapter) => chapter.id));
    const pending = [...new Set(ids)].filter((id) => !queued.has(id) && !saved.has(id));
    if (!pending.length) throw new Error('These chapters are already downloaded or queued.');
    const status = await api.enqueue(pending);
    publish({
      queue: queueReducer(state.queue, {
        type: 'snapshot',
        status,
        downloaded: state.downloaded.map((c) => c.id),
      }),
    });
    if (status.state !== 'STARTED') {
      const running = await api.control('start');
      publish({ queue: { ...state.queue, status: running } });
    }
  });
}
export async function startLibraryUpdate(categories?: number[]) {
  return activityAction(t('Library update started'), async (api) => {
    if (state.updater?.isRunning) throw new Error('A library update is already running.');
    await refreshActivity();
    recoveredUpdates.clear();
    // Snapshot the actual IDs so old chapters refreshed within the same second do not become new.
    localStorage.setItem(
      RUN_KEY,
      JSON.stringify({ started: Date.now(), ids: state.updates.map((chapter) => chapter.id) }),
    );
    try {
      await api.update(categories);
    } catch (error) {
      localStorage.removeItem(RUN_KEY);
      throw error;
    }
  });
}
export function stopLibraryUpdate() {
  return activityAction(t('Library update canceled'), async (api) => {
    await api.stopUpdate();
    localStorage.removeItem(RUN_KEY);
  });
}
export async function retryUpdate(id: number) {
  return activityAction(t('Title refreshed'), async () => {
    await new MangaApi(await screenApi()).refreshManga(id, false);
    // The upstream failed-job list is historical for this run; retain it but label this retry separately.
    const title = state.updater?.failedJobs.mangas.nodes.find((m) => m.id === id);
    if (title) recoveredUpdates.set(id, title);
    publish({
      updater: state.updater
        ? {
            ...state.updater,
            failedJobs: {
              mangas: { nodes: state.updater.failedJobs.mangas.nodes.filter((m) => m.id !== id) },
            },
            completeJobs: {
              mangas: {
                nodes: [...state.updater.completeJobs.mangas.nodes, ...(title ? [title] : [])],
              },
            },
          }
        : null,
    });
    await reloadLibrary();
  });
}
async function finishUpdate() {
  const stored = localStorage.getItem(RUN_KEY);
  if (!stored) return;
  const run: unknown = JSON.parse(stored);
  if (!run || typeof run !== 'object' || !('ids' in run) || !Array.isArray(run.ids)) {
    localStorage.removeItem(RUN_KEY);
    return;
  }
  const previous = new Set(run.ids);
  const fresh = state.updates.filter((chapter) => !previous.has(chapter.id));
  const policy = autoDownloadPolicy();
  if (fresh.length) {
    playback?.('updatesFound');
    publish({ notice: `${fresh.length} new chapter${fresh.length === 1 ? '' : 's'} found` });
  }
  if (policy.enabled && policy.onlyOnUpdate) {
    const api = await activityApi();
    const [settings, categories] = await Promise.all([
      api.base.getSettings(),
      api.base.listCategories(),
    ]);
    const defaultCategory = categories.nodes.find((category) => category.isDefaultCategory)?.id;
    const ids = automaticDownloadIds(
      fresh,
      policy.categories,
      settings.autoDownloadNewChaptersLimit,
      defaultCategory,
      state.queue.status.queue.map((item) => item.chapter.id),
    );
    if (ids.length) {
      const status = await api.enqueue(ids);
      publish({ queue: { ...state.queue, status } });
      if (status.state !== 'STARTED') await api.control('start');
    }
  }
  localStorage.removeItem(RUN_KEY);
  await reloadLibrary();
}
export function ActivityRuntime() {
  const { play } = useAudioExperience();
  useEffect(() => {
    playback = play;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    let lastSignature = '';
    async function tick() {
      try {
        const next = await (await activityApi()).status(controller.signal);
        if (controller.signal.aborted) return;
        const signature =
          next.downloadStatus.queue.map((item) => `${item.chapter.id}:${item.state}`).join('|') +
          next.updateStatus.isRunning;
        const updateFinished =
          !next.updateStatus.isRunning &&
          (state.updater?.isRunning || !!localStorage.getItem(RUN_KEY));
        if (signature !== lastSignature || updateFinished || Date.now() - refreshedAt > 15_000)
          await refreshActivity(controller.signal);
        if (controller.signal.aborted) return;
        lastSignature = signature;
        const queue = queueReducer(state.queue, {
          type: 'snapshot',
          status: next.downloadStatus,
          downloaded: state.downloaded.map((chapter) => chapter.id),
        });
        const newlyFinished = queue.completed.filter((id) => !state.queue.completed.includes(id));
        if (newlyFinished.length && Date.now() - completionAt > 1500) {
          completionAt = Date.now();
          play('downloadComplete');
        }
        const failed = next.downloadStatus.queue.filter(
          (item) =>
            item.state === 'ERROR' &&
            state.queue.status.queue.find((previous) => previous.chapter.id === item.chapter.id)
              ?.state !== 'ERROR',
        );
        const updater = {
          ...next.updateStatus,
          failedJobs: {
            mangas: {
              nodes: next.updateStatus.failedJobs.mangas.nodes.filter(
                (m) => !recoveredUpdates.has(m.id),
              ),
            },
          },
          completeJobs: {
            mangas: {
              nodes: [
                ...new Map(
                  [
                    ...next.updateStatus.completeJobs.mangas.nodes,
                    ...recoveredUpdates.values(),
                  ].map((m) => [m.id, m]),
                ).values(),
              ],
            },
          },
        };
        publish({
          queue,
          updater,
          loading: false,
          ...(failed.length
            ? {
                error: `${failed.map((item) => `${item.manga.title} / ${item.chapter.name}`).join(', ')}: download failed after ${Math.max(...failed.map((item) => item.tries))} attempts. Check internet access, source availability and free disk space, then Retry. Details are in service diagnostics.`,
              }
            : {}),
        });
        if (failed.length) play('error');
        if (updateFinished) await finishUpdate();
      } catch (error) {
        if (!controller.signal.aborted) publish({ loading: false, error: messageOf(error) });
      } finally {
        if (!controller.signal.aborted)
          timer = setTimeout(
            () => void tick(),
            state.updater?.isRunning || state.queue.status.state === 'STARTED' ? 1000 : 5000,
          );
      }
    }
    void tick();
    return () => {
      controller.abort();
      clearTimeout(timer);
      playback = undefined;
    };
  }, [play]);
  return null;
}
export function clearCompleted() {
  publish({ queue: queueReducer(state.queue, { type: 'clearCompleted' }) });
}
export function setQueue(status: QueueState['status']) {
  publish({ queue: { ...state.queue, status } });
}
