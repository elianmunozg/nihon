import { describe, expect, it } from 'vitest';
import { destinations, nextMenuIndex } from './navigation';

describe('camp menu navigation', () => {
  it('wraps from the final command back to the first', () => {
    expect(nextMenuIndex(destinations.length - 1, 1)).toBe(0);
  });

  it('wraps from the first command back to the final one', () => {
    expect(nextMenuIndex(0, -1)).toBe(destinations.length - 1);
  });

  it('can reach every destination by advancing from Library', () => {
    const visited = new Set([0]);
    let cursor = 0;
    for (let step = 0; step < destinations.length - 1; step += 1) {
      cursor = nextMenuIndex(cursor, 1);
      visited.add(cursor);
    }
    expect(visited.size).toBe(destinations.length);
  });
});
