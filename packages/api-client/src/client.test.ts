import { CombinedError } from '@urql/core';
import { buildSchema, parse, validate } from 'graphql';
import { describe, expect, it, vi } from 'vitest';
import { createNihonApi, validateGraphqlEndpoint } from './client';
import { ApiError, requireData, toApiError } from './errors';
import { SOURCE_ENABLED_META_KEY, sourceEnabled } from './extension-logic';
import type { ExtensionEntry, SourceEntry } from './extension-logic';
import schemaText from '../schema/suwayomi.graphql?raw';
import operationText from './operations.graphql?raw';

describe('managed GraphQL connection', () => {
  it('reads the runtime endpoint from preload and executes a generated operation with urql', async () => {
    const endpoint = 'http://127.0.0.1:53291/api/graphql';
    const fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(
      new Response(
        JSON.stringify({
          data: {
            aboutServer: { name: 'Suwayomi-Server', version: 'v2.4.2366' },
            extensions: { totalCount: 0 },
            sources: { totalCount: 1 },
            categories: { totalCount: 1 },
            extensionStores: { nodes: [] },
          },
        }),
        { headers: { 'content-type': 'application/json' } },
      ),
    );
    const bridge = { getStatus: vi.fn().mockResolvedValue({ state: 'ready', endpoint }) };
    const api = await createNihonApi(bridge, { fetch });
    await expect(api.getServerSummary()).resolves.toEqual({
      name: 'Suwayomi-Server',
      version: 'v2.4.2366',
      installedExtensions: 0,
      sources: 1,
      categories: 1,
      extensionStores: [],
    });
    expect(bridge.getStatus).toHaveBeenCalledOnce();
    expect(fetch).toHaveBeenCalledOnce();
    const [url, request] = fetch.mock.calls[0]!;
    expect(String(url)).toBe(endpoint);
    expect(request?.method).toBe('POST');
    expect(JSON.parse(String(request?.body))).toMatchObject({
      operationName: 'NihonServerSummary',
    });
  });

  it('does not issue a request before the manager is ready', async () => {
    const fetch = vi.fn<typeof globalThis.fetch>();
    await expect(
      createNihonApi({ getStatus: async () => ({ state: 'starting' }) }, { fetch }),
    ).rejects.toMatchObject({ kind: 'unavailable', retryable: true });
    expect(fetch).not.toHaveBeenCalled();
  });

  it.each([
    'https://127.0.0.1:53291/api/graphql',
    'http://localhost:53291/api/graphql',
    'http://example.com:53291/api/graphql',
    'http://127.0.0.1:53291/other',
    'http://127.0.0.1:53291/api/graphql?remote=true',
    'http://user:secret@127.0.0.1:53291/api/graphql',
    'file:///C:/server',
  ])('rejects an endpoint outside the managed loopback route: %s', (endpoint) => {
    expect(() => validateGraphqlEndpoint(endpoint)).toThrow(ApiError);
  });
});

describe('typed API failures', () => {
  it('distinguishes a transport interruption from a GraphQL operation error', () => {
    const network = toApiError(
      new CombinedError({ networkError: new Error('Connection refused') }),
    );
    expect(network).toMatchObject({ kind: 'transport', retryable: true });
    const operation = toApiError(
      new CombinedError({ graphQLErrors: ['The supplied setting is invalid.'] }),
    );
    expect(operation).toMatchObject({ kind: 'graphql', retryable: false });
    expect(operation.message).toBe('The supplied setting is invalid.');
  });

  it('rejects partial GraphQL failures and absent data instead of presenting success', () => {
    const error = new CombinedError({ graphQLErrors: ['Not authorized'] });
    expect(() => requireData({ data: { count: 10 }, error })).toThrow('Not authorized');
    expect(() => requireData({})).toThrow('returned no GraphQL data');
  });
});

describe('committed live schema contract', () => {
  it('validates every checked-in operation against the introspected schema snapshot', () => {
    const schema = buildSchema(schemaText);
    const operations = parse(operationText);
    expect(validate(schema, operations)).toEqual([]);
  });
});

const endpoint = 'http://127.0.0.1:53291/api/graphql';
const readyBridge = { getStatus: async () => ({ state: 'ready', endpoint }) };
const extension: ExtensionEntry = {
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
};

function graphqlResponse(data: unknown): Response {
  return new Response(JSON.stringify({ data }), {
    headers: { 'content-type': 'application/json' },
  });
}

