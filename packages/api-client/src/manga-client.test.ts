import { describe, expect, it, vi } from 'vitest';
import { mangaFixture } from '../../../tests/support/catalog-fixtures';
import { createNihonApi } from './client';
import { MangaApi } from './manga-client';
const bridge = {
  getStatus: async () => ({ state: 'ready', endpoint: 'http://127.0.0.1:54321/api/graphql' }),
};
const response = (data: unknown) =>
  new Response(JSON.stringify({ data }), { headers: { 'content-type': 'application/json' } });
describe('generated manga transport', () => {
  it('reads all library pages with explicit offsets and preserves generated cards', async () => {
    const fetch = vi
      .fn<typeof globalThis.fetch>()
      .mockResolvedValueOnce(
        response({
          mangas: {
            nodes: [mangaFixture({ id: 1 }), mangaFixture({ id: 2 })],
            pageInfo: { hasNextPage: true },
            totalCount: 3,
          },
        }),
      )
      .mockResolvedValueOnce(
        response({
          mangas: {
            nodes: [mangaFixture({ id: 3 })],
            pageInfo: { hasNextPage: false },
            totalCount: 3,
          },
        }),
      );
    const api = new MangaApi(await createNihonApi(bridge, { fetch }));
    expect((await api.library()).map((manga) => manga.id)).toEqual([1, 2, 3]);
    expect(
      fetch.mock.calls.map(([, init]) => JSON.parse(String(init?.body)).variables.offset),
    ).toEqual([0, 2]);
  });
  it('propagates cancellation from navigation into the real urql fetch signal', async () => {
    const fetch = vi.fn<typeof globalThis.fetch>().mockImplementation(
      (_input, init) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener(
            'abort',
            () => reject(new DOMException('Aborted', 'AbortError')),
            { once: true },
          );
        }),
    );
    const api = new MangaApi(await createNihonApi(bridge, { fetch }));
    const controller = new AbortController();
    const pending = api.source('123', controller.signal);
    await vi.waitFor(() => expect(fetch).toHaveBeenCalledTimes(1));
    controller.abort();
    await expect(pending).rejects.toMatchObject({ kind: 'transport' });
    expect(fetch.mock.calls[0]?.[1]?.signal?.aborted).toBe(true);
  });
  it('does not present a nullable server mutation result as a successful category action', async () => {
    const fetch = vi
      .fn<typeof globalThis.fetch>()
      .mockResolvedValue(response({ updateCategory: null }));
    const api = new MangaApi(await createNihonApi(bridge, { fetch }));
    await expect(api.renameCategory(1, 'Renamed')).rejects.toMatchObject({
      kind: 'invalid-response',
    });
  });
});
