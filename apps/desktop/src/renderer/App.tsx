import { t, useMessages } from '@nihon/ui';
import { useCallback, useEffect, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { CommandList, HelpBar, Icon, Panel, StatusPill, useFocusNavigation } from '@nihon/ui';
import type { IconName } from '@nihon/ui';
import { destinations } from './navigation';
import type { Destination } from './navigation';
import { useAppearance } from './store';
import styles from './App.module.css';
import { DemoScreen } from './demo/DemoScreen';
import { SettingsScreen } from './settings/SettingsScreen';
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

function StoryIllustration() {
  useMessages();
  return (
    <div className={styles.illustration} aria-hidden="true">
      <svg width="330" height="235" viewBox="0 0 330 235" fill="none">
        <defs>
          <linearGradient
            id="bookCover"
            x1="90"
            y1="110"
            x2="230"
            y2="220"
            gradientUnits="userSpaceOnUse"
          >
            <stop stopColor="#4A84A6" />
            <stop offset="1" stopColor="#18314E" />
          </linearGradient>
          <linearGradient
            id="bookPages"
            x1="90"
            y1="125"
            x2="219"
            y2="180"
            gradientUnits="userSpaceOnUse"
          >
            <stop stopColor="#B5C7CF" stopOpacity=".9" />
            <stop offset=".46" stopColor="#425F79" />
            <stop offset=".51" stopColor="#A6C4D3" />
            <stop offset="1" stopColor="#597C95" />
          </linearGradient>
          <radialGradient id="bookGlow">
            <stop stopColor="#5EADC9" stopOpacity=".2" />
            <stop offset="1" stopColor="#5EADC9" stopOpacity="0" />
          </radialGradient>
        </defs>
        <ellipse cx="165" cy="147" rx="150" ry="84" fill="url(#bookGlow)" />
        <ellipse
          cx="165"
          cy="146"
          rx="125"
          ry="59"
          stroke="#71B2D1"
          strokeOpacity=".16"
          transform="rotate(-18 165 146)"
        />
        <ellipse
          cx="165"
          cy="146"
          rx="153"
          ry="70"
          stroke="#71B2D1"
          strokeOpacity=".09"
          transform="rotate(17 165 146)"
        />
        <path
          d="m72 155 89 35 98-39-6 17-91 36-87-34-3-15Z"
          fill="url(#bookCover)"
          stroke="#6B9FB9"
          strokeOpacity=".6"
        />
        <path
          d="M81 119c29-2 55 9 80 26 29-19 58-25 88-25l-4 39c-33 0-60 12-84 30-25-18-50-28-79-28l-1-42Z"
          fill="url(#bookPages)"
          stroke="#A9C5D3"
          strokeOpacity=".5"
        />
        <path
          d="M161 146v41M91 134c21 0 40 8 59 19m-59-10c21 1 40 9 59 20m-59-11c21 2 40 10 59 21m24-20c20-12 41-18 62-19m-62 29c20-13 41-19 62-20m-62 30c20-13 41-20 62-20"
          stroke="#1D3B54"
          strokeOpacity=".37"
        />
        <path d="m164 73 5 13 13 5-13 5-5 13-5-13-13-5 13-5 5-13Z" fill="#E9D799" />
        <path d="m119 49 3 7 7 3-7 3-3 7-3-7-7-3 7-3 3-7Z" fill="#7BAAC7" />
        <path d="m218 73 2 5 5 2-5 2-2 5-2-5-5-2 5-2 2-5Z" fill="#9DCCE1" />
        <path d="m91 90 2 4 4 2-4 2-2 4-2-4-4-2 4-2 2-4Z" fill="#789BB6" />
        <circle cx="200" cy="48" r="2" fill="#739AB8" />
        <circle cx="67" cy="136" r="2" fill="#C3DDE8" />
        <circle cx="275" cy="159" r="2" fill="#C3DDE8" />
        <circle cx="236" cy="195" r="1.5" fill="#739AB8" />
        <path d="M164 45v11m-5-6h10" stroke="#7DB5CB" strokeOpacity=".35" />
        <path d="m113 194 5 5m-5 0 5-5" stroke="#7DB5CB" strokeOpacity=".5" />
      </svg>
    </div>
  );
}

function PrimaryButton({
  children,
  onClick,
  icon = 'arrow',
}: {
  children: string;
  onClick: () => void;
  icon?: IconName;
}) {
  useMessages();
  return (
    <button type="button" className={styles.primaryButton} onClick={onClick}>
      {children}
      <Icon name={icon} size={18} />
    </button>
  );
}

function Library({ navigate }: { navigate: (destination: Destination) => void }) {
  useMessages();
  return (
    <>
      <div className={styles.collectionBar}>
        <div className={styles.collectionTabs}>
          <span className={styles.collectionTab}>
            {t('Library preview')} <span>—</span>
          </span>
        </div>
        <span className={styles.collectionCount}>{t('Library integration arrives in M5')}</span>
      </div>
      <div className={styles.libraryGrid}>
        <Panel className={styles.emptyLibrary} label={t('Your library')}>
          <div className={styles.panelEyebrow}>
            <span className={styles.tinyDiamond} /> {t('A NEW BEGINNING')}
          </div>
          <StoryIllustration />
          <h2>
            {t('Every journey starts')}
            <br />
            {t('with a first chapter.')}
          </h2>
          <p>
            {t('Your favorite stories deserve a place of their own.')}
            <br />
            {t('Discover a source, find a title, and begin your collection.')}
          </p>
          <PrimaryButton onClick={() => navigate('browse')}>{t('Discover stories')}</PrimaryButton>
          <div className={styles.emptyFootnote}>
            <span className={styles.smallLine} /> {t('YOUR NEXT ADVENTURE IS OUT THERE')}{' '}
            <span className={styles.smallLine} />
          </div>
        </Panel>
        <aside className={styles.libraryAside}>
          <Panel className={styles.continuePanel} label={t('Continue reading')}>
            <div className={styles.cardHeading}>
              <Icon name="history" size={17} />
              <h2>{t('Continue reading')}</h2>
            </div>
            <div className={styles.bookPlaceholder}>
              <Icon name="book" size={31} />
              <span />
            </div>
            <h3>{t('A place to return to.')}</h3>
            <p>
              {t('Open your first chapter, and')}
              <br />
              {t('pick up where you left off.')}
            </p>
            <div className={styles.miniTrack}>
              <span />
            </div>
            <span className={styles.quietCaption}>{t('YOUR STORY HAS YET TO BEGIN')}</span>
          </Panel>
          <Panel className={styles.collectionPanel} label={t('Collection statistics')}>
            <div className={styles.cardHeading}>
              <Icon name="star" size={16} />
              <h2>{t('Your collection')}</h2>
            </div>
            <div className={styles.stats}>
              <div>
                <strong>—</strong>
                <span>{t('TITLES')}</span>
              </div>
              <span className={styles.statDivider} />
              <div>
                <strong>—</strong>
                <span>{t('CHAPTERS READ')}</span>
              </div>
            </div>
            <div className={styles.statsNote}>
              <span className={styles.tinyDiamond} /> {t('A fresh page. Endless possibilities.')}
            </div>
          </Panel>
        </aside>
      </div>
      <div className={styles.journeyTip}>
        <Icon name="compass" size={18} />
        <p>
          <strong>{t('A little guidance')}</strong>
          {t('The local service is connected. These manga screens are previews.')}
        </p>
        <button type="button" onClick={() => navigate('extensions')}>
          {t('Explore extensions')} <Icon name="arrow" size={16} />
        </button>
      </div>
    </>
  );
}

const emptyScreens: Record<
  Exclude<Destination, 'library' | 'settings'>,
  { icon: IconName; eyebrow: string; title: string; description: string; detail: string }
> = {
  browse: {
    icon: 'compass',
    eyebrow: 'BEYOND THE HORIZON',
    title: 'A world waiting to be discovered.',
    description: 'Your installed manga sources will appear here.',
    detail:
      'The local service is connected. Source browsing and repository management arrive in later milestones.',
  },
  updates: {
    icon: 'updates',
    eyebrow: 'THE STORY CONTINUES',
    title: 'The next chapter will find you.',
    description: 'New chapters from your library will gather here.',
    detail:
      'The local service is connected. The library update feed will be integrated in a later milestone.',
  },
  history: {
    icon: 'history',
    eyebrow: 'YOUR FOOTSTEPS',
    title: 'Every chapter leaves a memory.',
    description: 'Your reading history will appear here.',
    detail:
      'The local service is connected. Reading history will become available with the reader integration.',
  },
  downloads: {
    icon: 'download',
    eyebrow: 'STORIES TO GO',
    title: 'An adventure, wherever you are.',
    description: 'Downloaded chapters will be ready for offline reading.',
    detail:
      'The local service is connected. Download queue controls and offline reading will be integrated in later milestones.',
  },
  extensions: {
    icon: 'extensions',
    eyebrow: 'OPEN NEW DOORS',
    title: 'Your sources. Your possibilities.',
    description: 'Connect the manga sources you choose.',
    detail:
      'The local service is connected. Nihon comes with no repositories preconfigured; repository management will be integrated in M4.',
  },
};

function ServiceEmpty({
  destination,
  navigate,
}: {
  destination: Exclude<Destination, 'library' | 'settings'>;
  navigate: (destination: Destination) => void;
}) {
  useMessages();
  const screen = emptyScreens[destination];
  return (
    <>
      <div className={styles.collectionBar}>
        <span className={styles.sectionLabel}>
          {destination === 'extensions'
            ? t('YOUR REPOSITORIES')
            : 'YOUR ' + destination.toUpperCase()}
        </span>
        <StatusPill>{t('Available in a later milestone')}</StatusPill>
      </div>
      <Panel
        className={styles.serviceEmpty}
        label={destinations.find((item) => item.id === destination)?.label}
      >
        <div className={styles.emptyIcon}>
          <Icon name={screen.icon} size={45} />
          <span className={styles.orbitDot} />
        </div>
        <span className={styles.panelEyebrow}>{screen.eyebrow}</span>
        <h2>{screen.title}</h2>
        <p className={styles.emptyDescription}>{screen.description}</p>
        <p className={styles.serviceDetail}>{screen.detail}</p>
        {destination === 'browse' ? (
          <PrimaryButton onClick={() => navigate('extensions')}>
            {t('View extensions')}
          </PrimaryButton>
        ) : (
          <button
            type="button"
            className={styles.secondaryButton}
            onClick={() => navigate('library')}
          >
            {t('Return to library')} <Icon name="arrow" size={16} />
          </button>
        )}
      </Panel>
      <div className={styles.availabilityNote}>
        <Icon name="moon" size={17} />
        <p>
          {t('The local reading service is ready. This screen is a preview of a later feature.')}
        </p>
      </div>
    </>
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
    document.querySelector<HTMLElement>('[data-command="library"]')?.focus();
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
              {demoOpen ? (
                <DemoScreen />
              ) : destination === 'library' ? (
                (libraryContent ?? <Library navigate={navigate} />)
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
                <ServiceEmpty destination={destination} navigate={navigate} />
              )}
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
