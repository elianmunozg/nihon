import { afterEach, expect, it } from 'vitest';
import { messages, setLanguage, t } from './i18n';
afterEach(async () => {
  await setLanguage('en');
});
it('uses English fallback and switches language without restarting', async () => {
  messages.addResource('en', 'translation', 'Fallback fixture', 'English fallback');
  messages.addResource('es', 'translation', 'Language fixture', 'Idioma');
  await setLanguage('es');
  expect(t('Language fixture')).toBe('Idioma');
  expect(t('Fallback fixture')).toBe('English fallback');
  expect(document.documentElement.lang).toBe('es');
  expect(t('Unknown fixture')).toBe('Unknown fixture');
});
