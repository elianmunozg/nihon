import type { PageSize } from './model';
export interface DecodedPage extends PageSize {
  source: CanvasImageSource;
  bytes: number;
  close(): void;
}
export class PageCache {
  private entries = new Map<string, DecodedPage>();
  constructor(readonly limit = 96 * 1024 * 1024) {}
  get(key: string) {
    const value = this.entries.get(key);
    if (value) {
      this.entries.delete(key);
      this.entries.set(key, value);
    }
    return value;
  }
  has(key: string) {
    return this.entries.has(key);
  }
  set(key: string, value: DecodedPage, pinned = new Set<string>()) {
    this.entries.get(key)?.close();
    this.entries.delete(key);
    this.entries.set(key, value);
    let bytes = [...this.entries.values()].reduce((sum, page) => sum + page.bytes, 0);
    const ordered = [...this.entries].sort(
      ([left], [right]) => Number(pinned.has(left)) - Number(pinned.has(right)),
    );
    for (const [old, page] of ordered) {
      if (bytes <= this.limit) break;
      this.entries.delete(old);
      bytes -= page.bytes;
      page.close();
    }
  }
  clear() {
    for (const value of this.entries.values()) value.close();
    this.entries.clear();
  }
  get bytes() {
    return [...this.entries.values()].reduce((sum, page) => sum + page.bytes, 0);
  }
}
export async function decodePage(url: string, signal: AbortSignal): Promise<DecodedPage> {
  const parsed = new URL(url);
  if (parsed.protocol !== 'http:' || parsed.hostname !== '127.0.0.1' || !parsed.port)
    throw new Error('Invalid local page URL.');
  const response = await fetch(url, {
    signal: AbortSignal.any([signal, AbortSignal.timeout(30_000)]),
    redirect: 'error',
  });
  if (!response.ok) throw new Error(`Page request failed (HTTP ${response.status}).`);
  if (!response.body || Number(response.headers.get('content-length')) > 32 * 1024 * 1024)
    throw new Error('Page exceeds the 32 MiB limit.');
  const reader = response.body.getReader();
  const chunks: Uint8Array<ArrayBuffer>[] = [];
  let bytes = 0;
  try {
    while (true) {
      const part = await reader.read();
      if (part.done) break;
      bytes += part.value.length;
      if (bytes > 32 * 1024 * 1024) throw new Error('Page exceeds the 32 MiB limit.');
      chunks.push(new Uint8Array(part.value));
    }
  } finally {
    await reader.cancel().catch(() => {});
  }
  const blob = new Blob(chunks, {
    type: response.headers.get('content-type') ?? 'application/octet-stream',
  });
  if (typeof createImageBitmap === 'function') {
    let bitmap = await createImageBitmap(blob);
    const width = bitmap.width,
      height = bitmap.height;
    try {
      const scale = Math.min(1, Math.sqrt(8_000_000 / (width * height)));
      if (scale < 1) {
        const reduced = await createImageBitmap(bitmap, {
          resizeWidth: Math.max(1, Math.round(width * scale)),
          resizeHeight: Math.max(1, Math.round(height * scale)),
          resizeQuality: 'high',
        });
        bitmap.close();
        bitmap = reduced;
      }
      signal.throwIfAborted();
      return {
        width,
        height,
        source: bitmap,
        bytes: bitmap.width * bitmap.height * 4,
        close: () => bitmap.close(),
      };
    } catch (error) {
      bitmap.close();
      throw error;
    }
  }
  const objectUrl = URL.createObjectURL(blob);
  const image = new Image();
  image.src = objectUrl;
  try {
    await image.decode();
    signal.throwIfAborted();
    if (image.naturalWidth * image.naturalHeight > 8_000_000)
      throw new Error('This large page needs ImageBitmap support.');
    return {
      width: image.naturalWidth,
      height: image.naturalHeight,
      source: image,
      bytes: image.naturalWidth * image.naturalHeight * 4,
      close: () => {
        image.src = '';
        URL.revokeObjectURL(objectUrl);
      },
    };
  } catch (error) {
    URL.revokeObjectURL(objectUrl);
    throw error;
  }
}
export interface PageRequest {
  key: string;
  url: string;
  visible?: boolean;
}
/** Only desired work can finish into the cache; obsolete fetches are aborted on jumps. */
export class PageScheduler {
  resume() {
    this.disposed = false;
  }
  readonly cache: PageCache;
  readonly errors = new Map<string, string>();
  private desired: PageRequest[] = [];
  private active = new Map<string, AbortController>();
  private disposed = false;
  private attempted = new Set<string>();
  constructor(
    private readonly changed: () => void,
    private readonly load = decodePage,
    limit?: number,
    private readonly dimensions?: (key: string, size: PageSize) => void,
  ) {
    this.cache = new PageCache(limit);
  }
  update(requests: PageRequest[]) {
    this.desired = [...new Map(requests.map((request) => [request.key, request])).values()];
    const keys = new Set(this.desired.map((request) => request.key));
    this.attempted = new Set([...this.attempted].filter((key) => keys.has(key)));
    for (const request of requests)
      if (request.visible && !this.cache.has(request.key)) this.attempted.delete(request.key);
    for (const [key, controller] of this.active) if (!keys.has(key)) controller.abort();
    this.pump();
  }
  retry(key: string) {
    this.errors.delete(key);
    this.pump();
    this.changed();
  }
  private pump() {
    if (this.disposed) return;
    for (const request of this.desired) {
      if (this.active.size >= 2) break;
      if (
        this.cache.has(request.key) ||
        this.active.has(request.key) ||
        this.errors.has(request.key) ||
        this.attempted.has(request.key)
      )
        continue;
      const controller = new AbortController();
      this.active.set(request.key, controller);
      void this.load(request.url, controller.signal)
        .then((page) => {
          if (controller.signal.aborted || this.disposed) {
            page.close();
            return;
          }
          this.dimensions?.(request.key, { width: page.width, height: page.height });
          this.attempted.add(request.key);
          this.cache.set(
            request.key,
            page,
            new Set(this.desired.filter((item) => item.visible).map((item) => item.key)),
          );
        })
        .catch((error: unknown) => {
          if (!controller.signal.aborted)
            this.errors.set(request.key, error instanceof Error ? error.message : String(error));
        })
        .finally(() => {
          if (this.active.get(request.key) === controller) this.active.delete(request.key);
          if (!this.disposed) {
            this.changed();
            this.pump();
          }
        });
    }
  }
  dispose() {
    this.disposed = true;
    for (const controller of this.active.values()) controller.abort();
    this.cache.clear();
  }
}
