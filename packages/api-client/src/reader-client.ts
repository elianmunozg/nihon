import type { NihonApi } from './client';
import { ApiError, requireData, settledResult } from './errors';
import {
  NihonReaderContextDocument,
  NihonReaderPagesDocument,
  NihonReaderProgressDocument,
  NihonRevealHistoryDocument,
} from './generated';
import type { NihonReaderContextQuery, UpdateChapterPatchInput } from './generated';
import { HISTORY_HIDDEN_KEY } from './activity-client';

export type ReaderContext = NihonReaderContextQuery['chapter'];
export class ReaderApi {
  constructor(readonly base: NihonApi) {}
  async context(id: number, signal?: AbortSignal): Promise<ReaderContext> {
    return requireData(
      await settledResult(
        this.base.client.query(
          NihonReaderContextDocument,
          { id },
          { requestPolicy: 'network-only' },
        ),
        signal,
      ),
    ).chapter;
  }
  async pages(chapterId: number, signal?: AbortSignal) {
    const result = requireData(
      await settledResult(
        this.base.client.mutation(NihonReaderPagesDocument, { input: { chapterId } }),
        signal,
      ),
    ).fetchChapterPages;
    if (!result) throw new ApiError('invalid-response', 'The chapter returned no page list.');
    return {
      chapter: result.chapter,
      pages: result.pages.map((path) => {
        const url = this.base.resolveMediaUrl(path);
        if (!/^\/api\/v1\/manga\/\d+\/chapter\/\d+\/page\/\d+$/.test(new URL(url).pathname))
          throw new ApiError('invalid-response', 'The chapter returned an invalid page proxy URL.');
        return url;
      }),
    };
  }
  async progress(id: number, patch: UpdateChapterPatchInput) {
    const result = requireData(
      await this.base.client.mutation(NihonReaderProgressDocument, { id, patch }).toPromise(),
    ).updateChapter;
    if (!result) throw new ApiError('invalid-response', 'The chapter progress was not saved.');
    if (result.chapter.meta?.some((meta) => meta.key === HISTORY_HIDDEN_KEY)) {
      requireData(
        await this.base.client
          .mutation(NihonRevealHistoryDocument, {
            input: { items: [{ chapterIds: [id], keys: [HISTORY_HIDDEN_KEY] }] },
          })
          .toPromise(),
      );
    }
    return result.chapter;
  }
}
