import { t, useMessages } from '@nihon/ui';
import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { emptyPage, mangaError, pageReducer } from '@nihon/api-client';
import type {
  BrowseSource,
  FetchSourceMangaType,
  FilterChangeInput,
  MangaApi,
  MangaCard,
  SourceEntry,
} from '@nihon/api-client';
import { Dialog, TabBar, VirtualGrid, useFocusNavigation } from '@nihon/ui';
import { useAudioExperience } from '../audio/experience-context';
import { CatalogEmpty, CatalogHelp, MangaCoverCard, SkeletonGrid } from './common';
import { catalogApi } from './library-store';
import { SourceFilterFields } from './FilterPanel';
import { filterChanges } from './filter-values';
import type { FilterValues } from './filter-values';
import { useCatalogPreferences } from './preferences';
import { useMembership } from './use-membership';
import { MangaDetailScreen } from './MangaDetailScreen';
import { useCatalogShortcuts } from './use-shortcuts';
import styles from './catalog.module.css';

interface BrowseRequest {
  key: string;
  controller: AbortController;
  api: MangaApi;
  inflight: boolean;
}
export function BrowseScreen({ source, onBack }: { source: SourceEntry; onBack(): void }) {
  useMessages();
  const [config, setConfig] = useState<BrowseSource | null>(null);
  const [configError, setConfigError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  const [configRetry, setConfigRetry] = useState(0);
  const [mode, setMode] = useState<FetchSourceMangaType>('POPULAR');
  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');
  const [filterDialog, setFilterDialog] = useState(false);
  const [draft, setDraft] = useState<FilterValues>({});
  const [applied, setApplied] = useState<FilterChangeInput[]>([]);
  const [unsupported, setUnsupported] = useState<FetchSourceMangaType[]>([]);
  const [selectedManga, setSelectedManga] = useState<number | null>(null);
  const [page, dispatch] = useReducer(pageReducer<MangaCard>, emptyPage<MangaCard>());
  const request = useRef<BrowseRequest | null>(null);
  const search = useRef<HTMLInputElement>(null);
  const backButton = useRef<HTMLButtonElement>(null);
  const savedPage = useRef(page);
  useEffect(() => {
    savedPage.current = page;
  }, [page]);
  useEffect(() => {
    backButton.current?.focus();
  }, []);
  const { hideNsfw } = useCatalogPreferences();
  const { play } = useAudioExperience();
  const { registerBackHandler, back } = useFocusNavigation();
  useEffect(() => {
    if (configError || page.error) play('error');
  }, [configError, page.error, play]);
  const key = JSON.stringify([source.id, mode, mode === 'SEARCH' ? debounced : '', applied, retry]);
  const membershipChanged = useCallback(
    (id: number, inLibrary: boolean) => {
      dispatch({ type: 'patch', key, id, patch: { inLibrary } });
    },
    [key],
  );
  const membership = useMembership(membershipChanged);
  useEffect(() => {
    const controller = new AbortController();
    void catalogApi()
      .then((api) => api.source(source.id, controller.signal))
      .then((value) => {
        if (!controller.signal.aborted) {
          setConfig(value);
          setConfigError(null);
        }
      })
      .catch((cause) => {
        if (!controller.signal.aborted) setConfigError(mangaError(cause));
      });
    return () => controller.abort();
  }, [source.id, configRetry]);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(query.trim()), 350);
    return () => clearTimeout(timer);
  }, [query]);
  useEffect(
    () =>
      registerBackHandler(() => {
        onBack();
        return true;
      }, 5),
    [registerBackHandler, onBack],
  );
  const hidden = hideNsfw && (config?.contentWarning ?? source.contentWarning) !== 'SAFE';
  const disabled =
    (config?.meta ?? source.meta).find((meta) => meta.key === 'nihon.enabled')?.value === 'false';
  useEffect(() => {
    if (!config || hidden || disabled || selectedManga !== null || unsupported.includes(mode))
      return;
    if (mode === 'SEARCH' && query.trim() !== debounced) return;
    const controller = new AbortController();
    let active: BrowseRequest | null = null;
    void catalogApi()
      .then(async (api) => {
        if (controller.signal.aborted) return;
        const cached = savedPage.current;
        active = { key, controller, api, inflight: cached.key !== key || cached.page === 0 };
        request.current = active;
        if (!active.inflight) {
          dispatch({ type: 'ready', key });
          return;
        }
        dispatch({ type: 'reset', key });
        const result = await api.browse(
          {
            source: source.id,
            type: mode,
            page: 1,
            query: mode === 'SEARCH' ? debounced : '',
            filters: applied,
          },
          controller.signal,
        );
        if (!controller.signal.aborted)
          dispatch({
            type: 'page',
            key,
            page: 1,
            items: result.mangas,
            hasNext: result.hasNextPage,
          });
      })
      .catch((cause) => {
        if (controller.signal.aborted) return;
        const message = mangaError(cause);
        dispatch({ type: 'error', key, error: message });
        if (
          /UnsupportedOperationException|not supported|does not support|not implemented/i.test(
            message,
          )
        )
          setUnsupported((current) => [...new Set([...current, mode])]);
      })
      .finally(() => {
        if (active) active.inflight = false;
      });
    return () => controller.abort();
  }, [
    config,
    hidden,
    disabled,
    selectedManga,
    key,
    source.id,
    mode,
    debounced,
    query,
    applied,
    unsupported,
  ]);
  async function loadMore() {
    const current = request.current;
    if (
      !current ||
      current.key !== page.key ||
      current.inflight ||
      current.controller.signal.aborted ||
      !page.hasNext
    )
      return;
    current.inflight = true;
    dispatch({ type: 'loading', key: current.key });
    try {
      const result = await current.api.browse(
        {
          source: source.id,
          type: mode,
          page: page.page + 1,
          query: mode === 'SEARCH' ? debounced : '',
          filters: applied,
        },
        current.controller.signal,
      );
      if (!current.controller.signal.aborted)
        dispatch({
          type: 'page',
          key: current.key,
          page: page.page + 1,
          items: result.mangas,
          hasNext: result.hasNextPage,
        });
    } catch (cause) {
      if (!current.controller.signal.aborted)
        dispatch({ type: 'error', key: current.key, error: mangaError(cause) });
    } finally {
      current.inflight = false;
    }
  }
  const items = useMemo(
    () =>
      page.items.filter(
        (item) => !hideNsfw || (item.source?.contentWarning ?? config?.contentWarning) === 'SAFE',
      ),
    [page.items, hideNsfw, config],
  );
  useCatalogShortcuts(
    selectedManga === null,
    () => {
      const id = Number(
        document.activeElement?.closest<HTMLElement>('[data-manga-id]')?.dataset.mangaId,
      );
      const manga = items.find((item) => item.id === id);
      if (!manga) return false;
      membership.request(manga);
      return true;
    },
    () => setFilterDialog(true),
  );
  if (selectedManga !== null)
    return (
      <MangaDetailScreen
        key={selectedManga}
        id={selectedManga}
        onBack={() => {
          const closedId = selectedManga;
          setSelectedManga(null);
          requestAnimationFrame(() => search.current?.focus());
          void catalogApi()
            .then((api) => api.manga(closedId))
            .then((value) => dispatch({ type: 'patch', key, id: closedId, patch: value }))
            .catch(() => {});
        }}
      />
    );
  const tabs = (
    [
      { id: 'POPULAR', label: 'Popular' },
      ...(config?.supportsLatest ? [{ id: 'LATEST', label: 'Latest' }] : []),
      { id: 'SEARCH', label: 'Search' },
    ] as Array<{ id: FetchSourceMangaType; label: string }>
  ).filter((tab) => !unsupported.includes(tab.id));
  return (
    <div
      className={styles.screen}
      aria-label={t('Browse {{value1}}', { value1: source.displayName })}
    >
      <div className={styles.toolbar}>
        <button
          ref={backButton}
          type="button"
          data-no-confirm-sound
          className={styles.button}
          onClick={() => back()}
        >
          {t('Back to sources')}
        </button>
        <h2 className={styles.sectionTitle}>{source.displayName}</h2>
        <button
          type="button"
          className={styles.button}
          disabled={page.loading}
          onClick={() => setRetry((value) => value + 1)}
        >
          {t('Refresh titles')}
        </button>
      </div>
      {hidden ? (
        <CatalogEmpty title={t('Source hidden by content filter')}>
          <p>{t('Settings → Library & Browse can show NSFW sources and content.')}</p>
        </CatalogEmpty>
      ) : disabled ? (
        <CatalogEmpty title={t('Source is disabled')}>
          <p>{t('Enable this source in Sources before browsing it.')}</p>
        </CatalogEmpty>
      ) : (
        <>
          <TabBar tabs={tabs} value={mode} onChange={setMode} label={t('Browse modes')} />
          {unsupported.includes(mode) ? (
            <p className={styles.error} role="alert">
              {t('This source does not support')} {mode.toLowerCase()}
              {t('. Choose another available mode.')}
            </p>
          ) : null}
          <div className={styles.filters}>
            <input
              ref={search}
              type="search"
              aria-label={t('Search source')}
              placeholder={t('Search this source…')}
              value={query}
              disabled={unsupported.includes('SEARCH')}
              onChange={(event) => {
                setQuery(event.target.value);
                setMode('SEARCH');
              }}
            />
            <button
              type="button"
              className={styles.button}
              disabled={!config || unsupported.includes('SEARCH')}
              onClick={() => setFilterDialog(true)}
            >
              {t('Source filters')}
            </button>
          </div>
          {configError ? (
            <div className={styles.error} role="alert">
              {configError}
              <button
                type="button"
                className={styles.button}
                onClick={() => setConfigRetry((value) => value + 1)}
              >
                {t('Retry source')}
              </button>
            </div>
          ) : null}
          {page.error ? (
            <div className={styles.error} role="alert">
              {page.error}
              <button type="button" className={styles.button} onClick={() => void loadMore()}>
                {t('Retry results')}
              </button>
            </div>
          ) : null}
          {!config || (page.loading && !items.length) ? (
            <SkeletonGrid />
          ) : items.length ? (
            <VirtualGrid
              items={items}
              itemKey={(manga) => manga.id}
              label={t('Source titles')}
              onEndReached={() => {
                if (!page.loading && !page.error) void loadMore();
              }}
              render={(manga) => (
                <MangaCoverCard
                  manga={manga}
                  onOpen={() => setSelectedManga(manga.id)}
                  onMembership={() => membership.request(manga)}
                />
              )}
            />
          ) : !page.error && !unsupported.includes(mode) ? (
            <CatalogEmpty title={t('No titles found')}>
              <p>{t('Try another search or reset the source filters.')}</p>
            </CatalogEmpty>
          ) : null}
          {page.hasNext && items.length ? (
            <button
              type="button"
              className={styles.button}
              disabled={page.loading}
              onClick={() => void loadMore()}
            >
              {page.loading ? t('Loading more…') : t('Load more titles')}
            </button>
          ) : null}
          <p className={styles.note}>
            {items.length} {t('titles loaded')}
            {page.hasNext ? t(' · More pages available') : ''}
          </p>
          <CatalogHelp action="Open manga" />
        </>
      )}
      <Dialog
        open={filterDialog}
        title={t('Source filters')}
        onClose={() => setFilterDialog(false)}
        footer={
          <>
            <button
              type="button"
              className={styles.button}
              onClick={() => {
                setDraft({});
                setApplied([]);
                setMode('SEARCH');
                setFilterDialog(false);
              }}
            >
              {t('Reset filters')}
            </button>
            <button
              type="button"
              className={`${styles.button} ${styles.primary}`}
              onClick={() => {
                setApplied(filterChanges(config?.filters ?? [], draft));
                setMode('SEARCH');
                setFilterDialog(false);
              }}
            >
              {t('Apply filters')}
            </button>
          </>
        }
      >
        {config?.filters.length ? (
          <SourceFilterFields definitions={config.filters} values={draft} onChange={setDraft} />
        ) : (
          <p className={styles.note}>{t('This source provides no search filters.')}</p>
        )}
      </Dialog>
      {membership.picker}
      {membership.notice}
    </div>
  );
}
