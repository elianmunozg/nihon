/** Internal type. DO NOT USE DIRECTLY. */
type Exact<T extends { [key: string]: unknown }> = { [K in keyof T]: T[K] };
/** Internal type. DO NOT USE DIRECTLY. */
export type Incremental<T> =
  T | { [P in keyof T]?: P extends ' $fragmentName' | '__typename' ? T[P] : never };
import type { TypedDocumentNode as DocumentNode } from '@graphql-typed-document-node/core';
export type AuthMode = 'BASIC_AUTH' | 'NONE' | 'SIMPLE_LOGIN' | 'UI_LOGIN';

export type BackupRestoreState =
  | 'FAILURE'
  | 'IDLE'
  | 'RESTORING_CATEGORIES'
  | 'RESTORING_MANGA'
  | 'RESTORING_META'
  | 'RESTORING_SETTINGS'
  | 'SUCCESS';

export type BooleanFilterInput = {
  distinctFrom?: boolean | null | undefined;
  distinctFromAll?: Array<boolean> | null | undefined;
  distinctFromAny?: Array<boolean> | null | undefined;
  equalTo?: boolean | null | undefined;
  greaterThan?: boolean | null | undefined;
  greaterThanOrEqualTo?: boolean | null | undefined;
  in?: Array<boolean> | null | undefined;
  isNull?: boolean | null | undefined;
  lessThan?: boolean | null | undefined;
  lessThanOrEqualTo?: boolean | null | undefined;
  notDistinctFrom?: boolean | null | undefined;
  notEqualTo?: boolean | null | undefined;
  notEqualToAll?: Array<boolean> | null | undefined;
  notEqualToAny?: Array<boolean> | null | undefined;
  notIn?: Array<boolean> | null | undefined;
};

export type CbzMediaType = 'COMPATIBLE' | 'LEGACY' | 'MODERN';

export type ChapterFilterInput = {
  and?: Array<ChapterFilterInput> | null | undefined;
  chapterNumber?: DoubleFilterInput | null | undefined;
  fetchedAt?: LongFilterInput | null | undefined;
  id?: IntFilterInput | null | undefined;
  inLibrary?: BooleanFilterInput | null | undefined;
  isBookmarked?: BooleanFilterInput | null | undefined;
  isDownloaded?: BooleanFilterInput | null | undefined;
  isRead?: BooleanFilterInput | null | undefined;
  lastPageRead?: IntFilterInput | null | undefined;
  lastReadAt?: LongFilterInput | null | undefined;
  mangaId?: IntFilterInput | null | undefined;
  name?: StringFilterInput | null | undefined;
  not?: ChapterFilterInput | null | undefined;
  or?: Array<ChapterFilterInput> | null | undefined;
  pageCount?: IntFilterInput | null | undefined;
  realUrl?: StringFilterInput | null | undefined;
  scanlator?: StringFilterInput | null | undefined;
  sourceOrder?: IntFilterInput | null | undefined;
  uploadDate?: LongFilterInput | null | undefined;
  url?: StringFilterInput | null | undefined;
};

export type ChapterOrderBy =
  'CHAPTER_NUMBER' | 'FETCHED_AT' | 'ID' | 'LAST_READ_AT' | 'NAME' | 'SOURCE_ORDER' | 'UPLOAD_DATE';

export type ChapterOrderInput = {
  by: ChapterOrderBy;
  byType?: SortOrder | null | undefined;
};

export type ContentWarning = 'MIXED' | 'NSFW' | 'SAFE';

export type CreateCategoryInput = {
  clientMutationId?: string | null | undefined;
  default?: boolean | null | undefined;
  includeInDownload?: IncludeOrExclude | null | undefined;
  includeInUpdate?: IncludeOrExclude | null | undefined;
  name: string;
  order?: number | null | undefined;
};

export type DatabaseType = 'H2' | 'POSTGRESQL';

export type DeleteChapterMetasInput = {
  clientMutationId?: string | null | undefined;
  items: Array<DeleteChapterMetasItemInput>;
};

export type DeleteChapterMetasItemInput = {
  chapterIds: Array<number>;
  keys?: Array<string> | null | undefined;
  prefixes?: Array<string> | null | undefined;
};

export type DoubleFilterInput = {
  distinctFrom?: number | null | undefined;
  distinctFromAll?: Array<number> | null | undefined;
  distinctFromAny?: Array<number> | null | undefined;
  equalTo?: number | null | undefined;
  greaterThan?: number | null | undefined;
  greaterThanOrEqualTo?: number | null | undefined;
  in?: Array<number> | null | undefined;
  isNull?: boolean | null | undefined;
  lessThan?: number | null | undefined;
  lessThanOrEqualTo?: number | null | undefined;
  notDistinctFrom?: number | null | undefined;
  notEqualTo?: number | null | undefined;
  notEqualToAll?: Array<number> | null | undefined;
  notEqualToAny?: Array<number> | null | undefined;
  notIn?: Array<number> | null | undefined;
};

export type DownloadState = 'DOWNLOADING' | 'ERROR' | 'FINISHED' | 'QUEUED';

export type DownloaderState = 'STARTED' | 'STOPPED';

export type FetchChapterPagesInput = {
  chapterId: number;
  clientMutationId?: string | null | undefined;
  format?: string | null | undefined;
};

export type FetchMangaAndChaptersInput = {
  clientMutationId?: string | null | undefined;
  fetchChapters: boolean;
  fetchManga: boolean;
  id: number;
};

export type FetchSourceMangaInput = {
  clientMutationId?: string | null | undefined;
  filters?: Array<FilterChangeInput> | null | undefined;
  page: number;
  query?: string | null | undefined;
  source: string;
  type: FetchSourceMangaType;
};

export type FetchSourceMangaType = 'LATEST' | 'POPULAR' | 'SEARCH';

export type FilterChangeInput = {
  checkBoxState?: boolean | null | undefined;
  groupChange?: FilterChangeInput | null | undefined;
  position: number;
  selectState?: number | null | undefined;
  sortState?: SortSelectionInput | null | undefined;
  textState?: string | null | undefined;
  triState?: TriState | null | undefined;
};

export type IncludeOrExclude = 'EXCLUDE' | 'INCLUDE' | 'UNSET';

export type IntFilterInput = {
  distinctFrom?: number | null | undefined;
  distinctFromAll?: Array<number> | null | undefined;
  distinctFromAny?: Array<number> | null | undefined;
  equalTo?: number | null | undefined;
  greaterThan?: number | null | undefined;
  greaterThanOrEqualTo?: number | null | undefined;
  in?: Array<number> | null | undefined;
  isNull?: boolean | null | undefined;
  lessThan?: number | null | undefined;
  lessThanOrEqualTo?: number | null | undefined;
  notDistinctFrom?: number | null | undefined;
  notEqualTo?: number | null | undefined;
  notEqualToAll?: Array<number> | null | undefined;
  notEqualToAny?: Array<number> | null | undefined;
  notIn?: Array<number> | null | undefined;
};

export type KoreaderSyncChecksumMethod = 'BINARY' | 'FILENAME';

export type KoreaderSyncConflictStrategy = 'DISABLED' | 'KEEP_LOCAL' | 'KEEP_REMOTE' | 'PROMPT';

export type LongFilterInput = {
  distinctFrom?: string | null | undefined;
  distinctFromAll?: Array<string> | null | undefined;
  distinctFromAny?: Array<string> | null | undefined;
  equalTo?: string | null | undefined;
  greaterThan?: string | null | undefined;
  greaterThanOrEqualTo?: string | null | undefined;
  in?: Array<string> | null | undefined;
  isNull?: boolean | null | undefined;
  lessThan?: string | null | undefined;
  lessThanOrEqualTo?: string | null | undefined;
  notDistinctFrom?: string | null | undefined;
  notEqualTo?: string | null | undefined;
  notEqualToAll?: Array<string> | null | undefined;
  notEqualToAny?: Array<string> | null | undefined;
  notIn?: Array<string> | null | undefined;
};

export type MangaStatus =
  | 'CANCELLED'
  | 'COMPLETED'
  | 'LICENSED'
  | 'ONGOING'
  | 'ON_HIATUS'
  | 'PUBLISHING_FINISHED'
  | 'UNKNOWN';

export type MetaInput = {
  key: string;
  value: string;
};

export type PartialBackupFlagsInput = {
  includeCategories?: boolean | null | undefined;
  includeChapters?: boolean | null | undefined;
  includeClientData?: boolean | null | undefined;
  includeHistory?: boolean | null | undefined;
  includeManga?: boolean | null | undefined;
  includeServerSettings?: boolean | null | undefined;
  includeTracking?: boolean | null | undefined;
};

export type PartialSettingsTypeInput = {
  authMode?: AuthMode | null | undefined;
  authPassword?: string | null | undefined;
  authUsername?: string | null | undefined;
  autoBackupIncludeCategories?: boolean | null | undefined;
  autoBackupIncludeChapters?: boolean | null | undefined;
  autoBackupIncludeClientData?: boolean | null | undefined;
  autoBackupIncludeHistory?: boolean | null | undefined;
  autoBackupIncludeManga?: boolean | null | undefined;
  autoBackupIncludeServerSettings?: boolean | null | undefined;
  autoBackupIncludeTracking?: boolean | null | undefined;
  autoDownloadIgnoreReUploads?: boolean | null | undefined;
  autoDownloadNewChapters?: boolean | null | undefined;
  autoDownloadNewChaptersLimit?: number | null | undefined;
  backupInterval?: number | null | undefined;
  backupPath?: string | null | undefined;
  backupTTL?: number | null | undefined;
  backupTime?: string | null | undefined;
  databasePassword?: string | null | undefined;
  databaseType?: DatabaseType | null | undefined;
  databaseUrl?: string | null | undefined;
  databaseUsername?: string | null | undefined;
  debugLogsEnabled?: boolean | null | undefined;
  downloadAsCbz?: boolean | null | undefined;
  downloadConversions?: Array<SettingsDownloadConversionTypeInput> | null | undefined;
  downloadsPath?: string | null | undefined;
  electronPath?: string | null | undefined;
  excludeCompleted?: boolean | null | undefined;
  excludeEntryWithUnreadChapters?: boolean | null | undefined;
  excludeNotStarted?: boolean | null | undefined;
  excludeUnreadChapters?: boolean | null | undefined;
  flareSolverrAsResponseFallback?: boolean | null | undefined;
  flareSolverrEnabled?: boolean | null | undefined;
  flareSolverrSessionName?: string | null | undefined;
  flareSolverrSessionTtl?: number | null | undefined;
  flareSolverrTimeout?: number | null | undefined;
  flareSolverrUrl?: string | null | undefined;
  globalUpdateInterval?: number | null | undefined;
  initialOpenInBrowserEnabled?: boolean | null | undefined;
  ip?: string | null | undefined;
  jwtAudience?: string | null | undefined;
  jwtRefreshExpiry?: string | null | undefined;
  jwtTokenExpiry?: string | null | undefined;
  kcefEnabled?: boolean | null | undefined;
  koreaderSyncChecksumMethod?: KoreaderSyncChecksumMethod | null | undefined;
  koreaderSyncPercentageTolerance?: number | null | undefined;
  koreaderSyncStrategyBackward?: KoreaderSyncConflictStrategy | null | undefined;
  koreaderSyncStrategyForward?: KoreaderSyncConflictStrategy | null | undefined;
  localSourcePath?: string | null | undefined;
  maxLogFileSize?: string | null | undefined;
  maxLogFiles?: number | null | undefined;
  maxLogFolderSize?: string | null | undefined;
  maxSourcesInParallel?: number | null | undefined;
  opdsCbzMimetype?: CbzMediaType | null | undefined;
  opdsChapterSortOrder?: SortOrder | null | undefined;
  opdsEnablePageReadProgress?: boolean | null | undefined;
  opdsItemsPerPage?: number | null | undefined;
  opdsMarkAsReadOnDownload?: boolean | null | undefined;
  opdsShowOnlyDownloadedChapters?: boolean | null | undefined;
  opdsShowOnlyUnreadChapters?: boolean | null | undefined;
  opdsSkipChapterMetadataFeed?: boolean | null | undefined;
  opdsUseBinaryFileSizes?: boolean | null | undefined;
  port?: number | null | undefined;
  serveConversions?: Array<SettingsDownloadConversionTypeInput> | null | undefined;
  socksProxyEnabled?: boolean | null | undefined;
  socksProxyHost?: string | null | undefined;
  socksProxyPassword?: string | null | undefined;
  socksProxyPort?: string | null | undefined;
  socksProxyUsername?: string | null | undefined;
  socksProxyVersion?: number | null | undefined;
  syncDataCategories?: boolean | null | undefined;
  syncDataChapters?: boolean | null | undefined;
  syncDataHistory?: boolean | null | undefined;
  syncDataManga?: boolean | null | undefined;
  syncDataTracking?: boolean | null | undefined;
  syncInterval?: string | null | undefined;
  syncYomiApiKey?: string | null | undefined;
  syncYomiEnabled?: boolean | null | undefined;
  syncYomiHost?: string | null | undefined;
  systemTrayEnabled?: boolean | null | undefined;
  updateMangas?: boolean | null | undefined;
  useHikariConnectionPool?: boolean | null | undefined;
  webUIChannel?: WebUiChannel | null | undefined;
  webUIFlavor?: WebUiFlavor | null | undefined;
  webUIInterface?: WebUiInterface | null | undefined;
  webUIUpdateCheckInterval?: number | null | undefined;
};

export type SetChapterMetasItemInput = {
  chapterIds: Array<number>;
  metas: Array<MetaInput>;
};

export type SettingsDownloadConversionHeaderTypeInput = {
  name: string;
  value: string;
};

export type SettingsDownloadConversionTypeInput = {
  callTimeout?: string | null | undefined;
  compressionLevel?: number | null | undefined;
  connectTimeout?: string | null | undefined;
  headers?: Array<SettingsDownloadConversionHeaderTypeInput> | null | undefined;
  mimeType: string;
  target: string;
};

export type SortOrder =
  'ASC' | 'ASC_NULLS_FIRST' | 'ASC_NULLS_LAST' | 'DESC' | 'DESC_NULLS_FIRST' | 'DESC_NULLS_LAST';

export type SortSelectionInput = {
  ascending: boolean;
  index: number;
};

export type SourceMetaTypeInput = {
  key: string;
  sourceId: string;
  value: string;
};

export type StringFilterInput = {
  distinctFrom?: string | null | undefined;
  distinctFromAll?: Array<string> | null | undefined;
  distinctFromAny?: Array<string> | null | undefined;
  distinctFromInsensitive?: string | null | undefined;
  distinctFromInsensitiveAll?: Array<string> | null | undefined;
  distinctFromInsensitiveAny?: Array<string> | null | undefined;
  endsWith?: string | null | undefined;
  endsWithAll?: Array<string> | null | undefined;
  endsWithAny?: Array<string> | null | undefined;
  endsWithInsensitive?: string | null | undefined;
  endsWithInsensitiveAll?: Array<string> | null | undefined;
  endsWithInsensitiveAny?: Array<string> | null | undefined;
  equalTo?: string | null | undefined;
  greaterThan?: string | null | undefined;
  greaterThanInsensitive?: string | null | undefined;
  greaterThanOrEqualTo?: string | null | undefined;
  greaterThanOrEqualToInsensitive?: string | null | undefined;
  in?: Array<string> | null | undefined;
  inInsensitive?: Array<string> | null | undefined;
  includes?: string | null | undefined;
  includesAll?: Array<string> | null | undefined;
  includesAny?: Array<string> | null | undefined;
  includesInsensitive?: string | null | undefined;
  includesInsensitiveAll?: Array<string> | null | undefined;
  includesInsensitiveAny?: Array<string> | null | undefined;
  isNull?: boolean | null | undefined;
  lessThan?: string | null | undefined;
  lessThanInsensitive?: string | null | undefined;
  lessThanOrEqualTo?: string | null | undefined;
  lessThanOrEqualToInsensitive?: string | null | undefined;
  like?: string | null | undefined;
  likeAll?: Array<string> | null | undefined;
  likeAny?: Array<string> | null | undefined;
  likeInsensitive?: string | null | undefined;
  likeInsensitiveAll?: Array<string> | null | undefined;
  likeInsensitiveAny?: Array<string> | null | undefined;
  notDistinctFrom?: string | null | undefined;
  notDistinctFromInsensitive?: string | null | undefined;
  notEndsWith?: string | null | undefined;
  notEndsWithAll?: Array<string> | null | undefined;
  notEndsWithAny?: Array<string> | null | undefined;
  notEndsWithInsensitive?: string | null | undefined;
  notEndsWithInsensitiveAll?: Array<string> | null | undefined;
  notEndsWithInsensitiveAny?: Array<string> | null | undefined;
  notEqualTo?: string | null | undefined;
  notEqualToAll?: Array<string> | null | undefined;
  notEqualToAny?: Array<string> | null | undefined;
  notIn?: Array<string> | null | undefined;
  notInInsensitive?: Array<string> | null | undefined;
  notIncludes?: string | null | undefined;
  notIncludesAll?: Array<string> | null | undefined;
  notIncludesAny?: Array<string> | null | undefined;
  notIncludesInsensitive?: string | null | undefined;
  notIncludesInsensitiveAll?: Array<string> | null | undefined;
  notIncludesInsensitiveAny?: Array<string> | null | undefined;
  notLike?: string | null | undefined;
  notLikeAll?: Array<string> | null | undefined;
  notLikeAny?: Array<string> | null | undefined;
  notLikeInsensitive?: string | null | undefined;
  notLikeInsensitiveAll?: Array<string> | null | undefined;
  notLikeInsensitiveAny?: Array<string> | null | undefined;
  notStartsWith?: string | null | undefined;
  notStartsWithAll?: Array<string> | null | undefined;
  notStartsWithAny?: Array<string> | null | undefined;
  notStartsWithInsensitive?: string | null | undefined;
  notStartsWithInsensitiveAll?: Array<string> | null | undefined;
  notStartsWithInsensitiveAny?: Array<string> | null | undefined;
  startsWith?: string | null | undefined;
  startsWithAll?: Array<string> | null | undefined;
  startsWithAny?: Array<string> | null | undefined;
  startsWithInsensitive?: string | null | undefined;
  startsWithInsensitiveAll?: Array<string> | null | undefined;
  startsWithInsensitiveAny?: Array<string> | null | undefined;
};

export type TriState = 'EXCLUDE' | 'IGNORE' | 'INCLUDE';

export type UpdateChapterPatchInput = {
  isBookmarked?: boolean | null | undefined;
  isRead?: boolean | null | undefined;
  lastPageRead?: number | null | undefined;
};

export type UpdateExtensionPatchInput = {
  install?: boolean | null | undefined;
  uninstall?: boolean | null | undefined;
  update?: boolean | null | undefined;
};

export type UpdateMangaCategoriesPatchInput = {
  addToCategories?: Array<number> | null | undefined;
  clearCategories?: boolean | null | undefined;
  removeFromCategories?: Array<number> | null | undefined;
};

export type UpdateMangaPatchInput = {
  inLibrary?: boolean | null | undefined;
};

export type WebUiChannel = 'BUNDLED' | 'PREVIEW' | 'STABLE';

export type WebUiFlavor = 'CUSTOM' | 'VUI' | 'WEBUI';

export type WebUiInterface = 'BROWSER' | 'ELECTRON';

export type NihonServerInfoQueryVariables = Exact<{ [key: string]: never }>;

export type NihonServerInfoQuery = {
  aboutServer: {
    name: string;
    version: string;
    buildType: string;
    buildTime: string;
    github: string;
  };
};

export type NihonCreateBackupMutationVariables = Exact<{
  flags: PartialBackupFlagsInput;
}>;

export type NihonCreateBackupMutation = { createBackup: { url: string } };

export type NihonValidateBackupQueryVariables = Exact<{
  backup: unknown;
}>;

export type NihonValidateBackupQuery = {
  validateBackup: {
    missingSources: Array<{ id: string; name: string }>;
    missingTrackers: Array<{ name: string }>;
  };
};

export type NihonRestoreBackupMutationVariables = Exact<{
  backup: unknown;
  flags: PartialBackupFlagsInput;
}>;

export type NihonRestoreBackupMutation = {
  restoreBackup: {
    id: string;
    status: { state: BackupRestoreState; mangaProgress: number; totalManga: number } | null;
  };
};

export type NihonRestoreStatusQueryVariables = Exact<{
  id: string;
}>;

export type NihonRestoreStatusQuery = {
  restoreStatus: { state: BackupRestoreState; mangaProgress: number; totalManga: number } | null;
};

export type NihonActivityChapterFragment = {
  fetchedAt: string;
  lastReadAt: string;
  id: number;
  mangaId: number;
  chapterNumber: number;
  name: string;
  uploadDate: string;
  scanlator: string | null;
  sourceOrder: number;
  isRead: boolean;
  isBookmarked: boolean;
  isDownloaded: boolean;
  lastPageRead: number;
  pageCount: number;
  meta: Array<{ key: string; value: string }>;
  manga: {
    id: number;
    title: string;
    initialized: boolean;
    thumbnailUrl: string | null;
    thumbnailUrlLastFetched: string | null;
    inLibrary: boolean;
    inLibraryAt: string;
    unreadCount: number;
    downloadCount: number;
    bookmarkCount: number;
    status: MangaStatus;
    chaptersLastFetchedAt: string | null;
    lastReadChapter: { lastReadAt: string; lastPageRead: number } | null;
    latestUploadedChapter: { uploadDate: string } | null;
    source: {
      id: string;
      displayName: string;
      lang: string;
      contentWarning: ContentWarning;
      meta: Array<{ sourceId: string; key: string; value: string }>;
    } | null;
    categories: { nodes: Array<{ id: number; name: string }> };
  };
};

export type NihonActivityChaptersQueryVariables = Exact<{
  filter: ChapterFilterInput;
  order: Array<ChapterOrderInput> | ChapterOrderInput;
  offset: number;
  first: number;
}>;

export type NihonActivityChaptersQuery = {
  chapters: {
    totalCount: number;
    nodes: Array<{
      fetchedAt: string;
      lastReadAt: string;
      id: number;
      mangaId: number;
      chapterNumber: number;
      name: string;
      uploadDate: string;
      scanlator: string | null;
      sourceOrder: number;
      isRead: boolean;
      isBookmarked: boolean;
      isDownloaded: boolean;
      lastPageRead: number;
      pageCount: number;
      meta: Array<{ key: string; value: string }>;
      manga: {
        id: number;
        title: string;
        initialized: boolean;
        thumbnailUrl: string | null;
        thumbnailUrlLastFetched: string | null;
        inLibrary: boolean;
        inLibraryAt: string;
        unreadCount: number;
        downloadCount: number;
        bookmarkCount: number;
        status: MangaStatus;
        chaptersLastFetchedAt: string | null;
        lastReadChapter: { lastReadAt: string; lastPageRead: number } | null;
        latestUploadedChapter: { uploadDate: string } | null;
        source: {
          id: string;
          displayName: string;
          lang: string;
          contentWarning: ContentWarning;
          meta: Array<{ sourceId: string; key: string; value: string }>;
        } | null;
        categories: { nodes: Array<{ id: number; name: string }> };
      };
    }>;
    pageInfo: { hasNextPage: boolean };
  };
};

export type NihonDownloadStatusFragment = {
  state: DownloaderState;
  queue: Array<{
    position: number;
    progress: number;
    state: DownloadState;
    tries: number;
    chapter: {
      id: number;
      mangaId: number;
      chapterNumber: number;
      name: string;
      uploadDate: string;
      scanlator: string | null;
      sourceOrder: number;
      isRead: boolean;
      isBookmarked: boolean;
      isDownloaded: boolean;
      lastPageRead: number;
      pageCount: number;
    };
    manga: {
      id: number;
      title: string;
      initialized: boolean;
      thumbnailUrl: string | null;
      thumbnailUrlLastFetched: string | null;
      inLibrary: boolean;
      inLibraryAt: string;
      unreadCount: number;
      downloadCount: number;
      bookmarkCount: number;
      status: MangaStatus;
      chaptersLastFetchedAt: string | null;
      lastReadChapter: { lastReadAt: string; lastPageRead: number } | null;
      latestUploadedChapter: { uploadDate: string } | null;
      source: {
        id: string;
        displayName: string;
        lang: string;
        contentWarning: ContentWarning;
        meta: Array<{ sourceId: string; key: string; value: string }>;
      } | null;
      categories: { nodes: Array<{ id: number; name: string }> };
    };
  }>;
};

export type NihonActivityStatusQueryVariables = Exact<{ [key: string]: never }>;

export type NihonActivityStatusQuery = {
  downloadStatus: {
    state: DownloaderState;
    queue: Array<{
      position: number;
      progress: number;
      state: DownloadState;
      tries: number;
      chapter: {
        id: number;
        mangaId: number;
        chapterNumber: number;
        name: string;
        uploadDate: string;
        scanlator: string | null;
        sourceOrder: number;
        isRead: boolean;
        isBookmarked: boolean;
        isDownloaded: boolean;
        lastPageRead: number;
        pageCount: number;
      };
      manga: {
        id: number;
        title: string;
        initialized: boolean;
        thumbnailUrl: string | null;
        thumbnailUrlLastFetched: string | null;
        inLibrary: boolean;
        inLibraryAt: string;
        unreadCount: number;
        downloadCount: number;
        bookmarkCount: number;
        status: MangaStatus;
        chaptersLastFetchedAt: string | null;
        lastReadChapter: { lastReadAt: string; lastPageRead: number } | null;
        latestUploadedChapter: { uploadDate: string } | null;
        source: {
          id: string;
          displayName: string;
          lang: string;
          contentWarning: ContentWarning;
          meta: Array<{ sourceId: string; key: string; value: string }>;
        } | null;
        categories: { nodes: Array<{ id: number; name: string }> };
      };
    }>;
  };
  updateStatus: {
    isRunning: boolean;
    completeJobs: { mangas: { nodes: Array<{ id: number; title: string }> } };
    failedJobs: { mangas: { nodes: Array<{ id: number; title: string }> } };
    pendingJobs: { mangas: { nodes: Array<{ id: number; title: string }> } };
    runningJobs: { mangas: { nodes: Array<{ id: number; title: string }> } };
    skippedJobs: { mangas: { nodes: Array<{ id: number; title: string }> } };
  };
};

export type NihonUpdateLibraryMutationVariables = Exact<{
  categories?: Array<number> | number | null | undefined;
}>;

export type NihonUpdateLibraryMutation = {
  updateLibrary: {
    updateStatus: { jobsInfo: { isRunning: boolean; finishedJobs: number; totalJobs: number } };
  } | null;
};

export type NihonStopUpdateMutationVariables = Exact<{ [key: string]: never }>;

export type NihonStopUpdateMutation = { updateStop: { clientMutationId: string | null } };

export type NihonEnqueueDownloadsMutationVariables = Exact<{
  ids: Array<number> | number;
}>;

export type NihonEnqueueDownloadsMutation = {
  enqueueChapterDownloads: {
    downloadStatus: {
      state: DownloaderState;
      queue: Array<{
        position: number;
        progress: number;
        state: DownloadState;
        tries: number;
        chapter: {
          id: number;
          mangaId: number;
          chapterNumber: number;
          name: string;
          uploadDate: string;
          scanlator: string | null;
          sourceOrder: number;
          isRead: boolean;
          isBookmarked: boolean;
          isDownloaded: boolean;
          lastPageRead: number;
          pageCount: number;
        };
        manga: {
          id: number;
          title: string;
          initialized: boolean;
          thumbnailUrl: string | null;
          thumbnailUrlLastFetched: string | null;
          inLibrary: boolean;
          inLibraryAt: string;
          unreadCount: number;
          downloadCount: number;
          bookmarkCount: number;
          status: MangaStatus;
          chaptersLastFetchedAt: string | null;
          lastReadChapter: { lastReadAt: string; lastPageRead: number } | null;
          latestUploadedChapter: { uploadDate: string } | null;
          source: {
            id: string;
            displayName: string;
            lang: string;
            contentWarning: ContentWarning;
            meta: Array<{ sourceId: string; key: string; value: string }>;
          } | null;
          categories: { nodes: Array<{ id: number; name: string }> };
        };
      }>;
    };
  } | null;
};

export type NihonDequeueDownloadsMutationVariables = Exact<{
  ids: Array<number> | number;
}>;

export type NihonDequeueDownloadsMutation = {
  dequeueChapterDownloads: {
    downloadStatus: {
      state: DownloaderState;
      queue: Array<{
        position: number;
        progress: number;
        state: DownloadState;
        tries: number;
        chapter: {
          id: number;
          mangaId: number;
          chapterNumber: number;
          name: string;
          uploadDate: string;
          scanlator: string | null;
          sourceOrder: number;
          isRead: boolean;
          isBookmarked: boolean;
          isDownloaded: boolean;
          lastPageRead: number;
          pageCount: number;
        };
        manga: {
          id: number;
          title: string;
          initialized: boolean;
          thumbnailUrl: string | null;
          thumbnailUrlLastFetched: string | null;
          inLibrary: boolean;
          inLibraryAt: string;
          unreadCount: number;
          downloadCount: number;
          bookmarkCount: number;
          status: MangaStatus;
          chaptersLastFetchedAt: string | null;
          lastReadChapter: { lastReadAt: string; lastPageRead: number } | null;
          latestUploadedChapter: { uploadDate: string } | null;
          source: {
            id: string;
            displayName: string;
            lang: string;
            contentWarning: ContentWarning;
            meta: Array<{ sourceId: string; key: string; value: string }>;
          } | null;
          categories: { nodes: Array<{ id: number; name: string }> };
        };
      }>;
    };
  } | null;
};

