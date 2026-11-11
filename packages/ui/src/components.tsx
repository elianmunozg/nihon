import { t, useMessages } from './i18n';
import type { CSSProperties, ReactNode } from 'react';
import styles from './ui.module.css';
import { useFocusNavigation } from './focus-context';
import { controlPrompt, useControls } from './controls';

export type IconName =
  | 'library'
  | 'compass'
  | 'updates'
  | 'history'
  | 'download'
  | 'extensions'
  | 'settings'
  | 'arrow'
  | 'star'
  | 'book'
  | 'check'
  | 'plus'
  | 'moon'
  | 'sun';

const paths: Record<IconName, ReactNode> = {
  library: (
    <>
      <path d="M4 4.5h4v15H4zM10 4.5h4v15h-4zM16 5.5l3.7-1 3.5 14.4-3.8 1z" />
      <path d="M5 8h2m4 0h2m5-1 2-.5M5 16h2m4 0h2" />
    </>
  ),
  compass: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="m16 8-2.2 5.8L8 16l2.2-5.8L16 8Z" />
      <path d="m12 2 0 2m0 16v2M2 12h2m16 0h2" />
    </>
  ),
  updates: (
    <>
      <path d="M20 10a8 8 0 0 0-14-4L3.5 8.5M4 14a8 8 0 0 0 14 4l2.5-2.5" />
      <path d="M3.5 3.5v5h5m12 12v-5h-5" />
    </>
  ),
  history: (
    <>
      <path d="M3.5 10a8.5 8.5 0 1 1 1.7 7" />
      <path d="M3.5 4.5v5h5M12 7v5l3.5 2" />
    </>
  ),
  download: (
    <>
      <path d="M12 3v12m-4-4 4 4 4-4M4 16v4h16v-4" />
    </>
  ),
  extensions: (
    <>
      <path d="M4 4h6V2.5a2.5 2.5 0 0 1 5 0V4h5v6h-1.5a2.5 2.5 0 0 0 0 5H20v5h-6v-1.5a2.5 2.5 0 0 0-5 0V20H4v-6h1.5a2.5 2.5 0 0 0 0-5H4V4Z" />
    </>
  ),
  settings: (
    <>
      <path d="m9 3-.6 2.2-2 .9-2-.7L2 9.6l1.5 1.6v2L2 14.8l2.4 4.1 2-.6 2 .9L9 21h5l.6-1.8 2-.9 2 .6 2.4-4.1-1.5-1.6v-2L21 9.6l-2.4-4.2-2 .7-2-.9L14 3H9Z" />
      <circle cx="11.5" cy="12" r="3.2" />
    </>
  ),
  arrow: (
    <>
      <path d="M4 12h15m-5-5 5 5-5 5" />
    </>
  ),
  star: (
    <>
      <path d="m12 2 2.8 7.2L22 12l-7.2 2.8L12 22l-2.8-7.2L2 12l7.2-2.8L12 2Z" />
    </>
  ),
  book: (
    <>
      <path d="M12 6C8 3.5 4 4 2 5v14c2-1 6-1.5 10 1 4-2.5 8-2 10-1V5c-2-1-6-1.5-10 1Z" />
      <path d="M12 6v14M5 8l4 1m-4 3 4 1m6-4 4-1m-4 5 4-1" />
    </>
  ),
  check: <path d="m5 12 4 4L19 6" />,
  plus: <path d="M12 4v16M4 12h16" />,
  moon: <path d="M20.5 14A8.7 8.7 0 0 1 10 3.5 8.8 8.8 0 1 0 20.5 14Z" />,
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" />
    </>
  ),
};

export function Icon({
  name,
  size = 22,
  className = '',
}: {
  name: IconName;
  size?: number;
  className?: string;
}) {
  useMessages();
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {paths[name]}
    </svg>
  );
}

export function Panel({
  children,
  className = '',
  label,
}: {
  children: ReactNode;
  className?: string | undefined;
  label?: string | undefined;
}) {
  useMessages();
  return (
    <section className={`${styles.panel} ${className}`} aria-label={label}>
      {children}
    </section>
  );
}

export function StatusPill({
  children,
  tone = 'quiet',
}: {
  children: ReactNode;
  tone?: 'quiet' | 'gold';
}) {
  useMessages();
  return (
    <span className={`${styles.status} ${tone === 'gold' ? styles.gold : ''}`}>
      <span className={styles.statusDot} />
      {children}
    </span>
  );
}

export function HelpBar() {
  useMessages();
  const { device } = useFocusNavigation();
  const controls = useControls();
  const gamepad = device === 'gamepad';
  return (
    <div
      className={styles.helpBar}
      aria-label={gamepad ? t('Gamepad controls') : t('Keyboard controls')}
      data-input-device={device}
    >
      <span>
        {gamepad ? (
          <kbd>✚</kbd>
        ) : (
          <>
            <kbd>{controlPrompt('up', false, controls)}</kbd>
            <kbd>{controlPrompt('down', false, controls)}</kbd>
          </>
        )}{' '}
        {t('Navigate')}
      </span>
      <span>
        <kbd className={gamepad ? styles.gamepadA : ''}>
          {controlPrompt('confirm', gamepad, controls)}
        </kbd>{' '}
        {t('Select')}
      </span>
      <span>
        <kbd className={gamepad ? styles.gamepadB : ''}>
          {controlPrompt('back', gamepad, controls)}
        </kbd>{' '}
        {t('Back')}
      </span>
      <span className={styles.tabHint}>
        {gamepad ? (
          <>
            <kbd>{controlPrompt('previousTab', true, controls)}</kbd>
            <kbd>{controlPrompt('nextTab', true, controls)}</kbd> {t('Tabs')}
          </>
        ) : (
          <>
            <kbd>{t('tab')}</kbd> {t('Move focus')}
          </>
        )}
      </span>
    </div>
  );
}

export function ProgressGauge({ value, label }: { value: number; label: string }) {
  useMessages();
  const bounded = Math.max(0, Math.min(100, value));
  return (
    <div className={styles.gaugeWrap}>
      <div className={styles.gaugeLabel}>
        <span>{label}</span>
        <span>{bounded}%</span>
      </div>
      <div
        className={styles.gauge}
        role="progressbar"
        aria-label={label}
        aria-valuenow={bounded}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <span style={{ '--progress': `${bounded}%` } as CSSProperties} />
      </div>
    </div>
  );
}