describe('extension and source API operations', () => {
  it('caches tab catalogs, preserves a failed repo last-good entries, and updates the cache after install', async () => {
    const installed = { ...extension, isInstalled: true };
    const fetch = vi
      .fn<typeof globalThis.fetch>()
      .mockResolvedValueOnce(graphqlResponse({ extensions: { nodes: [extension] } }))
      .mockResolvedValueOnce(graphqlResponse({ fetchExtensions: { extensions: [] } }))
      .mockResolvedValueOnce(graphqlResponse({ updateExtension: { extension: installed } }));
    const api = await createNihonApi(readyBridge, { fetch });
    expect(await api.listExtensionCatalog()).toEqual([extension]);
    expect(await api.listExtensionCatalog()).toEqual([extension]);
    expect(fetch).toHaveBeenCalledOnce();
    expect(await api.refreshExtensions(['https://example.com/index.pb'])).toEqual([extension]);
    expect(await api.updateExtension(extension.pkgName, 'install')).toEqual(installed);
    expect(await api.listExtensionCatalog()).toEqual([installed]);
    expect(fetch).toHaveBeenCalledTimes(3);
    expect(JSON.parse(String(fetch.mock.calls[2]?.[1]?.body))).toMatchObject({
      operationName: 'NihonUpdateExtension',
      variables: { id: extension.pkgName, patch: { install: true } },
    });
  });

  it('persists source flags using generated metadata mutations and keeps long IDs as strings', async () => {
    const id = '9223372036854775800';
    const source: SourceEntry = {
      id,
      name: 'One',
      displayName: 'One (EN)',
      lang: 'en',
      iconUrl: extension.iconUrl,
      contentWarning: 'SAFE',
      supportsLatest: true,
      isConfigurable: false,
      extension: { pkgName: extension.pkgName, name: extension.name },
      meta: [],
    };
    const meta = { sourceId: id, key: SOURCE_ENABLED_META_KEY, value: 'false' };
    const fetch = vi
      .fn<typeof globalThis.fetch>()
      .mockResolvedValueOnce(graphqlResponse({ sources: { nodes: [source] } }))
      .mockResolvedValueOnce(graphqlResponse({ setSourceMeta: { meta } }));
    const api = await createNihonApi(readyBridge, { fetch });
    await api.listSourcesDetailed();
    await api.setSourceEnabled(id, false);
    expect(sourceEnabled((await api.listSourcesDetailed())[0]!)).toBe(false);
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(JSON.parse(String(fetch.mock.calls[1]?.[1]?.body))).toMatchObject({
      operationName: 'NihonSetSourceMeta',
      variables: { meta },
    });
  });

  it('returns the canonical repository URL selected by Suwayomi rather than the submitted legacy URL', async () => {
    const repository = {
      indexUrl: 'https://example.com/index.pb',
      name: 'Example',
      isLegacy: false,
      extensionListUrl: null,
      badgeLabel: 'Example',
      contactWebsite: '',
      signingKey: 'key',
    };
    const fetch = vi
      .fn<typeof globalThis.fetch>()
      .mockResolvedValueOnce(
        graphqlResponse({ addExtensionStore: { extensionStore: repository } }),
      );
    const api = await createNihonApi(readyBridge, { fetch });
    expect(await api.addExtensionRepository('https://example.com/index.min.json')).toEqual(
      repository,
    );
  });

  it('does not remove an existing canonical store when replacing repositories with its legacy alias', async () => {
    const repository = {
      indexUrl: 'https://example.com/index.pb',
      name: 'Example',
      isLegacy: false,
      extensionListUrl: null,
      badgeLabel: 'Example',
      contactWebsite: '',
      signingKey: 'key',
    };
    const fetch = vi
      .fn<typeof globalThis.fetch>()
      .mockResolvedValueOnce(
        graphqlResponse({ extensionStores: { totalCount: 1, nodes: [repository] } }),
      )
      .mockResolvedValueOnce(
        graphqlResponse({ addExtensionStore: { extensionStore: repository } }),
      );
    const api = await createNihonApi(readyBridge, { fetch });
    await api.setExtensionRepositories(['https://example.com/index.min.json']);
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('accepts only icons from the managed service origin', async () => {
    const api = await createNihonApi(readyBridge);
    expect(api.resolveMediaUrl(extension.iconUrl)).toBe(
      'http://127.0.0.1:53291/api/v1/extension/icon/example.one',
    );
    expect(() => api.resolveMediaUrl('https://example.com/icon.png')).toThrow(ApiError);
    expect(() => api.resolveMediaUrl('http://127.0.0.1:53292/icon.png')).toThrow(ApiError);
    expect(() => api.resolveMediaUrl('javascript:alert(1)')).toThrow(ApiError);
  });

  it('keeps the server action failure text and refuses a null install result', async () => {
    const fetch = vi
      .fn<typeof globalThis.fetch>()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ errors: [{ message: 'Extension signature mismatch.' }] }), {
          headers: { 'content-type': 'application/json' },
        }),
      )
      .mockResolvedValueOnce(graphqlResponse({ updateExtension: { extension: null } }));
    const api = await createNihonApi(readyBridge, { fetch });
    await expect(api.updateExtension(extension.pkgName, 'install')).rejects.toMatchObject({
      kind: 'graphql',
      message: 'Extension signature mismatch.',
    });
    await expect(api.updateExtension(extension.pkgName, 'install')).rejects.toMatchObject({
      kind: 'invalid-response',
    });
  });
});
