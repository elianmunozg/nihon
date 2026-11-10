import { Client, cacheExchange, fetchExchange } from '@urql/core';
import { ApiError, requireData, toApiError, settledResult } from './errors';
import {
  NihonAddExtensionStoreDocument,
  NihonCategoriesDocument,
  NihonExtensionStoresDocument,
  NihonExtensionCatalogDocument,
  NihonFetchExtensionsDocument,
  NihonInstalledExtensionsDocument,
  NihonRemoveExtensionStoreDocument,
  NihonServerInfoDocument,
  NihonServerSummaryDocument,
  NihonSetSettingsDocument,
  NihonSettingsDocument,
  NihonSourcesDocument,
  NihonSourcesDetailedDocument,
  NihonSetSourceMetaDocument,
  NihonUpdateExtensionDocument,
  NihonUpdateExtensionsDocument,
} from './generated';
import {
  SOURCE_ENABLED_META_KEY,
  SOURCE_PINNED_META_KEY,
  validateRepositoryUrl,
} from './extension-logic';
import type {
  ExtensionAction,
  ExtensionEntry,
  RepositoryEntry,
  SourceEntry,
} from './extension-logic';
import type {
  NihonCategoriesQuery,
  NihonExtensionStoresQuery,
  NihonInstalledExtensionsQuery,
  NihonServerInfoQuery,
  NihonServerSettingsFragment,
  NihonSourcesQuery,
  PartialSettingsTypeInput,
  SourceMetaTypeInput,
  UpdateExtensionPatchInput,
} from './generated';

export interface ServerStatusReader {
  getStatus(): Promise<{ state: string; endpoint?: string }>;
}

export interface ServerSummary {
  name: string;
  version: string;
  installedExtensions: number;
  sources: number;
  categories: number;
  extensionStores: readonly string[];
}

export interface ApiOptions {
  fetch?: typeof globalThis.fetch;
  requestTimeoutMs?: number;
}

/** The renderer may connect only to the ready endpoint selected by Electron main. */
export function validateGraphqlEndpoint(value: string): string {
  try {
    const url = new URL(value);
    if (
      url.protocol !== 'http:' ||
      url.hostname !== '127.0.0.1' ||
      !url.port ||
      url.pathname !== '/api/graphql' ||
      url.search ||
      url.hash ||
      url.username ||
      url.password
    ) {
      throw new Error('Unexpected endpoint.');
    }
    return url.href;
  } catch (cause) {
    throw new ApiError(
      'invalid-endpoint',
      'The local reading service supplied an invalid loopback GraphQL endpoint.',
      cause,
    );
  }
}

export class NihonApi {
  private extensionCache: ExtensionEntry[] | undefined;
  private sourceCache: SourceEntry[] | undefined;

  constructor(
    readonly client: Client,
    private readonly endpoint: string,
  ) {}

  /** Icons are served by Suwayomi's loopback proxy, never a renderer remote-image exception. */
  resolveMediaUrl(path: string): string {
    try {
      const base = new URL(this.endpoint);
      const url = new URL(path, base);
      if (url.origin !== base.origin || url.username || url.password) {
        throw new Error('Unexpected media origin.');
      }
      return url.href;
    } catch (cause) {
      throw new ApiError(
        'invalid-response',
        'The reading service supplied an invalid icon URL.',
        cause,
      );
    }
  }

  async listExtensionCatalog(force = false): Promise<ExtensionEntry[]> {
    if (!force && this.extensionCache) return [...this.extensionCache];
    const data = requireData(
      await this.client
        .query(NihonExtensionCatalogDocument, {}, { requestPolicy: 'network-only' })
        .toPromise(),
    );
    this.extensionCache = data.extensions.nodes;
    return [...this.extensionCache];
  }

  /** The upstream refresh logs per-store failures; the caller probes and reports them separately. */
  async refreshExtensions(failedRepositoryUrls: readonly string[] = []): Promise<ExtensionEntry[]> {
    const previous = this.extensionCache ?? [];
    const data = requireData(
      await this.client.mutation(NihonFetchExtensionsDocument, {}).toPromise(),
    );
    if (!data.fetchExtensions) {
      throw new ApiError(
        'invalid-response',
        'The reading service returned no extension refresh result.',
      );
    }
    const failed = new Set(failedRepositoryUrls);
    const preserved = previous.filter(
      (entry) => entry.storeIndexUrl && failed.has(entry.storeIndexUrl),
    );
    const preservedPackages = new Set(preserved.map((entry) => entry.pkgName));
    this.extensionCache = [
      ...data.fetchExtensions.extensions.filter((entry) => !preservedPackages.has(entry.pkgName)),
      ...preserved,
    ];
    this.sourceCache = undefined;
    return [...this.extensionCache];
  }