export type NihonReorderDownloadMutationVariables = Exact<{
  chapterId: number;
  to: number;
}>;

export type NihonReorderDownloadMutation = {
  reorderChapterDownload: {
    downloadStatus: {
      state: DownloaderState;
      queue: Array<{
        position: number;
        progress: number;
        state: DownloadState;
        tries: number;
        chapter: {
          id: number;
          mangaId: number;
          chapterNumber: number;
          name: string;
          uploadDate: string;
          scanlator: string | null;
          sourceOrder: number;
          isRead: boolean;
          isBookmarked: boolean;
          isDownloaded: boolean;
          lastPageRead: number;
          pageCount: number;
        };
        manga: {
          id: number;
          title: string;
          initialized: boolean;
          thumbnailUrl: string | null;
          thumbnailUrlLastFetched: string | null;
          inLibrary: boolean;
          inLibraryAt: string;
          unreadCount: number;
          downloadCount: number;
          bookmarkCount: number;
          status: MangaStatus;
          chaptersLastFetchedAt: string | null;
          lastReadChapter: { lastReadAt: string; lastPageRead: number } | null;
          latestUploadedChapter: { uploadDate: string } | null;
          source: {
            id: string;
            displayName: string;
            lang: string;
            contentWarning: ContentWarning;
            meta: Array<{ sourceId: string; key: string; value: string }>;
          } | null;
          categories: { nodes: Array<{ id: number; name: string }> };
        };
      }>;
    };
  } | null;
};

export type NihonStartDownloadsMutationVariables = Exact<{ [key: string]: never }>;

export type NihonStartDownloadsMutation = {
  startDownloader: {
    downloadStatus: {
      state: DownloaderState;
      queue: Array<{
        position: number;
        progress: number;
        state: DownloadState;
        tries: number;
        chapter: {
          id: number;
          mangaId: number;
          chapterNumber: number;
          name: string;
          uploadDate: string;
          scanlator: string | null;
          sourceOrder: number;
          isRead: boolean;
          isBookmarked: boolean;
          isDownloaded: boolean;
          lastPageRead: number;
          pageCount: number;
        };
        manga: {
          id: number;
          title: string;
          initialized: boolean;
          thumbnailUrl: string | null;
          thumbnailUrlLastFetched: string | null;
          inLibrary: boolean;
          inLibraryAt: string;
          unreadCount: number;
          downloadCount: number;
          bookmarkCount: number;
          status: MangaStatus;
          chaptersLastFetchedAt: string | null;
          lastReadChapter: { lastReadAt: string; lastPageRead: number } | null;
          latestUploadedChapter: { uploadDate: string } | null;
          source: {
            id: string;
            displayName: string;
            lang: string;
            contentWarning: ContentWarning;
            meta: Array<{ sourceId: string; key: string; value: string }>;
          } | null;
          categories: { nodes: Array<{ id: number; name: string }> };
        };
      }>;
    };
  } | null;
};

export type NihonStopDownloadsMutationVariables = Exact<{ [key: string]: never }>;

export type NihonStopDownloadsMutation = {
  stopDownloader: {
    downloadStatus: {
      state: DownloaderState;
      queue: Array<{
        position: number;
        progress: number;
        state: DownloadState;
        tries: number;
        chapter: {
          id: number;
          mangaId: number;
          chapterNumber: number;
          name: string;
          uploadDate: string;
          scanlator: string | null;
          sourceOrder: number;
          isRead: boolean;
          isBookmarked: boolean;
          isDownloaded: boolean;
          lastPageRead: number;
          pageCount: number;
        };
        manga: {
          id: number;
          title: string;
          initialized: boolean;
          thumbnailUrl: string | null;
          thumbnailUrlLastFetched: string | null;
          inLibrary: boolean;
          inLibraryAt: string;
          unreadCount: number;
          downloadCount: number;
          bookmarkCount: number;
          status: MangaStatus;
          chaptersLastFetchedAt: string | null;
          lastReadChapter: { lastReadAt: string; lastPageRead: number } | null;
          latestUploadedChapter: { uploadDate: string } | null;
          source: {
            id: string;
            displayName: string;
            lang: string;
            contentWarning: ContentWarning;
            meta: Array<{ sourceId: string; key: string; value: string }>;
          } | null;
          categories: { nodes: Array<{ id: number; name: string }> };
        };
      }>;
    };
  } | null;
};

export type NihonClearDownloadsMutationVariables = Exact<{ [key: string]: never }>;

export type NihonClearDownloadsMutation = {
  clearDownloader: {
    downloadStatus: {
      state: DownloaderState;
      queue: Array<{
        position: number;
        progress: number;
        state: DownloadState;
        tries: number;
        chapter: {
          id: number;
          mangaId: number;
          chapterNumber: number;
          name: string;
          uploadDate: string;
          scanlator: string | null;
          sourceOrder: number;
          isRead: boolean;
          isBookmarked: boolean;
          isDownloaded: boolean;
          lastPageRead: number;
          pageCount: number;
        };
        manga: {
          id: number;
          title: string;
          initialized: boolean;
          thumbnailUrl: string | null;
          thumbnailUrlLastFetched: string | null;
          inLibrary: boolean;
          inLibraryAt: string;
          unreadCount: number;
          downloadCount: number;
          bookmarkCount: number;
          status: MangaStatus;
          chaptersLastFetchedAt: string | null;
          lastReadChapter: { lastReadAt: string; lastPageRead: number } | null;
          latestUploadedChapter: { uploadDate: string } | null;
          source: {
            id: string;
            displayName: string;
            lang: string;
            contentWarning: ContentWarning;
            meta: Array<{ sourceId: string; key: string; value: string }>;
          } | null;
          categories: { nodes: Array<{ id: number; name: string }> };
        };
      }>;
    };
  } | null;
};

export type NihonDeleteDownloadsMutationVariables = Exact<{
  ids: Array<number> | number;
}>;

export type NihonDeleteDownloadsMutation = {
  deleteDownloadedChapters: {
    chapters: Array<{
      id: number;
      mangaId: number;
      chapterNumber: number;
      name: string;
      uploadDate: string;
      scanlator: string | null;
      sourceOrder: number;
      isRead: boolean;
      isBookmarked: boolean;
      isDownloaded: boolean;
      lastPageRead: number;
      pageCount: number;
    }>;
  } | null;
};

export type NihonHistoryMetaMutationVariables = Exact<{
  items: Array<SetChapterMetasItemInput> | SetChapterMetasItemInput;
}>;

export type NihonHistoryMetaMutation = {
  setChapterMetas: { chapters: Array<{ id: number }> } | null;
};

export type NihonRevealHistoryMutationVariables = Exact<{
  input: DeleteChapterMetasInput;
}>;

export type NihonRevealHistoryMutation = {
  deleteChapterMetas: { chapters: Array<{ id: number }> } | null;
};

export type NihonDownloadCategoryMutationVariables = Exact<{
  id: number;
  include: IncludeOrExclude;
}>;

export type NihonDownloadCategoryMutation = {
  updateCategory: { category: { id: number; includeInDownload: IncludeOrExclude } } | null;
};

export type NihonMangaCardFragment = {
  id: number;
  title: string;
  initialized: boolean;
  thumbnailUrl: string | null;
  thumbnailUrlLastFetched: string | null;
  inLibrary: boolean;
  inLibraryAt: string;
  unreadCount: number;
  downloadCount: number;
  bookmarkCount: number;
  status: MangaStatus;
  chaptersLastFetchedAt: string | null;
  lastReadChapter: { lastReadAt: string; lastPageRead: number } | null;
  latestUploadedChapter: { uploadDate: string } | null;
  source: {
    id: string;
    displayName: string;
    lang: string;
    contentWarning: ContentWarning;
    meta: Array<{ sourceId: string; key: string; value: string }>;
  } | null;
  categories: { nodes: Array<{ id: number; name: string }> };
};

export type NihonChapterFragment = {
  id: number;
  mangaId: number;
  chapterNumber: number;
  name: string;
  uploadDate: string;
  scanlator: string | null;
  sourceOrder: number;
  isRead: boolean;
  isBookmarked: boolean;
  isDownloaded: boolean;
  lastPageRead: number;
  pageCount: number;
};

export type NihonMangaDetailFragment = {
  author: string | null;
  artist: string | null;
  description: string | null;
  genre: Array<string>;
  realUrl: string | null;
  id: number;
  title: string;
  initialized: boolean;
  thumbnailUrl: string | null;
  thumbnailUrlLastFetched: string | null;
  inLibrary: boolean;
  inLibraryAt: string;
  unreadCount: number;
  downloadCount: number;
  bookmarkCount: number;
  status: MangaStatus;
  chaptersLastFetchedAt: string | null;
  chapters: {
    nodes: Array<{
      id: number;
      mangaId: number;
      chapterNumber: number;
      name: string;
      uploadDate: string;
      scanlator: string | null;
      sourceOrder: number;
      isRead: boolean;
      isBookmarked: boolean;
      isDownloaded: boolean;
      lastPageRead: number;
      pageCount: number;
    }>;
  };
  lastReadChapter: { lastReadAt: string; lastPageRead: number } | null;
  latestUploadedChapter: { uploadDate: string } | null;
  source: {
    id: string;
    displayName: string;
    lang: string;
    contentWarning: ContentWarning;
    meta: Array<{ sourceId: string; key: string; value: string }>;
  } | null;
  categories: { nodes: Array<{ id: number; name: string }> };
};

type NihonSourceFilterLeaf_CheckBoxFilter_Fragment = {
  __typename: 'CheckBoxFilter';
  name: string;
  checkBoxDefault: boolean;
};

type NihonSourceFilterLeaf_GroupFilter_Fragment = { __typename: 'GroupFilter'; name: string };

type NihonSourceFilterLeaf_HeaderFilter_Fragment = { __typename: 'HeaderFilter'; name: string };

type NihonSourceFilterLeaf_SelectFilter_Fragment = {
  __typename: 'SelectFilter';
  name: string;
  values: Array<string>;
  selectDefault: number;
};

type NihonSourceFilterLeaf_SeparatorFilter_Fragment = {
  __typename: 'SeparatorFilter';
  name: string;
};

type NihonSourceFilterLeaf_SortFilter_Fragment = {
  __typename: 'SortFilter';
  name: string;
  values: Array<string>;
  sortDefault: { index: number; ascending: boolean } | null;
};

type NihonSourceFilterLeaf_TextFilter_Fragment = {
  __typename: 'TextFilter';
  name: string;
  textDefault: string;
};

type NihonSourceFilterLeaf_TriStateFilter_Fragment = {
  __typename: 'TriStateFilter';
  name: string;
  triDefault: TriState;
};

export type NihonSourceFilterLeafFragment =
  | NihonSourceFilterLeaf_CheckBoxFilter_Fragment
  | NihonSourceFilterLeaf_GroupFilter_Fragment
  | NihonSourceFilterLeaf_HeaderFilter_Fragment
  | NihonSourceFilterLeaf_SelectFilter_Fragment
  | NihonSourceFilterLeaf_SeparatorFilter_Fragment
  | NihonSourceFilterLeaf_SortFilter_Fragment
  | NihonSourceFilterLeaf_TextFilter_Fragment
  | NihonSourceFilterLeaf_TriStateFilter_Fragment;

type NihonSourceFilterLevel1_CheckBoxFilter_Fragment = {
  __typename: 'CheckBoxFilter';
  name: string;
  checkBoxDefault: boolean;
};

type NihonSourceFilterLevel1_GroupFilter_Fragment = {
  __typename: 'GroupFilter';
  name: string;
  filters: Array<
    | { __typename: 'CheckBoxFilter'; name: string; checkBoxDefault: boolean }
    | { __typename: 'GroupFilter'; name: string }
    | { __typename: 'HeaderFilter'; name: string }
    | { __typename: 'SelectFilter'; name: string; values: Array<string>; selectDefault: number }
    | { __typename: 'SeparatorFilter'; name: string }
    | {
        __typename: 'SortFilter';
        name: string;
        values: Array<string>;
        sortDefault: { index: number; ascending: boolean } | null;
      }
    | { __typename: 'TextFilter'; name: string; textDefault: string }
    | { __typename: 'TriStateFilter'; name: string; triDefault: TriState }
  >;
};

type NihonSourceFilterLevel1_HeaderFilter_Fragment = { __typename: 'HeaderFilter'; name: string };

type NihonSourceFilterLevel1_SelectFilter_Fragment = {
  __typename: 'SelectFilter';
  name: string;
  values: Array<string>;
  selectDefault: number;
};

type NihonSourceFilterLevel1_SeparatorFilter_Fragment = {
  __typename: 'SeparatorFilter';
  name: string;
};

type NihonSourceFilterLevel1_SortFilter_Fragment = {
  __typename: 'SortFilter';
  name: string;
  values: Array<string>;
  sortDefault: { index: number; ascending: boolean } | null;
};

type NihonSourceFilterLevel1_TextFilter_Fragment = {
  __typename: 'TextFilter';
  name: string;
  textDefault: string;
};

type NihonSourceFilterLevel1_TriStateFilter_Fragment = {
  __typename: 'TriStateFilter';
  name: string;
  triDefault: TriState;
};

export type NihonSourceFilterLevel1Fragment =
  | NihonSourceFilterLevel1_CheckBoxFilter_Fragment
  | NihonSourceFilterLevel1_GroupFilter_Fragment
  | NihonSourceFilterLevel1_HeaderFilter_Fragment
  | NihonSourceFilterLevel1_SelectFilter_Fragment
  | NihonSourceFilterLevel1_SeparatorFilter_Fragment
  | NihonSourceFilterLevel1_SortFilter_Fragment
  | NihonSourceFilterLevel1_TextFilter_Fragment
  | NihonSourceFilterLevel1_TriStateFilter_Fragment;

type NihonSourceFilterLevel2_CheckBoxFilter_Fragment = {
  __typename: 'CheckBoxFilter';
  name: string;
  checkBoxDefault: boolean;
};

type NihonSourceFilterLevel2_GroupFilter_Fragment = {
  __typename: 'GroupFilter';
  name: string;
  filters: Array<
    | { __typename: 'CheckBoxFilter'; name: string; checkBoxDefault: boolean }
    | {
        __typename: 'GroupFilter';
        name: string;
        filters: Array<
          | { __typename: 'CheckBoxFilter'; name: string; checkBoxDefault: boolean }
          | { __typename: 'GroupFilter'; name: string }
          | { __typename: 'HeaderFilter'; name: string }
          | {
              __typename: 'SelectFilter';
              name: string;
              values: Array<string>;
              selectDefault: number;
            }
          | { __typename: 'SeparatorFilter'; name: string }
          | {
              __typename: 'SortFilter';
              name: string;
              values: Array<string>;
              sortDefault: { index: number; ascending: boolean } | null;
            }
          | { __typename: 'TextFilter'; name: string; textDefault: string }
          | { __typename: 'TriStateFilter'; name: string; triDefault: TriState }
        >;
      }
    | { __typename: 'HeaderFilter'; name: string }
    | { __typename: 'SelectFilter'; name: string; values: Array<string>; selectDefault: number }
    | { __typename: 'SeparatorFilter'; name: string }
    | {
        __typename: 'SortFilter';
        name: string;
        values: Array<string>;
        sortDefault: { index: number; ascending: boolean } | null;
      }
    | { __typename: 'TextFilter'; name: string; textDefault: string }
    | { __typename: 'TriStateFilter'; name: string; triDefault: TriState }
  >;
};

type NihonSourceFilterLevel2_HeaderFilter_Fragment = { __typename: 'HeaderFilter'; name: string };

type NihonSourceFilterLevel2_SelectFilter_Fragment = {
  __typename: 'SelectFilter';
  name: string;
  values: Array<string>;
  selectDefault: number;
};

type NihonSourceFilterLevel2_SeparatorFilter_Fragment = {
  __typename: 'SeparatorFilter';
  name: string;
};

type NihonSourceFilterLevel2_SortFilter_Fragment = {
  __typename: 'SortFilter';
  name: string;
  values: Array<string>;
  sortDefault: { index: number; ascending: boolean } | null;
};

type NihonSourceFilterLevel2_TextFilter_Fragment = {
  __typename: 'TextFilter';
  name: string;
  textDefault: string;
};

type NihonSourceFilterLevel2_TriStateFilter_Fragment = {
  __typename: 'TriStateFilter';
  name: string;
  triDefault: TriState;
};

export type NihonSourceFilterLevel2Fragment =
  | NihonSourceFilterLevel2_CheckBoxFilter_Fragment
  | NihonSourceFilterLevel2_GroupFilter_Fragment
  | NihonSourceFilterLevel2_HeaderFilter_Fragment
  | NihonSourceFilterLevel2_SelectFilter_Fragment
  | NihonSourceFilterLevel2_SeparatorFilter_Fragment
  | NihonSourceFilterLevel2_SortFilter_Fragment
  | NihonSourceFilterLevel2_TextFilter_Fragment
  | NihonSourceFilterLevel2_TriStateFilter_Fragment;

type NihonSourceFilterLevel3_CheckBoxFilter_Fragment = {
  __typename: 'CheckBoxFilter';
  name: string;
  checkBoxDefault: boolean;
};

type NihonSourceFilterLevel3_GroupFilter_Fragment = {
  __typename: 'GroupFilter';
  name: string;
  filters: Array<
    | { __typename: 'CheckBoxFilter'; name: string; checkBoxDefault: boolean }
    | {
        __typename: 'GroupFilter';
        name: string;
        filters: Array<
          | { __typename: 'CheckBoxFilter'; name: string; checkBoxDefault: boolean }
          | {
              __typename: 'GroupFilter';
              name: string;
              filters: Array<
                | { __typename: 'CheckBoxFilter'; name: string; checkBoxDefault: boolean }
                | { __typename: 'GroupFilter'; name: string }
                | { __typename: 'HeaderFilter'; name: string }
                | {
                    __typename: 'SelectFilter';
                    name: string;
                    values: Array<string>;
                    selectDefault: number;
                  }
                | { __typename: 'SeparatorFilter'; name: string }
                | {
                    __typename: 'SortFilter';
                    name: string;
                    values: Array<string>;
                    sortDefault: { index: number; ascending: boolean } | null;
                  }
                | { __typename: 'TextFilter'; name: string; textDefault: string }
                | { __typename: 'TriStateFilter'; name: string; triDefault: TriState }
              >;
            }
          | { __typename: 'HeaderFilter'; name: string }
          | {
              __typename: 'SelectFilter';
              name: string;
              values: Array<string>;
              selectDefault: number;
            }
          | { __typename: 'SeparatorFilter'; name: string }
          | {
              __typename: 'SortFilter';
              name: string;
              values: Array<string>;
              sortDefault: { index: number; ascending: boolean } | null;
            }
          | { __typename: 'TextFilter'; name: string; textDefault: string }
          | { __typename: 'TriStateFilter'; name: string; triDefault: TriState }
        >;
      }
    | { __typename: 'HeaderFilter'; name: string }
    | { __typename: 'SelectFilter'; name: string; values: Array<string>; selectDefault: number }
    | { __typename: 'SeparatorFilter'; name: string }
    | {
        __typename: 'SortFilter';
        name: string;
        values: Array<string>;
        sortDefault: { index: number; ascending: boolean } | null;
      }
    | { __typename: 'TextFilter'; name: string; textDefault: string }
    | { __typename: 'TriStateFilter'; name: string; triDefault: TriState }
  >;
};

type NihonSourceFilterLevel3_HeaderFilter_Fragment = { __typename: 'HeaderFilter'; name: string };

type NihonSourceFilterLevel3_SelectFilter_Fragment = {
  __typename: 'SelectFilter';
  name: string;
  values: Array<string>;
  selectDefault: number;
};

type NihonSourceFilterLevel3_SeparatorFilter_Fragment = {
  __typename: 'SeparatorFilter';
  name: string;
};

type NihonSourceFilterLevel3_SortFilter_Fragment = {
  __typename: 'SortFilter';
  name: string;
  values: Array<string>;
  sortDefault: { index: number; ascending: boolean } | null;
};

type NihonSourceFilterLevel3_TextFilter_Fragment = {
  __typename: 'TextFilter';
  name: string;
  textDefault: string;
};

type NihonSourceFilterLevel3_TriStateFilter_Fragment = {
  __typename: 'TriStateFilter';
  name: string;
  triDefault: TriState;
};

export type NihonSourceFilterLevel3Fragment =
  | NihonSourceFilterLevel3_CheckBoxFilter_Fragment
  | NihonSourceFilterLevel3_GroupFilter_Fragment
  | NihonSourceFilterLevel3_HeaderFilter_Fragment
  | NihonSourceFilterLevel3_SelectFilter_Fragment
  | NihonSourceFilterLevel3_SeparatorFilter_Fragment
  | NihonSourceFilterLevel3_SortFilter_Fragment
  | NihonSourceFilterLevel3_TextFilter_Fragment
  | NihonSourceFilterLevel3_TriStateFilter_Fragment;

type NihonSourceFilterLevel4_CheckBoxFilter_Fragment = {
  __typename: 'CheckBoxFilter';
  name: string;
  checkBoxDefault: boolean;
};

type NihonSourceFilterLevel4_GroupFilter_Fragment = {
  __typename: 'GroupFilter';
  name: string;
  filters: Array<
    | { __typename: 'CheckBoxFilter'; name: string; checkBoxDefault: boolean }
    | {
        __typename: 'GroupFilter';
        name: string;
        filters: Array<
          | { __typename: 'CheckBoxFilter'; name: string; checkBoxDefault: boolean }
          | {
              __typename: 'GroupFilter';
              name: string;
              filters: Array<
                | { __typename: 'CheckBoxFilter'; name: string; checkBoxDefault: boolean }
                | {
                    __typename: 'GroupFilter';
                    name: string;
                    filters: Array<
                      | { __typename: 'CheckBoxFilter'; name: string; checkBoxDefault: boolean }
                      | { __typename: 'GroupFilter'; name: string }
                      | { __typename: 'HeaderFilter'; name: string }
                      | {
                          __typename: 'SelectFilter';
                          name: string;
                          values: Array<string>;
                          selectDefault: number;
                        }
                      | { __typename: 'SeparatorFilter'; name: string }
                      | {
                          __typename: 'SortFilter';
                          name: string;
                          values: Array<string>;
                          sortDefault: { index: number; ascending: boolean } | null;
                        }
                      | { __typename: 'TextFilter'; name: string; textDefault: string }
                      | { __typename: 'TriStateFilter'; name: string; triDefault: TriState }
                    >;
                  }
                | { __typename: 'HeaderFilter'; name: string }
                | {
                    __typename: 'SelectFilter';
                    name: string;
                    values: Array<string>;
                    selectDefault: number;
                  }
                | { __typename: 'SeparatorFilter'; name: string }
                | {
                    __typename: 'SortFilter';
                    name: string;
                    values: Array<string>;
                    sortDefault: { index: number; ascending: boolean } | null;
                  }
                | { __typename: 'TextFilter'; name: string; textDefault: string }
                | { __typename: 'TriStateFilter'; name: string; triDefault: TriState }
              >;
            }
          | { __typename: 'HeaderFilter'; name: string }
          | {
              __typename: 'SelectFilter';
              name: string;
              values: Array<string>;
              selectDefault: number;
            }
          | { __typename: 'SeparatorFilter'; name: string }
          | {
              __typename: 'SortFilter';
              name: string;
              values: Array<string>;
              sortDefault: { index: number; ascending: boolean } | null;
            }
          | { __typename: 'TextFilter'; name: string; textDefault: string }
          | { __typename: 'TriStateFilter'; name: string; triDefault: TriState }
        >;
      }
    | { __typename: 'HeaderFilter'; name: string }
    | { __typename: 'SelectFilter'; name: string; values: Array<string>; selectDefault: number }
    | { __typename: 'SeparatorFilter'; name: string }
    | {
        __typename: 'SortFilter';
        name: string;
        values: Array<string>;
        sortDefault: { index: number; ascending: boolean } | null;
      }
    | { __typename: 'TextFilter'; name: string; textDefault: string }
    | { __typename: 'TriStateFilter'; name: string; triDefault: TriState }
  >;
};

type NihonSourceFilterLevel4_HeaderFilter_Fragment = { __typename: 'HeaderFilter'; name: string };

type NihonSourceFilterLevel4_SelectFilter_Fragment = {
  __typename: 'SelectFilter';
  name: string;
  values: Array<string>;
  selectDefault: number;
};

type NihonSourceFilterLevel4_SeparatorFilter_Fragment = {
  __typename: 'SeparatorFilter';
  name: string;
};

type NihonSourceFilterLevel4_SortFilter_Fragment = {
  __typename: 'SortFilter';
  name: string;
  values: Array<string>;
  sortDefault: { index: number; ascending: boolean } | null;
};

type NihonSourceFilterLevel4_TextFilter_Fragment = {
  __typename: 'TextFilter';
  name: string;
  textDefault: string;
};

type NihonSourceFilterLevel4_TriStateFilter_Fragment = {
  __typename: 'TriStateFilter';
  name: string;
  triDefault: TriState;
};

export type NihonSourceFilterLevel4Fragment =
  | NihonSourceFilterLevel4_CheckBoxFilter_Fragment
  | NihonSourceFilterLevel4_GroupFilter_Fragment
  | NihonSourceFilterLevel4_HeaderFilter_Fragment
  | NihonSourceFilterLevel4_SelectFilter_Fragment
  | NihonSourceFilterLevel4_SeparatorFilter_Fragment
  | NihonSourceFilterLevel4_SortFilter_Fragment
  | NihonSourceFilterLevel4_TextFilter_Fragment
  | NihonSourceFilterLevel4_TriStateFilter_Fragment;

type NihonSourceFilterLevel5_CheckBoxFilter_Fragment = {
  __typename: 'CheckBoxFilter';
  name: string;
  checkBoxDefault: boolean;
};

type NihonSourceFilterLevel5_GroupFilter_Fragment = {
  __typename: 'GroupFilter';
  name: string;
  filters: Array<
    | { __typename: 'CheckBoxFilter'; name: string; checkBoxDefault: boolean }
    | {
        __typename: 'GroupFilter';
        name: string;
        filters: Array<
          | { __typename: 'CheckBoxFilter'; name: string; checkBoxDefault: boolean }
          | {
              __typename: 'GroupFilter';
              name: string;
              filters: Array<
                | { __typename: 'CheckBoxFilter'; name: string; checkBoxDefault: boolean }
                | {
                    __typename: 'GroupFilter';
                    name: string;
                    filters: Array<
                      | { __typename: 'CheckBoxFilter'; name: string; checkBoxDefault: boolean }
                      | {
                          __typename: 'GroupFilter';
                          name: string;
                          filters: Array<
                            | {
                                __typename: 'CheckBoxFilter';
                                name: string;
                                checkBoxDefault: boolean;
                              }
                            | { __typename: 'GroupFilter'; name: string }
                            | { __typename: 'HeaderFilter'; name: string }
                            | {
                                __typename: 'SelectFilter';
                                name: string;
                                values: Array<string>;
                                selectDefault: number;
                              }
                            | { __typename: 'SeparatorFilter'; name: string }
                            | {
                                __typename: 'SortFilter';
                                name: string;
                                values: Array<string>;
                                sortDefault: { index: number; ascending: boolean } | null;
                              }
                            | { __typename: 'TextFilter'; name: string; textDefault: string }
                            | { __typename: 'TriStateFilter'; name: string; triDefault: TriState }
                          >;
                        }
                      | { __typename: 'HeaderFilter'; name: string }
                      | {
                          __typename: 'SelectFilter';
                          name: string;
                          values: Array<string>;
                          selectDefault: number;
                        }
                      | { __typename: 'SeparatorFilter'; name: string }
                      | {
                          __typename: 'SortFilter';
                          name: string;
                          values: Array<string>;
                          sortDefault: { index: number; ascending: boolean } | null;
                        }
                      | { __typename: 'TextFilter'; name: string; textDefault: string }
                      | { __typename: 'TriStateFilter'; name: string; triDefault: TriState }
                    >;
                  }
                | { __typename: 'HeaderFilter'; name: string }
                | {
                    __typename: 'SelectFilter';
                    name: string;
                    values: Array<string>;
                    selectDefault: number;
                  }
                | { __typename: 'SeparatorFilter'; name: string }
                | {
                    __typename: 'SortFilter';
                    name: string;
                    values: Array<string>;
                    sortDefault: { index: number; ascending: boolean } | null;
                  }
                | { __typename: 'TextFilter'; name: string; textDefault: string }
                | { __typename: 'TriStateFilter'; name: string; triDefault: TriState }
              >;
            }
          | { __typename: 'HeaderFilter'; name: string }
          | {
              __typename: 'SelectFilter';
              name: string;
              values: Array<string>;
              selectDefault: number;
            }
          | { __typename: 'SeparatorFilter'; name: string }
          | {
              __typename: 'SortFilter';
              name: string;
              values: Array<string>;
              sortDefault: { index: number; ascending: boolean } | null;
            }
          | { __typename: 'TextFilter'; name: string; textDefault: string }
          | { __typename: 'TriStateFilter'; name: string; triDefault: TriState }
        >;
      }
    | { __typename: 'HeaderFilter'; name: string }
    | { __typename: 'SelectFilter'; name: string; values: Array<string>; selectDefault: number }
    | { __typename: 'SeparatorFilter'; name: string }
    | {
        __typename: 'SortFilter';
        name: string;
        values: Array<string>;
        sortDefault: { index: number; ascending: boolean } | null;
      }
    | { __typename: 'TextFilter'; name: string; textDefault: string }
    | { __typename: 'TriStateFilter'; name: string; triDefault: TriState }
  >;
};

