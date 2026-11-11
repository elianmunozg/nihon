import { useSyncExternalStore } from 'react';
import { MangaApi, parseLibrarySnapshot } from '@nihon/api-client';
import type { LibrarySnapshot } from '@nihon/api-client';
import { screenApi } from '../extensions/api';

let snapshot: LibrarySnapshot | null = null;
let hydrated: Promise<void> | undefined;
let revision = 0;
const listeners = new Set<() => void>();
export function clearLibrarySnapshot(): void {
  snapshot = null;
  hydrated = undefined;
  revision += 1;
  for (const listener of listeners) listener();
}
function publish(value: LibrarySnapshot) {
  snapshot = value;
  revision += 1;
  for (const listener of listeners) listener();
}
export function useLibrarySnapshot() {
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => revision,
  );
  return snapshot;
}
export function hydrateLibrary(): Promise<void> {
  if (!hydrated)
    hydrated = window.nihon.library
      .load()
      .then((value) => {
        const cached = parseLibrarySnapshot(value);
        if (cached && !snapshot) publish(cached);
      })
      .catch(() => {});
  return hydrated;
}
export async function reloadLibrary(signal?: AbortSignal): Promise<LibrarySnapshot> {
  const base = await screenApi();
  const api = new MangaApi(base);
  const [mangas, categories] = await Promise.all([
    api.library(signal),
    base.listCategories(signal),
  ]);
  signal?.throwIfAborted();
  const result: LibrarySnapshot = { version: 1, mangas, categories: categories.nodes };
  publish(result);
  await window.nihon.library.save(result);
  return result;
}
export async function catalogApi(): Promise<MangaApi> {
  return new MangaApi(await screenApi());
}
