import { expect, describe, it } from 'vitest';

import { s, schema, createSchemaBox } from '../../src/schema.js';
import z from 'zod';

describe('client-only fields', () => {
  it('should exclude client-only fields from database transforms', () => {
    const tasks = schema({
      _tableName: 'tasks',
      id: s.sqlite({ type: 'int', pk: true }),
      title: s.sqlite({ type: 'varchar' }).client({ value: '' }),
      statusLabel: s.client(''),
    });

    const taskBox = createSchemaBox({ tasks }, { tasks: {} });

    expect(
      taskBox.tasks.transforms.parseForDb({
        id: 1,
        title: 'Ship it',
        statusLabel: 'Local only',
      }),
    ).toEqual({ id: 1, title: 'Ship it' });
    expect(
      taskBox.tasks.transforms.parsePatchForDb({
        statusLabel: 'Still local only',
      }),
    ).toEqual({});
  });
});

describe('sqlOnly with derive in relations', () => {
  const users = schema({
    _tableName: 'users',
    id: s.sqlite({ type: 'int', pk: true }).client({
      value: () => 'user-123',
      schema: z.string(),
    }),
    internalScore: s.sqlite({ type: 'int', sqlOnly: true }),
    posts: s.hasMany({ count: 1 }),
  });

  const posts = schema({
    _tableName: 'posts',
    id: s.sqlite({ type: 'int', pk: true }),
    title: s.sqlite({ type: 'varchar' }).client({ value: 'Post' }),
    authorId: s.reference(() => users.id),
    preview: s.client(''),
  }).derive({
    forClient: {
      preview: (row) => row.title.substring(0, 5),
    },
  });

  const box = createSchemaBox(
    { users, posts },
    {
      users: { posts: { fromKey: 'id', toKey: posts.authorId } },
    },
  );

  it('should exclude sqlOnly fields from view but include derived', () => {
    const view = box.users.createView({ posts: true });

    const viewClientKeys = Object.keys(view.schemas.clientChecked.shape);
    expect(viewClientKeys).not.toContain('internalScore');
    expect(viewClientKeys).toContain('id');
    expect(viewClientKeys).toContain('posts');
  });

  it('should include derived fields in view', () => {
    const view = box.posts.createView({});
    const defaults = view.defaults();

    expect(defaults.preview).toBe('Post');
  });

  it('should apply toClient transforms correctly with derived', () => {
    const view = box.users.createView({ posts: true });
    const { toClient } = view.transforms;

    const dbData = {
      id: 1,
      internalScore: 99,
      posts: [{ id: 10, title: 'Hello World', authorId: 1 }],
    };

    const result = toClient(dbData);
    expect(result.internalScore).toBeUndefined();
    expect(result.posts[0].preview).toBe('Hello');
  });
});
