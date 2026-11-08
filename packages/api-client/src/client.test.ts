import { CombinedError } from '@urql/core';
import { buildSchema, parse, validate } from 'graphql';
import { describe, expect, it, vi } from 'vitest';
import { createNihonApi, validateGraphqlEndpoint } from './client';
import { ApiError, requireData, toApiError } from './errors';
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
