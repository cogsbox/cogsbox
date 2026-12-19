import { it, expect } from 'vitest';
it('exports the SQLite driver from the public subpath', async () => {
  const { createSqliteDb: createDb } = await import('cogsbox-shape/db/sqlite');
  expect(createDb).toBeTypeOf('function');
});