type NihonSourceFilterLevel5_HeaderFilter_Fragment = { __typename: 'HeaderFilter'; name: string };

type NihonSourceFilterLevel5_SelectFilter_Fragment = {
  __typename: 'SelectFilter';
  name: string;
  values: Array<string>;
  selectDefault: number;
};

type NihonSourceFilterLevel5_SeparatorFilter_Fragment = {
  __typename: 'SeparatorFilter';
  name: string;
};

type NihonSourceFilterLevel5_SortFilter_Fragment = {
  __typename: 'SortFilter';
  name: string;
  values: Array<string>;
  sortDefault: { index: number; ascending: boolean } | null;
};

type NihonSourceFilterLevel5_TextFilter_Fragment = {
  __typename: 'TextFilter';
  name: string;
  textDefault: string;
};

type NihonSourceFilterLevel5_TriStateFilter_Fragment = {
  __typename: 'TriStateFilter';
  name: string;
  triDefault: TriState;
};

export type NihonSourceFilterLevel5Fragment =
  | NihonSourceFilterLevel5_CheckBoxFilter_Fragment
  | NihonSourceFilterLevel5_GroupFilter_Fragment
  | NihonSourceFilterLevel5_HeaderFilter_Fragment
  | NihonSourceFilterLevel5_SelectFilter_Fragment
  | NihonSourceFilterLevel5_SeparatorFilter_Fragment
  | NihonSourceFilterLevel5_SortFilter_Fragment
  | NihonSourceFilterLevel5_TextFilter_Fragment
  | NihonSourceFilterLevel5_TriStateFilter_Fragment;

export type NihonSourceBrowseQueryVariables = Exact<{
  id: string;
}>;

export type NihonSourceBrowseQuery = {
  source: {
    id: string;
    displayName: string;
    lang: string;
    supportsLatest: boolean;
    contentWarning: ContentWarning;
    meta: Array<{ sourceId: string; key: string; value: string }>;
    filters: Array<
      | { __typename: 'CheckBoxFilter'; name: string; checkBoxDefault: boolean }
      | {
          __typename: 'GroupFilter';
          name: string;
          filters: Array<
            | { __typename: 'CheckBoxFilter'; name: string; checkBoxDefault: boolean }
            | {
                __typename: 'GroupFilter';
                name: string;
                filters: Array<
                  | { __typename: 'CheckBoxFilter'; name: string; checkBoxDefault: boolean }
                  | {
                      __typename: 'GroupFilter';
                      name: string;
                      filters: Array<
                        | { __typename: 'CheckBoxFilter'; name: string; checkBoxDefault: boolean }
                        | {
                            __typename: 'GroupFilter';
                            name: string;
                            filters: Array<
                              | {
                                  __typename: 'CheckBoxFilter';
                                  name: string;
                                  checkBoxDefault: boolean;
                                }
                              | {
                                  __typename: 'GroupFilter';
                                  name: string;
                                  filters: Array<
                                    | {
                                        __typename: 'CheckBoxFilter';
                                        name: string;
                                        checkBoxDefault: boolean;
                                      }
                                    | { __typename: 'GroupFilter'; name: string }
                                    | { __typename: 'HeaderFilter'; name: string }
                                    | {
                                        __typename: 'SelectFilter';
                                        name: string;
                                        values: Array<string>;
                                        selectDefault: number;
                                      }
                                    | { __typename: 'SeparatorFilter'; name: string }
                                    | {
                                        __typename: 'SortFilter';
                                        name: string;
                                        values: Array<string>;
                                        sortDefault: { index: number; ascending: boolean } | null;
                                      }
                                    | {
                                        __typename: 'TextFilter';
                                        name: string;
                                        textDefault: string;
                                      }
                                    | {
                                        __typename: 'TriStateFilter';
                                        name: string;
                                        triDefault: TriState;
                                      }
                                  >;
                                }
                              | { __typename: 'HeaderFilter'; name: string }
                              | {
                                  __typename: 'SelectFilter';
                                  name: string;
                                  values: Array<string>;
                                  selectDefault: number;
                                }
                              | { __typename: 'SeparatorFilter'; name: string }
                              | {
                                  __typename: 'SortFilter';
                                  name: string;
                                  values: Array<string>;
                                  sortDefault: { index: number; ascending: boolean } | null;
                                }
                              | { __typename: 'TextFilter'; name: string; textDefault: string }
                              | { __typename: 'TriStateFilter'; name: string; triDefault: TriState }
                            >;
                          }
                        | { __typename: 'HeaderFilter'; name: string }
                        | {
                            __typename: 'SelectFilter';
                            name: string;
                            values: Array<string>;
                            selectDefault: number;
                          }
                        | { __typename: 'SeparatorFilter'; name: string }
                        | {
                            __typename: 'SortFilter';
                            name: string;
                            values: Array<string>;
                            sortDefault: { index: number; ascending: boolean } | null;
                          }
                        | { __typename: 'TextFilter'; name: string; textDefault: string }
                        | { __typename: 'TriStateFilter'; name: string; triDefault: TriState }
                      >;
                    }
                  | { __typename: 'HeaderFilter'; name: string }
                  | {
                      __typename: 'SelectFilter';
                      name: string;
                      values: Array<string>;
                      selectDefault: number;
                    }
                  | { __typename: 'SeparatorFilter'; name: string }
                  | {
                      __typename: 'SortFilter';
                      name: string;
                      values: Array<string>;
                      sortDefault: { index: number; ascending: boolean } | null;
                    }
                  | { __typename: 'TextFilter'; name: string; textDefault: string }
                  | { __typename: 'TriStateFilter'; name: string; triDefault: TriState }
                >;
              }
            | { __typename: 'HeaderFilter'; name: string }
            | {
                __typename: 'SelectFilter';
                name: string;
                values: Array<string>;
                selectDefault: number;
              }
            | { __typename: 'SeparatorFilter'; name: string }
            | {
                __typename: 'SortFilter';
                name: string;
                values: Array<string>;
                sortDefault: { index: number; ascending: boolean } | null;
              }
            | { __typename: 'TextFilter'; name: string; textDefault: string }
            | { __typename: 'TriStateFilter'; name: string; triDefault: TriState }
          >;
        }
      | { __typename: 'HeaderFilter'; name: string }
      | { __typename: 'SelectFilter'; name: string; values: Array<string>; selectDefault: number }
      | { __typename: 'SeparatorFilter'; name: string }
      | {
          __typename: 'SortFilter';
          name: string;
          values: Array<string>;
          sortDefault: { index: number; ascending: boolean } | null;
        }
      | { __typename: 'TextFilter'; name: string; textDefault: string }
      | { __typename: 'TriStateFilter'; name: string; triDefault: TriState }
    >;
  };
};

export type NihonBrowseSourceMutationVariables = Exact<{
  input: FetchSourceMangaInput;
}>;

export type NihonBrowseSourceMutation = {
  fetchSourceManga: {
    hasNextPage: boolean;
    mangas: Array<{
      id: number;
      title: string;
      initialized: boolean;
      thumbnailUrl: string | null;
      thumbnailUrlLastFetched: string | null;
      inLibrary: boolean;
      inLibraryAt: string;
      unreadCount: number;
      downloadCount: number;
      bookmarkCount: number;
      status: MangaStatus;
      chaptersLastFetchedAt: string | null;
      lastReadChapter: { lastReadAt: string; lastPageRead: number } | null;
      latestUploadedChapter: { uploadDate: string } | null;
      source: {
        id: string;
        displayName: string;
        lang: string;
        contentWarning: ContentWarning;
        meta: Array<{ sourceId: string; key: string; value: string }>;
      } | null;
      categories: { nodes: Array<{ id: number; name: string }> };
    }>;
  } | null;
};

export type NihonLibraryQueryVariables = Exact<{
  offset: number;
  first: number;
}>;

export type NihonLibraryQuery = {
  mangas: {
    totalCount: number;
    nodes: Array<{
      id: number;
      title: string;
      initialized: boolean;
      thumbnailUrl: string | null;
      thumbnailUrlLastFetched: string | null;
      inLibrary: boolean;
      inLibraryAt: string;
      unreadCount: number;
      downloadCount: number;
      bookmarkCount: number;
      status: MangaStatus;
      chaptersLastFetchedAt: string | null;
      lastReadChapter: { lastReadAt: string; lastPageRead: number } | null;
      latestUploadedChapter: { uploadDate: string } | null;
      source: {
        id: string;
        displayName: string;
        lang: string;
        contentWarning: ContentWarning;
        meta: Array<{ sourceId: string; key: string; value: string }>;
      } | null;
      categories: { nodes: Array<{ id: number; name: string }> };
    }>;
    pageInfo: { hasNextPage: boolean };
  };
};

export type NihonMangaQueryVariables = Exact<{
  id: number;
}>;

export type NihonMangaQuery = {
  manga: {
    author: string | null;
    artist: string | null;
    description: string | null;
    genre: Array<string>;
    realUrl: string | null;
    id: number;
    title: string;
    initialized: boolean;
    thumbnailUrl: string | null;
    thumbnailUrlLastFetched: string | null;
    inLibrary: boolean;
    inLibraryAt: string;
    unreadCount: number;
    downloadCount: number;
    bookmarkCount: number;
    status: MangaStatus;
    chaptersLastFetchedAt: string | null;
    chapters: {
      nodes: Array<{
        id: number;
        mangaId: number;
        chapterNumber: number;
        name: string;
        uploadDate: string;
        scanlator: string | null;
        sourceOrder: number;
        isRead: boolean;
        isBookmarked: boolean;
        isDownloaded: boolean;
        lastPageRead: number;
        pageCount: number;
      }>;
    };
    lastReadChapter: { lastReadAt: string; lastPageRead: number } | null;
    latestUploadedChapter: { uploadDate: string } | null;
    source: {
      id: string;
      displayName: string;
      lang: string;
      contentWarning: ContentWarning;
      meta: Array<{ sourceId: string; key: string; value: string }>;
    } | null;
    categories: { nodes: Array<{ id: number; name: string }> };
  };
};

export type NihonRefreshMangaMutationVariables = Exact<{
  input: FetchMangaAndChaptersInput;
}>;

export type NihonRefreshMangaMutation = {
  fetchMangaAndChapters: {
    manga: {
      author: string | null;
      artist: string | null;
      description: string | null;
      genre: Array<string>;
      realUrl: string | null;
      id: number;
      title: string;
      initialized: boolean;
      thumbnailUrl: string | null;
      thumbnailUrlLastFetched: string | null;
      inLibrary: boolean;
      inLibraryAt: string;
      unreadCount: number;
      downloadCount: number;
      bookmarkCount: number;
      status: MangaStatus;
      chaptersLastFetchedAt: string | null;
      chapters: {
        nodes: Array<{
          id: number;
          mangaId: number;
          chapterNumber: number;
          name: string;
          uploadDate: string;
          scanlator: string | null;
          sourceOrder: number;
          isRead: boolean;
          isBookmarked: boolean;
          isDownloaded: boolean;
          lastPageRead: number;
          pageCount: number;
        }>;
      };
      lastReadChapter: { lastReadAt: string; lastPageRead: number } | null;
      latestUploadedChapter: { uploadDate: string } | null;
      source: {
        id: string;
        displayName: string;
        lang: string;
        contentWarning: ContentWarning;
        meta: Array<{ sourceId: string; key: string; value: string }>;
      } | null;
      categories: { nodes: Array<{ id: number; name: string }> };
    };
  } | null;
};

export type NihonSetLibraryMutationVariables = Exact<{
  ids: Array<number> | number;
  patch: UpdateMangaPatchInput;
}>;

export type NihonSetLibraryMutation = {
  updateMangas: {
    mangas: Array<{
      id: number;
      title: string;
      initialized: boolean;
      thumbnailUrl: string | null;
      thumbnailUrlLastFetched: string | null;
      inLibrary: boolean;
      inLibraryAt: string;
      unreadCount: number;
      downloadCount: number;
      bookmarkCount: number;
      status: MangaStatus;
      chaptersLastFetchedAt: string | null;
      lastReadChapter: { lastReadAt: string; lastPageRead: number } | null;
      latestUploadedChapter: { uploadDate: string } | null;
      source: {
        id: string;
        displayName: string;
        lang: string;
        contentWarning: ContentWarning;
        meta: Array<{ sourceId: string; key: string; value: string }>;
      } | null;
      categories: { nodes: Array<{ id: number; name: string }> };
    }>;
  } | null;
};

export type NihonAssignCategoriesMutationVariables = Exact<{
  ids: Array<number> | number;
  patch: UpdateMangaCategoriesPatchInput;
}>;

export type NihonAssignCategoriesMutation = {
  updateMangasCategories: {
    mangas: Array<{
      id: number;
      title: string;
      initialized: boolean;
      thumbnailUrl: string | null;
      thumbnailUrlLastFetched: string | null;
      inLibrary: boolean;
      inLibraryAt: string;
      unreadCount: number;
      downloadCount: number;
      bookmarkCount: number;
      status: MangaStatus;
      chaptersLastFetchedAt: string | null;
      lastReadChapter: { lastReadAt: string; lastPageRead: number } | null;
      latestUploadedChapter: { uploadDate: string } | null;
      source: {
        id: string;
        displayName: string;
        lang: string;
        contentWarning: ContentWarning;
        meta: Array<{ sourceId: string; key: string; value: string }>;
      } | null;
      categories: { nodes: Array<{ id: number; name: string }> };
    }>;
  } | null;
};

export type NihonUpdateChaptersMutationVariables = Exact<{
  ids: Array<number> | number;
  patch: UpdateChapterPatchInput;
}>;

export type NihonUpdateChaptersMutation = {
  updateChapters: {
    chapters: Array<{
      id: number;
      mangaId: number;
      chapterNumber: number;
      name: string;
      uploadDate: string;
      scanlator: string | null;
      sourceOrder: number;
      isRead: boolean;
      isBookmarked: boolean;
      isDownloaded: boolean;
      lastPageRead: number;
      pageCount: number;
    }>;
  } | null;
};

export type NihonCreateCategoryMutationVariables = Exact<{
  input: CreateCategoryInput;
}>;

export type NihonCreateCategoryMutation = {
  createCategory: {
    category: { id: number; name: string; order: number; isDefaultCategory: boolean };
  } | null;
};

export type NihonRenameCategoryMutationVariables = Exact<{
  id: number;
  name: string;
}>;

export type NihonRenameCategoryMutation = {
  updateCategory: {
    category: { id: number; name: string; order: number; isDefaultCategory: boolean };
  } | null;
};

export type NihonReorderCategoryMutationVariables = Exact<{
  id: number;
  position: number;
}>;

export type NihonReorderCategoryMutation = {
  updateCategoryOrder: {
    categories: Array<{ id: number; name: string; order: number; isDefaultCategory: boolean }>;
  } | null;
};

export type NihonDeleteCategoryMutationVariables = Exact<{
  id: number;
}>;

export type NihonDeleteCategoryMutation = {
  deleteCategory: { category: { id: number } | null } | null;
};

export type NihonReaderContextQueryVariables = Exact<{
  id: number;
}>;

export type NihonReaderContextQuery = {
  chapter: {
    id: number;
    mangaId: number;
    chapterNumber: number;
    name: string;
    uploadDate: string;
    scanlator: string | null;
    sourceOrder: number;
    isRead: boolean;
    isBookmarked: boolean;
    isDownloaded: boolean;
    lastPageRead: number;
    pageCount: number;
    manga: {
      id: number;
      title: string;
      chapters: {
        nodes: Array<{
          id: number;
          mangaId: number;
          chapterNumber: number;
          name: string;
          uploadDate: string;
          scanlator: string | null;
          sourceOrder: number;
          isRead: boolean;
          isBookmarked: boolean;
          isDownloaded: boolean;
          lastPageRead: number;
          pageCount: number;
        }>;
      };
    };
  };
};

export type NihonReaderPagesMutationVariables = Exact<{
  input: FetchChapterPagesInput;
}>;

export type NihonReaderPagesMutation = {
  fetchChapterPages: {
    pages: Array<string>;
    chapter: {
      id: number;
      mangaId: number;
      chapterNumber: number;
      name: string;
      uploadDate: string;
      scanlator: string | null;
      sourceOrder: number;
      isRead: boolean;
      isBookmarked: boolean;
      isDownloaded: boolean;
      lastPageRead: number;
      pageCount: number;
    };
  } | null;
};

export type NihonReaderProgressMutationVariables = Exact<{
  id: number;
  patch: UpdateChapterPatchInput;
}>;

export type NihonReaderProgressMutation = {
  updateChapter: {
    chapter: {
      id: number;
      mangaId: number;
      chapterNumber: number;
      name: string;
      uploadDate: string;
      scanlator: string | null;
      sourceOrder: number;
      isRead: boolean;
      isBookmarked: boolean;
      isDownloaded: boolean;
      lastPageRead: number;
      pageCount: number;
      meta: Array<{ key: string; value: string }>;
    };
  } | null;
};

export type NihonInstalledExtensionsQueryVariables = Exact<{ [key: string]: never }>;

export type NihonInstalledExtensionsQuery = {
  extensions: {
    totalCount: number;
    nodes: Array<{
      pkgName: string;
      name: string;
      lang: string;
      versionName: string;
      versionCodeLong: string;
      hasUpdate: boolean;
      contentWarning: ContentWarning;
      storeIndexUrl: string | null;
    }>;
  };
};

export type NihonExtensionFieldsFragment = {
  pkgName: string;
  name: string;
  lang: string;
  versionName: string;
  versionCodeLong: string;
  hasUpdate: boolean;
  isInstalled: boolean;
  isObsolete: boolean;
  iconUrl: string;
  contentWarning: ContentWarning;
  storeIndexUrl: string | null;
};

export type NihonExtensionCatalogQueryVariables = Exact<{ [key: string]: never }>;

export type NihonExtensionCatalogQuery = {
  extensions: {
    nodes: Array<{
      pkgName: string;
      name: string;
      lang: string;
      versionName: string;
      versionCodeLong: string;
      hasUpdate: boolean;
      isInstalled: boolean;
      isObsolete: boolean;
      iconUrl: string;
      contentWarning: ContentWarning;
      storeIndexUrl: string | null;
    }>;
  };
};

export type NihonFetchExtensionsMutationVariables = Exact<{ [key: string]: never }>;

export type NihonFetchExtensionsMutation = {
  fetchExtensions: {
    extensions: Array<{
      pkgName: string;
      name: string;
      lang: string;
      versionName: string;
      versionCodeLong: string;
      hasUpdate: boolean;
      isInstalled: boolean;
      isObsolete: boolean;
      iconUrl: string;
      contentWarning: ContentWarning;
      storeIndexUrl: string | null;
    }>;
  } | null;
};

export type NihonUpdateExtensionMutationVariables = Exact<{
  id: string;
  patch: UpdateExtensionPatchInput;
}>;

export type NihonUpdateExtensionMutation = {
  updateExtension: {
    extension: {
      pkgName: string;
      name: string;
      lang: string;
      versionName: string;
      versionCodeLong: string;
      hasUpdate: boolean;
      isInstalled: boolean;
      isObsolete: boolean;
      iconUrl: string;
      contentWarning: ContentWarning;
      storeIndexUrl: string | null;
    } | null;
  } | null;
};

export type NihonUpdateExtensionsMutationVariables = Exact<{
  ids: Array<string> | string;
  patch: UpdateExtensionPatchInput;
}>;

export type NihonUpdateExtensionsMutation = {
  updateExtensions: {
    extensions: Array<{
      pkgName: string;
      name: string;
      lang: string;
      versionName: string;
      versionCodeLong: string;
      hasUpdate: boolean;
      isInstalled: boolean;
      isObsolete: boolean;
      iconUrl: string;
      contentWarning: ContentWarning;
      storeIndexUrl: string | null;
    }>;
  } | null;
};

export type NihonSourcesQueryVariables = Exact<{ [key: string]: never }>;

export type NihonSourcesQuery = {
  sources: {
    totalCount: number;
    nodes: Array<{
      id: string;
      name: string;
      displayName: string;
      lang: string;
      contentWarning: ContentWarning;
      supportsLatest: boolean;
      isConfigurable: boolean;
    }>;
  };
};

export type NihonSourceFieldsFragment = {
  id: string;
  name: string;
  displayName: string;
  lang: string;
  iconUrl: string;
  contentWarning: ContentWarning;
  supportsLatest: boolean;
  isConfigurable: boolean;
  extension: { pkgName: string; name: string };
  meta: Array<{ sourceId: string; key: string; value: string }>;
};

export type NihonSourcesDetailedQueryVariables = Exact<{ [key: string]: never }>;

export type NihonSourcesDetailedQuery = {
  sources: {
    nodes: Array<{
      id: string;
      name: string;
      displayName: string;
      lang: string;
      iconUrl: string;
      contentWarning: ContentWarning;
      supportsLatest: boolean;
      isConfigurable: boolean;
      extension: { pkgName: string; name: string };
      meta: Array<{ sourceId: string; key: string; value: string }>;
    }>;
  };
};

export type NihonSetSourceMetaMutationVariables = Exact<{
  meta: SourceMetaTypeInput;
}>;

export type NihonSetSourceMetaMutation = {
  setSourceMeta: { meta: { sourceId: string; key: string; value: string } } | null;
};

export type NihonServerSettingsFragment = {
  ip: string;
  port: number;
  webUIInterface: WebUiInterface;
  webUIFlavor: WebUiFlavor;
  webUIChannel: WebUiChannel;
  webUIUpdateCheckInterval: number;
  initialOpenInBrowserEnabled: boolean;
  systemTrayEnabled: boolean;
  kcefEnabled: boolean;
  downloadsPath: string;
  downloadAsCbz: boolean;
  autoDownloadNewChapters: boolean;
  autoDownloadNewChaptersLimit: number;
  globalUpdateInterval: number;
  maxSourcesInParallel: number;
  backupPath: string;
  backupInterval: number;
  backupTime: string;
  backupTTL: number;
  autoBackupIncludeManga: boolean;
  autoBackupIncludeCategories: boolean;
  autoBackupIncludeChapters: boolean;
  autoBackupIncludeHistory: boolean;
  autoBackupIncludeTracking: boolean;
  autoBackupIncludeClientData: boolean;
  autoBackupIncludeServerSettings: boolean;
  excludeCompleted: boolean;
  excludeNotStarted: boolean;
  excludeUnreadChapters: boolean;
  excludeEntryWithUnreadChapters: boolean;
  updateMangas: boolean;
  debugLogsEnabled: boolean;
};

export type NihonSettingsQueryVariables = Exact<{ [key: string]: never }>;

export type NihonSettingsQuery = {
  settings: {
    ip: string;
    port: number;
    webUIInterface: WebUiInterface;
    webUIFlavor: WebUiFlavor;
    webUIChannel: WebUiChannel;
    webUIUpdateCheckInterval: number;
    initialOpenInBrowserEnabled: boolean;
    systemTrayEnabled: boolean;
    kcefEnabled: boolean;
    downloadsPath: string;
    downloadAsCbz: boolean;
    autoDownloadNewChapters: boolean;
    autoDownloadNewChaptersLimit: number;
    globalUpdateInterval: number;
    maxSourcesInParallel: number;
    backupPath: string;
    backupInterval: number;
    backupTime: string;
    backupTTL: number;
    autoBackupIncludeManga: boolean;
    autoBackupIncludeCategories: boolean;
    autoBackupIncludeChapters: boolean;
    autoBackupIncludeHistory: boolean;
    autoBackupIncludeTracking: boolean;
    autoBackupIncludeClientData: boolean;
    autoBackupIncludeServerSettings: boolean;
    excludeCompleted: boolean;
    excludeNotStarted: boolean;
    excludeUnreadChapters: boolean;
    excludeEntryWithUnreadChapters: boolean;
    updateMangas: boolean;
    debugLogsEnabled: boolean;
  };
};

export type NihonSetSettingsMutationVariables = Exact<{
  settings: PartialSettingsTypeInput;
}>;

export type NihonSetSettingsMutation = {
  setSettings: {
    settings: {
      ip: string;
      port: number;
      webUIInterface: WebUiInterface;
      webUIFlavor: WebUiFlavor;
      webUIChannel: WebUiChannel;
      webUIUpdateCheckInterval: number;
      initialOpenInBrowserEnabled: boolean;
      systemTrayEnabled: boolean;
      kcefEnabled: boolean;
      downloadsPath: string;
      downloadAsCbz: boolean;
      autoDownloadNewChapters: boolean;
      autoDownloadNewChaptersLimit: number;
      globalUpdateInterval: number;
      maxSourcesInParallel: number;
      backupPath: string;
      backupInterval: number;
      backupTime: string;
      backupTTL: number;
      autoBackupIncludeManga: boolean;
      autoBackupIncludeCategories: boolean;
      autoBackupIncludeChapters: boolean;
      autoBackupIncludeHistory: boolean;
      autoBackupIncludeTracking: boolean;
      autoBackupIncludeClientData: boolean;
      autoBackupIncludeServerSettings: boolean;
      excludeCompleted: boolean;
      excludeNotStarted: boolean;
      excludeUnreadChapters: boolean;
      excludeEntryWithUnreadChapters: boolean;
      updateMangas: boolean;
      debugLogsEnabled: boolean;
    };
  };
};

export type NihonCategoriesQueryVariables = Exact<{ [key: string]: never }>;

export type NihonCategoriesQuery = {
  categories: {
    totalCount: number;
    nodes: Array<{
      id: number;
      name: string;
      order: number;
      isDefaultCategory: boolean;
      includeInDownload: IncludeOrExclude;
      includeInUpdate: IncludeOrExclude;
    }>;
  };
};

export type NihonExtensionStoreFieldsFragment = {
  indexUrl: string;
  name: string;
  isLegacy: boolean;
  extensionListUrl: string | null;
  badgeLabel: string;
  contactWebsite: string;
  signingKey: string;
};

export type NihonExtensionStoresQueryVariables = Exact<{ [key: string]: never }>;

export type NihonExtensionStoresQuery = {
  extensionStores: {
    totalCount: number;
    nodes: Array<{
      indexUrl: string;
      name: string;
      isLegacy: boolean;
      extensionListUrl: string | null;
      badgeLabel: string;
      contactWebsite: string;
      signingKey: string;
    }>;
  };
};

export type NihonAddExtensionStoreMutationVariables = Exact<{
  indexUrl: string;
}>;

export type NihonAddExtensionStoreMutation = {
  addExtensionStore: {
    extensionStore: {
      indexUrl: string;
      name: string;
      isLegacy: boolean;
      extensionListUrl: string | null;
      badgeLabel: string;
      contactWebsite: string;
      signingKey: string;
    };
  } | null;
};

export type NihonRemoveExtensionStoreMutationVariables = Exact<{
  indexUrl: string;
}>;

export type NihonRemoveExtensionStoreMutation = {
  removeExtensionStore: { extensionStore: { indexUrl: string } | null } | null;
};

export type NihonServerSummaryQueryVariables = Exact<{ [key: string]: never }>;

export type NihonServerSummaryQuery = {
  aboutServer: { name: string; version: string };
  extensions: { totalCount: number };
  sources: { totalCount: number };
  categories: { totalCount: number };
  extensionStores: { nodes: Array<{ indexUrl: string }> };
};

