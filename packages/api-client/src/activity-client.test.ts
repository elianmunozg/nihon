import { Client, fetchExchange } from '@urql/core';
import { describe, expect, it, vi } from 'vitest';
import { NihonApi } from './client';
import { ActivityApi } from './activity-client';
import { chapterFixture } from '../../../tests/support/catalog-fixtures';
describe('generated activity API', () => {
  it('paginates the generated chapter filter and rejects a truncated feed', async () => {
    const request = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            data: {
              chapters: {
                nodes: [chapterFixture()],
                pageInfo: { hasNextPage: true },
                totalCount: 2,
              },
            },
          }),
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            data: {
              chapters: {
                nodes: [chapterFixture({ id: 2 })],
                pageInfo: { hasNextPage: false },
                totalCount: 2,
              },
            },
          }),
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            data: { chapters: { nodes: [], pageInfo: { hasNextPage: true }, totalCount: 2 } },
          }),
        ),
      );
    const endpoint = 'http://127.0.0.1:12345/api/graphql';
    const api = new ActivityApi(
      new NihonApi(
        new Client({ url: endpoint, exchanges: [fetchExchange], fetch: request }),
        endpoint,
      ),
    );
    expect((await api.chapters('history')).map((chapter) => chapter.id)).toEqual([1001, 2]);
    const second = JSON.parse(
      new URL(String(request.mock.calls[1]?.[0])).searchParams.get('variables') ?? 'null',
    );
    expect(second).toMatchObject({
      filter: { lastReadAt: { greaterThan: '0' } },
      offset: 1,
      order: [
        { by: 'LAST_READ_AT', byType: 'DESC' },
        { by: 'ID', byType: 'DESC' },
      ],
    });
    await expect(api.chapters('updates')).rejects.toThrow('empty page');
  });
  it('deduplicates download IDs and retains server mutation errors', async () => {
    const request = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            data: { enqueueChapterDownloads: { downloadStatus: { state: 'STOPPED', queue: [] } } },
          }),
        ),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ errors: [{ message: 'No space left on device' }] })),
      );
    const endpoint = 'http://127.0.0.1:12345/api/graphql';
    const api = new ActivityApi(
      new NihonApi(
        new Client({ url: endpoint, exchanges: [fetchExchange], fetch: request }),
        endpoint,
      ),
    );
    await api.enqueue([1, 1, 2]);
    expect(JSON.parse(String(request.mock.calls[0]?.[1]?.body)).variables.ids).toEqual([1, 2]);
    await expect(api.deleteDownloads([1])).rejects.toThrow('No space left on device');
  });
});
