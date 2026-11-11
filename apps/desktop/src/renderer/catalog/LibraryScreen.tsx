import { t, useMessages } from '@nihon/ui';
import { useEffect, useRef, useState } from 'react';
import { filterLibrary, mangaError } from '@nihon/api-client';
import type { LibrarySort } from '@nihon/api-client';
import { Dialog, TabBar, VirtualGrid } from '@nihon/ui';
import { useAudioExperience } from '../audio/experience-context';
import { Notice } from '../extensions/common';
import { useNotice } from '../extensions/use-notice';
import { catalogApi, hydrateLibrary, reloadLibrary, useLibrarySnapshot } from './library-store';
import { defaultCategoryPreferences, useCatalogPreferences } from './preferences';
import { CategoryManager, CategoryPicker } from './CategoryDialogs';
import { CatalogEmpty, CatalogHelp, MangaCoverCard, SkeletonGrid } from './common';
import { MangaDetailScreen } from './MangaDetailScreen';
import { useMembership } from './use-membership';
import { useCatalogShortcuts } from './use-shortcuts';
import styles from './catalog.module.css';

export function LibraryScreen() {
  useMessages();
  const snapshot = useLibrarySnapshot();
  const preferences = useCatalogPreferences();
  const [category, setCategory] = useState('all');
  const [selectedManga, setSelectedManga] = useState<number | null>(null);
  const [revalidating, setRevalidating] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dialog, setDialog] = useState<'filters' | 'categories' | 'move' | null>(null);
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);
  const [revision, setRevision] = useState(0);
  const search = useRef<HTMLInputElement>(null);
  const { notify, notice, dismiss } = useNotice();
  const { play } = useAudioExperience();
  const membership = useMembership();
  useEffect(() => {
    if (selectedManga !== null) return;
    const controller = new AbortController();
    void hydrateLibrary()
      .then(async () => {
        if (controller.signal.aborted) return;
        setRevalidating(true);
        await reloadLibrary(controller.signal);
        if (!controller.signal.aborted) setError(null);
      })
      .catch((cause) => {
        if (!controller.signal.aborted) {
          setError(mangaError(cause));
          play('error');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setRevalidating(false);
      });
    return () => controller.abort();
  }, [selectedManga, revision, play]);
  const categories = [...(snapshot?.categories ?? [])].sort((a, b) => a.order - b.order);
  const visibleCategories = categories.filter(
    (value) =>
      !preferences.hideEmpty ||
      snapshot?.mangas.some((manga) => manga.categories.nodes.some((item) => item.id === value.id)),
  );
  const active =
    category === 'all' || visibleCategories.some((value) => String(value.id) === category)
      ? category
      : 'all';
  const global = preferences.categories.all ?? defaultCategoryPreferences;
  const prefs = preferences.categories[active] ?? {
    ...defaultCategoryPreferences,
    gridSize: global.gridSize,
    display: global.display,
  };
  const tabs = [
    { id: 'all', label: 'All' },
    ...visibleCategories.map((value) => ({
      id: String(value.id),
      label: value.name === 'All' ? 'All (category)' : value.name,
      translate: false,
    })),
  ];
  const items = filterLibrary(snapshot?.mangas ?? [], { ...prefs, category: active });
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
    () => setDialog('filters'),
  );
  function toggle(id: number) {
    setSelected((current) =>
      current.includes(id) ? current.filter((value) => value !== id) : [...current, id],
    );
  }
  async function bulk(action: 'read' | 'unread' | 'remove') {
    if (busy || !selected.length) return;
    setBusy(true);
    setError(null);
    try {
      const api = await catalogApi();
      if (action === 'remove') await api.setLibrary(selected, false);
      else {
        const chapters = [];
        for (const id of selected) chapters.push(...(await api.manga(id)).chapters.nodes);
        await api.chapters(
          chapters.map((chapter) => chapter.id),
          { isRead: action === 'read' },
        );
      }
      await reloadLibrary();
      setSelected([]);
      setSelecting(false);
      notify(
        action === 'remove' ? 'Selected titles removed from library.' : 'Chapter states saved.',
      );
    } catch (cause) {
      setError(mangaError(cause));
      notify(mangaError(cause), 'error');
    } finally {
      setBusy(false);
    }
  }
  if (selectedManga !== null)
    return (
      <MangaDetailScreen
        key={selectedManga}
        id={selectedManga}
        onBack={() => {
          setSelectedManga(null);
          requestAnimationFrame(() => search.current?.focus());
        }}
      />
    );
  return (
    <div className={styles.screen} aria-label={t('Library collection')}>
      <div className={styles.toolbar}>
        <TabBar
          tabs={tabs}
          value={active}
          onChange={(value) => {
            setCategory(value);
            setSelected([]);
          }}
          label={t('Library categories')}
        />
        <div className={styles.actions}>
          <button type="button" className={styles.button} onClick={() => setDialog('categories')}>
            {t('Manage categories')}
          </button>
          <button
            type="button"
            className={styles.button}
            disabled={revalidating || busy}
            onClick={() => setRevision((value) => value + 1)}
          >
            {revalidating ? t('Refreshing…') : t('Refresh library')}
          </button>
        </div>
      </div>
      <div className={styles.filters}>
        <input
          ref={search}
          type="search"
          aria-label={t('Search library')}
          value={prefs.search}
          placeholder={t('Search your library…')}
          onChange={(event) => preferences.updateCategory(active, { search: event.target.value })}
        />
        <select
          aria-label={t('Library sort')}
          value={prefs.sort}
          onChange={(event) =>
            preferences.updateCategory(active, { sort: event.target.value as LibrarySort })
          }
        >
          <option value="title">{t('Title')}</option>
          <option value="lastRead">{t('Last read')}</option>
          <option value="updated">{t('Last updated')}</option>
          <option value="unread">{t('Unread count')}</option>
          <option value="added">{t('Date added')}</option>
        </select>
        <button type="button" className={styles.button} onClick={() => setDialog('filters')}>
          {t('Library filters')}
        </button>
        <button
          type="button"
          className={styles.button}
          aria-pressed={selecting}
          onClick={() => {
            setSelecting((value) => !value);
            setSelected([]);
          }}
        >
          {selecting ? t('Finish selecting') : t('Select titles')}
        </button>
      </div>
      {error ? (
        <div className={styles.error} role="alert">
          {error}
          <button
            type="button"
            className={styles.button}
            onClick={() => setRevision((value) => value + 1)}
          >
            {t('Retry library')}
          </button>
        </div>
      ) : null}
      {snapshot && revalidating ? (
        <p className={styles.note} role="status">
          {t('Showing your saved library while checking for changes…')}
        </p>
      ) : null}
      {selecting ? (
        <div className={styles.selectionBar} role="toolbar" aria-label={t('Library actions')}>
          <span>
            {selected.length} {t('selected')}
          </span>
          <button
            type="button"
            className={styles.button}
            onClick={() => setSelected(items.map((item) => item.id))}
          >
            {t('Select all results')}
          </button>
          <button
            type="button"
            className={styles.button}
            disabled={!selected.length || busy}
            onClick={() => void bulk('read')}
          >
            {t('Mark read')}
          </button>
          <button
            type="button"
            className={styles.button}
            disabled={!selected.length || busy}
            onClick={() => void bulk('unread')}
          >
            {t('Mark unread')}
          </button>
          <button
            type="button"
            className={styles.button}
            disabled={!selected.length || busy}
            onClick={() => setDialog('move')}
          >
            {t('Move to category')}
          </button>
          <button
            type="button"
            className={`${styles.button} ${styles.danger}`}
            disabled={!selected.length || busy}
            onClick={() => void bulk('remove')}
          >
            {t('Remove from library')}
          </button>
        </div>
      ) : null}
      {!snapshot && revalidating ? (
        <SkeletonGrid />
      ) : items.length ? (
        <>
          <p className={styles.note}>
            {items.length} {t('titles ·')} {items.reduce((sum, item) => sum + item.unreadCount, 0)}{' '}
            {t('unread chapters')}
          </p>
          <VirtualGrid
            items={items}
            itemKey={(manga) => manga.id}
            label={t('Library titles')}
            size={prefs.gridSize}
            render={(manga) => (
              <MangaCoverCard
                manga={manga}
                display={prefs.display}
                selecting={selecting}
                selected={selected.includes(manga.id)}
                onSelect={() => toggle(manga.id)}
                onOpen={() => setSelectedManga(manga.id)}
                onMembership={() => membership.request(manga)}
              />
            )}
          />
        </>
      ) : (
        <CatalogEmpty
          title={
            snapshot?.mangas.length
              ? t('No titles match this view')
              : t('Your library starts with a story')
          }
        >
          <p>
            {snapshot?.mangas.length
              ? t('Try another category, search or filter.')
              : t('Open Browse, choose a source, and add a manga to your library.')}
          </p>
        </CatalogEmpty>
      )}
      <CatalogHelp action={selecting ? 'Select cover' : 'Open manga'} />
      <Dialog
        open={dialog === 'filters'}
        title={t('Library filters and layout')}
        onClose={() => setDialog(null)}
        footer={
          <button type="button" className={styles.button} onClick={() => setDialog(null)}>
            {t('Done')}
          </button>
        }
      >
        <div className={styles.filterFields}>
          {(['unread', 'started', 'completed', 'downloaded'] as const).map((key) => (
            <label key={key} className={styles.checkbox}>
              <input
                type="checkbox"
                checked={prefs[key]}
                onChange={(event) =>
                  preferences.updateCategory(active, { [key]: event.target.checked })
                }
              />
              {key[0]?.toUpperCase()}
              {key.slice(1)} {t('only')}
            </label>
          ))}
          <p className={styles.note}>
            {t('Completed means the source marks publication completed or finished.')}
          </p>
          <label>
            {t('Cover size')}
            <input
              aria-label={t('Library cover size')}
              type="range"
              min={100}
              max={260}
              step={20}
              value={prefs.gridSize}
              onChange={(event) =>
                preferences.updateCategory(active, { gridSize: Number(event.target.value) })
              }
            />
            <output>
              {prefs.gridSize}
              {t('px')}
            </output>
          </label>
          <label>
            {t('Display mode')}
            <select
              aria-label={t('Library display mode')}
              value={prefs.display}
              onChange={(event) =>
                preferences.updateCategory(active, {
                  display: event.target.value === 'cover' ? 'cover' : 'overlay',
                })
              }
            >
              <option value="overlay">{t('Title overlay')}</option>
              <option value="cover">{t('Cover only')}</option>
            </select>
          </label>
          <label className={styles.checkbox}>
            <input
              type="checkbox"
              checked={preferences.hideEmpty}
              onChange={(event) => preferences.setHideEmpty(event.target.checked)}
            />
            {t('Hide empty categories')}
          </label>
          <button
            type="button"
            className={styles.button}
            onClick={() =>
              preferences.updateCategory(active, {
                ...defaultCategoryPreferences,
                gridSize: prefs.gridSize,
                display: prefs.display,
              })
            }
          >
            {t('Reset filters')}
          </button>
        </div>
      </Dialog>
      {dialog === 'categories' ? <CategoryManager onClose={() => setDialog(null)} /> : null}
      {dialog === 'move' ? (
        <CategoryPicker
          title={t('Move selected manga')}
          onClose={() => setDialog(null)}
          onSave={async (ids) => {
            await (await catalogApi()).assignCategories(selected, ids);
            await reloadLibrary();
            setSelected([]);
            setSelecting(false);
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
