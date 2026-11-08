import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test, _electron as electron } from '@playwright/test';
import type { ElectronApplication, Page } from '@playwright/test';
import { SUWAYOMI_VERSION } from '../../apps/desktop/src/main/suwayomi/config';
import { testArchivePath } from '../support/runtime';

const root = resolve(fileURLToPath(new URL('../../', import.meta.url)));

async function removeProfile(profile: string): Promise<void> {
  const target = resolve(profile);
  if (
    dirname(target) !== resolve(tmpdir()) ||
    !/^nihon-(smoke|preferences|crash)-/.test(basename(target))
  ) {
    throw new Error('Refusing to remove a directory outside the isolated test profiles.');
  }
  await rm(target, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
}

async function launch(profile: string, cold = false): Promise<ElectronApplication> {
  const env: Record<string, string> = Object.fromEntries(
    Object.entries(process.env).filter(
      (entry): entry is [string, string] => typeof entry[1] === 'string',
    ),
  );
  env.NIHON_E2E = '1';
  env.NIHON_USER_DATA_DIR = profile;
  delete env.ELECTRON_RUN_AS_NODE;
  delete env.VITE_DEV_SERVER_URL;
  if (cold) {
    delete env.NIHON_TEST_RESOURCES_DIR;
    env.NIHON_TEST_ARCHIVE = testArchivePath();
  }
  return electron.launch({ args: [root], cwd: root, env });
}

async function openMenu(page: Page, name: string): Promise<void> {
  await page
    .getByRole('navigation', { name: 'Main menu' })
    .getByRole('button', { name, exact: true })
    .click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(`${name}.`);
}

async function waitForReady(page: Page): Promise<void> {
  await expect(page.getByTestId('server-version')).toContainText(SUWAYOMI_VERSION, {
    timeout: 130_000,
  });
}

async function enterMenu(page: Page): Promise<void> {
  await waitForReady(page);
  await page.getByRole('button', { name: 'Open menu preview', exact: true }).click();
}

async function waitUntilGone(pid: number): Promise<void> {
  await expect
    .poll(
      () => {
        try {
          process.kill(pid, 0);
          return true;
        } catch {
          return false;
        }
      },
      { timeout: 15_000, message: `Managed process ${pid} should have exited` },
    )
    .toBe(false);
}

test('built Electron provisions a cold runtime and opens the live service and menu shell', async () => {
  const testInfo = test.info();
  const profile = await mkdtemp(join(tmpdir(), 'nihon-smoke-'));
  let app: ElectronApplication | undefined;
  let javaPid: number | undefined;
  let guardianPid: number | undefined;
  try {
    app = await launch(profile, true);
    const page = await app.firstWindow();
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });

    await expect(page).toHaveTitle('Nihon');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'Preparing your reading space',
    );
    await page.screenshot({ path: testInfo.outputPath('boot.png'), fullPage: true });
    await waitForReady(page);
    await expect(page.getByTestId('installed-extensions-count')).toHaveText('0');
    await expect(page.getByTestId('sources-count')).toHaveText('1');
    const service = await page.evaluate(() => window.nihon.suwayomi.getStatus());
    javaPid = service.pid;
    guardianPid = service.guardianPid;
    await page.getByRole('button', { name: 'Show diagnostics', exact: true }).click();
    await expect(
      page.getByRole('region', { name: 'Service diagnostics', exact: true }),
    ).toContainText('GraphQL is ready');
    await page.getByRole('button', { name: 'Hide diagnostics', exact: true }).click();
    await page.screenshot({ path: testInfo.outputPath('server-ready.png'), fullPage: true });
    await enterMenu(page);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Library.');
    await expect(
      page.getByRole('navigation', { name: 'Main menu' }).getByRole('button'),
    ).toHaveCount(7);
    const info = await page.evaluate(() => window.nihon.app.getInfo());
    expect(info).toMatchObject({ name: 'Nihon', version: '0.1.0-dev.0', milestone: 'M1' });
    expect(info.platform).toBe(process.platform);

    const rendererGlobals = await page.evaluate(() => ({
      require: typeof require,
      process: typeof process,
      bridgeKeys: Object.keys(window.nihon).sort(),
    }));
    expect(rendererGlobals).toEqual({
      require: 'undefined',
      process: 'undefined',
      bridgeKeys: ['app', 'suwayomi', 'window'],
    });
    expect(
      await app.evaluate(({ BrowserWindow }) =>
        BrowserWindow.getAllWindows()[0]?.webContents.getType(),
      ),
    ).toBe('window');
    await expect
      .poll(() =>
        app!.evaluate(({ BrowserWindow }) => {
          const window = BrowserWindow.getAllWindows()[0];
          if (!window) throw new Error('No desktop window.');
          return window.isVisible();
        }),
      )
      .toBe(true);

    await page.screenshot({ path: testInfo.outputPath('library.png'), fullPage: true });
    const menu = page.getByRole('navigation', { name: 'Main menu' });
    await menu.getByRole('button', { name: 'Library', exact: true }).focus();
    await page.keyboard.press('ArrowDown');
    await expect(menu.getByRole('button', { name: 'Browse', exact: true })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Browse.');
    await page.keyboard.press('Escape');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Library.');
    await expect(menu.getByRole('button', { name: 'Library', exact: true })).toBeFocused();
    await page.keyboard.press('ArrowUp');
    await expect(menu.getByRole('button', { name: 'Settings', exact: true })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('switch', { name: 'Simple mode' })).toBeVisible();

    for (const name of ['Browse', 'Updates', 'History', 'Downloads', 'Extensions']) {
      await openMenu(page, name);
      await expect(page.getByText('Available in a later milestone', { exact: true })).toBeVisible();
    }
    await expect(page.getByText(/no repositories preconfigured/)).toBeVisible();
    await openMenu(page, 'Settings');
    await expect(page.getByText('v0.1.0-dev.0', { exact: true })).toBeVisible();

    // A renderer cannot open an external browser window through Electron.
    await page.evaluate(() => {
      window.open('https://example.com/');
    });
    expect(await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().length)).toBe(1);
    const csp = await page
      .locator('meta[http-equiv="Content-Security-Policy"]')
      .getAttribute('content');
    expect(csp).toContain("script-src 'self'");
    expect(csp).not.toContain("script-src 'self' 'unsafe-inline'");
    expect(errors).toEqual([]);
  } finally {
    await app?.close();
    if (javaPid) await waitUntilGone(javaPid);
    if (guardianPid) await waitUntilGone(guardianPid);
    await removeProfile(profile);
  }
});

