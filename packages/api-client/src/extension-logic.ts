import type {
  NihonExtensionFieldsFragment,
  NihonExtensionStoreFieldsFragment,
  NihonSourceFieldsFragment,
} from './generated';

export type ExtensionEntry = NihonExtensionFieldsFragment;
export type RepositoryEntry = NihonExtensionStoreFieldsFragment;
export type SourceEntry = NihonSourceFieldsFragment;
export type ExtensionAction = 'install' | 'update' | 'uninstall';
export type ExtensionTab = 'installed' | 'available' | 'updates';
export type ExtensionSort = 'name' | 'language' | 'recent';
export type ExtensionStatus = 'obsolete' | 'update available' | 'installed' | 'available';

export const SOURCE_ENABLED_META_KEY = 'nihon.enabled';
export const SOURCE_PINNED_META_KEY = 'nihon.pinned';

const collator = new Intl.Collator('en', { sensitivity: 'base', numeric: true });

export function extensionStatus(extension: ExtensionEntry): ExtensionStatus {
  if (extension.isObsolete) return 'obsolete';
  if (extension.isInstalled && extension.hasUpdate) return 'update available';
  return extension.isInstalled ? 'installed' : 'available';
}

export interface ExtensionFilters {
  tab: ExtensionTab;
  search: string;
  languages: readonly string[];
  showNsfw: boolean;
  sort: ExtensionSort;
  /** Suwayomi exposes no release timestamp; these are successful local action times. */
  recentUpdates?: Readonly<Record<string, number>>;
}

export function filterExtensions(
  entries: readonly ExtensionEntry[],
  filters: ExtensionFilters,
): ExtensionEntry[] {
  const search = filters.search.trim().toLocaleLowerCase('en');
  const languages = new Set(filters.languages);
  return entries
    .filter((entry) => {
      const inTab =
        filters.tab === 'installed'
          ? entry.isInstalled
          : filters.tab === 'updates'
            ? entry.isInstalled && entry.hasUpdate
            : !entry.isInstalled && !entry.isObsolete;
      return (
        inTab &&
        (filters.showNsfw || entry.contentWarning === 'SAFE') &&
        (!languages.size || languages.has(entry.lang)) &&
        (!search ||
          `${entry.name} ${entry.pkgName} ${entry.lang}`.toLocaleLowerCase('en').includes(search))
      );
    })
    .sort((left, right) => {
      if (filters.sort === 'language') {
        const languageOrder = collator.compare(left.lang, right.lang);
        if (languageOrder) return languageOrder;
      }
      if (filters.sort === 'recent') {
        const recentOrder =
          (filters.recentUpdates?.[right.pkgName] ?? 0) -
          (filters.recentUpdates?.[left.pkgName] ?? 0);
        if (recentOrder) return recentOrder;
      }
      return (
        collator.compare(left.name, right.name) || collator.compare(left.pkgName, right.pkgName)
      );
    });
}

export function validateRepositoryUrl(input: string): string {
  if (!input.trim()) throw new Error('Enter a repository index URL.');
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    throw new Error('Enter a valid HTTP or HTTPS repository index URL.');
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    throw new Error('Repository URLs must use HTTP or HTTPS.');
  }
  if (url.username || url.password) {
    throw new Error('Repository URLs must not contain a username or password.');
  }
  if (url.hash) throw new Error('Repository URLs must not contain a fragment.');
  return url.href;
}

/** This client metadata controls visibility in Nihon, not execution in Suwayomi. */
export function sourceEnabled(source: SourceEntry): boolean {
  return source.meta.find((meta) => meta.key === SOURCE_ENABLED_META_KEY)?.value !== 'false';
}

export function sourcePinned(source: SourceEntry): boolean {
  return source.meta.find((meta) => meta.key === SOURCE_PINNED_META_KEY)?.value === 'true';
}

export interface SourceFilters {
  search?: string;
  languages?: readonly string[];
  showDisabled?: boolean;
}

export function filterSources(
  entries: readonly SourceEntry[],
  filters: SourceFilters = {},
): SourceEntry[] {
  const search = filters.search?.trim().toLocaleLowerCase('en');
  const languages = new Set(filters.languages);
  return entries
    .filter(
      (entry) =>
        (filters.showDisabled !== false || sourceEnabled(entry)) &&
        (!languages.size || languages.has(entry.lang)) &&
        (!search ||
          `${entry.name} ${entry.displayName} ${entry.extension.name}`
            .toLocaleLowerCase('en')
            .includes(search)),
    )
    .sort(
      (left, right) =>
        Number(sourcePinned(right)) - Number(sourcePinned(left)) ||
        collator.compare(left.lang, right.lang) ||
        collator.compare(left.name, right.name) ||
        collator.compare(left.id, right.id),
    );
}

export interface SourceLanguageGroup {
  language: string;
  sources: SourceEntry[];
}

export function groupSourcesByLanguage(entries: readonly SourceEntry[]): SourceLanguageGroup[] {
  const groups = new Map<string, SourceEntry[]>();
  for (const entry of filterSources(entries)) {
    const group = groups.get(entry.lang);
    if (group) group.push(entry);
    else groups.set(entry.lang, [entry]);
  }
  return [...groups.entries()]
    .sort(([left], [right]) => collator.compare(left, right))
    .map(([language, sources]) => ({ language, sources }));
}
