import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { s, schema, createSchema, createSchemaBox } from 'cogsbox-shape';
import { connect } from 'cogsbox-shape/db';
import { createSqliteDb } from 'cogsbox-shape/db/sqlite';
import { createD1Db } from 'cogsbox-shape/db/cloudflare-d1';
import { createShapePlugin } from 'cogsbox-shape/state';

test('resolves installed Shape and all the public subpaths', async () => {
  for (const fn of [s.sqlite, schema, createSchemaBox, connect, createD1Db, createShapePlugin])
    assert.equal(typeof fn, 'function');
  const users = createSchema(schema({ _tableName: 'users', name: s.sqlite({ type: 'text' }) }));
  assert.deepEqual(users.toDb({ name: 'Ada' }), { name: 'Ada' });
  const db = await createSqliteDb(':memory:');
  try {
    await db.schema.createTable('users').addColumn('name', 'text').execute();
    await db.insertInto('users').values({ name: 'Ada' }).execute();
    assert.deepEqual(await db.selectFrom('users').selectAll().execute(), [{ name: 'Ada' }]);
  } finally {
    await db.destroy();
  }
});
test('runs the installed CLI on a TypeScript schema outside this workspace', () => {
  const bin = fileURLToPath(new URL('./cli.js', import.meta.resolve('cogsbox-shape')));
  writeFileSync(
    'input.ts',
    "import {schema,s} from 'cogsbox-shape'; export const schemas={users:schema({_tableName:'users',id:s.sqlite({type:'int',pk:true})})};",
  );
  execFileSync(process.execPath, [bin, 'generate-sql', 'input.ts', '-o', 'out.sql'], {
    stdio: 'inherit',
  });
  assert.match(readFileSync('out.sql', 'utf8'), /id INTEGER PRIMARY KEY/);
});
