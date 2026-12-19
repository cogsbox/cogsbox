import { expect, describe } from 'vitest';
import { connect } from 'cogsbox-shape/db';
import { it, seedUsers } from '../fixtures/database';
import { box, factoryViewBox } from '../fixtures/schemas';
describe('SQLite queries', () => {
  it('finds a child by its own key when the parent has a different ID', async ({ db }) => {
    await db.insertInto('view_factories').values({ id: 1, name: 'Studio', isActive: 1 }).execute();
    await db.insertInto('view_boxes').values({ id: 7, factoryId: 1, label: 'Sketch' }).execute();
    const tables = connect(factoryViewBox, db);
    await expect(tables.boxes.findById(7)).resolves.toMatchObject({ id: 7, factoryId: 1 });
    const view = tables.boxes.createView({ variant: true });
    await expect(view.findById(7)).resolves.toMatchObject({ id: 7, factoryId: 1 });
  });

  it('findById returns null for non-existent record', async ({ db }) => {
    const b = connect(box, db);
    const user = await b.users.findById(99999);
    expect(user).toBeNull();
  });

  it('findById returns record by auto-increment id', async ({ db }) => {
    const b = connect(box, db);
    const defaults = box.users.generateDefaults();
    const created = await b.users
      .insert({
        ...defaults,
        name: 'Bob',
        email: 'bob@test.com',
        isActive: false,
      })
      .ids();

    const found = await b.users.findById(created.id);
    expect(found).not.toBeNull();
    expect(found!.name).toBe('Bob');
    expect(found!.isActive).toBe(false);
  });

  it('byId provides typed identity operations', async ({ db }) => {
    const b = connect(box, db);
    const created = await b.users
      .insert({
        ...box.users.generateDefaults(),
        name: 'ById User',
        email: 'by-id@test.com',
        isActive: false,
      })
      .ids();

    const found = await b.users.byId(created.id).find();
    expect(found?.name).toBe('ById User');

    await b.users
      .byId(created.id)
      .update({
        name: 'ById Updated',
      })
      .ids();

    const updated = await b.users.byId(created.id).find();
    expect(updated?.name).toBe('ById Updated');

    const deleted = await b.users.byId(created.id).delete();
    expect(deleted.deleted).toBe(true);
  });

  it('view findById hydrates selected nested relations', async ({ db }) => {
    const b = connect(factoryViewBox, db);
    const factory = await b.factories
      .insert({
        ...factoryViewBox.factories.generateDefaults(),
        name: 'Hydrated Factory',
        isActive: true,
      })
      .full();
    const box1 = await b.boxes
      .insert({
        ...factoryViewBox.boxes.generateDefaults(),
        factoryId: factory.id,
        label: 'Box One',
      })
      .full();
    const box2 = await b.boxes
      .insert({
        ...factoryViewBox.boxes.generateDefaults(),
        factoryId: factory.id,
        label: 'Box Two',
      })
      .full();
    await b.boxVariants
      .insert({
        ...factoryViewBox.boxVariants.generateDefaults(),
        boxId: box1.id,
        color: 'red',
      })
      .ids();
    await b.boxVariants
      .insert({
        ...factoryViewBox.boxVariants.generateDefaults(),
        boxId: box2.id,
        color: 'blue',
      })
      .ids();

    const factoryView = b.factories.createView({
      boxes: { variant: true },
    });
    const found = await factoryView.findById(factory.id);

    expect(found).toMatchObject({
      id: factory.id,
      name: 'Hydrated Factory',
      isActive: true,
      statusLabel: 'Hydrated Factory - Active',
      boxes: [
        {
          id: box1.id,
          factoryId: factory.id,
          label: 'Box One',
          variant: {
            boxId: box1.id,
            color: 'red',
          },
        },
        {
          id: box2.id,
          factoryId: factory.id,
          label: 'Box Two',
          variant: {
            boxId: box2.id,
            color: 'blue',
          },
        },
      ],
    });
  });

  it('view findMany hydrates selected nested relations', async ({ db }) => {
    const b = connect(factoryViewBox, db);
    const factory = await b.factories
      .insert({
        ...factoryViewBox.factories.generateDefaults(),
        name: 'Hydrated FindMany Factory',
        isActive: false,
      })
      .full();
    const box = await b.boxes
      .insert({
        ...factoryViewBox.boxes.generateDefaults(),
        factoryId: factory.id,
        label: 'FindMany Box',
      })
      .full();
    await b.boxVariants
      .insert({
        ...factoryViewBox.boxVariants.generateDefaults(),
        boxId: box.id,
        color: 'green',
      })
      .ids();

    const factoryView = b.factories.createView({
      boxes: { variant: true },
    });
    const rows = await factoryView.findMany({
      where: { name: 'Hydrated FindMany Factory' },
    });

    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      id: factory.id,
      name: 'Hydrated FindMany Factory',
      isActive: false,
      statusLabel: 'Hydrated FindMany Factory - Inactive',
      tradeCount: 0,
      totalPnl: 0,
      boxes: [
        {
          id: box.id,
          factoryId: factory.id,
          label: 'FindMany Box',
          variant: {
            boxId: box.id,
            color: 'green',
          },
        },
      ],
    });
  });

  it('view findMany returns client-only fields with defaults', async ({ db }) => {
    const b = connect(factoryViewBox, db);
    await b.factories
      .insert({
        ...factoryViewBox.factories.generateDefaults(),
        name: 'Client Default Test',
        isActive: true,
      })
      .ids();

    const factoryView = b.factories.createView({
      boxes: true,
    });
    const rows = await factoryView.findMany();
    for (const row of rows) {
      expect(row).toHaveProperty('tradeCount', 0);
      expect(row).toHaveProperty('totalPnl', 0);
    }
  });

  it('findMany returns all records', async ({ db }) => {
    await seedUsers(db);
    const b = connect(box, db);
    const all = await b.users.findMany();
    expect(all).toHaveLength(3);
  });

  it('findMany respects limit', async ({ db }) => {
    await seedUsers(db);
    const b = connect(box, db);
    const limited = await b.users.findMany({ limit: 1 });
    expect(limited.length).toBe(1);
  });

  it('findMany filters by where clause', async ({ db }) => {
    await seedUsers(db);
    const b = connect(box, db);
    const results = await b.users.findMany({
      where: { name: 'Alice' },
    });
    expect(results).toHaveLength(1);
    expect(results[0]!.name).toBe('Alice');
  });

  it('findMany with contains operator', async ({ db }) => {
    await seedUsers(db);
    const b = connect(box, db);
    const results = await b.users.findMany({
      where: { name: { contains: 'Ali' } },
    });
    expect(results).toHaveLength(1);
  });

  it('findMany returns client-only fields with defaults', async ({ db }) => {
    await seedUsers(db);
    const b = connect(box, db);
    const all = await b.users.findMany();
    expect(all).toHaveLength(3);
    for (const row of all) {
      expect(row).toHaveProperty('statusLabel', '');
    }
  });

  it('count returns total records', async ({ db }) => {
    await seedUsers(db);
    const b = connect(box, db);
    const total = await b.users.count();
    expect(total).toBe(3);
  });

  it('count with where filter', async ({ db }) => {
    await seedUsers(db);
    const b = connect(box, db);
    const count = await b.users.count({ isActive: true });
    expect(count).toBe(1);
  });
});
