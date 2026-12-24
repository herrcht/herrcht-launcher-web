import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        en: resolve(import.meta.dirname, 'en/index.html'),
        pt: resolve(import.meta.dirname, 'pt/index.html'),
        launch: resolve(import.meta.dirname, 'launch/index.html'),
      },
    },
  },
});