import type { Kysely } from 'kysely';
import type { TestDb } from '../fixtures/database';
import { connect } from 'cogsbox-shape/db';
import { box, sqlOnlyRequiredBox } from '../fixtures/schemas';
declare const db: Kysely<TestDb>;
const b = connect(sqlOnlyRequiredBox, db);
const table = b.sqlOnlyRequiredUsers!;
const defaults = sqlOnlyRequiredBox.sqlOnlyRequiredUsers!.generateDefaults();

// @ts-expect-error tenantId is required because it is sqlOnly, non-null, and has no DB default.
table.insert({
  ...defaults,
  name: 'Missing Tenant Type Test',
});

table.insert(
  {
    ...defaults,
    name: 'Typed Tenant',
  },
  { tenantId: 'tenant_typed' },
);

table.insert(
  {
    ...defaults,
    name: 'Bad Db Only',
  },
  {
    // @ts-expect-error non-sqlOnly fields are not accepted in the db-only parameter.
    name: 'not allowed',
  },
);

const usersBox = connect(box, db);

await usersBox.users.findMany({
  where: {
    name: { contains: 'Typed' },
    isActive: true,
  },
});

await usersBox.users.findMany({
  where: {
    // @ts-expect-error string-only operators are rejected for booleans.
    isActive: { contains: 'yes' },
  },
});
