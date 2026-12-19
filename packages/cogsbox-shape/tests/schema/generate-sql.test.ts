import { mkdtemp, rm } from 'fs/promises';
import { tmpdir } from 'os';
import { join } from 'path';
import { describe, expect, it } from 'vitest';
import { generateSQL } from '../../src/generateSQL.js';
import { createSchemaBox, s, schema } from '../../src/schema.js';

async function withOutputFile<T>(fn: (path: string) => Promise<T>) {
  const dir = await mkdtemp(join(tmpdir(), 'cogsbox-shape-sql-'));
  try {
    return await fn(join(dir, 'schema.sql'));
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

describe('generateSQL dialect columns', () => {
  it('keeps references as foreign keys before and after schema box resolution', async () => {
    const teams = schema({
      _tableName: 'teams',
      id: s.sqlite({ type: 'text', pk: true }),
    });
    const members = schema({
      _tableName: 'members',
      id: s.sqlite({ type: 'int', pk: true }),
      teamId: s.reference(() => teams.id),
    });
    const schemas = { teams, members };
    const raw = await withOutputFile((path) => generateSQL(schemas, path));
    expect(raw).toContain('teamId TEXT NOT NULL');
    expect(raw).toContain('FOREIGN KEY (teamId) REFERENCES teams(id)');
    createSchemaBox(schemas, {});
    expect(await withOutputFile((path) => generateSQL(schemas, path))).toEqual(raw);
    const noKeys = await withOutputFile((path) =>
      generateSQL(schemas, path, { includeForeignKeys: false }),
    );
    expect(noKeys).toContain('teamId TEXT NOT NULL');
    expect(noKeys).not.toContain('FOREIGN KEY');
  });
  it('generates SQLite enum columns as text with a check constraint', async () => {
    const posts = schema({
      _tableName: 'posts',
      id: s.sqlite({ type: 'int', pk: true }),
      status: s.sqlite({
        type: 'enum',
        values: ['draft', 'published', 'archived'],
        default: 'draft',
      }),
    });

    const sql = await withOutputFile((path) => generateSQL({ posts }, path));

    expect(sql).toContain('id INTEGER PRIMARY KEY');
    expect(sql).toContain(
      "status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived'))",
    );
  });

  it('generates MySQL enum columns using native ENUM', async () => {
    const posts = schema({
      _tableName: 'posts',
      id: s.mysql({ type: 'int', pk: true }),
      status: s.mysql({
        type: 'enum',
        values: ['draft', 'published', 'archived'],
      }),
    });

    const sql = await withOutputFile((path) => generateSQL({ posts }, path));

    expect(sql).toContain('id INTEGER PRIMARY KEY AUTO_INCREMENT');
    expect(sql).toContain("status ENUM('draft', 'published', 'archived') NOT NULL");
  });

  it('generates Postgres enum type DDL before table DDL', async () => {
    const posts = schema({
      _tableName: 'posts',
      id: s.postgres({ type: 'int', pk: true }),
      status: s.postgres({
        type: 'enum',
        name: 'post_status',
        values: ['draft', 'published', 'archived'],
      }),
    });

    const sql = await withOutputFile((path) => generateSQL({ posts }, path));

    expect(sql).toContain("CREATE TYPE post_status AS ENUM ('draft', 'published', 'archived');");
    expect(sql).toContain('status post_status NOT NULL');
    expect(sql.indexOf('CREATE TYPE post_status')).toBeLessThan(sql.indexOf('CREATE TABLE posts'));
  });

  it('rejects mixed SQL dialects in the same table', async () => {
    const posts = schema({
      _tableName: 'posts',
      id: s.sqlite({ type: 'int', pk: true }),
      status: s.mysql({
        type: 'enum',
        values: ['draft', 'published'],
      }),
    });

    await expect(withOutputFile((path) => generateSQL({ posts }, path))).rejects.toThrow(
      /Mixed SQL dialects/,
    );
  });

  it('generates REAL column for SQLite real type', async () => {
    const measurements = schema({
      _tableName: 'measurements',
      id: s.sqlite({ type: 'int', pk: true }),
      temperature: s.sqlite({ type: 'real' }),
      humidity: s.sqlite({ type: 'real', nullable: true }),
    });

    const sql = await withOutputFile((path) => generateSQL({ measurements }, path));

    expect(sql).toContain('id INTEGER PRIMARY KEY');
    expect(sql).toContain('temperature REAL NOT NULL');
    expect(sql).toContain('humidity REAL');
  });

  it('generates REAL for Postgres and DOUBLE for MySQL real type', async () => {
    const pgData = schema({
      _tableName: 'readings',
      id: s.postgres({ type: 'int', pk: true }),
      value: s.postgres({ type: 'real' }),
    });
    const pgSql = await withOutputFile((path) => generateSQL({ pgData }, path));
    expect(pgSql).toContain('value REAL NOT NULL');

    const myData = schema({
      _tableName: 'readings',
      id: s.mysql({ type: 'int', pk: true }),
      value: s.mysql({ type: 'real' }),
    });
    const mySql = await withOutputFile((path) => generateSQL({ myData }, path));
    expect(mySql).toContain('value DOUBLE NOT NULL');
  });
});
