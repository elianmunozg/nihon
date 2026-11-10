import { afterEach, describe, expect, it, vi } from 'vitest';
import { ProgressQueue, validateProgress } from './reader-progress';
afterEach(() => vi.useRealTimers());
describe('durable progress debounce', () => {
  it('writes the latest page once, retaining completion in the same batch', async () => {
    vi.useFakeTimers();
    const write = vi.fn().mockResolvedValue(undefined),
      queue = new ProgressQueue(write);
    const one = queue.queue({ chapterId: 1, lastPageRead: 4, isRead: true });
    const two = queue.queue({ chapterId: 1, lastPageRead: 2 });
    await vi.advanceTimersByTimeAsync(599);
    expect(write).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    await Promise.all([one, two]);
    expect(write).toHaveBeenCalledExactlyOnceWith({ chapterId: 1, lastPageRead: 2, isRead: true });
  });
  it('flushes before the timer and reports failed writes for retry', async () => {
    vi.useFakeTimers();
    const write = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue(undefined),
      queue = new ProgressQueue(write);
    const failed = queue.queue({ chapterId: 2, lastPageRead: 3 });
    const assertion = expect(failed).rejects.toThrow('offline');
    await queue.flush();
    await assertion;
    const retry = queue.queue({ chapterId: 2, lastPageRead: 3 });
    await queue.flush();
    await retry;
    expect(write).toHaveBeenCalledTimes(2);
    expect(() => validateProgress({ chapterId: -1, lastPageRead: 0 })).toThrow();
    expect(() => validateProgress({ chapterId: 1, lastPageRead: 2, isRead: false })).toThrow();
  });
});
