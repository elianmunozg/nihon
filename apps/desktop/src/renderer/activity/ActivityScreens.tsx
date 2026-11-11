import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import {
  downloadPercent,
  filterHistory,
  groupByDay,
  queueProgress,
  inActivityCategory,
} from '@nihon/api-client';
import type { ActivityChapter, DownloadEntry } from '@nihon/api-client';
import { CurvedGauge, Dialog, HelpBar, Panel, TabBar, Toast, useFocusNavigation } from '@nihon/ui';
import { WindowedList } from '../extensions/WindowedList';
import { Cover, CatalogEmpty } from '../catalog/common';
import { MangaDetailScreen } from '../catalog/MangaDetailScreen';
import { ReaderScreen } from '../reader/ReaderScreen';
import {
  useLibrarySnapshot,
  hydrateLibrary,
  reloadLibrary,
  catalogApi,
} from '../catalog/library-store';
import { useAudioExperience } from '../audio/experience-context';
import {
  activityAction,
  activityApi,
  clearActivityNotice,
  clearCompleted,
  enqueueDownloads,
  refreshActivity,
  retryUpdate,
  seeUpdates,
  setQueue,
  startLibraryUpdate,
  stopLibraryUpdate,
  useActivity,
} from './store';
import { DownloadSettings } from './DownloadSettings';
import styles from './activity.module.css';

import { bytesLabel } from './format';

