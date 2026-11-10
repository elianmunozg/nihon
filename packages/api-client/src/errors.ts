import { CombinedError } from '@urql/core';
import type { OperationResult, OperationResultSource } from '@urql/core';

export type ApiErrorKind =
  'unavailable' | 'invalid-endpoint' | 'transport' | 'graphql' | 'invalid-response';

export class ApiError extends Error {
  readonly kind: ApiErrorKind;
  readonly retryable: boolean;

  constructor(kind: ApiErrorKind, message: string, cause?: unknown) {
    super(message, cause === undefined ? undefined : { cause });
    this.name = 'ApiError';
    this.kind = kind;
    this.retryable = kind === 'unavailable' || kind === 'transport';
  }
}

export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  if (error instanceof CombinedError) {
    if (error.networkError) {
      return new ApiError(
        'transport',
        `Could not reach the local reading service: ${error.networkError.message}`,
        error,
      );
    }
    return new ApiError(
      'graphql',
      error.graphQLErrors.map((issue) => issue.message).join('; '),
      error,
    );
  }
  return new ApiError('transport', error instanceof Error ? error.message : String(error), error);
}

export function requireData<T>(result: {
  data?: T | null | undefined;
  error?: CombinedError | undefined;
}): T {
  if (result.error) throw toApiError(result.error);
  if (result.data === undefined || result.data === null) {
    throw new ApiError('invalid-response', 'The local reading service returned no GraphQL data.');
  }
  return result.data;
}

/** urql owns its fetch AbortController; unsubscribing is its cancellation contract. */
export function settledResult<T extends OperationResult>(
  source: OperationResultSource<T>,
  signal?: AbortSignal,
): Promise<T> {
  if (!signal) return source.toPromise();
  const canceled = () => new ApiError('transport', 'The request was canceled.', signal.reason);
  if (signal.aborted) return Promise.reject(canceled());
  return new Promise<T>((resolve, reject) => {
    let subscription: ReturnType<OperationResultSource<T>['subscribe']> | undefined;
    let done = false;
    const abort = () => {
      if (done) return;
      done = true;
      signal.removeEventListener('abort', abort);
      subscription?.unsubscribe();
      reject(canceled());
    };
    signal.addEventListener('abort', abort, { once: true });
    try {
      subscription = source.subscribe((result) => {
        if (done || result.stale || result.hasNext) return;
        done = true;
        signal.removeEventListener('abort', abort);
        subscription?.unsubscribe();
        resolve(result);
      });
      if (done) subscription.unsubscribe();
      else if (signal.aborted) abort();
    } catch (error) {
      done = true;
      signal.removeEventListener('abort', abort);
      reject(error);
    }
  });
}
