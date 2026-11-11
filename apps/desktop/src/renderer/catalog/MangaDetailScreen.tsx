import { t, useMessages } from '@nihon/ui';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { filterChapters, mangaError, previousChapterIds, resumeChapter } from '@nihon/api-client';
import type {
  Chapter,
  ChapterFilters,
  MangaDetail,
  UpdateChapterPatchInput,
} from '@nihon/api-client';
import { CurvedGauge, Dialog, Panel, useFocusNavigation } from '@nihon/ui';
import { WindowedList } from '../extensions/WindowedList';
import { Notice } from '../extensions/common';
import { useNotice } from '../extensions/use-notice';
import { useAudioExperience } from '../audio/experience-context';
import { catalogApi, reloadLibrary } from './library-store';
import { CategoryPicker } from './CategoryDialogs';
import { CatalogEmpty, CatalogHelp, Cover, SkeletonGrid } from './common';
import { dateLabel } from './format';
import { useMembership } from './use-membership';
import { useCatalogShortcuts } from './use-shortcuts';
import { ReaderScreen } from '../reader/ReaderScreen';
import { enqueueDownloads, useActivity } from '../activity/store';
import { chapterOrder } from '@nihon/api-client';
import styles from './catalog.module.css';

const initialFilters: ChapterFilters = {
  search: '',
  unread: false,
  downloaded: false,
  bookmarked: false,
  descending: false,
};
const noChapters: Chapter[] = [];
export function MangaDetailScreen({ id, onBack }: { id: number; onBack(): void }) {
  useMessages();
  const [manga, setManga] = useState<MangaDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState(initialFilters);
  const [filterDialog, setFilterDialog] = useState(false);
  const [selected, setSelected] = useState<number[]>([]);
  const [categoryDialog, setCategoryDialog] = useState(false);
  const [reader, setReader] = useState<Chapter | null>(null);
  const [downloadDialog, setDownloadDialog] = useState(false);
  const [nextCount, setNextCount] = useState(5);
  const activity = useActivity();
  const back = useRef<HTMLButtonElement>(null);
  const lifetime = useRef<AbortController | null>(null);
  const { registerBackHandler, back: navigateBack } = useFocusNavigation();
  const { play } = useAudioExperience();
  const { notify, notice, dismiss } = useNotice();
  const changed = useCallback(() => {
    void catalogApi()
      .then((api) => api.manga(id, lifetime.current?.signal))
      .then(setManga)
      .catch((cause) => {
        if (!lifetime.current?.signal.aborted) setError(mangaError(cause));
      });
  }, [id]);
  const membership = useMembership(changed);
  const savedSignature = activity.downloaded
    .filter((chapter) => chapter.mangaId === id)
    .map((chapter) => chapter.id)
    .sort((a, b) => a - b)
    .join(',');
  useEffect(() => {
    if (!activity.loading) changed();
  }, [savedSignature, activity.loading, changed]);
  useEffect(() => {
    const controller = new AbortController();
    lifetime.current = controller;
    back.current?.focus();
    void catalogApi()
      .then(async (api) => {
        const stored = await api.manga(id, controller.signal);
        if (controller.signal.aborted) return;
        setManga(stored);
        setLoading(false);
        if (!stored.initialized) {
          setRefreshing(true);
          const fresh = await api.refreshManga(id, true, controller.signal);
          if (!controller.signal.aborted) setManga(fresh);
        }
      })
      .catch((cause) => {
        if (!controller.signal.aborted) {
          setError(mangaError(cause));
          play('error');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
          setRefreshing(false);
        }
      });
    return () => controller.abort();
  }, [id, play]);
  useEffect(
    () =>
      registerBackHandler(() => {
        if (reader) {
          setReader(null);
          requestAnimationFrame(() => back.current?.focus());
        } else {
          play('menuClose');
          onBack();
        }
        return true;
      }, 10),
    [registerBackHandler, reader, onBack, play],
  );
  const chapters = manga?.chapters.nodes ?? noChapters;
  const filtered = useMemo(() => filterChapters(chapters, filters), [chapters, filters]);
  const next = resumeChapter(chapters);
  const progress = chapters.length
    ? (chapters.filter((chapter) => chapter.isRead).length / chapters.length) * 100
    : 0;
  useCatalogShortcuts(
    !reader,
    () => {
      if (!manga) return false;
      membership.request(manga);
      return true;
    },
    () => setFilterDialog(true),
  );
  async function refresh(metadata = false) {
    if (refreshing || busy) return;
    setRefreshing(true);
    setError(null);
    try {
      const value = await (await catalogApi()).refreshManga(id, metadata, lifetime.current?.signal);
      setManga(value);
      await reloadLibrary(lifetime.current?.signal);
      notify(t('Manga refreshed.'));
    } catch (cause) {
      if (lifetime.current?.signal.aborted) return;
      setError(mangaError(cause));
      notify(mangaError(cause), 'error');
    } finally {
      setRefreshing(false);
    }
  }
  async function update(ids: number[], patch: UpdateChapterPatchInput) {
    if (!ids.length || busy) return;
    setBusy(true);
    setError(null);
    try {
      const api = await catalogApi();
      await api.chapters(ids, patch);
      setManga(await api.manga(id));
      await reloadLibrary();
      setSelected([]);
      notify(t('{{value1}} chapters updated.', { value1: ids.length }));
    } catch (cause) {
      setError(mangaError(cause));
      notify(mangaError(cause), 'error');
    } finally {
      setBusy(false);
    }
  }
  const changeFilter = <K extends keyof ChapterFilters>(key: K, value: ChapterFilters[K]) =>
    setFilters((current) => ({ ...current, [key]: value }));
  function chapterRow(chapter: Chapter) {
    return (
      <Panel className={styles.chapterRow} label={chapter.name}>
        <label>
          <input
            type="checkbox"
            aria-label={t('Select chapter {{value1}}', { value1: chapter.chapterNumber })}
            checked={selected.includes(chapter.id)}
            disabled={busy}
            onChange={(event) =>
              setSelected((current) =>
                event.target.checked
                  ? [...current, chapter.id]
                  : current.filter((value) => value !== chapter.id),
              )
            }
          />
        </label>
        <button type="button" className={styles.chapterTitle} onClick={() => setReader(chapter)}>
          <strong>
            {chapter.chapterNumber >= 0
              ? t('Ch. {{value1}} · ', { value1: chapter.chapterNumber })
              : ''}
            {chapter.name}
          </strong>
          <span>
            {dateLabel(chapter.uploadDate)}
            {chapter.scanlator ? t(' · {{value1}}', { value1: chapter.scanlator }) : ''}
          </span>
        </button>
        <div className={styles.chapterBadges}>
          <span className={`${styles.badge} ${chapter.isRead ? styles.read : ''}`}>
            {chapter.isRead ? t('Read') : t('Unread')}
          </span>
          <span className={styles.badge}>
            {chapter.isDownloaded ? t('Downloaded') : t('Not downloaded')}
          </span>
          {chapter.isBookmarked ? <span className={styles.badge}>{t('Bookmarked')}</span> : null}
          <button
            type="button"
            className={styles.button}
            disabled={
              !!activity.busy ||
              chapter.isDownloaded ||
              activity.queue.status.queue.some((item) => item.chapter.id === chapter.id)
            }
            aria-label={t('Download chapter {{value1}}', { value1: chapter.chapterNumber })}
            onClick={() => void enqueueDownloads([chapter.id])}
          >
            {t('Download')}
          </button>
        </div>
        <button
          type="button"
          className={styles.button}
          disabled={busy}
          aria-label={t('{{value1}} chapter {{value2}}', {
            value1: chapter.isBookmarked ? 'Unbookmark' : 'Bookmark',
            value2: chapter.chapterNumber,
          })}
          onClick={() => void update([chapter.id], { isBookmarked: !chapter.isBookmarked })}
        >
          {chapter.isBookmarked ? '★' : '☆'}
        </button>
      </Panel>
    );
  }
  return (
    <div className={styles.screen} aria-label={t('Manga detail')}>
      <div className={styles.toolbar}>
        <button
          ref={back}
          type="button"
          data-no-confirm-sound
          className={styles.button}
          onClick={() => navigateBack()}
        >
          {t('Back')} {reader ? t('to manga') : t('to collection')}
        </button>
        {manga ? (
          <span className={styles.note}>{manga.source?.displayName ?? 'Source unavailable'}</span>
        ) : null}
      </div>
      {reader ? (
        <ReaderScreen
          chapterId={reader.id}
          onClose={() => {
            setReader(null);
            changed();
            requestAnimationFrame(() => back.current?.focus());
          }}
        />
      ) : (
        <>
          {error ? (
            <div className={styles.error} role="alert">
              {error}
              <button
                type="button"
                className={styles.button}
                disabled={refreshing}
                onClick={() => void refresh(true)}
              >
                {t('Retry')}
              </button>
            </div>
          ) : null}
          {loading ? (
            <SkeletonGrid />
          ) : manga ? (
            <>
              <Panel className={styles.detailHero} label={t('Manga information')}>
                <div className={styles.detailCover}>
                  <Cover manga={manga} />
                </div>
                <div className={styles.detailInfo}>
                  <p className={styles.eyebrow}>{manga.source?.displayName ?? 'Unknown source'}</p>
                  <h2>{manga.title}</h2>
                  <dl>
                    <div>
                      <dt>{t('Author')}</dt>
                      <dd>{manga.author || 'Unknown'}</dd>
                    </div>
                    <div>
                      <dt>{t('Artist')}</dt>
                      <dd>{manga.artist || 'Unknown'}</dd>
                    </div>
                    <div>
                      <dt>{t('Status')}</dt>
                      <dd>{manga.status.replaceAll('_', ' ').toLowerCase()}</dd>
                    </div>
                  </dl>
                  <div className={styles.genreList}>
                    {manga.genre.map((genre) => (
                      <span className={styles.badge} key={genre}>
                        {genre}
                      </span>
                    ))}
                  </div>
                  <div className={styles.actions}>
                    <button
                      type="button"
                      className={`${styles.button} ${styles.primary}`}
                      disabled={membership.busy}
                      onClick={() => membership.request(manga)}
                    >
                      {manga.inLibrary ? t('Remove from library') : t('Add to library')}
                    </button>
                    {manga.inLibrary ? (
                      <button
                        type="button"
                        className={styles.button}
                        disabled={busy}
                        onClick={() => setCategoryDialog(true)}
                      >
                        {t('Edit categories')}
                      </button>
                    ) : null}
                    <button
                      type="button"
                      className={styles.button}
                      disabled={!next || refreshing}
                      onClick={() => {
                        if (next) setReader(next);
                      }}
                    >
                      {next && !next.isRead && next.lastPageRead > 0
                        ? t('Resume')
                        : t('Start reading')}
                    </button>
                  </div>
                  <p className={styles.note}>
                    {manga.categories.nodes.map((category) => category.name).join(' · ') ||
                      'No category'}
                  </p>
                  <CurvedGauge value={progress} label={t('Chapters read')} />
                </div>
              </Panel>
              <Panel className={styles.description} label={t('Manga description')}>
                <details>
                  <summary>{t('Description')}</summary>
                  <p>{manga.description || 'No description provided by this source.'}</p>
                </details>
              </Panel>
              <div className={styles.toolbar}>
                <h2 className={styles.sectionTitle}>
                  {t('Chapters')} <small>{chapters.length}</small>
                </h2>
                <div className={styles.actions}>
                  <button
                    type="button"
                    className={styles.button}
                    onClick={() => setFilterDialog(true)}
                  >
                    {t('Chapter filters')}
                  </button>
                  <button
                    type="button"
                    className={styles.button}
                    disabled={!chapters.length || !!activity.busy}
                    onClick={() => setDownloadDialog(true)}
                  >
                    {t('Download chapters')}
                  </button>
                  <button
                    type="button"
                    className={styles.button}
                    disabled={refreshing || busy}
                    onClick={() => void refresh()}
                  >
                    {refreshing ? t('Refreshing…') : t('Refresh chapters')}
                  </button>
                </div>
              </div>
              <div className={styles.filters}>
                <input
                  type="search"
                  aria-label={t('Chapter search')}
                  value={filters.search}
                  placeholder={t('Find a chapter…')}
                  onChange={(event) => changeFilter('search', event.target.value)}
                />
                <select
                  aria-label={t('Chapter order')}
                  value={filters.descending ? 'descending' : 'ascending'}
                  onChange={(event) =>
                    changeFilter('descending', event.target.value === 'descending')
                  }
                >
                  <option value="ascending">{t('Oldest first')}</option>
                  <option value="descending">{t('Newest first')}</option>
                </select>
                <label className={styles.checkbox}>
                  <input
                    type="checkbox"
                    checked={
                      filtered.length > 0 &&
                      filtered.every((chapter) => selected.includes(chapter.id))
                    }
                    onChange={(event) =>
                      setSelected(event.target.checked ? filtered.map((chapter) => chapter.id) : [])
                    }
                  />
                  {t('Select visible results')}
                </label>
              </div>
              {selected.length ? (
                <div
                  className={styles.selectionBar}
                  role="toolbar"
                  aria-label={t('Chapter actions')}
                >
                  <span>
                    {selected.length} {t('selected')}
                  </span>
                  <button
                    type="button"
                    className={styles.button}
                    disabled={busy}
                    onClick={() => void update(selected, { isRead: true })}
                  >
                    {t('Mark read')}
                  </button>
                  <button
                    type="button"
                    className={styles.button}
                    disabled={busy}
                    onClick={() => void update(selected, { isRead: false })}
                  >
                    {t('Mark unread')}
                  </button>
                  <button
                    type="button"
                    className={styles.button}
                    disabled={busy || !previousChapterIds(chapters, selected).length}
                    onClick={() =>
                      void update(previousChapterIds(chapters, selected), { isRead: true })
                    }
                  >
                    {t('Mark previous as read')}
                  </button>
                  <button
                    type="button"
                    className={styles.button}
                    disabled={busy}
                    onClick={() => void update(selected, { isBookmarked: true })}
                  >
                    {t('Bookmark')}
                  </button>
                  <button
                    type="button"
                    className={styles.button}
                    disabled={busy}
                    onClick={() => setSelected([])}
                  >
                    {t('Clear selection')}
                  </button>
                </div>
              ) : null}
              {filtered.length ? (
                <WindowedList
                  items={filtered}
                  itemKey={(chapter) => String(chapter.id)}
                  label={t('Chapters')}
                  rowHeight={112}
                  render={chapterRow}
                />
              ) : (
                <CatalogEmpty
                  title={chapters.length ? t('No matching chapters') : t('No chapters available')}
                >
                  <p>
                    {chapters.length
                      ? t('Try another search or filter.')
                      : t(
                          'Refresh the chapter list or check whether the source still offers this title.',
                        )}
                  </p>
                </CatalogEmpty>
              )}
            </>
          ) : (
            <CatalogEmpty title={t('Manga unavailable')}>
              <p>
                {t('The manga may have been removed from this source. Use Retry to try again.')}
              </p>
            </CatalogEmpty>
          )}
          <CatalogHelp action="Open chapter" />
        </>
      )}
      <Dialog
        open={filterDialog && !reader}
        title={t('Chapter filters')}
        onClose={() => setFilterDialog(false)}
        footer={
          <button type="button" className={styles.button} onClick={() => setFilterDialog(false)}>
            {t('Done')}
          </button>
        }
      >
        <div className={styles.filterFields}>
          {(['unread', 'downloaded', 'bookmarked'] as const).map((key) => (
            <label className={styles.checkbox} key={key}>
              <input
                type="checkbox"
                checked={filters[key]}
                onChange={(event) => changeFilter(key, event.target.checked)}
              />
              {key[0]?.toUpperCase()}
              {key.slice(1)} {t('only')}
            </label>
          ))}
          <button
            type="button"
            className={styles.button}
            onClick={() => setFilters(initialFilters)}
          >
            {t('Reset chapter filters')}
          </button>
        </div>
      </Dialog>
      <Dialog
        open={downloadDialog && !reader}
        title={t('Download chapters')}
        onClose={() => setDownloadDialog(false)}
        footer={
          <button type="button" className={styles.button} onClick={() => setDownloadDialog(false)}>
            {t('Done')}
          </button>
        }
      >
        <div className={styles.filterFields}>
          <p className={styles.note}>
            {t(
              'Saved and queued chapters are skipped. Downloads are kept by your local service for offline reading.',
            )}
          </p>
          <button
            type="button"
            className={styles.button}
            disabled={!selected.length || !!activity.busy}
            onClick={() =>
              void enqueueDownloads(selected).then((ok) => {
                if (ok) setDownloadDialog(false);
              })
            }
          >
            {t('Download selection (')}
            {selected.length})
          </button>
          <label className={styles.checkbox}>
            {t('Next unread chapters')}{' '}
            <input
              type="number"
              aria-label={t('Next unread download count')}
              min={1}
              max={1000}
              value={nextCount}
              onChange={(e) =>
                setNextCount(Math.max(1, Math.min(1000, Number(e.target.value) || 1)))
              }
            />
          </label>
          <button
            type="button"
            className={styles.button}
            disabled={
              !!activity.busy ||
              !chapters.some((chapter) => !chapter.isRead && !chapter.isDownloaded)
            }
            onClick={() =>
              void enqueueDownloads(
                [...chapters]
                  .sort(chapterOrder)
                  .filter(
                    (chapter) =>
                      !chapter.isRead &&
                      !chapter.isDownloaded &&
                      !activity.queue.status.queue.some((item) => item.chapter.id === chapter.id),
                  )
                  .slice(0, nextCount)
                  .map((chapter) => chapter.id),
              ).then((ok) => {
                if (ok) setDownloadDialog(false);
              })
            }
          >
            {t('Download next')} {nextCount} {t('unread')}
          </button>
          <button
            type="button"
            className={styles.button}
            disabled={!!activity.busy || !chapters.some((chapter) => !chapter.isDownloaded)}
            onClick={() =>
              void enqueueDownloads(chapters.map((chapter) => chapter.id)).then((ok) => {
                if (ok) setDownloadDialog(false);
              })
            }
          >
            {t('Download all chapters')}
          </button>
          {activity.error ? (
            <p role="alert" className={styles.error}>
              {activity.error}
            </p>
          ) : null}
        </div>
      </Dialog>
      {categoryDialog && manga ? (
        <CategoryPicker
          title={t('Edit manga categories')}
          selected={manga.categories.nodes.map((category) => category.id)}
          onClose={() => setCategoryDialog(false)}
          onSave={async (ids) => {
            const api = await catalogApi();
            await api.assignCategories([id], ids);
            setManga(await api.manga(id));
            await reloadLibrary();
            notify(t('Categories saved.'));
          }}
        />
      ) : null}
      {membership.picker}
      {membership.notice}
      <Notice notice={notice} dismiss={dismiss} />
    </div>
  );
}
