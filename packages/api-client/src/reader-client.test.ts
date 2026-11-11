import { Client, fetchExchange } from '@urql/core';
import { describe, expect, it, vi } from 'vitest';
import { NihonApi } from './client';
import { ReaderApi } from './reader-client';
describe('generated reader contract', () => {
  it('reveals a hidden history entry on a new progress write, even within the same timestamp second', async () => {
    const request = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        Response.json({
          data: {
            updateChapter: {
              chapter: {
                id: 1,
                lastPageRead: 2,
                isDownloaded: false,
                meta: [{ key: 'nihon.history.hiddenAt', value: '1794297600' }],
              },
            },
          },
        }),
      )
      .mockResolvedValueOnce(
        Response.json({ data: { deleteChapterMetas: { chapters: [{ id: 1 }] } } }),
      );
    const endpoint = 'http://127.0.0.1:12345/api/graphql';
    const api = new ReaderApi(
      new NihonApi(
        new Client({ url: endpoint, exchanges: [fetchExchange], fetch: request }),
        endpoint,
      ),
    );
    expect((await api.progress(1, { lastPageRead: 2 })).lastPageRead).toBe(2);
    expect(JSON.parse(String(request.mock.calls[1]?.[1]?.body)).variables.input).toEqual({
      items: [{ chapterIds: [1], keys: ['nihon.history.hiddenAt'] }],
    });
  });
  it('resolves only local proxy pages and rejects external or unexpected paths', async () => {
    const request = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            data: {
              fetchChapterPages: {
                chapter: { id: 1, lastPageRead: 0 },
                pages: ['/api/v1/manga/1/chapter/2/page/0'],
              },
            },
          }),
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            data: {
              fetchChapterPages: { chapter: { id: 1 }, pages: ['https://example.com/private.png'] },
            },
          }),
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            data: { fetchChapterPages: { chapter: { id: 1 }, pages: ['/api/graphql'] } },
          }),
        ),
      );
    const endpoint = 'http://127.0.0.1:12345/api/graphql';
    const api = new ReaderApi(
      new NihonApi(
        new Client({ url: endpoint, exchanges: [fetchExchange], fetch: request }),
        endpoint,
      ),
    );
    expect((await api.pages(1)).pages).toEqual([
      'http://127.0.0.1:12345/api/v1/manga/1/chapter/2/page/0',
    ]);
    await expect(api.pages(2)).rejects.toThrow('invalid icon URL');
    await expect(api.pages(3)).rejects.toThrow('invalid page proxy');
  });
});
