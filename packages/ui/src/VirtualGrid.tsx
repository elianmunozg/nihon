import { t, useMessages } from './i18n';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import styles from './ui.module.css';

/** Row windowing keeps covers bounded; explicit paging also works without a pointer. */
export function VirtualGrid<T>({
  items,
  itemKey,
  render,
  size = 160,
  label,
  onEndReached,
}: {
  items: readonly T[];
  itemKey: (item: T) => string | number;
  render: (item: T) => ReactNode;
  size?: number;
  label: string;
  onEndReached?: (() => void) | undefined;
}) {
  useMessages();
  const viewport = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(800);
  const [top, setTop] = useState(0);
  const columns = Math.max(1, Math.floor((width + 16) / (size + 16)));
  const rowHeight = Math.ceil(((width - (columns - 1) * 16) / columns) * 1.4 + 88);
  const rows = Math.ceil(items.length / columns);
  const height = Math.min(620, Math.max(250, rows * rowHeight));
  const position = Math.min(top, Math.max(0, rows * rowHeight - height));
  const start = Math.max(0, Math.floor(position / rowHeight) - 2);
  const end = Math.min(rows, Math.ceil((position + height) / rowHeight) + 2);
  const rowIndexes = useMemo(
    () => Array.from({ length: end - start }, (_, index) => index + start),
    [start, end],
  );
  useEffect(() => {
    const node = viewport.current;
    if (!node) return;
    const observer = new ResizeObserver(() => setWidth(node.clientWidth));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  function page(step: number) {
    const node = viewport.current;
    if (!node) return;
    const next = Math.max(0, Math.min(rows * rowHeight - height, position + step * height));
    node.scrollTo({ top: next, behavior: 'instant' });
    setTop(next);
    requestAnimationFrame(() =>
      node
        .querySelector<HTMLElement>(`[data-grid-row="${Math.floor(next / rowHeight)}"] button`)
        ?.focus({ preventScroll: true }),
    );
  }
  return (
    <div className={styles.virtualGrid}>
      {rows * rowHeight > height ? (
        <div className={styles.gridPaging}>
          <button type="button" onClick={() => page(-1)} disabled={position === 0}>
            {t('Previous covers')}
          </button>
          <span>
            {items.length} {t('titles')}
          </span>
          <button
            type="button"
            onClick={() => page(1)}
            disabled={position + height >= rows * rowHeight}
          >
            {t('Next covers')}
          </button>
        </div>
      ) : null}
      <div
        ref={viewport}
        role="list"
        aria-label={label}
        className={styles.gridViewport}
        style={{ height }}
        onScroll={(event) => {
          const node = event.currentTarget;
          setTop(node.scrollTop);
          if (node.scrollHeight - node.scrollTop - node.clientHeight < rowHeight) onEndReached?.();
        }}
      >
        <div style={{ height: rows * rowHeight, position: 'relative' }}>
          {rowIndexes.map((row) => (
            <div
              key={row}
              data-grid-row={row}
              className={styles.gridRow}
              style={{
                top: row * rowHeight,
                height: rowHeight,
                gridTemplateColumns: `repeat(${columns}, minmax(0,1fr))`,
              }}
            >
              {items.slice(row * columns, (row + 1) * columns).map((item, index) => (
                <div
                  role="listitem"
                  aria-setsize={items.length}
                  aria-posinset={row * columns + index + 1}
                  key={itemKey(item)}
                >
                  {render(item)}
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
