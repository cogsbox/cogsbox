import { expect, describe, it } from 'vitest';
import { expectTypeOf } from 'expect-type';

import { s, schema, createSchemaBox } from '../../src/schema.js';
import z from 'zod';

describe('derive - computed fields', () => {
  const users = schema({
    _tableName: 'users',
    id: s.sqlite({ type: 'int', pk: true }),
    fullName: s.client(''),
    firstName: s.sqlite({ type: 'varchar' }).client({ value: 'John' }),
    lastName: s.sqlite({ type: 'varchar' }).client({ value: 'Doe' }),
  }).derive({
    forClient: {
      fullName: (row) => `${row.firstName} ${row.lastName}`,
    },
  });

  const box = createSchemaBox({ users }, { users: {} });

  it('should add derived fields to defaults', () => {
    const defaults = box.users.defaults;
    expect(defaults.fullName).toBe('John Doe');
  });

  it('should compute derived fields in toClient', () => {
    const { toClient } = box.users.transforms;
    const dbData = { id: 1, firstName: 'Jane', lastName: 'Smith' };
    const result = toClient(dbData as any);
    expect(result.fullName).toBe('Jane Smith');
  });

  it('should NOT include derived fields in sql schema', () => {
    const sqlKeys = Object.keys(box.users.schemas.sql.shape);
    expect(sqlKeys).not.toContain('fullName');
  });

  it('should include derived fields in client schema', () => {
    type ClientShape = z.infer<typeof box.users.schemas.clientChecked>;
    expectTypeOf<ClientShape>().toHaveProperty('fullName');
  });

  it('should work with multiple derived fields', () => {
    const products = schema({
      _tableName: 'products',
      id: s.sqlite({ type: 'int', pk: true }),
      price: s.sqlite({ type: 'int' }).client({ value: 100 }),
      quantity: s.sqlite({ type: 'int' }).client({ value: 5 }),
      total: s.client(0),
      formattedPrice: s.client(''),
    }).derive({
      forClient: {
        total: (row) => row.price * row.quantity,
        formattedPrice: (row) => `$${row.price}`,
      },
    });

    const box = createSchemaBox({ products }, { products: {} });
    const defaults = box.products.defaults;

    expect(defaults.total).toBe(500);
    expect(defaults.formattedPrice).toBe('$100');
  });

  it('should track dependencies for forDb derived fields', () => {
    const contacts = schema({
      _tableName: 'contacts',
      id: s.sqlite({ type: 'int', pk: true }),
      firstName: s.sqlite({ type: 'varchar' }).client({ value: 'John' }),
      lastName: s.sqlite({ type: 'varchar' }).client({ value: 'Doe' }),
      searchName: s.sqlite({ type: 'varchar', sqlOnly: true }),
    }).derive({
      forDb: {
        searchName: (row) => `${row.firstName} ${row.lastName}`.trim().toLowerCase(),
      },
    });

    const contactBox = createSchemaBox({ contacts }, { contacts: {} });

    expect(contactBox.contacts.deriveDependencies.searchName).toEqual(['firstName', 'lastName']);
    expect(
      contactBox.contacts.transforms.parseForDb({
        id: 1,
        firstName: 'Ada',
        lastName: 'Lovelace',
      }),
    ).toMatchObject({ searchName: 'ada lovelace' });
  });

  it('should allow forDb derived fields on visible DB columns', () => {
    const contacts = schema({
      _tableName: 'contacts',
      id: s.sqlite({ type: 'int', pk: true }),
      firstName: s.sqlite({ type: 'varchar' }).client({ value: 'John' }),
      lastName: s.sqlite({ type: 'varchar' }).client({ value: 'Doe' }),
      fullName: s.sqlite({ type: 'varchar' }).client({ value: '' }),
    }).derive({
      forDb: {
        fullName: (row) => `${row.firstName} ${row.lastName}`.trim(),
      },
    });

    const contactBox = createSchemaBox({ contacts }, { contacts: {} });

    expect(
      contactBox.contacts.transforms.parseForDb({
        id: 1,
        firstName: 'Ada',
        lastName: 'Lovelace',
        fullName: 'stale',
      }),
    ).toMatchObject({ fullName: 'Ada Lovelace' });
  });
});