export const NihonChapterFragmentDoc = {
  kind: 'Document',
  definitions: [
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonChapter' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'ChapterType' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'Field', name: { kind: 'Name', value: 'id' } },
          { kind: 'Field', name: { kind: 'Name', value: 'mangaId' } },
          { kind: 'Field', name: { kind: 'Name', value: 'chapterNumber' } },
          { kind: 'Field', name: { kind: 'Name', value: 'name' } },
          { kind: 'Field', name: { kind: 'Name', value: 'uploadDate' } },
          { kind: 'Field', name: { kind: 'Name', value: 'scanlator' } },
          { kind: 'Field', name: { kind: 'Name', value: 'sourceOrder' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isRead' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isBookmarked' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isDownloaded' } },
          { kind: 'Field', name: { kind: 'Name', value: 'lastPageRead' } },
          { kind: 'Field', name: { kind: 'Name', value: 'pageCount' } },
        ],
      },
    },
  ],
} as unknown as DocumentNode<NihonChapterFragment, unknown>;
export const NihonMangaCardFragmentDoc = {
  kind: 'Document',
  definitions: [
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonMangaCard' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'MangaType' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'Field', name: { kind: 'Name', value: 'id' } },
          { kind: 'Field', name: { kind: 'Name', value: 'title' } },
          { kind: 'Field', name: { kind: 'Name', value: 'initialized' } },
          { kind: 'Field', name: { kind: 'Name', value: 'thumbnailUrl' } },
          { kind: 'Field', name: { kind: 'Name', value: 'thumbnailUrlLastFetched' } },
          { kind: 'Field', name: { kind: 'Name', value: 'inLibrary' } },
          { kind: 'Field', name: { kind: 'Name', value: 'inLibraryAt' } },
          { kind: 'Field', name: { kind: 'Name', value: 'unreadCount' } },
          { kind: 'Field', name: { kind: 'Name', value: 'downloadCount' } },
          { kind: 'Field', name: { kind: 'Name', value: 'bookmarkCount' } },
          { kind: 'Field', name: { kind: 'Name', value: 'status' } },
          { kind: 'Field', name: { kind: 'Name', value: 'chaptersLastFetchedAt' } },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'lastReadChapter' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'lastReadAt' } },
                { kind: 'Field', name: { kind: 'Name', value: 'lastPageRead' } },
              ],
            },
          },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'latestUploadedChapter' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [{ kind: 'Field', name: { kind: 'Name', value: 'uploadDate' } }],
            },
          },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'source' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'id' } },
                { kind: 'Field', name: { kind: 'Name', value: 'displayName' } },
                { kind: 'Field', name: { kind: 'Name', value: 'lang' } },
                { kind: 'Field', name: { kind: 'Name', value: 'contentWarning' } },
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'meta' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'Field', name: { kind: 'Name', value: 'sourceId' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'key' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'value' } },
                    ],
                  },
                },
              ],
            },
          },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'categories' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'nodes' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'Field', name: { kind: 'Name', value: 'id' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'name' } },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<NihonMangaCardFragment, unknown>;
export const NihonActivityChapterFragmentDoc = {
  kind: 'Document',
  definitions: [
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonActivityChapter' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'ChapterType' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'FragmentSpread', name: { kind: 'Name', value: 'NihonChapter' } },
          { kind: 'Field', name: { kind: 'Name', value: 'fetchedAt' } },
          { kind: 'Field', name: { kind: 'Name', value: 'lastReadAt' } },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'meta' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'key' } },
                { kind: 'Field', name: { kind: 'Name', value: 'value' } },
              ],
            },
          },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'manga' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'FragmentSpread', name: { kind: 'Name', value: 'NihonMangaCard' } },
              ],
            },
          },
        ],
      },
    },
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonChapter' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'ChapterType' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'Field', name: { kind: 'Name', value: 'id' } },
          { kind: 'Field', name: { kind: 'Name', value: 'mangaId' } },
          { kind: 'Field', name: { kind: 'Name', value: 'chapterNumber' } },
          { kind: 'Field', name: { kind: 'Name', value: 'name' } },
          { kind: 'Field', name: { kind: 'Name', value: 'uploadDate' } },
          { kind: 'Field', name: { kind: 'Name', value: 'scanlator' } },
          { kind: 'Field', name: { kind: 'Name', value: 'sourceOrder' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isRead' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isBookmarked' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isDownloaded' } },
          { kind: 'Field', name: { kind: 'Name', value: 'lastPageRead' } },
          { kind: 'Field', name: { kind: 'Name', value: 'pageCount' } },
        ],
      },
    },
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonMangaCard' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'MangaType' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'Field', name: { kind: 'Name', value: 'id' } },
          { kind: 'Field', name: { kind: 'Name', value: 'title' } },
          { kind: 'Field', name: { kind: 'Name', value: 'initialized' } },
          { kind: 'Field', name: { kind: 'Name', value: 'thumbnailUrl' } },
          { kind: 'Field', name: { kind: 'Name', value: 'thumbnailUrlLastFetched' } },
          { kind: 'Field', name: { kind: 'Name', value: 'inLibrary' } },
          { kind: 'Field', name: { kind: 'Name', value: 'inLibraryAt' } },
          { kind: 'Field', name: { kind: 'Name', value: 'unreadCount' } },
          { kind: 'Field', name: { kind: 'Name', value: 'downloadCount' } },
          { kind: 'Field', name: { kind: 'Name', value: 'bookmarkCount' } },
          { kind: 'Field', name: { kind: 'Name', value: 'status' } },
          { kind: 'Field', name: { kind: 'Name', value: 'chaptersLastFetchedAt' } },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'lastReadChapter' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'lastReadAt' } },
                { kind: 'Field', name: { kind: 'Name', value: 'lastPageRead' } },
              ],
            },
          },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'latestUploadedChapter' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [{ kind: 'Field', name: { kind: 'Name', value: 'uploadDate' } }],
            },
          },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'source' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'id' } },
                { kind: 'Field', name: { kind: 'Name', value: 'displayName' } },
                { kind: 'Field', name: { kind: 'Name', value: 'lang' } },
                { kind: 'Field', name: { kind: 'Name', value: 'contentWarning' } },
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'meta' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'Field', name: { kind: 'Name', value: 'sourceId' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'key' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'value' } },
                    ],
                  },
                },
              ],
            },
          },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'categories' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'nodes' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'Field', name: { kind: 'Name', value: 'id' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'name' } },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<NihonActivityChapterFragment, unknown>;
export const NihonDownloadStatusFragmentDoc = {
  kind: 'Document',
  definitions: [
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonDownloadStatus' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'DownloadStatus' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'Field', name: { kind: 'Name', value: 'state' } },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'queue' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'position' } },
                { kind: 'Field', name: { kind: 'Name', value: 'progress' } },
                { kind: 'Field', name: { kind: 'Name', value: 'state' } },
                { kind: 'Field', name: { kind: 'Name', value: 'tries' } },
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'chapter' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'FragmentSpread', name: { kind: 'Name', value: 'NihonChapter' } },
                    ],
                  },
                },
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'manga' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'FragmentSpread', name: { kind: 'Name', value: 'NihonMangaCard' } },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonChapter' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'ChapterType' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'Field', name: { kind: 'Name', value: 'id' } },
          { kind: 'Field', name: { kind: 'Name', value: 'mangaId' } },
          { kind: 'Field', name: { kind: 'Name', value: 'chapterNumber' } },
          { kind: 'Field', name: { kind: 'Name', value: 'name' } },
          { kind: 'Field', name: { kind: 'Name', value: 'uploadDate' } },
          { kind: 'Field', name: { kind: 'Name', value: 'scanlator' } },
          { kind: 'Field', name: { kind: 'Name', value: 'sourceOrder' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isRead' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isBookmarked' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isDownloaded' } },
          { kind: 'Field', name: { kind: 'Name', value: 'lastPageRead' } },
          { kind: 'Field', name: { kind: 'Name', value: 'pageCount' } },
        ],
      },
    },
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonMangaCard' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'MangaType' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'Field', name: { kind: 'Name', value: 'id' } },
          { kind: 'Field', name: { kind: 'Name', value: 'title' } },
          { kind: 'Field', name: { kind: 'Name', value: 'initialized' } },
          { kind: 'Field', name: { kind: 'Name', value: 'thumbnailUrl' } },
          { kind: 'Field', name: { kind: 'Name', value: 'thumbnailUrlLastFetched' } },
          { kind: 'Field', name: { kind: 'Name', value: 'inLibrary' } },
          { kind: 'Field', name: { kind: 'Name', value: 'inLibraryAt' } },
          { kind: 'Field', name: { kind: 'Name', value: 'unreadCount' } },
          { kind: 'Field', name: { kind: 'Name', value: 'downloadCount' } },
          { kind: 'Field', name: { kind: 'Name', value: 'bookmarkCount' } },
          { kind: 'Field', name: { kind: 'Name', value: 'status' } },
          { kind: 'Field', name: { kind: 'Name', value: 'chaptersLastFetchedAt' } },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'lastReadChapter' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'lastReadAt' } },
                { kind: 'Field', name: { kind: 'Name', value: 'lastPageRead' } },
              ],
            },
          },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'latestUploadedChapter' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [{ kind: 'Field', name: { kind: 'Name', value: 'uploadDate' } }],
            },
          },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'source' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'id' } },
                { kind: 'Field', name: { kind: 'Name', value: 'displayName' } },
                { kind: 'Field', name: { kind: 'Name', value: 'lang' } },
                { kind: 'Field', name: { kind: 'Name', value: 'contentWarning' } },
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'meta' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'Field', name: { kind: 'Name', value: 'sourceId' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'key' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'value' } },
                    ],
                  },
                },
              ],
            },
          },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'categories' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'nodes' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'Field', name: { kind: 'Name', value: 'id' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'name' } },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<NihonDownloadStatusFragment, unknown>;
export const NihonMangaDetailFragmentDoc = {
  kind: 'Document',
  definitions: [
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonMangaDetail' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'MangaType' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'FragmentSpread', name: { kind: 'Name', value: 'NihonMangaCard' } },
          { kind: 'Field', name: { kind: 'Name', value: 'author' } },
          { kind: 'Field', name: { kind: 'Name', value: 'artist' } },
          { kind: 'Field', name: { kind: 'Name', value: 'description' } },
          { kind: 'Field', name: { kind: 'Name', value: 'genre' } },
          { kind: 'Field', name: { kind: 'Name', value: 'realUrl' } },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'chapters' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'nodes' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'FragmentSpread', name: { kind: 'Name', value: 'NihonChapter' } },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonMangaCard' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'MangaType' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'Field', name: { kind: 'Name', value: 'id' } },
          { kind: 'Field', name: { kind: 'Name', value: 'title' } },
          { kind: 'Field', name: { kind: 'Name', value: 'initialized' } },
          { kind: 'Field', name: { kind: 'Name', value: 'thumbnailUrl' } },
          { kind: 'Field', name: { kind: 'Name', value: 'thumbnailUrlLastFetched' } },
          { kind: 'Field', name: { kind: 'Name', value: 'inLibrary' } },
          { kind: 'Field', name: { kind: 'Name', value: 'inLibraryAt' } },
          { kind: 'Field', name: { kind: 'Name', value: 'unreadCount' } },
          { kind: 'Field', name: { kind: 'Name', value: 'downloadCount' } },
          { kind: 'Field', name: { kind: 'Name', value: 'bookmarkCount' } },
          { kind: 'Field', name: { kind: 'Name', value: 'status' } },
          { kind: 'Field', name: { kind: 'Name', value: 'chaptersLastFetchedAt' } },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'lastReadChapter' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'lastReadAt' } },
                { kind: 'Field', name: { kind: 'Name', value: 'lastPageRead' } },
              ],
            },
          },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'latestUploadedChapter' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [{ kind: 'Field', name: { kind: 'Name', value: 'uploadDate' } }],
            },
          },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'source' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'id' } },
                { kind: 'Field', name: { kind: 'Name', value: 'displayName' } },
                { kind: 'Field', name: { kind: 'Name', value: 'lang' } },
                { kind: 'Field', name: { kind: 'Name', value: 'contentWarning' } },
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'meta' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'Field', name: { kind: 'Name', value: 'sourceId' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'key' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'value' } },
                    ],
                  },
                },
              ],
            },
          },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'categories' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'nodes' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'Field', name: { kind: 'Name', value: 'id' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'name' } },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonChapter' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'ChapterType' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'Field', name: { kind: 'Name', value: 'id' } },
          { kind: 'Field', name: { kind: 'Name', value: 'mangaId' } },
          { kind: 'Field', name: { kind: 'Name', value: 'chapterNumber' } },
          { kind: 'Field', name: { kind: 'Name', value: 'name' } },
          { kind: 'Field', name: { kind: 'Name', value: 'uploadDate' } },
          { kind: 'Field', name: { kind: 'Name', value: 'scanlator' } },
          { kind: 'Field', name: { kind: 'Name', value: 'sourceOrder' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isRead' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isBookmarked' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isDownloaded' } },
          { kind: 'Field', name: { kind: 'Name', value: 'lastPageRead' } },
          { kind: 'Field', name: { kind: 'Name', value: 'pageCount' } },
        ],
      },
    },
  ],
} as unknown as DocumentNode<NihonMangaDetailFragment, unknown>;
export const NihonSourceFilterLeafFragmentDoc = {
  kind: 'Document',
  definitions: [
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonSourceFilterLeaf' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'Filter' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'Field', name: { kind: 'Name', value: '__typename' } },
          {
            kind: 'InlineFragment',
            typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'TextFilter' } },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'name' } },
                {
                  kind: 'Field',
                  alias: { kind: 'Name', value: 'textDefault' },
                  name: { kind: 'Name', value: 'default' },
                },
              ],
            },
          },
          {
            kind: 'InlineFragment',
            typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'CheckBoxFilter' } },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'name' } },
                {
                  kind: 'Field',
                  alias: { kind: 'Name', value: 'checkBoxDefault' },
                  name: { kind: 'Name', value: 'default' },
                },
              ],
            },
          },
          {
            kind: 'InlineFragment',
            typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'SelectFilter' } },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'name' } },
                { kind: 'Field', name: { kind: 'Name', value: 'values' } },
                {
                  kind: 'Field',
                  alias: { kind: 'Name', value: 'selectDefault' },
                  name: { kind: 'Name', value: 'default' },
                },
              ],
            },
          },
          {
            kind: 'InlineFragment',
            typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'TriStateFilter' } },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'name' } },
                {
                  kind: 'Field',
                  alias: { kind: 'Name', value: 'triDefault' },
                  name: { kind: 'Name', value: 'default' },
                },
              ],
            },
          },
          {
            kind: 'InlineFragment',
            typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'SortFilter' } },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'name' } },
                { kind: 'Field', name: { kind: 'Name', value: 'values' } },
                {
                  kind: 'Field',
                  alias: { kind: 'Name', value: 'sortDefault' },
                  name: { kind: 'Name', value: 'default' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'Field', name: { kind: 'Name', value: 'index' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'ascending' } },
                    ],
                  },
                },
              ],
            },
          },
          {
            kind: 'InlineFragment',
            typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'HeaderFilter' } },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [{ kind: 'Field', name: { kind: 'Name', value: 'name' } }],
            },
          },
          {
            kind: 'InlineFragment',
            typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'SeparatorFilter' } },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [{ kind: 'Field', name: { kind: 'Name', value: 'name' } }],
            },
          },
          {
            kind: 'InlineFragment',
            typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'GroupFilter' } },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [{ kind: 'Field', name: { kind: 'Name', value: 'name' } }],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<NihonSourceFilterLeafFragment, unknown>;
export const NihonSourceFilterLevel1FragmentDoc = {
  kind: 'Document',
  definitions: [
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonSourceFilterLevel1' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'Filter' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'FragmentSpread', name: { kind: 'Name', value: 'NihonSourceFilterLeaf' } },
          {
            kind: 'InlineFragment',
            typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'GroupFilter' } },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'filters' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      {
                        kind: 'FragmentSpread',
                        name: { kind: 'Name', value: 'NihonSourceFilterLeaf' },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonSourceFilterLeaf' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'Filter' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'Field', name: { kind: 'Name', value: '__typename' } },
          {
            kind: 'InlineFragment',
            typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'TextFilter' } },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'name' } },
                {
                  kind: 'Field',
                  alias: { kind: 'Name', value: 'textDefault' },
                  name: { kind: 'Name', value: 'default' },
                },
              ],
            },
          },
          {
            kind: 'InlineFragment',
            typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'CheckBoxFilter' } },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'name' } },
                {
                  kind: 'Field',
                  alias: { kind: 'Name', value: 'checkBoxDefault' },
                  name: { kind: 'Name', value: 'default' },
                },
              ],
            },
          },
          {
            kind: 'InlineFragment',
            typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'SelectFilter' } },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'name' } },
                { kind: 'Field', name: { kind: 'Name', value: 'values' } },
                {
                  kind: 'Field',
                  alias: { kind: 'Name', value: 'selectDefault' },
                  name: { kind: 'Name', value: 'default' },
                },
              ],
            },
          },
          {
            kind: 'InlineFragment',
            typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'TriStateFilter' } },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'name' } },
                {
                  kind: 'Field',
                  alias: { kind: 'Name', value: 'triDefault' },
                  name: { kind: 'Name', value: 'default' },
                },
              ],
            },
          },
          {
            kind: 'InlineFragment',
            typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'SortFilter' } },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'name' } },
                { kind: 'Field', name: { kind: 'Name', value: 'values' } },
                {
                  kind: 'Field',
                  alias: { kind: 'Name', value: 'sortDefault' },
                  name: { kind: 'Name', value: 'default' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'Field', name: { kind: 'Name', value: 'index' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'ascending' } },
                    ],
                  },
                },
              ],
            },
          },
          {
            kind: 'InlineFragment',
            typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'HeaderFilter' } },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [{ kind: 'Field', name: { kind: 'Name', value: 'name' } }],
            },
          },
          {
            kind: 'InlineFragment',
            typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'SeparatorFilter' } },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [{ kind: 'Field', name: { kind: 'Name', value: 'name' } }],
            },
          },
          {
            kind: 'InlineFragment',
            typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'GroupFilter' } },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [{ kind: 'Field', name: { kind: 'Name', value: 'name' } }],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<NihonSourceFilterLevel1Fragment, unknown>;
