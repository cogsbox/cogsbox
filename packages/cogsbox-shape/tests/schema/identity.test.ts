import { expect, describe, it } from 'vitest';
import { expectTypeOf } from 'expect-type';

import { s, schema, createSchemaBox } from '../../src/schema.js';
import z from 'zod';

describe('Missing properties - parseForDb, parseFromDb, pk, clientPk, isClientRecord', () => {
  const users = schema({
    _tableName: 'users',
    id: s.sqlite({ type: 'int', pk: true }).client({
      value: ({ uuid }) => uuid(),
      schema: z.string(),
      clientPk: true,
    }),
    name: s.sqlite({ type: 'varchar' }).client({ value: 'John' }),
    isActive: s
      .sqlite({ type: 'int' })
      .client(() => z.boolean())
      .transform({
        toClient: (val) => val === 1,
        toDb: (val) => (val ? 1 : 0),
      }),
    email: s.sqlite({ type: 'varchar', field: 'email_address' }),
    posts: s.hasMany({ count: 1 }),
  });

  const posts = schema({
    _tableName: 'posts',
    id: s.sqlite({ type: 'int', pk: true }),
    title: s.sqlite({ type: 'varchar' }).client({ value: 'Untitled' }),
    authorId: s.reference(() => users.id),
  });

  const box = createSchemaBox(
    { users, posts },
    {
      users: {
        posts: { fromKey: 'id', toKey: posts.authorId },
      },
    },
  );

  describe('DB Field Key Mapping (field property)', () => {
    it("should correctly map 'field' property to sqlSchema types and runtime shapes", () => {
      type SqlShape = z.infer<typeof box.users.schemas.sql>;
      expectTypeOf<SqlShape>().toHaveProperty('email_address');
      expectTypeOf<SqlShape>().not.toHaveProperty('email');

      type ClientShape = z.infer<typeof box.users.schemas.clientChecked>;
      expectTypeOf<ClientShape>().toHaveProperty('email');
      expectTypeOf<ClientShape>().not.toHaveProperty('email_address');

      const sqlKeys = Object.keys(box.users.schemas.sql.shape);
      expect(sqlKeys).toContain('email_address');
      expect(sqlKeys).not.toContain('email');

      const clientKeys = Object.keys(box.users.schemas.clientChecked.shape);
      expect(clientKeys).toContain('email');
      expect(clientKeys).not.toContain('email_address');
    });

    it('parseForDb should return an object with the DB keys typed correctly', () => {
      const clientData = {
        id: 1,
        name: 'Alice',
        isActive: true,
        email: 'alice@test.com',
      };

      const dbData = box.users.transforms.parseForDb(clientData);

      expectTypeOf(dbData).toHaveProperty('email_address');
      expectTypeOf(dbData).not.toHaveProperty('email');

      expect(dbData.email_address).toBe('alice@test.com');
      expect((dbData as any).email).toBeUndefined();
    });
  });

  describe('pk and clientPk', () => {
    it('should expose pk array on base schema', () => {
      expect(box.users.pk).toEqual(['id']);
      expect(box.posts.pk).toEqual(['id']);
    });

    it('should expose clientPk array for fields with clientPk: true', () => {
      expect(box.users.clientPk).toEqual(['id']);
    });

    it('should inherit clientPk on reference fields', () => {
      expect(box.posts.clientPk).toEqual(['authorId']);
    });
  });

  describe('isClientRecord', () => {
    it('should auto-detect client records when clientPk is string but sql is int', () => {
      expect(box.users.isClientRecord).toBeDefined();
      expect(typeof box.users.isClientRecord).toBe('function');

      expect(box.users.isClientRecord!({ id: 'some-uuid', name: 'Test' })).toBe(true);
      expect(box.users.isClientRecord!({ id: 42, name: 'Test' })).toBe(false);
    });

    it('should also have isClientRecord on posts due to inherited clientPk from reference', () => {
      expect(box.posts.isClientRecord).toBeDefined();
      expect(typeof box.posts.isClientRecord).toBe('function');
    });
  });

  describe('parseFromDb and parseForDb', () => {
    it('should map DB column names to client keys on parseFromDb', () => {
      const dbRow = {
        id: 1,
        name: 'Alice',
        isActive: 1,
        email_address: 'a@b.com',
      };
      const result = box.users.transforms.parseFromDb(dbRow);
      expect(result.email).toBe('a@b.com');
      expect(result.isActive).toBe(true);
    });

    it('should map client keys to DB column names on parseForDb', () => {
      const clientData = {
        id: 1,
        name: 'Alice',
        isActive: true,
        email: 'a@b.com',
      };
      const result = box.users.transforms.parseForDb(clientData);
      expect(result.isActive).toBe(1);
      expect(result.email_address).toBe('a@b.com');
    });
  });
});

// =======================================================
// NEW TEST SUITE: Smart ClientPK & Mapped DB Keys Logic
// =======================================================
describe('Smart clientPk and isClientRecord logic', () => {
  const smartSchema = schema({
    _tableName: 'smart_table',
    // 1. Auto-detect function execution
    id: s.sqlite({ type: 'int', pk: true }).client({
      value: ({ uuid }) => uuid(),
      schema: z.string(),
      clientPk: true, // Should auto-detect by dummy-executing the uuid factory
    }),
    // 2. Custom function + mapped db key
    mappedId: s.sqlite({ type: 'int', field: 'db_mapped_id' }).client({
      value: 'temp_999',
      schema: z.string(),
      clientPk: (val) => typeof val === 'string' && val.startsWith('temp_'),
    }),
  });

  const smartBox = createSchemaBox(
    { smart: smartSchema },
    {
      smart: {},
    },
  );

  it('should auto-detect client records by dummy-executing the factory function', () => {
    // Because value: ({ uuid }) => uuid() returns a string, the system should auto-infer `typeof val === "string"`
    expect(smartBox.smart.isClientRecord({ id: 'some-uuid-123' })).toBe(true);
    expect(smartBox.smart.isClientRecord({ id: 1 })).toBe(false);
  });

  it('should use a custom checker function if provided to clientPk', () => {
    // Valid custom format
    expect(smartBox.smart.isClientRecord({ mappedId: 'temp_abc' })).toBe(true);
    // Invalid custom format (doesn't start with temp_)
    expect(smartBox.smart.isClientRecord({ mappedId: 'invalid_abc' })).toBe(false);
    // Integer is not a client record
    expect(smartBox.smart.isClientRecord({ mappedId: 42 })).toBe(false);
  });

  it('should safely check BOTH the client key and the db key at runtime', () => {
    // Provide ONLY the client key
    expect(smartBox.smart.isClientRecord({ mappedId: 'temp_client' })).toBe(true);

    // Provide ONLY the db key (how it might look coming straight from a SQL query)
    expect(smartBox.smart.isClientRecord({ db_mapped_id: 'temp_db' })).toBe(true);

    // Ensure failures correctly resolve when testing either key
    expect(smartBox.smart.isClientRecord({ mappedId: 100 })).toBe(false);
    expect(smartBox.smart.isClientRecord({ db_mapped_id: 100 })).toBe(false);
  });
});
