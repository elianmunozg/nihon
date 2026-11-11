import { t, useMessages } from '@nihon/ui';
import { lazy, useEffect, useState } from 'react';
import type { CSSProperties } from 'react';
import { createNihonApi } from '@nihon/api-client';
import type { ServerSummary } from '@nihon/api-client';
import { Icon, Panel, StatusPill } from '@nihon/ui';
import type { SuwayomiStatus } from '../shared/suwayomi';
import { App } from './App';
import { useAppearance } from './store';
import styles from './DesktopRoot.module.css';
import { useAudioExperience } from './audio/experience-context';
import { ActivityRuntime, unseenUpdates, useActivity } from './activity/store';
import { loadAppSettings, useAppSettings } from './settings/preferences';
import { Onboarding } from './settings/Onboarding';
const ExtensionsScreen = lazy(() =>
  import('./extensions/ExtensionsScreen').then((module) => ({ default: module.ExtensionsScreen })),
);
const SourcesScreen = lazy(() =>
  import('./extensions/SourcesScreen').then((module) => ({ default: module.SourcesScreen })),
);
const LibraryScreen = lazy(() =>
  import('./catalog/LibraryScreen').then((module) => ({ default: module.LibraryScreen })),
);
const BrowseScreen = lazy(() =>
  import('./catalog/BrowseScreen').then((module) => ({ default: module.BrowseScreen })),
);
const UpdatesScreen = lazy(() =>
  import('./activity/ActivityScreens').then((module) => ({ default: module.UpdatesScreen })),
);
const HistoryScreen = lazy(() =>
  import('./activity/ActivityScreens').then((module) => ({ default: module.HistoryScreen })),
);
const DownloadsScreen = lazy(() =>
  import('./activity/ActivityScreens').then((module) => ({ default: module.DownloadsScreen })),
);

const stateLabels: Record<SuwayomiStatus['state'], string> = {
  downloading: 'Downloading the local service',
  extracting: 'Preparing the server files',
  starting: 'Starting your local service',
  ready: 'Local service connected',
  crashed: 'The local service needs attention',
  stopped: 'The local service is stopped',
};

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function formatBytes(bytes: number): string {
  return `${(bytes / (1024 * 1024)).toFixed(1)} MiB`;
}

function ConnectionMark({ active }: { active: boolean }) {
  useMessages();
  return (
    <div
      className={`${styles.connectionMark} ${active ? styles.markActive : ''}`}
      aria-hidden="true"
    >
      <span className={styles.orbit} />
      <span className={styles.innerOrbit} />
      <Icon name={active ? 'check' : 'star'} size={38} />
      <span className={styles.orbitStar}>◆</span>
    </div>
  );
}

function Diagnostics({ logs, error }: { logs: readonly string[]; error: string | null }) {
  useMessages();
  return (
    <section
      className={styles.diagnostics}
      aria-label={t('Service diagnostics')}
      id="service-diagnostics"
    >
      <div className={styles.diagnosticsHeading}>
        <h2>{t('Service diagnostics')}</h2>
        <span>{t('RECENT LOCAL LOGS')}</span>
      </div>
      <p>{t('These messages come from the desktop manager and its Suwayomi process.')}</p>
      {error ? <p role="alert">{error}</p> : null}
      <pre tabIndex={0} aria-label={t('Recent server logs')}>
        {logs.length
          ? logs.join('\n')
          : t('No log entries yet. Logs refresh while this panel is open.')}
      </pre>
    </section>
  );
}

function ServerFacts({ summary }: { summary: ServerSummary }) {
  useMessages();
  return (
    <>
      <div className={styles.serverIdentity}>
        <Icon name="check" size={18} />
        <div>
          <span>{t('Server version')}</span>
          <strong data-testid="server-version">
            {summary.name} {summary.version}
          </strong>
        </div>
        <StatusPill tone="gold">{t('GraphQL verified')}</StatusPill>
      </div>
      <dl className={styles.facts}>
        <div>
          <dt>{t('Installed extensions')}</dt>
          <dd data-testid="installed-extensions-count">{summary.installedExtensions}</dd>
        </div>
        <div>
          <dt>{t('Available sources')}</dt>
          <dd data-testid="sources-count">{summary.sources}</dd>
        </div>
        <div>
          <dt>{t('Library categories')}</dt>
          <dd>{summary.categories}</dd>
        </div>
        <div>
          <dt>{t('Extension repositories')}</dt>
          <dd>{summary.extensionStores.length}</dd>
        </div>
      </dl>
      {summary.extensionStores.length === 0 ? (
        <p className={styles.repositoryNote}>
          <Icon name="extensions" size={17} />
          {t(
            'No extension repositories are configured. Add one from Extensions to see available sources.',
          )}
        </p>
      ) : (
        <p className={styles.repositoryNote}>
          <Icon name="extensions" size={17} />
          {t('Repository settings were read from your dedicated Nihon server profile.')}
        </p>
      )}
    </>
  );
}

