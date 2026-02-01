import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

// Configurazione Vite solo per il renderer process
export default defineConfig({
  plugins: [react()],
  base: './', // Percorsi relativi per Electron
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@renderer': path.resolve(__dirname, './src/renderer'),
    },
  },
  build: {
    outDir: 'dist/renderer',
    emptyOutDir: true,
  },
  server: {
    port: 5173,
  },
});