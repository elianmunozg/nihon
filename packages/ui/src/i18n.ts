import { createInstance } from 'i18next';
import { initReactI18next, useTranslation } from 'react-i18next';
import en from './locales/en.json';
import es from './locales/es.json';
export const messages = createInstance();
void messages.use(initReactI18next).init({
  lng: 'en',
  fallbackLng: 'en',
  resources: { en: { translation: en }, es: { translation: es } },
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
export async function setLanguage(language: 'en' | 'es'): Promise<void> {
  await messages.changeLanguage(language);
  document.documentElement.lang = language;
}
