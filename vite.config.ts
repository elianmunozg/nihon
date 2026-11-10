import { fileURLToPath, URL } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const fromRoot = (path: string) => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig(({ command }) => ({
  root: fromRoot('./apps/desktop'),
  base: './',
  plugins: [
    react(),
    {
      name: 'nihon-content-security-policy',
      transformIndexHtml: {
        order: 'pre',
        handler: () => [
          {
            tag: 'meta',
            attrs: {
              'http-equiv': 'Content-Security-Policy',
              content: [
                "default-src 'none'",
                `script-src 'self'${command === 'serve' ? " 'unsafe-inline'" : ''}`,
                "style-src 'self' 'unsafe-inline'",
                "img-src 'self' data: blob: nihon-pack: nihon-cover: http://127.0.0.1:*",
                "font-src 'self'",
                "media-src 'self' nihon-pack:",
                "worker-src 'self'",
                command === 'serve'
                  ? "connect-src 'self' nihon-pack: http://127.0.0.1:* ws://127.0.0.1:*"
                  : 'connect-src nihon-pack: http://127.0.0.1:*',
                "base-uri 'none'",
                "form-action 'none'",
                "frame-src 'none'",
                "object-src 'none'",
              ].join('; '),
            },
            injectTo: 'head-prepend',
          },
        ],
      },
    },
  ],
  resolve: {
    alias: {
      '@nihon/ui': fromRoot('./packages/ui/src/index.ts'),
      '@nihon/api-client': fromRoot('./packages/api-client/src/index.ts'),
      '@nihon/audio': fromRoot('./packages/audio/src/index.ts'),
    },
  },
  server: { host: '127.0.0.1', port: 5173 },
  worker: { format: 'es' },
  build: { outDir: 'dist', emptyOutDir: true, target: 'chrome130' },
}));
