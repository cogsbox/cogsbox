import { expect, describe, it } from 'vitest';
import { expectTypeOf } from 'expect-type';

import { s, schema, createSchemaBox } from '../../src/schema.js';
import z from 'zod';

describe('sqlOnly fields', () => {
  const users = schema({
    _tableName: 'users',
    id: s.sqlite({ type: 'int', pk: true }).client({
      value: () => 'user-123',
      schema: z.string(),
    }),
    name: s.sqlite({ type: 'varchar' }).client({ value: 'John' }),
    internalToken: s.sqlite({ type: 'varchar', sqlOnly: true }),
  });

  const box = createSchemaBox({ users }, { users: {} });

  it('should exclude sqlOnly fields from client schema', () => {
    type ClientShape = z.infer<typeof box.users.schemas.clientChecked>;
    expectTypeOf<ClientShape>().not.toHaveProperty('internalToken');

    const clientKeys = Object.keys(box.users.schemas.clientChecked.shape);
    expect(clientKeys).not.toContain('internalToken');
  });

  it('should include sqlOnly fields in sql schema', () => {
    type SqlShape = z.infer<typeof box.users.schemas.sql>;
    expectTypeOf<SqlShape>().toHaveProperty('internalToken');

    const sqlKeys = Object.keys(box.users.schemas.sql.shape);
    expect(sqlKeys).toContain('internalToken');
  });

  it('should exclude sqlOnly fields from defaults', () => {
    const defaults = box.users.defaults;
    expect(defaults).not.toHaveProperty('internalToken');
  });

  it('should exclude sqlOnly fields from toClient output', () => {
    const { toClient } = box.users.transforms;
    const dbData = { id: 1, name: 'John', internalToken: 'secret' };
    const result = toClient(dbData);
    expect(result).not.toHaveProperty('internalToken');
  });

  it('should NOT include sqlOnly fields in toDb output', () => {
    const { toDb } = box.users.transforms;
    const clientData = { id: '1', name: 'John' };
    const result = toDb(clientData);
    expect(result).not.toHaveProperty('internalToken');
  });
});

describe('SQL enum fields', () => {
  const posts = schema({
    _tableName: 'posts',
    id: s.sqlite({ type: 'int', pk: true }),
    status: s.sqlite({
      type: 'enum',
      values: ['draft', 'published', 'archived'],
      default: 'draft',
    }),
    nullableStatus: s.sqlite({
      type: 'enum',
      values: ['draft', 'published'],
      nullable: true,
    }),
  });

  const box = createSchemaBox({ posts }, { posts: {} });

  it('should validate enum values in sql, client, and server schemas', () => {
    expect(box.posts.schemas.sql.shape.status.parse('published')).toBe('published');
    expect(box.posts.schemas.clientChecked.shape.status.parse('archived')).toBe('archived');
    expect(box.posts.schemas.server.shape.status.parse('draft')).toBe('draft');
    expect(() => box.posts.schemas.server.shape.status.parse('deleted')).toThrow();
  });

  it('should use enum defaults and nullable enum defaults', () => {
    expect(box.posts.defaults.status).toBe('draft');
    expect(box.posts.defaults.nullableStatus).toBeNull();
  });

  it('should parse enum data for db writes', () => {
    expect(
      box.posts.transforms.parseForDb({
        id: 1,
        status: 'published',
        nullableStatus: null,
      }),
    ).toEqual({ id: 1, status: 'published', nullableStatus: null });
  });
});

describe('SQLite field parsing', () => {
  it('parses an enum field', () => {
    const statusField = s.sqlite({
      type: 'enum',
      values: ['draft', 'published', 'archived'],
    });

    expect(statusField.config.zodSqlSchema.parse('draft')).toBe('draft');
    expect(() => statusField.config.zodSqlSchema.parse('deleted')).toThrow();
  });

  it('parses a real (float) field', () => {
    const tempField = s.sqlite({ type: 'real' });
    expect(tempField.config.zodSqlSchema.parse(3.14)).toBe(3.14);
  });

  it('parses a nullable real field', () => {
    const nullableReal = s.sqlite({ type: 'real', nullable: true });
    expect(nullableReal.config.zodSqlSchema.parse(null)).toBeNull();
    expect(nullableReal.config.zodSqlSchema.parse(2.5)).toBe(2.5);
  });
});
