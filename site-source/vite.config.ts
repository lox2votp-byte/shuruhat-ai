import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  base: './',
  plugins: [react(), viteSingleFile()],
  resolve: {
    alias: {
      '@instinct/files': fileURLToPath(new URL('./src/files-stub.tsx', import.meta.url)),
    },
  },
  build: { outDir: 'dist', assetsInlineLimit: 100000000, cssCodeSplit: false },
});
