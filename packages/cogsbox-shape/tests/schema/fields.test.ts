import { expect, describe, it } from 'vitest';

import { s, schema, createSchemaBox } from '../../src/schema.js';
import z from 'zod';

describe('Schema Builder Runtime Behavior', () => {
  describe('Default Value Generation', () => {
    // Define the schema using the new builder syntax
    const defaultsSchema = schema({
      _tableName: 'defaults',
      fromInitialState: s.sqlite({ type: 'varchar' }).client({
        value: () => 'from-initial-state',
        schema: z.string(),
      }),
      fromSqlDefault: s.sqlite({ type: 'int', default: 99 }),
      isNullable: s.sqlite({ type: 'boolean', nullable: true }),
      hasNoDefault: s.sqlite({ type: 'int' }),
    });

    // Process it with the registry
    const box = createSchemaBox(
      { defaults: defaultsSchema },
      {
        defaults: {},
      },
    );
    const defaults = box.defaults.defaults;

    it('should get default from .client()', () => {
      expect(defaults.fromInitialState).toBe('from-initial-state');
    });

    it('should get default from SQL config', () => {
      expect(defaults.fromSqlDefault).toBe(99);
    });

    it('should default a nullable field to null', () => {
      expect(defaults.isNullable).toBeNull();
    });

    it('should use the generated default (e.g., 0 for int) when none is provided', () => {
      expect(defaults.hasNoDefault).toBe(0);
    });
  });

  describe('Schema Parsing, Validation, and Transformation', () => {
    const complexSchemaDef = schema({
      _tableName: 'complex',
      id: s.sqlite({ type: 'int', pk: true }),
      status: s
        .sqlite({ type: 'int' }) // DB: 0=Inactive, 1=Active
        .client(() => z.enum(['inactive', 'active'])) // Client: "inactive" | "active"
        .transform({
          toClient: (dbValue) => (dbValue === 1 ? 'active' : 'inactive'),
          toDb: (clientValue) => (clientValue === 'active' ? 1 : 0),
        }),
      name: s.sqlite({ type: 'varchar' }).server(({ sql }) => sql.min(3, 'Name is too short')),
    });

    // Use the new registry to process the schema
    const box = createSchemaBox(
      { complex: complexSchemaDef },
      {
        complex: {},
      },
    );
    const { client: clientChecked, sql, server } = box.complex.schemas;
    const { toClient, toDb } = box.complex.transforms;
    it('should correctly transform a DB object to a Client object', () => {
      const dbData = { id: 1, status: 1, name: 'Test' };
      const clientResult = toClient(dbData);
      expect(clientResult.status).toBe('active');
      expect(() => clientChecked.parse(clientResult)).not.toThrow();
    });

    it('should correctly transform a Client object to a DB object', () => {
      const clientData = { id: 1, status: 'inactive', name: 'Test' } as const;
      const dbResult = toDb(clientData);
      expect(dbResult.status).toBe(0);
      expect(() => sql.parse(dbResult)).not.toThrow();
    });

    it('should still use the validationSchema for pure validation', () => {
      const invalidClientData = { id: 1, status: 'inactive', name: 'ab' };
      const result = server.safeParse(invalidClientData);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error!.issues[0]!.message).toBe('Name is too short');
      }
    });
  });
});

