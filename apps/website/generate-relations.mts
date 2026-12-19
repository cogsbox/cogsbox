import { mkdtemp, readFile, rm, rmdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { openDatabase } from './src/example/relations/database.ts';
import { generateSQL } from '../../packages/cogsbox-shape/src/generateSQL.ts';
import { schemas } from './src/example/relations/teams/schema.ts';
import { schemas as tasks } from './src/example/relations/teams/tasks.ts';
import { schemas as profiles } from './src/example/relations/teams/profiles.ts';
import { schemas as tags } from './src/example/relations/teams/tags.ts';
import { query as Many } from './src/example/relations/teams/Many.ts';
import { query as One } from './src/example/relations/teams/One.ts';
import { query as Profile } from './src/example/relations/teams/Profile.ts';
import { query as Junction } from './src/example/relations/teams/Junction.ts';
import { query as Nested } from './src/example/relations/teams/Nested.ts';
import { query as Views } from './src/example/relations/teams/Views.ts';
import { query as Defaults } from './src/example/relations/teams/Defaults.ts';

const root = new URL('./src/example/relations/', import.meta.url);
const dir = await mkdtemp(join(tmpdir(), 'cogsbox-relations-'));
const path = join(dir, 'examples.sqlite');
const ddl = join(dir, 'schema.sql');
async function save(name: string, value: unknown) {
  const file = new URL(name, root);
  const json = JSON.stringify(value, null, 2) + '\n';
  const previous = await readFile(file, 'utf8').catch((error: NodeJS.ErrnoException) => {
    if (error.code !== 'ENOENT') throw error;
    return '';
  });
  if (previous.replaceAll('\r\n', '\n') === json) return;
  if (process.argv.includes('--check')) throw new Error('Regenerate ' + name);
  await writeFile(file, json);
}
const stages = [
  { file: 'rows', schemas, queries: { Many, One } },
  { file: 'tasks', schemas: tasks, queries: { Nested, Views, Defaults } },
  { file: 'profiles', schemas: profiles, queries: { Profile } },
  { file: 'tags', schemas: tags, queries: { Junction } },
];

async function prepare(stage: (typeof stages)[number]) {
  const sql = await generateSQL(stage.schemas, ddl);
  const inserts = await readFile(new URL('teams/' + stage.file + '.sql', root), 'utf8');
  const seed = new DatabaseSync(path);
  const tables: Record<string, unknown[]> = {};
  try {
    seed.exec(sql);
    seed.exec(inserts);
    for (const { _tableName } of Object.values(stage.schemas)) {
      tables[_tableName] = seed.prepare('SELECT * FROM "' + _tableName + '" ORDER BY rowid').all();
    }
  } finally {
    seed.close();
  }
  return { sql, tables, inserts: inserts.trim().replaceAll('\r\n', '\n') };
}

try {
  const database: Record<string, Awaited<ReturnType<typeof prepare>>> = {};
  const results: Record<string, unknown> = {};
  for (const stage of stages) {
    database[stage.file] = await prepare(stage);
    const db = await openDatabase(path);
    try {
      for (const [key, query] of Object.entries(stage.queries)) results[key] = await query(db);
    } finally {
      await db.destroy();
    }
  }
  await save('database.json', database);
  await save('results.json', results);
} finally {
  await rm(path, { force: true });
  await rm(ddl, { force: true });
  await rmdir(dir);
}