test('appearance survives a full desktop restart and supports the minimum window', async () => {
  const testInfo = test.info();
  const profile = await mkdtemp(join(tmpdir(), 'nihon-preferences-'));
  let app: ElectronApplication | undefined;
  try {
    app = await launch(profile);
    let page = await app.firstWindow();
    await enterMenu(page);
    await openMenu(page, 'Settings');
    await page.getByRole('switch', { name: 'Simple mode' }).click();
    await expect(page.getByRole('switch', { name: 'Simple mode' })).toBeChecked();
    const slider = page.getByRole('slider', { name: 'Interface scale' });
    await slider.focus();
    await page.keyboard.press('End');
    await expect(slider).toHaveValue('150');
    await app.close();
    app = undefined;

    app = await launch(profile);
    page = await app.firstWindow();
    await enterMenu(page);
    await openMenu(page, 'Settings');
    await expect(page.getByRole('switch', { name: 'Simple mode' })).toBeChecked();
    await expect(page.getByRole('slider', { name: 'Interface scale' })).toHaveValue('150');
    await app.evaluate(({ BrowserWindow }) => {
      BrowserWindow.getAllWindows()[0]?.setSize(1024, 720);
    });
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.getByRole('switch', { name: 'Simple mode' }).scrollIntoViewIfNeeded();
    await expect(page.getByRole('switch', { name: 'Simple mode' })).toBeInViewport();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);
    await page.screenshot({
      path: testInfo.outputPath('settings-150-percent.png'),
      fullPage: true,
    });
    // Esc and arrow navigation remain usable after scaling and a restart.
    await page.keyboard.press('Escape');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Library.');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Browse.');
  } finally {
    await app?.close();
    await removeProfile(profile);
  }
});

test('a forcibly terminated Electron main process leaves no Java or guardian orphan', async () => {
  const profile = await mkdtemp(join(tmpdir(), 'nihon-crash-'));
  let app: ElectronApplication | undefined;
  try {
    app = await launch(profile);
    const page = await app.firstWindow();
    await waitForReady(page);
    const status = await page.evaluate(() => window.nihon.suwayomi.getStatus());
    const mainPid = await app.evaluate(() => process.pid);
    // Terminate only the known main process; the independently running guardian must clean Java.
    process.kill(mainPid, 'SIGKILL');
    await waitUntilGone(status.pid!);
    await waitUntilGone(status.guardianPid!);
  } finally {
    await app?.close().catch(() => undefined);
    await removeProfile(profile);
  }
});