describe('Tools params are actual Zod schemas at runtime', () => {
  it('should provide actual Zod schemas as tools in .client()', () => {
    let capturedTools: Record<string, unknown> | undefined;

    s.sqlite({ type: 'varchar' })
      .client({ value: 'test' })
      .clientCheck((tools) => {
        capturedTools = {
          sql: tools.sql,
          client: tools.client,
          clientCheck: tools.clientCheck,
        };
        return tools.clientCheck;
      });

    expect(capturedTools).toBeDefined();
    expect(capturedTools!.sql).toBeInstanceOf(z.ZodType);
    expect(typeof (capturedTools!.sql as z.ZodType).parse).toBe('function');
    expect(typeof (capturedTools!.sql as z.ZodType).safeParse).toBe('function');

    expect(capturedTools!.client).toBeInstanceOf(z.ZodType);
    expect(typeof (capturedTools!.client as z.ZodType).parse).toBe('function');

    expect(capturedTools!.clientCheck).toBeInstanceOf(z.ZodType);
    expect(typeof (capturedTools!.clientCheck as z.ZodType).parse).toBe('function');
  });

  it('should provide actual Zod schemas as tools in .server()', () => {
    let capturedTools: Record<string, unknown> | undefined;

    s.sqlite({ type: 'varchar' })
      .client({ value: 'test' })
      .clientCheck((tools) => tools.client)
      .server((tools) => {
        capturedTools = {
          sql: tools.sql,
          client: tools.client,
          clientCheck: tools.clientCheck,
        };
        return tools.clientCheck;
      });

    expect(capturedTools).toBeDefined();
    expect(capturedTools!.sql).toBeInstanceOf(z.ZodType);
    expect(capturedTools!.client).toBeInstanceOf(z.ZodType);
    expect(capturedTools!.clientCheck).toBeInstanceOf(z.ZodType);
  });

  it('should allow calling Zod methods on tools params in .client()', () => {
    let clientSchema: z.ZodString | undefined;

    s.sqlite({ type: 'varchar' })
      .client({ value: '' })
      .clientCheck((tools) => {
        clientSchema = tools.client;
        const validated = tools.client.min(3);
        expect(validated.safeParse('ab').success).toBe(false);
        expect(validated.safeParse('abc').success).toBe(true);
        return validated;
      });

    expect(clientSchema).toBeInstanceOf(z.ZodString);
  });

  it('should allow calling Zod methods on tools params in .server()', () => {
    let serverClientSchema: z.ZodString | undefined;

    s.sqlite({ type: 'varchar' })
      .client({ value: '' })
      .clientCheck((tools) => tools.client.min(3))
      .server((tools) => {
        serverClientSchema = tools.client;
        const validated = tools.client.min(5);
        expect(validated.safeParse('abcd').success).toBe(false);
        expect(validated.safeParse('abcde').success).toBe(true);
        return validated;
      });

    expect(serverClientSchema).toBeInstanceOf(z.ZodString);
  });

  it('should provide correct Zod types for numeric fields in tools', () => {
    let capturedSql: unknown;
    let capturedInput: unknown;

    s.sqlite({ type: 'int' })
      .client({ value: 0 })
      .clientCheck((tools) => {
        capturedSql = tools.sql;
        capturedInput = tools.client;
        return tools.client;
      });

    expect(capturedSql).toBeInstanceOf(z.ZodNumber);
    expect((capturedSql as z.ZodNumber).parse(42)).toBe(42);

    expect(capturedInput).toBeInstanceOf(z.ZodNumber);
    expect((capturedInput as z.ZodNumber).parse(0)).toBe(0);
  });

  it('should provide correct Zod types for boolean fields in tools', () => {
    let capturedInput: unknown;

    s.sqlite({ type: 'int' })
      .client(() => z.boolean())
      .clientCheck((tools) => {
        capturedInput = tools.client;
        return tools.client;
      });

    expect(capturedInput).toBeInstanceOf(z.ZodBoolean);
    expect((capturedInput as z.ZodBoolean).parse(true)).toBe(true);
    expect((capturedInput as z.ZodBoolean).safeParse('not bool').success).toBe(false);
  });

  it('should allow nullable() and other modifiers on tools params', () => {
    let capturedInput: unknown;

    s.sqlite({ type: 'varchar', nullable: true })
      .client({ value: null, schema: z.string().nullable() })
      .clientCheck((tools) => {
        capturedInput = tools.client;
        expect(tools.client.safeParse(null).success).toBe(true);
        expect(tools.client.safeParse('hello').success).toBe(true);
        return tools.client;
      });

    expect(capturedInput).toBeInstanceOf(z.ZodNullable);
  });
});
