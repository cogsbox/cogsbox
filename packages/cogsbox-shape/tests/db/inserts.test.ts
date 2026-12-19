import { expect, describe } from 'vitest';
import { connect } from 'cogsbox-shape/db';
import { it } from '../fixtures/database';
import { box, sqlOnlyRequiredBox } from '../fixtures/schemas';
describe('SQLite inserts', () => {
  it('connect returns enhanced box', ({ db }) => {
    const b = connect(box, db);
    expect(b.users).toBeDefined();
    expect(typeof b.users.findMany).toBe('function');
    expect(typeof b.users.findById).toBe('function');
    expect(typeof b.users.insert).toBe('function');
    expect(typeof b.users.create).toBe('function');
    expect(typeof b.users.update).toBe('function');
    expect(typeof b.users.delete).toBe('function');
    expect(typeof b.users.count).toBe('function');
  });

  it('insert(...).ids inserts a record and returns PK from the db', async ({ db }) => {
    const b = connect(box, db);
    const defaults = box.users.generateDefaults();
    const pkResult = await b.users
      .insert({
        ...defaults,
        name: 'Alice',
        email: 'alice@test.com',
        isActive: true,
      })
      .ids();

    expect(pkResult.id).toBeDefined();
    expect(typeof pkResult.id).toBe('number');

    const user = await b.users.findById(pkResult.id);
    expect(user).not.toBeNull();
    expect(user!.name).toBe('Alice');
    expect(user!.email).toBe('alice@test.com');
    expect(user!.isActive).toBe(true);
  });

  it('create remains an alias for insert(...).ids', async ({ db }) => {
    const b = connect(box, db);
    const pkResult = await b.users.create({
      ...box.users.generateDefaults(),
      name: 'Legacy Create',
      email: 'legacy-create@test.com',
      isActive: false,
    });

    expect(pkResult).toEqual({ id: expect.any(Number) });
  });

  it('reconciles a client-created view record with the real db primary key', async ({ db }) => {
    const b = connect(box, db);
    const userView = b.users.createView({});
    const draft = {
      ...userView.defaults(),
      name: 'Reconcile User',
      email: 'reconcile@test.com',
      isActive: true,
    };
    const tempId = draft.id;

    const pkResult = await userView.insert(draft).ids();
    const reconciled = userView.reconcileIds(draft, pkResult);

    expect(tempId).toMatch(/^new_/);
    expect(reconciled).toEqual({
      ...draft,
      id: pkResult.id,
    });
    expect(typeof reconciled.id).toBe('number');

    const stored = await b.users.findById(reconciled.id);
    expect(stored).toMatchObject({
      id: reconciled.id,
      name: 'Reconcile User',
      email: 'reconcile@test.com',
      isActive: true,
    });
  });

  it('insert(...).full returns reconciled client data', async ({ db }) => {
    const b = connect(box, db);
    const userView = b.users.createView({});
    const draft = {
      ...userView.defaults(),
      name: 'Insert Full User',
      email: 'insert-full@test.com',
      isActive: true,
    };

    const inserted = await userView.insert(draft).full();

    expect(draft.id).toMatch(/^new_/);
    expect(inserted).toEqual({
      ...draft,
      id: expect.any(Number),
    });
    expect(inserted.id).not.toBe(draft.id);

    const stored = await userView.findById(inserted.id);
    expect(stored).toMatchObject({
      id: inserted.id,
      name: 'Insert Full User',
      email: 'insert-full@test.com',
      isActive: true,
    });
  });

  it('insert(...).full reconciles ids for a non-view table', async ({ db }) => {
    const b = connect(box, db);
    const draft = {
      ...box.users.generateDefaults(),
      name: 'Plain Insert Full User',
      email: 'plain-insert-full@test.com',
      isActive: true,
    };

    const inserted = await b.users.insert(draft).full();

    expect(draft.id).toMatch(/^new_/);
    expect(inserted).toEqual({
      ...draft,
      id: expect.any(Number),
    });
    expect(inserted.id).not.toBe(draft.id);

    const stored = await b.users.findById(inserted.id);
    expect(stored).toMatchObject({
      id: inserted.id,
      name: 'Plain Insert Full User',
      email: 'plain-insert-full@test.com',
      isActive: true,
    });
    expect(stored).not.toHaveProperty('tenantId');
  });

  it('insert accepts sqlOnly fields as the second parameter', async ({ db }) => {
    const b = connect(box, db);
    const ids = await b.users
      .insert(
        {
          ...box.users.generateDefaults(),
          name: 'SQL Only Insert',
          email: 'sql-only-insert@test.com',
          isActive: true,
        },
        {
          tenantId: 'tenant_insert',
        },
      )
      .ids();

    const stored = await b.users.findById(ids.id);
    expect(stored).toMatchObject({
      id: ids.id,
      name: 'SQL Only Insert',
      email: 'sql-only-insert@test.com',
      isActive: true,
    });
    expect(stored).not.toHaveProperty('tenantId');

    const raw = await db
      .selectFrom('users')
      .select(['tenant_id'])
      .where('id', '=', Number(ids.id))
      .executeTakeFirstOrThrow();

    expect(raw.tenant_id).toBe('tenant_insert');
  });

  it('insert ignores client-only fields instead of writing them as sql columns', async ({ db }) => {
    const b = connect(box, db);

    const ids = await b.users
      .insert({
        ...box.users.generateDefaults(),
        name: 'Client Only Insert',
        email: 'client-only-insert@test.com',
        statusLabel: 'Draft only',
        isActive: true,
      })
      .ids();

    const stored = await b.users.findById(ids.id);
    expect(stored).toMatchObject({
      id: ids.id,
      name: 'Client Only Insert',
      email: 'client-only-insert@test.com',
      isActive: true,
    });
    expect(stored).toHaveProperty('statusLabel', '');
  });

  it('insert rejects non-sqlOnly fields in the second parameter', async ({ db }) => {
    const b = connect(box, db);

    await expect(
      b.users
        .insert(
          {
            ...box.users.generateDefaults(),
            name: 'SQL Only Reject',
            email: 'sql-only-reject@test.com',
            isActive: true,
          },
          {
            // @ts-expect-error only sqlOnly fields are accepted in the second parameter.
            name: 'not allowed here',
          },
        )
        .ids(),
    ).rejects.toThrow(/not a sqlOnly field/);
  });

  it('insert requires non-null sqlOnly fields without db defaults', async ({ db }) => {
    const b = connect(sqlOnlyRequiredBox, db);
    const table = b.sqlOnlyRequiredUsers!;
    const defaults = sqlOnlyRequiredBox.sqlOnlyRequiredUsers!.generateDefaults();

    await expect(
      table
        // @ts-expect-error tenantId is required because it is sqlOnly, non-null, and has no DB default.
        .insert({
          ...defaults,
          name: 'Missing Tenant',
        })
        .ids(),
    ).rejects.toThrow(/Missing required sqlOnly field "tenantId"/);

    const ids = await table
      .insert(
        {
          ...defaults,
          name: 'Has Tenant',
        },
        {
          tenantId: 'tenant_required',
        },
      )
      .ids();

    const raw = await db
      .selectFrom('sql_only_required_users')
      .select(['tenant_id'])
      .where('id', '=', Number(ids.id))
      .executeTakeFirstOrThrow();

    expect(raw.tenant_id).toBe('tenant_required');
  });
});