export const NihonSourceFilterLevel2FragmentDoc = {
  kind: 'Document',
  definitions: [
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonSourceFilterLevel2' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'Filter' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'FragmentSpread', name: { kind: 'Name', value: 'NihonSourceFilterLeaf' } },
          {
            kind: 'InlineFragment',
            typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'GroupFilter' } },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'filters' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      {
                        kind: 'FragmentSpread',
                        name: { kind: 'Name', value: 'NihonSourceFilterLevel1' },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonSourceFilterLeaf' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'Filter' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'Field', name: { kind: 'Name', value: '__typename' } },
          {
            kind: 'InlineFragment',
            typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'TextFilter' } },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'name' } },
                {
                  kind: 'Field',
                  alias: { kind: 'Name', value: 'textDefault' },
                  name: { kind: 'Name', value: 'default' },
                },
              ],
            },
          },
          {
            kind: 'InlineFragment',
            typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'CheckBoxFilter' } },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'name' } },
                {
                  kind: 'Field',
                  alias: { kind: 'Name', value: 'checkBoxDefault' },
                  name: { kind: 'Name', value: 'default' },
                },
              ],
            },
          },
          {
            kind: 'InlineFragment',
            typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'SelectFilter' } },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'name' } },
                { kind: 'Field', name: { kind: 'Name', value: 'values' } },
                {
                  kind: 'Field',
                  alias: { kind: 'Name', value: 'selectDefault' },
                  name: { kind: 'Name', value: 'default' },
                },
              ],
            },
          },
          {
            kind: 'InlineFragment',
            typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'TriStateFilter' } },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'name' } },
                {
                  kind: 'Field',
                  alias: { kind: 'Name', value: 'triDefault' },
                  name: { kind: 'Name', value: 'default' },
                },
              ],
            },
          },
          {
            kind: 'InlineFragment',
            typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'SortFilter' } },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'name' } },
                { kind: 'Field', name: { kind: 'Name', value: 'values' } },
                {
                  kind: 'Field',
                  alias: { kind: 'Name', value: 'sortDefault' },
                  name: { kind: 'Name', value: 'default' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'Field', name: { kind: 'Name', value: 'index' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'ascending' } },
                    ],
                  },
                },
              ],
            },
          },
          {
            kind: 'InlineFragment',
            typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'HeaderFilter' } },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [{ kind: 'Field', name: { kind: 'Name', value: 'name' } }],
            },
          },
          {
            kind: 'InlineFragment',
            typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'SeparatorFilter' } },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [{ kind: 'Field', name: { kind: 'Name', value: 'name' } }],
            },
          },
          {
            kind: 'InlineFragment',
            typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'GroupFilter' } },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [{ kind: 'Field', name: { kind: 'Name', value: 'name' } }],
            },
          },
        ],
      },
    },
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonSourceFilterLevel1' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'Filter' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'FragmentSpread', name: { kind: 'Name', value: 'NihonSourceFilterLeaf' } },
          {
            kind: 'InlineFragment',
            typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'GroupFilter' } },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'filters' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      {
                        kind: 'FragmentSpread',
                        name: { kind: 'Name', value: 'NihonSourceFilterLeaf' },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<NihonSourceFilterLevel2Fragment, unknown>;
export const NihonSourceFilterLevel3FragmentDoc = {
  kind: 'Document',
  definitions: [
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonSourceFilterLevel3' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'Filter' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'FragmentSpread', name: { kind: 'Name', value: 'NihonSourceFilterLeaf' } },
          {
            kind: 'InlineFragment',
            typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'GroupFilter' } },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'filters' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      {
                        kind: 'FragmentSpread',
                        name: { kind: 'Name', value: 'NihonSourceFilterLevel2' },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonSourceFilterLeaf' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'Filter' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'Field', name: { kind: 'Name', value: '__typename' } },
          {
            kind: 'InlineFragment',
            typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'TextFilter' } },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'name' } },
                {
                  kind: 'Field',
                  alias: { kind: 'Name', value: 'textDefault' },
                  name: { kind: 'Name', value: 'default' },
                },
              ],
            },
          },
          {
            kind: 'InlineFragment',
            typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'CheckBoxFilter' } },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'name' } },
                {
                  kind: 'Field',
                  alias: { kind: 'Name', value: 'checkBoxDefault' },
                  name: { kind: 'Name', value: 'default' },
                },
              ],
            },
          },
          {
            kind: 'InlineFragment',
            typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'SelectFilter' } },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'name' } },
                { kind: 'Field', name: { kind: 'Name', value: 'values' } },
                {
                  kind: 'Field',
                  alias: { kind: 'Name', value: 'selectDefault' },
                  name: { kind: 'Name', value: 'default' },
                },
              ],
            },
          },
          {
            kind: 'InlineFragment',
            typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'TriStateFilter' } },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'name' } },
                {
                  kind: 'Field',
                  alias: { kind: 'Name', value: 'triDefault' },
                  name: { kind: 'Name', value: 'default' },
                },
              ],
            },
          },
          {
            kind: 'InlineFragment',
            typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'SortFilter' } },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'name' } },
                { kind: 'Field', name: { kind: 'Name', value: 'values' } },
                {
                  kind: 'Field',
                  alias: { kind: 'Name', value: 'sortDefault' },
                  name: { kind: 'Name', value: 'default' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'Field', name: { kind: 'Name', value: 'index' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'ascending' } },
                    ],
                  },
                },
              ],
            },
          },
          {
            kind: 'InlineFragment',
            typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'HeaderFilter' } },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [{ kind: 'Field', name: { kind: 'Name', value: 'name' } }],
            },
          },
          {
            kind: 'InlineFragment',
            typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'SeparatorFilter' } },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [{ kind: 'Field', name: { kind: 'Name', value: 'name' } }],
            },
          },
          {
            kind: 'InlineFragment',
            typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'GroupFilter' } },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [{ kind: 'Field', name: { kind: 'Name', value: 'name' } }],
            },
          },
        ],
      },
    },
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonSourceFilterLevel1' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'Filter' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'FragmentSpread', name: { kind: 'Name', value: 'NihonSourceFilterLeaf' } },
          {
            kind: 'InlineFragment',
            typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'GroupFilter' } },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'filters' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      {
                        kind: 'FragmentSpread',
                        name: { kind: 'Name', value: 'NihonSourceFilterLeaf' },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonSourceFilterLevel2' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'Filter' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'FragmentSpread', name: { kind: 'Name', value: 'NihonSourceFilterLeaf' } },
          {
            kind: 'InlineFragment',
            typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'GroupFilter' } },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'filters' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      {
                        kind: 'FragmentSpread',
                        name: { kind: 'Name', value: 'NihonSourceFilterLevel1' },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<NihonSourceFilterLevel3Fragment, unknown>;
export const NihonSourceFilterLevel4FragmentDoc = {
  kind: 'Document',
  definitions: [
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonSourceFilterLevel4' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'Filter' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'FragmentSpread', name: { kind: 'Name', value: 'NihonSourceFilterLeaf' } },
          {
            kind: 'InlineFragment',
            typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'GroupFilter' } },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'filters' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      {
                        kind: 'FragmentSpread',
                        name: { kind: 'Name', value: 'NihonSourceFilterLevel3' },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonSourceFilterLeaf' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'Filter' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'Field', name: { kind: 'Name', value: '__typename' } },
          {
            kind: 'InlineFragment',
            typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'TextFilter' } },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'name' } },
                {
                  kind: 'Field',
                  alias: { kind: 'Name', value: 'textDefault' },
                  name: { kind: 'Name', value: 'default' },
                },
              ],
            },
          },
          {
            kind: 'InlineFragment',
            typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'CheckBoxFilter' } },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'name' } },
                {
                  kind: 'Field',
                  alias: { kind: 'Name', value: 'checkBoxDefault' },
                  name: { kind: 'Name', value: 'default' },
                },
              ],
            },
          },
          {
            kind: 'InlineFragment',
            typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'SelectFilter' } },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'name' } },
                { kind: 'Field', name: { kind: 'Name', value: 'values' } },
                {
                  kind: 'Field',
                  alias: { kind: 'Name', value: 'selectDefault' },
                  name: { kind: 'Name', value: 'default' },
                },
              ],
            },
          },
          {
            kind: 'InlineFragment',
            typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'TriStateFilter' } },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'name' } },
                {
                  kind: 'Field',
                  alias: { kind: 'Name', value: 'triDefault' },
                  name: { kind: 'Name', value: 'default' },
                },
              ],
            },
          },
          {
            kind: 'InlineFragment',
            typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'SortFilter' } },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'name' } },
                { kind: 'Field', name: { kind: 'Name', value: 'values' } },
                {
                  kind: 'Field',
                  alias: { kind: 'Name', value: 'sortDefault' },
                  name: { kind: 'Name', value: 'default' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'Field', name: { kind: 'Name', value: 'index' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'ascending' } },
                    ],
                  },
                },
              ],
            },
          },
          {
            kind: 'InlineFragment',
            typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'HeaderFilter' } },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [{ kind: 'Field', name: { kind: 'Name', value: 'name' } }],
            },
          },
          {
            kind: 'InlineFragment',
            typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'SeparatorFilter' } },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [{ kind: 'Field', name: { kind: 'Name', value: 'name' } }],
            },
          },
          {
            kind: 'InlineFragment',
            typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'GroupFilter' } },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [{ kind: 'Field', name: { kind: 'Name', value: 'name' } }],
            },
          },
        ],
      },
    },
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonSourceFilterLevel1' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'Filter' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'FragmentSpread', name: { kind: 'Name', value: 'NihonSourceFilterLeaf' } },
          {
            kind: 'InlineFragment',
            typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'GroupFilter' } },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'filters' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      {
                        kind: 'FragmentSpread',
                        name: { kind: 'Name', value: 'NihonSourceFilterLeaf' },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonSourceFilterLevel2' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'Filter' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'FragmentSpread', name: { kind: 'Name', value: 'NihonSourceFilterLeaf' } },
          {
            kind: 'InlineFragment',
            typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'GroupFilter' } },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'filters' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      {
                        kind: 'FragmentSpread',
                        name: { kind: 'Name', value: 'NihonSourceFilterLevel1' },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonSourceFilterLevel3' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'Filter' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'FragmentSpread', name: { kind: 'Name', value: 'NihonSourceFilterLeaf' } },
          {
            kind: 'InlineFragment',
            typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'GroupFilter' } },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'filters' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      {
                        kind: 'FragmentSpread',
                        name: { kind: 'Name', value: 'NihonSourceFilterLevel2' },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<NihonSourceFilterLevel4Fragment, unknown>;
export const NihonSourceFilterLevel5FragmentDoc = {
  kind: 'Document',
  definitions: [
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonSourceFilterLevel5' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'Filter' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'FragmentSpread', name: { kind: 'Name', value: 'NihonSourceFilterLeaf' } },
          {
            kind: 'InlineFragment',
            typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'GroupFilter' } },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'filters' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      {
                        kind: 'FragmentSpread',
                        name: { kind: 'Name', value: 'NihonSourceFilterLevel4' },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonSourceFilterLeaf' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'Filter' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'Field', name: { kind: 'Name', value: '__typename' } },
          {
            kind: 'InlineFragment',
            typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'TextFilter' } },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'name' } },
                {
                  kind: 'Field',
                  alias: { kind: 'Name', value: 'textDefault' },
                  name: { kind: 'Name', value: 'default' },
                },
              ],
            },
          },
          {
            kind: 'InlineFragment',
            typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'CheckBoxFilter' } },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'name' } },
                {
                  kind: 'Field',
                  alias: { kind: 'Name', value: 'checkBoxDefault' },
                  name: { kind: 'Name', value: 'default' },
                },
              ],
            },
          },
          {
            kind: 'InlineFragment',
            typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'SelectFilter' } },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'name' } },
                { kind: 'Field', name: { kind: 'Name', value: 'values' } },
                {
                  kind: 'Field',
                  alias: { kind: 'Name', value: 'selectDefault' },
                  name: { kind: 'Name', value: 'default' },
                },
              ],
            },
          },
          {
            kind: 'InlineFragment',
            typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'TriStateFilter' } },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'name' } },
                {
                  kind: 'Field',
                  alias: { kind: 'Name', value: 'triDefault' },
                  name: { kind: 'Name', value: 'default' },
                },
              ],
            },
          },
          {
            kind: 'InlineFragment',
            typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'SortFilter' } },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'name' } },
                { kind: 'Field', name: { kind: 'Name', value: 'values' } },
                {
                  kind: 'Field',
                  alias: { kind: 'Name', value: 'sortDefault' },
                  name: { kind: 'Name', value: 'default' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'Field', name: { kind: 'Name', value: 'index' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'ascending' } },
                    ],
                  },
                },
              ],
            },
          },
          {
            kind: 'InlineFragment',
            typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'HeaderFilter' } },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [{ kind: 'Field', name: { kind: 'Name', value: 'name' } }],
            },
          },
          {
            kind: 'InlineFragment',
            typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'SeparatorFilter' } },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [{ kind: 'Field', name: { kind: 'Name', value: 'name' } }],
            },
          },
          {
            kind: 'InlineFragment',
            typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'GroupFilter' } },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [{ kind: 'Field', name: { kind: 'Name', value: 'name' } }],
            },
          },
        ],
      },
    },
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonSourceFilterLevel1' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'Filter' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'FragmentSpread', name: { kind: 'Name', value: 'NihonSourceFilterLeaf' } },
          {
            kind: 'InlineFragment',
            typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'GroupFilter' } },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'filters' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      {
                        kind: 'FragmentSpread',
                        name: { kind: 'Name', value: 'NihonSourceFilterLeaf' },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonSourceFilterLevel2' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'Filter' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'FragmentSpread', name: { kind: 'Name', value: 'NihonSourceFilterLeaf' } },
          {
            kind: 'InlineFragment',
            typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'GroupFilter' } },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'filters' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      {
                        kind: 'FragmentSpread',
                        name: { kind: 'Name', value: 'NihonSourceFilterLevel1' },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonSourceFilterLevel3' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'Filter' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'FragmentSpread', name: { kind: 'Name', value: 'NihonSourceFilterLeaf' } },
          {
            kind: 'InlineFragment',
            typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'GroupFilter' } },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'filters' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      {
                        kind: 'FragmentSpread',
                        name: { kind: 'Name', value: 'NihonSourceFilterLevel2' },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonSourceFilterLevel4' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'Filter' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'FragmentSpread', name: { kind: 'Name', value: 'NihonSourceFilterLeaf' } },
          {
            kind: 'InlineFragment',
            typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'GroupFilter' } },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'filters' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      {
                        kind: 'FragmentSpread',
                        name: { kind: 'Name', value: 'NihonSourceFilterLevel3' },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<NihonSourceFilterLevel5Fragment, unknown>;
export const NihonExtensionFieldsFragmentDoc = {
  kind: 'Document',
  definitions: [
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonExtensionFields' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'ExtensionType' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'Field', name: { kind: 'Name', value: 'pkgName' } },
          { kind: 'Field', name: { kind: 'Name', value: 'name' } },
          { kind: 'Field', name: { kind: 'Name', value: 'lang' } },
          { kind: 'Field', name: { kind: 'Name', value: 'versionName' } },
          { kind: 'Field', name: { kind: 'Name', value: 'versionCodeLong' } },
          { kind: 'Field', name: { kind: 'Name', value: 'hasUpdate' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isInstalled' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isObsolete' } },
          { kind: 'Field', name: { kind: 'Name', value: 'iconUrl' } },
          { kind: 'Field', name: { kind: 'Name', value: 'contentWarning' } },
          { kind: 'Field', name: { kind: 'Name', value: 'storeIndexUrl' } },
        ],
      },
    },
  ],
} as unknown as DocumentNode<NihonExtensionFieldsFragment, unknown>;
export const NihonSourceFieldsFragmentDoc = {
  kind: 'Document',
  definitions: [
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonSourceFields' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'SourceType' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'Field', name: { kind: 'Name', value: 'id' } },
          { kind: 'Field', name: { kind: 'Name', value: 'name' } },
          { kind: 'Field', name: { kind: 'Name', value: 'displayName' } },
          { kind: 'Field', name: { kind: 'Name', value: 'lang' } },
          { kind: 'Field', name: { kind: 'Name', value: 'iconUrl' } },
          { kind: 'Field', name: { kind: 'Name', value: 'contentWarning' } },
          { kind: 'Field', name: { kind: 'Name', value: 'supportsLatest' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isConfigurable' } },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'extension' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'pkgName' } },
                { kind: 'Field', name: { kind: 'Name', value: 'name' } },
              ],
            },
          },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'meta' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'sourceId' } },
                { kind: 'Field', name: { kind: 'Name', value: 'key' } },
                { kind: 'Field', name: { kind: 'Name', value: 'value' } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<NihonSourceFieldsFragment, unknown>;
export const NihonServerSettingsFragmentDoc = {
  kind: 'Document',
  definitions: [
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonServerSettings' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'SettingsType' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'Field', name: { kind: 'Name', value: 'ip' } },
          { kind: 'Field', name: { kind: 'Name', value: 'port' } },
          { kind: 'Field', name: { kind: 'Name', value: 'webUIInterface' } },
          { kind: 'Field', name: { kind: 'Name', value: 'webUIFlavor' } },
          { kind: 'Field', name: { kind: 'Name', value: 'webUIChannel' } },
          { kind: 'Field', name: { kind: 'Name', value: 'webUIUpdateCheckInterval' } },
          { kind: 'Field', name: { kind: 'Name', value: 'initialOpenInBrowserEnabled' } },
          { kind: 'Field', name: { kind: 'Name', value: 'systemTrayEnabled' } },
          { kind: 'Field', name: { kind: 'Name', value: 'kcefEnabled' } },
          { kind: 'Field', name: { kind: 'Name', value: 'downloadsPath' } },
          { kind: 'Field', name: { kind: 'Name', value: 'downloadAsCbz' } },
          { kind: 'Field', name: { kind: 'Name', value: 'autoDownloadNewChapters' } },
          { kind: 'Field', name: { kind: 'Name', value: 'autoDownloadNewChaptersLimit' } },
          { kind: 'Field', name: { kind: 'Name', value: 'globalUpdateInterval' } },
          { kind: 'Field', name: { kind: 'Name', value: 'maxSourcesInParallel' } },
          { kind: 'Field', name: { kind: 'Name', value: 'backupPath' } },
          { kind: 'Field', name: { kind: 'Name', value: 'backupInterval' } },
          { kind: 'Field', name: { kind: 'Name', value: 'backupTime' } },
          { kind: 'Field', name: { kind: 'Name', value: 'backupTTL' } },
          { kind: 'Field', name: { kind: 'Name', value: 'autoBackupIncludeManga' } },
          { kind: 'Field', name: { kind: 'Name', value: 'autoBackupIncludeCategories' } },
          { kind: 'Field', name: { kind: 'Name', value: 'autoBackupIncludeChapters' } },
          { kind: 'Field', name: { kind: 'Name', value: 'autoBackupIncludeHistory' } },
          { kind: 'Field', name: { kind: 'Name', value: 'autoBackupIncludeTracking' } },
          { kind: 'Field', name: { kind: 'Name', value: 'autoBackupIncludeClientData' } },
          { kind: 'Field', name: { kind: 'Name', value: 'autoBackupIncludeServerSettings' } },
          { kind: 'Field', name: { kind: 'Name', value: 'excludeCompleted' } },
          { kind: 'Field', name: { kind: 'Name', value: 'excludeNotStarted' } },
          { kind: 'Field', name: { kind: 'Name', value: 'excludeUnreadChapters' } },
          { kind: 'Field', name: { kind: 'Name', value: 'excludeEntryWithUnreadChapters' } },
          { kind: 'Field', name: { kind: 'Name', value: 'updateMangas' } },
          { kind: 'Field', name: { kind: 'Name', value: 'debugLogsEnabled' } },
        ],
      },
    },
  ],
} as unknown as DocumentNode<NihonServerSettingsFragment, unknown>;
export const NihonExtensionStoreFieldsFragmentDoc = {
  kind: 'Document',
  definitions: [
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonExtensionStoreFields' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'ExtensionStoreType' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'Field', name: { kind: 'Name', value: 'indexUrl' } },
          { kind: 'Field', name: { kind: 'Name', value: 'name' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isLegacy' } },
          { kind: 'Field', name: { kind: 'Name', value: 'extensionListUrl' } },
          { kind: 'Field', name: { kind: 'Name', value: 'badgeLabel' } },
          { kind: 'Field', name: { kind: 'Name', value: 'contactWebsite' } },
          { kind: 'Field', name: { kind: 'Name', value: 'signingKey' } },
        ],
      },
    },
  ],
} as unknown as DocumentNode<NihonExtensionStoreFieldsFragment, unknown>;
export const NihonServerInfoDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'query',
      name: { kind: 'Name', value: 'NihonServerInfo' },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'aboutServer' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'name' } },
                { kind: 'Field', name: { kind: 'Name', value: 'version' } },
                { kind: 'Field', name: { kind: 'Name', value: 'buildType' } },
                { kind: 'Field', name: { kind: 'Name', value: 'buildTime' } },
                { kind: 'Field', name: { kind: 'Name', value: 'github' } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<NihonServerInfoQuery, NihonServerInfoQueryVariables>;
export const NihonCreateBackupDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'mutation',
      name: { kind: 'Name', value: 'NihonCreateBackup' },
      variableDefinitions: [
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'flags' } },
          type: {
            kind: 'NonNullType',
            type: { kind: 'NamedType', name: { kind: 'Name', value: 'PartialBackupFlagsInput' } },
          },
        },
      ],
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'createBackup' },
            arguments: [
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'input' },
                value: {
                  kind: 'ObjectValue',
                  fields: [
                    {
                      kind: 'ObjectField',
                      name: { kind: 'Name', value: 'flags' },
                      value: { kind: 'Variable', name: { kind: 'Name', value: 'flags' } },
                    },
                  ],
                },
              },
            ],
            selectionSet: {
              kind: 'SelectionSet',
              selections: [{ kind: 'Field', name: { kind: 'Name', value: 'url' } }],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<NihonCreateBackupMutation, NihonCreateBackupMutationVariables>;
export const NihonValidateBackupDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'query',
      name: { kind: 'Name', value: 'NihonValidateBackup' },
      variableDefinitions: [
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'backup' } },
          type: {
            kind: 'NonNullType',
            type: { kind: 'NamedType', name: { kind: 'Name', value: 'Upload' } },
          },
        },
      ],
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'validateBackup' },
            arguments: [
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'input' },
                value: {
                  kind: 'ObjectValue',
                  fields: [
                    {
                      kind: 'ObjectField',
                      name: { kind: 'Name', value: 'backup' },
                      value: { kind: 'Variable', name: { kind: 'Name', value: 'backup' } },
                    },
                  ],
                },
              },
            ],
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'missingSources' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'Field', name: { kind: 'Name', value: 'id' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'name' } },
                    ],
                  },
                },
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'missingTrackers' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [{ kind: 'Field', name: { kind: 'Name', value: 'name' } }],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<NihonValidateBackupQuery, NihonValidateBackupQueryVariables>;
export const NihonRestoreBackupDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'mutation',
      name: { kind: 'Name', value: 'NihonRestoreBackup' },
      variableDefinitions: [
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'backup' } },
          type: {
            kind: 'NonNullType',
            type: { kind: 'NamedType', name: { kind: 'Name', value: 'Upload' } },
          },
        },
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'flags' } },
          type: {
            kind: 'NonNullType',
            type: { kind: 'NamedType', name: { kind: 'Name', value: 'PartialBackupFlagsInput' } },
          },
        },
      ],
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'restoreBackup' },
            arguments: [
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'input' },
                value: {
                  kind: 'ObjectValue',
                  fields: [
                    {
                      kind: 'ObjectField',
                      name: { kind: 'Name', value: 'backup' },
                      value: { kind: 'Variable', name: { kind: 'Name', value: 'backup' } },
                    },
                    {
                      kind: 'ObjectField',
                      name: { kind: 'Name', value: 'flags' },
                      value: { kind: 'Variable', name: { kind: 'Name', value: 'flags' } },
                    },
                  ],
                },
              },
            ],
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'id' } },
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'status' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'Field', name: { kind: 'Name', value: 'state' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'mangaProgress' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'totalManga' } },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<NihonRestoreBackupMutation, NihonRestoreBackupMutationVariables>;
export const NihonRestoreStatusDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'query',
      name: { kind: 'Name', value: 'NihonRestoreStatus' },
      variableDefinitions: [
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'id' } },
          type: {
            kind: 'NonNullType',
            type: { kind: 'NamedType', name: { kind: 'Name', value: 'String' } },
          },
        },
      ],
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'restoreStatus' },
            arguments: [
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'id' },
                value: { kind: 'Variable', name: { kind: 'Name', value: 'id' } },
              },
            ],
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'state' } },
                { kind: 'Field', name: { kind: 'Name', value: 'mangaProgress' } },
                { kind: 'Field', name: { kind: 'Name', value: 'totalManga' } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<NihonRestoreStatusQuery, NihonRestoreStatusQueryVariables>;
export const NihonActivityChaptersDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'query',
      name: { kind: 'Name', value: 'NihonActivityChapters' },
      variableDefinitions: [
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'filter' } },
          type: {
            kind: 'NonNullType',
            type: { kind: 'NamedType', name: { kind: 'Name', value: 'ChapterFilterInput' } },
          },
        },
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'order' } },
          type: {
            kind: 'NonNullType',
            type: {
              kind: 'ListType',
              type: {
                kind: 'NonNullType',
                type: { kind: 'NamedType', name: { kind: 'Name', value: 'ChapterOrderInput' } },
              },
            },
          },
        },
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'offset' } },
          type: {
            kind: 'NonNullType',
            type: { kind: 'NamedType', name: { kind: 'Name', value: 'Int' } },
          },
        },
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'first' } },
          type: {
            kind: 'NonNullType',
            type: { kind: 'NamedType', name: { kind: 'Name', value: 'Int' } },
          },
        },
      ],
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'chapters' },
            arguments: [
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'filter' },
                value: { kind: 'Variable', name: { kind: 'Name', value: 'filter' } },
              },
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'order' },
                value: { kind: 'Variable', name: { kind: 'Name', value: 'order' } },
              },
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'offset' },
                value: { kind: 'Variable', name: { kind: 'Name', value: 'offset' } },
              },
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'first' },
                value: { kind: 'Variable', name: { kind: 'Name', value: 'first' } },
              },
            ],
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'nodes' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      {
                        kind: 'FragmentSpread',
                        name: { kind: 'Name', value: 'NihonActivityChapter' },
                      },
                    ],
                  },
                },
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'pageInfo' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [{ kind: 'Field', name: { kind: 'Name', value: 'hasNextPage' } }],
                  },
                },
                { kind: 'Field', name: { kind: 'Name', value: 'totalCount' } },
              ],
            },
          },
        ],
      },
    },
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonChapter' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'ChapterType' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'Field', name: { kind: 'Name', value: 'id' } },
          { kind: 'Field', name: { kind: 'Name', value: 'mangaId' } },
          { kind: 'Field', name: { kind: 'Name', value: 'chapterNumber' } },
          { kind: 'Field', name: { kind: 'Name', value: 'name' } },
          { kind: 'Field', name: { kind: 'Name', value: 'uploadDate' } },
          { kind: 'Field', name: { kind: 'Name', value: 'scanlator' } },
          { kind: 'Field', name: { kind: 'Name', value: 'sourceOrder' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isRead' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isBookmarked' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isDownloaded' } },
          { kind: 'Field', name: { kind: 'Name', value: 'lastPageRead' } },
          { kind: 'Field', name: { kind: 'Name', value: 'pageCount' } },
        ],
      },
    },
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonMangaCard' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'MangaType' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'Field', name: { kind: 'Name', value: 'id' } },
          { kind: 'Field', name: { kind: 'Name', value: 'title' } },
          { kind: 'Field', name: { kind: 'Name', value: 'initialized' } },
          { kind: 'Field', name: { kind: 'Name', value: 'thumbnailUrl' } },
          { kind: 'Field', name: { kind: 'Name', value: 'thumbnailUrlLastFetched' } },
          { kind: 'Field', name: { kind: 'Name', value: 'inLibrary' } },
          { kind: 'Field', name: { kind: 'Name', value: 'inLibraryAt' } },
          { kind: 'Field', name: { kind: 'Name', value: 'unreadCount' } },
          { kind: 'Field', name: { kind: 'Name', value: 'downloadCount' } },
          { kind: 'Field', name: { kind: 'Name', value: 'bookmarkCount' } },
          { kind: 'Field', name: { kind: 'Name', value: 'status' } },
          { kind: 'Field', name: { kind: 'Name', value: 'chaptersLastFetchedAt' } },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'lastReadChapter' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'lastReadAt' } },
                { kind: 'Field', name: { kind: 'Name', value: 'lastPageRead' } },
              ],
            },
          },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'latestUploadedChapter' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [{ kind: 'Field', name: { kind: 'Name', value: 'uploadDate' } }],
            },
          },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'source' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'id' } },
                { kind: 'Field', name: { kind: 'Name', value: 'displayName' } },
                { kind: 'Field', name: { kind: 'Name', value: 'lang' } },
                { kind: 'Field', name: { kind: 'Name', value: 'contentWarning' } },
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'meta' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'Field', name: { kind: 'Name', value: 'sourceId' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'key' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'value' } },
                    ],
                  },
                },
              ],
            },
          },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'categories' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'nodes' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'Field', name: { kind: 'Name', value: 'id' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'name' } },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonActivityChapter' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'ChapterType' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'FragmentSpread', name: { kind: 'Name', value: 'NihonChapter' } },
          { kind: 'Field', name: { kind: 'Name', value: 'fetchedAt' } },
          { kind: 'Field', name: { kind: 'Name', value: 'lastReadAt' } },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'meta' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'key' } },
                { kind: 'Field', name: { kind: 'Name', value: 'value' } },
              ],
            },
          },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'manga' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'FragmentSpread', name: { kind: 'Name', value: 'NihonMangaCard' } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<NihonActivityChaptersQuery, NihonActivityChaptersQueryVariables>;
