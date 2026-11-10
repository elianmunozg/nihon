import type { ElectronApplication, Page } from '@playwright/test';
import type { ExtensionEntry, RepositoryEntry, SourceEntry } from '@nihon/api-client';

export const fixtureRepositoryUrl = 'https://example.test/index.min.json';

/** Original metadata only: no APK, remote media, or personal source data in fixtures. */
export function fixtureExtension(overrides: Partial<ExtensionEntry> = {}): ExtensionEntry {
  return {
    pkgName: 'org.nihon.fixture.english',
    name: 'Fixture English',
    lang: 'en',
    versionName: '1.0',
    versionCodeLong: '1',
    hasUpdate: false,
    isInstalled: false,
    isObsolete: false,
    iconUrl: '/api/v1/extension/icon/org.nihon.fixture.english',
    contentWarning: 'SAFE',
    storeIndexUrl: fixtureRepositoryUrl,
    ...overrides,
  };
}

export async function mockExtensionApi(app: ElectronApplication, page: Page) {
  const extensions = [
    fixtureExtension(),
    fixtureExtension({ pkgName: 'org.nihon.fixture.spanish', name: 'Fixture Spanish', lang: 'es' }),
    fixtureExtension({
      pkgName: 'org.nihon.fixture.adult',
      name: 'Fixture Adult',
      contentWarning: 'NSFW',
    }),
  ];
  const repositories: RepositoryEntry[] = [];
  const sources: SourceEntry[] = [];
  let failNextInstall = false;
  let refreshes = 0;

  await app.evaluate((_electron, repoUrl) => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async (input, init) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      if (url === repoUrl)
        return new Response(
          JSON.stringify([
            {
              name: 'Fixture English',
              pkg: 'org.nihon.fixture.english',
              apk: 'fixture.apk',
              lang: 'en',
              code: 1,
              version: '1.0',
              nsfw: 0,
              sources: [],
            },
          ]),
          { headers: { 'content-type': 'application/json' } },
        );
      return originalFetch(input, init);
    };
  }, fixtureRepositoryUrl);

  await page.route('http://127.0.0.1:*/api/graphql', async (route) => {
    const body = route.request().postDataJSON() as {
      operationName?: string;
      query: string;
      variables?: Record<string, unknown>;
    };
    const name = body.operationName ?? /(?:query|mutation)\s+(\w+)/.exec(body.query)?.[1];
    const variables = body.variables ?? {};
    let data: unknown;
    switch (name) {
      case 'NihonExtensionStores':
        data = { extensionStores: { totalCount: repositories.length, nodes: repositories } };
        break;
      case 'NihonAddExtensionStore': {
        const repository: RepositoryEntry = {
          indexUrl: String(variables.indexUrl),
          name: 'Fixture repository',
          isLegacy: true,
          extensionListUrl: null,
          badgeLabel: 'Fixture',
          contactWebsite: '',
          signingKey: '',
        };
        repositories.push(repository);
        data = { addExtensionStore: { extensionStore: repository } };
        break;
      }
      case 'NihonRemoveExtensionStore': {
        const index = repositories.findIndex((repo) => repo.indexUrl === variables.indexUrl);
        const [removed] = repositories.splice(index, 1);
        data = { removeExtensionStore: { extensionStore: removed } };
        break;
      }
      case 'NihonExtensionCatalog':
        data = { extensions: { nodes: repositories.length ? extensions : [] } };
        break;
      case 'NihonFetchExtensions':
        refreshes += 1;
        data = { fetchExtensions: { extensions: repositories.length ? extensions : [] } };
        break;
      case 'NihonUpdateExtension': {
        const extension = extensions.find((entry) => entry.pkgName === variables.id);
        if (!extension) throw new Error('Unknown fixture extension.');
        const patch = variables.patch as {
          install?: boolean;
          update?: boolean;
          uninstall?: boolean;
        };
        if (failNextInstall && patch.install) {
          failNextInstall = false;
          await route.fulfill({
            json: { errors: [{ message: 'Fixture install blocked by server.' }] },
          });
          return;
        }
        extension.isInstalled = !patch.uninstall;
        extension.hasUpdate = false;
        if (patch.uninstall) sources.splice(0);
        else if (!sources.length)
          sources.push({
            id: '912345678901234567',
            name: 'Fixture source',
            displayName: 'Fixture source',
            lang: 'en',
            iconUrl: '/api/v1/source/icon/fixture',
            contentWarning: 'SAFE',
            supportsLatest: true,
            isConfigurable: false,
            extension: { pkgName: extension.pkgName, name: extension.name },
            meta: [],
          });
        data = { updateExtension: { extension } };
        break;
      }
      case 'NihonUpdateExtensions': {
        const ids = variables.ids as string[];
        const changed = extensions.filter((entry) => ids.includes(entry.pkgName));
        for (const entry of changed) {
          entry.hasUpdate = false;
          entry.versionName = '1.1';
        }
        data = { updateExtensions: { extensions: changed } };
        break;
      }
      case 'NihonSourcesDetailed':
        data = { sources: { nodes: sources } };
        break;
      case 'NihonSetSourceMeta': {
        const meta = variables.meta as { sourceId: string; key: string; value: string };
        const source = sources.find((entry) => entry.id === meta.sourceId);
        if (!source) throw new Error('Unknown fixture source.');
        source.meta = [...source.meta.filter((entry) => entry.key !== meta.key), meta];
        data = { setSourceMeta: { meta } };
        break;
      }
      default:
        await route.continue();
        return;
    }
    await route.fulfill({ json: { data: structuredClone(data) } });
  });
  return {
    extensions,
    repositories,
    sources,
    get refreshes() {
      return refreshes;
    },
    failInstall: () => {
      failNextInstall = true;
    },
  };
}