  async updateExtension(pkgName: string, action: ExtensionAction): Promise<ExtensionEntry | null> {
    const patch: UpdateExtensionPatchInput = { [action]: true };
    const data = requireData(
      await this.client.mutation(NihonUpdateExtensionDocument, { id: pkgName, patch }).toPromise(),
    );
    if (!data.updateExtension) {
      throw new ApiError(
        'invalid-response',
        'The reading service returned no extension action result.',
      );
    }
    const extension = data.updateExtension.extension ?? null;
    if (!extension && action !== 'uninstall') {
      throw new ApiError('invalid-response', 'The reading service returned no updated extension.');
    }
    this.updateCachedExtensions(extension ? [extension] : [], extension ? [] : [pkgName]);
    return extension;
  }

  async updateAllExtensions(ids: readonly string[]): Promise<ExtensionEntry[]> {
    if (!ids.length) return [];
    const data = requireData(
      await this.client
        .mutation(NihonUpdateExtensionsDocument, { ids: [...ids], patch: { update: true } })
        .toPromise(),
    );
    if (!data.updateExtensions) {
      throw new ApiError(
        'invalid-response',
        'The reading service returned no extension update result.',
      );
    }
    this.updateCachedExtensions(data.updateExtensions.extensions);
    return data.updateExtensions.extensions;
  }

  private updateCachedExtensions(
    entries: readonly ExtensionEntry[],
    removed: readonly string[] = [],
  ): void {
    if (this.extensionCache) {
      const replacements = new Map(entries.map((entry) => [entry.pkgName, entry]));
      const excluded = new Set([...removed, ...replacements.keys()]);
      this.extensionCache = [
        ...this.extensionCache.filter((entry) => !excluded.has(entry.pkgName)),
        ...entries,
      ];
    }
    this.sourceCache = undefined;
  }

  async listSourcesDetailed(force = false): Promise<SourceEntry[]> {
    if (!force && this.sourceCache) return [...this.sourceCache];
    const data = requireData(
      await this.client
        .query(NihonSourcesDetailedDocument, {}, { requestPolicy: 'network-only' })
        .toPromise(),
    );
    this.sourceCache = data.sources.nodes;
    return [...this.sourceCache];
  }

  async setSourceEnabled(id: string, enabled: boolean): Promise<void> {
    await this.setSourceMetadata({
      sourceId: id,
      key: SOURCE_ENABLED_META_KEY,
      value: String(enabled),
    });
  }

  async setSourcePinned(id: string, pinned: boolean): Promise<void> {
    await this.setSourceMetadata({
      sourceId: id,
      key: SOURCE_PINNED_META_KEY,
      value: String(pinned),
    });
  }

  private async setSourceMetadata(meta: SourceMetaTypeInput): Promise<void> {
    const data = requireData(
      await this.client.mutation(NihonSetSourceMetaDocument, { meta }).toPromise(),
    );
    if (!data.setSourceMeta) {
      throw new ApiError(
        'invalid-response',
        'The reading service returned no saved source setting.',
      );
    }
    const saved = data.setSourceMeta.meta;
    this.sourceCache = this.sourceCache?.map((source) =>
      source.id === saved.sourceId
        ? { ...source, meta: [...source.meta.filter((entry) => entry.key !== saved.key), saved] }
        : source,
    );
  }

  async getAbout(): Promise<NihonServerInfoQuery['aboutServer']> {
    return requireData(await this.client.query(NihonServerInfoDocument, {}).toPromise())
      .aboutServer;
  }

  async listInstalledExtensions(): Promise<NihonInstalledExtensionsQuery['extensions']> {
    return requireData(await this.client.query(NihonInstalledExtensionsDocument, {}).toPromise())
      .extensions;
  }

  async listSources(): Promise<NihonSourcesQuery['sources']> {
    return requireData(await this.client.query(NihonSourcesDocument, {}).toPromise()).sources;
  }

