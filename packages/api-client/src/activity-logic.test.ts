import { describe, expect, it } from 'vitest';
import { chapterFixture, mangaFixture } from '../../../tests/support/catalog-fixtures';
import type { ActivityChapter, DownloadEntry } from './activity-client';
import { HISTORY_HIDDEN_KEY } from './activity-client';
import {
  downloadPercent,
  filterHistory,
  groupByDay,
  queueProgress,
  queueReducer,
  automaticDownloadIds,
  inActivityCategory,
} from './activity-logic';

function chapter(overrides: Partial<ActivityChapter> = {}): ActivityChapter {
  return {
    ...chapterFixture(),
    fetchedAt: '1794297600',
    lastReadAt: '1794297600',
    meta: [],
    manga: mangaFixture(),
    ...overrides,
  };
}
function download(id: number, progress: number): DownloadEntry {
  return {
    chapter: chapterFixture({ id, pageCount: id === 1 ? 10 : 30 }),
    manga: mangaFixture(),
    position: id - 1,
    progress,
    state: 'DOWNLOADING',
    tries: 0,
  };
}
describe('activity grouping and history', () => {
  it('groups epoch seconds and milliseconds by local calendar day in descending order', () => {
    const later = String(new Date(2026, 10, 10, 12).getTime());
    const earlier = String(new Date(2026, 10, 9, 12).getTime() / 1000);
    const groups = groupByDay(
      [{ t: earlier }, { t: later }, { t: String(Number(later) / 1000) }],
      (item) => item.t,
    );
    expect(groups.map((group) => [group.day, group.items.length])).toEqual([
      ['2026-11-10', 2],
      ['2026-11-09', 1],
    ]);
  });
  it('keeps missing dates separate from actual dates', () => {
    expect(groupByDay([{ t: '0' }], (item) => item.t)[0]?.day).toBe('unknown');
  });
  it('filters history by manga or chapter and preserves progress when hiding entries', () => {
    const hidden = chapter({
      id: 1,
      lastPageRead: 4,
      meta: [{ key: HISTORY_HIDDEN_KEY, value: '1794297600' }],
    });
    const fresh = chapter({ id: 2, name: 'Another beginning', lastReadAt: '1794297700' });
    expect(filterHistory([hidden, fresh], 'ANOTHER').map((item) => item.id)).toEqual([2]);
    expect(filterHistory([hidden])).toEqual([]);
    expect(hidden.lastPageRead).toBe(4);
    expect(filterHistory([{ ...hidden, lastReadAt: '1794297800' }])).toHaveLength(1);
    expect(filterHistory([fresh], 'starlight')).toHaveLength(1);
  });
  it('sorts history by last-read time and ignores never-read chapters', () => {
    expect(
      filterHistory([
        chapter({ id: 1 }),
        chapter({ id: 2, lastReadAt: '1794297800' }),
        chapter({ id: 3, lastReadAt: '0' }),
      ]).map((item) => item.id),
    ).toEqual([2, 1]);
  });
});
describe('download progress and snapshots', () => {
  it('matches uncategorized titles to the actual default category', () => {
    const uncategorized = chapter({ manga: mangaFixture({ categories: { nodes: [] } }) });
    expect(inActivityCategory(uncategorized, 0, 0)).toBe(true);
    expect(inActivityCategory(uncategorized, 2, 0)).toBe(false);
  });
  it('limits automatic downloads per manga and skips read, saved, duplicate and queued chapters', () => {
    const list = [
      chapter({ id: 1 }),
      chapter({ id: 2 }),
      chapter({ id: 3, isRead: true }),
      chapter({ id: 4, isDownloaded: true }),
      chapter({ id: 5, mangaId: 102 }),
      chapter({ id: 6, mangaId: 102 }),
      chapter({ id: 6, mangaId: 102 }),
    ];
    expect(automaticDownloadIds(list, [0], 1, 0, [1])).toEqual([2, 5]);
    expect(automaticDownloadIds(list, [0], 0, 0, [1])).toEqual([2, 5, 6]);
    expect(automaticDownloadIds(list, [], 0, 0)).toEqual([]);
  });
  it('clamps fractional progress and weights global progress by page count', () => {
    expect([
      downloadPercent(-1),
      downloadPercent(NaN),
      downloadPercent(0.256),
      downloadPercent(2),
    ]).toEqual([0, 0, 26, 100]);
    expect(queueProgress([download(1, 1), download(2, 0)])).toBe(25);
    expect(queueProgress([])).toBe(0);
  });
  it('records completed downloads even when removed from the next queue snapshot', () => {
    const initial = {
      status: { state: 'STARTED' as const, queue: [download(1, 0.8), download(2, 0)] },
      completed: [],
    };
    const next = queueReducer(initial, {
      type: 'snapshot',
      status: { state: 'STARTED', queue: [{ ...download(2, 0.1), position: 0 }] },
      downloaded: [1],
    });
    expect(next.completed).toEqual([1]);
    expect(
      queueReducer(next, { type: 'snapshot', status: next.status, downloaded: [1] }).completed,
    ).toEqual([1]);
    expect(queueReducer(next, { type: 'clearCompleted' }).completed).toEqual([]);
  });
  it('does not treat cancellation or download errors as completion and follows server order', () => {
    const initial = {
      status: { state: 'STOPPED' as const, queue: [download(1, 0.2)] },
      completed: [],
    };
    const next = queueReducer(initial, {
      type: 'snapshot',
      status: {
        state: 'STOPPED',
        queue: [
          { ...download(2, 0.5), position: 1, state: 'ERROR' },
          { ...download(3, 0), position: 0 },
        ],
      },
      downloaded: [],
    });
    expect(next.completed).toEqual([]);
    expect(next.status.queue.map((item) => item.chapter.id)).toEqual([3, 2]);
  });
});
