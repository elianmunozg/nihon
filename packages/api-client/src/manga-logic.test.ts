import { describe, expect, it } from 'vitest';
import {
  chapterFixture,
  mangaFixture,
  snapshotFixture,
} from '../../../tests/support/catalog-fixtures';
import {
  timestampMilliseconds,
  emptyPage,
  filterChapters,
  filterLibrary,
  pageReducer,
  previousChapterIds,
  resumeChapter,
} from './manga-logic';
import type { LibraryFilters } from './manga-logic';
import { parseLibrarySnapshot } from './library-cache';
const filters: LibraryFilters = {
  category: 'all',
  search: '',
  sort: 'title',
  unread: false,
  started: false,
  completed: false,
  downloaded: false,
};
describe('library and chapter views', () => {
  it('normalizes millisecond source dates and second-based server activity dates', () => {
    expect(timestampMilliseconds('1136098800000')).toBe(1136098800000);
    expect(timestampMilliseconds('1136098800')).toBe(1136098800000);
    expect(timestampMilliseconds('invalid')).toBe(0);
  });
  it('combines category, search and all library filters without mutating the snapshot', () => {
    const a = mangaFixture({
      inLibrary: true,
      categories: { nodes: [{ id: 1, name: 'Journeys' }] },
      status: 'COMPLETED',
      lastReadChapter: { lastReadAt: '10', lastPageRead: 1 },
    });
    const b = mangaFixture({
      id: 102,
      title: 'Unstarted',
      inLibrary: true,
      unreadCount: 0,
      downloadCount: 0,
    });
    const entries = [b, a];
    expect(
      filterLibrary(entries, {
        ...filters,
        category: '1',
        search: 'STAR',
        unread: true,
        started: true,
        completed: true,
        downloaded: true,
      }),
    ).toEqual([a]);
    expect(entries).toEqual([b, a]);
    expect(filterLibrary(entries, { ...filters, category: 'missing' })).toEqual([]);
  });
  it('sorts by title, last read, upload date, unread count and date added', () => {
    const a = mangaFixture({
      inLibrary: true,
      title: 'Alpha',
      inLibraryAt: '20',
      unreadCount: 2,
      lastReadChapter: { lastReadAt: '40', lastPageRead: 1 },
      latestUploadedChapter: { uploadDate: '60' },
    });
    const b = mangaFixture({
      id: 102,
      inLibrary: true,
      title: 'Beta',
      inLibraryAt: '30',
      unreadCount: 4,
      lastReadChapter: { lastReadAt: '10', lastPageRead: 1 },
      latestUploadedChapter: { uploadDate: '50' },
    });
    for (const [sort, first] of [
      ['title', 101],
      ['lastRead', 101],
      ['updated', 101],
      ['unread', 102],
      ['added', 102],
    ] as const)
      expect(filterLibrary([b, a], { ...filters, sort })[0]?.id).toBe(first);
  });
  it('filters chapters and orders previous chapters independently of the displayed sort', () => {
    const entries = [
      chapterFixture({ id: 3, chapterNumber: 3, name: 'Last', sourceOrder: 0, isBookmarked: true }),
      chapterFixture({ id: 1, isRead: true }),
      chapterFixture({
        id: 2,
        chapterNumber: 2,
        name: 'Middle',
        isDownloaded: true,
        isBookmarked: true,
      }),
    ];
    expect(
      filterChapters(entries, {
        search: 'middle',
        unread: true,
        downloaded: true,
        bookmarked: true,
        descending: true,
      }).map((chapter) => chapter.id),
    ).toEqual([2]);
    expect(previousChapterIds(entries, [3])).toEqual([1, 2]);
    expect(previousChapterIds(entries, [3, 2])).toEqual([1]);
    expect(resumeChapter(entries)?.id).toBe(2);
    expect(resumeChapter([chapterFixture({ lastPageRead: 2 })])?.lastPageRead).toBe(2);
  });
  it('rejects broken cached snapshots while accepting the generated card contract', () => {
    expect(parseLibrarySnapshot(snapshotFixture())).toEqual(snapshotFixture());
    expect(
      parseLibrarySnapshot({ ...snapshotFixture(), mangas: [{ id: 101, title: 'Incomplete' }] }),
    ).toBeNull();
    expect(parseLibrarySnapshot({ ...snapshotFixture(), version: 99 })).toBeNull();
  });
});
describe('source pagination', () => {
  it('ignores outdated requests, prevents out-of-order appends and deduplicates overlapping pages', () => {
    let state = pageReducer(emptyPage<{ id: number }>(), { type: 'reset', key: 'new' });
    state = pageReducer(state, {
      type: 'page',
      key: 'old',
      page: 1,
      items: [{ id: 9 }],
      hasNext: false,
    });
    expect(state.items).toEqual([]);
    state = pageReducer(state, {
      type: 'page',
      key: 'new',
      page: 2,
      items: [{ id: 9 }],
      hasNext: false,
    });
    expect(state.items).toEqual([]);
    state = pageReducer(state, {
      type: 'page',
      key: 'new',
      page: 1,
      items: [{ id: 1 }, { id: 2 }],
      hasNext: true,
    });
    state = pageReducer(state, {
      type: 'page',
      key: 'new',
      page: 2,
      items: [{ id: 2 }, { id: 3 }],
      hasNext: false,
    });
    expect(state.items).toEqual([{ id: 1 }, { id: 2 }, { id: 3 }]);
    expect(state.hasNext).toBe(false);
  });
  it('keeps prior results after a page error so retry requests the same next page', () => {
    const state = pageReducer(
      { ...emptyPage<{ id: number }>('key'), items: [{ id: 1 }], page: 1 },
      { type: 'error', key: 'key', error: 'Offline' },
    );
    expect(state.page).toBe(1);
    expect(state.items).toHaveLength(1);
    expect(state.loading).toBe(false);
  });
});
