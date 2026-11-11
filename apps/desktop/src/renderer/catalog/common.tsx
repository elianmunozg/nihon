import { t, useMessages } from '@nihon/ui';
import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { MangaCard } from '@nihon/api-client';
import { controlPrompt, useControls, Icon, Panel, useFocusNavigation } from '@nihon/ui';
import styles from './catalog.module.css';
import { useAppSettings } from '../settings/preferences';

export function Cover({ manga }: { manga: MangaCard }) {
  useMessages();
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const url = `nihon-cover://local/${manga.id}?v=${encodeURIComponent(manga.thumbnailUrlLastFetched ?? '')}`;
  return (
    <div className={styles.coverImage}>
      {!loaded ? (
        <div
          className={styles.coverPlaceholder}
          aria-label={failed ? t('Cover unavailable') : t('Loading cover')}
        >
          <Icon name="book" size={32} />
        </div>
      ) : null}
      {manga.thumbnailUrl && !failed ? (
        <img
          src={url}
          alt=""
          loading="lazy"
          decoding="async"
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
        />
      ) : null}
      {failed ? <span className={styles.coverError}>{t('Cover unavailable')}</span> : null}
    </div>
  );
}
export function MangaCoverCard({
  manga,
  onOpen,
  onMembership,
  selecting = false,
  selected = false,
  onSelect,
  display = 'overlay',
}: {
  manga: MangaCard;
  onOpen(): void;
  onMembership(): void;
  selecting?: boolean;
  selected?: boolean;
  onSelect?: (() => void) | undefined;
  display?: 'cover' | 'overlay';
}) {
  useMessages();
  const badge = useAppSettings((state) => state.value.unreadBadge);
  return (
    <Panel className={`${styles.coverCard} ${selected ? styles.selected : ''}`} label={manga.title}>
      <div data-manga-id={manga.id} data-testid={`manga-${manga.id}`}>
        <button
          type="button"
          className={styles.openCover}
          aria-label={t('{{value1}} {{value2}}', {
            value1: selecting ? 'Select' : 'Open',
            value2: manga.title,
          })}
          aria-pressed={selecting ? selected : undefined}
          onClick={selecting ? onSelect : onOpen}
        >
          <Cover manga={manga} />
          {manga.inLibrary ? <span className={styles.libraryBadge}>{t('In library')}</span> : null}
          {manga.inLibrary && badge !== 'hidden' ? (
            <span
              className={styles.unreadBadge}
              aria-label={t('{{value1}} unread chapters', { value1: manga.unreadCount })}
            >
              {badge === 'dot' ? '●' : manga.unreadCount}
            </span>
          ) : null}
          {display === 'overlay' ? <span className={styles.coverTitle}>{manga.title}</span> : null}
        </button>
        <div className={styles.coverActions}>
          <span title={manga.title}>
            {display === 'cover' ? '' : (manga.source?.displayName ?? 'Source unavailable')}
          </span>
          <button
            type="button"
            className={styles.iconButton}
            aria-label={t('{{value1}} {{value2}} {{value3}} library', {
              value1: manga.inLibrary ? 'Remove' : 'Add',
              value2: manga.title,
              value3: manga.inLibrary ? 'from' : 'to',
            })}
            onClick={onMembership}
          >
            <Icon name={manga.inLibrary ? 'check' : 'plus'} size={15} />
          </button>
        </div>
        {selecting ? (
          <label className={styles.selectLabel}>
            <input
              type="checkbox"
              checked={selected}
              onChange={onSelect}
              aria-label={t('Select {{value1}}', { value1: manga.title })}
            />
            {t('Selected')}
          </label>
        ) : null}
      </div>
    </Panel>
  );
}
export function CatalogHelp({ action }: { action: string }) {
  useMessages();
  const { device } = useFocusNavigation();
  const controls = useControls(),
    gamepad = device === 'gamepad';
  const root = useRef<HTMLDivElement>(null);
  const [focusedAction, setFocusedAction] = useState<string | null>(null);
  useEffect(() => {
    const update = () => {
      const element = document.activeElement;
      if (!(element instanceof HTMLElement) || !root.current?.parentElement?.contains(element)) {
        setFocusedAction(null);
        return;
      }
      const label =
        element.getAttribute('aria-label') ??
        (element instanceof HTMLInputElement || element instanceof HTMLSelectElement
          ? element.labels?.[0]?.textContent
          : element.textContent);
      const name = label?.trim().replace(/\s+/g, ' ');
      setFocusedAction(name || null);
    };
    document.addEventListener('focusin', update);
    update();
    return () => document.removeEventListener('focusin', update);
  }, []);
  return (
    <div ref={root} className={styles.help} aria-label={t('Catalog controls')}>
      <span>
        <kbd>{controlPrompt('confirm', gamepad, controls)}</kbd> {focusedAction ?? action}
      </span>
      <span>
        <kbd>{controlPrompt('secondary', gamepad, controls)}</kbd> {t('Add / remove')}
      </span>
      <span>
        <kbd>{controlPrompt('filters', gamepad, controls)}</kbd> {t('Filters')}
      </span>
      <span>
        <kbd>{controlPrompt('back', gamepad, controls)}</kbd> {t('Back')}
      </span>
      <span>
        <kbd>
          {controlPrompt('previousTab', gamepad, controls)} /{' '}
          {controlPrompt('nextTab', gamepad, controls)}
        </kbd>{' '}
        {t('Tabs')}
      </span>
    </div>
  );
}
export function CatalogEmpty({ title, children }: { title: string; children?: ReactNode }) {
  useMessages();
  return (
    <Panel className={styles.empty}>
      <Icon name="book" size={40} />
      <h2>{title}</h2>
      <div>{children}</div>
    </Panel>
  );
}
export function SkeletonGrid() {
  useMessages();
  return (
    <div className={styles.skeletons} role="status" aria-label={t('Loading titles')}>
      {[0, 1, 2, 3].map((value) => (
        <div key={value}>
          <span />
          <span />
        </div>
      ))}
    </div>
  );
}
