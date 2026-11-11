import { access, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
/** Existing feature scenarios exercise the app after onboarding. Dedicated M8 tests cover setup. */
export async function onboardedProfile(profile: string): Promise<void> {
  const file = join(profile, 'app-settings.json');
  try {
    await access(file);
  } catch {
    await writeFile(file, JSON.stringify({ version: 1, onboardingComplete: true }), { flag: 'wx' });
  }
}
