export interface ReaderProgress {
  chapterId: number;
  lastPageRead: number;
  isRead?: true;
}
export function validateProgress(input: unknown): ReaderProgress {
  if (!input || typeof input !== 'object') throw new Error('Invalid reading progress.');
  const value = input as Partial<ReaderProgress>;
  if (
    !Number.isSafeInteger(value.chapterId) ||
    value.chapterId! <= 0 ||
    !Number.isSafeInteger(value.lastPageRead) ||
    value.lastPageRead! < 0 ||
    value.lastPageRead! > 1_000_000 ||
    (value.isRead !== undefined && value.isRead !== true)
  )
    throw new Error('Invalid reading progress.');
  return {
    chapterId: value.chapterId!,
    lastPageRead: value.lastPageRead!,
    ...(value.isRead ? { isRead: true } : {}),
  };
}
type Pending = { value: ReaderProgress; resolve(): void; reject(error: unknown): void };
/** Main owns the debounce, so closing the renderer cannot discard an unsent page. */
export class ProgressQueue {
  private pending = new Map<number, Pending[]>();
  private timer: ReturnType<typeof setTimeout> | undefined;
  private writing: Promise<void> = Promise.resolve();
  constructor(
    private readonly write: (value: ReaderProgress) => Promise<unknown>,
    private readonly delay = 600,
  ) {}
  queue(input: unknown): Promise<void> {
    const value = validateProgress(input);
    const result = new Promise<void>((resolve, reject) => {
      const list = this.pending.get(value.chapterId) ?? [];
      list.push({ value, resolve, reject });
      this.pending.set(value.chapterId, list);
    });
    clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      void this.flush();
    }, this.delay);
    return result;
  }
  flush(): Promise<void> {
    clearTimeout(this.timer);
    const batch = this.pending;
    this.pending = new Map();
    const next = this.writing.then(async () => {
      for (const list of batch.values()) {
        const last = list.at(-1)!.value;
        const value = {
          ...last,
          ...(list.some((item) => item.value.isRead) ? { isRead: true as const } : {}),
        };
        try {
          await this.write(value);
          for (const item of list) item.resolve();
        } catch (error) {
          for (const item of list) item.reject(error);
        }
      }
    });
    this.writing = next;
    return next;
  }
}
