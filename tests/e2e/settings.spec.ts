import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { _electron as electron, expect, test } from '@playwright/test';
import type { ElectronApplication, Page } from '@playwright/test';
import { onboardedProfile } from '../support/profile';
import { sourceFixture } from '../support/catalog-fixtures';
import { createNihonApi, MangaApi } from '@nihon/api-client';
const root = resolve(fileURLToPath(new URL('../../', import.meta.url)));
async function launch(profile: string) {
  const env = Object.fromEntries(
    Object.entries(process.env).filter((x): x is [string, string] => typeof x[1] === 'string'),
  );
  delete env.ELECTRON_RUN_AS_NODE;
  delete env.VITE_DEV_SERVER_URL;
  return electron.launch({
    args: [root],
    cwd: root,
    env: { ...env, NIHON_E2E: '1', NIHON_USER_DATA_DIR: profile },
  });
}
async function cleanup(path: string) {
  if (
    dirname(resolve(path)) !== resolve(tmpdir()) ||
    !basename(path).startsWith('nihon-settings-e2e-')
  )
    throw new Error('Unsafe settings cleanup');
  await rm(path, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
}
async function section(page: Page, name: string) {
  await page
    .getByRole('tablist', { name: 'Settings sections' })
    .getByRole('tab', { name, exact: true })
    .click();
}
test('onboarding, controls, native settings and language persist after restart', async ({
  browserName,
}, testInfo) => {
  void browserName;
  const profile = await mkdtemp(join(tmpdir(), 'nihon-settings-e2e-'));
  const errors: string[] = [];
  let app: ElectronApplication | undefined;
  try {
    app = await launch(profile);
    let page = await app.firstWindow();
    page.on('pageerror', (error) => errors.push(error.message));
    await expect(page.getByRole('dialog', { name: 'Welcome to Nihon' })).toBeVisible({
      timeout: 130000,
    });
    await page.getByRole('button', { name: 'Next', exact: true }).click();
    await page.getByLabel('Setup sound pack').selectOption('none');
    await page.getByRole('button', { name: 'Next', exact: true }).click();
    await page.getByRole('button', { name: 'Skip repository', exact: true }).click();
    await expect(
      page.getByRole('checkbox', { name: 'Hide NSFW sources and content', exact: true }),
    ).toBeChecked();
    await page.getByRole('button', { name: 'Next', exact: true }).click();
    await page.getByRole('button', { name: 'Enter Nihon', exact: true }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    const menu = page.getByRole('navigation', { name: 'Main menu' });
    await menu.getByRole('button', { name: 'Settings', exact: true }).click();
    await page.getByLabel('Startup screen', { exact: true }).selectOption('history');
    await section(page, 'Controls');
    const binding = page.getByRole('button', { name: 'Rebind Confirm', exact: true });
    await binding.click();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('alert')).toContainText('conflicts with Back');
    await page.keyboard.press('e');
    await expect(binding).toHaveText('e');
    await page.getByLabel('Gamepad confirm', { exact: true }).selectOption('1');
    await expect(page.getByLabel('Gamepad back', { exact: true })).toHaveValue('0');
    await section(page, 'Theme');
    await page.getByRole('switch', { name: 'Simple mode' }).click();
    await page.getByLabel('Interface scale', { exact: true }).fill('110');
    await page.getByLabel('Accent color', { exact: true }).selectOption('gold');
    await section(page, 'Reader');
    await page.getByRole('button', { name: 'Edit global reader defaults', exact: true }).click();
    await expect(page.getByLabel('Use preferences only for this manga')).toHaveCount(0);
    await page.getByLabel('Reading style', { exact: true }).selectOption('strip');
    await page.getByRole('button', { name: 'Done', exact: true }).click();
    await section(page, 'About');
    await page.getByRole('button', { name: 'Licenses & credits', exact: true }).click();
    await expect(page.getByRole('dialog', { name: 'Licenses & credits' })).toContainText(
      'i18next@27.1.1',
    );
    await page.getByRole('button', { name: 'Close dialog', exact: true }).click();
    await section(page, 'Language');
    await page.getByLabel('Interface language', { exact: true }).selectOption('es');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ajustes.');
    await expect(
      page
        .getByRole('navigation', { name: 'Menú principal' })
        .getByRole('button', { name: 'Biblioteca', exact: true }),
    ).toBeVisible();
    await page.screenshot({ path: testInfo.outputPath('settings-spanish.png') });
    await expect
      .poll(async () => JSON.parse(await readFile(join(profile, 'app-settings.json'), 'utf8')))
      .toMatchObject({
        onboardingComplete: true,
        startupScreen: 'history',
        language: 'es',
        accent: 'gold',
      });
    await app.close();
    app = undefined;
    app = await launch(profile);
    page = await app.firstWindow();
    page.on('pageerror', (error) => errors.push(error.message));
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Historial.', {
      timeout: 130000,
    });
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await page
      .getByRole('navigation', { name: 'Menú principal' })
      .getByRole('button', { name: 'Ajustes', exact: true })
      .click();
    await page
      .getByRole('tablist', { name: 'Secciones de ajustes' })
      .getByRole('tab', { name: 'Idioma', exact: true })
      .click();
    await page.getByLabel('Idioma de la interfaz', { exact: true }).selectOption('en');
    await section(page, 'Theme');
    await expect(page.getByRole('switch', { name: 'Simple mode' })).toBeChecked();
    await expect(page.getByLabel('Interface scale', { exact: true })).toHaveValue('110');
    await expect(page.getByLabel('Accent color', { exact: true })).toHaveValue('gold');
    await section(page, 'Controls');
    await expect(page.getByRole('button', { name: 'Rebind Confirm', exact: true })).toHaveText('e');
    await expect(page.getByLabel('Gamepad confirm', { exact: true })).toHaveValue('1');
    await page
      .getByRole('navigation', { name: 'Main menu' })
      .getByRole('button', { name: 'Library', exact: true })
      .focus();
    await page.keyboard.press('e');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Library.');
    await page.keyboard.press('F11');
    await expect
      .poll(() =>
        app!.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]!.isFullScreen()),
      )
      .toBe(true);
    await page.keyboard.press('F11');
    await page
      .getByRole('navigation', { name: 'Main menu' })
      .getByRole('button', { name: 'Settings', exact: true })
      .click();
    await section(page, 'About');
    await page.getByRole('button', { name: 'Run onboarding again', exact: true }).click();
    await expect(page.getByRole('dialog', { name: 'Welcome to Nihon' })).toBeVisible();
    await page.getByRole('button', { name: 'Skip setup', exact: true }).click();
    await section(page, 'General');
    await page.getByLabel('Confirm before closing Nihon').check();
    await expect
      .poll(() => page.evaluate(async () => (await window.nihon.app.getSettings()).confirmOnExit))
      .toBe(true);
    await page.evaluate(() => window.nihon.window.close());
    await expect(page.getByRole('dialog', { name: 'Close Nihon?' })).toBeVisible();
    await page.getByRole('button', { name: 'Keep reading', exact: true }).click();
    await page.getByLabel('Confirm before closing Nihon').uncheck();
    await expect
      .poll(() => page.evaluate(async () => (await window.nihon.app.getSettings()).confirmOnExit))
      .toBe(false);
    expect(errors).toEqual([]);
  } finally {
    await app
      ?.evaluate(async ({ BrowserWindow }) => {
        await BrowserWindow.getAllWindows()[0]?.webContents.executeJavaScript(
          'window.nihon.app.setSettings({confirmOnExit:false})',
        );
      })
      .catch(() => {});
    await app?.close();
    await cleanup(profile);
  }
});

