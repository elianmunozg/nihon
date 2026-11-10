import type { MangaCard, Chapter } from './manga-client';

export type LibrarySort = 'title' | 'lastRead' | 'updated' | 'unread' | 'added';
export interface LibraryFilters {
  category: string;
  search: string;
  sort: LibrarySort;
  unread: boolean;
  started: boolean;
  completed: boolean;
  downloaded: boolean;
}
const compare = new Intl.Collator('en', { numeric: true, sensitivity: 'base' }).compare;
export function timestampMilliseconds(value: string | null | undefined): number {
  const raw = Number(value ?? 0);
  if (!Number.isFinite(raw)) return 0;
  // Extension upload dates are milliseconds; Suwayomi activity dates use seconds.
  return Math.abs(raw) > 10_000_000_000 ? raw : raw * 1000;
}
const timestamp = timestampMilliseconds;
export function filterLibrary(items: readonly MangaCard[], filters: LibraryFilters): MangaCard[] {
  const search = filters.search.trim().toLocaleLowerCase('en');
  return items
    .filter(
      (item) =>
        item.inLibrary &&
        (filters.category === 'all' ||
          item.categories.nodes.some((category) => String(category.id) === filters.category)) &&
        (!search ||
          `${item.title} ${item.source?.displayName ?? ''}`
            .toLocaleLowerCase('en')
            .includes(search)) &&
        (!filters.unread || item.unreadCount > 0) &&
        (!filters.started || item.lastReadChapter !== null) &&
        (!filters.completed || ['COMPLETED', 'PUBLISHING_FINISHED'].includes(item.status)) &&
        (!filters.downloaded || item.downloadCount > 0),
    )
    .sort((left, right) => {
      const value = (item: MangaCard) =>
        filters.sort === 'lastRead'
          ? timestamp(item.lastReadChapter?.lastReadAt)
          : filters.sort === 'updated'
            ? timestamp(item.latestUploadedChapter?.uploadDate ?? item.chaptersLastFetchedAt)
            : filters.sort === 'unread'
              ? item.unreadCount
              : timestamp(item.inLibraryAt);
      return (
        (filters.sort === 'title' ? 0 : value(right) - value(left)) ||
        compare(left.title, right.title) ||
        left.id - right.id
      );
    });
}
export interface ChapterFilters {
  search: string;
  unread: boolean;
  downloaded: boolean;
  bookmarked: boolean;
  descending: boolean;
}
export function chapterOrder(left: Chapter, right: Chapter): number {
  return (
    left.chapterNumber - right.chapterNumber ||
    right.sourceOrder - left.sourceOrder ||
    left.id - right.id
  );
}
export function filterChapters(items: readonly Chapter[], filters: ChapterFilters): Chapter[] {
  const search = filters.search.trim().toLocaleLowerCase('en');
  return items
    .filter(
      (item) =>
        (!filters.unread || !item.isRead) &&
        (!filters.downloaded || item.isDownloaded) &&
        (!filters.bookmarked || item.isBookmarked) &&
        (!search ||
          `${item.name} ${item.chapterNumber} ${item.scanlator ?? ''}`
            .toLocaleLowerCase('en')
            .includes(search)),
    )
    .sort((a, b) => chapterOrder(a, b) * (filters.descending ? -1 : 1));
}
export function previousChapterIds(
  items: readonly Chapter[],
  selected: readonly number[],
): number[] {
  const sorted = [...items].sort(chapterOrder);
  const index = sorted.findIndex((chapter) => selected.includes(chapter.id));
  return index < 0 ? [] : sorted.slice(0, index).map((chapter) => chapter.id);
}
export function resumeChapter(items: readonly Chapter[]): Chapter | undefined {
  const sorted = [...items].sort(chapterOrder);
  return (
    sorted.find((chapter) => !chapter.isRead && chapter.lastPageRead > 0) ??
    sorted.find((chapter) => !chapter.isRead) ??
    sorted[0]
  );
}
export interface PageState<T> {
  key: string;
  items: T[];
  page: number;
  hasNext: boolean;
  loading: boolean;
  error: string | null;
}
export type PageAction<T> =
  | { type: 'ready'; key: string }
  | { type: 'reset'; key: string }
  | { type: 'loading'; key: string }
  | { type: 'error'; key: string; error: string }
  | { type: 'patch'; key: string; id: number; patch: Partial<T> }
  | { type: 'page'; key: string; page: number; items: T[]; hasNext: boolean };
export function emptyPage<T>(key = ''): PageState<T> {
  return { key, items: [], page: 0, hasNext: true, loading: false, error: null };
}
export function pageReducer<T extends { id: number }>(
  state: PageState<T>,
  action: PageAction<T>,
): PageState<T> {
  if (action.type === 'reset') return { ...emptyPage<T>(action.key), loading: true };
  if (action.key !== state.key) return state;
  if (action.type === 'loading') return { ...state, loading: true, error: null };
  if (action.type === 'ready') return { ...state, loading: false };
  if (action.type === 'error') return { ...state, loading: false, error: action.error };
  if (action.type === 'patch')
    return {
      ...state,
      items: state.items.map((item) =>
        item.id === action.id ? { ...item, ...action.patch } : item,
      ),
    };
  if (action.page !== state.page + 1) return state;
  const unique = new Map(state.items.map((item) => [item.id, item]));
  for (const item of action.items) unique.set(item.id, item);
  return {
    key: state.key,
    page: action.page,
    hasNext: action.hasNext,
    items: [...unique.values()],
    loading: false,
    error: null,
  };
}
