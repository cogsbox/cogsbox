import { expect, describe, it } from 'vitest';

import { s, schema, createSchemaBox } from '../../src/schema.js';
import z from 'zod';

describe('defaultsDefinition', () => {
  const users = schema({
    _tableName: 'users',
    id: s.sqlite({ type: 'int', pk: true }).client({ value: 'user-123', schema: z.string() }),
    name: s.sqlite({ type: 'varchar' }).client({ value: 'John' }),
    posts: s.hasMany({ count: 2 }),
    profile: s.hasOne(true),
  });

  const posts = schema({
    _tableName: 'posts',
    id: s.sqlite({ type: 'int', pk: true }),
    title: s.sqlite({ type: 'varchar' }).client({ value: 'Default Post' }),
    authorId: s.reference(() => users.id),
    user: s.hasOne(true),
  });

  const box = createSchemaBox(
    { users, posts },
    {
      users: { posts: { fromKey: 'id', toKey: posts.authorId } },
      posts: { user: { fromKey: 'id', toKey: users.id } },
    },
  );

  it('should have defaultsDefinition on schema box', () => {
    const def = box.users.defaultsDefinition;

    expect(def).toBeDefined();
    expect(def.id).toBe('user-123');
    expect(def.name).toBe('John');

    // Check array relation logic
    expect(def.posts).toBeInstanceOf(Array);
    expect(def.posts).toHaveLength(2);
    expect(def.posts[0]!.title).toBe('Default Post');

    // Check __def__ single-element logic
    expect(def.__def__posts).toBeDefined();
    expect(Array.isArray(def.__def__posts)).toBe(false);
    expect(def.__def__posts.title).toBe('Default Post');
  });

  it('should have defaultsDefinition on views', () => {
    const view = box.users.createView({
      posts: { user: true },
    });

    const def = view.defaultsDefinition();
    expect(def).toBeDefined();
    expect(def!.posts).toBeInstanceOf(Array);
    expect(def!.posts).toHaveLength(2);

    // Nested relation array test
    expect(def.posts[0]!.user).toBeDefined();
    expect(def.posts[0]!.user?.name).toBe('John');

    // Nested __def__ single-element logic
    expect(def!.__def__posts).toBeDefined();
    expect(Array.isArray(def!.__def__posts)).toBe(false);
    expect(def!.__def__posts.title).toBe('Default Post');
    expect(def!.__def__posts.user).toBeDefined();
    expect(def!.__def__posts.user?.name).toBe('John');
  });
});

describe('dynamic value functions re-run on each view.defaults() call', () => {
  const factory = schema({
    _tableName: 'factories',
    id: s.sqlite({ type: 'int', pk: true }).client({
      value: () => `temp_${Math.random().toString(36).substr(2, 8)}`,
      schema: z.string(),
      clientPk: true,
    }),
    name: s.sqlite({ type: 'varchar', length: 100 }).client({ value: 'MyFactory' }),
    boxes: s.hasMany({ count: 2 }),
  });

  const box = schema({
    _tableName: 'boxes',
    id: s.sqlite({ type: 'int', pk: true }).client({
      value: () => `box_${Math.random().toString(36).substr(2, 8)}`,
      schema: z.string(),
      clientPk: true,
    }),
    factoryId: s.reference(() => factory.id),
    variant: s.hasOne(true),
  });

  const boxVariant = schema({
    _tableName: 'box_variants',
    id: s.sqlite({ type: 'int', pk: true }).client({
      value: () => `var_${Math.random().toString(36).substr(2, 8)}`,
      schema: z.string(),
      clientPk: true,
    }),
    boxId: s.reference(() => box.id),
    label: s.sqlite({ type: 'varchar', length: 50 }).client({ value: 'Standard' }),
  });

  const box_ = createSchemaBox(
    { factory, box, boxVariant },
    {
      factory: {
        boxes: { fromKey: 'id', toKey: box.factoryId },
      },
      box: {
        variant: { fromKey: 'id', toKey: boxVariant.boxId },
      },
      boxVariant: {},
    },
  );

  it('should generate unique top-level defaults on each call', () => {
    const view = box_.factory.createView({ boxes: { variant: true } });
    const first = view.defaults();
    const second = view.defaults();

    expect(first.id).not.toBe(second.id);
    expect(first.name).toBe('MyFactory');
  });

  it('should generate unique nested relation defaults on each call', () => {
    const view = box_.factory.createView({ boxes: { variant: true } });

    const first = view.defaults();
    const second = view.defaults();

    expect(first.boxes).toHaveLength(2);
    expect(second.boxes).toHaveLength(2);

    first.boxes!.forEach((b: any, i: number) => {
      expect(b.id).not.toBe(second.boxes![i]!.id);
    });
  });

  it('should generate unique deeply nested defaults on each call', () => {
    const view = box_.factory.createView({ boxes: { variant: true } });

    const first = view.defaults();
    const second = view.defaults();

    first.boxes!.forEach((b: any, i: number) => {
      const firstVariant = b.variant;
      const secondVariant = second.boxes![i]!.variant;
      expect(firstVariant!.id).not.toBe(secondVariant!.id);
    });
  });

  it('should generate unique values within the same defaults call', () => {
    const view = box_.factory.createView({ boxes: { variant: true } });

    const defaults = view.defaults();

    const ids = new Set<string | number>([
      defaults.id,
      ...(defaults.boxes?.map((b: any) => b.id) ?? []),
      ...(defaults.boxes?.flatMap((b: any) => (b.variant ? [b.variant.id] : [])) ?? []),
    ]);

    expect(ids.size).toBe(5);
  });

  it('should generate unique values across defaultsDefinition calls', () => {
    const view = box_.factory.createView({ boxes: { variant: true } });

    const first = view.defaultsDefinition();
    const second = view.defaultsDefinition();

    expect(first.id).not.toBe(second.id);
    expect((first as any).boxes![0].variant!.id).not.toBe((second as any).boxes![0].variant!.id);
  });
});
