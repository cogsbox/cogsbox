import { mkdtempSync, readFileSync, writeFileSync, copyFileSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';

const bin = process.env.npm_execpath;
if (!bin) throw new Error('Run via pnpm test:packages');
function run(cwd, ...args) {
  const [cmd, ...prefix] = /\.[cm]?js$/.test(bin) ? [process.execPath, bin] : [bin];
  execFileSync(cmd, [...prefix, ...args], { cwd, stdio: 'inherit' });
}
const folder = mkdtempSync(join(tmpdir(), 'cogsbox-consumers-'));
const workspace = process.cwd();
const read = (file) => JSON.parse(readFileSync(file, 'utf8'));
const tarballs = {};
const installed = (name) => read(resolve('node_modules', name, 'package.json')).version;
const trpcVersion = read('packages/cogsbox-state/node_modules/@trpc/client/package.json').version;
const matrix = [
  { name: 'state-react18', react: '18.3.1', types: '18', zod: '3.25.76', shape: false },
  {
    name: 'state-trpc',
    react: installed('react'),
    types: installed('@types/react'),
    zod: read('packages/cogsbox-state/node_modules/zod/package.json').version,
    trpc: true,
  },
  {
    name: 'full-react19',
    react: installed('react'),
    types: installed('@types/react'),
    zod: read('packages/cogsbox-shape/node_modules/zod/package.json').version,
    shape: true,
  },
];
try {
  for (const name of ['cogsbox-state', 'cogsbox-shape']) {
    const { version } = read('packages/' + name + '/package.json');
    run(workspace, '--filter', name, 'pack', '--pack-destination', folder);
    tarballs[name] = 'file:../' + name + '-' + version + '.tgz';
  }
  for (const entry of matrix) {
    const dir = join(folder, entry.name);
    mkdirSync(dir);
    const dependencies = {
      'cogsbox-state': tarballs['cogsbox-state'],
      ...(entry.shape ? { 'cogsbox-shape': tarballs['cogsbox-shape'] } : {}),
      ...(entry.trpc
        ? {
            typescript: installed('typescript'),
            '@trpc/client': trpcVersion,
            '@trpc/server': trpcVersion,
          }
        : {}),
      react: entry.react,
      'react-dom': entry.react,
      '@types/react': entry.types,
      '@types/react-dom': entry.types === '18' ? '18' : installed('@types/react-dom'),
      zod: entry.zod,
      '@types/node': installed('@types/node'),
    };
    writeFileSync(
      join(dir, 'package.json'),
      JSON.stringify({ private: true, type: 'module', dependencies }),
    );
    writeFileSync(
      join(dir, 'pnpm-workspace.yaml'),
      'autoInstallPeers: false\n' +
        (entry.shape ? 'allowBuilds:\n  better-sqlite3: true\n  esbuild: true\n' : ''),
    );
    run(dir, 'install', '--no-frozen-lockfile', '--prefer-offline', '--strict-peer-dependencies');
    for (const name of entry.trpc ? ['trpc'] : entry.shape ? ['state', 'shape'] : ['state']) {
      for (const suffix of ['.test.mjs', '.types.ts'])
        copyFileSync('tests/consumer/' + name + suffix, join(dir, name + suffix));
    }
    const node = (...args) => execFileSync(process.execPath, args, { cwd: dir, stdio: 'inherit' });
    node('--test');
    writeFileSync(
      join(dir, 'tsconfig.json'),
      JSON.stringify({
        compilerOptions: {
          noEmit: true,
          strict: true,
          target: 'ES2022',
          module: 'NodeNext',
          types: ['node', 'react'],
          skipLibCheck: false,
        },
        include: ['*.types.ts'],
      }),
    );
    node(resolve('node_modules/typescript/bin/tsc'), '-p', 'tsconfig.json');
    console.log('Consumer passed:', entry.name);
  }
} finally {
  rmSync(folder, { recursive: true, force: true });
}
