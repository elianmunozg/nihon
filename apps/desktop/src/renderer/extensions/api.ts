import { createNihonApi } from '@nihon/api-client';
import { messages } from '@nihon/ui';
import type { NihonApi } from '@nihon/api-client';

let client: { endpoint: string; promise: Promise<NihonApi> } | undefined;
export async function screenApi(): Promise<NihonApi> {
  const status = await window.nihon.suwayomi.getStatus();
  if (status.state !== 'ready' || !status.endpoint)
    throw new Error('The local reading service is not ready.');
  if (client?.endpoint === status.endpoint) return client.promise;
  const next = { endpoint: status.endpoint, promise: createNihonApi(window.nihon.suwayomi) };
  client = next;
  try {
    return await next.promise;
  } catch (error) {
    if (client === next) client = undefined;
    throw error;
  }
}

export function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export function languageName(language: string): string {
  if (language === 'localsourcelang') return 'Local';
  if (language === 'all') return 'Multiple languages';
  if (language === 'none' || !language) return 'Other';
  try {
    return (
      new Intl.DisplayNames([messages.language || 'en'], { type: 'language' }).of(language) ??
      language.toUpperCase()
    );
  } catch {
    return language.toUpperCase();
  }
}
