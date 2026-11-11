import { t, useMessages } from '@nihon/ui';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { firstVisibleRow, rowOffsets, virtualRange } from './virtual-window';
import styles from './extensions.module.css';

export function WindowedList<T>({
  items,
  label,
  itemKey,
  render,
  rowHeight = 166,
}: {
  items: readonly T[];
  label: string;
  itemKey: (item: T) => string;
  render: (item: T, index: number) => ReactNode;
  rowHeight?: number | ((item: T) => number);
}) {
  useMessages();
  const viewport = useRef<HTMLDivElement>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [height, setHeight] = useState(520);
  const offsets = useMemo(
    () =>
      rowOffsets(
        items.map((item) => (typeof rowHeight === 'function' ? rowHeight(item) : rowHeight)),
      ),
    [items, rowHeight],
  );
  const range = virtualRange(offsets, scrollTop, height);
  useEffect(() => {
    const element = viewport.current;
    if (!element) return;
    const observer = new ResizeObserver(() => setHeight(element.clientHeight));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  function page(direction: -1 | 1) {
    const element = viewport.current;
    if (!element) return;
    const next = virtualRange(offsets, element.scrollTop + direction * height, height);
    element.scrollTo({ top: next.top, behavior: 'instant' });
    setScrollTop(next.top);
    requestAnimationFrame(() => {
      const visible = firstVisibleRow(offsets, next.top);
      const rows = [...element.querySelectorAll<HTMLElement>('[data-row-index]')];
      const row = rows.find(
        (candidate) =>
          Number(candidate.dataset.rowIndex) >= visible && candidate.querySelector('button,input'),
      );
      row?.querySelector<HTMLElement>('button,input')?.focus({ preventScroll: true });
    });
  }

  return (
    <div className={styles.windowGroup}>
      {items.length > 12 ? (
        <div className={styles.paging} aria-label={t('{{value1}} pages', { value1: label })}>
          <button
            type="button"
            className={styles.button}
            disabled={range.top === 0}
            onClick={() => page(-1)}
          >
            {t('Previous rows')}
          </button>
          <span>
            {range.start + 1}–{range.end} {t('of')} {items.length}
          </span>
          <button
            type="button"
            className={styles.button}
            disabled={range.top + height >= range.total}
            onClick={() => page(1)}
          >
            {t('Next rows')}
          </button>
        </div>
      ) : null}
      <div
        ref={viewport}
        className={styles.viewport}
        role="list"
        aria-label={label}
        onScroll={(event) => setScrollTop(event.currentTarget.scrollTop)}
        style={{ height: Math.min(520, Math.max(166, range.total)) }}
      >
        <div className={styles.spacer} style={{ height: range.total }}>
          {items.slice(range.start, range.end).map((item, position) => {
            const index = range.start + position;
            return (
              <div
                className={styles.virtualRow}
                key={itemKey(item)}
                role="listitem"
                aria-posinset={index + 1}
                aria-setsize={items.length}
                data-row-index={index}
                style={{
                  top: offsets[index],
                  height: (offsets[index + 1] ?? 0) - (offsets[index] ?? 0),
                }}
              >
                {render(item, index)}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
