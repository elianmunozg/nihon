import { expect, it, vi } from 'vitest';
import { DisplayQueue } from './display-queue';
it('serializes normal messages, lets critical prompts preempt, and waits for closing animation', () => {
  vi.useFakeTimers();
  try {
    const queue = new DisplayQueue();
    queue.add('first');
    queue.add('second');
    expect(queue.active()).toBe('first');
    queue.add('exit', 1000);
    expect(queue.active()).toBe('exit');
    queue.remove('exit');
    expect(queue.active()).toBe('first');
    queue.remove('first', 190);
    expect(queue.active()).toBe('first');
    vi.advanceTimersByTime(190);
    expect(queue.active()).toBe('second');
    queue.remove('second');
    expect(queue.active()).toBe('');
  } finally {
    vi.useRealTimers();
  }
});