function useActivityRoute() {
  const [reader, setReader] = useState<number | null>(null);
  const [manga, setManga] = useState<number | null>(null);
  const previous = useRef<HTMLElement | null>(null);
  const { registerBackHandler } = useFocusNavigation();
  const closeReader = useCallback(() => {
    setReader(null);
    void window.nihon.reader
      .flush()
      .then(() => refreshActivity())
      .catch(() => {});
    void reloadLibrary().catch(() => {});
    requestAnimationFrame(() => previous.current?.isConnected && previous.current.focus());
  }, []);
  useEffect(() => {
    if (reader === null) return;
    return registerBackHandler(() => {
      closeReader();
      return true;
    }, 10);
  }, [reader, closeReader, registerBackHandler]);
  const openReader = (id: number) => {
    previous.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setReader(id);
  };
  return {
    openReader,
    openManga: setManga,
    content:
      reader !== null ? (
        <ReaderScreen chapterId={reader} onClose={closeReader} />
      ) : manga !== null ? (
        <MangaDetailScreen id={manga} onBack={() => setManga(null)} />
      ) : null,
  };
}
function ActivityFeedback() {
  const { error, notice, busy } = useActivity();
  return (
    <>
      {error ? (
        <div className={styles.error} role="alert">
          <span>{error}</span>
          <button
            type="button"
            disabled={!!busy}
            onClick={() =>
              void activityAction('Activity refreshed', async () => {
                await refreshActivity();
              })
            }
          >
            Retry refresh
          </button>
        </div>
      ) : null}
      {notice ? <Toast message={notice} tone="success" onDismiss={clearActivityNotice} /> : null}
    </>
  );
}
function ActivityHelp() {
  const { device } = useFocusNavigation();
  const root = useRef<HTMLDivElement>(null);
  const [label, setLabel] = useState('Choose an action');
  useEffect(() => {
    const update = () => {
      const active = document.activeElement;
      if (active instanceof HTMLElement && root.current?.parentElement?.contains(active))
        setLabel(
          (active.getAttribute('aria-label') ?? active.textContent ?? 'Choose an action').trim(),
        );
    };
    document.addEventListener('focusin', update);
    return () => document.removeEventListener('focusin', update);
  }, []);
  return (
    <div ref={root} className={styles.help}>
      <HelpBar />
      <span>
        <kbd>{device === 'gamepad' ? 'A' : 'Enter'}</kbd> {label}
      </span>
    </div>
  );
}
type GroupRow = { key: string; heading: string } | { key: string; chapter: ActivityChapter };
function groupedRows(chapters: ActivityChapter[], history: boolean): GroupRow[] {
  return groupByDay(chapters, (chapter) =>
    history ? chapter.lastReadAt : chapter.fetchedAt,
  ).flatMap((group) => [
    { key: group.day, heading: group.label },
    ...group.items.map((chapter) => ({ key: String(chapter.id), chapter })),
  ]);
}
function ChapterRow({
  chapter,
  history,
  onRead,
  onManga,
  children,
}: {
  chapter: ActivityChapter;
  history?: boolean;
  onRead(): void;
  onManga(): void;
  children?: ReactNode;
}) {
  return (
    <Panel className={styles.row} label={`${chapter.manga.title} · ${chapter.name}`}>
      <div className={styles.cover}>
        <Cover manga={chapter.manga} />
      </div>
      <div className={styles.description}>
        <strong>{chapter.manga.title}</strong>
        <span>{chapter.name}</span>
        <small>
          {chapter.isRead ? 'Read' : 'Unread'} ·{' '}
          {chapter.isDownloaded ? 'Downloaded' : 'Not downloaded'}
          {history
            ? ` · Page ${Math.min(chapter.lastPageRead + 1, Math.max(1, chapter.pageCount))} / ${chapter.pageCount || '?'}`
            : ''}
        </small>
        {history ? (
          <time dateTime={new Date(Number(chapter.lastReadAt) * 1000).toISOString()}>
            {new Date(Number(chapter.lastReadAt) * 1000).toLocaleTimeString(undefined, {
              hour: '2-digit',
              minute: '2-digit',
            })}
          </time>
        ) : null}
      </div>
      <div className={styles.rowActions}>
        <button
          type="button"
          onClick={onRead}
          aria-label={`${history ? 'Resume' : 'Read'} ${chapter.name}`}
        >
          {history ? 'Resume' : 'Read'}
        </button>
        <button type="button" onClick={onManga} aria-label={`Open manga ${chapter.manga.title}`}>
          Manga
        </button>
        {children}
      </div>
    </Panel>
  );
}
export function UpdatesScreen() {
  const state = useActivity();
  const route = useActivityRoute();
  const snapshot = useLibrarySnapshot();
  const [category, setCategory] = useState('all');
  const [search, setSearch] = useState('');
  useEffect(() => {
    void hydrateLibrary();
  }, []);
  useEffect(() => {
    seeUpdates();
  }, [state.updates]);
  const rows = useMemo(
    () =>
      groupedRows(
        state.updates.filter(
          (chapter) =>
            (category === 'all' ||
              inActivityCategory(
                chapter,
                Number(category),
                snapshot?.categories.find((c) => c.isDefaultCategory)?.id,
              )) &&
            `${chapter.manga.title} ${chapter.name}`
              .toLocaleLowerCase()
              .includes(search.trim().toLocaleLowerCase()),
        ),
        false,
      ),
    [state.updates, category, search, snapshot],
  );
  const updater = state.updater;
  const failed = updater?.failedJobs.mangas.nodes ?? [];
  const complete = updater?.completeJobs.mangas.nodes.length ?? 0;
  const pending = updater?.pendingJobs.mangas.nodes.length ?? 0;
  const running = updater?.runningJobs.mangas.nodes ?? [];
  const skipped = updater?.skippedJobs.mangas.nodes.length ?? 0;
  const total = complete + pending + running.length + failed.length + skipped;
  if (route.content) return route.content;
  return (
    <section className={styles.screen} aria-label="Library updates">
      <div className={styles.toolbar}>
        <div>
          <h2>The story continues</h2>
          <p>New chapters from your library, grouped by discovery date.</p>
        </div>
        <div className={styles.actions}>
          <button
            className={styles.primary}
            type="button"
            disabled={!!state.busy || !!updater?.isRunning}
            onClick={() =>
              void startLibraryUpdate(category === 'all' ? undefined : [Number(category)])
            }
          >
            Update library
          </button>
          {updater?.isRunning ? (
            <button type="button" disabled={!!state.busy} onClick={() => void stopLibraryUpdate()}>
              Cancel update
            </button>
          ) : null}
          <button
            type="button"
            disabled={!!state.busy}
            onClick={() =>
              void activityAction('Feed refreshed', async () => {
                await refreshActivity();
              })
            }
          >
            Refresh feed
          </button>
        </div>
      </div>
      <div className={styles.filters}>
        <input
          type="search"
          aria-label="Search updates"
          placeholder="Find a title or chapter…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          aria-label="Update category"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          <option value="all">All categories</option>
          {snapshot?.categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>
      {total || updater?.isRunning ? (
        <Panel className={styles.progressPanel} label="Library update progress">
          <CurvedGauge
            value={total ? ((complete + failed.length + skipped) / total) * 100 : 0}
            label="Library update progress"
          />
          <p role="status">
            {updater?.isRunning
              ? `Updating ${running.map((m) => m.title).join(', ') || 'library…'}`
              : 'Update finished'}{' '}
            · {complete} complete / {total} titles · {failed.length} failed
            {skipped ? ` · ${skipped} skipped` : ''}
          </p>
        </Panel>
      ) : null}
      {failed.length ? (
        <Panel className={styles.failures} label="Failed library updates">
          <h3>Some titles could not be refreshed</h3>
          <p>
            The server reports failed titles without an error-message field. Retry a title or check
            service diagnostics.
          </p>
          {failed.map((m) => (
            <div className={styles.actions} key={m.id}>
              <span>{m.title}</span>
              <button type="button" disabled={!!state.busy} onClick={() => void retryUpdate(m.id)}>
                Retry {m.title}
              </button>
            </div>
          ))}
        </Panel>
      ) : null}
      <ActivityFeedback />
      {state.loading && !rows.length ? (
        <p role="status">Loading updates…</p>
      ) : rows.length ? (
        <WindowedList
          items={rows}
          itemKey={(item) => item.key}
          label="New chapters"
          rowHeight={(item) => ('heading' in item ? 50 : 154)}
          render={(item) =>
            'heading' in item ? (
              <h3 className={styles.day}>{item.heading}</h3>
            ) : (
              <ChapterRow
                chapter={item.chapter}
                onRead={() => route.openReader(item.chapter.id)}
                onManga={() => route.openManga(item.chapter.manga.id)}
              >
                <button
                  type="button"
                  disabled={!!state.busy}
                  onClick={() =>
                    void activityAction('Chapter read state saved', async () => {
                      await (
                        await catalogApi()
                      ).chapters([item.chapter.id], { isRead: !item.chapter.isRead });
                      await reloadLibrary();
                    })
                  }
                >
                  {item.chapter.isRead ? 'Mark unread' : 'Mark read'}
                </button>
                <button
                  type="button"
                  disabled={
                    !!state.busy ||
                    item.chapter.isDownloaded ||
                    state.queue.status.queue.some((entry) => entry.chapter.id === item.chapter.id)
                  }
                  onClick={() => void enqueueDownloads([item.chapter.id])}
                >
                  Download
                </button>
              </ChapterRow>
            )
          }
        />
      ) : (
        <CatalogEmpty title="No new chapters yet">
          <p>
            Add a manga to your library, then choose Update library. Source errors can be retried
            above.
          </p>
        </CatalogEmpty>
      )}
      <ActivityHelp />
    </section>
  );
}
export function HistoryScreen() {
  const state = useActivity();
  const route = useActivityRoute();
  const [search, setSearch] = useState('');
  const [clear, setClear] = useState(false);
  const history = useMemo(() => filterHistory(state.history, search), [state.history, search]);
  const rows = useMemo(() => groupedRows(history, true), [history]);
  if (route.content) return route.content;
  return (
    <section className={styles.screen} aria-label="Reading history">
      <div className={styles.toolbar}>
        <div>
          <h2>Your footsteps</h2>
          <p>Resume where you left off. Removing an entry preserves reading progress.</p>
        </div>
        <div className={styles.actions}>
          <button
            type="button"
            disabled={!!state.busy}
            onClick={() =>
              void activityAction('History refreshed', async () => {
                await refreshActivity();
              })
            }
          >
            Refresh history
          </button>
          <button
            type="button"
            disabled={!!state.busy || !filterHistory(state.history).length}
            onClick={() => setClear(true)}
          >
            Clear history
          </button>
        </div>
      </div>
      <div className={styles.filters}>
        <input
          type="search"
          aria-label="Search history"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Find a recent chapter…"
        />
      </div>
      <ActivityFeedback />
      {state.loading && !rows.length ? (
        <p role="status">Loading history…</p>
      ) : rows.length ? (
        <WindowedList
          items={rows}
          itemKey={(item) => item.key}
          rowHeight={(item) => ('heading' in item ? 50 : 154)}
          label="Reading history entries"
          render={(item) =>
            'heading' in item ? (
              <h3 className={styles.day}>{item.heading}</h3>
            ) : (
              <ChapterRow
                history
                chapter={item.chapter}
                onRead={() => route.openReader(item.chapter.id)}
                onManga={() => route.openManga(item.chapter.manga.id)}
              >
                <button
                  type="button"
                  disabled={!!state.busy}
                  aria-label={`Remove ${item.chapter.name} from history`}
                  onClick={() =>
                    void activityAction('History entry removed', (api) =>
                      api.hideHistory([item.chapter]),
                    )
                  }
                >
                  Remove
                </button>
              </ChapterRow>
            )
          }
        />
      ) : (
        <CatalogEmpty title="No reading history">
          <p>Read a chapter to leave a place to return to.</p>
        </CatalogEmpty>
      )}
      <Dialog
        open={clear}
        title="Clear reading history?"
        onClose={() => setClear(false)}
        footer={
          <>
            <button type="button" onClick={() => setClear(false)}>
              Cancel
            </button>
            <button
              type="button"
              disabled={!!state.busy}
              onClick={() =>
                void activityAction('Reading history cleared', (api) =>
                  api.hideHistory(filterHistory(state.history)),
                ).then((ok) => {
                  if (ok) setClear(false);
                })
              }
            >
              Clear all history
            </button>
          </>
        }
      >
        <p>
          This removes all entries from Nihon's History, including entries outside your search.
          Saved page positions, read flags and other clients' history are preserved.
        </p>
      </Dialog>
      <ActivityHelp />
    </section>
  );
}

const sizeCache = new Map<number, number | null>();
function DownloadSize({ id }: { id: number }) {
  const [size, setSize] = useState<number | null | undefined>(() => sizeCache.get(id));
  useEffect(() => {
    const controller = new AbortController();
    if (sizeCache.has(id)) return;
    void activityApi()
      .then((api) => api.size(id, controller.signal))
      .then((value) => {
        if (!controller.signal.aborted) {
          sizeCache.set(id, value);
          setSize(value);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setSize(null);
      });
    return () => controller.abort();
  }, [id]);
  return (
    <span>
      {size === undefined ? 'Measuring…' : size === null ? 'Size unavailable' : bytesLabel(size)}
    </span>
  );
}
export function DownloadsScreen() {
  const state = useActivity();
  const route = useActivityRoute();
  const { play } = useAudioExperience();
  const [tab, setTab] = useState<'queue' | 'saved' | 'settings'>('queue');
  const [selected, setSelected] = useState<number[]>([]);
  const [deleting, setDeleting] = useState<number[]>([]);
  const [search, setSearch] = useState('');
  const saved = state.downloaded.filter((chapter) =>
    `${chapter.manga.title} ${chapter.name}`
      .toLocaleLowerCase()
      .includes(search.trim().toLocaleLowerCase()),
  );
  const queue = state.queue.status;
  function changeTab(next: typeof tab) {
    setTab(next);
    setSelected([]);
  }
  async function retry(item: DownloadEntry) {
    await activityAction('Download retried', async (api) => {
      await api.dequeue([item.chapter.id]);
      const status = await api.enqueue([item.chapter.id]);
      setQueue(status);
      if (status.state !== 'STARTED') setQueue(await api.control('start'));
    });
  }
  if (route.content) return route.content;
  return (
    <section className={styles.screen} aria-label="Downloads and offline reading">
      <TabBar
        tabs={[
          { id: 'queue', label: 'Queue' },
          { id: 'saved', label: `Downloaded (${state.downloaded.length})` },
          { id: 'settings', label: 'Download settings' },
        ]}
        value={tab}
        onChange={changeTab}
        label="Download sections"
      />
      <ActivityFeedback />
      {tab === 'settings' ? (
        <DownloadSettings showFeedback={false} />
      ) : tab === 'queue' ? (
        <>
          <Panel className={styles.progressPanel} label="Global download progress">
            <CurvedGauge value={queueProgress(queue.queue)} label="Download queue progress" />
            <p role="status">
              {queue.state === 'STARTED' ? 'Downloading' : 'Paused'} · {queue.queue.length} in queue
              · {state.queue.completed.length} completed this session
            </p>
            <p>
              Speed and ETA are unavailable from this server release. Progress is based on completed
              pages.
            </p>
            <div className={styles.actions}>
              <button
                type="button"
                disabled={!!state.busy || !queue.queue.length}
                onClick={() =>
                  void activityAction(
                    queue.state === 'STARTED' ? 'Downloads paused' : 'Downloads resumed',
                    async (api) =>
                      setQueue(await api.control(queue.state === 'STARTED' ? 'stop' : 'start')),
                  )
                }
              >
                {queue.state === 'STARTED' ? 'Pause all' : 'Resume all'}
              </button>
              <button
                type="button"
                disabled={!!state.busy || !queue.queue.length}
                onClick={() =>
                  void activityAction('Download queue cleared', async (api) =>
                    setQueue(await api.control('clear')),
                  )
                }
              >
                Cancel queue
              </button>
              <button
                type="button"
                disabled={!state.queue.completed.length}
                onClick={() => {
                  clearCompleted();
                  play('success');
                }}
              >
                Clear completed
              </button>
            </div>
          </Panel>
          {queue.queue.length ? (
            <WindowedList
              items={queue.queue}
              itemKey={(item) => String(item.chapter.id)}
              label="Download queue"
              rowHeight={180}
              render={(item, index) => (
                <Panel
                  className={styles.queueRow}
                  label={`${item.manga.title} · ${item.chapter.name} download`}
                >
                  <div className={styles.description}>
                    <strong>
                      {index + 1}. {item.manga.title}
                    </strong>
                    <span>{item.chapter.name}</span>
                    <small>
                      {item.state.toLowerCase()} · {item.tries} attempts
                    </small>
                    <progress
                      aria-label={`${item.chapter.name} download progress`}
                      max={100}
                      value={downloadPercent(item.progress)}
                    />
                    <span>{downloadPercent(item.progress)}%</span>
                    {item.state === 'ERROR' ? (
                      <span className={styles.failure}>
                        Download failed. Check source, connection and disk space; Retry below.
                      </span>
                    ) : null}
                  </div>
                  <div className={styles.rowActions}>
                    <button
                      type="button"
                      disabled={!!state.busy || index === 0}
                      aria-label={`Move ${item.chapter.name} up`}
                      onClick={() =>
                        void activityAction('Queue order saved', async (api) =>
                          setQueue(await api.reorder(item.chapter.id, index - 1)),
                        )
                      }
                    >
                      ↑ Earlier
                    </button>
                    <button
                      type="button"
                      disabled={!!state.busy || index === queue.queue.length - 1}
                      aria-label={`Move ${item.chapter.name} down`}
                      onClick={() =>
                        void activityAction('Queue order saved', async (api) =>
                          setQueue(await api.reorder(item.chapter.id, index + 1)),
                        )
                      }
                    >
                      ↓ Later
                    </button>
                    <button
                      type="button"
                      disabled={!!state.busy}
                      onClick={() =>
                        void activityAction('Download canceled', async (api) =>
                          setQueue(await api.dequeue([item.chapter.id])),
                        )
                      }
                    >
                      Cancel
                    </button>
                    {item.state === 'ERROR' ? (
                      <button
                        type="button"
                        disabled={!!state.busy}
                        onClick={() => void retry(item)}
                      >
                        Retry download
                      </button>
                    ) : null}
                  </div>
                </Panel>
              )}
            />
          ) : (
            <CatalogEmpty title="Your queue is clear">
              <p>
                Choose Download on a manga's chapters or in Updates. Saved chapters remain available
                in Downloaded.
              </p>
            </CatalogEmpty>
          )}
        </>
      ) : (
        <>
          <div className={styles.filters}>
            <input
              type="search"
              aria-label="Search downloaded chapters"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Find an offline chapter…"
            />
            <label>
              <input
                type="checkbox"
                checked={!!saved.length && saved.every((chapter) => selected.includes(chapter.id))}
                onChange={(e) =>
                  setSelected(e.target.checked ? saved.map((chapter) => chapter.id) : [])
                }
              />{' '}
              Select results
            </label>
            <button
              type="button"
              disabled={!selected.length || !!state.busy}
              onClick={() => setDeleting(selected)}
            >
              Delete selected ({selected.length})
            </button>
          </div>
          {saved.length ? (
            <WindowedList
              items={saved}
              itemKey={(chapter) => String(chapter.id)}
              label="Downloaded chapters"
              rowHeight={172}
              render={(chapter) => (
                <div className={styles.savedRow}>
                  <label className={styles.select}>
                    <input
                      type="checkbox"
                      aria-label={`Select download ${chapter.name}`}
                      checked={selected.includes(chapter.id)}
                      onChange={(e) =>
                        setSelected((ids) =>
                          e.target.checked
                            ? [...ids, chapter.id]
                            : ids.filter((id) => id !== chapter.id),
                        )
                      }
                    />
                  </label>
                  <ChapterRow
                    chapter={chapter}
                    onRead={() => route.openReader(chapter.id)}
                    onManga={() => route.openManga(chapter.manga.id)}
                  >
                    <DownloadSize id={chapter.id} />
                    <button
                      type="button"
                      disabled={!!state.busy}
                      onClick={() => setDeleting([chapter.id])}
                    >
                      Delete download
                    </button>
                  </ChapterRow>
                </div>
              )}
            />
          ) : (
            <CatalogEmpty title="No downloaded chapters">
              <p>
                Downloaded pages are stored by your local service. You can read them without an
                internet connection while Nihon is running.
              </p>
            </CatalogEmpty>
          )}
        </>
      )}
      <Dialog
        open={!!deleting.length}
        title="Delete downloaded chapters?"
        onClose={() => setDeleting([])}
        footer={
          <>
            <button type="button" onClick={() => setDeleting([])}>
              Cancel
            </button>
            <button
              type="button"
              disabled={!!state.busy}
              onClick={() =>
                void activityAction('Downloaded chapters deleted', (api) =>
                  api.deleteDownloads(deleting),
                ).then((ok) => {
                  if (ok) {
                    deleting.forEach((id) => sizeCache.delete(id));
                    setDeleting([]);
                    setSelected([]);
                    void reloadLibrary().catch(() => {});
                  }
                })
              }
            >
              Delete {deleting.length} download{deleting.length === 1 ? '' : 's'}
            </button>
          </>
        }
      >
        <p>
          Delete the saved page files? Manga membership and reading progress are preserved. Online
          access is needed to download them again.
        </p>
      </Dialog>
      <ActivityHelp />
    </section>
  );
}
