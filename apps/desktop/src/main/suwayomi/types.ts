import type { SuwayomiStatus } from '../../shared/suwayomi';

export interface Distribution {
  javaPath: string;
  jarPath: string;
  directory: string;
}

export interface ManagedExit {
  code: number | null;
  signal: string | null;
  reason?: string;
}

export interface ManagedServer {
  pid: number;
  guardianPid: number;
  exited: Promise<ManagedExit>;
  stop(): Promise<void>;
}

export interface LaunchSpec {
  distribution: Distribution;
  dataDir: string;
  port: number;
  guardianPath: string;
  onLine: (line: string) => void;
}

export type StatusUpdate = Omit<SuwayomiStatus, 'version' | 'attempt'>;

export interface ProvisionContext {
  userDataDir: string;
  resourcesDir?: string;
  archivePath?: string;
  platform: NodeJS.Platform;
  arch: string;
  signal: AbortSignal;
  onStatus: (status: StatusUpdate) => void;
  onLine: (line: string) => void;
}

export interface ManagerDependencies {
  provision: (context: ProvisionContext) => Promise<Distribution>;
  choosePort: () => Promise<number>;
  launch: (spec: LaunchSpec) => Promise<ManagedServer>;
  probe: (endpoint: string, signal: AbortSignal) => Promise<boolean>;
  delay: (milliseconds: number, signal: AbortSignal) => Promise<void>;
  prepareData: (userDataDir: string) => Promise<string>;
}
