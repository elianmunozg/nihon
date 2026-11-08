import prepare from '../e2e/global-setup';

export default async function globalSetup(): Promise<void> {
  if (process.env.CI && process.env.NIHON_RUN_INTEGRATION !== '1') return;
  await prepare();
}