export const NihonActivityStatusDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'query',
      name: { kind: 'Name', value: 'NihonActivityStatus' },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'downloadStatus' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'FragmentSpread', name: { kind: 'Name', value: 'NihonDownloadStatus' } },
              ],
            },
          },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'updateStatus' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'isRunning' } },
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'completeJobs' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      {
                        kind: 'Field',
                        name: { kind: 'Name', value: 'mangas' },
                        selectionSet: {
                          kind: 'SelectionSet',
                          selections: [
                            {
                              kind: 'Field',
                              name: { kind: 'Name', value: 'nodes' },
                              selectionSet: {
                                kind: 'SelectionSet',
                                selections: [
                                  { kind: 'Field', name: { kind: 'Name', value: 'id' } },
                                  { kind: 'Field', name: { kind: 'Name', value: 'title' } },
                                ],
                              },
                            },
                          ],
                        },
                      },
                    ],
                  },
                },
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'failedJobs' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      {
                        kind: 'Field',
                        name: { kind: 'Name', value: 'mangas' },
                        selectionSet: {
                          kind: 'SelectionSet',
                          selections: [
                            {
                              kind: 'Field',
                              name: { kind: 'Name', value: 'nodes' },
                              selectionSet: {
                                kind: 'SelectionSet',
                                selections: [
                                  { kind: 'Field', name: { kind: 'Name', value: 'id' } },
                                  { kind: 'Field', name: { kind: 'Name', value: 'title' } },
                                ],
                              },
                            },
                          ],
                        },
                      },
                    ],
                  },
                },
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'pendingJobs' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      {
                        kind: 'Field',
                        name: { kind: 'Name', value: 'mangas' },
                        selectionSet: {
                          kind: 'SelectionSet',
                          selections: [
                            {
                              kind: 'Field',
                              name: { kind: 'Name', value: 'nodes' },
                              selectionSet: {
                                kind: 'SelectionSet',
                                selections: [
                                  { kind: 'Field', name: { kind: 'Name', value: 'id' } },
                                  { kind: 'Field', name: { kind: 'Name', value: 'title' } },
                                ],
                              },
                            },
                          ],
                        },
                      },
                    ],
                  },
                },
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'runningJobs' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      {
                        kind: 'Field',
                        name: { kind: 'Name', value: 'mangas' },
                        selectionSet: {
                          kind: 'SelectionSet',
                          selections: [
                            {
                              kind: 'Field',
                              name: { kind: 'Name', value: 'nodes' },
                              selectionSet: {
                                kind: 'SelectionSet',
                                selections: [
                                  { kind: 'Field', name: { kind: 'Name', value: 'id' } },
                                  { kind: 'Field', name: { kind: 'Name', value: 'title' } },
                                ],
                              },
                            },
                          ],
                        },
                      },
                    ],
                  },
                },
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'skippedJobs' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      {
                        kind: 'Field',
                        name: { kind: 'Name', value: 'mangas' },
                        selectionSet: {
                          kind: 'SelectionSet',
                          selections: [
                            {
                              kind: 'Field',
                              name: { kind: 'Name', value: 'nodes' },
                              selectionSet: {
                                kind: 'SelectionSet',
                                selections: [
                                  { kind: 'Field', name: { kind: 'Name', value: 'id' } },
                                  { kind: 'Field', name: { kind: 'Name', value: 'title' } },
                                ],
                              },
                            },
                          ],
                        },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonChapter' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'ChapterType' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'Field', name: { kind: 'Name', value: 'id' } },
          { kind: 'Field', name: { kind: 'Name', value: 'mangaId' } },
          { kind: 'Field', name: { kind: 'Name', value: 'chapterNumber' } },
          { kind: 'Field', name: { kind: 'Name', value: 'name' } },
          { kind: 'Field', name: { kind: 'Name', value: 'uploadDate' } },
          { kind: 'Field', name: { kind: 'Name', value: 'scanlator' } },
          { kind: 'Field', name: { kind: 'Name', value: 'sourceOrder' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isRead' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isBookmarked' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isDownloaded' } },
          { kind: 'Field', name: { kind: 'Name', value: 'lastPageRead' } },
          { kind: 'Field', name: { kind: 'Name', value: 'pageCount' } },
        ],
      },
    },
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonMangaCard' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'MangaType' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'Field', name: { kind: 'Name', value: 'id' } },
          { kind: 'Field', name: { kind: 'Name', value: 'title' } },
          { kind: 'Field', name: { kind: 'Name', value: 'initialized' } },
          { kind: 'Field', name: { kind: 'Name', value: 'thumbnailUrl' } },
          { kind: 'Field', name: { kind: 'Name', value: 'thumbnailUrlLastFetched' } },
          { kind: 'Field', name: { kind: 'Name', value: 'inLibrary' } },
          { kind: 'Field', name: { kind: 'Name', value: 'inLibraryAt' } },
          { kind: 'Field', name: { kind: 'Name', value: 'unreadCount' } },
          { kind: 'Field', name: { kind: 'Name', value: 'downloadCount' } },
          { kind: 'Field', name: { kind: 'Name', value: 'bookmarkCount' } },
          { kind: 'Field', name: { kind: 'Name', value: 'status' } },
          { kind: 'Field', name: { kind: 'Name', value: 'chaptersLastFetchedAt' } },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'lastReadChapter' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'lastReadAt' } },
                { kind: 'Field', name: { kind: 'Name', value: 'lastPageRead' } },
              ],
            },
          },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'latestUploadedChapter' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [{ kind: 'Field', name: { kind: 'Name', value: 'uploadDate' } }],
            },
          },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'source' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'id' } },
                { kind: 'Field', name: { kind: 'Name', value: 'displayName' } },
                { kind: 'Field', name: { kind: 'Name', value: 'lang' } },
                { kind: 'Field', name: { kind: 'Name', value: 'contentWarning' } },
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'meta' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'Field', name: { kind: 'Name', value: 'sourceId' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'key' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'value' } },
                    ],
                  },
                },
              ],
            },
          },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'categories' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'nodes' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'Field', name: { kind: 'Name', value: 'id' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'name' } },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonDownloadStatus' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'DownloadStatus' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'Field', name: { kind: 'Name', value: 'state' } },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'queue' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'position' } },
                { kind: 'Field', name: { kind: 'Name', value: 'progress' } },
                { kind: 'Field', name: { kind: 'Name', value: 'state' } },
                { kind: 'Field', name: { kind: 'Name', value: 'tries' } },
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'chapter' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'FragmentSpread', name: { kind: 'Name', value: 'NihonChapter' } },
                    ],
                  },
                },
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'manga' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'FragmentSpread', name: { kind: 'Name', value: 'NihonMangaCard' } },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<NihonActivityStatusQuery, NihonActivityStatusQueryVariables>;
export const NihonUpdateLibraryDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'mutation',
      name: { kind: 'Name', value: 'NihonUpdateLibrary' },
      variableDefinitions: [
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'categories' } },
          type: {
            kind: 'ListType',
            type: {
              kind: 'NonNullType',
              type: { kind: 'NamedType', name: { kind: 'Name', value: 'Int' } },
            },
          },
        },
      ],
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'updateLibrary' },
            arguments: [
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'input' },
                value: {
                  kind: 'ObjectValue',
                  fields: [
                    {
                      kind: 'ObjectField',
                      name: { kind: 'Name', value: 'categories' },
                      value: { kind: 'Variable', name: { kind: 'Name', value: 'categories' } },
                    },
                  ],
                },
              },
            ],
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'updateStatus' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      {
                        kind: 'Field',
                        name: { kind: 'Name', value: 'jobsInfo' },
                        selectionSet: {
                          kind: 'SelectionSet',
                          selections: [
                            { kind: 'Field', name: { kind: 'Name', value: 'isRunning' } },
                            { kind: 'Field', name: { kind: 'Name', value: 'finishedJobs' } },
                            { kind: 'Field', name: { kind: 'Name', value: 'totalJobs' } },
                          ],
                        },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<NihonUpdateLibraryMutation, NihonUpdateLibraryMutationVariables>;
export const NihonStopUpdateDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'mutation',
      name: { kind: 'Name', value: 'NihonStopUpdate' },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'updateStop' },
            arguments: [
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'input' },
                value: { kind: 'ObjectValue', fields: [] },
              },
            ],
            selectionSet: {
              kind: 'SelectionSet',
              selections: [{ kind: 'Field', name: { kind: 'Name', value: 'clientMutationId' } }],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<NihonStopUpdateMutation, NihonStopUpdateMutationVariables>;
export const NihonEnqueueDownloadsDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'mutation',
      name: { kind: 'Name', value: 'NihonEnqueueDownloads' },
      variableDefinitions: [
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'ids' } },
          type: {
            kind: 'NonNullType',
            type: {
              kind: 'ListType',
              type: {
                kind: 'NonNullType',
                type: { kind: 'NamedType', name: { kind: 'Name', value: 'Int' } },
              },
            },
          },
        },
      ],
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'enqueueChapterDownloads' },
            arguments: [
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'input' },
                value: {
                  kind: 'ObjectValue',
                  fields: [
                    {
                      kind: 'ObjectField',
                      name: { kind: 'Name', value: 'ids' },
                      value: { kind: 'Variable', name: { kind: 'Name', value: 'ids' } },
                    },
                  ],
                },
              },
            ],
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'downloadStatus' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      {
                        kind: 'FragmentSpread',
                        name: { kind: 'Name', value: 'NihonDownloadStatus' },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonChapter' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'ChapterType' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'Field', name: { kind: 'Name', value: 'id' } },
          { kind: 'Field', name: { kind: 'Name', value: 'mangaId' } },
          { kind: 'Field', name: { kind: 'Name', value: 'chapterNumber' } },
          { kind: 'Field', name: { kind: 'Name', value: 'name' } },
          { kind: 'Field', name: { kind: 'Name', value: 'uploadDate' } },
          { kind: 'Field', name: { kind: 'Name', value: 'scanlator' } },
          { kind: 'Field', name: { kind: 'Name', value: 'sourceOrder' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isRead' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isBookmarked' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isDownloaded' } },
          { kind: 'Field', name: { kind: 'Name', value: 'lastPageRead' } },
          { kind: 'Field', name: { kind: 'Name', value: 'pageCount' } },
        ],
      },
    },
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonMangaCard' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'MangaType' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'Field', name: { kind: 'Name', value: 'id' } },
          { kind: 'Field', name: { kind: 'Name', value: 'title' } },
          { kind: 'Field', name: { kind: 'Name', value: 'initialized' } },
          { kind: 'Field', name: { kind: 'Name', value: 'thumbnailUrl' } },
          { kind: 'Field', name: { kind: 'Name', value: 'thumbnailUrlLastFetched' } },
          { kind: 'Field', name: { kind: 'Name', value: 'inLibrary' } },
          { kind: 'Field', name: { kind: 'Name', value: 'inLibraryAt' } },
          { kind: 'Field', name: { kind: 'Name', value: 'unreadCount' } },
          { kind: 'Field', name: { kind: 'Name', value: 'downloadCount' } },
          { kind: 'Field', name: { kind: 'Name', value: 'bookmarkCount' } },
          { kind: 'Field', name: { kind: 'Name', value: 'status' } },
          { kind: 'Field', name: { kind: 'Name', value: 'chaptersLastFetchedAt' } },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'lastReadChapter' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'lastReadAt' } },
                { kind: 'Field', name: { kind: 'Name', value: 'lastPageRead' } },
              ],
            },
          },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'latestUploadedChapter' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [{ kind: 'Field', name: { kind: 'Name', value: 'uploadDate' } }],
            },
          },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'source' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'id' } },
                { kind: 'Field', name: { kind: 'Name', value: 'displayName' } },
                { kind: 'Field', name: { kind: 'Name', value: 'lang' } },
                { kind: 'Field', name: { kind: 'Name', value: 'contentWarning' } },
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'meta' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'Field', name: { kind: 'Name', value: 'sourceId' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'key' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'value' } },
                    ],
                  },
                },
              ],
            },
          },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'categories' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'nodes' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'Field', name: { kind: 'Name', value: 'id' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'name' } },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonDownloadStatus' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'DownloadStatus' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'Field', name: { kind: 'Name', value: 'state' } },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'queue' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'position' } },
                { kind: 'Field', name: { kind: 'Name', value: 'progress' } },
                { kind: 'Field', name: { kind: 'Name', value: 'state' } },
                { kind: 'Field', name: { kind: 'Name', value: 'tries' } },
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'chapter' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'FragmentSpread', name: { kind: 'Name', value: 'NihonChapter' } },
                    ],
                  },
                },
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'manga' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'FragmentSpread', name: { kind: 'Name', value: 'NihonMangaCard' } },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<NihonEnqueueDownloadsMutation, NihonEnqueueDownloadsMutationVariables>;
export const NihonDequeueDownloadsDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'mutation',
      name: { kind: 'Name', value: 'NihonDequeueDownloads' },
      variableDefinitions: [
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'ids' } },
          type: {
            kind: 'NonNullType',
            type: {
              kind: 'ListType',
              type: {
                kind: 'NonNullType',
                type: { kind: 'NamedType', name: { kind: 'Name', value: 'Int' } },
              },
            },
          },
        },
      ],
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'dequeueChapterDownloads' },
            arguments: [
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'input' },
                value: {
                  kind: 'ObjectValue',
                  fields: [
                    {
                      kind: 'ObjectField',
                      name: { kind: 'Name', value: 'ids' },
                      value: { kind: 'Variable', name: { kind: 'Name', value: 'ids' } },
                    },
                  ],
                },
              },
            ],
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'downloadStatus' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      {
                        kind: 'FragmentSpread',
                        name: { kind: 'Name', value: 'NihonDownloadStatus' },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonChapter' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'ChapterType' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'Field', name: { kind: 'Name', value: 'id' } },
          { kind: 'Field', name: { kind: 'Name', value: 'mangaId' } },
          { kind: 'Field', name: { kind: 'Name', value: 'chapterNumber' } },
          { kind: 'Field', name: { kind: 'Name', value: 'name' } },
          { kind: 'Field', name: { kind: 'Name', value: 'uploadDate' } },
          { kind: 'Field', name: { kind: 'Name', value: 'scanlator' } },
          { kind: 'Field', name: { kind: 'Name', value: 'sourceOrder' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isRead' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isBookmarked' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isDownloaded' } },
          { kind: 'Field', name: { kind: 'Name', value: 'lastPageRead' } },
          { kind: 'Field', name: { kind: 'Name', value: 'pageCount' } },
        ],
      },
    },
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonMangaCard' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'MangaType' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'Field', name: { kind: 'Name', value: 'id' } },
          { kind: 'Field', name: { kind: 'Name', value: 'title' } },
          { kind: 'Field', name: { kind: 'Name', value: 'initialized' } },
          { kind: 'Field', name: { kind: 'Name', value: 'thumbnailUrl' } },
          { kind: 'Field', name: { kind: 'Name', value: 'thumbnailUrlLastFetched' } },
          { kind: 'Field', name: { kind: 'Name', value: 'inLibrary' } },
          { kind: 'Field', name: { kind: 'Name', value: 'inLibraryAt' } },
          { kind: 'Field', name: { kind: 'Name', value: 'unreadCount' } },
          { kind: 'Field', name: { kind: 'Name', value: 'downloadCount' } },
          { kind: 'Field', name: { kind: 'Name', value: 'bookmarkCount' } },
          { kind: 'Field', name: { kind: 'Name', value: 'status' } },
          { kind: 'Field', name: { kind: 'Name', value: 'chaptersLastFetchedAt' } },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'lastReadChapter' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'lastReadAt' } },
                { kind: 'Field', name: { kind: 'Name', value: 'lastPageRead' } },
              ],
            },
          },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'latestUploadedChapter' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [{ kind: 'Field', name: { kind: 'Name', value: 'uploadDate' } }],
            },
          },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'source' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'id' } },
                { kind: 'Field', name: { kind: 'Name', value: 'displayName' } },
                { kind: 'Field', name: { kind: 'Name', value: 'lang' } },
                { kind: 'Field', name: { kind: 'Name', value: 'contentWarning' } },
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'meta' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'Field', name: { kind: 'Name', value: 'sourceId' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'key' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'value' } },
                    ],
                  },
                },
              ],
            },
          },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'categories' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'nodes' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'Field', name: { kind: 'Name', value: 'id' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'name' } },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonDownloadStatus' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'DownloadStatus' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'Field', name: { kind: 'Name', value: 'state' } },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'queue' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'position' } },
                { kind: 'Field', name: { kind: 'Name', value: 'progress' } },
                { kind: 'Field', name: { kind: 'Name', value: 'state' } },
                { kind: 'Field', name: { kind: 'Name', value: 'tries' } },
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'chapter' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'FragmentSpread', name: { kind: 'Name', value: 'NihonChapter' } },
                    ],
                  },
                },
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'manga' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'FragmentSpread', name: { kind: 'Name', value: 'NihonMangaCard' } },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<NihonDequeueDownloadsMutation, NihonDequeueDownloadsMutationVariables>;
export const NihonReorderDownloadDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'mutation',
      name: { kind: 'Name', value: 'NihonReorderDownload' },
      variableDefinitions: [
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'chapterId' } },
          type: {
            kind: 'NonNullType',
            type: { kind: 'NamedType', name: { kind: 'Name', value: 'Int' } },
          },
        },
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'to' } },
          type: {
            kind: 'NonNullType',
            type: { kind: 'NamedType', name: { kind: 'Name', value: 'Int' } },
          },
        },
      ],
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'reorderChapterDownload' },
            arguments: [
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'input' },
                value: {
                  kind: 'ObjectValue',
                  fields: [
                    {
                      kind: 'ObjectField',
                      name: { kind: 'Name', value: 'chapterId' },
                      value: { kind: 'Variable', name: { kind: 'Name', value: 'chapterId' } },
                    },
                    {
                      kind: 'ObjectField',
                      name: { kind: 'Name', value: 'to' },
                      value: { kind: 'Variable', name: { kind: 'Name', value: 'to' } },
                    },
                  ],
                },
              },
            ],
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'downloadStatus' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      {
                        kind: 'FragmentSpread',
                        name: { kind: 'Name', value: 'NihonDownloadStatus' },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonChapter' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'ChapterType' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'Field', name: { kind: 'Name', value: 'id' } },
          { kind: 'Field', name: { kind: 'Name', value: 'mangaId' } },
          { kind: 'Field', name: { kind: 'Name', value: 'chapterNumber' } },
          { kind: 'Field', name: { kind: 'Name', value: 'name' } },
          { kind: 'Field', name: { kind: 'Name', value: 'uploadDate' } },
          { kind: 'Field', name: { kind: 'Name', value: 'scanlator' } },
          { kind: 'Field', name: { kind: 'Name', value: 'sourceOrder' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isRead' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isBookmarked' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isDownloaded' } },
          { kind: 'Field', name: { kind: 'Name', value: 'lastPageRead' } },
          { kind: 'Field', name: { kind: 'Name', value: 'pageCount' } },
        ],
      },
    },
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonMangaCard' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'MangaType' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'Field', name: { kind: 'Name', value: 'id' } },
          { kind: 'Field', name: { kind: 'Name', value: 'title' } },
          { kind: 'Field', name: { kind: 'Name', value: 'initialized' } },
          { kind: 'Field', name: { kind: 'Name', value: 'thumbnailUrl' } },
          { kind: 'Field', name: { kind: 'Name', value: 'thumbnailUrlLastFetched' } },
          { kind: 'Field', name: { kind: 'Name', value: 'inLibrary' } },
          { kind: 'Field', name: { kind: 'Name', value: 'inLibraryAt' } },
          { kind: 'Field', name: { kind: 'Name', value: 'unreadCount' } },
          { kind: 'Field', name: { kind: 'Name', value: 'downloadCount' } },
          { kind: 'Field', name: { kind: 'Name', value: 'bookmarkCount' } },
          { kind: 'Field', name: { kind: 'Name', value: 'status' } },
          { kind: 'Field', name: { kind: 'Name', value: 'chaptersLastFetchedAt' } },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'lastReadChapter' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'lastReadAt' } },
                { kind: 'Field', name: { kind: 'Name', value: 'lastPageRead' } },
              ],
            },
          },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'latestUploadedChapter' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [{ kind: 'Field', name: { kind: 'Name', value: 'uploadDate' } }],
            },
          },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'source' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'id' } },
                { kind: 'Field', name: { kind: 'Name', value: 'displayName' } },
                { kind: 'Field', name: { kind: 'Name', value: 'lang' } },
                { kind: 'Field', name: { kind: 'Name', value: 'contentWarning' } },
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'meta' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'Field', name: { kind: 'Name', value: 'sourceId' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'key' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'value' } },
                    ],
                  },
                },
              ],
            },
          },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'categories' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'nodes' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'Field', name: { kind: 'Name', value: 'id' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'name' } },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonDownloadStatus' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'DownloadStatus' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'Field', name: { kind: 'Name', value: 'state' } },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'queue' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'position' } },
                { kind: 'Field', name: { kind: 'Name', value: 'progress' } },
                { kind: 'Field', name: { kind: 'Name', value: 'state' } },
                { kind: 'Field', name: { kind: 'Name', value: 'tries' } },
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'chapter' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'FragmentSpread', name: { kind: 'Name', value: 'NihonChapter' } },
                    ],
                  },
                },
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'manga' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'FragmentSpread', name: { kind: 'Name', value: 'NihonMangaCard' } },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<NihonReorderDownloadMutation, NihonReorderDownloadMutationVariables>;
export const NihonStartDownloadsDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'mutation',
      name: { kind: 'Name', value: 'NihonStartDownloads' },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'startDownloader' },
            arguments: [
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'input' },
                value: { kind: 'ObjectValue', fields: [] },
              },
            ],
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'downloadStatus' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      {
                        kind: 'FragmentSpread',
                        name: { kind: 'Name', value: 'NihonDownloadStatus' },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonChapter' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'ChapterType' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'Field', name: { kind: 'Name', value: 'id' } },
          { kind: 'Field', name: { kind: 'Name', value: 'mangaId' } },
          { kind: 'Field', name: { kind: 'Name', value: 'chapterNumber' } },
          { kind: 'Field', name: { kind: 'Name', value: 'name' } },
          { kind: 'Field', name: { kind: 'Name', value: 'uploadDate' } },
          { kind: 'Field', name: { kind: 'Name', value: 'scanlator' } },
          { kind: 'Field', name: { kind: 'Name', value: 'sourceOrder' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isRead' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isBookmarked' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isDownloaded' } },
          { kind: 'Field', name: { kind: 'Name', value: 'lastPageRead' } },
          { kind: 'Field', name: { kind: 'Name', value: 'pageCount' } },
        ],
      },
    },
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonMangaCard' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'MangaType' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'Field', name: { kind: 'Name', value: 'id' } },
          { kind: 'Field', name: { kind: 'Name', value: 'title' } },
          { kind: 'Field', name: { kind: 'Name', value: 'initialized' } },
          { kind: 'Field', name: { kind: 'Name', value: 'thumbnailUrl' } },
          { kind: 'Field', name: { kind: 'Name', value: 'thumbnailUrlLastFetched' } },
          { kind: 'Field', name: { kind: 'Name', value: 'inLibrary' } },
          { kind: 'Field', name: { kind: 'Name', value: 'inLibraryAt' } },
          { kind: 'Field', name: { kind: 'Name', value: 'unreadCount' } },
          { kind: 'Field', name: { kind: 'Name', value: 'downloadCount' } },
          { kind: 'Field', name: { kind: 'Name', value: 'bookmarkCount' } },
          { kind: 'Field', name: { kind: 'Name', value: 'status' } },
          { kind: 'Field', name: { kind: 'Name', value: 'chaptersLastFetchedAt' } },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'lastReadChapter' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'lastReadAt' } },
                { kind: 'Field', name: { kind: 'Name', value: 'lastPageRead' } },
              ],
            },
          },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'latestUploadedChapter' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [{ kind: 'Field', name: { kind: 'Name', value: 'uploadDate' } }],
            },
          },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'source' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'id' } },
                { kind: 'Field', name: { kind: 'Name', value: 'displayName' } },
                { kind: 'Field', name: { kind: 'Name', value: 'lang' } },
                { kind: 'Field', name: { kind: 'Name', value: 'contentWarning' } },
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'meta' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'Field', name: { kind: 'Name', value: 'sourceId' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'key' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'value' } },
                    ],
                  },
                },
              ],
            },
          },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'categories' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'nodes' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'Field', name: { kind: 'Name', value: 'id' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'name' } },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonDownloadStatus' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'DownloadStatus' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'Field', name: { kind: 'Name', value: 'state' } },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'queue' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'position' } },
                { kind: 'Field', name: { kind: 'Name', value: 'progress' } },
                { kind: 'Field', name: { kind: 'Name', value: 'state' } },
                { kind: 'Field', name: { kind: 'Name', value: 'tries' } },
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'chapter' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'FragmentSpread', name: { kind: 'Name', value: 'NihonChapter' } },
                    ],
                  },
                },
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'manga' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'FragmentSpread', name: { kind: 'Name', value: 'NihonMangaCard' } },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<NihonStartDownloadsMutation, NihonStartDownloadsMutationVariables>;
export const NihonStopDownloadsDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'mutation',
      name: { kind: 'Name', value: 'NihonStopDownloads' },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'stopDownloader' },
            arguments: [
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'input' },
                value: { kind: 'ObjectValue', fields: [] },
              },
            ],
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'downloadStatus' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      {
                        kind: 'FragmentSpread',
                        name: { kind: 'Name', value: 'NihonDownloadStatus' },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonChapter' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'ChapterType' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'Field', name: { kind: 'Name', value: 'id' } },
          { kind: 'Field', name: { kind: 'Name', value: 'mangaId' } },
          { kind: 'Field', name: { kind: 'Name', value: 'chapterNumber' } },
          { kind: 'Field', name: { kind: 'Name', value: 'name' } },
          { kind: 'Field', name: { kind: 'Name', value: 'uploadDate' } },
          { kind: 'Field', name: { kind: 'Name', value: 'scanlator' } },
          { kind: 'Field', name: { kind: 'Name', value: 'sourceOrder' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isRead' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isBookmarked' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isDownloaded' } },
          { kind: 'Field', name: { kind: 'Name', value: 'lastPageRead' } },
          { kind: 'Field', name: { kind: 'Name', value: 'pageCount' } },
        ],
      },
    },
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonMangaCard' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'MangaType' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'Field', name: { kind: 'Name', value: 'id' } },
          { kind: 'Field', name: { kind: 'Name', value: 'title' } },
          { kind: 'Field', name: { kind: 'Name', value: 'initialized' } },
          { kind: 'Field', name: { kind: 'Name', value: 'thumbnailUrl' } },
          { kind: 'Field', name: { kind: 'Name', value: 'thumbnailUrlLastFetched' } },
          { kind: 'Field', name: { kind: 'Name', value: 'inLibrary' } },
          { kind: 'Field', name: { kind: 'Name', value: 'inLibraryAt' } },
          { kind: 'Field', name: { kind: 'Name', value: 'unreadCount' } },
          { kind: 'Field', name: { kind: 'Name', value: 'downloadCount' } },
          { kind: 'Field', name: { kind: 'Name', value: 'bookmarkCount' } },
          { kind: 'Field', name: { kind: 'Name', value: 'status' } },
          { kind: 'Field', name: { kind: 'Name', value: 'chaptersLastFetchedAt' } },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'lastReadChapter' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'lastReadAt' } },
                { kind: 'Field', name: { kind: 'Name', value: 'lastPageRead' } },
              ],
            },
          },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'latestUploadedChapter' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [{ kind: 'Field', name: { kind: 'Name', value: 'uploadDate' } }],
            },
          },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'source' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'id' } },
                { kind: 'Field', name: { kind: 'Name', value: 'displayName' } },
                { kind: 'Field', name: { kind: 'Name', value: 'lang' } },
                { kind: 'Field', name: { kind: 'Name', value: 'contentWarning' } },
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'meta' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'Field', name: { kind: 'Name', value: 'sourceId' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'key' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'value' } },
                    ],
                  },
                },
              ],
            },
          },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'categories' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'nodes' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'Field', name: { kind: 'Name', value: 'id' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'name' } },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonDownloadStatus' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'DownloadStatus' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'Field', name: { kind: 'Name', value: 'state' } },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'queue' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'position' } },
                { kind: 'Field', name: { kind: 'Name', value: 'progress' } },
                { kind: 'Field', name: { kind: 'Name', value: 'state' } },
                { kind: 'Field', name: { kind: 'Name', value: 'tries' } },
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'chapter' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'FragmentSpread', name: { kind: 'Name', value: 'NihonChapter' } },
                    ],
                  },
                },
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'manga' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'FragmentSpread', name: { kind: 'Name', value: 'NihonMangaCard' } },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<NihonStopDownloadsMutation, NihonStopDownloadsMutationVariables>;
export const NihonClearDownloadsDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'mutation',
      name: { kind: 'Name', value: 'NihonClearDownloads' },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'clearDownloader' },
            arguments: [
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'input' },
                value: { kind: 'ObjectValue', fields: [] },
              },
            ],
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'downloadStatus' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      {
                        kind: 'FragmentSpread',
                        name: { kind: 'Name', value: 'NihonDownloadStatus' },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonChapter' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'ChapterType' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'Field', name: { kind: 'Name', value: 'id' } },
          { kind: 'Field', name: { kind: 'Name', value: 'mangaId' } },
          { kind: 'Field', name: { kind: 'Name', value: 'chapterNumber' } },
          { kind: 'Field', name: { kind: 'Name', value: 'name' } },
          { kind: 'Field', name: { kind: 'Name', value: 'uploadDate' } },
          { kind: 'Field', name: { kind: 'Name', value: 'scanlator' } },
          { kind: 'Field', name: { kind: 'Name', value: 'sourceOrder' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isRead' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isBookmarked' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isDownloaded' } },
          { kind: 'Field', name: { kind: 'Name', value: 'lastPageRead' } },
          { kind: 'Field', name: { kind: 'Name', value: 'pageCount' } },
        ],
      },
    },
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonMangaCard' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'MangaType' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'Field', name: { kind: 'Name', value: 'id' } },
          { kind: 'Field', name: { kind: 'Name', value: 'title' } },
          { kind: 'Field', name: { kind: 'Name', value: 'initialized' } },
          { kind: 'Field', name: { kind: 'Name', value: 'thumbnailUrl' } },
          { kind: 'Field', name: { kind: 'Name', value: 'thumbnailUrlLastFetched' } },
          { kind: 'Field', name: { kind: 'Name', value: 'inLibrary' } },
          { kind: 'Field', name: { kind: 'Name', value: 'inLibraryAt' } },
          { kind: 'Field', name: { kind: 'Name', value: 'unreadCount' } },
          { kind: 'Field', name: { kind: 'Name', value: 'downloadCount' } },
          { kind: 'Field', name: { kind: 'Name', value: 'bookmarkCount' } },
          { kind: 'Field', name: { kind: 'Name', value: 'status' } },
          { kind: 'Field', name: { kind: 'Name', value: 'chaptersLastFetchedAt' } },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'lastReadChapter' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'lastReadAt' } },
                { kind: 'Field', name: { kind: 'Name', value: 'lastPageRead' } },
              ],
            },
          },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'latestUploadedChapter' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [{ kind: 'Field', name: { kind: 'Name', value: 'uploadDate' } }],
            },
          },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'source' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'id' } },
                { kind: 'Field', name: { kind: 'Name', value: 'displayName' } },
                { kind: 'Field', name: { kind: 'Name', value: 'lang' } },
                { kind: 'Field', name: { kind: 'Name', value: 'contentWarning' } },
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'meta' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'Field', name: { kind: 'Name', value: 'sourceId' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'key' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'value' } },
                    ],
                  },
                },
              ],
            },
          },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'categories' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'nodes' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'Field', name: { kind: 'Name', value: 'id' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'name' } },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonDownloadStatus' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'DownloadStatus' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'Field', name: { kind: 'Name', value: 'state' } },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'queue' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'position' } },
                { kind: 'Field', name: { kind: 'Name', value: 'progress' } },
                { kind: 'Field', name: { kind: 'Name', value: 'state' } },
                { kind: 'Field', name: { kind: 'Name', value: 'tries' } },
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'chapter' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'FragmentSpread', name: { kind: 'Name', value: 'NihonChapter' } },
                    ],
                  },
                },
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'manga' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'FragmentSpread', name: { kind: 'Name', value: 'NihonMangaCard' } },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<NihonClearDownloadsMutation, NihonClearDownloadsMutationVariables>;
export const NihonDeleteDownloadsDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'mutation',
      name: { kind: 'Name', value: 'NihonDeleteDownloads' },
      variableDefinitions: [
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'ids' } },
          type: {
            kind: 'NonNullType',
            type: {
              kind: 'ListType',
              type: {
                kind: 'NonNullType',
                type: { kind: 'NamedType', name: { kind: 'Name', value: 'Int' } },
              },
            },
          },
        },
      ],
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'deleteDownloadedChapters' },
            arguments: [
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'input' },
                value: {
                  kind: 'ObjectValue',
                  fields: [
                    {
                      kind: 'ObjectField',
                      name: { kind: 'Name', value: 'ids' },
                      value: { kind: 'Variable', name: { kind: 'Name', value: 'ids' } },
                    },
                  ],
                },
              },
            ],
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'chapters' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'FragmentSpread', name: { kind: 'Name', value: 'NihonChapter' } },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonChapter' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'ChapterType' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'Field', name: { kind: 'Name', value: 'id' } },
          { kind: 'Field', name: { kind: 'Name', value: 'mangaId' } },
          { kind: 'Field', name: { kind: 'Name', value: 'chapterNumber' } },
          { kind: 'Field', name: { kind: 'Name', value: 'name' } },
          { kind: 'Field', name: { kind: 'Name', value: 'uploadDate' } },
          { kind: 'Field', name: { kind: 'Name', value: 'scanlator' } },
          { kind: 'Field', name: { kind: 'Name', value: 'sourceOrder' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isRead' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isBookmarked' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isDownloaded' } },
          { kind: 'Field', name: { kind: 'Name', value: 'lastPageRead' } },
          { kind: 'Field', name: { kind: 'Name', value: 'pageCount' } },
        ],
      },
    },
  ],
} as unknown as DocumentNode<NihonDeleteDownloadsMutation, NihonDeleteDownloadsMutationVariables>;
export const NihonHistoryMetaDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'mutation',
      name: { kind: 'Name', value: 'NihonHistoryMeta' },
      variableDefinitions: [
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'items' } },
          type: {
            kind: 'NonNullType',
            type: {
              kind: 'ListType',
              type: {
                kind: 'NonNullType',
                type: {
                  kind: 'NamedType',
                  name: { kind: 'Name', value: 'SetChapterMetasItemInput' },
                },
              },
            },
          },
        },
      ],
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'setChapterMetas' },
            arguments: [
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'input' },
                value: {
                  kind: 'ObjectValue',
                  fields: [
                    {
                      kind: 'ObjectField',
                      name: { kind: 'Name', value: 'items' },
                      value: { kind: 'Variable', name: { kind: 'Name', value: 'items' } },
                    },
                  ],
                },
              },
            ],
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'chapters' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [{ kind: 'Field', name: { kind: 'Name', value: 'id' } }],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<NihonHistoryMetaMutation, NihonHistoryMetaMutationVariables>;
export const NihonRevealHistoryDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'mutation',
      name: { kind: 'Name', value: 'NihonRevealHistory' },
      variableDefinitions: [
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'input' } },
          type: {
            kind: 'NonNullType',
            type: { kind: 'NamedType', name: { kind: 'Name', value: 'DeleteChapterMetasInput' } },
          },
        },
      ],
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'deleteChapterMetas' },
            arguments: [
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'input' },
                value: { kind: 'Variable', name: { kind: 'Name', value: 'input' } },
              },
            ],
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'chapters' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [{ kind: 'Field', name: { kind: 'Name', value: 'id' } }],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<NihonRevealHistoryMutation, NihonRevealHistoryMutationVariables>;
export const NihonDownloadCategoryDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'mutation',
      name: { kind: 'Name', value: 'NihonDownloadCategory' },
      variableDefinitions: [
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'id' } },
          type: {
            kind: 'NonNullType',
            type: { kind: 'NamedType', name: { kind: 'Name', value: 'Int' } },
          },
        },
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'include' } },
          type: {
            kind: 'NonNullType',
            type: { kind: 'NamedType', name: { kind: 'Name', value: 'IncludeOrExclude' } },
          },
        },
      ],
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'updateCategory' },
            arguments: [
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'input' },
                value: {
                  kind: 'ObjectValue',
                  fields: [
                    {
                      kind: 'ObjectField',
                      name: { kind: 'Name', value: 'id' },
                      value: { kind: 'Variable', name: { kind: 'Name', value: 'id' } },
                    },
                    {
                      kind: 'ObjectField',
                      name: { kind: 'Name', value: 'patch' },
                      value: {
                        kind: 'ObjectValue',
                        fields: [
                          {
                            kind: 'ObjectField',
                            name: { kind: 'Name', value: 'includeInDownload' },
                            value: { kind: 'Variable', name: { kind: 'Name', value: 'include' } },
                          },
                        ],
                      },
                    },
                  ],
                },
              },
            ],
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'category' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'Field', name: { kind: 'Name', value: 'id' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'includeInDownload' } },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<NihonDownloadCategoryMutation, NihonDownloadCategoryMutationVariables>;
export const NihonSourceBrowseDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'query',
      name: { kind: 'Name', value: 'NihonSourceBrowse' },
      variableDefinitions: [
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'id' } },
          type: {
            kind: 'NonNullType',
            type: { kind: 'NamedType', name: { kind: 'Name', value: 'LongString' } },
          },
        },
      ],
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'source' },
            arguments: [
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'id' },
                value: { kind: 'Variable', name: { kind: 'Name', value: 'id' } },
              },
            ],
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'id' } },
                { kind: 'Field', name: { kind: 'Name', value: 'displayName' } },
                { kind: 'Field', name: { kind: 'Name', value: 'lang' } },
                { kind: 'Field', name: { kind: 'Name', value: 'supportsLatest' } },
                { kind: 'Field', name: { kind: 'Name', value: 'contentWarning' } },
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'meta' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'Field', name: { kind: 'Name', value: 'sourceId' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'key' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'value' } },
                    ],
                  },
                },
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'filters' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      {
                        kind: 'FragmentSpread',
                        name: { kind: 'Name', value: 'NihonSourceFilterLevel5' },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonSourceFilterLeaf' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'Filter' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'Field', name: { kind: 'Name', value: '__typename' } },
          {
            kind: 'InlineFragment',
            typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'TextFilter' } },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'name' } },
                {
                  kind: 'Field',
                  alias: { kind: 'Name', value: 'textDefault' },
                  name: { kind: 'Name', value: 'default' },
                },
              ],
            },
          },
          {
            kind: 'InlineFragment',
            typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'CheckBoxFilter' } },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'name' } },
                {
                  kind: 'Field',
                  alias: { kind: 'Name', value: 'checkBoxDefault' },
                  name: { kind: 'Name', value: 'default' },
                },
              ],
            },
          },
          {
            kind: 'InlineFragment',
            typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'SelectFilter' } },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'name' } },
                { kind: 'Field', name: { kind: 'Name', value: 'values' } },
                {
                  kind: 'Field',
                  alias: { kind: 'Name', value: 'selectDefault' },
                  name: { kind: 'Name', value: 'default' },
                },
              ],
            },
          },
          {
            kind: 'InlineFragment',
            typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'TriStateFilter' } },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'name' } },
                {
                  kind: 'Field',
                  alias: { kind: 'Name', value: 'triDefault' },
                  name: { kind: 'Name', value: 'default' },
                },
              ],
            },
          },
          {
            kind: 'InlineFragment',
            typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'SortFilter' } },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'name' } },
                { kind: 'Field', name: { kind: 'Name', value: 'values' } },
                {
                  kind: 'Field',
                  alias: { kind: 'Name', value: 'sortDefault' },
                  name: { kind: 'Name', value: 'default' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'Field', name: { kind: 'Name', value: 'index' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'ascending' } },
                    ],
                  },
                },
              ],
            },
          },
          {
            kind: 'InlineFragment',
            typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'HeaderFilter' } },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [{ kind: 'Field', name: { kind: 'Name', value: 'name' } }],
            },
          },
          {
            kind: 'InlineFragment',
            typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'SeparatorFilter' } },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [{ kind: 'Field', name: { kind: 'Name', value: 'name' } }],
            },
          },
          {
            kind: 'InlineFragment',
            typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'GroupFilter' } },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [{ kind: 'Field', name: { kind: 'Name', value: 'name' } }],
            },
          },
        ],
      },
    },
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonSourceFilterLevel1' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'Filter' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'FragmentSpread', name: { kind: 'Name', value: 'NihonSourceFilterLeaf' } },
          {
            kind: 'InlineFragment',
            typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'GroupFilter' } },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'filters' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      {
                        kind: 'FragmentSpread',
                        name: { kind: 'Name', value: 'NihonSourceFilterLeaf' },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonSourceFilterLevel2' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'Filter' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'FragmentSpread', name: { kind: 'Name', value: 'NihonSourceFilterLeaf' } },
          {
            kind: 'InlineFragment',
            typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'GroupFilter' } },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'filters' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      {
                        kind: 'FragmentSpread',
                        name: { kind: 'Name', value: 'NihonSourceFilterLevel1' },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonSourceFilterLevel3' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'Filter' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'FragmentSpread', name: { kind: 'Name', value: 'NihonSourceFilterLeaf' } },
          {
            kind: 'InlineFragment',
            typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'GroupFilter' } },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'filters' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      {
                        kind: 'FragmentSpread',
                        name: { kind: 'Name', value: 'NihonSourceFilterLevel2' },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonSourceFilterLevel4' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'Filter' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'FragmentSpread', name: { kind: 'Name', value: 'NihonSourceFilterLeaf' } },
          {
            kind: 'InlineFragment',
            typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'GroupFilter' } },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'filters' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      {
                        kind: 'FragmentSpread',
                        name: { kind: 'Name', value: 'NihonSourceFilterLevel3' },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonSourceFilterLevel5' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'Filter' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'FragmentSpread', name: { kind: 'Name', value: 'NihonSourceFilterLeaf' } },
          {
            kind: 'InlineFragment',
            typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'GroupFilter' } },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'filters' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      {
                        kind: 'FragmentSpread',
                        name: { kind: 'Name', value: 'NihonSourceFilterLevel4' },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<NihonSourceBrowseQuery, NihonSourceBrowseQueryVariables>;
export const NihonBrowseSourceDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'mutation',
      name: { kind: 'Name', value: 'NihonBrowseSource' },
      variableDefinitions: [
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'input' } },
          type: {
            kind: 'NonNullType',
            type: { kind: 'NamedType', name: { kind: 'Name', value: 'FetchSourceMangaInput' } },
          },
        },
      ],
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'fetchSourceManga' },
            arguments: [
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'input' },
                value: { kind: 'Variable', name: { kind: 'Name', value: 'input' } },
              },
            ],
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'hasNextPage' } },
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'mangas' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'FragmentSpread', name: { kind: 'Name', value: 'NihonMangaCard' } },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonMangaCard' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'MangaType' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'Field', name: { kind: 'Name', value: 'id' } },
          { kind: 'Field', name: { kind: 'Name', value: 'title' } },
          { kind: 'Field', name: { kind: 'Name', value: 'initialized' } },
          { kind: 'Field', name: { kind: 'Name', value: 'thumbnailUrl' } },
          { kind: 'Field', name: { kind: 'Name', value: 'thumbnailUrlLastFetched' } },
          { kind: 'Field', name: { kind: 'Name', value: 'inLibrary' } },
          { kind: 'Field', name: { kind: 'Name', value: 'inLibraryAt' } },
          { kind: 'Field', name: { kind: 'Name', value: 'unreadCount' } },
          { kind: 'Field', name: { kind: 'Name', value: 'downloadCount' } },
          { kind: 'Field', name: { kind: 'Name', value: 'bookmarkCount' } },
          { kind: 'Field', name: { kind: 'Name', value: 'status' } },
          { kind: 'Field', name: { kind: 'Name', value: 'chaptersLastFetchedAt' } },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'lastReadChapter' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'lastReadAt' } },
                { kind: 'Field', name: { kind: 'Name', value: 'lastPageRead' } },
              ],
            },
          },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'latestUploadedChapter' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [{ kind: 'Field', name: { kind: 'Name', value: 'uploadDate' } }],
            },
          },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'source' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'id' } },
                { kind: 'Field', name: { kind: 'Name', value: 'displayName' } },
                { kind: 'Field', name: { kind: 'Name', value: 'lang' } },
                { kind: 'Field', name: { kind: 'Name', value: 'contentWarning' } },
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'meta' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'Field', name: { kind: 'Name', value: 'sourceId' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'key' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'value' } },
                    ],
                  },
                },
              ],
            },
          },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'categories' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'nodes' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'Field', name: { kind: 'Name', value: 'id' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'name' } },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<NihonBrowseSourceMutation, NihonBrowseSourceMutationVariables>;
