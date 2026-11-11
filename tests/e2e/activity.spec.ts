import { createServer } from 'node:http';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { _electron as electron, expect, test } from '@playwright/test';
import type { ElectronApplication, Page } from '@playwright/test';
import type { ActivityChapter, DownloadStatus, UpdateChapterPatchInput } from '@nihon/api-client';
import { createCatalogState, mockCatalogApi } from '../support/catalog-api';
import { chapterFixture } from '../support/catalog-fixtures';
import { bluePng } from '../support/media';
import { pressGamepad } from '../support/gamepad';
import { onboardedProfile } from '../support/profile';

const root = resolve(fileURLToPath(new URL('../../', import.meta.url)));
async function launch(profile: string) {
  await onboardedProfile(profile);
  const env = Object.fromEntries(
    Object.entries(process.env).filter(
      (entry): entry is [string, string] => typeof entry[1] === 'string',
    ),
  );
  delete env.ELECTRON_RUN_AS_NODE;
  delete env.VITE_DEV_SERVER_URL;
  return electron.launch({
    args: [root],
    cwd: root,
    env: { ...env, NIHON_E2E: '1', NIHON_USER_DATA_DIR: profile },
  });
}
test('updates, download queue, offline reader, history and deletion survive restart', async ({
  browserName,
}, testInfo) => {
  void browserName;
  const profile = await mkdtemp(join(tmpdir(), 'nihon-activity-'));
  const target = resolve(profile);
  if (dirname(target) !== resolve(tmpdir()) || !basename(target).startsWith('nihon-activity-'))
    throw new Error('Unsafe activity test profile');
  const catalog = createCatalogState();
  const manga = catalog.mangas.get(101)!;
  manga.inLibrary = true;
  manga.chapters.nodes.forEach((chapter) => {
    chapter.isDownloaded = false;
    chapter.isRead = false;
    chapter.pageCount = 3;
  });
  const { chapters: ignored, ...card } = manga;
  void ignored;
  const chapters: ActivityChapter[] = manga.chapters.nodes.map((chapter) =>
    Object.assign(chapter, { fetchedAt: '0', lastReadAt: '0', meta: [], manga: card }),
  );
  let queue: DownloadStatus = { state: 'STOPPED', queue: [] };
  let updating = 0;
  let updateCompleted = false;
  let advance = false;
  let offline = false;
  let failDownload = false;
  let failUpdate = true;
  const errors: string[] = [];
  const server = createServer((request, response) => {
    let body = '';
    request.on('data', (chunk) => (body += String(chunk)));
    request.on('end', () => {
      const input = JSON.parse(body) as {
        query: string;
        variables: { id: number; ids: number[]; patch: UpdateChapterPatchInput };
      };
      if (input.query.includes('NihonDeleteDownloads')) {
        const deleted = chapters.filter((chapter) => input.variables.ids.includes(chapter.id));
        deleted.forEach((chapter) => (chapter.isDownloaded = false));
        response.writeHead(200, { 'content-type': 'application/json' });
        response.end(JSON.stringify({ data: { deleteDownloadedChapters: { chapters: deleted } } }));
        return;
      }
      const chapter = chapters.find((chapter) => chapter.id === input.variables.id)!;
      Object.assign(chapter, input.variables.patch, {
        lastReadAt: String(Math.floor(Date.now() / 1000) + 2),
      });
      response.writeHead(200, { 'content-type': 'application/json' });
      response.end(JSON.stringify({ data: { updateChapter: { chapter } } }));
    });
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('No fixture address');
  const progressUrl = `http://127.0.0.1:${address.port}/progress`;
  let app: ElectronApplication | undefined;
  async function prepare(application: ElectronApplication, page: Page) {
    page.on('pageerror', (error) => errors.push(error.message));
    await mockCatalogApi(application, page, catalog);
    await application.evaluate((_electron, url) => {
      const original = globalThis.fetch;
      globalThis.fetch = (input, init) =>
        typeof init?.body === 'string' && /NihonReaderProgress|NihonDeleteDownloads/.test(init.body)
          ? original(url, init)
          : original(input, init);
    }, progressUrl);
    await page.route('http://127.0.0.1:*/api/graphql', async (route) => {
      const body = route.request().postDataJSON() as {
        query: string;
        variables: Record<string, unknown>;
      };
      const name = /(?:query|mutation)\s+(\w+)/.exec(body.query)?.[1];
      const vars = body.variables;
      let data: unknown;
      const status = () => {
        const failed = updateCompleted && failUpdate ? [{ id: 102, title: 'Distant Harbor' }] : [];
        return {
          downloadStatus: queue,
          updateStatus: {
            isRunning: updating > 0,
            completeJobs: {
              mangas: { nodes: updateCompleted ? [{ id: 101, title: manga.title }] : [] },
            },
            failedJobs: { mangas: { nodes: failed } },
            pendingJobs: { mangas: { nodes: [] } },
            runningJobs: { mangas: { nodes: updating ? [{ id: 101, title: manga.title }] : [] } },
            skippedJobs: { mangas: { nodes: [] } },
          },
        };
      };
      switch (name) {
        case 'NihonActivityStatus': {
          if (updating > 0 && --updating === 0) {
            updateCompleted = true;
            if (!chapters.some((chapter) => chapter.id === 1004)) {
              const chapter = Object.assign(
                chapterFixture({
                  id: 1004,
                  chapterNumber: 4,
                  name: 'A new horizon',
                  sourceOrder: 0,
                  pageCount: 3,
                }),
                {
                  fetchedAt: String(Math.floor(Date.now() / 1000)),
                  lastReadAt: '0',
                  meta: [],
                  manga: card,
                },
              );
              chapters.push(chapter);
              manga.chapters.nodes.push(chapter);
            }
          }
          if (advance && queue.state === 'STARTED') {
            for (const item of queue.queue) {
              if (failDownload) {
                item.state = 'ERROR';
                item.tries = 3;
                queue.state = 'STOPPED';
                continue;
              }
              item.progress = Math.min(1, item.progress + 0.4);
              if (item.progress >= 1) {
                chapters.find((chapter) => chapter.id === item.chapter.id)!.isDownloaded = true;
              }
            }
            queue.queue = queue.queue.filter((item) => item.progress < 1);
            if (!queue.queue.length) queue.state = 'STOPPED';
          }
          data = status();
          break;
        }
        case 'NihonActivityChapters': {
          const filter = vars.filter as { isDownloaded?: unknown; lastReadAt?: unknown };
          const list = filter.isDownloaded
            ? chapters.filter((chapter) => chapter.isDownloaded)
            : filter.lastReadAt
              ? chapters.filter((chapter) => Number(chapter.lastReadAt) > 0)
              : chapters.filter((chapter) => Number(chapter.fetchedAt) > 0);
          data = {
            chapters: {
              nodes: list.slice(Number(vars.offset), Number(vars.offset) + Number(vars.first)),
              totalCount: list.length,
              pageInfo: { hasNextPage: false },
            },
          };
          break;
        }
        case 'NihonUpdateLibrary':
          updating = 3;
          updateCompleted = false;
          data = {
            updateLibrary: {
              updateStatus: { jobsInfo: { isRunning: true, finishedJobs: 0, totalJobs: 2 } },
            },
          };
          break;
        case 'NihonStopUpdate':
          updating = 0;
          data = { updateStop: { clientMutationId: null } };
          break;
        case 'NihonEnqueueDownloads': {
          for (const id of vars.ids as number[]) {
            const chapter = chapters.find((c) => c.id === id)!;
            queue.queue.push({
              chapter,
              manga: card,
              position: queue.queue.length,
              state: 'QUEUED',
              progress: 0,
              tries: 0,
            });
          }
          data = { enqueueChapterDownloads: { downloadStatus: queue } };
          break;
        }
        case 'NihonDequeueDownloads':
          queue.queue = queue.queue.filter(
            (item) => !(vars.ids as number[]).includes(item.chapter.id),
          );
          data = { dequeueChapterDownloads: { downloadStatus: queue } };
          break;
        case 'NihonReorderDownload': {
          const i = queue.queue.findIndex((item) => item.chapter.id === vars.chapterId);
          const [item] = queue.queue.splice(i, 1);
          queue.queue.splice(Number(vars.to), 0, item!);
          queue.queue.forEach((entry, position) => (entry.position = position));
          data = { reorderChapterDownload: { downloadStatus: queue } };
          break;
        }
        case 'NihonStartDownloads':
          queue.state = 'STARTED';
          queue.queue.forEach((item) => (item.state = 'DOWNLOADING'));
          data = { startDownloader: { downloadStatus: queue } };
          break;
        case 'NihonStopDownloads':
          queue.state = 'STOPPED';
          data = { stopDownloader: { downloadStatus: queue } };
          break;
        case 'NihonClearDownloads':
          queue = { state: 'STOPPED', queue: [] };
          data = { clearDownloader: { downloadStatus: queue } };
          break;
        case 'NihonDeleteDownloads':
          for (const id of vars.ids as number[])
            chapters.find((c) => c.id === id)!.isDownloaded = false;
          data = {
            deleteDownloadedChapters: {
              chapters: chapters.filter((c) => (vars.ids as number[]).includes(c.id)),
            },
          };
          break;
        case 'NihonHistoryMeta':
          for (const item of vars.items as Array<{
            chapterIds: number[];
            metas: Array<{ key: string; value: string }>;
          }>)
            for (const id of item.chapterIds) chapters.find((c) => c.id === id)!.meta = item.metas;
          data = { setChapterMetas: { chapters: [] } };
          break;
        case 'NihonReaderContext': {
          const chapter = chapters.find((c) => c.id === vars.id)!;
          data = {
            chapter: {
              ...chapter,
              manga: { id: 101, title: manga.title, chapters: { nodes: chapters } },
            },
          };
          break;
        }
        case 'NihonReaderPages': {
          const chapter = chapters.find(
            (c) => c.id === (vars.input as { chapterId: number }).chapterId,
          )!;
          if (offline && !chapter.isDownloaded) {
            await route.fulfill({
              json: { errors: [{ message: 'Internet disconnected: chapter is not downloaded' }] },
            });
            return;
          }
          const { manga: unusedManga, ...readerChapter } = chapter;
          void unusedManga;
          data = {
            fetchChapterPages: {
              chapter: readerChapter,
              pages: Array.from(
                { length: 3 },
                (_, i) => `/api/v1/manga/101/chapter/${chapter.id}/page/${i}`,
              ),
            },
          };
          break;
        }
        default:
          await route.fallback();
          return;
      }
      await route.fulfill({ json: { data: structuredClone(data) } });
    });
    await page.route('http://127.0.0.1:*/api/v1/manga/101/chapter/*/page/*', async (route) => {
      const id = Number(new URL(route.request().url()).pathname.split('/')[6]);
      if (offline && !chapters.find((chapter) => chapter.id === id)?.isDownloaded) {
        await route.abort('internetdisconnected');
        return;
      }
      await route.fulfill({
        contentType: 'image/png',
        body: bluePng(),
        headers: { 'access-control-allow-origin': '*' },
      });
    });
    await page.route('http://127.0.0.1:*/api/v1/chapter/*/download', (route) =>
      route.fulfill({
        status: 200,
        headers: { 'content-length': '512', 'access-control-allow-origin': '*' },
      }),
    );
    await expect(page.getByRole('navigation', { name: 'Main menu' })).toBeVisible({
      timeout: 130000,
    });
  }
  async function menu(page: Page, name: string) {
    await page
      .getByRole('navigation', { name: 'Main menu' })
      .getByRole('button', { name: new RegExp(`^${name}`) })
      .click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(`${name}.`);
  }
  async function leaveReader(page: Page) {
    await page.getByRole('region', { name: 'Reading pages' }).hover();
    await page.getByRole('button', { name: 'Back to manga', exact: true }).click();
    await expect(page.locator('[data-reader-root]')).toHaveCount(0);
  }
  try {
    app = await launch(profile);
    let page = await app.firstWindow();
    await prepare(app, page);
    await menu(page, 'Updates');
    await expect(page.getByRole('heading', { name: 'No new chapters yet' })).toBeVisible();
    await page.getByRole('button', { name: 'Update library', exact: true }).click();
    await menu(page, 'Library');
    await expect(
      page.getByRole('navigation', { name: 'Main menu' }).getByLabel('1 new chapters'),
    ).toBeVisible({ timeout: 25000 });
    await menu(page, 'Updates');
    await expect(
      page.getByRole('button', { name: 'Read A new horizon', exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole('navigation', { name: 'Main menu' }).getByLabel('1 new chapters'),
    ).toHaveCount(0);
    await expect(page.getByText('Some titles could not be refreshed')).toBeVisible();
    failUpdate = false;
    await page.getByRole('button', { name: 'Retry Distant Harbor', exact: true }).click();
    await expect(
      page.getByRole('button', { name: 'Retry Distant Harbor', exact: true }),
    ).toHaveCount(0);
    await page.getByRole('button', { name: 'Download', exact: true }).click();
    await menu(page, 'Downloads');
    await expect(page.getByRole('list', { name: 'Download queue' })).toContainText('A new horizon');
    await expect(
      page.getByRole('progressbar', { name: 'A new horizon download progress' }),
    ).toHaveAttribute('value', '0');
    await page.getByRole('button', { name: 'Pause all', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Resume all', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Resume all', exact: true }).focus();
    await page.keyboard.press('Enter');
    advance = true;
    await expect
      .poll(() => chapters.find((c) => c.id === 1004)?.isDownloaded, { timeout: 18000 })
      .toBe(true);
    await page.getByRole('tab', { name: /Downloaded/ }).click();
    await expect(page.getByRole('list', { name: 'Downloaded chapters' })).toContainText(
      'A new horizon',
    );
    await expect(page.getByText('512 B', { exact: true })).toBeVisible();
    await page.screenshot({ path: testInfo.outputPath('downloads.png'), fullPage: true });
    offline = true;
    await page.getByRole('button', { name: 'Read A new horizon', exact: true }).click();
    await expect(page.locator('[data-page-ready="1"]')).toBeVisible();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('[data-reader-root]')).toContainText('2 / 3');
    await leaveReader(page);
    await menu(page, 'History');
    await expect(
      page.getByRole('button', { name: 'Resume A new horizon', exact: true }),
    ).toBeVisible();
    await page.getByRole('searchbox', { name: 'Search history' }).fill('missing');
    await expect(page.getByRole('heading', { name: 'No reading history' })).toBeVisible();
    await page.getByRole('searchbox', { name: 'Search history' }).fill('Starlight');
    await expect(
      page.getByRole('button', { name: 'Resume A new horizon', exact: true }),
    ).toBeVisible();
    await app.close();
    app = undefined;
    app = await launch(profile);
    page = await app.firstWindow();
    await prepare(app, page);
    await menu(page, 'History');
    await page.getByRole('button', { name: 'Resume A new horizon', exact: true }).focus();
    await pressGamepad(page, 0);
    await expect(page.locator('[data-reader-root]')).toContainText('2 / 3');
    await expect(page.locator('[data-page-ready="2"]')).toBeVisible();
    await leaveReader(page);
    await page.getByRole('button', { name: 'Clear history', exact: true }).click();
    await page.getByRole('button', { name: 'Clear all history', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'No reading history' })).toBeVisible();
    expect(chapters.find((c) => c.id === 1004)?.lastPageRead).toBe(1);
    await menu(page, 'Downloads');
    await page.getByRole('tab', { name: /Downloaded/ }).click();
    await page.getByRole('button', { name: 'Delete download', exact: true }).click();
    await page.getByRole('button', { name: 'Delete 1 download', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'No downloaded chapters' })).toBeVisible();
    offline = false;
    advance = false;
    failDownload = true;
    await menu(page, 'Library');
    await page
      .getByTestId('manga-101')
      .getByRole('button', { name: 'Open Starlight Stories', exact: true })
      .click();
    await page.getByRole('button', { name: 'Download chapter 1', exact: true }).click();
    await page.getByRole('button', { name: 'Download chapter 2', exact: true }).click();
    await menu(page, 'Downloads');
    await page.getByRole('button', { name: 'Move A beginning down', exact: true }).click();
    await expect.poll(() => queue.queue.map((item) => item.chapter.id)).toEqual([1002, 1001]);
    await page
      .getByRole('region', { name: 'Starlight Stories · Across the sky download', exact: true })
      .getByRole('button', { name: 'Cancel', exact: true })
      .click();
    await expect.poll(() => queue.queue.map((item) => item.chapter.id)).toEqual([1001]);
    advance = true;
    await expect(page.getByRole('button', { name: 'Retry download', exact: true })).toBeVisible({
      timeout: 15000,
    });
    failDownload = false;
    await page.getByRole('button', { name: 'Retry download', exact: true }).click();
    await expect
      .poll(() => chapters.find((c) => c.id === 1001)?.isDownloaded, { timeout: 18000 })
      .toBe(true);
    await expect(page.getByRole('tab', { name: 'Downloaded (1)', exact: true })).toBeVisible();
    await page.getByRole('tab', { name: 'Download settings', exact: true }).click();
    const deleteAfterRead = page.getByRole('checkbox', {
      name: 'Delete downloaded chapter files after finishing the chapter',
      exact: true,
    });
    await deleteAfterRead.click();
    await expect(deleteAfterRead).toBeChecked();
    await page.getByRole('tab', { name: /Downloaded/ }).click();
    await page.getByRole('button', { name: 'Read A beginning', exact: true }).click();
    await expect(page.locator('[data-page-ready="1"]')).toBeVisible();
    await page.keyboard.press('End');
    await expect
      .poll(() => chapters.find((chapter) => chapter.id === 1001)?.isDownloaded, { timeout: 15000 })
      .toBe(false);
    await leaveReader(page);
    await app.close();
    app = undefined;
    app = await launch(profile);
    page = await app.firstWindow();
    await prepare(app, page);
    await menu(page, 'Downloads');
    await page.getByRole('tab', { name: 'Download settings', exact: true }).click();
    await expect(
      page.getByRole('checkbox', {
        name: 'Delete downloaded chapter files after finishing the chapter',
        exact: true,
      }),
    ).toBeChecked();
    expect(errors).toEqual([]);
  } finally {
    if (app) await app.close();
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await rm(target, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
  }
});
