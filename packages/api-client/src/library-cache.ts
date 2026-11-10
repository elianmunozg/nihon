import type { LibraryCategory, MangaCard } from './manga-client';
export interface LibrarySnapshot {
  version: 1;
  mangas: MangaCard[];
  categories: LibraryCategory[];
}
const record = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value);
const string = (value: unknown): value is string => typeof value === 'string';
const nullableString = (value: unknown) => value === null || string(value);
const integer = (value: unknown): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
function card(value: unknown): value is MangaCard {
  if (
    !record(value) ||
    !integer(value.id) ||
    !string(value.title) ||
    typeof value.initialized !== 'boolean' ||
    typeof value.inLibrary !== 'boolean' ||
    !['thumbnailUrl', 'thumbnailUrlLastFetched', 'chaptersLastFetchedAt'].every((key) =>
      nullableString(value[key]),
    ) ||
    !string(value.inLibraryAt) ||
    !['unreadCount', 'downloadCount', 'bookmarkCount'].every((key) => integer(value[key])) ||
    ![
      'UNKNOWN',
      'ONGOING',
      'COMPLETED',
      'LICENSED',
      'PUBLISHING_FINISHED',
      'CANCELLED',
      'ON_HIATUS',
    ].includes(String(value.status))
  )
    return false;
  if (
    value.lastReadChapter !== null &&
    (!record(value.lastReadChapter) ||
      !string(value.lastReadChapter.lastReadAt) ||
      !integer(value.lastReadChapter.lastPageRead))
  )
    return false;
  if (
    value.latestUploadedChapter !== null &&
    (!record(value.latestUploadedChapter) || !string(value.latestUploadedChapter.uploadDate))
  )
    return false;
  if (
    value.source !== null &&
    (!record(value.source) ||
      !['id', 'displayName', 'lang'].every((key) =>
        string((value.source as Record<string, unknown>)[key]),
      ) ||
      !['SAFE', 'MIXED', 'NSFW'].includes(String(value.source.contentWarning)) ||
      !Array.isArray(value.source.meta) ||
      !value.source.meta.every(
        (item: unknown) =>
          record(item) && ['sourceId', 'key', 'value'].every((key) => string(item[key])),
      ))
  )
    return false;
  return (
    record(value.categories) &&
    Array.isArray(value.categories.nodes) &&
    value.categories.nodes.every(
      (item: unknown) => record(item) && integer(item.id) && string(item.name),
    )
  );
}
export function parseLibrarySnapshot(value: unknown): LibrarySnapshot | null {
  if (
    !record(value) ||
    value.version !== 1 ||
    !Array.isArray(value.mangas) ||
    !value.mangas.every(card) ||
    !Array.isArray(value.categories) ||
    !value.categories.every(
      (item: unknown) =>
        record(item) &&
        integer(item.id) &&
        string(item.name) &&
        integer(item.order) &&
        typeof item.isDefaultCategory === 'boolean',
    )
  )
    return null;
  return value as unknown as LibrarySnapshot;
}
