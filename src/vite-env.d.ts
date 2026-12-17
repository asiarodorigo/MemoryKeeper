/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_MEMORYKEEPER_MODE?: 'demo' | 'api';
  readonly VITE_API_BASE_URL?: string;
}

declare module 'node:fs' {
  export function readFileSync(path: string, encoding: string): string;
}
