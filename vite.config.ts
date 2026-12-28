import { defineConfig } from 'vite';
import solid from 'vite-plugin-solid';

// The site lives at thealetree.github.io/metarecipes/. Override with BASE for anywhere else.
export default defineConfig({
  root: 'app',
  base: process.env['BASE'] ?? '/metarecipes/',
  plugins: [solid()],
  worker: { format: 'es' },
  build: { outDir: '../dist', emptyOutDir: true, target: 'es2022' },
});
