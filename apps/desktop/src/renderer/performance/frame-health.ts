/** Ignore hidden/background work. Two consecutive four-second slow windows are sustained. */
export class FrameHealth {
  private last = 0;
  private start = 0;
  private samples: number[] = [];
  private slowWindows = 0;
  reset() {
    this.last = 0;
    this.start = 0;
    this.samples = [];
    this.slowWindows = 0;
  }
  sample(now: number, active: boolean): boolean {
    if (!active) {
      this.reset();
      return false;
    }
    if (!this.last) {
      this.last = now;
      this.start = now;
      return false;
    }
    const delta = now - this.last;
    this.last = now;
    if (delta > 0 && delta < 1000) this.samples.push(delta);
    if (now - this.start < 4000) return false;
    const slow =
      this.samples.length >= 12 &&
      this.samples.filter((frame) => frame > 32).length / this.samples.length >= 0.6;
    this.slowWindows = slow ? this.slowWindows + 1 : 0;
    this.start = now;
    this.samples = [];
    return this.slowWindows >= 2;
  }
}
