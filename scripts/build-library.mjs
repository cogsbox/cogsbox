import { rmSync, readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const name = JSON.parse(readFileSync('package.json', 'utf8')).name;
if (
  !['cogsbox-shape', 'cogsbox-state'].includes(name) ||
  resolve(process.cwd()) !== fileURLToPath(new URL('../packages/' + name, import.meta.url))
) {
  throw new Error('Run this script from a Cogsbox library');
}
rmSync('dist', { recursive: true, force: true });
const result = spawnSync(
  process.execPath,
  [
    fileURLToPath(new URL('../node_modules/typescript/bin/tsc', import.meta.url)),
    '-p',
    'tsconfig.json',
  ],
  { stdio: 'inherit' },
);
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