  async getSettings(): Promise<NihonServerSettingsFragment> {
    return requireData(await this.client.query(NihonSettingsDocument, {}).toPromise()).settings;
  }

  async setSettings(settings: PartialSettingsTypeInput): Promise<NihonServerSettingsFragment> {
    return requireData(
      await this.client.mutation(NihonSetSettingsDocument, { settings }).toPromise(),
    ).setSettings.settings;
  }

  async listCategories(signal?: AbortSignal): Promise<NihonCategoriesQuery['categories']> {
    return requireData(
      await settledResult(
        this.client.query(
          NihonCategoriesDocument,
          {},
          { requestPolicy: 'network-only', ...(signal ? { fetchOptions: { signal } } : {}) },
        ),
        signal,
      ),
    ).categories;
  }

  async listExtensionRepositories(): Promise<NihonExtensionStoresQuery['extensionStores']> {
    return requireData(
      await this.client
        .query(NihonExtensionStoresDocument, {}, { requestPolicy: 'network-only' })
        .toPromise(),
    ).extensionStores;
  }

  async addExtensionRepository(indexUrl: string): Promise<RepositoryEntry> {
    const data = requireData(
      await this.client
        .mutation(NihonAddExtensionStoreDocument, { indexUrl: validateRepositoryUrl(indexUrl) })
        .toPromise(),
    );
    if (!data.addExtensionStore) {
      throw new ApiError('invalid-response', 'The reading service returned no added repository.');
    }
    return data.addExtensionStore.extensionStore;
  }

  async removeExtensionRepository(indexUrl: string): Promise<void> {
    requireData(
      await this.client.mutation(NihonRemoveExtensionStoreDocument, { indexUrl }).toPromise(),
    );
    this.extensionCache = this.extensionCache?.filter(
      (entry) => entry.isInstalled || entry.storeIndexUrl !== indexUrl,
    );
  }

  /** Stable Suwayomi uses extension-store mutations rather than setSettings for repositories. */
  async setExtensionRepositories(indexUrls: readonly string[]): Promise<void> {
    const desired = [...new Set(indexUrls.map(validateRepositoryUrl))];
    const current = (await this.listExtensionRepositories()).nodes.map((store) => store.indexUrl);
    const canonical = new Set<string>();
    // Validate additions before removing an existing repository when a new store is unreachable.
    for (const indexUrl of desired) {
      canonical.add(
        current.includes(indexUrl)
          ? indexUrl
          : (await this.addExtensionRepository(indexUrl)).indexUrl,
      );
    }
    for (const indexUrl of current) {
      if (!canonical.has(indexUrl)) await this.removeExtensionRepository(indexUrl);
    }
  }

  async getServerSummary(): Promise<ServerSummary> {
    const data = requireData(
      await this.client
        .query(NihonServerSummaryDocument, {}, { requestPolicy: 'network-only' })
        .toPromise(),
    );
    return {
      name: data.aboutServer.name,
      version: data.aboutServer.version,
      installedExtensions: data.extensions.totalCount,
      sources: data.sources.totalCount,
      categories: data.categories.totalCount,
      extensionStores: data.extensionStores.nodes.map((store) => store.indexUrl),
    };
  }
}

export async function createNihonApi(
  bridge: ServerStatusReader,
  options: ApiOptions = {},
): Promise<NihonApi> {
  let status: Awaited<ReturnType<ServerStatusReader['getStatus']>>;
  try {
    status = await bridge.getStatus();
  } catch (cause) {
    throw toApiError(cause);
  }
  if (status.state !== 'ready' || !status.endpoint) {
    throw new ApiError('unavailable', 'The local reading service is not ready yet.');
  }
  const endpoint = validateGraphqlEndpoint(status.endpoint);
  const fetch = options.fetch ?? globalThis.fetch;
  return new NihonApi(
    new Client({
      url: endpoint,
      exchanges: [cacheExchange, fetchExchange],
      preferGetMethod: false,
      fetch: (input, init) =>
        fetch(input, {
          ...init,
          signal: AbortSignal.any([
            AbortSignal.timeout(options.requestTimeoutMs ?? 120_000),
            ...(init?.signal ? [init.signal] : []),
          ]),
        }),
    }),
    endpoint,
  );
}
