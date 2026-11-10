import type { ElectronApplication, Page } from '@playwright/test';
import type {
  FetchSourceMangaInput,
  LibraryCategory,
  MangaDetail,
  UpdateChapterPatchInput,
} from '@nihon/api-client';
import {
  browseSourceFixture,
  chapterFixture,
  detailFixture,
  sourceFixture,
} from './catalog-fixtures';
import { bluePng } from './media';

export function createCatalogState() {
  const mangas = new Map<number, MangaDetail>([
    [101, detailFixture()],
    [
      102,
      detailFixture({
        id: 102,
        title: 'Distant Harbor',
        chapters: { nodes: [chapterFixture({ id: 2001, mangaId: 102 })] },
      }),
    ],
    [
      103,
      detailFixture({
        id: 103,
        title: 'Amber Paths',
        chapters: { nodes: [chapterFixture({ id: 3001, mangaId: 103 })] },
      }),
    ],
  ]);
  return {
    mangas,
    categories: [
      { id: 0, name: 'Default', order: 0, isDefaultCategory: true },
    ] as LibraryCategory[],
    browseCalls: [] as FetchSourceMangaInput[],
    browseError: null as string | null,
    delayLibrary: 0,
  };
}
export type CatalogState = ReturnType<typeof createCatalogState>;
export async function mockCatalogApi(app: ElectronApplication, page: Page, state: CatalogState) {
  await app.evaluate((_electron, base64) => {
    const original = globalThis.fetch;
    globalThis.fetch = async (input, init) => {
      const value =
        typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      const url = new URL(value);
      if (url.hostname === '127.0.0.1' && /^\/api\/v1\/manga\/\d+\/thumbnail$/.test(url.pathname))
        return new Response(Buffer.from(base64, 'base64'), {
          headers: { 'content-type': 'image/png' },
        });
      return original(input, init);
    };
  }, bluePng().toString('base64'));
  const detail = (id: number) => {
    const manga = state.mangas.get(id);
    if (!manga) throw new Error('Unknown fixture manga.');
    manga.unreadCount = manga.chapters.nodes.filter((chapter) => !chapter.isRead).length;
    manga.bookmarkCount = manga.chapters.nodes.filter((chapter) => chapter.isBookmarked).length;
    manga.downloadCount = manga.chapters.nodes.filter((chapter) => chapter.isDownloaded).length;
    manga.lastReadChapter = manga.chapters.nodes.some((chapter) => chapter.isRead)
      ? { lastReadAt: '200', lastPageRead: 0 }
      : null;
    return structuredClone(manga);
  };
  const card = (id: number) => {
    const { author, artist, description, genre, realUrl, chapters, ...value } = detail(id);
    void author;
    void artist;
    void description;
    void genre;
    void realUrl;
    void chapters;
    return value;
  };
  await page.route('http://127.0.0.1:*/api/graphql', async (route) => {
    const body = route.request().postDataJSON() as {
      operationName?: string;
      query: string;
      variables?: Record<string, unknown>;
    };
    const name = body.operationName ?? /(?:query|mutation)\s+(\w+)/.exec(body.query)?.[1];
    const variables = body.variables ?? {};
    let data: unknown;
    switch (name) {
      case 'NihonSourcesDetailed':
        data = {
          sources: {
            nodes: [
              sourceFixture(),
              {
                ...sourceFixture(),
                id: '912345678901234568',
                name: 'Adult fixture source',
                displayName: 'Adult fixture source',
                contentWarning: 'MIXED',
              },
            ],
          },
        };
        break;
      case 'NihonSourceBrowse':
        data = { source: browseSourceFixture() };
        break;
      case 'NihonBrowseSource': {
        const input = variables.input as FetchSourceMangaInput;
        state.browseCalls.push(structuredClone(input));
        if (state.browseError) {
          await route.fulfill({ json: { errors: [{ message: state.browseError }] } });
          return;
        }
        const values = [...state.mangas.keys()]
          .map(card)
          .filter(
            (manga) =>
              !input.query || manga.title.toLowerCase().includes(input.query.toLowerCase()),
          );
        if (input.type === 'LATEST') values.reverse();
        const start = (input.page - 1) * 2;
        data = {
          fetchSourceManga: {
            mangas: values.slice(start, start + 2),
            hasNextPage: start + 2 < values.length,
          },
        };
        break;
      }
      case 'NihonLibrary': {
        if (state.delayLibrary)
          await new Promise((resolve) => setTimeout(resolve, state.delayLibrary));
        const values = [...state.mangas.values()]
          .filter((manga) => manga.inLibrary)
          .map((manga) => card(manga.id));
        const offset = Number(variables.offset);
        const first = Number(variables.first);
        data = {
          mangas: {
            nodes: values.slice(offset, offset + first),
            pageInfo: { hasNextPage: offset + first < values.length },
            totalCount: values.length,
          },
        };
        break;
      }
      case 'NihonCategories':
        data = {
          categories: {
            nodes: state.categories.map((category) => ({
              ...category,
              includeInDownload: 'UNSET',
              includeInUpdate: 'UNSET',
            })),
            totalCount: state.categories.length,
          },
        };
        break;
      case 'NihonManga':
        data = { manga: detail(Number(variables.id)) };
        break;
      case 'NihonRefreshManga': {
        const input = variables.input as { id: number };
        data = { fetchMangaAndChapters: { manga: detail(input.id) } };
        break;
      }
      case 'NihonSetLibrary': {
        const ids = variables.ids as number[];
        const patch = variables.patch as { inLibrary: boolean };
        for (const id of ids) {
          const manga = state.mangas.get(id)!;
          manga.inLibrary = patch.inLibrary;
          if (patch.inLibrary) manga.inLibraryAt = '500';
        }
        data = { updateMangas: { mangas: ids.map(card) } };
        break;
      }
      case 'NihonAssignCategories': {
        const ids = variables.ids as number[];
        const patch = variables.patch as { addToCategories: number[] };
        for (const id of ids)
          state.mangas.get(id)!.categories.nodes = (
            patch.addToCategories.length
              ? state.categories.filter((category) => patch.addToCategories.includes(category.id))
              : [state.categories[0]!]
          ).map(({ id, name }) => ({ id, name }));
        data = { updateMangasCategories: { mangas: ids.map(card) } };
        break;
      }
      case 'NihonUpdateChapters': {
        const ids = variables.ids as number[];
        const patch = variables.patch as UpdateChapterPatchInput;
        for (const manga of state.mangas.values())
          for (const chapter of manga.chapters.nodes)
            if (ids.includes(chapter.id)) {
              if (patch.isRead != null) chapter.isRead = patch.isRead;
              if (patch.isBookmarked != null) chapter.isBookmarked = patch.isBookmarked;
            }
        data = {
          updateChapters: {
            chapters: [...state.mangas.values()]
              .flatMap((manga) => manga.chapters.nodes)
              .filter((chapter) => ids.includes(chapter.id)),
          },
        };
        break;
      }
      case 'NihonCreateCategory': {
        const input = variables.input as { name: string };
        const category = {
          id: Math.max(...state.categories.map((item) => item.id)) + 1,
          name: input.name,
          order: state.categories.length,
          isDefaultCategory: false,
        };
        state.categories.push(category);
        data = { createCategory: { category } };
        break;
      }
      case 'NihonRenameCategory': {
        const category = state.categories.find((item) => item.id === variables.id)!;
        category.name = String(variables.name);
        data = { updateCategory: { category } };
        break;
      }
      case 'NihonReorderCategory': {
        const index = state.categories.findIndex((item) => item.id === variables.id);
        const [category] = state.categories.splice(index, 1);
        state.categories.splice(Number(variables.position), 0, category!);
        state.categories.forEach((item, order) => (item.order = order));
        data = { updateCategoryOrder: { categories: state.categories } };
        break;
      }
      case 'NihonDeleteCategory': {
        state.categories = state.categories.filter((item) => item.id !== variables.id);
        for (const manga of state.mangas.values()) {
          manga.categories.nodes = manga.categories.nodes.filter(
            (category) => category.id !== variables.id,
          );
          if (!manga.categories.nodes.length) manga.categories.nodes = [{ id: 0, name: 'Default' }];
        }
        data = { deleteCategory: { category: { id: variables.id } } };
        break;
      }
      default:
        await route.continue();
        return;
    }
    await route.fulfill({ json: { data: structuredClone(data) } });
  });
}
