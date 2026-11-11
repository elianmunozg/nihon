import { createInstance } from 'i18next';
import { initReactI18next, useTranslation } from 'react-i18next';
import en from './locales/en.json';
export const messages = createInstance();
void messages.use(initReactI18next).init({
  lng: 'en',
  fallbackLng: 'en',
  resources: { en: { translation: en } },
  keySeparator: false,
  nsSeparator: false,
  interpolation: { escapeValue: false },
  initAsync: false,
  react: { useSuspense: false },
});
export function t(key: string, values?: Record<string, string | number>): string {
  return String(messages.t(key, { defaultValue: key, ...values }));
}
export function useMessages() {
  useTranslation('translation', { i18n: messages });
  return { t };
}
let languageRequest = 0;
let spanish: Promise<void> | undefined;
export async function setLanguage(language: 'en' | 'es'): Promise<void> {
  const request = ++languageRequest;
  if (language === 'es' && !messages.hasResourceBundle('es', 'translation')) {
    spanish ??= import('./locales/es.json')
      .then((module) => {
        messages.addResourceBundle('es', 'translation', module.default, true, true);
      })
      .catch((error) => {
        spanish = undefined;
        throw error;
      });
    await spanish;
  }
  if (request !== languageRequest) return;
  await messages.changeLanguage(language);
  document.documentElement.lang = language;
}
