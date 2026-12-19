import { expect, describe, it } from 'vitest';
import { expectTypeOf } from 'expect-type';

import { s, schema, createSchemaBox } from '../../src/schema.js';
import z from 'zod';

describe('Base schema without relations', () => {
  const users = schema({
    _tableName: 'users',
    id: s.sqlite({ type: 'int', pk: true }).client({ value: () => 'user-123', schema: z.string() }),

    petId: s.reference(() => pets.id),
    pets: s.hasMany(),
  });

  const pets = schema({
    _tableName: 'pets',
    id: s.sqlite({ type: 'int', pk: true }),
    userId: s.reference(() => users.id),
    owner: s.hasOne(),
  });

  const box = createSchemaBox(
    { users, pets },
    {
      users: {
        pets: { fromKey: 'id', toKey: pets.userId },
      },
      pets: {
        owner: { fromKey: 'userId', toKey: users.id },
      },
    },
  );

  describe('Base Schema Excludes Relations', () => {
    it('should exclude relations from base client schema', () => {
      type UserClient = z.infer<typeof box.users.schemas.clientChecked>;
      type ExpectedUser = {
        id: string | number;
        petId: number;
      };
      expectTypeOf<UserClient>().toEqualTypeOf<ExpectedUser>();

      // Runtime check - the schema shape should not include 'pets'
      const clientShape = box.users.schemas.clientChecked.shape;
      expect(clientShape).not.toHaveProperty('pets');
      expect(clientShape).toHaveProperty('id');
      expect(clientShape).toHaveProperty('petId');
    });

    it('should exclude relations from default values', () => {
      const defaults = box.pets.defaults;

      // Runtime check
      expect(defaults).not.toHaveProperty('owner');
      expect(defaults).toHaveProperty('id');
      expect(defaults).toHaveProperty('userId');
    });
  });

  describe('View Creation', () => {
    it('should include only selected relations in view', () => {
      const userView = box.users.createView({
        pets: true,
      });

      type ViewClient = z.infer<typeof userView.schemas.clientChecked>;
      expectTypeOf<ViewClient>().toEqualTypeOf<{
        id: string | number;
        petId: number;
        pets: {
          id: number;
          userId: string | number;
        }[];
      }>();

      // Runtime check
      const viewShape = userView.schemas.clientChecked.shape;
      expect(viewShape).toHaveProperty('pets');
      expect(viewShape.pets).toBeInstanceOf(z.ZodArray);
    });

    it('should handle nested relations correctly', () => {
      const userViewNested = box.users.createView({
        pets: { owner: true },
      });

      type ViewClientNested = z.infer<typeof userViewNested.schemas.clientChecked>;
      expectTypeOf<ViewClientNested>().toEqualTypeOf<{
        id: string | number;
        petId: number;
        pets: {
          id: number;
          userId: string | number;
          owner: {
            id: string | number;
            petId: number;
          } | null;
        }[];
      }>();

      // Runtime check - owner should not have pets
      const shape = userViewNested.schemas.clientChecked.shape;
      if (shape.pets instanceof z.ZodArray) {
        const petSchema = shape.pets.element;
        if (petSchema instanceof z.ZodObject) {
          const petShape = petSchema.shape;
          expect(petShape).toHaveProperty('owner');

          // Check that owner is optional
          expect(petShape.owner).toBeInstanceOf(z.ZodNullable);

          // Check that owner doesn't include pets
          if (petShape.owner instanceof z.ZodNullable) {
            const ownerSchema = petShape.owner._def.innerType;
            if (ownerSchema instanceof z.ZodObject) {
              expect(ownerSchema.shape).not.toHaveProperty('pets');
            }
          }
        }
      }
    });
  });

  it('should provide type-safe navigation', () => {
    type NavType = typeof box.users.nav.pets.owner.pets;
    expectTypeOf<NavType>().not.toBeNever();

    // Runtime test - nav proxy should return nested proxies
    expect(box.users.nav).toBeDefined();
    expect(box.users.nav.pets).toBeDefined();
    expect(box.users.nav.pets.owner).toBeDefined();
  });

  describe('Default Values Accessibility', () => {
    it('should expose default values at top level', () => {
      expect(box.users.defaults).toBeDefined();
      expect(box.users.defaults.id).toBe('user-123');
      expect(box.pets.defaults.id).toBe(0);
      expect(box.pets.defaults.userId).toBe('user-123');
    });
  });

  describe('Reference Resolution', () => {
    it('should correctly resolve reference types', () => {
      type UserClient = z.infer<typeof box.users.schemas.clientChecked>;
      type PetClient = z.infer<typeof box.pets.schemas.clientChecked>;

      expectTypeOf<UserClient['petId']>().toEqualTypeOf<number>();
      expectTypeOf<PetClient['userId']>().toEqualTypeOf<string | number>();
    });
  });
});

