import { afterEach, describe, expect, it, vi } from 'vitest';
import type { RepositoryEntry } from '@nihon/api-client';
import { refreshCatalog } from './repository-catalog';

const repository: RepositoryEntry = {
  indexUrl: 'https://example.org/index.min.json',
  name: 'Test repository',
  isLegacy: true,
  extensionListUrl: null,
  badgeLabel: '',
  contactWebsite: '',
  signingKey: '',
};

afterEach(() => vi.unstubAllGlobals());

describe('catalog initialization and repository health', () => {
  it('rebuilds the update map once, preserves failed repos, and caches recovered health after refresh', async () => {
    const inspect = vi
      .fn()
      .mockResolvedValueOnce({ valid: false, message: 'Offline' })
      .mockResolvedValue({ valid: true });
    vi.stubGlobal('window', { nihon: { repositories: { inspect } } });
    const api = { refreshExtensions: vi.fn().mockResolvedValue([]) };
    expect((await refreshCatalog(api, [repository]))[repository.indexUrl]?.valid).toBe(false);
    await refreshCatalog(api, [repository]);
    expect(api.refreshExtensions).toHaveBeenCalledTimes(1);
    expect(api.refreshExtensions).toHaveBeenLastCalledWith([repository.indexUrl]);
    await refreshCatalog(api, [repository], true);
    expect((await refreshCatalog(api, [repository]))[repository.indexUrl]?.valid).toBe(true);
    expect(api.refreshExtensions).toHaveBeenCalledTimes(2);
    expect(api.refreshExtensions).toHaveBeenLastCalledWith([]);
  });

  it('replaces an empty-profile health cache when a repository is added', async () => {
    const inspect = vi.fn().mockResolvedValue({ valid: false, message: 'Timed out' });
    vi.stubGlobal('window', { nihon: { repositories: { inspect } } });
    const api = { refreshExtensions: vi.fn().mockResolvedValue([]) };
    expect(await refreshCatalog(api, [])).toEqual({});
    await refreshCatalog(api, [repository], true);
    expect((await refreshCatalog(api, [repository]))[repository.indexUrl]?.message).toBe(
      'Timed out',
    );
    expect(inspect).toHaveBeenCalledTimes(1);
    expect(api.refreshExtensions).toHaveBeenCalledTimes(2);
  });

  it('retries initialization after a server failure and keeps independent repository errors', async () => {
    const second = { ...repository, indexUrl: 'https://other.example.org/index.pb' };
    const inspect = vi
      .fn()
      .mockImplementation((url: string) =>
        url === repository.indexUrl
          ? Promise.reject(new Error('Network unavailable'))
          : Promise.resolve({ valid: true }),
      );
    vi.stubGlobal('window', { nihon: { repositories: { inspect } } });
    const api = {
      refreshExtensions: vi
        .fn()
        .mockRejectedValueOnce(new Error('Service stopped'))
        .mockResolvedValue([]),
    };
    await expect(refreshCatalog(api, [repository, second])).rejects.toThrow('Service stopped');
    const health = await refreshCatalog(api, [repository, second]);
    expect(health[repository.indexUrl]?.message).toBe('Network unavailable');
    expect(health[second.indexUrl]?.valid).toBe(true);
    expect(api.refreshExtensions).toHaveBeenCalledTimes(2);
  });
});
