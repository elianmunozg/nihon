import type { NihonApi } from './client';
import { ApiError, requireData, settledResult } from './errors';
import {
  NihonActivityChaptersDocument,
  NihonActivityStatusDocument,
  NihonUpdateLibraryDocument,
  NihonStopUpdateDocument,
  NihonEnqueueDownloadsDocument,
  NihonDequeueDownloadsDocument,
  NihonReorderDownloadDocument,
  NihonStartDownloadsDocument,
  NihonStopDownloadsDocument,
  NihonClearDownloadsDocument,
  NihonDeleteDownloadsDocument,
  NihonHistoryMetaDocument,
  NihonDownloadCategoryDocument,
} from './generated';
import type {
  NihonActivityChapterFragment,
  NihonActivityStatusQuery,
  NihonDownloadStatusFragment,
  ChapterFilterInput,
  ChapterOrderInput,
} from './generated';

export type ActivityChapter = NihonActivityChapterFragment;
export type ActivityStatus = NihonActivityStatusQuery;
export type DownloadStatus = NihonDownloadStatusFragment;
export type DownloadEntry = DownloadStatus['queue'][number];
export const HISTORY_HIDDEN_KEY = 'nihon.history.hiddenAt';

function missing(): never {
  throw new ApiError('invalid-response', 'The service returned no result for this action.');
}

/** Generated activity/queue documents share the endpoint-scoped cancellation-aware client. */
export class ActivityApi {
  constructor(readonly base: NihonApi) {}
  async chapters(kind: 'updates' | 'history' | 'downloaded', signal?: AbortSignal) {
    const filter: ChapterFilterInput =
      kind === 'updates'
        ? { inLibrary: { equalTo: true }, fetchedAt: { greaterThan: '0' } }
        : kind === 'history'
          ? { lastReadAt: { greaterThan: '0' } }
          : { isDownloaded: { equalTo: true } };
    const order: ChapterOrderInput[] = [
      { by: kind === 'history' ? 'LAST_READ_AT' : 'FETCHED_AT', byType: 'DESC' },
      { by: 'ID', byType: 'DESC' },
    ];
    const chapters: ActivityChapter[] = [];
    while (true) {
      signal?.throwIfAborted();
      const page = requireData(
        await settledResult(
          this.base.client.query(
            NihonActivityChaptersDocument,
            { filter, order, offset: chapters.length, first: 200 },
            { requestPolicy: 'network-only' },
          ),
          signal,
        ),
      ).chapters;
      chapters.push(...page.nodes);
      if (!page.pageInfo.hasNextPage)
        return [...new Map(chapters.map((chapter) => [chapter.id, chapter])).values()];
      if (!page.nodes.length)
        throw new ApiError(
          'invalid-response',
          'The chapter feed returned an empty page before its end.',
        );
    }
  }
  async status(signal?: AbortSignal): Promise<ActivityStatus> {
    return requireData(
      await settledResult(
        this.base.client.query(NihonActivityStatusDocument, {}, { requestPolicy: 'network-only' }),
        signal,
      ),
    );
  }
  async update(categories?: number[]) {
    return (
      requireData(
        await this.base.client.mutation(NihonUpdateLibraryDocument, { categories }).toPromise(),
      ).updateLibrary ?? missing()
    );
  }
  async stopUpdate() {
    return (
      requireData(await this.base.client.mutation(NihonStopUpdateDocument, {}).toPromise())
        .updateStop ?? missing()
    );
  }
  async enqueue(ids: number[]) {
    if (!ids.length)
      throw new ApiError('invalid-response', 'Choose at least one chapter to download.');
    return (
      requireData(
        await this.base.client
          .mutation(NihonEnqueueDownloadsDocument, { ids: [...new Set(ids)] })
          .toPromise(),
      ).enqueueChapterDownloads ?? missing()
    ).downloadStatus;
  }
  async dequeue(ids: number[]) {
    return (
      requireData(
        await this.base.client.mutation(NihonDequeueDownloadsDocument, { ids }).toPromise(),
      ).dequeueChapterDownloads ?? missing()
    ).downloadStatus;
  }
  async reorder(chapterId: number, to: number) {
    return (
      requireData(
        await this.base.client
          .mutation(NihonReorderDownloadDocument, { chapterId, to })
          .toPromise(),
      ).reorderChapterDownload ?? missing()
    ).downloadStatus;
  }
  async control(action: 'start' | 'stop' | 'clear') {
    if (action === 'start')
      return (
        requireData(await this.base.client.mutation(NihonStartDownloadsDocument, {}).toPromise())
          .startDownloader ?? missing()
      ).downloadStatus;
    if (action === 'stop')
      return (
        requireData(await this.base.client.mutation(NihonStopDownloadsDocument, {}).toPromise())
          .stopDownloader ?? missing()
      ).downloadStatus;
    return (
      requireData(await this.base.client.mutation(NihonClearDownloadsDocument, {}).toPromise())
        .clearDownloader ?? missing()
    ).downloadStatus;
  }
  async deleteDownloads(ids: number[]) {
    return (
      requireData(
        await this.base.client.mutation(NihonDeleteDownloadsDocument, { ids }).toPromise(),
      ).deleteDownloadedChapters ?? missing()
    ).chapters;
  }
  async hideHistory(chapters: ActivityChapter[]) {
    // The server has no history deletion field. Preserve progress and hide only this client's entries.
    for (let offset = 0; offset < chapters.length; offset += 200) {
      const items = chapters.slice(offset, offset + 200).map((chapter) => ({
        chapterIds: [chapter.id],
        metas: [{ key: HISTORY_HIDDEN_KEY, value: chapter.lastReadAt }],
      }));
      requireData(await this.base.client.mutation(NihonHistoryMetaDocument, { items }).toPromise());
    }
  }
  async category(id: number, included: boolean) {
    return requireData(
      await this.base.client
        .mutation(NihonDownloadCategoryDocument, { id, include: included ? 'INCLUDE' : 'EXCLUDE' })
        .toPromise(),
    );
  }
  /** The pinned REST controller exposes archive metadata via HEAD, without downloading media. */
  async size(id: number, signal?: AbortSignal): Promise<number | null> {
    if (!Number.isSafeInteger(id) || id <= 0) return null;
    const response = await fetch(this.base.resolveMediaUrl(`/api/v1/chapter/${id}/download`), {
      method: 'HEAD',
      signal: signal
        ? AbortSignal.any([signal, AbortSignal.timeout(15_000)])
        : AbortSignal.timeout(15_000),
      redirect: 'error',
    });
    if (!response.ok || !response.headers.has('content-length')) return null;
    const size = Number(response.headers.get('content-length'));
    return Number.isSafeInteger(size) && size >= 0 ? size : null;
  }
}
