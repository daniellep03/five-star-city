import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      // Resolve the shared workspace package straight to its TypeScript source
      // so there is no build step to keep in sync during development.
      '@five-star-city/shared': fileURLToPath(new URL('../shared/src/index.ts', import.meta.url)),
    },
  },
  server: {
    port: 5173,
    // Forward /api/* to the Express backend so the browser never needs the
    // backend URL and API keys stay on the server.
    proxy: {
      '/api': 'http://localhost:3000',
    },
  },
});
