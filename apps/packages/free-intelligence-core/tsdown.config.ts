import { defineConfig } from 'tsdown';

// Pure TypeScript contracts, one ESM entry per public subpath; react stays external (peer).
export default defineConfig({
  entry: ['src/index.ts', 'src/availability/index.ts', 'src/membership/index.ts', 'src/appointment/index.ts'],
  format: 'esm',
  unbundle: true,
  platform: 'neutral',
  dts: { typecheck: true, tsc: { eager: true } },
  sourcemap: true,
  clean: true,
});
