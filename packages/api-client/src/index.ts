/** Process boundary only. Real operations and generated schema types arrive in M1. */
export type SidecarStatus =
  | { state: 'unavailable'; reason: string }
  | { state: 'starting'; message: string }
  | { state: 'ready'; endpoint: string; version: string }
  | { state: 'failed'; message: string; retryable: boolean };

export const INITIAL_SIDECAR_STATUS: SidecarStatus = {
  state: 'unavailable',
  reason: 'The Suwayomi sidecar is not implemented in the foundation milestone.',
};
