import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { MangaCard } from '@nihon/api-client';
import { Icon, Panel, useFocusNavigation } from '@nihon/ui';
import styles from './catalog.module.css';

export function Cover({ manga }: { manga: MangaCard }) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const url = `nihon-cover://local/${manga.id}?v=${encodeURIComponent(manga.thumbnailUrlLastFetched ?? '')}`;
  return (
    <div className={styles.coverImage}>
      {!loaded ? (
        <div
          className={styles.coverPlaceholder}
          aria-label={failed ? 'Cover unavailable' : 'Loading cover'}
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
      {failed ? <span className={styles.coverError}>Cover unavailable</span> : null}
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
  return (
    <Panel className={`${styles.coverCard} ${selected ? styles.selected : ''}`} label={manga.title}>
      <div data-manga-id={manga.id} data-testid={`manga-${manga.id}`}>
        <button
          type="button"
          className={styles.openCover}
          aria-label={`${selecting ? 'Select' : 'Open'} ${manga.title}`}
          aria-pressed={selecting ? selected : undefined}
          onClick={selecting ? onSelect : onOpen}
        >
          <Cover manga={manga} />
          {manga.inLibrary ? <span className={styles.libraryBadge}>In library</span> : null}
          {manga.inLibrary ? (
            <span
              className={styles.unreadBadge}
              aria-label={`${manga.unreadCount} unread chapters`}
            >
              {manga.unreadCount}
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
            aria-label={`${manga.inLibrary ? 'Remove' : 'Add'} ${manga.title} ${manga.inLibrary ? 'from' : 'to'} library`}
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
              aria-label={`Select ${manga.title}`}
            />
            Selected
          </label>
        ) : null}
      </div>
    </Panel>
  );
}
export function CatalogHelp({ action }: { action: string }) {
  const { device } = useFocusNavigation();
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
    <div ref={root} className={styles.help} aria-label="Catalog controls">
      <span>
        <kbd>{device === 'gamepad' ? 'A' : '↵'}</kbd> {focusedAction ?? action}
      </span>
      <span>
        <kbd>{device === 'gamepad' ? 'X' : 'X'}</kbd> Add / remove
      </span>
      <span>
        <kbd>Y</kbd> Filters
      </span>
      <span>
        <kbd>{device === 'gamepad' ? 'B' : 'Esc'}</kbd> Back
      </span>
      <span>
        <kbd>{device === 'gamepad' ? 'LB/RB' : 'PgUp/PgDn'}</kbd> Tabs
      </span>
    </div>
  );
}
export function CatalogEmpty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <Panel className={styles.empty}>
      <Icon name="book" size={40} />
      <h2>{title}</h2>
      <div>{children}</div>
    </Panel>
  );
}
export function SkeletonGrid() {
  return (
    <div className={styles.skeletons} role="status" aria-label="Loading titles">
      {[0, 1, 2, 3].map((value) => (
        <div key={value}>
          <span />
          <span />
        </div>
      ))}
    </div>
  );
}
