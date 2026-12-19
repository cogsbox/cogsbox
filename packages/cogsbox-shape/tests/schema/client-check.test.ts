import { expect, describe, it } from 'vitest';

import { s, schema, createSchemaBox } from '../../src/schema.js';
import z from 'zod';

describe('client vs clientChecked schema divergence after .clientCheck()', () => {
  it('should retain unmodified client schema after .clientCheck() adds .min()', () => {
    const nameField = s
      .sqlite({ type: 'varchar' })
      .client({ value: 'John' })
      .clientCheck((tools) => tools.client.min(3));

    const clientSchema = nameField.config.zodClientSchema;
    const clientCheckedSchema = nameField.config.zodClientCheckedSchema;

    expect(clientSchema.safeParse('ab').success).toBe(true);
    expect(clientCheckedSchema.safeParse('ab').success).toBe(false);
    expect(clientCheckedSchema.safeParse('abc').success).toBe(true);
  });

  it('should diverge at box schema level after .clientCheck()', () => {
    const users = schema({
      _tableName: 'users',
      id: s.sqlite({ type: 'int', pk: true }),
      name: s
        .sqlite({ type: 'varchar' })
        .client({ value: '' })
        .clientCheck((tools) => tools.client.min(3)),
    });

    const box = createSchemaBox({ users }, { users: {} });

    expect(box.users.schemas.client.shape.name.safeParse('ab').success).toBe(true);
    expect(box.users.schemas.clientChecked.shape.name.safeParse('ab').success).toBe(false);
    expect(box.users.schemas.clientChecked.shape.name.safeParse('abc').success).toBe(true);
  });

  it('should apply .email() only to clientChecked schema, not client', () => {
    const nameField = s
      .sqlite({ type: 'varchar' })
      .client({ value: '' })
      .clientCheck((tools) => tools.client.email());

    expect(nameField.config.zodClientSchema.safeParse('not-an-email').success).toBe(true);
    expect(nameField.config.zodClientCheckedSchema.safeParse('not-an-email').success).toBe(false);
    expect(nameField.config.zodClientCheckedSchema.safeParse('a@b.com').success).toBe(true);
  });

  it('should apply .max() only to clientChecked schema, not client', () => {
    const countField = s
      .sqlite({ type: 'int' })
      .client({ value: () => 0, schema: z.number() })
      .clientCheck((tools) => tools.client.max(100));

    expect(countField.config.zodClientSchema.safeParse(200).success).toBe(true);
    expect(countField.config.zodClientCheckedSchema.safeParse(200).success).toBe(false);
    expect(countField.config.zodClientCheckedSchema.safeParse(50).success).toBe(true);
  });

  it('should produce different schemas across all three layers: client, clientChecked, server', () => {
    const nameField = s
      .sqlite({ type: 'varchar' })
      .client({ value: '' })
      .clientCheck((tools) => tools.client.min(3))
      .server((tools) => tools.client.min(5));

    expect(nameField.config.zodClientSchema.safeParse('a').success).toBe(true);
    expect(nameField.config.zodClientCheckedSchema.safeParse('a').success).toBe(false);
    expect(nameField.config.zodClientCheckedSchema.safeParse('abc').success).toBe(true);
    expect(nameField.config.zodValidationSchema.safeParse('abc').success).toBe(false);
    expect(nameField.config.zodValidationSchema.safeParse('abcde').success).toBe(true);
  });

  it('keeps the client input schema separate from the checked schema', () => {
    const field = s
      .sqlite({ type: 'varchar' })
      .client({ value: 'x' })
      .clientCheck((tools) => {
        expect(tools.client.safeParse('x').success).toBe(true);
        return tools.client.min(3);
      });

    expect(field.config.zodClientSchema).toBeDefined();
    expect(field.config.zodClientCheckedSchema).toBeDefined();
    expect(field.config.zodClientSchema).not.toBe(field.config.zodClientCheckedSchema);
  });

  it("should diverge when refine targets only 'clientCheck' layer, not 'client'", () => {
    const forms = schema({
      _tableName: 'forms',
      id: s.sqlite({ type: 'int', pk: true }),
      password: s.sqlite({ type: 'varchar' }).client({ value: '' }),
      confirmPassword: s.sqlite({ type: 'varchar' }).client({ value: '' }),
    }).refine((r) => [
      r('clientCheck', (row) => {
        if (row.password !== row.confirmPassword) {
          return { path: ['confirmPassword'], message: 'Passwords must match' };
        }
        return undefined;
      }),
    ]);

    const box = createSchemaBox({ forms }, { forms: {} });

    const clientResult = box.forms.schemas.client.safeParse({
      id: 1,
      password: 'abc',
      confirmPassword: 'def',
    });
    expect(clientResult.success).toBe(true);

    const clientCheckedResult = box.forms.validators.clientChecked.safeParse({
      id: 1,
      password: 'abc',
      confirmPassword: 'def',
    });
    expect(clientCheckedResult.success).toBe(false);
  });
});
