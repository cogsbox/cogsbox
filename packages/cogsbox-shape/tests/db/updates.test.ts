import { expect, describe } from 'vitest';
import { connect } from 'cogsbox-shape/db';
import { it } from '../fixtures/database';
import { box, derivedBox } from '../fixtures/schemas';
describe('SQLite updates', () => {
  it('update modifies fields and returns PK from the db', async ({ db }) => {
    const b = connect(box, db);
    const defaults = box.users.generateDefaults();
    const pkResult = await b.users
      .insert({
        ...defaults,
        name: 'Charlie',
        email: 'charlie@test.com',
        isActive: false,
      })
      .ids();

    const updatePk = await b.users
      .update(pkResult.id, {
        name: 'Charlie Updated',
        isActive: true,
      })
      .ids();

    expect(updatePk.id).toBe(pkResult.id);

    const updated = await b.users.findById(pkResult.id);
    expect(updated).not.toBeNull();
    expect(updated!.name).toBe('Charlie Updated');
    expect(updated!.isActive).toBe(true);
  });

  it('update validates partial patches with the schema server rules', async ({ db }) => {
    const b = connect(box, db);
    const pkResult = await b.users
      .insert({
        ...box.users.generateDefaults(),
        name: 'Patch Validation',
        email: 'patch-validation@test.com',
        isActive: false,
      })
      .ids();

    await expect(
      b.users
        .update(pkResult.id, {
          email: 'not-an-email',
        })
        .ids(),
    ).rejects.toThrow();

    const updatePk = await b.users
      .update(pkResult.id, {
        email: 'patch-validation-updated@test.com',
      })
      .ids();

    expect(updatePk.id).toBe(pkResult.id);

    const updated = await b.users.findById(pkResult.id);
    expect(updated).toMatchObject({
      id: pkResult.id,
      name: 'Patch Validation',
      email: 'patch-validation-updated@test.com',
      isActive: false,
    });
  });

  it('update ignores client-only fields from full client/view state', async ({ db }) => {
    const b = connect(box, db);
    const inserted = await b.users
      .insert({
        ...box.users.generateDefaults(),
        name: 'Client Only Update',
        email: 'client-only-update@test.com',
        statusLabel: 'Local draft',
        isActive: false,
      })
      .full();

    const updated = await b.users
      .update(inserted.id, {
        ...inserted,
        name: 'Client Only Update Changed',
        statusLabel: 'Still local only',
      })
      .full();

    expect(updated).toMatchObject({
      id: inserted.id,
      name: 'Client Only Update Changed',
      email: 'client-only-update@test.com',
      isActive: false,
    });
    expect(updated).toHaveProperty('statusLabel', '');
  });

  it('update accepts sqlOnly fields as the third parameter', async ({ db }) => {
    const b = connect(box, db);
    const ids = await b.users
      .insert(
        {
          ...box.users.generateDefaults(),
          name: 'SQL Only Update',
          email: 'sql-only-update@test.com',
          isActive: false,
        },
        {
          tenantId: 'tenant_before',
        },
      )
      .ids();

    await b.users
      .update(
        ids.id,
        {
          name: 'SQL Only Update Changed',
        },
        {
          tenantId: 'tenant_after',
        },
      )
      .ids();

    const stored = await b.users.findById(ids.id);
    expect(stored).toMatchObject({
      id: ids.id,
      name: 'SQL Only Update Changed',
      email: 'sql-only-update@test.com',
      isActive: false,
    });
    expect(stored).not.toHaveProperty('tenantId');

    const raw = await db
      .selectFrom('users')
      .select(['tenant_id'])
      .where('id', '=', Number(ids.id))
      .executeTakeFirstOrThrow();

    expect(raw.tenant_id).toBe('tenant_after');
  });

  it('view update validates partial patches with the view server schema', async ({ db }) => {
    const b = connect(box, db);
    const userView = b.users.createView({});
    const inserted = await userView
      .insert({
        ...userView.defaults(),
        name: 'View Patch Validation',
        email: 'view-patch-validation@test.com',
        isActive: false,
      })
      .full();

    await expect(
      userView
        .update(inserted.id, {
          email: 'not-an-email',
        })
        .ids(),
    ).rejects.toThrow();
  });

  it('update recomputes db-backed derived fields (forDb) from fetched dependencies', async ({
    db,
  }) => {
    const b = connect(derivedBox, db);
    const inserted = await b.derivedUsers
      .insert(
        {
          ...derivedBox.derivedUsers.generateDefaults(),
          firstName: 'Ada',
          lastName: 'Lovelace',
        },
        {
          fullName: 'Ada Lovelace',
        },
      )
      .full();

    const updatePk = await b.derivedUsers
      .update(inserted.id, {
        firstName: 'Grace',
      })
      .ids();

    expect(updatePk.id).toBe(inserted.id);

    // Verify client state (fullName shouldn't be here since it's sqlOnly)
    const updated = await b.derivedUsers.findById(inserted.id);
    expect(updated).toMatchObject({
      id: inserted.id,
      firstName: 'Grace',
      lastName: 'Lovelace',
    });
    expect(updated).not.toHaveProperty('fullName');

    // Verify DB state actually computed fullName via `forDb`
    const rawDb = await db
      .selectFrom('derived_users')
      .select('fullName')
      .where('id', '=', Number(inserted.id))
      .executeTakeFirstOrThrow();
    expect(rawDb.fullName).toBe('Grace Lovelace');
  });
  it('update(...).full returns the stored row after update', async ({ db }) => {
    const b = connect(box, db);
    const userView = b.users.createView({});
    const inserted = await userView
      .insert({
        ...userView.defaults(),
        name: 'Update Full',
        email: 'update-full@test.com',
        isActive: false,
      })
      .full();

    const updated = await userView
      .update(inserted.id, {
        name: 'Update Full Changed',
        isActive: true,
      })
      .full();

    expect(updated).toMatchObject({
      id: inserted.id,
      name: 'Update Full Changed',
      email: 'update-full@test.com',
      isActive: true,
    });
  });

  it('delete removes a record', async ({ db }) => {
    const b = connect(box, db);
    const defaults = box.users.generateDefaults();
    const user = await b.users
      .insert({
        ...defaults,
        name: 'DeleteMe',
        email: 'delete@test.com',
        isActive: false,
      })
      .ids();

    const result = await b.users.delete(user.id);
    expect(result.deleted).toBe(true);

    const found = await b.users.findById(user.id);
    expect(found).toBeNull();
  });

  it('transaction commits all operations atomically', async ({ db }) => {
    const b = connect(box, db);
    const result = await b.transaction(async (txBox) => {
      const u1 = await txBox.users
        .insert({
          ...box.users.generateDefaults(),
          name: 'TxUser1',
          email: 'tx1@test.com',
          isActive: true,
        })
        .ids();
      const u2 = await txBox.users
        .insert({
          ...box.users.generateDefaults(),
          name: 'TxUser2',
          email: 'tx2@test.com',
          isActive: true,
        })
        .ids();
      return { u1, u2 };
    });

    expect(result.u1.id).toBeDefined();
    expect(result.u2.id).toBeDefined();

    const found1 = await b.users.findById(result.u1.id);
    expect(found1?.name).toBe('TxUser1');
    const found2 = await b.users.findById(result.u2.id);
    expect(found2?.name).toBe('TxUser2');
  });
});
