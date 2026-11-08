import { appendFile, mkdir, rename, stat, unlink } from 'node:fs/promises';
import { join } from 'node:path';
import { stripVTControlCharacters } from 'node:util';

/** Serialized writes keep rotation ordered while the bounded tail remains synchronous. */
export class RotatingLog {
  readonly #directory: string;
  readonly #maxBytes: number;
  readonly #maxLines: number;
  readonly #files: number;
  readonly #tail: string[] = [];
  #pending = Promise.resolve();

  constructor(directory: string, maxBytes = 1_048_576, maxLines = 300, files = 3) {
    this.#directory = directory;
    this.#maxBytes = maxBytes;
    this.#maxLines = maxLines;
    this.#files = files;
  }

  write(line: string): void {
    const clean = stripVTControlCharacters(line).slice(0, 16_384);
    const entry = `${new Date().toISOString()} ${clean}`;
    this.#tail.push(entry);
    if (this.#tail.length > this.#maxLines) this.#tail.shift();
    this.#pending = this.#pending
      .then(async () => {
        await mkdir(this.#directory, { recursive: true });
        const active = join(this.#directory, 'sidecar.log');
        const bytes = await stat(active)
          .then((value) => value.size)
          .catch(() => 0);
        if (bytes + Buffer.byteLength(entry) + 1 > this.#maxBytes) await this.#rotate();
        await appendFile(active, `${entry}\n`, 'utf8');
      })
      .catch((error: unknown) => {
        const detail = error instanceof Error ? error.message : String(error);
        this.#tail.push(`Cannot write diagnostic log: ${detail}`);
        if (this.#tail.length > this.#maxLines) this.#tail.shift();
      });
  }

  getLines(): string[] {
    return [...this.#tail];
  }

  async flush(): Promise<void> {
    await this.#pending;
  }

  async #rotate(): Promise<void> {
    await unlink(join(this.#directory, `sidecar.${this.#files}.log`)).catch(() => undefined);
    for (let index = this.#files - 1; index >= 1; index -= 1) {
      await rename(
        join(this.#directory, `sidecar.${index}.log`),
        join(this.#directory, `sidecar.${index + 1}.log`),
      ).catch(() => undefined);
    }
    await rename(
      join(this.#directory, 'sidecar.log'),
      join(this.#directory, 'sidecar.1.log'),
    ).catch(() => undefined);
  }
}
