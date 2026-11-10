export interface RepositoryHealth {
  url: string;
  valid: boolean;
  message?: string;
  resolvedUrl?: string;
  count?: number;
}