test('a malformed source response reaches themed recovery and diagnostics, then reloads safely', async () => {
  const profile = await mkdtemp(join(tmpdir(), 'nihon-settings-e2e-'));
  await onboardedProfile(profile);
  const app = await launch(profile);
  try {
    const page = await app.firstWindow();
    let broken = true;
    await page.route('http://127.0.0.1:*/api/graphql', async (route) => {
      const body = route.request().postDataJSON() as { query: string };
      if (broken && body.query.includes('NihonSourcesDetailed')) {
        await route.fulfill({
          json: {
            data: {
              sources: {
                nodes: [{ ...sourceFixture(), displayName: { fixture: 'invalid UI value' } }],
              },
            },
          },
        });
        return;
      }
      await route.fallback();
    });
    await expect(page.getByRole('navigation', { name: 'Main menu' })).toBeVisible({
      timeout: 130000,
    });
    await page
      .getByRole('navigation', { name: 'Main menu' })
      .getByRole('button', { name: 'Browse', exact: true })
      .click();
    await expect(
      page.getByRole('heading', { name: 'Something went wrong', exact: true }),
    ).toBeVisible();
    await page.screenshot({ path: test.info().outputPath('recovery.png') });
    await page.getByRole('button', { name: 'Copy diagnostics', exact: true }).click();
    await expect(page.getByRole('status')).toContainText('Diagnostics copied');
    expect(await app.evaluate(({ clipboard }) => clipboard.readText())).toContain('rendererErrors');
    broken = false;
    await page.getByRole('button', { name: 'Try again', exact: true }).click();
    await expect(page.getByRole('navigation', { name: 'Main menu' })).toBeVisible();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Library.');
  } finally {
    await app.close();
    await cleanup(profile);
  }
});

test('a fresh Settings startup reads categories without opening Library first', async () => {
  const profile = await mkdtemp(join(tmpdir(), 'nihon-settings-e2e-'));
  await writeFile(
    join(profile, 'app-settings.json'),
    JSON.stringify({ version: 1, onboardingComplete: true, startupScreen: 'settings' }),
  );
  const app = await launch(profile);
  try {
    const page = await app.firstWindow();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Settings.', {
      timeout: 130000,
    });
    const api = await createNihonApi({
      getStatus: () => page.evaluate(() => window.nihon.suwayomi.getStatus()),
    });
    const category = await new MangaApi(api).createCategory('Original default category');
    await page.reload();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Settings.');
    await section(page, 'Library');
    await page.getByLabel('Default category', { exact: true }).selectOption(String(category.id));
    await page.getByLabel('Unread badge style', { exact: true }).selectOption('dot');
    await expect
      .poll(async () => JSON.parse(await readFile(join(profile, 'app-settings.json'), 'utf8')))
      .toMatchObject({ defaultCategory: category.id, unreadBadge: 'dot' });
  } finally {
    await app.close();
    await cleanup(profile);
  }
});
