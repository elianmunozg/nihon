import { CombinedError } from '@urql/core';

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
