import type { AnalysisCache, PackManifest } from '@nihon/audio';

export interface PackFileInfo {
  path: string;
  kind: 'sfx' | 'music' | 'wall';
  bytes: number;
  modifiedMs: number;
  duration?: number;
  url: string;
}

export interface PackSummary {
  id: string;
  name: string;
  valid: boolean;
  error?: string;
}

export interface LoadedPack {
  id: string;
  manifest: PackManifest;
  files: PackFileInfo[];
  analysis: AnalysisCache;
  warnings: string[];
}
