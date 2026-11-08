/** One limiter per semantic event; rapid pointer movement never queues sounds. */
export class RateLimiter {
  readonly #interval: number;
  #last = Number.NEGATIVE_INFINITY;

  constructor(intervalMs = 65) {
    this.#interval = Math.max(0, intervalMs);
  }

  allow(nowMs: number): boolean {
    if (nowMs - this.#last < this.#interval) return false;
    this.#last = nowMs;
    return true;
  }

  reset(): void {
    this.#last = Number.NEGATIVE_INFINITY;
  }
}
