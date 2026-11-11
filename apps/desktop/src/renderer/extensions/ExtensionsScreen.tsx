import { t, useMessages } from '@nihon/ui';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { extensionStatus, filterExtensions, validateRepositoryUrl } from '@nihon/api-client';
import type {
  ExtensionAction,
  ExtensionEntry,
  ExtensionSort,
  ExtensionTab,
  NihonApi,
  RepositoryEntry,
} from '@nihon/api-client';
import { Dialog, Icon, Panel, TabBar, useFocusNavigation } from '@nihon/ui';
import { languageName, messageOf, screenApi } from './api';
import { ContextHelp, LanguageDialog, MediaIcon, Notice } from './common';
import { useExtensionPreferences } from './preferences';
import { refreshCatalog } from './repository-catalog';
import type { RepositoryHealth } from './repository-catalog';
import { useNotice } from './use-notice';
import { WindowedList } from './WindowedList';
import styles from './extensions.module.css';

const tabs = [
  { id: 'installed', label: 'Installed' },
  { id: 'available', label: 'Available' },
  { id: 'updates', label: 'Updates' },
] as const;

export function ExtensionsScreen() {
  useMessages();
  const [api, setApi] = useState<NihonApi | null>(null);
  const [catalog, setCatalog] = useState<ExtensionEntry[]>([]);
  const [repositories, setRepositories] = useState<RepositoryEntry[]>([]);
  const [health, setHealth] = useState<RepositoryHealth>({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<ExtensionTab>('installed');
  const [search, setSearch] = useState('');
  const [languages, setLanguages] = useState<string[]>([]);
  const [showNsfw, setShowNsfw] = useState(false);
  const [sort, setSort] = useState<ExtensionSort>('name');
  const [dialog, setDialog] = useState<'repositories' | 'languages' | null>(null);
  const [repositoryUrl, setRepositoryUrl] = useState('');
  const [repositoryError, setRepositoryError] = useState<string | null>(null);
  const [repositoryBusy, setRepositoryBusy] = useState<string | null>(null);
  const [busy, setBusy] = useState<Record<string, ExtensionAction>>({});
  const busyPackages = useRef(new Set<string>());
  const [bulkProgress, setBulkProgress] = useState<string | null>(null);
  const [pendingInstall, setPendingInstall] = useState<ExtensionEntry | null>(null);
  const [rememberTrust, setRememberTrust] = useState(false);
  const [focusedAction, setFocusedAction] = useState('Choose an extension action');
  const preferences = useExtensionPreferences();
  const { emit } = useFocusNavigation();
  const { notify, notice, dismiss } = useNotice();

  const load = useCallback(async (force = false) => {
    try {
      const client = await screenApi();
      const [entries, stores] = await Promise.all([
        client.listExtensionCatalog(force),
        client.listExtensionRepositories(),
      ]);
      setError(null);
      setApi(client);
      setCatalog(entries);
      setRepositories(stores.nodes);
      setLoading(false);
      setRefreshing(true);
      setHealth(await refreshCatalog(client, stores.nodes, force));
      setCatalog(await client.listExtensionCatalog());
    } catch (cause) {
      setError(messageOf(cause));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  const refresh = async (client = api, stores = repositories) => {
    if (!client) return;
    setRefreshing(true);
    setError(null);
    try {
      const checks = await refreshCatalog(client, stores, true);
      setHealth(checks);
      setCatalog(await client.listExtensionCatalog());
    } catch (cause) {
      setError(messageOf(cause));
      notify(messageOf(cause), 'error');
    } finally {
      setRefreshing(false);
    }
  };

  const availableLanguages = useMemo(
    () =>
      [...new Set(catalog.map((entry) => entry.lang))].sort((a, b) =>
        languageName(a).localeCompare(languageName(b)),
      ),
    [catalog],
  );
  const filtered = useMemo(
    () =>
      filterExtensions(catalog, {
        tab,
        search,
        languages,
        showNsfw,
        sort,
        recentUpdates: preferences.recentUpdates,
      }),
    [catalog, tab, search, languages, showNsfw, sort, preferences.recentUpdates],
  );
  const failedRepositories = repositories.filter(
    (repository) => health[repository.indexUrl]?.valid === false,
  );
  const failedFor = (entry: ExtensionEntry) =>
    Boolean(entry.storeIndexUrl && health[entry.storeIndexUrl]?.valid === false);
  const updates = catalog.filter(
    (entry) => entry.isInstalled && entry.hasUpdate && !entry.isObsolete && !failedFor(entry),
  );

  async function runAction(
    entry: ExtensionEntry,
    action: ExtensionAction,
    quiet = false,
  ): Promise<boolean> {
    if (!api || busyPackages.current.has(entry.pkgName)) return false;
    busyPackages.current.add(entry.pkgName);
    setBusy((value) => ({ ...value, [entry.pkgName]: action }));
    try {
      await api.updateExtension(entry.pkgName, action);
      setCatalog(await api.listExtensionCatalog());
      if (action !== 'uninstall') preferences.recordUpdate(entry.pkgName);
      if (!quiet)
        notify(
          t('{{value1}} {{value2}}.', {
            value1: entry.name,
            value2:
              action === 'install' ? 'installed' : action === 'update' ? 'updated' : 'uninstalled',
          }),
          'success',
          action === 'install' ? 'addToLibrary' : 'success',
        );
      return true;
    } catch (cause) {
      notify(
        t('{{value1}}: {{value2}}', { value1: entry.name, value2: messageOf(cause) }),
        'error',
      );
      if (quiet)
        setError((previous) =>
          [previous, `${entry.name}: ${messageOf(cause)}`].filter(Boolean).join('\n'),
        );
      // Reconcile an "already installed" or partially completed server action.
      try {
        setCatalog(await api.listExtensionCatalog(true));
      } catch {
        /* Keep the last known list and show the original error. */
      }
      return false;
    } finally {
      busyPackages.current.delete(entry.pkgName);
      setBusy((value) => {
        const next = { ...value };
        delete next[entry.pkgName];
        return next;
      });
    }
  }

  function requestAction(entry: ExtensionEntry, action: ExtensionAction) {
    if (action === 'install' && !preferences.trustAcknowledged) {
      setRememberTrust(false);
      setPendingInstall(entry);
    } else void runAction(entry, action);
  }

  async function updateAll() {
    const candidates = [...updates];
    let completed = 0;
    for (const [index, entry] of candidates.entries()) {
      setBulkProgress(`Updating ${index + 1} of ${candidates.length}…`);
      if (await runAction(entry, 'update', true)) completed += 1;
    }
    setBulkProgress(null);
    notify(
      t('{{value1}} of {{value2}} extensions updated.', {
        value1: completed,
        value2: candidates.length,
      }),
      completed === candidates.length ? 'success' : 'error',
    );
  }

  async function addRepository(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!api || repositoryBusy) return;
    setRepositoryError(null);
    setRepositoryBusy('add');
    try {
      const url = validateRepositoryUrl(repositoryUrl);
      if (repositories.some((repository) => repository.indexUrl === url))
        throw new Error('This repository is already added.');
      const result = await window.nihon.repositories.inspect(url);
      if (!result.valid)
        throw new Error(result.message ?? 'This URL does not contain a valid repository index.');
      const added = await api.addExtensionRepository(url);
      const stores = (await api.listExtensionRepositories()).nodes;
      setRepositories(stores);
      setRepositoryUrl('');
      setTab('available');
      await refresh(api, stores);
      notify(t('Repository added: {{value1}}.', { value1: added.name || added.indexUrl }));
    } catch (cause) {
      setRepositoryError(messageOf(cause));
      notify(messageOf(cause), 'error');
    } finally {
      setRepositoryBusy(null);
    }
  }

  async function removeRepository(repository: RepositoryEntry) {
    if (!api || repositoryBusy) return;
    setRepositoryBusy(repository.indexUrl);
    setRepositoryError(null);
    try {
      await api.removeExtensionRepository(repository.indexUrl);
      const stores = (await api.listExtensionRepositories()).nodes;
      setRepositories(stores);
      await refresh(api, stores);
      notify(
        t('Repository removed: {{value1}}.', { value1: repository.name || repository.indexUrl }),
      );
    } catch (cause) {
      setRepositoryError(messageOf(cause));
      notify(messageOf(cause), 'error');
    } finally {
      setRepositoryBusy(null);
    }
  }

  function extensionCard(entry: ExtensionEntry) {
    const status = extensionStatus(entry);
    const action: ExtensionAction = entry.isInstalled
      ? entry.hasUpdate && !entry.isObsolete
        ? 'update'
        : 'uninstall'
      : 'install';
    const label = t(action[0]?.toUpperCase() + action.slice(1));
    const pending = busy[entry.pkgName];
    const blocked = action !== 'uninstall' && (entry.isObsolete || failedFor(entry));
    return (
      <div
        data-testid={`extension-${entry.pkgName}`}
        aria-busy={Boolean(pending)}
        style={{ height: '100%' }}
      >
        <Panel className={styles.card} label={entry.name}>
          <MediaIcon api={api} path={entry.iconUrl} name={entry.name} />
          <div className={styles.info}>
            <h2>{entry.name}</h2>
            <div className={styles.meta}>
              <span>{languageName(entry.lang)}</span>
              <span>v{entry.versionName}</span>
              <span
                className={`${styles.badge} ${status === 'update available' ? styles.gold : status === 'obsolete' ? styles.warning : ''}`}
              >
                {t(status)}
              </span>
              {entry.contentWarning !== 'SAFE' ? (
                <span className={`${styles.badge} ${styles.warning}`}>
                  {t('NSFW')}
                  {entry.contentWarning === 'MIXED' ? t(' · mixed') : ''}
                </span>
              ) : null}
            </div>
            {failedFor(entry) ? (
              <p className={styles.subtle}>
                {t('Repository unavailable. Refresh before installing or updating.')}
              </p>
            ) : null}
          </div>
          <div className={styles.cardActions}>
            <button
              type="button"
              className={`${styles.button} ${action === 'uninstall' ? '' : styles.primary}`}
              aria-label={t('{{value1}} {{value2}}', { value1: label, value2: entry.name })}
              disabled={Boolean(pending) || blocked || Boolean(bulkProgress) || refreshing}
              onFocus={() => setFocusedAction(`${label} ${entry.name}`)}
              onClick={() => requestAction(entry, action)}
            >
              {pending
                ? t('{{value1}}…', {
                    value1: t(
                      pending === 'install'
                        ? 'Installing'
                        : pending === 'update'
                          ? 'Updating'
                          : 'Uninstalling',
                    ),
                  })
                : label}
            </button>
            {action === 'update' ? (
              <button
                type="button"
                className={styles.button}
                aria-label={t('Uninstall {{value1}}', { value1: entry.name })}
                disabled={Boolean(pending) || Boolean(bulkProgress) || refreshing}
                onFocus={() => setFocusedAction(`Uninstall ${entry.name}`)}
                onClick={() => requestAction(entry, 'uninstall')}
              >
                {t('Uninstall')}
              </button>
            ) : null}
          </div>
        </Panel>
      </div>
    );
  }

  return (
    <div
      className={styles.screen}
      aria-label={t('Extensions screen')}
      onFocusCapture={(event) => {
        const control = event.target.closest('button,input,select');
        const label =
          control?.getAttribute('aria-label') ||
          (control instanceof HTMLInputElement
            ? control.closest('label')?.textContent
            : control?.textContent);
        if (label?.trim()) setFocusedAction(label.trim());
      }}
    >
      <div className={styles.toolbar}>
        <TabBar tabs={tabs} value={tab} onChange={setTab} label={t('Extension tabs')} />
        <div className={styles.actions}>
          <button
            type="button"
            className={styles.button}
            onClick={() => setDialog('repositories')}
            onFocus={() => setFocusedAction('Manage repositories')}
          >
            {t('Manage repositories')}
          </button>
          <button
            type="button"
            className={styles.button}
            disabled={
              !api ||
              refreshing ||
              loading ||
              Boolean(repositoryBusy) ||
              Boolean(bulkProgress) ||
              Boolean(Object.keys(busy).length)
            }
            onClick={() => void refresh()}
            onFocus={() => setFocusedAction('Refresh extension repositories')}
          >
            {refreshing ? t('Refreshing…') : t('Refresh')}
          </button>
        </div>
      </div>
      <div className={styles.filters}>
        <input
          className={styles.search}
          type="search"
          aria-label={t('Extensions search')}
          placeholder={t('Search extensions…')}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <button type="button" className={styles.button} onClick={() => setDialog('languages')}>
          {t('Languages')}
          {languages.length ? t(' ({{value1}})', { value1: languages.length }) : ''}
        </button>
        <label className={styles.checkbox}>
          <input
            type="checkbox"
            checked={showNsfw}
            onChange={(event) => setShowNsfw(event.target.checked)}
          />
          {t('Show NSFW')}
        </label>
        <select
          className={styles.select}
          aria-label={t('Sort extensions')}
          value={sort}
          onChange={(event) => setSort(event.target.value as ExtensionSort)}
        >
          <option value="name">{t('Name')}</option>
          <option value="language">{t('Language')}</option>
          <option value="recent">{t('Recently updated')}</option>
        </select>
      </div>
      {sort === 'recent' ? (
        <p className={styles.subtle}>
          {t(
            'Recent order uses successful installs and updates on this device. The server provides no release dates.',
          )}
        </p>
      ) : null}
      {error ? (
        <div className={styles.error} role="alert">
          {error}{' '}
          <button
            type="button"
            className={styles.button}
            onClick={() => {
              setLoading(true);
              setError(null);
              void load(true);
            }}
          >
            {t('Retry')}
          </button>
        </div>
      ) : null}
      {failedRepositories.length ? (
        <div className={styles.error} role="status">
          <strong>{t('Some repositories are unavailable.')}</strong>
          {failedRepositories.map((repository) => (
            <div key={repository.indexUrl}>
              {repository.name || repository.indexUrl}:{' '}
              {health[repository.indexUrl]?.message ?? 'Repository request failed.'}
            </div>
          ))}
          <span>
            {t('Last known entries remain visible. Other repositories can still be used.')}
          </span>
        </div>
      ) : null}
      {tab === 'updates' && updates.length ? (
        <div className={styles.toolbar}>
          <p className={styles.note}>
            {updates.length} {t('updates ready')}
          </p>
          <button
            type="button"
            className={`${styles.button} ${styles.primary}`}
            disabled={Boolean(bulkProgress) || refreshing || Boolean(Object.keys(busy).length)}
            onClick={() => void updateAll()}
          >
            {bulkProgress ?? 'Update all'}
          </button>
        </div>
      ) : null}
      {loading ? (
        <Panel className={styles.empty}>
          <Icon name="extensions" size={35} />
          <p role="status">{t('Loading extensions…')}</p>
        </Panel>
      ) : !repositories.length &&
        (tab === 'available' || !catalog.some((entry) => entry.isInstalled)) ? (
        <Panel className={styles.empty}>
          <Icon name="extensions" size={38} />
          <h2>{t('Your sources start here')}</h2>
          <p className={styles.note}>{t('Add a repository URL to see extensions')}</p>
          <button
            type="button"
            className={`${styles.button} ${styles.primary}`}
            onClick={() => setDialog('repositories')}
          >
            {t('Add a repository')}
          </button>
        </Panel>
      ) : filtered.length ? (
        <>
          <p className={styles.subtle} role="status">
            {filtered.length} {filtered.length === 1 ? t('extension') : t('extensions')}
            {refreshing ? t(' · Refreshing repository lists…') : ''}
          </p>
          <WindowedList
            items={filtered}
            label={t('Extensions')}
            itemKey={(entry) => entry.pkgName}
            render={extensionCard}
          />
        </>
      ) : (
        <Panel className={styles.empty}>
          <h2>
            {tab === 'updates'
              ? t('You’re up to date')
              : tab === 'installed'
                ? t('No installed extensions')
                : t('No matching extensions')}
          </h2>
          <p className={styles.note}>
            {tab === 'installed'
              ? t('Open Available to install an extension from a repository you trust.')
              : t('Try another language, search, or NSFW filter.')}
          </p>
          {tab === 'installed' ? (
            <button type="button" className={styles.button} onClick={() => setTab('available')}>
              {t('View available extensions')}
            </button>
          ) : null}
        </Panel>
      )}
      <ContextHelp action={focusedAction} />
      <LanguageDialog
        open={dialog === 'languages'}
        languages={availableLanguages}
        selected={languages}
        onChange={setLanguages}
        onClose={() => setDialog(null)}
      />
      <Dialog
        open={dialog === 'repositories'}
        title={t('Extension repositories')}
        onClose={() => setDialog(null)}
        footer={
          <button type="button" className={styles.button} onClick={() => setDialog(null)}>
            {t('Done')}
          </button>
        }
      >
        <p className={styles.note}>
          {t('Add a repository index from a provider you trust. Nihon ships with no repositories.')}
        </p>
        {!repositories.length ? (
          <p className={styles.status}>{t('Add a repository URL to see extensions')}</p>
        ) : (
          <div className={styles.repoList}>
            {repositories.map((repository) => (
              <div className={styles.repo} key={repository.indexUrl}>
                <div>
                  <strong>{repository.name || 'Extension repository'}</strong>
                  <p>{repository.indexUrl}</p>
                  {health[repository.indexUrl]?.valid === false ? (
                    <p role="status">
                      {health[repository.indexUrl]?.message ?? 'Repository unavailable.'}
                    </p>
                  ) : null}
                </div>
                <button
                  type="button"
                  className={`${styles.button} ${styles.danger}`}
                  disabled={
                    Boolean(repositoryBusy) ||
                    refreshing ||
                    Boolean(Object.keys(busy).length) ||
                    Boolean(bulkProgress)
                  }
                  aria-label={t('Remove repository {{value1}}', {
                    value1: repository.name || repository.indexUrl,
                  })}
                  onClick={() => void removeRepository(repository)}
                >
                  {repositoryBusy === repository.indexUrl ? t('Removing…') : t('Remove')}
                </button>
              </div>
            ))}
          </div>
        )}
        <form
          noValidate
          className={styles.repoForm}
          onSubmit={(event) => void addRepository(event)}
        >
          <label>
            {t('Repository URL')}
            <input
              type="url"
              className={styles.search}
              value={repositoryUrl}
              onChange={(event) => setRepositoryUrl(event.target.value)}
              placeholder="https://example.org/index.min.json"
              autoComplete="off"
            />
          </label>
          <button
            type="submit"
            className={`${styles.button} ${styles.primary}`}
            disabled={
              !api ||
              Boolean(repositoryBusy) ||
              refreshing ||
              Boolean(Object.keys(busy).length) ||
              Boolean(bulkProgress)
            }
          >
            {repositoryBusy === 'add' ? t('Validating…') : t('Add repository')}
          </button>
        </form>
        {repositoryError ? (
          <p className={styles.error} role="alert">
            {repositoryError}
          </p>
        ) : null}
        <p className={styles.subtle}>
          {t(
            'JSON and protobuf indexes are checked for reachability and structure before they are added.',
          )}
        </p>
      </Dialog>
      <Dialog
        open={Boolean(pendingInstall)}
        title={t('Trust this extension?')}
        onClose={() => setPendingInstall(null)}
        footer={
          <>
            <button
              type="button"
              data-no-confirm-sound
              className={styles.button}
              onClick={() => {
                emit('cancel');
                setPendingInstall(null);
              }}
            >
              {t('Cancel')}
            </button>
            <button
              type="button"
              className={`${styles.button} ${styles.primary}`}
              onClick={() => {
                const entry = pendingInstall;
                setPendingInstall(null);
                if (rememberTrust) preferences.setTrustAcknowledged(true);
                if (entry) void runAction(entry, 'install');
              }}
            >
              {t('Install extension')}
            </button>
          </>
        }
      >
        <p className={styles.note}>
          <strong>{pendingInstall?.name}</strong>{' '}
          {t(
            'is third-party code run by the local reading service. Only install extensions from repositories you trust.',
          )}
        </p>
        <label className={styles.checkbox}>
          <input
            type="checkbox"
            checked={rememberTrust}
            onChange={(event) => setRememberTrust(event.target.checked)}
          />
          {t('Don’t show this again')}
        </label>
      </Dialog>
      <Notice notice={notice} dismiss={dismiss} />
    </div>
  );
}