export const NihonLibraryDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'query',
      name: { kind: 'Name', value: 'NihonLibrary' },
      variableDefinitions: [
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'offset' } },
          type: {
            kind: 'NonNullType',
            type: { kind: 'NamedType', name: { kind: 'Name', value: 'Int' } },
          },
        },
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'first' } },
          type: {
            kind: 'NonNullType',
            type: { kind: 'NamedType', name: { kind: 'Name', value: 'Int' } },
          },
        },
      ],
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'mangas' },
            arguments: [
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'condition' },
                value: {
                  kind: 'ObjectValue',
                  fields: [
                    {
                      kind: 'ObjectField',
                      name: { kind: 'Name', value: 'inLibrary' },
                      value: { kind: 'BooleanValue', value: true },
                    },
                  ],
                },
              },
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'offset' },
                value: { kind: 'Variable', name: { kind: 'Name', value: 'offset' } },
              },
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'first' },
                value: { kind: 'Variable', name: { kind: 'Name', value: 'first' } },
              },
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'order' },
                value: {
                  kind: 'ListValue',
                  values: [
                    {
                      kind: 'ObjectValue',
                      fields: [
                        {
                          kind: 'ObjectField',
                          name: { kind: 'Name', value: 'by' },
                          value: { kind: 'EnumValue', value: 'ID' },
                        },
                        {
                          kind: 'ObjectField',
                          name: { kind: 'Name', value: 'byType' },
                          value: { kind: 'EnumValue', value: 'ASC' },
                        },
                      ],
                    },
                  ],
                },
              },
            ],
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'nodes' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'FragmentSpread', name: { kind: 'Name', value: 'NihonMangaCard' } },
                    ],
                  },
                },
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'pageInfo' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [{ kind: 'Field', name: { kind: 'Name', value: 'hasNextPage' } }],
                  },
                },
                { kind: 'Field', name: { kind: 'Name', value: 'totalCount' } },
              ],
            },
          },
        ],
      },
    },
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonMangaCard' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'MangaType' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'Field', name: { kind: 'Name', value: 'id' } },
          { kind: 'Field', name: { kind: 'Name', value: 'title' } },
          { kind: 'Field', name: { kind: 'Name', value: 'initialized' } },
          { kind: 'Field', name: { kind: 'Name', value: 'thumbnailUrl' } },
          { kind: 'Field', name: { kind: 'Name', value: 'thumbnailUrlLastFetched' } },
          { kind: 'Field', name: { kind: 'Name', value: 'inLibrary' } },
          { kind: 'Field', name: { kind: 'Name', value: 'inLibraryAt' } },
          { kind: 'Field', name: { kind: 'Name', value: 'unreadCount' } },
          { kind: 'Field', name: { kind: 'Name', value: 'downloadCount' } },
          { kind: 'Field', name: { kind: 'Name', value: 'bookmarkCount' } },
          { kind: 'Field', name: { kind: 'Name', value: 'status' } },
          { kind: 'Field', name: { kind: 'Name', value: 'chaptersLastFetchedAt' } },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'lastReadChapter' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'lastReadAt' } },
                { kind: 'Field', name: { kind: 'Name', value: 'lastPageRead' } },
              ],
            },
          },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'latestUploadedChapter' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [{ kind: 'Field', name: { kind: 'Name', value: 'uploadDate' } }],
            },
          },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'source' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'id' } },
                { kind: 'Field', name: { kind: 'Name', value: 'displayName' } },
                { kind: 'Field', name: { kind: 'Name', value: 'lang' } },
                { kind: 'Field', name: { kind: 'Name', value: 'contentWarning' } },
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'meta' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'Field', name: { kind: 'Name', value: 'sourceId' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'key' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'value' } },
                    ],
                  },
                },
              ],
            },
          },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'categories' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'nodes' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'Field', name: { kind: 'Name', value: 'id' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'name' } },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<NihonLibraryQuery, NihonLibraryQueryVariables>;
export const NihonMangaDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'query',
      name: { kind: 'Name', value: 'NihonManga' },
      variableDefinitions: [
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'id' } },
          type: {
            kind: 'NonNullType',
            type: { kind: 'NamedType', name: { kind: 'Name', value: 'Int' } },
          },
        },
      ],
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'manga' },
            arguments: [
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'id' },
                value: { kind: 'Variable', name: { kind: 'Name', value: 'id' } },
              },
            ],
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'FragmentSpread', name: { kind: 'Name', value: 'NihonMangaDetail' } },
              ],
            },
          },
        ],
      },
    },
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonMangaCard' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'MangaType' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'Field', name: { kind: 'Name', value: 'id' } },
          { kind: 'Field', name: { kind: 'Name', value: 'title' } },
          { kind: 'Field', name: { kind: 'Name', value: 'initialized' } },
          { kind: 'Field', name: { kind: 'Name', value: 'thumbnailUrl' } },
          { kind: 'Field', name: { kind: 'Name', value: 'thumbnailUrlLastFetched' } },
          { kind: 'Field', name: { kind: 'Name', value: 'inLibrary' } },
          { kind: 'Field', name: { kind: 'Name', value: 'inLibraryAt' } },
          { kind: 'Field', name: { kind: 'Name', value: 'unreadCount' } },
          { kind: 'Field', name: { kind: 'Name', value: 'downloadCount' } },
          { kind: 'Field', name: { kind: 'Name', value: 'bookmarkCount' } },
          { kind: 'Field', name: { kind: 'Name', value: 'status' } },
          { kind: 'Field', name: { kind: 'Name', value: 'chaptersLastFetchedAt' } },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'lastReadChapter' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'lastReadAt' } },
                { kind: 'Field', name: { kind: 'Name', value: 'lastPageRead' } },
              ],
            },
          },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'latestUploadedChapter' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [{ kind: 'Field', name: { kind: 'Name', value: 'uploadDate' } }],
            },
          },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'source' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'id' } },
                { kind: 'Field', name: { kind: 'Name', value: 'displayName' } },
                { kind: 'Field', name: { kind: 'Name', value: 'lang' } },
                { kind: 'Field', name: { kind: 'Name', value: 'contentWarning' } },
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'meta' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'Field', name: { kind: 'Name', value: 'sourceId' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'key' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'value' } },
                    ],
                  },
                },
              ],
            },
          },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'categories' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'nodes' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'Field', name: { kind: 'Name', value: 'id' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'name' } },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonChapter' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'ChapterType' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'Field', name: { kind: 'Name', value: 'id' } },
          { kind: 'Field', name: { kind: 'Name', value: 'mangaId' } },
          { kind: 'Field', name: { kind: 'Name', value: 'chapterNumber' } },
          { kind: 'Field', name: { kind: 'Name', value: 'name' } },
          { kind: 'Field', name: { kind: 'Name', value: 'uploadDate' } },
          { kind: 'Field', name: { kind: 'Name', value: 'scanlator' } },
          { kind: 'Field', name: { kind: 'Name', value: 'sourceOrder' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isRead' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isBookmarked' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isDownloaded' } },
          { kind: 'Field', name: { kind: 'Name', value: 'lastPageRead' } },
          { kind: 'Field', name: { kind: 'Name', value: 'pageCount' } },
        ],
      },
    },
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonMangaDetail' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'MangaType' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'FragmentSpread', name: { kind: 'Name', value: 'NihonMangaCard' } },
          { kind: 'Field', name: { kind: 'Name', value: 'author' } },
          { kind: 'Field', name: { kind: 'Name', value: 'artist' } },
          { kind: 'Field', name: { kind: 'Name', value: 'description' } },
          { kind: 'Field', name: { kind: 'Name', value: 'genre' } },
          { kind: 'Field', name: { kind: 'Name', value: 'realUrl' } },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'chapters' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'nodes' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'FragmentSpread', name: { kind: 'Name', value: 'NihonChapter' } },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<NihonMangaQuery, NihonMangaQueryVariables>;
export const NihonRefreshMangaDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'mutation',
      name: { kind: 'Name', value: 'NihonRefreshManga' },
      variableDefinitions: [
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'input' } },
          type: {
            kind: 'NonNullType',
            type: {
              kind: 'NamedType',
              name: { kind: 'Name', value: 'FetchMangaAndChaptersInput' },
            },
          },
        },
      ],
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'fetchMangaAndChapters' },
            arguments: [
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'input' },
                value: { kind: 'Variable', name: { kind: 'Name', value: 'input' } },
              },
            ],
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'manga' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'FragmentSpread', name: { kind: 'Name', value: 'NihonMangaDetail' } },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonMangaCard' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'MangaType' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'Field', name: { kind: 'Name', value: 'id' } },
          { kind: 'Field', name: { kind: 'Name', value: 'title' } },
          { kind: 'Field', name: { kind: 'Name', value: 'initialized' } },
          { kind: 'Field', name: { kind: 'Name', value: 'thumbnailUrl' } },
          { kind: 'Field', name: { kind: 'Name', value: 'thumbnailUrlLastFetched' } },
          { kind: 'Field', name: { kind: 'Name', value: 'inLibrary' } },
          { kind: 'Field', name: { kind: 'Name', value: 'inLibraryAt' } },
          { kind: 'Field', name: { kind: 'Name', value: 'unreadCount' } },
          { kind: 'Field', name: { kind: 'Name', value: 'downloadCount' } },
          { kind: 'Field', name: { kind: 'Name', value: 'bookmarkCount' } },
          { kind: 'Field', name: { kind: 'Name', value: 'status' } },
          { kind: 'Field', name: { kind: 'Name', value: 'chaptersLastFetchedAt' } },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'lastReadChapter' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'lastReadAt' } },
                { kind: 'Field', name: { kind: 'Name', value: 'lastPageRead' } },
              ],
            },
          },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'latestUploadedChapter' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [{ kind: 'Field', name: { kind: 'Name', value: 'uploadDate' } }],
            },
          },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'source' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'id' } },
                { kind: 'Field', name: { kind: 'Name', value: 'displayName' } },
                { kind: 'Field', name: { kind: 'Name', value: 'lang' } },
                { kind: 'Field', name: { kind: 'Name', value: 'contentWarning' } },
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'meta' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'Field', name: { kind: 'Name', value: 'sourceId' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'key' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'value' } },
                    ],
                  },
                },
              ],
            },
          },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'categories' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'nodes' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'Field', name: { kind: 'Name', value: 'id' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'name' } },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonChapter' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'ChapterType' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'Field', name: { kind: 'Name', value: 'id' } },
          { kind: 'Field', name: { kind: 'Name', value: 'mangaId' } },
          { kind: 'Field', name: { kind: 'Name', value: 'chapterNumber' } },
          { kind: 'Field', name: { kind: 'Name', value: 'name' } },
          { kind: 'Field', name: { kind: 'Name', value: 'uploadDate' } },
          { kind: 'Field', name: { kind: 'Name', value: 'scanlator' } },
          { kind: 'Field', name: { kind: 'Name', value: 'sourceOrder' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isRead' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isBookmarked' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isDownloaded' } },
          { kind: 'Field', name: { kind: 'Name', value: 'lastPageRead' } },
          { kind: 'Field', name: { kind: 'Name', value: 'pageCount' } },
        ],
      },
    },
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonMangaDetail' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'MangaType' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'FragmentSpread', name: { kind: 'Name', value: 'NihonMangaCard' } },
          { kind: 'Field', name: { kind: 'Name', value: 'author' } },
          { kind: 'Field', name: { kind: 'Name', value: 'artist' } },
          { kind: 'Field', name: { kind: 'Name', value: 'description' } },
          { kind: 'Field', name: { kind: 'Name', value: 'genre' } },
          { kind: 'Field', name: { kind: 'Name', value: 'realUrl' } },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'chapters' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'nodes' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'FragmentSpread', name: { kind: 'Name', value: 'NihonChapter' } },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<NihonRefreshMangaMutation, NihonRefreshMangaMutationVariables>;
export const NihonSetLibraryDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'mutation',
      name: { kind: 'Name', value: 'NihonSetLibrary' },
      variableDefinitions: [
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'ids' } },
          type: {
            kind: 'NonNullType',
            type: {
              kind: 'ListType',
              type: {
                kind: 'NonNullType',
                type: { kind: 'NamedType', name: { kind: 'Name', value: 'Int' } },
              },
            },
          },
        },
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'patch' } },
          type: {
            kind: 'NonNullType',
            type: { kind: 'NamedType', name: { kind: 'Name', value: 'UpdateMangaPatchInput' } },
          },
        },
      ],
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'updateMangas' },
            arguments: [
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'input' },
                value: {
                  kind: 'ObjectValue',
                  fields: [
                    {
                      kind: 'ObjectField',
                      name: { kind: 'Name', value: 'ids' },
                      value: { kind: 'Variable', name: { kind: 'Name', value: 'ids' } },
                    },
                    {
                      kind: 'ObjectField',
                      name: { kind: 'Name', value: 'patch' },
                      value: { kind: 'Variable', name: { kind: 'Name', value: 'patch' } },
                    },
                  ],
                },
              },
            ],
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'mangas' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'FragmentSpread', name: { kind: 'Name', value: 'NihonMangaCard' } },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonMangaCard' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'MangaType' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'Field', name: { kind: 'Name', value: 'id' } },
          { kind: 'Field', name: { kind: 'Name', value: 'title' } },
          { kind: 'Field', name: { kind: 'Name', value: 'initialized' } },
          { kind: 'Field', name: { kind: 'Name', value: 'thumbnailUrl' } },
          { kind: 'Field', name: { kind: 'Name', value: 'thumbnailUrlLastFetched' } },
          { kind: 'Field', name: { kind: 'Name', value: 'inLibrary' } },
          { kind: 'Field', name: { kind: 'Name', value: 'inLibraryAt' } },
          { kind: 'Field', name: { kind: 'Name', value: 'unreadCount' } },
          { kind: 'Field', name: { kind: 'Name', value: 'downloadCount' } },
          { kind: 'Field', name: { kind: 'Name', value: 'bookmarkCount' } },
          { kind: 'Field', name: { kind: 'Name', value: 'status' } },
          { kind: 'Field', name: { kind: 'Name', value: 'chaptersLastFetchedAt' } },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'lastReadChapter' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'lastReadAt' } },
                { kind: 'Field', name: { kind: 'Name', value: 'lastPageRead' } },
              ],
            },
          },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'latestUploadedChapter' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [{ kind: 'Field', name: { kind: 'Name', value: 'uploadDate' } }],
            },
          },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'source' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'id' } },
                { kind: 'Field', name: { kind: 'Name', value: 'displayName' } },
                { kind: 'Field', name: { kind: 'Name', value: 'lang' } },
                { kind: 'Field', name: { kind: 'Name', value: 'contentWarning' } },
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'meta' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'Field', name: { kind: 'Name', value: 'sourceId' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'key' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'value' } },
                    ],
                  },
                },
              ],
            },
          },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'categories' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'nodes' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'Field', name: { kind: 'Name', value: 'id' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'name' } },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<NihonSetLibraryMutation, NihonSetLibraryMutationVariables>;
export const NihonAssignCategoriesDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'mutation',
      name: { kind: 'Name', value: 'NihonAssignCategories' },
      variableDefinitions: [
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'ids' } },
          type: {
            kind: 'NonNullType',
            type: {
              kind: 'ListType',
              type: {
                kind: 'NonNullType',
                type: { kind: 'NamedType', name: { kind: 'Name', value: 'Int' } },
              },
            },
          },
        },
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'patch' } },
          type: {
            kind: 'NonNullType',
            type: {
              kind: 'NamedType',
              name: { kind: 'Name', value: 'UpdateMangaCategoriesPatchInput' },
            },
          },
        },
      ],
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'updateMangasCategories' },
            arguments: [
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'input' },
                value: {
                  kind: 'ObjectValue',
                  fields: [
                    {
                      kind: 'ObjectField',
                      name: { kind: 'Name', value: 'ids' },
                      value: { kind: 'Variable', name: { kind: 'Name', value: 'ids' } },
                    },
                    {
                      kind: 'ObjectField',
                      name: { kind: 'Name', value: 'patch' },
                      value: { kind: 'Variable', name: { kind: 'Name', value: 'patch' } },
                    },
                  ],
                },
              },
            ],
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'mangas' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'FragmentSpread', name: { kind: 'Name', value: 'NihonMangaCard' } },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonMangaCard' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'MangaType' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'Field', name: { kind: 'Name', value: 'id' } },
          { kind: 'Field', name: { kind: 'Name', value: 'title' } },
          { kind: 'Field', name: { kind: 'Name', value: 'initialized' } },
          { kind: 'Field', name: { kind: 'Name', value: 'thumbnailUrl' } },
          { kind: 'Field', name: { kind: 'Name', value: 'thumbnailUrlLastFetched' } },
          { kind: 'Field', name: { kind: 'Name', value: 'inLibrary' } },
          { kind: 'Field', name: { kind: 'Name', value: 'inLibraryAt' } },
          { kind: 'Field', name: { kind: 'Name', value: 'unreadCount' } },
          { kind: 'Field', name: { kind: 'Name', value: 'downloadCount' } },
          { kind: 'Field', name: { kind: 'Name', value: 'bookmarkCount' } },
          { kind: 'Field', name: { kind: 'Name', value: 'status' } },
          { kind: 'Field', name: { kind: 'Name', value: 'chaptersLastFetchedAt' } },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'lastReadChapter' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'lastReadAt' } },
                { kind: 'Field', name: { kind: 'Name', value: 'lastPageRead' } },
              ],
            },
          },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'latestUploadedChapter' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [{ kind: 'Field', name: { kind: 'Name', value: 'uploadDate' } }],
            },
          },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'source' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'id' } },
                { kind: 'Field', name: { kind: 'Name', value: 'displayName' } },
                { kind: 'Field', name: { kind: 'Name', value: 'lang' } },
                { kind: 'Field', name: { kind: 'Name', value: 'contentWarning' } },
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'meta' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'Field', name: { kind: 'Name', value: 'sourceId' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'key' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'value' } },
                    ],
                  },
                },
              ],
            },
          },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'categories' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'nodes' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'Field', name: { kind: 'Name', value: 'id' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'name' } },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<NihonAssignCategoriesMutation, NihonAssignCategoriesMutationVariables>;
