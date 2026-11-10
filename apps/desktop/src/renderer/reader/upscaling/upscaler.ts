export type UpscaleMode = 'off' | 'fast' | 'quality';
export type UpscaleBackend = 'webgpu' | 'webgl' | 'smoothing';
export interface UpscaleOptions {
  mode: Exclude<UpscaleMode, 'off'>;
  sharpness: number;
  width: number;
  height: number;
}
export interface EnhancedFrame {
  fallbackReason?: string;
  bitmap: ImageBitmap;
  backend: UpscaleBackend;
  duration: number;
}
export interface Upscaler {
  render(
    slot: string,
    input: ImageBitmap,
    options: UpscaleOptions,
    signal: AbortSignal,
  ): Promise<EnhancedFrame>;
  setMode(mode: UpscaleMode): void;
  retry(): void;
  resume(): void;
  dispose(): void;
}
export interface UpscaleRequest {
  id: number;
  image: ImageBitmap;
  options: UpscaleOptions;
}
export type UpscaleReply =
  | {
      id: number;
      bitmap: ImageBitmap;
      backend: UpscaleBackend;
      duration: number;
      fallbackReason?: string;
    }
  | { id: number; error: string };
export function selectUpscaleBackend(webgpu: boolean, webgl: boolean): UpscaleBackend {
  return webgpu ? 'webgpu' : webgl ? 'webgl' : 'smoothing';
}
export async function renderWithFallback<T>(
  renderers: Record<UpscaleBackend, () => Promise<T> | T>,
  webgpu = true,
  webgl = true,
): Promise<{ value: T; backend: UpscaleBackend }> {
  const order: UpscaleBackend[] = ['webgpu', 'webgl', 'smoothing'];
  for (const backend of order.slice(order.indexOf(selectUpscaleBackend(webgpu, webgl)))) {
    try {
      return { value: await renderers[backend](), backend };
    } catch (error) {
      if (backend === 'smoothing') throw error;
    }
  }
  throw new Error('No image renderer available.');
}
/** Ignore warmup, then stop shader work after sustained compositor stalls. */
export class FrameBudget {
  private warmup = 3;
  private slow = 0;
  sample(milliseconds: number): boolean {
    if (this.warmup-- > 0) return false;
    this.slow = milliseconds > 42 ? this.slow + 1 : 0;
    return this.slow >= 5;
  }
}
type Job = {
  id: number;
  slot: string;
  input: ImageBitmap;
  options: UpscaleOptions;
  signal: AbortSignal;
  resolve(frame: EnhancedFrame): void;
  reject(error: unknown): void;
  cleanup(): void;
};
export class WorkerUpscaler implements Upscaler {
  private worker: Worker | undefined;
  private running: Job | undefined;
  private queued: Job[] = [];
  private sequence = 0;
  private disabled = false;
  private disposed = false;
  private mode: UpscaleMode = 'off';
  private frame = 0;
  private budget = new FrameBudget();
  private lastFrame = 0;
  private timeout: ReturnType<typeof setTimeout> | undefined;
  constructor(private readonly notice: (message: string) => void) {}
  resume() {
    this.disposed = false;
  }
  setMode(mode: UpscaleMode) {
    if (mode === this.mode) return;
    this.mode = mode;
    this.disabled = false;
    this.budget = new FrameBudget();
    this.notice('');
    if (mode === 'off') this.stop();
  }
  retry() {
    this.stop();
    this.disabled = false;
    this.budget = new FrameBudget();
    this.notice('');
  }
  render(
    slot: string,
    input: ImageBitmap,
    options: UpscaleOptions,
    signal: AbortSignal,
  ): Promise<EnhancedFrame> {
    this.setMode(options.mode);
    if (this.disposed || this.disabled || signal.aborted) {
      input.close();
      return Promise.reject(
        new Error(
          this.disabled ? 'Upscaling paused to keep reading responsive.' : 'Upscaling canceled.',
        ),
      );
    }
    return new Promise((resolve, reject) => {
      for (const old of this.queued.filter((job) => job.slot === slot)) {
        old.input.close();
        old.cleanup();
        old.reject(new Error('Upscaling superseded.'));
      }
      this.queued = this.queued.filter((job) => job.slot !== slot);
      const id = ++this.sequence;
      const canceled = () => {
        const index = this.queued.findIndex((job) => job.id === id);
        if (index >= 0) {
          const [job] = this.queued.splice(index, 1);
          job!.input.close();
          job!.cleanup();
          job!.reject(new Error('Upscaling canceled.'));
        }
      };
      signal.addEventListener('abort', canceled, { once: true });
      this.queued.push({
        id,
        slot,
        input,
        options,
        signal,
        resolve,
        reject,
        cleanup: () => signal.removeEventListener('abort', canceled),
      });
      while (this.queued.length > 4) {
        const job = this.queued.shift()!;
        job.cleanup();
        job.input.close();
        job.reject(new Error('Upscaling queue superseded.'));
      }
      this.pump();
    });
  }
  private monitor() {
    if (this.frame) return;
    this.lastFrame = performance.now();
    const tick = (now: number) => {
      this.frame = 0;
      if (!this.running) return;
      if (!document.hidden && document.hasFocus() && this.budget.sample(now - this.lastFrame)) {
        this.pause(
          'Upscaling paused because frame times stayed high. Reading continues with the original image.',
        );
        return;
      }
      this.lastFrame = now;
      this.frame = requestAnimationFrame(tick);
    };
    this.frame = requestAnimationFrame(tick);
  }
  private pump() {
    if (this.disposed || this.disabled || this.running || !this.queued.length) return;
    if (!this.worker) {
      this.worker = new Worker(new URL('./upscale.worker.ts', import.meta.url), { type: 'module' });
      this.worker.onmessage = (event: MessageEvent<UpscaleReply>) => {
        const reply = event.data,
          job = this.running;
        if (!job || job.id !== reply.id) {
          if ('bitmap' in reply) reply.bitmap.close();
          return;
        }
        clearTimeout(this.timeout);
        this.running = undefined;
        job.cleanup();
        if ('error' in reply) {
          job.reject(new Error(reply.error));
          this.pause(`Upscaling unavailable: ${reply.error}. Original images remain available.`);
          return;
        }
        if (job.signal.aborted) {
          reply.bitmap.close();
          job.reject(new Error('Upscaling canceled.'));
        } else {
          if (reply.backend === 'smoothing')
            this.notice('GPU shaders are unavailable; high-quality smoothing is active.');
          else if (reply.backend === 'webgl')
            this.notice('Using WebGL enhancement on this device.');
          job.resolve(reply);
        }
        this.pump();
      };
      this.worker.onerror = () =>
        this.pause('Upscaling stopped after a worker error. Original images remain available.');
    }
    const job = this.queued.shift()!;
    this.running = job;
    try {
      this.worker.postMessage(
        { id: job.id, image: job.input, options: job.options } satisfies UpscaleRequest,
        [job.input],
      );
      this.monitor();
      this.timeout = setTimeout(
        () =>
          this.pause('Upscaling took too long and was paused. Original images remain available.'),
        12000,
      );
    } catch (error) {
      job.cleanup();
      job.input.close();
      job.reject(error);
      this.running = undefined;
      this.pause('GPU rendering could not start. Original images remain available.');
    }
  }
  private pause(message: string) {
    this.disabled = true;
    this.stop();
    this.notice(message);
  }
  private stop() {
    clearTimeout(this.timeout);
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.worker?.terminate();
    this.worker = undefined;
    if (this.running) {
      this.running.cleanup();
      this.running.reject(new Error('Upscaling canceled.'));
      this.running = undefined;
    }
    for (const job of this.queued) {
      job.cleanup();
      job.input.close();
      job.reject(new Error('Upscaling canceled.'));
    }
    this.queued = [];
  }
  dispose() {
    this.disposed = true;
    this.stop();
  }
}
