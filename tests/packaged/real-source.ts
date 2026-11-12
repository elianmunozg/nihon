import { expect } from '@playwright/test';
import type { Page } from '@playwright/test';
import { createNihonApi } from '../../packages/api-client/src/client';

/** Opt-in local check. This user-supplied URL is never configured in the app or CI. */
export async function realSourceCheck(page: Page): Promise<void> {
  const menu = (name: string) =>
    page
      .getByRole('navigation', { name: 'Main menu' })
      .getByRole('button', { name, exact: true })
      .click();
  await menu('Extensions');
  await page.getByRole('button', { name: 'Manage repositories', exact: true }).click();
  const repositories = page.getByRole('dialog', { name: 'Extension repositories' });
  await repositories
    .getByLabel('Repository URL', { exact: true })
    .fill('https://raw.githubusercontent.com/keiyoushi/extensions/repo/index.min.json');
  await repositories.getByRole('button', { name: 'Add repository', exact: true }).click();
  await expect(repositories.getByText(/keiyoushi/).first()).toBeVisible({ timeout: 120_000 });
  await page.keyboard.press('Escape');
  await page.getByRole('tab', { name: 'Available', exact: true }).click();
  await page.getByRole('searchbox', { name: 'Extensions search', exact: true }).fill('xkcd');
  const install = page.getByRole('button', { name: /^Install xkcd$/i });
  await expect(install.first()).toBeVisible({ timeout: 180_000 });
  await install.first().click();
  const trust = page.getByRole('dialog', { name: 'Trust this extension?' });
  await trust.getByRole('button', { name: 'Install extension', exact: true }).click();
  await page.getByRole('tab', { name: 'Installed', exact: true }).click();
  await expect(page.getByRole('button', { name: /^Uninstall xkcd$/i }).first()).toBeVisible({
    timeout: 120_000,
  });
  await menu('Browse');
  const api = await createNihonApi({
    getStatus: () => page.evaluate(() => window.nihon.suwayomi.getStatus()),
  });
  const sources = await api.listSourcesDetailed(true);
  console.info(
    '[real-source]',
    sources.map((source) => ({
      name: source.displayName,
      language: source.lang,
      warning: source.contentWarning,
    })),
  );
  const source = sources.find((value) => /xkcd/i.test(value.extension.name) && value.lang === 'en');
  expect(source, 'Installed xkcd extension should expose an English source.').toBeDefined();
  await page.getByRole('button', { name: 'Refresh sources', exact: true }).click();
  await page.getByRole('searchbox', { name: 'Sources search', exact: true }).fill('xkcd');
  await page
    .getByTestId(`source-${source!.id}`)
    .getByRole('button', { name: /^Browse / })
    .click();
  const cover = page.locator('[data-testid^="manga-"]').first();
  await expect(cover).toBeVisible({ timeout: 120_000 });
  await cover.getByRole('button', { name: /^Open / }).click();
  await expect(page.getByRole('button', { name: 'Add to library', exact: true })).toBeVisible({
    timeout: 120_000,
  });
  await page.getByRole('button', { name: 'Add to library', exact: true }).click();
  const picker = page.getByRole('dialog', { name: /^Add .* to library$/ });
  await picker.getByRole('textbox', { name: 'New category name' }).fill('Release check');
  await picker.getByRole('button', { name: 'Create category', exact: true }).click();
  await picker.getByRole('button', { name: 'Save categories', exact: true }).click();
  await page.getByRole('button', { name: 'Start reading', exact: true }).click();
  await expect(page.locator('[data-page-ready="1"]').first()).toBeVisible({ timeout: 120_000 });
  const back = page.getByRole('button', { name: 'Back to manga', exact: true });
  if (!(await back.isVisible())) await page.keyboard.press('Escape');
  if (await back.isVisible()) await back.click();
  await expect(
    page.getByRole('button', { name: 'Remove from library', exact: true }),
  ).toBeVisible();
}
