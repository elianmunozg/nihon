import type {
  Chapter,
  LibrarySnapshot,
  MangaCard,
  MangaDetail,
  SourceEntry,
  BrowseSource,
} from '@nihon/api-client';
export const catalogSourceId = '912345678901234567';
export function mangaFixture(overrides: Partial<MangaCard> = {}): MangaCard {
  return {
    id: 101,
    title: 'Starlight Stories',
    initialized: true,
    thumbnailUrl: '/api/v1/manga/101/thumbnail',
    thumbnailUrlLastFetched: '1',
    inLibrary: false,
    inLibraryAt: '0',
    unreadCount: 3,
    downloadCount: 1,
    bookmarkCount: 1,
    status: 'ONGOING',
    chaptersLastFetchedAt: '100',
    lastReadChapter: null,
    latestUploadedChapter: { uploadDate: '100' },
    source: {
      id: catalogSourceId,
      displayName: 'Fixture source',
      lang: 'en',
      contentWarning: 'SAFE',
      meta: [],
    },
    categories: { nodes: [{ id: 0, name: 'Default' }] },
    ...overrides,
  };
}
export function chapterFixture(overrides: Partial<Chapter> = {}): Chapter {
  return {
    id: 1001,
    mangaId: 101,
    chapterNumber: 1,
    name: 'A beginning',
    uploadDate: '100',
    scanlator: 'Original test group',
    sourceOrder: 2,
    isRead: false,
    isBookmarked: false,
    isDownloaded: false,
    lastPageRead: 0,
    pageCount: 3,
    ...overrides,
  };
}
export function detailFixture(overrides: Partial<MangaDetail> = {}): MangaDetail {
  return {
    ...mangaFixture(),
    author: 'Nihon fixture writer',
    artist: 'Original generated test data',
    description: 'An original metadata fixture. No manga content is included.',
    genre: ['Adventure'],
    realUrl: null,
    chapters: {
      nodes: [
        chapterFixture({ isDownloaded: true }),
        chapterFixture({ id: 1002, chapterNumber: 2, name: 'Across the sky', sourceOrder: 1 }),
        chapterFixture({
          id: 1003,
          chapterNumber: 3,
          name: 'A place to return',
          sourceOrder: 0,
          isBookmarked: true,
        }),
      ],
    },
    ...overrides,
  };
}
export function snapshotFixture(): LibrarySnapshot {
  return {
    version: 1,
    mangas: [mangaFixture({ inLibrary: true, inLibraryAt: '500' })],
    categories: [{ id: 0, name: 'Default', order: 0, isDefaultCategory: true }],
  };
}
export function sourceFixture(): SourceEntry {
  return {
    id: catalogSourceId,
    name: 'Fixture source',
    displayName: 'Fixture source',
    lang: 'en',
    iconUrl: '/api/v1/extension/icon/org.nihon.fixture.english',
    contentWarning: 'SAFE',
    supportsLatest: true,
    isConfigurable: false,
    extension: { pkgName: 'org.nihon.fixture.english', name: 'Fixture English' },
    meta: [],
  };
}
export function browseSourceFixture(): BrowseSource {
  return {
    id: catalogSourceId,
    displayName: 'Fixture source',
    lang: 'en',
    supportsLatest: true,
    contentWarning: 'SAFE',
    meta: [],
    filters: [
      { __typename: 'TextFilter', name: 'Title contains', textDefault: '' },
      { __typename: 'SelectFilter', name: 'Genre', values: ['Any', 'Adventure'], selectDefault: 0 },
      { __typename: 'CheckBoxFilter', name: 'Color pages', checkBoxDefault: false },
      { __typename: 'TriStateFilter', name: 'Completed', triDefault: 'IGNORE' },
      {
        __typename: 'SortFilter',
        name: 'Source order',
        values: ['Name', 'Updated'],
        sortDefault: { index: 0, ascending: true },
      },
      {
        __typename: 'GroupFilter',
        name: 'Advanced',
        filters: [{ __typename: 'TextFilter', name: 'Author contains', textDefault: '' }],
      },
    ],
  };
}