export function DesktopRoot() {
  useMessages();
  const appSettings = useAppSettings();
  useEffect(() => {
    void loadAppSettings();
  }, []);
  const activity = useActivity();
  const [status, setStatus] = useState<SuwayomiStatus | null>(null);
  const [bridgeError, setBridgeError] = useState<string | null>(null);
  const [diagnosticsOpen, setDiagnosticsOpen] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);
  const [logError, setLogError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [retrying, setRetrying] = useState(false);
  const [menuOpen, setMenuOpen] = useState(true);
  const { setScreen } = useAudioExperience();
  const [refreshIndex, setRefreshIndex] = useState(0);
  const [connection, setConnection] = useState<{
    endpoint: string;
    refreshIndex: number;
    summary?: ServerSummary;
    error?: string;
  } | null>(null);
  const { simpleMode, scale } = useAppearance();

  useEffect(() => {
    let cancelled = false;
    let eventsReceived = 0;
    let unsubscribe = () => {};
    async function connectToDesktop() {
      const bridge = window.nihon?.suwayomi;
      if (!bridge)
        throw new Error(
          'The desktop service bridge is unavailable. Launch Nihon through Electron.',
        );
      unsubscribe = bridge.onStatusChange((next) => {
        eventsReceived += 1;
        if (!cancelled) setStatus(next);
      });
      const initial = await bridge.getStatus();
      // A status event may arrive before the initial IPC reply. Never replace it with an older snapshot.
      if (!cancelled && eventsReceived === 0) setStatus(initial);
    }
    void connectToDesktop().catch((error: unknown) => {
      if (!cancelled) setBridgeError(errorMessage(error));
    });
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, []);

  const endpoint = status?.state === 'ready' ? status.endpoint : undefined;

  useEffect(() => {
    if (!endpoint) return;
    let cancelled = false;
    void createNihonApi(window.nihon.suwayomi)
      .then((api) => api.getServerSummary())
      .then((summary) => {
        if (!cancelled) setConnection({ endpoint, refreshIndex, summary });
      })
      .catch((error: unknown) => {
        if (!cancelled) setConnection({ endpoint, refreshIndex, error: errorMessage(error) });
      });
    return () => {
      cancelled = true;
    };
  }, [endpoint, refreshIndex]);

  useEffect(() => {
    if (!diagnosticsOpen) return;
    let cancelled = false;
    async function refreshLogs() {
      try {
        const recent = await window.nihon.suwayomi.getLogs();
        if (!cancelled) {
          setLogs(recent);
          setLogError(null);
        }
      } catch (error: unknown) {
        if (!cancelled) setLogError(errorMessage(error));
      }
    }
    void refreshLogs();
    const timer = window.setInterval(() => void refreshLogs(), 1000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [diagnosticsOpen]);

  const currentConnection =
    connection && connection.endpoint === endpoint && connection.refreshIndex === refreshIndex
      ? connection
      : null;
  const summary = currentConnection?.summary;
  const apiError = currentConnection?.error;
  const busy =
    status?.state === 'downloading' ||
    status?.state === 'extracting' ||
    status?.state === 'starting';
  const failed = Boolean(
    bridgeError || apiError || status?.state === 'crashed' || status?.state === 'stopped',
  );
  const ready = status?.state === 'ready' && Boolean(summary);

  async function restartService() {
    setRetrying(true);
    setActionError(null);
    setMenuOpen(false);
    setRefreshIndex((value) => value + 1);
    try {
      await window.nihon.suwayomi.restart();
    } catch (error: unknown) {
      setActionError(errorMessage(error));
    } finally {
      setRetrying(false);
    }
  }

  function retryConnection() {
    if (status?.state === 'ready' && apiError) {
      setRefreshIndex((value) => value + 1);
      setActionError(null);
    } else {
      void restartService();
    }
  }

  if (menuOpen && ready && summary && appSettings.loaded) {
    return (
      <>
        <ActivityRuntime />
        {!appSettings.value.onboardingComplete ? <Onboarding /> : null}
        <App
          onDiagnostics={() => {
            setRefreshIndex((value) => value + 1);
            setMenuOpen(false);
          }}
          serverVersion={summary.version}
          extensionsContent={<ExtensionsScreen />}
          browseContent={
            <SourcesScreen
              renderBrowse={(source, onBack) => <BrowseScreen source={source} onBack={onBack} />}
            />
          }
          libraryContent={<LibraryScreen />}
          updatesContent={<UpdatesScreen />}
          historyContent={<HistoryScreen />}
          downloadsContent={<DownloadsScreen />}
          updatesBadge={unseenUpdates(activity.updates)}
          onContextChange={setScreen}
        />
      </>
    );
  }

  return (
    <main
      className={`${styles.boot} ${simpleMode ? styles.simple : ''}`}
      style={{ zoom: scale / 100, background: 'transparent' } as CSSProperties}
      aria-label={t('Local service connection')}
    >
      <div className={styles.brand}>
        <Icon name="star" size={20} />
        <span>{t('NIHON')}</span>
      </div>
      <Panel
        className={styles.connectionCard}
        label={ready ? t('Server connection') : t('Service startup')}
      >
        <div className={styles.eyebrow}>
          {ready ? t('A CONNECTION MADE') : t('YOUR NEXT CHAPTER AWAITS')}
        </div>
        <ConnectionMark active={ready} />
        <h1>{ready ? t('Your reading service is ready.') : t('Preparing your reading space')}</h1>
        <p className={styles.introduction}>
          {ready
            ? t(
                'Suwayomi is running privately on this device. These figures come from its live GraphQL API.',
              )
            : t(
                'Nihon is preparing its own local manga service. Your collection stays in a dedicated profile on this device.',
              )}
        </p>

        {ready && summary ? (
          <ServerFacts summary={summary} />
        ) : (
          <div
            className={`${styles.startupStatus} ${failed ? styles.failed : ''}`}
            role="status"
            aria-live="polite"
          >
            <div className={styles.stateHeading}>
              <span className={styles.stateDot} />
              <strong>
                {status ? t(stateLabels[status.state]) : t('Connecting to the desktop service')}
              </strong>
              {status ? (
                <span className={styles.stateCode} data-testid="sidecar-state">
                  {status.state}
                </span>
              ) : null}
            </div>
            <p>
              {bridgeError ||
                apiError ||
                status?.error ||
                status?.message ||
                'Waiting for the desktop manager…'}
            </p>
            {status?.state === 'ready' && !apiError ? (
              <p>{t('Verifying the typed GraphQL connection…')}</p>
            ) : null}
            {status?.progress && status.state === 'downloading' ? (
              <div className={styles.download}>
                <progress
                  aria-label={t('Server download')}
                  max={status.progress.totalBytes}
                  value={status.progress.receivedBytes}
                />
                <div>
                  <span>
                    {formatBytes(status.progress.receivedBytes)} /{' '}
                    {formatBytes(status.progress.totalBytes)}
                  </span>
                  <strong>{Math.floor(status.progress.percent)}%</strong>
                </div>
              </div>
            ) : busy ? (
              <div className={styles.loadingLine} aria-hidden="true">
                <span />
              </div>
            ) : null}
          </div>
        )}

        {actionError ? (
          <p className={styles.actionError} role="alert">
            {actionError}
          </p>
        ) : null}

        <div className={styles.actions}>
          {ready ? (
            <button
              type="button"
              className={styles.primaryButton}
              onClick={() => setMenuOpen(true)}
            >
              {t('Open main menu')} <Icon name="arrow" size={17} />
            </button>
          ) : failed ? (
            <button
              type="button"
              className={styles.primaryButton}
              onClick={retryConnection}
              disabled={retrying}
            >
              {retrying ? t('Retrying…') : t('Retry')} <Icon name="updates" size={17} />
            </button>
          ) : null}
          <button
            type="button"
            className={styles.secondaryButton}
            aria-controls="service-diagnostics"
            aria-expanded={diagnosticsOpen}
            onClick={() => setDiagnosticsOpen((value) => !value)}
          >
            {diagnosticsOpen ? t('Hide diagnostics') : t('Show diagnostics')}
          </button>
          {ready ? (
            <button
              type="button"
              className={styles.textButton}
              onClick={() => void restartService()}
              disabled={retrying}
            >
              {t('Restart service')}
            </button>
          ) : null}
        </div>
        {ready ? (
          <p className={styles.previewNote}>
            {t(
              'The manga screens are previews. Source management and reading arrive in later milestones.',
            )}
          </p>
        ) : null}
        {diagnosticsOpen ? <Diagnostics logs={logs} error={logError} /> : null}
      </Panel>
      <footer className={styles.bootFooter}>
        <span className={styles.footerDiamond}>◆</span> {t('LOCAL BY DESIGN')} <span>·</span>{' '}
        {t('YOUR STORIES, YOUR SPACE')}
      </footer>
    </main>
  );
}
