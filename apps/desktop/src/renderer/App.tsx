import { t, useMessages } from '@nihon/ui';
import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  CommandList,
  HelpBar,
  Icon,
  LoadingScreen,
  ScreenState,
  useFocusNavigation,
} from '@nihon/ui';
import { destinations } from './navigation';
import type { Destination } from './navigation';
import { useAppearance } from './store';
import styles from './App.module.css';
const DemoScreen = lazy(() =>
  import('./demo/DemoScreen').then((module) => ({ default: module.DemoScreen })),
);
const SettingsScreen = lazy(() =>
  import('./settings/SettingsScreen').then((module) => ({ default: module.SettingsScreen })),
);
import { useAppSettings } from './settings/preferences';

function Emblem({ className = '' }: { className?: string }) {
  useMessages();
  return (
    <svg
      className={className}
      width="42"
      height="46"
      viewBox="0 0 42 46"
      fill="none"
      aria-hidden="true"
    >
      <path d="m21 2 16 10v20L21 42 5 32V12L21 2Z" stroke="currentColor" strokeWidth="1.1" />
      <path d="m21 8 10 7v14l-10 7-10-7V15l10-7Z" stroke="currentColor" strokeOpacity=".35" />
      <path d="m21 12 3 8 8 3-8 3-3 8-3-8-8-3 8-3 3-8Z" fill="currentColor" />
      <path d="M21 0v5m0 34v7" stroke="currentColor" />
    </svg>
  );
}