export const NihonUpdateChaptersDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'mutation',
      name: { kind: 'Name', value: 'NihonUpdateChapters' },
      variableDefinitions: [
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'ids' } },
          type: {
            kind: 'NonNullType',
            type: {
              kind: 'ListType',
              type: {
                kind: 'NonNullType',
                type: { kind: 'NamedType', name: { kind: 'Name', value: 'Int' } },
              },
            },
          },
        },
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'patch' } },
          type: {
            kind: 'NonNullType',
            type: { kind: 'NamedType', name: { kind: 'Name', value: 'UpdateChapterPatchInput' } },
          },
        },
      ],
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'updateChapters' },
            arguments: [
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'input' },
                value: {
                  kind: 'ObjectValue',
                  fields: [
                    {
                      kind: 'ObjectField',
                      name: { kind: 'Name', value: 'ids' },
                      value: { kind: 'Variable', name: { kind: 'Name', value: 'ids' } },
                    },
                    {
                      kind: 'ObjectField',
                      name: { kind: 'Name', value: 'patch' },
                      value: { kind: 'Variable', name: { kind: 'Name', value: 'patch' } },
                    },
                  ],
                },
              },
            ],
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'chapters' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'FragmentSpread', name: { kind: 'Name', value: 'NihonChapter' } },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonChapter' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'ChapterType' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'Field', name: { kind: 'Name', value: 'id' } },
          { kind: 'Field', name: { kind: 'Name', value: 'mangaId' } },
          { kind: 'Field', name: { kind: 'Name', value: 'chapterNumber' } },
          { kind: 'Field', name: { kind: 'Name', value: 'name' } },
          { kind: 'Field', name: { kind: 'Name', value: 'uploadDate' } },
          { kind: 'Field', name: { kind: 'Name', value: 'scanlator' } },
          { kind: 'Field', name: { kind: 'Name', value: 'sourceOrder' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isRead' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isBookmarked' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isDownloaded' } },
          { kind: 'Field', name: { kind: 'Name', value: 'lastPageRead' } },
          { kind: 'Field', name: { kind: 'Name', value: 'pageCount' } },
        ],
      },
    },
  ],
} as unknown as DocumentNode<NihonUpdateChaptersMutation, NihonUpdateChaptersMutationVariables>;
export const NihonCreateCategoryDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'mutation',
      name: { kind: 'Name', value: 'NihonCreateCategory' },
      variableDefinitions: [
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'input' } },
          type: {
            kind: 'NonNullType',
            type: { kind: 'NamedType', name: { kind: 'Name', value: 'CreateCategoryInput' } },
          },
        },
      ],
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'createCategory' },
            arguments: [
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'input' },
                value: { kind: 'Variable', name: { kind: 'Name', value: 'input' } },
              },
            ],
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'category' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'Field', name: { kind: 'Name', value: 'id' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'name' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'order' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'isDefaultCategory' } },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<NihonCreateCategoryMutation, NihonCreateCategoryMutationVariables>;
export const NihonRenameCategoryDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'mutation',
      name: { kind: 'Name', value: 'NihonRenameCategory' },
      variableDefinitions: [
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'id' } },
          type: {
            kind: 'NonNullType',
            type: { kind: 'NamedType', name: { kind: 'Name', value: 'Int' } },
          },
        },
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'name' } },
          type: {
            kind: 'NonNullType',
            type: { kind: 'NamedType', name: { kind: 'Name', value: 'String' } },
          },
        },
      ],
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'updateCategory' },
            arguments: [
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'input' },
                value: {
                  kind: 'ObjectValue',
                  fields: [
                    {
                      kind: 'ObjectField',
                      name: { kind: 'Name', value: 'id' },
                      value: { kind: 'Variable', name: { kind: 'Name', value: 'id' } },
                    },
                    {
                      kind: 'ObjectField',
                      name: { kind: 'Name', value: 'patch' },
                      value: {
                        kind: 'ObjectValue',
                        fields: [
                          {
                            kind: 'ObjectField',
                            name: { kind: 'Name', value: 'name' },
                            value: { kind: 'Variable', name: { kind: 'Name', value: 'name' } },
                          },
                        ],
                      },
                    },
                  ],
                },
              },
            ],
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'category' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'Field', name: { kind: 'Name', value: 'id' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'name' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'order' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'isDefaultCategory' } },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<NihonRenameCategoryMutation, NihonRenameCategoryMutationVariables>;
export const NihonReorderCategoryDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'mutation',
      name: { kind: 'Name', value: 'NihonReorderCategory' },
      variableDefinitions: [
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'id' } },
          type: {
            kind: 'NonNullType',
            type: { kind: 'NamedType', name: { kind: 'Name', value: 'Int' } },
          },
        },
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'position' } },
          type: {
            kind: 'NonNullType',
            type: { kind: 'NamedType', name: { kind: 'Name', value: 'Int' } },
          },
        },
      ],
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'updateCategoryOrder' },
            arguments: [
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'input' },
                value: {
                  kind: 'ObjectValue',
                  fields: [
                    {
                      kind: 'ObjectField',
                      name: { kind: 'Name', value: 'id' },
                      value: { kind: 'Variable', name: { kind: 'Name', value: 'id' } },
                    },
                    {
                      kind: 'ObjectField',
                      name: { kind: 'Name', value: 'position' },
                      value: { kind: 'Variable', name: { kind: 'Name', value: 'position' } },
                    },
                  ],
                },
              },
            ],
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'categories' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'Field', name: { kind: 'Name', value: 'id' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'name' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'order' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'isDefaultCategory' } },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<NihonReorderCategoryMutation, NihonReorderCategoryMutationVariables>;
export const NihonDeleteCategoryDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'mutation',
      name: { kind: 'Name', value: 'NihonDeleteCategory' },
      variableDefinitions: [
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'id' } },
          type: {
            kind: 'NonNullType',
            type: { kind: 'NamedType', name: { kind: 'Name', value: 'Int' } },
          },
        },
      ],
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'deleteCategory' },
            arguments: [
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'input' },
                value: {
                  kind: 'ObjectValue',
                  fields: [
                    {
                      kind: 'ObjectField',
                      name: { kind: 'Name', value: 'categoryId' },
                      value: { kind: 'Variable', name: { kind: 'Name', value: 'id' } },
                    },
                  ],
                },
              },
            ],
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'category' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [{ kind: 'Field', name: { kind: 'Name', value: 'id' } }],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<NihonDeleteCategoryMutation, NihonDeleteCategoryMutationVariables>;
export const NihonReaderContextDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'query',
      name: { kind: 'Name', value: 'NihonReaderContext' },
      variableDefinitions: [
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'id' } },
          type: {
            kind: 'NonNullType',
            type: { kind: 'NamedType', name: { kind: 'Name', value: 'Int' } },
          },
        },
      ],
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'chapter' },
            arguments: [
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'id' },
                value: { kind: 'Variable', name: { kind: 'Name', value: 'id' } },
              },
            ],
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'FragmentSpread', name: { kind: 'Name', value: 'NihonChapter' } },
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'manga' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'Field', name: { kind: 'Name', value: 'id' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'title' } },
                      {
                        kind: 'Field',
                        name: { kind: 'Name', value: 'chapters' },
                        selectionSet: {
                          kind: 'SelectionSet',
                          selections: [
                            {
                              kind: 'Field',
                              name: { kind: 'Name', value: 'nodes' },
                              selectionSet: {
                                kind: 'SelectionSet',
                                selections: [
                                  {
                                    kind: 'FragmentSpread',
                                    name: { kind: 'Name', value: 'NihonChapter' },
                                  },
                                ],
                              },
                            },
                          ],
                        },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonChapter' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'ChapterType' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'Field', name: { kind: 'Name', value: 'id' } },
          { kind: 'Field', name: { kind: 'Name', value: 'mangaId' } },
          { kind: 'Field', name: { kind: 'Name', value: 'chapterNumber' } },
          { kind: 'Field', name: { kind: 'Name', value: 'name' } },
          { kind: 'Field', name: { kind: 'Name', value: 'uploadDate' } },
          { kind: 'Field', name: { kind: 'Name', value: 'scanlator' } },
          { kind: 'Field', name: { kind: 'Name', value: 'sourceOrder' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isRead' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isBookmarked' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isDownloaded' } },
          { kind: 'Field', name: { kind: 'Name', value: 'lastPageRead' } },
          { kind: 'Field', name: { kind: 'Name', value: 'pageCount' } },
        ],
      },
    },
  ],
} as unknown as DocumentNode<NihonReaderContextQuery, NihonReaderContextQueryVariables>;
export const NihonReaderPagesDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'mutation',
      name: { kind: 'Name', value: 'NihonReaderPages' },
      variableDefinitions: [
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'input' } },
          type: {
            kind: 'NonNullType',
            type: { kind: 'NamedType', name: { kind: 'Name', value: 'FetchChapterPagesInput' } },
          },
        },
      ],
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'fetchChapterPages' },
            arguments: [
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'input' },
                value: { kind: 'Variable', name: { kind: 'Name', value: 'input' } },
              },
            ],
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'chapter' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'FragmentSpread', name: { kind: 'Name', value: 'NihonChapter' } },
                    ],
                  },
                },
                { kind: 'Field', name: { kind: 'Name', value: 'pages' } },
              ],
            },
          },
        ],
      },
    },
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonChapter' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'ChapterType' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'Field', name: { kind: 'Name', value: 'id' } },
          { kind: 'Field', name: { kind: 'Name', value: 'mangaId' } },
          { kind: 'Field', name: { kind: 'Name', value: 'chapterNumber' } },
          { kind: 'Field', name: { kind: 'Name', value: 'name' } },
          { kind: 'Field', name: { kind: 'Name', value: 'uploadDate' } },
          { kind: 'Field', name: { kind: 'Name', value: 'scanlator' } },
          { kind: 'Field', name: { kind: 'Name', value: 'sourceOrder' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isRead' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isBookmarked' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isDownloaded' } },
          { kind: 'Field', name: { kind: 'Name', value: 'lastPageRead' } },
          { kind: 'Field', name: { kind: 'Name', value: 'pageCount' } },
        ],
      },
    },
  ],
} as unknown as DocumentNode<NihonReaderPagesMutation, NihonReaderPagesMutationVariables>;
export const NihonReaderProgressDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'mutation',
      name: { kind: 'Name', value: 'NihonReaderProgress' },
      variableDefinitions: [
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'id' } },
          type: {
            kind: 'NonNullType',
            type: { kind: 'NamedType', name: { kind: 'Name', value: 'Int' } },
          },
        },
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'patch' } },
          type: {
            kind: 'NonNullType',
            type: { kind: 'NamedType', name: { kind: 'Name', value: 'UpdateChapterPatchInput' } },
          },
        },
      ],
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'updateChapter' },
            arguments: [
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'input' },
                value: {
                  kind: 'ObjectValue',
                  fields: [
                    {
                      kind: 'ObjectField',
                      name: { kind: 'Name', value: 'id' },
                      value: { kind: 'Variable', name: { kind: 'Name', value: 'id' } },
                    },
                    {
                      kind: 'ObjectField',
                      name: { kind: 'Name', value: 'patch' },
                      value: { kind: 'Variable', name: { kind: 'Name', value: 'patch' } },
                    },
                  ],
                },
              },
            ],
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'chapter' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'FragmentSpread', name: { kind: 'Name', value: 'NihonChapter' } },
                      {
                        kind: 'Field',
                        name: { kind: 'Name', value: 'meta' },
                        selectionSet: {
                          kind: 'SelectionSet',
                          selections: [
                            { kind: 'Field', name: { kind: 'Name', value: 'key' } },
                            { kind: 'Field', name: { kind: 'Name', value: 'value' } },
                          ],
                        },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonChapter' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'ChapterType' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'Field', name: { kind: 'Name', value: 'id' } },
          { kind: 'Field', name: { kind: 'Name', value: 'mangaId' } },
          { kind: 'Field', name: { kind: 'Name', value: 'chapterNumber' } },
          { kind: 'Field', name: { kind: 'Name', value: 'name' } },
          { kind: 'Field', name: { kind: 'Name', value: 'uploadDate' } },
          { kind: 'Field', name: { kind: 'Name', value: 'scanlator' } },
          { kind: 'Field', name: { kind: 'Name', value: 'sourceOrder' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isRead' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isBookmarked' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isDownloaded' } },
          { kind: 'Field', name: { kind: 'Name', value: 'lastPageRead' } },
          { kind: 'Field', name: { kind: 'Name', value: 'pageCount' } },
        ],
      },
    },
  ],
} as unknown as DocumentNode<NihonReaderProgressMutation, NihonReaderProgressMutationVariables>;
export const NihonInstalledExtensionsDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'query',
      name: { kind: 'Name', value: 'NihonInstalledExtensions' },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'extensions' },
            arguments: [
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'condition' },
                value: {
                  kind: 'ObjectValue',
                  fields: [
                    {
                      kind: 'ObjectField',
                      name: { kind: 'Name', value: 'isInstalled' },
                      value: { kind: 'BooleanValue', value: true },
                    },
                  ],
                },
              },
            ],
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'totalCount' } },
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'nodes' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'Field', name: { kind: 'Name', value: 'pkgName' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'name' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'lang' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'versionName' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'versionCodeLong' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'hasUpdate' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'contentWarning' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'storeIndexUrl' } },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<NihonInstalledExtensionsQuery, NihonInstalledExtensionsQueryVariables>;
export const NihonExtensionCatalogDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'query',
      name: { kind: 'Name', value: 'NihonExtensionCatalog' },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'extensions' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'nodes' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      {
                        kind: 'FragmentSpread',
                        name: { kind: 'Name', value: 'NihonExtensionFields' },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonExtensionFields' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'ExtensionType' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'Field', name: { kind: 'Name', value: 'pkgName' } },
          { kind: 'Field', name: { kind: 'Name', value: 'name' } },
          { kind: 'Field', name: { kind: 'Name', value: 'lang' } },
          { kind: 'Field', name: { kind: 'Name', value: 'versionName' } },
          { kind: 'Field', name: { kind: 'Name', value: 'versionCodeLong' } },
          { kind: 'Field', name: { kind: 'Name', value: 'hasUpdate' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isInstalled' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isObsolete' } },
          { kind: 'Field', name: { kind: 'Name', value: 'iconUrl' } },
          { kind: 'Field', name: { kind: 'Name', value: 'contentWarning' } },
          { kind: 'Field', name: { kind: 'Name', value: 'storeIndexUrl' } },
        ],
      },
    },
  ],
} as unknown as DocumentNode<NihonExtensionCatalogQuery, NihonExtensionCatalogQueryVariables>;
export const NihonFetchExtensionsDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'mutation',
      name: { kind: 'Name', value: 'NihonFetchExtensions' },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'fetchExtensions' },
            arguments: [
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'input' },
                value: { kind: 'ObjectValue', fields: [] },
              },
            ],
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'extensions' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      {
                        kind: 'FragmentSpread',
                        name: { kind: 'Name', value: 'NihonExtensionFields' },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonExtensionFields' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'ExtensionType' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'Field', name: { kind: 'Name', value: 'pkgName' } },
          { kind: 'Field', name: { kind: 'Name', value: 'name' } },
          { kind: 'Field', name: { kind: 'Name', value: 'lang' } },
          { kind: 'Field', name: { kind: 'Name', value: 'versionName' } },
          { kind: 'Field', name: { kind: 'Name', value: 'versionCodeLong' } },
          { kind: 'Field', name: { kind: 'Name', value: 'hasUpdate' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isInstalled' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isObsolete' } },
          { kind: 'Field', name: { kind: 'Name', value: 'iconUrl' } },
          { kind: 'Field', name: { kind: 'Name', value: 'contentWarning' } },
          { kind: 'Field', name: { kind: 'Name', value: 'storeIndexUrl' } },
        ],
      },
    },
  ],
} as unknown as DocumentNode<NihonFetchExtensionsMutation, NihonFetchExtensionsMutationVariables>;
export const NihonUpdateExtensionDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'mutation',
      name: { kind: 'Name', value: 'NihonUpdateExtension' },
      variableDefinitions: [
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'id' } },
          type: {
            kind: 'NonNullType',
            type: { kind: 'NamedType', name: { kind: 'Name', value: 'String' } },
          },
        },
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'patch' } },
          type: {
            kind: 'NonNullType',
            type: { kind: 'NamedType', name: { kind: 'Name', value: 'UpdateExtensionPatchInput' } },
          },
        },
      ],
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'updateExtension' },
            arguments: [
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'input' },
                value: {
                  kind: 'ObjectValue',
                  fields: [
                    {
                      kind: 'ObjectField',
                      name: { kind: 'Name', value: 'id' },
                      value: { kind: 'Variable', name: { kind: 'Name', value: 'id' } },
                    },
                    {
                      kind: 'ObjectField',
                      name: { kind: 'Name', value: 'patch' },
                      value: { kind: 'Variable', name: { kind: 'Name', value: 'patch' } },
                    },
                  ],
                },
              },
            ],
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'extension' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      {
                        kind: 'FragmentSpread',
                        name: { kind: 'Name', value: 'NihonExtensionFields' },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonExtensionFields' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'ExtensionType' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'Field', name: { kind: 'Name', value: 'pkgName' } },
          { kind: 'Field', name: { kind: 'Name', value: 'name' } },
          { kind: 'Field', name: { kind: 'Name', value: 'lang' } },
          { kind: 'Field', name: { kind: 'Name', value: 'versionName' } },
          { kind: 'Field', name: { kind: 'Name', value: 'versionCodeLong' } },
          { kind: 'Field', name: { kind: 'Name', value: 'hasUpdate' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isInstalled' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isObsolete' } },
          { kind: 'Field', name: { kind: 'Name', value: 'iconUrl' } },
          { kind: 'Field', name: { kind: 'Name', value: 'contentWarning' } },
          { kind: 'Field', name: { kind: 'Name', value: 'storeIndexUrl' } },
        ],
      },
    },
  ],
} as unknown as DocumentNode<NihonUpdateExtensionMutation, NihonUpdateExtensionMutationVariables>;
export const NihonUpdateExtensionsDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'mutation',
      name: { kind: 'Name', value: 'NihonUpdateExtensions' },
      variableDefinitions: [
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'ids' } },
          type: {
            kind: 'NonNullType',
            type: {
              kind: 'ListType',
              type: {
                kind: 'NonNullType',
                type: { kind: 'NamedType', name: { kind: 'Name', value: 'String' } },
              },
            },
          },
        },
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'patch' } },
          type: {
            kind: 'NonNullType',
            type: { kind: 'NamedType', name: { kind: 'Name', value: 'UpdateExtensionPatchInput' } },
          },
        },
      ],
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'updateExtensions' },
            arguments: [
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'input' },
                value: {
                  kind: 'ObjectValue',
                  fields: [
                    {
                      kind: 'ObjectField',
                      name: { kind: 'Name', value: 'ids' },
                      value: { kind: 'Variable', name: { kind: 'Name', value: 'ids' } },
                    },
                    {
                      kind: 'ObjectField',
                      name: { kind: 'Name', value: 'patch' },
                      value: { kind: 'Variable', name: { kind: 'Name', value: 'patch' } },
                    },
                  ],
                },
              },
            ],
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'extensions' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      {
                        kind: 'FragmentSpread',
                        name: { kind: 'Name', value: 'NihonExtensionFields' },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonExtensionFields' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'ExtensionType' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'Field', name: { kind: 'Name', value: 'pkgName' } },
          { kind: 'Field', name: { kind: 'Name', value: 'name' } },
          { kind: 'Field', name: { kind: 'Name', value: 'lang' } },
          { kind: 'Field', name: { kind: 'Name', value: 'versionName' } },
          { kind: 'Field', name: { kind: 'Name', value: 'versionCodeLong' } },
          { kind: 'Field', name: { kind: 'Name', value: 'hasUpdate' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isInstalled' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isObsolete' } },
          { kind: 'Field', name: { kind: 'Name', value: 'iconUrl' } },
          { kind: 'Field', name: { kind: 'Name', value: 'contentWarning' } },
          { kind: 'Field', name: { kind: 'Name', value: 'storeIndexUrl' } },
        ],
      },
    },
  ],
} as unknown as DocumentNode<NihonUpdateExtensionsMutation, NihonUpdateExtensionsMutationVariables>;
export const NihonSourcesDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'query',
      name: { kind: 'Name', value: 'NihonSources' },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'sources' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'totalCount' } },
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'nodes' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'Field', name: { kind: 'Name', value: 'id' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'name' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'displayName' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'lang' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'contentWarning' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'supportsLatest' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'isConfigurable' } },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<NihonSourcesQuery, NihonSourcesQueryVariables>;
export const NihonSourcesDetailedDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'query',
      name: { kind: 'Name', value: 'NihonSourcesDetailed' },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'sources' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'nodes' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      {
                        kind: 'FragmentSpread',
                        name: { kind: 'Name', value: 'NihonSourceFields' },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonSourceFields' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'SourceType' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'Field', name: { kind: 'Name', value: 'id' } },
          { kind: 'Field', name: { kind: 'Name', value: 'name' } },
          { kind: 'Field', name: { kind: 'Name', value: 'displayName' } },
          { kind: 'Field', name: { kind: 'Name', value: 'lang' } },
          { kind: 'Field', name: { kind: 'Name', value: 'iconUrl' } },
          { kind: 'Field', name: { kind: 'Name', value: 'contentWarning' } },
          { kind: 'Field', name: { kind: 'Name', value: 'supportsLatest' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isConfigurable' } },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'extension' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'pkgName' } },
                { kind: 'Field', name: { kind: 'Name', value: 'name' } },
              ],
            },
          },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'meta' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'sourceId' } },
                { kind: 'Field', name: { kind: 'Name', value: 'key' } },
                { kind: 'Field', name: { kind: 'Name', value: 'value' } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<NihonSourcesDetailedQuery, NihonSourcesDetailedQueryVariables>;
export const NihonSetSourceMetaDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'mutation',
      name: { kind: 'Name', value: 'NihonSetSourceMeta' },
      variableDefinitions: [
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'meta' } },
          type: {
            kind: 'NonNullType',
            type: { kind: 'NamedType', name: { kind: 'Name', value: 'SourceMetaTypeInput' } },
          },
        },
      ],
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'setSourceMeta' },
            arguments: [
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'input' },
                value: {
                  kind: 'ObjectValue',
                  fields: [
                    {
                      kind: 'ObjectField',
                      name: { kind: 'Name', value: 'meta' },
                      value: { kind: 'Variable', name: { kind: 'Name', value: 'meta' } },
                    },
                  ],
                },
              },
            ],
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'meta' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'Field', name: { kind: 'Name', value: 'sourceId' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'key' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'value' } },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<NihonSetSourceMetaMutation, NihonSetSourceMetaMutationVariables>;
export const NihonSettingsDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'query',
      name: { kind: 'Name', value: 'NihonSettings' },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'settings' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'FragmentSpread', name: { kind: 'Name', value: 'NihonServerSettings' } },
              ],
            },
          },
        ],
      },
    },
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonServerSettings' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'SettingsType' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'Field', name: { kind: 'Name', value: 'ip' } },
          { kind: 'Field', name: { kind: 'Name', value: 'port' } },
          { kind: 'Field', name: { kind: 'Name', value: 'webUIInterface' } },
          { kind: 'Field', name: { kind: 'Name', value: 'webUIFlavor' } },
          { kind: 'Field', name: { kind: 'Name', value: 'webUIChannel' } },
          { kind: 'Field', name: { kind: 'Name', value: 'webUIUpdateCheckInterval' } },
          { kind: 'Field', name: { kind: 'Name', value: 'initialOpenInBrowserEnabled' } },
          { kind: 'Field', name: { kind: 'Name', value: 'systemTrayEnabled' } },
          { kind: 'Field', name: { kind: 'Name', value: 'kcefEnabled' } },
          { kind: 'Field', name: { kind: 'Name', value: 'downloadsPath' } },
          { kind: 'Field', name: { kind: 'Name', value: 'downloadAsCbz' } },
          { kind: 'Field', name: { kind: 'Name', value: 'autoDownloadNewChapters' } },
          { kind: 'Field', name: { kind: 'Name', value: 'autoDownloadNewChaptersLimit' } },
          { kind: 'Field', name: { kind: 'Name', value: 'globalUpdateInterval' } },
          { kind: 'Field', name: { kind: 'Name', value: 'maxSourcesInParallel' } },
          { kind: 'Field', name: { kind: 'Name', value: 'backupPath' } },
          { kind: 'Field', name: { kind: 'Name', value: 'backupInterval' } },
          { kind: 'Field', name: { kind: 'Name', value: 'backupTime' } },
          { kind: 'Field', name: { kind: 'Name', value: 'backupTTL' } },
          { kind: 'Field', name: { kind: 'Name', value: 'autoBackupIncludeManga' } },
          { kind: 'Field', name: { kind: 'Name', value: 'autoBackupIncludeCategories' } },
          { kind: 'Field', name: { kind: 'Name', value: 'autoBackupIncludeChapters' } },
          { kind: 'Field', name: { kind: 'Name', value: 'autoBackupIncludeHistory' } },
          { kind: 'Field', name: { kind: 'Name', value: 'autoBackupIncludeTracking' } },
          { kind: 'Field', name: { kind: 'Name', value: 'autoBackupIncludeClientData' } },
          { kind: 'Field', name: { kind: 'Name', value: 'autoBackupIncludeServerSettings' } },
          { kind: 'Field', name: { kind: 'Name', value: 'excludeCompleted' } },
          { kind: 'Field', name: { kind: 'Name', value: 'excludeNotStarted' } },
          { kind: 'Field', name: { kind: 'Name', value: 'excludeUnreadChapters' } },
          { kind: 'Field', name: { kind: 'Name', value: 'excludeEntryWithUnreadChapters' } },
          { kind: 'Field', name: { kind: 'Name', value: 'updateMangas' } },
          { kind: 'Field', name: { kind: 'Name', value: 'debugLogsEnabled' } },
        ],
      },
    },
  ],
} as unknown as DocumentNode<NihonSettingsQuery, NihonSettingsQueryVariables>;
export const NihonSetSettingsDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'mutation',
      name: { kind: 'Name', value: 'NihonSetSettings' },
      variableDefinitions: [
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'settings' } },
          type: {
            kind: 'NonNullType',
            type: { kind: 'NamedType', name: { kind: 'Name', value: 'PartialSettingsTypeInput' } },
          },
        },
      ],
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'setSettings' },
            arguments: [
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'input' },
                value: {
                  kind: 'ObjectValue',
                  fields: [
                    {
                      kind: 'ObjectField',
                      name: { kind: 'Name', value: 'settings' },
                      value: { kind: 'Variable', name: { kind: 'Name', value: 'settings' } },
                    },
                  ],
                },
              },
            ],
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'settings' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      {
                        kind: 'FragmentSpread',
                        name: { kind: 'Name', value: 'NihonServerSettings' },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonServerSettings' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'SettingsType' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'Field', name: { kind: 'Name', value: 'ip' } },
          { kind: 'Field', name: { kind: 'Name', value: 'port' } },
          { kind: 'Field', name: { kind: 'Name', value: 'webUIInterface' } },
          { kind: 'Field', name: { kind: 'Name', value: 'webUIFlavor' } },
          { kind: 'Field', name: { kind: 'Name', value: 'webUIChannel' } },
          { kind: 'Field', name: { kind: 'Name', value: 'webUIUpdateCheckInterval' } },
          { kind: 'Field', name: { kind: 'Name', value: 'initialOpenInBrowserEnabled' } },
          { kind: 'Field', name: { kind: 'Name', value: 'systemTrayEnabled' } },
          { kind: 'Field', name: { kind: 'Name', value: 'kcefEnabled' } },
          { kind: 'Field', name: { kind: 'Name', value: 'downloadsPath' } },
          { kind: 'Field', name: { kind: 'Name', value: 'downloadAsCbz' } },
          { kind: 'Field', name: { kind: 'Name', value: 'autoDownloadNewChapters' } },
          { kind: 'Field', name: { kind: 'Name', value: 'autoDownloadNewChaptersLimit' } },
          { kind: 'Field', name: { kind: 'Name', value: 'globalUpdateInterval' } },
          { kind: 'Field', name: { kind: 'Name', value: 'maxSourcesInParallel' } },
          { kind: 'Field', name: { kind: 'Name', value: 'backupPath' } },
          { kind: 'Field', name: { kind: 'Name', value: 'backupInterval' } },
          { kind: 'Field', name: { kind: 'Name', value: 'backupTime' } },
          { kind: 'Field', name: { kind: 'Name', value: 'backupTTL' } },
          { kind: 'Field', name: { kind: 'Name', value: 'autoBackupIncludeManga' } },
          { kind: 'Field', name: { kind: 'Name', value: 'autoBackupIncludeCategories' } },
          { kind: 'Field', name: { kind: 'Name', value: 'autoBackupIncludeChapters' } },
          { kind: 'Field', name: { kind: 'Name', value: 'autoBackupIncludeHistory' } },
          { kind: 'Field', name: { kind: 'Name', value: 'autoBackupIncludeTracking' } },
          { kind: 'Field', name: { kind: 'Name', value: 'autoBackupIncludeClientData' } },
          { kind: 'Field', name: { kind: 'Name', value: 'autoBackupIncludeServerSettings' } },
          { kind: 'Field', name: { kind: 'Name', value: 'excludeCompleted' } },
          { kind: 'Field', name: { kind: 'Name', value: 'excludeNotStarted' } },
          { kind: 'Field', name: { kind: 'Name', value: 'excludeUnreadChapters' } },
          { kind: 'Field', name: { kind: 'Name', value: 'excludeEntryWithUnreadChapters' } },
          { kind: 'Field', name: { kind: 'Name', value: 'updateMangas' } },
          { kind: 'Field', name: { kind: 'Name', value: 'debugLogsEnabled' } },
        ],
      },
    },
  ],
} as unknown as DocumentNode<NihonSetSettingsMutation, NihonSetSettingsMutationVariables>;
export const NihonCategoriesDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'query',
      name: { kind: 'Name', value: 'NihonCategories' },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'categories' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'totalCount' } },
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'nodes' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'Field', name: { kind: 'Name', value: 'id' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'name' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'order' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'isDefaultCategory' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'includeInDownload' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'includeInUpdate' } },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<NihonCategoriesQuery, NihonCategoriesQueryVariables>;
export const NihonExtensionStoresDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'query',
      name: { kind: 'Name', value: 'NihonExtensionStores' },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'extensionStores' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'totalCount' } },
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'nodes' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      {
                        kind: 'FragmentSpread',
                        name: { kind: 'Name', value: 'NihonExtensionStoreFields' },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonExtensionStoreFields' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'ExtensionStoreType' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'Field', name: { kind: 'Name', value: 'indexUrl' } },
          { kind: 'Field', name: { kind: 'Name', value: 'name' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isLegacy' } },
          { kind: 'Field', name: { kind: 'Name', value: 'extensionListUrl' } },
          { kind: 'Field', name: { kind: 'Name', value: 'badgeLabel' } },
          { kind: 'Field', name: { kind: 'Name', value: 'contactWebsite' } },
          { kind: 'Field', name: { kind: 'Name', value: 'signingKey' } },
        ],
      },
    },
  ],
} as unknown as DocumentNode<NihonExtensionStoresQuery, NihonExtensionStoresQueryVariables>;
export const NihonAddExtensionStoreDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'mutation',
      name: { kind: 'Name', value: 'NihonAddExtensionStore' },
      variableDefinitions: [
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'indexUrl' } },
          type: {
            kind: 'NonNullType',
            type: { kind: 'NamedType', name: { kind: 'Name', value: 'String' } },
          },
        },
      ],
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'addExtensionStore' },
            arguments: [
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'input' },
                value: {
                  kind: 'ObjectValue',
                  fields: [
                    {
                      kind: 'ObjectField',
                      name: { kind: 'Name', value: 'indexUrl' },
                      value: { kind: 'Variable', name: { kind: 'Name', value: 'indexUrl' } },
                    },
                  ],
                },
              },
            ],
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'extensionStore' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      {
                        kind: 'FragmentSpread',
                        name: { kind: 'Name', value: 'NihonExtensionStoreFields' },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: 'FragmentDefinition',
      name: { kind: 'Name', value: 'NihonExtensionStoreFields' },
      typeCondition: { kind: 'NamedType', name: { kind: 'Name', value: 'ExtensionStoreType' } },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          { kind: 'Field', name: { kind: 'Name', value: 'indexUrl' } },
          { kind: 'Field', name: { kind: 'Name', value: 'name' } },
          { kind: 'Field', name: { kind: 'Name', value: 'isLegacy' } },
          { kind: 'Field', name: { kind: 'Name', value: 'extensionListUrl' } },
          { kind: 'Field', name: { kind: 'Name', value: 'badgeLabel' } },
          { kind: 'Field', name: { kind: 'Name', value: 'contactWebsite' } },
          { kind: 'Field', name: { kind: 'Name', value: 'signingKey' } },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  NihonAddExtensionStoreMutation,
  NihonAddExtensionStoreMutationVariables
>;
export const NihonRemoveExtensionStoreDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'mutation',
      name: { kind: 'Name', value: 'NihonRemoveExtensionStore' },
      variableDefinitions: [
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'indexUrl' } },
          type: {
            kind: 'NonNullType',
            type: { kind: 'NamedType', name: { kind: 'Name', value: 'String' } },
          },
        },
      ],
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'removeExtensionStore' },
            arguments: [
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'input' },
                value: {
                  kind: 'ObjectValue',
                  fields: [
                    {
                      kind: 'ObjectField',
                      name: { kind: 'Name', value: 'indexUrl' },
                      value: { kind: 'Variable', name: { kind: 'Name', value: 'indexUrl' } },
                    },
                  ],
                },
              },
            ],
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'extensionStore' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [{ kind: 'Field', name: { kind: 'Name', value: 'indexUrl' } }],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  NihonRemoveExtensionStoreMutation,
  NihonRemoveExtensionStoreMutationVariables
>;
export const NihonServerSummaryDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'query',
      name: { kind: 'Name', value: 'NihonServerSummary' },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'aboutServer' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'name' } },
                { kind: 'Field', name: { kind: 'Name', value: 'version' } },
              ],
            },
          },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'extensions' },
            arguments: [
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'condition' },
                value: {
                  kind: 'ObjectValue',
                  fields: [
                    {
                      kind: 'ObjectField',
                      name: { kind: 'Name', value: 'isInstalled' },
                      value: { kind: 'BooleanValue', value: true },
                    },
                  ],
                },
              },
            ],
            selectionSet: {
              kind: 'SelectionSet',
              selections: [{ kind: 'Field', name: { kind: 'Name', value: 'totalCount' } }],
            },
          },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'sources' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [{ kind: 'Field', name: { kind: 'Name', value: 'totalCount' } }],
            },
          },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'categories' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [{ kind: 'Field', name: { kind: 'Name', value: 'totalCount' } }],
            },
          },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'extensionStores' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'nodes' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [{ kind: 'Field', name: { kind: 'Name', value: 'indexUrl' } }],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<NihonServerSummaryQuery, NihonServerSummaryQueryVariables>;
