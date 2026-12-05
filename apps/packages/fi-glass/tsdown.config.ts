import { defineConfig } from 'tsdown';

// One file per module so every 'use client' survives; peers and core stay external (the consumer's copy is used).
export default defineConfig({
  entry: [
    'src/index.ts',
    'src/theme/index.ts',
    'src/messages/index.ts',
    'src/composer/index.ts',
    'src/voice/index.ts',
    'src/shell/index.ts',
    'src/persona-selector/index.ts',
    'src/agent/index.ts',
    'src/conversation/index.ts',
    'src/identity/index.ts',
    'src/resource/index.ts',
    'src/admin-kit/index.ts',
    'src/persona-admin/index.ts',
    'src/model-catalog/index.ts',
    'src/calendar/index.ts',
  ],
  format: 'esm',
  unbundle: true,
  platform: 'neutral',
  dts: { typecheck: true, tsc: { eager: true } },
  sourcemap: true,
  clean: true,
  // Rolldown warns about every 'use client' whatever the output mode; packageContract.test.ts asserts the directive instead.
  checks: { moduleLevelDirective: false },
});
