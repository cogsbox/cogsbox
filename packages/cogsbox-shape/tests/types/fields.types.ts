import { describe, it } from 'vitest';
import { expectTypeOf } from 'expect-type';

import { s, schema, createSchemaBox } from '../../src/schema.js';
import z from 'zod';

describe('Schema Builder Type Tests (with expect-type)', () => {
  describe('Basic Field Definitions', () => {
    it('should correctly type a simple varchar field', () => {
      const nameField = s.sqlite({ type: 'varchar' });
      expectTypeOf(nameField.config.zodSqlSchema).toEqualTypeOf<z.ZodString>();
    });

    it('should correctly type a nullable integer field', () => {
      const ageField = s.sqlite({ type: 'int', nullable: true });
      expectTypeOf(ageField.config.zodClientCheckedSchema).toEqualTypeOf<
        z.ZodNullable<z.ZodNumber>
      >();
    });

    it('should correctly type a primary key field', () => {
      const idField = s.sqlite({ type: 'int', pk: true });
      expectTypeOf(idField.config.zodSqlSchema).toEqualTypeOf<z.ZodNumber>();
    });

    it('should correctly type an enum field', () => {
      const statusField = s.sqlite({
        type: 'enum',
        values: ['draft', 'published', 'archived'],
      });

      type Status = z.infer<typeof statusField.config.zodSqlSchema>;
      expectTypeOf<Status>().toEqualTypeOf<'draft' | 'published' | 'archived'>();
    });

    it('should correctly type a real (float) field', () => {
      const tempField = s.sqlite({ type: 'real' });
      expectTypeOf(tempField.config.zodSqlSchema).toEqualTypeOf<z.ZodNumber>();
    });

    it('should correctly type a nullable real field', () => {
      const nullableReal = s.sqlite({ type: 'real', nullable: true });
      expectTypeOf(nullableReal.config.zodClientCheckedSchema).toEqualTypeOf<
        z.ZodNullable<z.ZodNumber>
      >();
    });
  });

  describe('Chainable Methods', () => {
    it('should create a union type when .client provides a different type', () => {
      const idField = s.sqlite({ type: 'int', pk: true }).client({
        value: () => 'temp-uuid-123',
        schema: z.literal('temp-uuid-123'),
      });
      type InferredClient = z.infer<typeof idField.config.zodClientCheckedSchema>;
      expectTypeOf<InferredClient>().toEqualTypeOf<number | 'temp-uuid-123'>();
    });

    it('should NOT create a union type when .client provides the same type', () => {
      const countField = s.sqlite({ type: 'int' }).client({ value: () => 0, schema: z.number() });
      type InferredClient = z.infer<typeof countField.config.zodClientCheckedSchema>;
      expectTypeOf<InferredClient>().toEqualTypeOf<number>();
    });

    it('should correctly override the client schema with .client()', () => {
      const statusField = s.sqlite({ type: 'int' }).client(() => z.boolean());
      type InferredSql = z.infer<typeof statusField.config.zodSqlSchema>;
      type InferredClient = z.infer<typeof statusField.config.zodClientSchema>;
      type InferredClientChecked = z.infer<typeof statusField.config.zodClientCheckedSchema>;
      expectTypeOf<InferredSql>().toEqualTypeOf<number>();
      expectTypeOf<InferredClient>().toEqualTypeOf<boolean>();
      expectTypeOf<InferredClientChecked>().toEqualTypeOf<number | boolean>();
    });

    it('should add validation to client schema with .client()', () => {
      const nameField = s
        .sqlite({ type: 'varchar' })
        .client({ value: 'John' })
        .clientCheck((tools) => tools.client.min(3));
      type InferredClient = z.infer<typeof nameField.config.zodClientCheckedSchema>;
      expectTypeOf<InferredClient>().toEqualTypeOf<string>();
    });

    it('should chain .client().clientCheck().server() correctly', () => {
      const nameField = s
        .sqlite({ type: 'varchar' })
        .client({ value: '' })
        .clientCheck((tools) => tools.client.min(3))
        .server((tools) => tools.client.min(5));
      type InferredClient = z.infer<typeof nameField.config.zodClientCheckedSchema>;
      type InferredServer = z.infer<typeof nameField.config.zodValidationSchema>;
      expectTypeOf<InferredClient>().toEqualTypeOf<string>();
      expectTypeOf<InferredServer>().toEqualTypeOf<string>();
    });
  });

  describe('`createSchemaBoxRegistry` Integration with Relations', () => {
    // 1. Define schemas with placeholders
    const users = schema({
      _tableName: 'users',
      id: s.sqlite({ type: 'int', pk: true }).client({
        value: () => 'new-user' as const,
        schema: z.literal('new-user'),
      }),
      posts: s.hasMany(),
    });

    const posts = schema({
      _tableName: 'posts',
      id: s.sqlite({ type: 'int', pk: true }),
      isPublished: s.sqlite({ type: 'int' }).client(() => z.boolean()),
      authorId: s.reference(() => users.id),
    });

    // 2. Create the registry and resolve relations
    const box = createSchemaBox(
      { users, posts },
      {
        users: {
          posts: { fromKey: 'id', toKey: posts.authorId },
        },
      },
    );

    const finalPostResult = box.posts.schemas;

    it('should correctly handle reference types', () => {
      type PostClient = z.infer<typeof finalPostResult.clientChecked>;
      // The authorId should be a union of the DB type (number) and the initial state of the referenced field
      expectTypeOf<PostClient['authorId']>().toEqualTypeOf<'new-user' | number>();
    });
  });
});
