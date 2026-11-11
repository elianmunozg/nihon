import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { _electron as electron, expect, test } from '@playwright/test';
import type { ElectronApplication, Page } from '@playwright/test';
import { createCatalogState, mockCatalogApi } from '../support/catalog-api';
import { onboardedProfile } from '../support/profile';
const root = resolve(fileURLToPath(new URL('../../', import.meta.url)));
async function removeProfile(profile: string) {
  const target = resolve(profile);
  if (dirname(target) !== resolve(tmpdir()) || !basename(target).startsWith('nihon-catalog-'))
    throw new Error('Unsafe catalog cleanup path.');
  await rm(target, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
}
async function launch(profile: string) {
  await onboardedProfile(profile);
  const env: Record<string, string> = Object.fromEntries(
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
async function menu(page: Page, name: string) {
  await page
    .getByRole('navigation', { name: 'Main menu' })
    .getByRole('button', { name, exact: true })
    .click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(`${name}.`);
}
test('browse, filters, manga details, category library, chapter flags and cached restart work together', async () => {
  const profile = await mkdtemp(join(tmpdir(), 'nihon-catalog-'));
  const state = createCatalogState();
  let app: ElectronApplication | undefined;
  try {
    app = await launch(profile);
    let page = await app.firstWindow();
    await mockCatalogApi(app, page, state);
    await expect(page.getByRole('navigation', { name: 'Main menu' })).toBeVisible({
      timeout: 130_000,
    });
    await expect(
      page.getByRole('heading', { name: 'Your library starts with a story', exact: true }),
    ).toBeVisible();
    await page.getByRole('button', { name: 'Manage categories', exact: true }).click();
    const manager = page.getByRole('dialog', { name: 'Manage categories' });
    await manager.getByRole('textbox', { name: 'New category name' }).fill('Temporary');
    await manager.getByRole('button', { name: 'Create category', exact: true }).click();
    const rename = manager.getByRole('textbox', { name: 'Rename Temporary', exact: true });
    await rename.fill('Archive');
    await rename.locator('..').getByRole('button', { name: 'Rename', exact: true }).click();
    await expect(
      manager.getByRole('textbox', { name: 'Rename Archive', exact: true }),
    ).toBeVisible();
    await manager.getByRole('textbox', { name: 'New category name' }).fill('Second');
    await manager.getByRole('button', { name: 'Create category', exact: true }).click();
    await manager.getByRole('button', { name: 'Move Second up', exact: true }).click();
    await expect.poll(() => state.categories[1]?.name).toBe('Second');
    await manager.getByRole('button', { name: 'Delete Archive', exact: true }).click();
    await expect(manager.getByRole('textbox', { name: 'Rename Archive', exact: true })).toHaveCount(
      0,
    );
    await manager.getByRole('button', { name: 'Delete Second', exact: true }).click();
    await expect(manager.getByRole('textbox', { name: 'Rename Second', exact: true })).toHaveCount(
      0,
    );
    await manager.getByRole('button', { name: 'Done', exact: true }).click();
    await menu(page, 'Browse');
    await expect(page.getByTestId('source-912345678901234568')).toHaveCount(0);
    await page
      .getByTestId('source-912345678901234567')
      .getByRole('button', { name: 'Browse Fixture source', exact: true })
      .click();
    await expect(page.getByRole('button', { name: 'Back to sources', exact: true })).toBeFocused();
    await expect(page.getByLabel('Catalog controls')).toContainText('Back to sources');
    await expect(page.getByTestId('manga-101')).toBeVisible();
    await page
      .getByTestId('manga-101')
      .getByRole('button', { name: 'Open Starlight Stories' })
      .focus();
    await expect(page.getByLabel('Catalog controls')).toContainText('Open Starlight Stories');
    await expect(page.getByTestId('manga-101').locator('img')).toHaveJSProperty('naturalWidth', 2);
    await page.getByRole('button', { name: 'Load more titles', exact: true }).click();
    await expect(page.getByTestId('manga-103')).toBeVisible();
    await page.getByRole('tab', { name: 'Latest', exact: true }).click();
    await expect.poll(() => state.browseCalls.at(-1)?.type).toBe('LATEST');
    await page.getByRole('searchbox', { name: 'Search source' }).fill('Starlight');
    await expect(page.getByTestId('manga-102')).toHaveCount(0);
    await expect.poll(() => state.browseCalls.at(-1)?.query).toBe('Starlight');
    await page.getByRole('button', { name: 'Source filters', exact: true }).click();
    const filters = page.getByRole('dialog', { name: 'Source filters' });
    await filters.getByRole('combobox', { name: 'Genre', exact: true }).selectOption('1');
    await filters.getByRole('textbox', { name: 'Author contains' }).fill('Fixture');
    await filters.getByRole('button', { name: 'Apply filters', exact: true }).click();
    await expect
      .poll(() => state.browseCalls.at(-1)?.filters)
      .toEqual([
        { position: 1, selectState: 1 },
        { position: 5, groupChange: { position: 0, textState: 'Fixture' } },
      ]);
    state.browseError = 'HTTP 429 Too Many Requests';
    await page.getByRole('button', { name: 'Refresh titles', exact: true }).click();
    await expect(page.getByRole('alert')).toContainText('rate limiting');
    state.browseError = null;
    await page.getByRole('button', { name: 'Retry results', exact: true }).click();
    await expect(page.getByTestId('manga-101')).toBeVisible();
    await page
      .getByTestId('manga-101')
      .getByRole('button', { name: 'Open Starlight Stories', exact: true })
      .click();
    await expect(
      page.getByRole('heading', { name: 'Starlight Stories', exact: true }),
    ).toBeVisible();
    await page.getByRole('button', { name: 'Add to library', exact: true }).click();
    const picker = page.getByRole('dialog', { name: 'Add Starlight Stories to library' });
    await picker.getByRole('textbox', { name: 'New category name' }).fill('Journeys');
    await picker.getByRole('button', { name: 'Create category', exact: true }).click();
    await expect(picker.getByRole('checkbox', { name: 'Category Journeys' })).toBeChecked();
    await picker.getByRole('button', { name: 'Save categories', exact: true }).click();
    await expect(
      page.getByRole('button', { name: 'Remove from library', exact: true }),
    ).toBeVisible();
    await menu(page, 'Library');
    await page.getByRole('tab', { name: 'Journeys', exact: true }).click();
    const manga = page.getByTestId('manga-101');
    await expect(manga.getByLabel('3 unread chapters')).toBeVisible();
    await manga.getByRole('button', { name: 'Open Starlight Stories', exact: true }).click();
    await page.getByRole('checkbox', { name: 'Select chapter 1', exact: true }).check();
    await page.getByRole('checkbox', { name: 'Select chapter 2', exact: true }).check();
    await page
      .getByRole('toolbar', { name: 'Chapter actions' })
      .getByRole('button', { name: 'Mark read', exact: true })
      .click();
    await expect(page.getByRole('progressbar', { name: 'Chapters read' })).toHaveAttribute(
      'aria-valuenow',
      /^66/,
    );
    await page.getByRole('button', { name: 'Back to collection', exact: true }).click();
    await expect(page.getByTestId('manga-101').getByLabel('1 unread chapters')).toBeVisible();
    await page.getByRole('tab', { name: 'Journeys', exact: true }).click();
    await page.keyboard.press('y');
    const layout = page.getByRole('dialog', { name: 'Library filters and layout' });
    await layout.getByRole('slider', { name: 'Library cover size' }).fill('220');
    await layout.getByRole('button', { name: 'Done', exact: true }).click();
    await page.screenshot({ path: test.info().outputPath('library-m5.png'), fullPage: true });
    await app.close();
    app = undefined;
    state.delayLibrary = 1500;
    app = await launch(profile);
    page = await app.firstWindow();
    await mockCatalogApi(app, page, state);
    await expect(page.getByRole('navigation', { name: 'Main menu' })).toBeVisible({
      timeout: 130_000,
    });
    await expect(
      page.getByText('Showing your saved library while checking for changes…', { exact: true }),
    ).toBeVisible();
    await expect(page.getByTestId('manga-101').getByLabel('1 unread chapters')).toBeVisible();
    state.delayLibrary = 0;
    await page.getByRole('tab', { name: 'Journeys', exact: true }).click();
    await page.getByRole('button', { name: 'Library filters', exact: true }).click();
    await expect(page.getByRole('slider', { name: 'Library cover size' })).toHaveValue('220');
    await page.getByRole('button', { name: 'Done', exact: true }).click();
    await page.getByRole('button', { name: 'Select titles', exact: true }).click();
    await page.getByRole('checkbox', { name: 'Select Starlight Stories', exact: true }).check();
    await page
      .getByRole('toolbar', { name: 'Library actions' })
      .getByRole('button', { name: 'Remove from library', exact: true })
      .click();
    await expect(page.getByTestId('manga-101')).toHaveCount(0);
    expect(state.mangas.get(101)?.inLibrary).toBe(false);
  } finally {
    await app?.close();
    await removeProfile(profile);
  }
});
