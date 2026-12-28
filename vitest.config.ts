import { defineConfig } from 'vitest/config';
export default defineConfig({ test: { environment: 'node', include: ['packs/**/*.test.ts'] } });
