import { Client, cacheExchange, fetchExchange } from '@urql/core';
import { ApiError, requireData, toApiError } from './errors';
import {
  NihonAddExtensionStoreDocument,
  NihonCategoriesDocument,
  NihonExtensionStoresDocument,
  NihonInstalledExtensionsDocument,
  NihonRemoveExtensionStoreDocument,
  NihonServerInfoDocument,
  NihonServerSummaryDocument,
  NihonSetSettingsDocument,
  NihonSettingsDocument,
  NihonSourcesDocument,
} from './generated';
import type {
  NihonCategoriesQuery,
  NihonExtensionStoresQuery,
  NihonInstalledExtensionsQuery,
  NihonServerInfoQuery,
  NihonServerSettingsFragment,
  NihonSourcesQuery,
  PartialSettingsTypeInput,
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
  constructor(readonly client: Client) {}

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

  async listCategories(): Promise<NihonCategoriesQuery['categories']> {
    return requireData(await this.client.query(NihonCategoriesDocument, {}).toPromise()).categories;
  }

  async listExtensionRepositories(): Promise<NihonExtensionStoresQuery['extensionStores']> {
    return requireData(await this.client.query(NihonExtensionStoresDocument, {}).toPromise())
      .extensionStores;
  }

  async addExtensionRepository(indexUrl: string): Promise<void> {
    requireData(
      await this.client.mutation(NihonAddExtensionStoreDocument, { indexUrl }).toPromise(),
    );
  }

  async removeExtensionRepository(indexUrl: string): Promise<void> {
    requireData(
      await this.client.mutation(NihonRemoveExtensionStoreDocument, { indexUrl }).toPromise(),
    );
  }

  /** Stable Suwayomi uses extension-store mutations rather than setSettings for repositories. */
  async setExtensionRepositories(indexUrls: readonly string[]): Promise<void> {
    const desired = [...new Set(indexUrls)];
    const current = (await this.listExtensionRepositories()).nodes.map((store) => store.indexUrl);
    // Validate additions before removing an existing repository when a new store is unreachable.
    for (const indexUrl of desired) {
      if (!current.includes(indexUrl)) await this.addExtensionRepository(indexUrl);
    }
    for (const indexUrl of current) {
      if (!desired.includes(indexUrl)) await this.removeExtensionRepository(indexUrl);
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
  return new NihonApi(
    new Client({
      url: validateGraphqlEndpoint(status.endpoint),
      exchanges: [cacheExchange, fetchExchange],
      preferGetMethod: false,
      ...(options.fetch ? { fetch: options.fetch } : {}),
    }),
  );
}
