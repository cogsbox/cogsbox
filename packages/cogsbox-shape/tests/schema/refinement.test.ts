import { expect, describe, it } from 'vitest';

import { s, schema, createSchemaBox } from '../../src/schema.js';
import z from 'zod';

describe('refine', () => {
  it('should run server refinement on parseForDb', () => {
    const events = schema({
      _tableName: 'events',
      id: s.sqlite({ type: 'int', pk: true }),
      startDate: s.sqlite({ type: 'varchar' }).client({ value: '' }),
      endDate: s.sqlite({ type: 'varchar' }).client({ value: '' }),
      content: s.sqlite({ type: 'varchar', nullable: true }).client({
        value: null,
        schema: z.string().nullable(),
      }),
      isPublished: s.sqlite({ type: 'boolean' }).client({ value: false }),
    }).refine((r) => [
      r('server', (row) => {
        const errors: { path: string[]; message: string }[] = [];
        if (row.startDate && row.endDate && row.startDate > row.endDate) {
          errors.push({
            path: ['endDate'],
            message: 'End date must be after start date',
          });
        }
        if (row.isPublished && !row.content) {
          errors.push({
            path: ['content'],
            message: 'Published events must have content',
          });
        }
        return errors.length > 0 ? errors : undefined;
      }),
    ]);

    const box = createSchemaBox({ events }, { events: {} });

    expect(() =>
      box.events.transforms.parseForDb({
        id: 1,
        startDate: '2024-12-31',
        endDate: '2024-01-01',
        content: null,
        isPublished: false,
      }),
    ).toThrow('End date must be after start date');

    expect(() =>
      box.events.transforms.parseForDb({
        id: 1,
        startDate: '2024-01-01',
        endDate: '2024-12-31',
        content: null,
        isPublished: true,
      }),
    ).toThrow('Published events must have content');

    const valid = box.events.transforms.parseForDb({
      id: 1,
      startDate: '2024-01-01',
      endDate: '2024-12-31',
      content: 'Event details',
      isPublished: true,
    });
    expect(valid).toMatchObject({
      startDate: '2024-01-01',
      endDate: '2024-12-31',
      content: 'Event details',
      isPublished: true,
    });
  });

  it('should run client refinement on client input', () => {
    const forms = schema({
      _tableName: 'forms',
      id: s.sqlite({ type: 'int', pk: true }),
      password: s.sqlite({ type: 'varchar' }).client({ value: '' }),
      confirmPassword: s.sqlite({ type: 'varchar' }).client({ value: '' }),
    }).refine((r) => [
      r(['client', 'clientCheck'], (row) => {
        if (row.password !== row.confirmPassword) {
          return {
            path: ['confirmPassword'],
            message: 'Passwords must match',
          };
        }
        return undefined;
      }),
    ]);

    const box = createSchemaBox({ forms }, { forms: {} });

    const result = box.forms.validators.client.safeParse({
      id: 1,
      password: 'secret',
      confirmPassword: 'different',
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]!.message).toBe('Passwords must match');
    }

    const validResult = box.forms.validators.client.safeParse({
      id: 1,
      password: 'secret',
      confirmPassword: 'secret',
    });
    expect(validResult.success).toBe(true);
  });

  it('should track refinement dependencies via fieldToGroup', () => {
    const items = schema({
      _tableName: 'items',
      id: s.sqlite({ type: 'int', pk: true }),
      min: s.sqlite({ type: 'int' }).client({ value: 0 }),
      max: s.sqlite({ type: 'int' }).client({ value: 100 }),
    }).refine((r) => [
      r('server', (row) => {
        if (row.min > row.max) {
          return { path: ['max'], message: 'Max must be >= min' };
        }
        return undefined;
      }),
    ]);

    const box = createSchemaBox({ items }, { items: {} });
    expect(box.items.refineInfo.fieldToGroup).toHaveProperty('min');
    expect(box.items.refineInfo.fieldToGroup).toHaveProperty('max');
    expect(box.items.refineInfo.groups[0]!.deps).toContain('min');
    expect(box.items.refineInfo.groups[0]!.deps).toContain('max');
  });

  it('should support chaining derive and refine', () => {
    const records = schema({
      _tableName: 'records',
      id: s.sqlite({ type: 'int', pk: true }),
      firstName: s.sqlite({ type: 'varchar' }).client({ value: '' }),
      lastName: s.sqlite({ type: 'varchar' }).client({ value: '' }),
      fullName: s.sqlite({ type: 'varchar', sqlOnly: true }),
    })
      .derive({
        forDb: {
          fullName: (row) => `${row.firstName} ${row.lastName}`.trim(),
        },
      })
      .refine((r) => [
        r('server', (row) => {
          if (!row.firstName && !row.lastName) {
            return { path: ['firstName'], message: 'Name is required' };
          }
          return undefined;
        }),
      ]);

    const box = createSchemaBox({ records }, { records: {} });

    expect(box.records.deriveDependencies.fullName).toEqual(['firstName', 'lastName']);
    expect(box.records.refineInfo.fieldToGroup).toHaveProperty('firstName');
    expect(box.records.refineInfo.fieldToGroup).toHaveProperty('lastName');

    const result = box.records.transforms.parseForDb({
      id: 1,
      firstName: 'John',
      lastName: 'Doe',
    });
    expect(result).toMatchObject({ fullName: 'John Doe' });
  });
});
