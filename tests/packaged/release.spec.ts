import { mkdir, mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import {
  getAssetUrl,
  getSuwayomiAsset,
  SUWAYOMI_VERSION,
} from '../../apps/desktop/src/main/suwayomi/config';
import {
  artifact,
  assertNoExistingInstall,
  close,
  collectOwned,
  copyPortable,
  emergencyCleanup,
  exists,
  hash,
  install,
  launch,
  powershell,
  profile,
  removeTemporary,
  root,
  run,
  seedArchive,
  uninstall,
  waitReady,
} from './harness';
import type { Running } from './harness';
import { realSourceCheck } from './real-source';
import {
  openGeneratedReader,
  readerLayoutMatrix,
  showReaderChrome,
} from '../support/reader-layout';

async function openMenu(page: Page, name: string): Promise<void> {
  await page
    .getByRole('navigation', { name: 'Main menu' })
    .getByRole('button', { name, exact: true })
    .click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(`${name}.`);
}
async function settingsTab(page: Page, name: string): Promise<void> {
  await page
    .getByRole('tablist', { name: 'Settings sections' })
    .getByRole('tab', { name, exact: true })
    .click();
}
async function timing(r: Running, path: string): Promise<Record<string, unknown>> {
  const interactiveMs = Date.now() - r.started;
  const firstPaintMs = await r.page.evaluate((started) => {
    const paint = performance.getEntriesByName('first-contentful-paint')[0];
    return paint ? performance.timeOrigin + paint.startTime - started : null;
  }, r.started);
  const serverReadyMs = (await stat(join(path, 'suwayomi/connection.json'))).mtimeMs - r.started;
  await new Promise((done) => setTimeout(done, 15_000));
  const cdp = await r.page.context().newCDPSession(r.page);
  await cdp.send('HeapProfiler.collectGarbage');
  const heap = await cdp.send('Runtime.getHeapUsage');
  await cdp.detach();
  const pids = await collectOwned(r);
  const memory = JSON.parse(
    await powershell(
      `@(Get-Process -Id ${pids.join(',')} -ErrorAction SilentlyContinue | Select-Object Id,ProcessName,WorkingSet64,PrivateMemorySize64) | ConvertTo-Json -Compress`,
    ),
  ) as Array<{
    Id: number;
    ProcessName: string;
    WorkingSet64: number;
    PrivateMemorySize64: number;
  }>;
  return {
    firstPaintMs,
    interactiveMs,
    serverReadyMs,
    idleSeconds: 15,
    rendererHeapBytes: heap.usedSize,
    processes: memory,
    workingSetSumBytes: memory.reduce((sum, p) => sum + p.WorkingSet64, 0),
  };
}

test.describe('real Windows release artifacts', () => {
  test.skip(process.platform !== 'win32', 'Windows installer and portable tests require Windows.');
  for (const variant of ['online', 'offline'] as const) {
    for (const kind of ['setup', 'portable'] as const) {
      test(`${variant} ${kind}: first boot, persistence, clean quit and data retention`, async () => {
        test.skip(
          Boolean(process.env.NIHON_PACKAGED_VARIANT) &&
            process.env.NIHON_PACKAGED_VARIANT !== variant,
          'Selected release variant only.',
        );
        test.skip(
          Boolean(process.env.NIHON_PACKAGED_KIND) && process.env.NIHON_PACKAGED_KIND !== kind,
          'Selected artifact kind only.',
        );
        await assertNoExistingInstall();
        const source = await artifact(variant, kind);
        const p = await profile();
        if (variant === 'offline') {
          Object.assign(p.env, {
            HTTPS_PROXY: 'http://127.0.0.1:9',
            HTTP_PROXY: 'http://127.0.0.1:9',
            NO_PROXY: '127.0.0.1,localhost',
            NODE_USE_ENV_PROXY: '1',
          });
        }
        const directory = await mkdtemp(join(tmpdir(), 'nihon-packaged-install with spaces-'));
        let active: Running | undefined;
        let installed = false;
        const seeded = variant === 'online' && Boolean(process.env.NIHON_PACKAGED_ARCHIVE);
        const report: Record<string, unknown> = {
          variant,
          kind,
          artifactSha256: await hash(source),
          isolatedProfile: true,
          actualInternetDownload: variant === 'online' && !seeded,
          verifiedArchiveSeed: seeded,
        };
        try {
          const executable =
            kind === 'setup'
              ? await install(source, directory, p)
              : await copyPortable(source, directory);
          installed = kind === 'setup';
          if (seeded && kind === 'portable') await seedArchive(p);
          active = await launch(executable, kind, p, kind === 'setup' ? 'blocked' : 'normal');
          const page = active.page;
          await expect(page.getByRole('main', { name: 'Local service connection' })).toBeVisible();
          if (variant === 'online' && kind === 'setup') {
            // Only this isolated main process has its HTTPS transport rejected; loopback GraphQL is untouched.
            await expect
              .poll(
                async () => (await page.evaluate(() => window.nihon.suwayomi.getStatus())).state,
                { timeout: 45_000 },
              )
              .toBe('crashed');
            await expect(page.getByRole('button', { name: 'Retry', exact: true })).toBeVisible();
            await expect(page.getByText(/internet|network|download/i).first()).toBeVisible();
            report.failedDownload = await page.evaluate(() => window.nihon.suwayomi.getStatus());
            await active.electron!.evaluate(() => {
              const restore = Reflect.get(globalThis, '__nihonRestoreNetwork') as () => void;
              restore();
            });
            if (seeded) await seedArchive(p);
            report.restoredTransport = seeded
              ? { verifiedCachePrepared: true }
              : await active.electron!.evaluate(async (_electron, url) => {
                  try {
                    const response = await fetch(url, {
                      method: 'HEAD',
                      signal: AbortSignal.timeout(30_000),
                    });
                    return { status: response.status };
                  } catch (error) {
                    const failure = error as Error & {
                      cause?: { code?: string; message?: string };
                    };
                    return {
                      message: failure.message,
                      code: failure.cause?.code,
                      cause: failure.cause?.message,
                    };
                  }
                }, getAssetUrl(getSuwayomiAsset()));
            // Exclude the deliberate failure wait from successful first-boot measurements.
            active.started = Date.now();
            await page.getByRole('button', { name: 'Retry', exact: true }).click();
          }
          if (variant === 'online' && !seeded)
            await expect(
              page.getByRole('progressbar', { name: 'Server download', exact: true }),
            ).toBeVisible({ timeout: 30_000 });
          const status = await waitReady(active);
          if (variant === 'offline' && kind === 'setup') {
            const executablePath = await active.electron!.evaluate(() => process.execPath);
            const executableInfo = await stat(executablePath);
            report.readerExecutable = {
              path: executablePath,
              modified: executableInfo.mtime.toISOString(),
              asarSha256: await hash(join(dirname(executablePath), 'resources/app.asar')),
            };
            console.info('[reader executable]', JSON.stringify(report.readerExecutable));
            const blocked = await active.electron!.evaluate(async () => {
              try {
                await fetch('https://example.com');
                return false;
              } catch {
                return true;
              }
            });
            expect(blocked).toBe(true);
            report.offlineHttpsBlocked = true;
            await active.electron!.evaluate(() =>
              (Reflect.get(globalThis, '__nihonRestoreNetwork') as () => void)(),
            );
          }
          expect(status.version).toBe(SUWAYOMI_VERSION);
          const cold = await timing(active, p.path);
          if (variant === 'online' && kind === 'setup') cold.firstPaintMs = null; // The boot renderer was already painted during the injected failure.
          report.cold = cold;
          const states = active.states;
          if (variant === 'online') {
            if (!seeded)
              expect(
                states.some(
                  (s) => s.state === 'downloading' && (s.progress?.receivedBytes ?? 0) > 0,
                ),
              ).toBe(true);
            expect(states.some((s) => s.state === 'extracting')).toBe(true);
            const asset = getSuwayomiAsset();
            const archive = join(p.path, 'suwayomi/downloads', asset.name);
            expect((await stat(archive)).size).toBe(asset.bytes);
            expect(await hash(archive)).toBe(asset.sha256);
            report.verifiedArchive = { bytes: asset.bytes, sha256: asset.sha256 };
            if (!seeded) report.verifiedDownload = report.verifiedArchive;
          } else {
            expect(states.some((s) => s.state === 'downloading')).toBe(false);
            expect(await exists(join(p.path, 'suwayomi/downloads'))).toBe(false);
          }
          report.states = [...new Set(states.map((s) => s.state))];
          expect(
            await page.evaluate(() => ({
              require: typeof Reflect.get(window, 'require'),
              process: typeof Reflect.get(window, 'process'),
            })),
          ).toEqual({ require: 'undefined', process: 'undefined' });
          expect((await page.evaluate(() => window.nihon.app.getInfo())).version).toBe('1.0.0');
          const notices = await page.evaluate(() => window.nihon.app.getLicenses());
          expect(notices).toContain('Suwayomi-MPL-2.0');
          expect(notices).toContain('NSIS-COPYING');
          await openMenu(page, 'Extensions');
          await expect(
            page.getByText('Add a repository URL to see extensions', { exact: true }),
          ).toBeVisible();
          await openMenu(page, 'Settings');
          await settingsTab(page, 'Theme');
          const simple = page.getByRole('switch', { name: 'Simple mode', exact: true });
          await simple.click();
          await expect(simple).toHaveAttribute('aria-checked', 'true');
          await settingsTab(page, 'Audio');
          await page.getByLabel('Audio pack', { exact: true }).selectOption('Test Pack');
          await expect(page.getByText('Test Pack is ready.', { exact: true })).toBeVisible();
          const master = page.getByRole('slider', { name: 'Master volume', exact: true });
          await master.focus();
          await page.keyboard.press('Home');
          for (let i = 0; i < 31; i++) await page.keyboard.press('ArrowRight');
          await expect(master).toHaveValue('31');
          await page.getByText('Audio diagnostics', { exact: true }).click();
          await expect
            .poll(
              async () =>
                (
                  JSON.parse(await page.getByTestId('audio-diagnostics').innerText()) as {
                    decodedSfx: number;
                  }
                ).decodedSfx,
            )
            .toBe(1);
          await expect(page.getByTestId('experience-backdrop')).toHaveAttribute(
            'data-wallpaper',
            'wall/blue.png',
          );
          await expect(page.locator('img[src^="nihon-pack:"]')).toHaveCount(1);
          await expect
            .poll(() =>
              page
                .locator('img[src^="nihon-pack:"]')
                .evaluateAll((images) =>
                  images.every(
                    (image) =>
                      (image as HTMLImageElement).complete &&
                      (image as HTMLImageElement).naturalWidth > 0,
                  ),
                ),
            )
            .toBe(true);
          await page.screenshot({
            path: test.info().outputPath(`${variant}-${kind}-settings.png`),
          });
          if (variant === 'offline' && kind === 'setup') {
            await openGeneratedReader(active.electron!, page);
            await readerLayoutMatrix(
              active.electron!,
              page,
              join(root, 'docs/screens/v2/packaged'),
            );
            await showReaderChrome(page);
            await page.getByRole('button', { name: 'Back to manga', exact: true }).click();
            await expect(page.locator('[data-reader-root]')).toHaveCount(0);
            report.generatedReaderLayout =
              'all styles/directions/fits at 3 sizes and maximized: actual page bounds, all red frame edges, background pixels, transform pan, migration, fullscreen/DPI and no paged scrollbar';
          }
          if (
            variant === 'online' &&
            kind === 'setup' &&
            process.env.NIHON_PACKAGED_REAL_SOURCE === '1'
          ) {
            await realSourceCheck(page);
            report.realSourceChapterOpened = true;
          }
          await run(executable, ['--nihon-packaged-test'], p.env);
          expect((await page.evaluate(() => window.nihon.suwayomi.getStatus())).pid).toBe(
            status.pid,
          );
          report.singleInstance = true;
          expect(active.errors).toEqual([]);
          report.coldOwnedPids = await collectOwned(active);
          report.coldOwnedProcesses = [...active.identities].map(([pid, createdAt]) => ({
            pid,
            createdAt,
          }));
          await close(active);
          active = undefined;
          active = await launch(executable, kind, p);
          await waitReady(active);
          report.warm = await timing(active, p.path);
          expect(
            active.states.some((s) => s.state === 'downloading' || s.state === 'extracting'),
          ).toBe(false);
          await openMenu(active.page, 'Settings');
          await settingsTab(active.page, 'Theme');
          await expect(
            active.page.getByRole('switch', { name: 'Simple mode', exact: true }),
          ).toHaveAttribute('aria-checked', 'true');
          await settingsTab(active.page, 'Audio');
          await expect(active.page.getByLabel('Audio pack', { exact: true })).toHaveValue(
            'Test Pack',
          );
          await expect(
            active.page.getByRole('slider', { name: 'Master volume', exact: true }),
          ).toHaveValue('31');
          if (report.realSourceChapterOpened) {
            await openMenu(active.page, 'Library');
            await active.page.getByRole('tab', { name: 'Release check', exact: true }).click();
            await expect(active.page.locator('[data-testid^="manga-"]').first()).toBeVisible();
            report.realSourceLibraryPersisted = true;
          }
          expect(active.errors).toEqual([]);
          report.warmOwnedPids = await collectOwned(active);
          report.warmOwnedProcesses = [...active.identities].map(([pid, createdAt]) => ({
            pid,
            createdAt,
          }));
          await close(active);
          active = undefined;
          const manifest = join(p.path, 'packs/Test Pack/manifest.json');
          const originalManifest = await readFile(manifest, 'utf8');
          if (kind === 'setup') {
            await uninstall(directory, p, false);
            installed = false;
            expect(await readFile(manifest, 'utf8')).toBe(originalManifest);
            await install(source, directory, p);
            installed = true;
            await uninstall(directory, p, true);
            installed = false;
          } else {
            await rm(executable);
            expect(await readFile(manifest, 'utf8')).toBe(originalManifest);
            const copied = await copyPortable(source, directory);
            await run(
              copied,
              [
                '--nihon-packaged-test',
                '--nihon-remove-user-data',
                '--nihon-confirm-remove-user-data',
              ],
              p.env,
            );
          }
          await expect.poll(() => exists(p.path), { timeout: 30_000 }).toBe(false);
          expect(await readFile(join(p.env.USERPROFILE!, 'keep.txt'), 'utf8')).toBe(
            'Outside Nihon app data',
          );
          report.normalQuitNoOrphans = true;
          report.defaultKeepData = true;
          report.explicitDeleteData = true;
          report.passed = true;
        } catch (error) {
          if (active && !active.page.isClosed())
            await test
              .info()
              .attach('failure-screen', {
                body: await active.page.locator('body').innerText(),
                contentType: 'text/plain',
              })
              .catch(() => undefined);
          throw error;
        } finally {
          await emergencyCleanup(active);
          if (installed) await uninstall(directory, p, false).catch(() => undefined);
          await removeTemporary(directory);
          await removeTemporary(p.envelope);
          await mkdir(join(root, 'release', variant), { recursive: true });
          await writeFile(
            join(root, 'release', variant, `packaged-${kind}.json`),
            JSON.stringify(report, null, 2) + '\n',
          );
        }
      });
    }
  }
});
