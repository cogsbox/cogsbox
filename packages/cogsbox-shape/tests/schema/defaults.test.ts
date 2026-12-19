import { expect, describe, it } from 'vitest';

import { s, schema, createSchemaBox } from '../../src/schema.js';
import z from 'zod';

describe('Client defaults and transforms', () => {
  const userSchema = schema({
    _tableName: 'users',

    id: s.sqlite({ type: 'int', pk: true }).client({
      value: () => `temp_${Math.random().toString(36).substr(2, 9)}`,
      schema: z.string(),
    }),

    email: s
      .sqlite({ type: 'varchar', length: 255 })
      .server(() => z.email('Invalid email address')),

    isActive: s
      .sqlite({ type: 'int' })
      .client(() => z.boolean())
      .transform({
        toClient: (val) => val === 1,
        toDb: (val) => (val ? 1 : 0),
      }),

    role: s.sqlite({ type: 'varchar' }).client({
      value: 'user',
      schema: z.enum(['user', 'admin']),
    }),
  });

  const box = createSchemaBox({ users: userSchema }, { users: {} });
  const { transforms } = box.users;
  const defaults = box.users.generateDefaults();

  it('should infer schema-only client defaults without running toClient', () => {
    expect(defaults.isActive).toBe(false);
    expect(typeof defaults.isActive).toBe('boolean');
  });

  it('should correctly transform defaults to db format', () => {
    const dbVersion = transforms.toDb(defaults);
    expect(dbVersion.isActive).toBe(0);
    expect(typeof dbVersion.isActive).toBe('number');

    const clientVersion = transforms.toClient(dbVersion);
    expect(clientVersion.isActive).toBe(false);
    expect(typeof clientVersion.isActive).toBe('boolean');
  });

  it('should prefer explicit client defaults over inferred defaults', () => {
    const explicitDefaults = createSchemaBox(
      {
        users: schema({
          _tableName: 'users',
          score: s.sqlite({ type: 'int' }).client({
            value: 7,
            schema: z.number().min(0),
          }),
          isActive: s.sqlite({ type: 'int' }).client({
            value: true,
            schema: z.boolean(),
          }),
        }),
      },
      { users: {} },
    ).users.generateDefaults();

    expect(explicitDefaults.score).toBe(7);
    expect(explicitDefaults.isActive).toBe(true);
  });

  it('should not use toClient while generating defaults', () => {
    const defaults = createSchemaBox(
      {
        users: schema({
          _tableName: 'users',
          isActive: s
            .sqlite({ type: 'int' })
            .client(() => z.boolean())
            .transform({
              toClient: () => {
                throw new Error('toClient should not run for defaults');
              },
              toDb: (value) => (value ? 1 : 0),
            }),
        }),
      },
      { users: {} },
    ).users.generateDefaults();

    expect(defaults.isActive).toBe(false);
  });
});

describe('UUID generation in initialState', () => {
  it('should call value function with uuid tool', () => {
    const field = s.sqlite({ type: 'int', pk: true }).client({
      value: ({ uuid }) => uuid(),
      schema: z.string(),
      clientPk: true,
    });

    expect(typeof field.config.initialValue).toBe('function');
    const result = (field.config.initialValue as any)({
      uuid: () => 'test-uuid',
    });
    expect(typeof result).toBe('string');
    expect(result.length).toBeGreaterThan(0);
  });
});
