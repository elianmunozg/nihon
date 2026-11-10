import { describe, expect, it } from 'vitest';
import {
  extensionStatus,
  filterExtensions,
  filterSources,
  groupSourcesByLanguage,
  sourceEnabled,
  sourcePinned,
  SOURCE_ENABLED_META_KEY,
  SOURCE_PINNED_META_KEY,
  validateRepositoryUrl,
} from './extension-logic';
import type { ExtensionEntry, ExtensionFilters, SourceEntry } from './extension-logic';

function extension(overrides: Partial<ExtensionEntry> = {}): ExtensionEntry {
  return {
    pkgName: 'example.one',
    name: 'One',
    lang: 'en',
    versionName: '1.0',
    versionCodeLong: '1',
    hasUpdate: false,
    isInstalled: false,
    isObsolete: false,
    iconUrl: '/api/v1/extension/icon/example.one',
    contentWarning: 'SAFE',
    storeIndexUrl: 'https://example.com/index.pb',
    ...overrides,
  };
}

const filters: ExtensionFilters = {
  tab: 'available',
  search: '',
  languages: [],
  showNsfw: false,
  sort: 'name',
};

function source(overrides: Partial<SourceEntry> = {}): SourceEntry {
  return {
    id: '9223372036854775800',
    name: 'One',
    displayName: 'One (EN)',
    lang: 'en',
    iconUrl: '/api/v1/extension/icon/example.one',
    contentWarning: 'SAFE',
    supportsLatest: true,
    isConfigurable: false,
    extension: { pkgName: 'example.one', name: 'One' },
    meta: [],
    ...overrides,
  };
}

describe('extension catalog filters', () => {
  it('separates installed, available and update tabs and hides both mixed and NSFW entries', () => {
    const entries = [
      extension(),
      extension({ pkgName: 'installed', isInstalled: true }),
      extension({ pkgName: 'update', isInstalled: true, hasUpdate: true }),
      extension({ pkgName: 'obsolete', isObsolete: true }),
      extension({ pkgName: 'mixed', contentWarning: 'MIXED' }),
      extension({ pkgName: 'nsfw', contentWarning: 'NSFW' }),
    ];
    expect(filterExtensions(entries, filters).map((entry) => entry.pkgName)).toEqual([
      'example.one',
    ]);
    expect(filterExtensions(entries, { ...filters, tab: 'installed' })).toHaveLength(2);
    expect(
      filterExtensions(entries, { ...filters, tab: 'updates' }).map((entry) => entry.pkgName),
    ).toEqual(['update']);
    expect(filterExtensions(entries, { ...filters, showNsfw: true })).toHaveLength(3);
  });

  it('combines a case-insensitive query and multiple languages without mutating the input', () => {
    const entries = [
      extension({ name: 'Library', lang: 'ja' }),
      extension({ pkgName: 'example.two', name: 'Library Two', lang: 'es' }),
      extension({ pkgName: 'example.three', name: 'Different', lang: 'en' }),
    ];
    expect(
      filterExtensions(entries, { ...filters, search: 'LIBRARY', languages: ['es', 'ja'] }),
    ).toEqual(entries.slice(0, 2));
    expect(entries[0]?.lang).toBe('ja');
  });

  it('sorts by language and by known local successful-action times, using name for unknown times', () => {
    const entries = [
      extension({ pkgName: 'b', name: 'Beta', lang: 'es' }),
      extension({ pkgName: 'a', name: 'Alpha', lang: 'en' }),
      extension({ pkgName: 'c', name: 'Charlie', lang: 'en' }),
    ];
    expect(
      filterExtensions(entries, { ...filters, sort: 'language' }).map((entry) => entry.pkgName),
    ).toEqual(['a', 'c', 'b']);
    expect(
      filterExtensions(entries, { ...filters, sort: 'recent', recentUpdates: { b: 100 } }).map(
        (entry) => entry.pkgName,
      ),
    ).toEqual(['b', 'a', 'c']);
  });

  it('gives obsolete status priority over update and installed flags', () => {
    expect(extensionStatus(extension())).toBe('available');
    expect(extensionStatus(extension({ isInstalled: true }))).toBe('installed');
    expect(extensionStatus(extension({ isInstalled: true, hasUpdate: true }))).toBe(
      'update available',
    );
    expect(
      extensionStatus(extension({ isInstalled: true, hasUpdate: true, isObsolete: true })),
    ).toBe('obsolete');
  });
});

describe('repository URL validation', () => {
  it('accepts JSON and protobuf indexes without requiring a guessed filename', () => {
    expect(
      validateRepositoryUrl(
        ' https://RAW.githubusercontent.com/keiyoushi/extensions/repo/index.min.json ',
      ),
    ).toBe('https://raw.githubusercontent.com/keiyoushi/extensions/repo/index.min.json');
    expect(validateRepositoryUrl('https://example.com/custom-index.pb?version=2')).toBe(
      'https://example.com/custom-index.pb?version=2',
    );
  });

  it.each([
    '',
    'index.pb',
    'ftp://example.com/index.pb',
    'file:///C:/index.pb',
    'https://person:secret@example.com/index.pb',
    'https://example.com/index.pb#fragment',
  ])('rejects an invalid or unsafe URL: %s', (input) => {
    expect(() => validateRepositoryUrl(input)).toThrow(Error);
  });
});

describe('server-persisted Nihon source metadata', () => {
  it('defaults to enabled and unpinned, and respects explicit metadata without number-converting IDs', () => {
    expect(sourceEnabled(source())).toBe(true);
    expect(sourcePinned(source())).toBe(false);
    const entry = source({
      meta: [
        { sourceId: '9223372036854775800', key: SOURCE_ENABLED_META_KEY, value: 'false' },
        { sourceId: '9223372036854775800', key: SOURCE_PINNED_META_KEY, value: 'true' },
      ],
    });
    expect(sourceEnabled(entry)).toBe(false);
    expect(sourcePinned(entry)).toBe(true);
    expect(entry.id).toBe('9223372036854775800');
  });

  it('filters disabled sources and sorts pinned sources first within language groups', () => {
    const entries = [
      source({ id: '1', name: 'Alpha' }),
      source({
        id: '2',
        name: 'Beta',
        meta: [{ sourceId: '2', key: SOURCE_PINNED_META_KEY, value: 'true' }],
      }),
      source({
        id: '3',
        name: 'Hidden',
        meta: [{ sourceId: '3', key: SOURCE_ENABLED_META_KEY, value: 'false' }],
      }),
      source({ id: '4', name: 'Japanese', lang: 'ja' }),
    ];
    expect(
      filterSources(entries, { languages: ['en'], showDisabled: false }).map((entry) => entry.id),
    ).toEqual(['2', '1']);
    expect(
      groupSourcesByLanguage(entries).map((group) => [
        group.language,
        group.sources.map((entry) => entry.id),
      ]),
    ).toEqual([
      ['en', ['2', '1', '3']],
      ['ja', ['4']],
    ]);
  });
});
