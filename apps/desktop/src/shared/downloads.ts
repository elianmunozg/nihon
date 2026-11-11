export interface DownloadPolicy {
  deleteAfterRead: boolean;
}
export interface DownloadStorageInfo {
  path: string;
  bytes: number;
  freeBytes: number | null;
  partial: boolean;
}
