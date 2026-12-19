import { expect, describe } from 'vitest';
import { connect } from 'cogsbox-shape/db';
import { it } from '../fixtures/database';
import { box, aliasedBox } from '../fixtures/schemas';
describe('SQLite reconciliation', () => {
  it('reconcileIds maps aliased db primary keys onto non-view client fields', async ({ db }) => {
    const b = connect(aliasedBox, db);
    const draft = {
      ...aliasedBox.aliasedUsers.generateDefaults(),
      name: 'Aliased Plain User',
    };

    const ids = await b.aliasedUsers.insert(draft).ids();
    const reconciled = b.aliasedUsers.reconcileIds(draft, ids);

    expect(ids).toEqual({ user_id: expect.any(Number) });
    expect(reconciled).toEqual({
      ...draft,
      publicId: ids.user_id,
    });
    expect(reconciled.publicId).not.toBe(draft.publicId);
  });

  it('reconcileIds maps db ids back onto client data', async ({ db }) => {
    const b = connect(box, db);
    const userView = b.users.createView({});
    const draft = {
      ...userView.defaults(),
      name: 'Attach Ids User',
      email: 'attach-ids@test.com',
      isActive: false,
    };

    const ids = await userView.insert(draft).ids();
    const reconciled = userView.reconcileIds(draft, ids);

    expect(reconciled).toEqual({
      ...draft,
      id: ids.id,
    });
  });

  it('reconciles multiple client-created view records with db primary keys', async ({ db }) => {
    const b = connect(box, db);
    const userView = b.users.createView({});
    const drafts = [
      {
        ...userView.defaults(),
        name: 'Reconcile User 1',
        email: 'reconcile-1@test.com',
        isActive: true,
      },
      {
        ...userView.defaults(),
        name: 'Reconcile User 2',
        email: 'reconcile-2@test.com',
        isActive: false,
      },
    ];

    const pkResults = await Promise.all(drafts.map((draft) => userView.insert(draft).ids()));
    const reconciled = userView.reconcileIds(drafts, pkResults);

    expect(userView).toBeDefined();
    expect(typeof userView.reconcile).toBe('function');
    expect(reconciled).toEqual([
      { ...drafts[0], id: pkResults[0]!.id },
      { ...drafts[1], id: pkResults[1]!.id },
    ]);
    expect(reconciled.map((user) => typeof user.id)).toEqual(['number', 'number']);

    const stored = await Promise.all(reconciled.map((user) => userView.findById(user.id)));
    expect(stored[0]).toMatchObject({
      id: reconciled[0]!.id,
      name: 'Reconcile User 1',
      email: 'reconcile-1@test.com',
      isActive: true,
    });
    expect(stored[1]).toMatchObject({
      id: reconciled[1]!.id,
      name: 'Reconcile User 2',
      email: 'reconcile-2@test.com',
      isActive: false,
    });
  });
});
