export const STARTUP_SCREENS = [
  'library',
  'browse',
  'updates',
  'history',
  'downloads',
  'extensions',
  'settings',
] as const;
export interface AppSettings {
  version: 1;
  startupScreen: (typeof STARTUP_SCREENS)[number];
  confirmOnExit: boolean;
  onboardingComplete: boolean;
  language: 'en' | 'es';
  portOverride: number | null;
  dataDirectory: string | null;
  defaultCategory: number | null;
  unreadBadge: 'count' | 'dot' | 'hidden';
  reducedMotion: boolean;
  accent: 'cyan' | 'blue' | 'gold' | 'violet';
}
export const DEFAULT_APP_SETTINGS: AppSettings = {
  version: 1,
  startupScreen: 'library',
  confirmOnExit: false,
  onboardingComplete: false,
  language: 'en',
  portOverride: null,
  dataDirectory: null,
  defaultCategory: null,
  unreadBadge: 'count',
  reducedMotion: false,
  accent: 'cyan',
};
export type AppSettingsPatch = Partial<Omit<AppSettings, 'version' | 'dataDirectory'>>;
export function parseAppSettings(input: unknown): AppSettings {
  const value = (
    input && typeof input === 'object' && !Array.isArray(input) ? input : {}
  ) as Partial<AppSettings>;
  return {
    version: 1,
    startupScreen: STARTUP_SCREENS.includes(value.startupScreen!)
      ? value.startupScreen!
      : 'library',
    confirmOnExit: value.confirmOnExit === true,
    onboardingComplete: value.onboardingComplete === true,
    language: value.language === 'es' ? 'es' : 'en',
    portOverride:
      typeof value.portOverride === 'number' &&
      Number.isInteger(value.portOverride) &&
      value.portOverride >= 1024 &&
      value.portOverride <= 65535
        ? value.portOverride
        : null,
    dataDirectory:
      typeof value.dataDirectory === 'string' && value.dataDirectory.length < 4096
        ? value.dataDirectory
        : null,
    defaultCategory:
      typeof value.defaultCategory === 'number' &&
      Number.isSafeInteger(value.defaultCategory) &&
      value.defaultCategory >= 0
        ? value.defaultCategory
        : null,
    unreadBadge: ['count', 'dot', 'hidden'].includes(value.unreadBadge!)
      ? value.unreadBadge!
      : 'count',
    reducedMotion: value.reducedMotion === true,
    accent: ['cyan', 'blue', 'gold', 'violet'].includes(value.accent!) ? value.accent! : 'cyan',
  };
}
export function validateSettingsPatch(input: unknown): AppSettingsPatch {
  if (!input || typeof input !== 'object' || Array.isArray(input))
    throw new Error('Invalid app settings.');
  const value = input as Record<string, unknown>;
  const allowed = Object.keys(DEFAULT_APP_SETTINGS).filter(
    (key) => !['version', 'dataDirectory'].includes(key),
  );
  if (Object.keys(value).some((key) => !allowed.includes(key)))
    throw new Error('Unknown app setting.');
  const parsed = parseAppSettings({ ...DEFAULT_APP_SETTINGS, ...value });
  for (const [key, actual] of Object.entries(value))
    if (parsed[key as keyof AppSettings] !== actual) throw new Error(`Invalid setting: ${key}`);
  return value as AppSettingsPatch;
}
