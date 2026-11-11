import { t, useMessages } from '@nihon/ui';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import {
  filterSources,
  groupSourcesByLanguage,
  sourceEnabled,
  sourcePinned,
} from '@nihon/api-client';
import type { NihonApi, SourceEntry } from '@nihon/api-client';
import { Icon, Panel, useFocusNavigation } from '@nihon/ui';
import { useAudioExperience } from '../audio/experience-context';
import { languageName, messageOf, screenApi } from './api';
import { ContextHelp, LanguageDialog, MediaIcon, Notice } from './common';
import { useNotice } from './use-notice';
import { WindowedList } from './WindowedList';
import styles from './extensions.module.css';
import { useCatalogPreferences } from '../catalog/preferences';

type SourceRow =
  | { kind: 'heading'; key: string; label: string; count: number }
  | { kind: 'source'; source: SourceEntry };
function rowHeight(row: SourceRow) {
  return row.kind === 'heading' ? 44 : 154;
}

export function SourcesScreen({
  renderBrowse,
}: {
  renderBrowse?: (source: SourceEntry, onBack: () => void) => ReactNode;
}) {
  useMessages();
  const [api, setApi] = useState<NihonApi | null>(null);
  const [sources, setSources] = useState<SourceEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [languages, setLanguages] = useState<string[]>([]);
  const [languageDialog, setLanguageDialog] = useState(false);
  const [busy, setBusy] = useState<Record<string, 'enabled' | 'pinned'>>({});
  const pending = useRef(new Set<string>());
  const [selected, setSelected] = useState<SourceEntry | null>(null);
  const backButton = useRef<HTMLButtonElement>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  const restoreFocus = useRef(false);
  const [focusedAction, setFocusedAction] = useState('Open a source');
  const navigation = useFocusNavigation();
  const { registerBackHandler } = navigation;
  const { play } = useAudioExperience();
  const hideNsfw = useCatalogPreferences((state) => state.hideNsfw);
  const { notify, notice, dismiss } = useNotice();

  const load = useCallback(
    (force = false) =>
      screenApi()
        .then(async (client) => ({ client, entries: await client.listSourcesDetailed(force) }))
        .then(({ client, entries }) => {
          setApi(client);
          setSources(entries);
          setError(null);
        })
        .catch((cause: unknown) => setError(messageOf(cause)))
        .finally(() => setLoading(false)),
    [],
  );
  useEffect(() => {
    void load();
  }, [load]);
  useEffect(() => {
    if (selected) backButton.current?.focus();
    else if (restoreFocus.current) {
      searchInput.current?.focus();
      restoreFocus.current = false;
    }
  }, [selected]);
  useEffect(() => {
    if (!selected) return;
    return registerBackHandler(() => {
      play('menuClose');
      setSelected(null);
      return true;
    }, 0);
  }, [selected, registerBackHandler, play]);

  const availableLanguages = useMemo(
    () =>
      [...new Set(sources.map((source) => source.lang))].sort((a, b) =>
        languageName(a).localeCompare(languageName(b)),
      ),
    [sources],
  );
  const filtered = useMemo(
    () =>
      filterSources(sources, { search, languages }).filter(
        (source) => !hideNsfw || source.contentWarning === 'SAFE',
      ),
    [sources, search, languages, hideNsfw],
  );
  const rows = useMemo<SourceRow[]>(() => {
    const pinned = filtered.filter(sourcePinned);
    const result: SourceRow[] = [];
    if (pinned.length) {
      result.push({
        kind: 'heading',
        key: 'pinned',
        label: 'Pinned sources',
        count: pinned.length,
      });
      result.push(...pinned.map((source): SourceRow => ({ kind: 'source', source })));
    }
    for (const group of groupSourcesByLanguage(
      filtered.filter((source) => !sourcePinned(source)),
    )) {
      result.push({
        kind: 'heading',
        key: group.language,
        label: languageName(group.language),
        count: group.sources.length,
      });
      result.push(...group.sources.map((source): SourceRow => ({ kind: 'source', source })));
    }
    return result;
  }, [filtered]);

  async function save(source: SourceEntry, setting: 'enabled' | 'pinned', value: boolean) {
    if (!api || pending.current.has(source.id)) return;
    pending.current.add(source.id);
    setBusy((current) => ({ ...current, [source.id]: setting }));
    try {
      if (setting === 'enabled') await api.setSourceEnabled(source.id, value);
      else await api.setSourcePinned(source.id, value);
      setSources(await api.listSourcesDetailed(true));
      notify(
        t('{{value1}}: {{value2}}.', {
          value1: source.displayName,
          value2:
            setting === 'enabled'
              ? value
                ? 'enabled'
                : 'disabled'
              : value
                ? 'pinned'
                : 'unpinned',
        }),
      );
    } catch (cause) {
      notify(
        t('{{value1}}: {{value2}}', { value1: source.displayName, value2: messageOf(cause) }),
        'error',
      );
    } finally {
      pending.current.delete(source.id);
      setBusy((current) => {
        const next = { ...current };
        delete next[source.id];
        return next;
      });
    }
  }

  function renderRow(row: SourceRow) {
    if (row.kind === 'heading')
      return (
        <h2 className={styles.languageHeading}>
          {row.label}
          <span>{row.count}</span>
        </h2>
      );
    const source = row.source;
    const enabled = sourceEnabled(source);
    const pinned = sourcePinned(source);
    const saving = busy[source.id];
    return (
      <div
        data-testid={`source-${source.id}`}
        aria-busy={Boolean(saving)}
        style={{ height: '100%' }}
      >
        <Panel className={styles.card} label={source.displayName}>
          <MediaIcon api={api} path={source.iconUrl} name={source.displayName} />
          <div className={styles.info}>
            <h3>{source.displayName}</h3>
            <div className={styles.meta}>
              <span>{source.extension.name}</span>
              <span>{languageName(source.lang)}</span>
              <span className={`${styles.badge} ${enabled ? '' : styles.warning}`}>
                {enabled ? t('enabled') : t('disabled')}
              </span>
              {source.contentWarning !== 'SAFE' ? (
                <span className={`${styles.badge} ${styles.warning}`}>{t('NSFW')}</span>
              ) : null}
              {pinned ? (
                <span className={`${styles.badge} ${styles.gold}`}>{t('pinned')}</span>
              ) : null}
            </div>
            {saving ? (
              <p className={styles.subtle} role="status">
                {t('Saving source setting…')}
              </p>
            ) : null}
          </div>
          <div className={styles.cardActions}>
            <button
              type="button"
              className={`${styles.button} ${enabled ? styles.primary : ''}`}
              disabled={Boolean(saving)}
              aria-label={t('Enable {{value1}}', { value1: source.displayName })}
              role="switch"
              aria-checked={enabled}
              onClick={() => void save(source, 'enabled', !enabled)}
            >
              {enabled ? t('Enabled') : t('Disabled')}
            </button>
            <button
              type="button"
              className={styles.button}
              disabled={Boolean(saving)}
              aria-label={t('Pin {{value1}}', { value1: source.displayName })}
              aria-pressed={pinned}
              onClick={() => void save(source, 'pinned', !pinned)}
            >
              {pinned ? t('Unpin') : t('Pin')}
            </button>
            <button
              type="button"
              className={styles.button}
              disabled={!enabled || Boolean(saving)}
              aria-label={t('Browse {{value1}}', { value1: source.displayName })}
              onClick={() => {
                play('menuOpen');
                restoreFocus.current = true;
                setSelected(source);
              }}
            >
              {t('Browse')}
            </button>
          </div>
        </Panel>
      </div>
    );
  }

  return (
    <div
      className={styles.screen}
      aria-label={t('Sources screen')}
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
      {selected && renderBrowse ? (
        renderBrowse(selected, () => {
          play('menuClose');
          setSelected(null);
        })
      ) : selected ? (
        <Panel className={styles.sourceRoute} label={t('Source browse placeholder')}>
          <MediaIcon api={api} path={selected.iconUrl} name={selected.displayName} />
          <p className={styles.subtle}>{t('SOURCE / BROWSE PREVIEW')}</p>
          <h2>{selected.displayName}</h2>
          <p className={styles.note}>{t('This source is ready. Manga browsing arrives in M5.')}</p>
          <p className={styles.subtle}>
            {selected.extension.name} · {languageName(selected.lang)}
          </p>
          <button
            ref={backButton}
            type="button"
            data-no-confirm-sound
            className={`${styles.button} ${styles.primary}`}
            onClick={() => navigation.back()}
          >
            {t('Back to sources')}
          </button>
        </Panel>
      ) : (
        <>
          <div className={styles.toolbar}>
            <p className={styles.note}>
              {t('Sources from your installed extensions, grouped by language.')}
            </p>
            <button
              type="button"
              className={styles.button}
              disabled={loading || Boolean(Object.keys(busy).length)}
              onClick={() => {
                setLoading(true);
                void load(true);
              }}
            >
              {loading ? t('Refreshing…') : t('Refresh sources')}
            </button>
          </div>
          <div className={styles.filters}>
            <input
              ref={searchInput}
              className={styles.search}
              type="search"
              aria-label={t('Sources search')}
              placeholder={t('Search sources…')}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            <button type="button" className={styles.button} onClick={() => setLanguageDialog(true)}>
              {t('Languages')}
              {languages.length ? t(' ({{value1}})', { value1: languages.length }) : ''}
            </button>
            <span className={styles.subtle}>
              {sources.filter(sourceEnabled).length} {t('enabled /')} {sources.length} {t('total')}
            </span>
          </div>
          <p className={styles.subtle}>
            {t(
              'Source availability and pins are saved by the server. Disabling hides a source from Nihon browsing; its extension stays installed.',
            )}
          </p>
          {error ? (
            <div className={styles.error} role="alert">
              {error}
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
          {loading ? (
            <Panel className={styles.empty}>
              <Icon name="compass" size={35} />
              <p role="status">{t('Loading sources…')}</p>
            </Panel>
          ) : rows.length ? (
            <WindowedList
              items={rows}
              label={t('Sources')}
              rowHeight={rowHeight}
              itemKey={(row) => (row.kind === 'heading' ? `language-${row.key}` : row.source.id)}
              render={renderRow}
            />
          ) : (
            <Panel className={styles.empty}>
              <Icon name="compass" size={38} />
              <h2>{sources.length ? t('No matching sources') : t('No sources yet')}</h2>
              <p className={styles.note}>
                {sources.length
                  ? t('Try another language or search.')
                  : t('Install an extension in Extensions to make its sources available here.')}
              </p>
            </Panel>
          )}
          <LanguageDialog
            open={languageDialog}
            languages={availableLanguages}
            selected={languages}
            onChange={setLanguages}
            onClose={() => setLanguageDialog(false)}
          />
        </>
      )}
      {!selected || !renderBrowse ? (
        <ContextHelp action={selected ? 'Return to sources' : focusedAction} />
      ) : null}
      <Notice notice={notice} dismiss={dismiss} />
    </div>
  );
}
