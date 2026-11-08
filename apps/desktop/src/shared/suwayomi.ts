/** Structured-clone-safe lifecycle state shared by main, preload and renderer. */
export type SuwayomiState =
  'downloading' | 'extracting' | 'starting' | 'ready' | 'crashed' | 'stopped';

export interface SuwayomiStatus {
  state: SuwayomiState;
  version: string;
  message: string;
  attempt: number;
  endpoint?: string;
  pid?: number;
  guardianPid?: number;
  progress?: {
    receivedBytes: number;
    totalBytes: number;
    percent: number;
  };
  error?: string;
}
