/// <reference types="vite/client" />

import type { NihonBridge } from '../shared/bridge';

declare global {
  interface Window {
    nihon: NihonBridge;
  }
}
