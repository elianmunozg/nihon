import { Component, useState } from 'react';
import type { ErrorInfo, ReactNode } from 'react';
import { FocusProvider, Icon, Panel, t, useMessages } from '@nihon/ui';
import { RuntimeSettings } from './settings/RuntimeSettings';
import styles from './settings/settings.module.css';
function Recovery({ error, retry }: { error: Error; retry(): void }) {
  useMessages();
  const [message, setMessage] = useState('');
  async function copy() {
    try {
      await window.nihon.app.copyDiagnostics();
      setMessage(t('Diagnostics copied'));
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : String(cause));
    }
  }
  return (
    <FocusProvider>
      <RuntimeSettings>
        <main style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 40 }}>
          <Panel className={styles.section} label={t('Application recovery')}>
            <Icon name="star" size={42} />
            <h1>{t('Something went wrong')}</h1>
            <p>
              {t(
                'Your local library remains on this device. Try opening the interface again, or copy diagnostics for troubleshooting.',
              )}
            </p>
            <pre
              tabIndex={0}
              style={{ whiteSpace: 'pre-wrap', maxWidth: '70vw', overflowWrap: 'anywhere' }}
            >
              {error.message}
            </pre>
            <div className={styles.actions}>
              <button type="button" onClick={retry}>
                {t('Try again')}
              </button>
              <button type="button" onClick={() => void copy()}>
                {t('Copy diagnostics')}
              </button>
              <button type="button" onClick={() => void window.nihon.app.restart()}>
                {t('Restart Nihon')}
              </button>
            </div>
            {message ? <p role="status">{message}</p> : null}
          </Panel>
        </main>
      </RuntimeSettings>
    </FocusProvider>
  );
}
export class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  override state: { error: Error | null } = { error: null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  override componentDidCatch(error: Error, info: ErrorInfo) {
    void window.nihon?.app
      .reportError?.(`${error.stack ?? error.message}\n${info.componentStack ?? ''}`.slice(0, 8192))
      ?.catch(() => {});
  }
  override render() {
    return this.state.error ? (
      <Recovery error={this.state.error} retry={() => window.location.reload()} />
    ) : (
      this.props.children
    );
  }
}
