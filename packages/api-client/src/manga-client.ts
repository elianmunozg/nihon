import type { NihonApi } from './client';
import { ApiError, requireData, settledResult } from './errors';
import {
  NihonSourceBrowseDocument,
  NihonBrowseSourceDocument,
  NihonLibraryDocument,
  NihonMangaDocument,
  NihonRefreshMangaDocument,
  NihonSetLibraryDocument,
  NihonAssignCategoriesDocument,
  NihonUpdateChaptersDocument,
  NihonCreateCategoryDocument,
  NihonRenameCategoryDocument,
  NihonReorderCategoryDocument,
  NihonDeleteCategoryDocument,
} from './generated';
import type {
  NihonMangaCardFragment,
  NihonMangaDetailFragment,
  NihonChapterFragment,
  NihonSourceBrowseQuery,
  NihonSourceFilterLeafFragment,
  FetchSourceMangaInput,
  UpdateChapterPatchInput,
} from './generated';

export type MangaCard = NihonMangaCardFragment;
export type MangaDetail = NihonMangaDetailFragment;
export type Chapter = NihonChapterFragment;
export type BrowseSource = NihonSourceBrowseQuery['source'];
export type SourceFilter = NihonSourceFilterLeafFragment & { filters?: SourceFilter[] };
export type LibraryCategory = Pick<
  Awaited<ReturnType<NihonApi['listCategories']>>['nodes'][number],
  'id' | 'name' | 'order' | 'isDefaultCategory'
>;

function context(signal?: AbortSignal) {
  return {
    requestPolicy: 'network-only' as const,
    ...(signal ? { fetchOptions: { signal } } : {}),
  };
}
function missing(): never {
  throw new ApiError('invalid-response', 'The local service returned no result for this action.');
}

/** Manga operations share the managed endpoint and cancellation-aware transport. */
export class MangaApi {
  constructor(readonly base: NihonApi) {}
  async source(id: string, signal?: AbortSignal): Promise<BrowseSource> {
    return requireData(
      await settledResult(
        this.base.client.query(NihonSourceBrowseDocument, { id }, context(signal)),
        signal,
      ),
    ).source;
  }
  async browse(input: FetchSourceMangaInput, signal?: AbortSignal) {
    return (
      requireData(
        await settledResult(
          this.base.client.mutation(NihonBrowseSourceDocument, { input }, context(signal)),
          signal,
        ),
      ).fetchSourceManga ?? missing()
    );
  }
  async library(signal?: AbortSignal): Promise<MangaCard[]> {
    const items: MangaCard[] = [];
    let hasNext = true;
    while (hasNext) {
      signal?.throwIfAborted();
      const page = requireData(
        await settledResult(
          this.base.client.query(
            NihonLibraryDocument,
            { offset: items.length, first: 200 },
            context(signal),
          ),
          signal,
        ),
      ).mangas;
      if (!page.nodes.length && page.pageInfo.hasNextPage)
        throw new ApiError(
          'invalid-response',
          'The library returned an empty page with more results pending.',
        );
      items.push(...page.nodes);
      hasNext = page.pageInfo.hasNextPage;
    }
    return [...new Map(items.map((item) => [item.id, item])).values()];
  }
  async manga(id: number, signal?: AbortSignal): Promise<MangaDetail> {
    return requireData(
      await settledResult(
        this.base.client.query(NihonMangaDocument, { id }, context(signal)),
        signal,
      ),
    ).manga;
  }
  async refreshManga(id: number, metadata = true, signal?: AbortSignal): Promise<MangaDetail> {
    return (
      requireData(
        await settledResult(
          this.base.client.mutation(
            NihonRefreshMangaDocument,
            { input: { id, fetchManga: metadata, fetchChapters: true } },
            context(signal),
          ),
          signal,
        ),
      ).fetchMangaAndChapters ?? missing()
    ).manga;
  }
  async setLibrary(ids: number[], inLibrary: boolean) {
    return (
      requireData(
        await this.base.client
          .mutation(NihonSetLibraryDocument, { ids, patch: { inLibrary } })
          .toPromise(),
      ).updateMangas ?? missing()
    ).mangas;
  }
  async assignCategories(ids: number[], categories: number[]) {
    return (
      requireData(
        await this.base.client
          .mutation(NihonAssignCategoriesDocument, {
            ids,
            patch: { clearCategories: true, addToCategories: categories },
          })
          .toPromise(),
      ).updateMangasCategories ?? missing()
    ).mangas;
  }
  async chapters(ids: number[], patch: UpdateChapterPatchInput) {
    if (!ids.length) return [];
    return (
      requireData(
        await this.base.client
          .mutation(NihonUpdateChaptersDocument, { ids: [...new Set(ids)], patch })
          .toPromise(),
      ).updateChapters ?? missing()
    ).chapters;
  }
  async createCategory(name: string) {
    return (
      requireData(
        await this.base.client
          .mutation(NihonCreateCategoryDocument, { input: { name: name.trim() } })
          .toPromise(),
      ).createCategory ?? missing()
    ).category;
  }
  async renameCategory(id: number, name: string) {
    const data = requireData(
      await this.base.client
        .mutation(NihonRenameCategoryDocument, { id, name: name.trim() })
        .toPromise(),
    );
    if (!data.updateCategory) missing();
  }
  async reorderCategory(id: number, position: number) {
    const data = requireData(
      await this.base.client.mutation(NihonReorderCategoryDocument, { id, position }).toPromise(),
    );
    if (!data.updateCategoryOrder) missing();
  }
  async deleteCategory(id: number) {
    const data = requireData(
      await this.base.client.mutation(NihonDeleteCategoryDocument, { id }).toPromise(),
    );
    if (!data.deleteCategory) missing();
  }
}

export function mangaError(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);
  if (/429|rate.?limit|too many requests/i.test(message))
    return `This source is rate limiting requests. Wait before retrying. ${message}`;
  if (/timeout|timed out|aborted/i.test(message))
    return 'The source request timed out. Check your connection and retry.';
  return message;
}
