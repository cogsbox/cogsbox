import { fileURLToPath } from 'node:url';
import source from './tsconfig.source.json' with { type: 'json' };
import { defineConfig } from 'vitest/config';

// Package tsconfigs target dist. Resolve the exact same public entries as local apps.
const alias = Object.entries(source.compilerOptions.paths).map(([name, [target]]) => ({
  find: new RegExp('^' + name + '$'),
  replacement: fileURLToPath(new URL(target!, import.meta.url)).replaceAll('\\', '/'),
}));

function project(name: string, folder: string, dom = false) {
  return {
    extends: true as const,
    test: {
      name,
      include: [folder + '/**/*.test.{ts,tsx}'],
      environment: dom ? 'jsdom' : 'node',
      setupFiles: dom ? ['./tests/setup.ts'] : [],
    },
  };
}

export default defineConfig({
  resolve: { alias, dedupe: ['react', 'react-dom'] },
  test: {
    maxWorkers: 3,
    clearMocks: true,
    restoreMocks: true,
    unstubGlobals: true,
    projects: [
      project('playground', 'apps/playground/tests'),
      project('shape', 'packages/cogsbox-shape/tests/schema'),
      project('database', 'packages/cogsbox-shape/tests/db'),
      project('integration', 'packages/cogsbox-shape/tests/state', true),
      project('state', 'packages/cogsbox-state/tests', true),
    ],
  },
});
