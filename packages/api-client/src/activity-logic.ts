import type { ActivityChapter, DownloadEntry, DownloadStatus } from './activity-client';
import { HISTORY_HIDDEN_KEY } from './activity-client';
import { timestampMilliseconds } from './manga-logic';

export function groupByDay<T>(items: readonly T[], timestamp: (item: T) => string) {
  const groups = new Map<string, { day: string; label: string; items: T[] }>();
  for (const item of items) {
    const ms = timestampMilliseconds(timestamp(item));
    const date = new Date(ms);
    const valid = ms > 0 && Number.isFinite(date.getTime());
    const day = valid
      ? `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
      : 'unknown';
    const group = groups.get(day) ?? {
      day,
      label: valid
        ? date.toLocaleDateString(undefined, {
            weekday: 'long',
            year: 'numeric',
            month: 'short',
            day: 'numeric',
          })
        : 'Unknown date',
      items: [],
    };
    group.items.push(item);
    groups.set(day, group);
  }
  return [...groups.values()].sort((a, b) => b.day.localeCompare(a.day));
}
export function filterHistory(items: readonly ActivityChapter[], search = '') {
  const term = search.trim().toLocaleLowerCase();
  return items
    .filter(
      (chapter) =>
        timestampMilliseconds(chapter.lastReadAt) > 0 &&
        !chapter.meta.some(
          (meta) =>
            meta.key === HISTORY_HIDDEN_KEY &&
            timestampMilliseconds(meta.value) >= timestampMilliseconds(chapter.lastReadAt),
        ) &&
        (!term || `${chapter.manga.title} ${chapter.name}`.toLocaleLowerCase().includes(term)),
    )
    .sort(
      (a, b) =>
        timestampMilliseconds(b.lastReadAt) - timestampMilliseconds(a.lastReadAt) || b.id - a.id,
    );
}
export function downloadPercent(progress: number) {
  return Math.round(Math.min(1, Math.max(0, Number.isFinite(progress) ? progress : 0)) * 100);
}
export function inActivityCategory(
  chapter: ActivityChapter,
  category: number,
  defaultCategory?: number,
) {
  return chapter.manga.categories.nodes.length
    ? chapter.manga.categories.nodes.some((item) => item.id === category)
    : category === defaultCategory;
}
export function automaticDownloadIds(
  chapters: readonly ActivityChapter[],
  categories: readonly number[],
  limit: number,
  defaultCategory: number | undefined,
  queued: readonly number[] = [],
) {
  const pending = new Set(queued);
  const counts = new Map<number, number>();
  return chapters
    .filter((chapter) => {
      if (
        chapter.isRead ||
        chapter.isDownloaded ||
        pending.has(chapter.id) ||
        !categories.some((category) => inActivityCategory(chapter, category, defaultCategory))
      )
        return false;
      const count = counts.get(chapter.mangaId) ?? 0;
      if (limit > 0 && count >= limit) return false;
      counts.set(chapter.mangaId, count + 1);
      pending.add(chapter.id);
      return true;
    })
    .map((chapter) => chapter.id);
}
export function queueProgress(queue: readonly DownloadEntry[]) {
  const totalPages = queue.reduce((sum, item) => sum + Math.max(1, item.chapter.pageCount), 0);
  return totalPages
    ? Math.round(
        (queue.reduce(
          (sum, item) =>
            sum + (Math.max(1, item.chapter.pageCount) * downloadPercent(item.progress)) / 100,
          0,
        ) /
          totalPages) *
          100,
      )
    : 0;
}
export interface QueueState {
  status: DownloadStatus;
  completed: number[];
}
export type QueueAction =
  | { type: 'snapshot'; status: DownloadStatus; downloaded: readonly number[] }
  | { type: 'clearCompleted' };
export function queueReducer(state: QueueState, action: QueueAction): QueueState {
  if (action.type === 'clearCompleted') return { ...state, completed: [] };
  const downloaded = new Set(action.downloaded);
  const finished = [...state.status.queue, ...action.status.queue]
    .filter((item) => item.state === 'FINISHED' || downloaded.has(item.chapter.id))
    .map((item) => item.chapter.id);
  return {
    status: {
      ...action.status,
      queue: [...action.status.queue].sort((a, b) => a.position - b.position),
    },
    completed: [...new Set([...state.completed, ...finished])],
  };
}