export function App({
  onDiagnostics,
  serverVersion,
  extensionsContent,
  browseContent,
  libraryContent,
  updatesContent,
  historyContent,
  downloadsContent,
  updatesBadge = 0,
  onContextChange,
}: {
  onDiagnostics: () => void;
  serverVersion: string;
  extensionsContent?: ReactNode;
  browseContent?: ReactNode;
  libraryContent?: ReactNode;
  updatesContent?: ReactNode;
  historyContent?: ReactNode;
  downloadsContent?: ReactNode;
  updatesBadge?: number;
  onContextChange?: ((context: string) => void) | undefined;
}) {
  useMessages();
  const [destination, setDestination] = useState<Destination>(
    () => useAppSettings.getState().value.startupScreen,
  );
  const [version, setVersion] = useState('0.1.0');
  const [demoOpen, setDemoOpen] = useState(() => window.location.hash === '#/demo');
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem('nihon-theme') === 'lunar' ? 'lunar' : 'starlight';
    } catch {
      return 'starlight';
    }
  });
  const { emit, registerBackHandler } = useFocusNavigation();
  const reduceMotion = useReducedMotion();
  const { simpleMode, scale } = useAppearance();
  const active = destinations.find((item) => item.id === destination) ?? destinations[0];
  const navigate = useCallback(
    (next: Destination) => {
      if (next === destination && !demoOpen) return;
      emit('menuClose');
      emit('menuOpen');
      window.location.hash = '';
      setDemoOpen(false);
      setDestination(next);
    },
    [destination, demoOpen, emit],
  );

  useEffect(() => {
    const listener = (event: Event) => {
      const target = (event as CustomEvent<unknown>).detail;
      if (destinations.some((item) => item.id === target)) navigate(target as Destination);
    };
    window.addEventListener('nihon:navigate', listener);
    return () => window.removeEventListener('nihon:navigate', listener);
  }, [navigate]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.dataset.simpleMode = String(simpleMode);
    try {
      localStorage.setItem('nihon-theme', theme);
    } catch {
      /* Preference storage may be read-only. */
    }
  }, [theme, simpleMode]);
  useEffect(() => {
    onContextChange?.(demoOpen ? 'settings' : destination);
  }, [destination, demoOpen, onContextChange]);
  useEffect(() => {
    const update = () => setDemoOpen(window.location.hash === '#/demo');
    window.addEventListener('hashchange', update);
    return () => window.removeEventListener('hashchange', update);
  }, []);
  useEffect(() => {
    emit('menuOpen');
    document
      .querySelector<HTMLElement>(
        `[data-command="${useAppSettings.getState().value.startupScreen}"]`,
      )
      ?.focus();
    return () => emit('menuClose');
  }, [emit]);

  useEffect(() => {
    let active = true;
    void window.nihon?.app
      .getInfo()
      .then((info) => {
        if (active) setVersion(info.version);
      })
      .catch(() => {
        /* The browser preview has no desktop bridge. */
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(
    () =>
      registerBackHandler(() => {
        if (demoOpen) {
          window.location.hash = '';
          setDemoOpen(false);
          emit('menuClose');
        } else if (destination !== 'library') {
          emit('menuClose');
          setDestination('library');
        }
        document.querySelector<HTMLElement>('[data-command="library"]')?.focus();
        return true;
      }, -100),
    [destination, demoOpen, emit, registerBackHandler],
  );

  return (
    <div
      className={`${styles.app} ${simpleMode ? styles.simple : ''}`}
      style={{ zoom: scale / 100 } as CSSProperties}
    >
      <div className={styles.ambient} aria-hidden="true" />
      <aside className={styles.sidebar}>
        <a
          className={styles.brand}
          href="#library"
          aria-label={t('Nihon home')}
          onClick={(event) => {
            event.preventDefault();
            navigate('library');
          }}
        >
          <Emblem />
          <div>
            <span>{t('NIHON')}</span>
            <small>{t('STORIES BEYOND THE STARS')}</small>
          </div>
        </a>
        <div className={styles.menuLabel}>
          <span className={styles.tinyDiamond} /> {t('YOUR JOURNEY')}
        </div>
        <CommandList
          items={destinations.map((item) =>
            item.id === 'updates' ? { ...item, badge: updatesBadge } : item,
          )}
          value={destination}
          onChange={navigate}
          label={t('Main menu')}
        />
        <div className={styles.sidebarFoot}>
          <div className={styles.sidebarStar}>
            <Icon name="star" size={22} />
          </div>
          <p>
            {t('Between the pages,')}
            <br />
            <em>{t('another world awaits.')}</em>
          </p>
          <div className={styles.sidebarRule} />
          <span>
            {t('NIHON')} <b>·</b> {t('DESKTOP EDITION')}
          </span>
        </div>
      </aside>
      <div className={styles.workspace}>
        <header className={styles.topbar}>
          <div className={styles.breadcrumb}>
            <Icon name="star" size={12} />
            <span>{t('YOUR READING SANCTUARY')}</span>
          </div>
          <div className={styles.topbarRight}>
            <button
              type="button"
              className={styles.demoButton}
              onClick={() => {
                emit('menuOpen');
                window.location.hash = '/demo';
                setDemoOpen(true);
              }}
            >
              {t('Component gallery')}
            </button>
            <span className={styles.localLabel}>{t('PERSONAL SPACE')}</span>
            <span className={styles.profileMark}>N</span>
          </div>
        </header>
        <main id="main-content" className={styles.main}>
          <header className={styles.pageHeader}>
            <div>
              <p className={styles.kicker}>
                {demoOpen ? t('Original components, ready for your journey') : t(active.subtitle)}
              </p>
              <h1>
                {demoOpen ? t('Component gallery') : t(active.label)}
                <span className={styles.titlePeriod}>.</span>
              </h1>
            </div>
            <div className={styles.pageHeaderAside}>
              <div className={styles.constellation} aria-hidden="true">
                <span />
                <span />
                <span />
              </div>
              <span>{t('MAKE TIME FOR A LITTLE WONDER')}</span>
            </div>
          </header>
          <AnimatePresence mode="wait">
            <motion.div
              key={demoOpen ? 'demo' : destination}
              initial={{
                opacity: 0,
                x: reduceMotion || simpleMode ? 0 : 16,
                scaleY: reduceMotion || simpleMode ? 1 : 0.97,
              }}
              animate={{ opacity: 1, x: 0, scaleY: 1 }}
              exit={{
                opacity: 0,
                x: reduceMotion || simpleMode ? 0 : -10,
                scaleY: reduceMotion || simpleMode ? 1 : 0.98,
              }}
              transition={{ duration: reduceMotion || simpleMode ? 0 : 0.16 }}
              className={styles.pageContent}
            >
              <Suspense fallback={<LoadingScreen />}>
                {demoOpen ? (
                  <DemoScreen />
                ) : destination === 'library' ? (
                  (libraryContent ?? (
                    <ScreenState title={t('Your library')}>
                      <button type="button" onClick={onDiagnostics}>
                        {t('Retry')}
                      </button>
                    </ScreenState>
                  ))
                ) : destination === 'settings' ? (
                  <SettingsScreen
                    version={version}
                    serverVersion={serverVersion}
                    theme={theme}
                    onThemeChange={setTheme}
                  />
                ) : destination === 'extensions' && extensionsContent ? (
                  extensionsContent
                ) : destination === 'browse' && browseContent ? (
                  browseContent
                ) : destination === 'updates' && updatesContent ? (
                  updatesContent
                ) : destination === 'history' && historyContent ? (
                  historyContent
                ) : destination === 'downloads' && downloadsContent ? (
                  downloadsContent
                ) : (
                  <ScreenState title={t('Screen unavailable')}>
                    <button type="button" onClick={onDiagnostics}>
                      {t('Retry')}
                    </button>
                  </ScreenState>
                )}
              </Suspense>
            </motion.div>
          </AnimatePresence>
        </main>
        <footer className={styles.footer}>
          <HelpBar />
          <button
            type="button"
            className={styles.serviceStatus}
            onClick={onDiagnostics}
            aria-label={t('Open service diagnostics')}
          >
            <span /> {t('SUWAYOMI')} {serverVersion} {t('CONNECTED')}
          </button>
        </footer>
      </div>
    </div>
  );
}
