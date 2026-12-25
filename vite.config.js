import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The site is served from https://iqrar-rizvi.github.io/workbench/, so every address starts with that.
export default defineConfig({
  base: '/workbench/',
  plugins: [react()],
  build: { outDir: 'dist', sourcemap: false },
  server: { host: '127.0.0.1', port: 4173, strictPort: true },
  preview: { host: '127.0.0.1', port: 4173, strictPort: true },
});