describe('Relation Defaults in Views', () => {
  const users = schema({
    _tableName: 'users',
    id: s.sqlite({ type: 'int', pk: true }).client({ value: () => 'user-123', schema: z.string() }),
    name: s.sqlite({ type: 'varchar' }).client({ value: 'John' }),
    posts: s.hasMany({ count: 2 }), // Should generate 2 posts
    comments: s.hasMany([]), // Should be empty array
    profile: s.hasOne(true), // Changed from {} to true
    settings: s.hasOne(null), // Should be null
    followers: s.hasMany(undefined), // Should not be included
  });

  const posts = schema({
    _tableName: 'posts',
    id: s.sqlite({ type: 'int', pk: true }),
    title: s.sqlite({ type: 'varchar' }).client({ value: 'Default Post' }),
    authorId: s.reference(() => users.id),
    user: s.hasOne(true),
  });

  const comments = schema({
    _tableName: 'comments',
    id: s.sqlite({ type: 'int', pk: true }),
    text: s.sqlite({ type: 'varchar' }).client({ value: 'Default Comment' }),
    userId: s.reference(() => users.id),
    user: s.hasOne(true),
  });

  const profiles = schema({
    _tableName: 'profiles',
    id: s.sqlite({ type: 'int', pk: true }),
    bio: s.sqlite({ type: 'varchar' }).client({ value: 'Default Bio' }),
    userId: s.reference(() => users.id),
    user: s.hasOne(true),
  });

  const box = createSchemaBox(
    { users, posts, comments, profiles },
    {
      users: {
        posts: { fromKey: 'id', toKey: posts.authorId },
        comments: { fromKey: 'id', toKey: comments.userId },
        profile: { fromKey: 'id', toKey: profiles.userId },
        settings: { fromKey: 'id', toKey: profiles.userId },
        followers: { fromKey: 'id', toKey: users.id },
      },
      posts: {
        user: { fromKey: 'id', toKey: users.id },
      },
      comments: {
        user: { fromKey: 'id', toKey: users.id },
      },
      profiles: {
        user: { fromKey: 'id', toKey: users.id },
      },
    },
  );

  it('should generate correct defaults based on relation config', () => {
    const view = box.users.createView({
      posts: true,
      comments: true,
      profile: true,
      settings: true,
      followers: true,
    });

    const defaults = view.defaults();

    // Base fields
    expect(defaults.id).toBe('user-123');
    expect(defaults.name).toBe('John');

    // posts with count: 2
    expect(defaults.posts).toHaveLength(2);
    expect(defaults.posts?.[0]).toEqual({
      id: 0,
      title: 'Default Post',
      authorId: 'user-123',
    });
    expect(defaults.posts?.[1]).toEqual({
      id: 0,
      title: 'Default Post',
      authorId: 'user-123',
    });

    // comments with []
    expect(defaults.comments).toEqual([]);

    // profile with {}
    expect(defaults.profile).toEqual({
      id: 0,
      bio: 'Default Bio',
      userId: 'user-123',
    });

    // settings with null
    expect(defaults.settings).toBeNull();

    // followers with undefined - should not exist
    expect(defaults).not.toHaveProperty('followers');
  });

  it('should handle nested relation defaults', () => {
    const nestedView = box.users.createView({
      posts: {},
    });

    const defaults = nestedView.defaults();

    expect(defaults.posts).toHaveLength(2);
    expect(defaults.posts?.[0]).not.toHaveProperty('author'); // Relation not selected
  });
});
