// @vitest-environment node
import { expect, it } from 'vitest';
import { discoverOwned, liveOwned } from '../support/process-ownership';
it('ignores older unrelated helpers whose historical parent PID was reused by the app', () => {
  const records = [
    { id: 10, parentId: 1, createdAt: 1000 },
    { id: 20, parentId: 10, createdAt: 100 },
    { id: 21, parentId: 20, createdAt: 200 },
    { id: 30, parentId: 10, createdAt: 1100 },
  ];
  expect([...discoverOwned(records, new Set([10]), 900).keys()]).toEqual([10, 30]);
});
it('keeps genuine descendants but never adopts a replacement process at an owned PID', () => {
  const original = discoverOwned(
    [
      { id: 10, parentId: 1, createdAt: 1000 },
      { id: 30, parentId: 10, createdAt: 1100 },
      { id: 31, parentId: 30, createdAt: 1200 },
    ],
    new Set([10]),
    900,
  );
  expect([...original.keys()]).toEqual([10, 30, 31]);
  const replaced = [
    { id: 10, parentId: 1, createdAt: 2000 },
    { id: 40, parentId: 10, createdAt: 2100 },
  ];
  const checked = discoverOwned(replaced, new Set([10]), 900, original);
  expect(liveOwned(replaced, checked)).toEqual([]);
  expect(checked.has(40)).toBe(false);
});
