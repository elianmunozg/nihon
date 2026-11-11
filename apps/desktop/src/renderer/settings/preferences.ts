import { create } from 'zustand';
import { setLanguage } from '@nihon/ui';
import { DEFAULT_APP_SETTINGS } from '../../shared/app-settings';
import type { AppSettings, AppSettingsPatch } from '../../shared/app-settings';
interface State {
  value: AppSettings;
  loaded: boolean;
  error: string | null;
}
export const useAppSettings = create<State>(() => ({
  value: DEFAULT_APP_SETTINGS,
  loaded: false,
  error: null,
}));
export async function loadAppSettings(): Promise<void> {
  try {
    const value = await window.nihon.app.getSettings();
    await setLanguage(value.language);
    useAppSettings.setState({ value, loaded: true, error: null });
  } catch (error) {
    useAppSettings.setState({
      loaded: true,
      error: error instanceof Error ? error.message : String(error),
    });
  }
}
let saveRevision = 0;
export async function saveAppSettings(patch: AppSettingsPatch): Promise<void> {
  const revision = ++saveRevision,
    previous = useAppSettings.getState().value;
  // Keep native controls responsive while the atomic main-process write finishes.
  useAppSettings.setState({ value: { ...previous, ...patch }, error: null });
  try {
    const value = await window.nihon.app.setSettings(patch);
    if (revision === saveRevision) {
      await setLanguage(value.language);
      if (revision === saveRevision) useAppSettings.setState({ value, error: null });
    }
  } catch (error) {
    if (revision === saveRevision) {
      useAppSettings.setState({ value: previous });
      await setLanguage(previous.language);
    }
    throw error;
  }
}
