import type { NihonApi, RepositoryEntry } from '@nihon/api-client';
import { messageOf } from './api';

export type RepositoryHealth = Record<string, { valid: boolean; message?: string }>;
type CatalogClient = Pick<NihonApi, 'refreshExtensions'>;
const initialized = new WeakMap<
  CatalogClient,
  { signature: string; promise: Promise<RepositoryHealth> }
>();

export async function inspectRepositories(
  repositories: readonly RepositoryEntry[],
): Promise<RepositoryHealth> {
  const results = await Promise.allSettled(
    repositories.map((repository) => window.nihon.repositories.inspect(repository.indexUrl)),
  );
  return Object.fromEntries(
    repositories.map((repository, index) => {
      const result = results[index];
      return [
        repository.indexUrl,
        result?.status === 'fulfilled'
          ? result.value
          : {
              valid: false,
              message:
                result?.status === 'rejected'
                  ? messageOf(result.reason)
                  : 'Repository check failed.',
            },
      ];
    }),
  );
}

/** A persisted catalog alone does not rebuild Suwayomi's in-memory update map. */
export function refreshCatalog(
  api: CatalogClient,
  repositories: readonly RepositoryEntry[],
  force = false,
): Promise<RepositoryHealth> {
  const signature = JSON.stringify(repositories.map((repository) => repository.indexUrl).sort());
  const existing = initialized.get(api);
  if (!force && existing?.signature === signature) return existing.promise;
  const promise = (async () => {
    const health = await inspectRepositories(repositories);
    await api.refreshExtensions(Object.keys(health).filter((url) => !health[url]?.valid));
    return health;
  })();
  initialized.set(api, { signature, promise });
  void promise.catch(() => {
    if (initialized.get(api)?.promise === promise) initialized.delete(api);
  });
  return promise;
}
