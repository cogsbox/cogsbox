import { s, schema, createSchemaBox } from 'cogsbox-shape';
import z from 'zod';
const userSchema = schema({
  _tableName: 'users',
  id: s.sqlite({ type: 'int', pk: true }).client({
    value: () => `new_${crypto.randomUUID().slice(0, 8)}`,
    clientPk: true,
  }),
  name: s.sqlite({ type: 'varchar', length: 100 }).client({ value: '' }),
  email: s.sqlite({ type: 'varchar', length: 255 }).server(({ sql }) => sql.email()),
  tenantId: s.sqlite({
    type: 'varchar',
    length: 100,
    nullable: true,
    field: 'tenant_id',
    sqlOnly: true,
  }),
  statusLabel: s.client(''),
  isActive: s
    .sqlite({ type: 'int' })
    .client({ value: false })
    .transform({
      toClient: (val: number) => val === 1,
      toDb: (val: boolean) => (val ? 1 : 0),
    }),
});

const box = createSchemaBox({ users: userSchema }, { users: {} });

const aliasedUserSchema = schema({
  _tableName: 'aliased_users',
  publicId: s.sqlite({ type: 'int', pk: true, field: 'user_id' }).client({
    value: () => `new_${crypto.randomUUID().slice(0, 8)}`,
    clientPk: true,
  }),
  name: s.sqlite({ type: 'varchar', length: 100 }).client({ value: '' }),
});

const aliasedBox = createSchemaBox({ aliasedUsers: aliasedUserSchema }, { aliasedUsers: {} });

const derivedUserSchema = schema({
  _tableName: 'derived_users',
  id: s.sqlite({ type: 'int', pk: true }).client({
    value: () => `new_${crypto.randomUUID().slice(0, 8)}`,
    clientPk: true,
  }),
  firstName: s.sqlite({ type: 'varchar', length: 100 }).client({ value: '' }),
  lastName: s.sqlite({ type: 'varchar', length: 100 }).client({ value: '' }),
  // Make fullName a DB-computed column by using sqlOnly
  fullName: s.sqlite({ type: 'varchar', length: 220, sqlOnly: true }),
}).derive({
  forDb: {
    fullName: (row) => `${row.firstName} ${row.lastName}`,
  },
});

const derivedBox = createSchemaBox({ derivedUsers: derivedUserSchema }, { derivedUsers: {} });

const sqlOnlyRequiredSchema = schema({
  _tableName: 'sql_only_required_users',
  id: s.sqlite({ type: 'int', pk: true }).client({
    value: () => `new_${crypto.randomUUID().slice(0, 8)}`,
    schema: z.string(),
    clientPk: true,
  }),
  name: s.sqlite({ type: 'varchar', length: 100 }).client({ value: '' }),
  tenantId: s.sqlite({
    type: 'varchar',
    length: 100,
    field: 'tenant_id',
    sqlOnly: true,
  }),
});

const sqlOnlyRequiredBox = createSchemaBox(
  { sqlOnlyRequiredUsers: sqlOnlyRequiredSchema },
  { sqlOnlyRequiredUsers: {} },
);

const refinedSchema = schema({
  _tableName: 'refined_events',
  id: s.sqlite({ type: 'int', pk: true }).client({
    value: () => `new_${crypto.randomUUID().slice(0, 8)}`,
    clientPk: true,
  }),
  startDate: s.sqlite({ type: 'varchar', length: 20 }).client({ value: '' }),
  endDate: s.sqlite({ type: 'varchar', length: 20 }).client({ value: '' }),
  isPublished: s.sqlite({ type: 'int' }).client({ value: 0 }),
  content: s.sqlite({ type: 'varchar', length: 500, nullable: true }).client({
    value: '',
  }),
}).refine((r) => [
  r(['server'], (row) => {
    const errors: { path: string[]; message: string }[] = [];
    if (row.startDate && row.endDate && row.startDate > row.endDate) {
      errors.push({
        path: ['endDate'],
        message: 'End date must be after start date',
      });
    }
    if (row.isPublished === 1 && !row.content) {
      errors.push({
        path: ['content'],
        message: 'Published events must have content',
      });
    }
    return errors.length > 0 ? errors : undefined;
  }),
]);

const refinedBox = createSchemaBox({ refinedEvents: refinedSchema }, { refinedEvents: {} });

const factorySchema = schema({
  _tableName: 'view_factories',
  id: s.sqlite({ type: 'int', pk: true }).client({
    value: () => `new_${crypto.randomUUID().slice(0, 8)}`,
    clientPk: true,
  }),
  name: s.sqlite({ type: 'varchar', length: 100 }).client({ value: '' }),
  isActive: s
    .sqlite({ type: 'int' })
    .client({ value: false })
    .transform({
      toClient: (val: number) => val === 1,
      toDb: (val: boolean) => (val ? 1 : 0),
    }),
  boxes: s.hasMany([]),
  tradeCount: s.client(0),
  totalPnl: s.client(0),
  statusLabel: s.client(''),
}).derive({
  forClient: {
    statusLabel: (row) => `${row.name} - ${row.isActive ? 'Active' : 'Inactive'}`,
  },
});

const factoryBoxSchema = schema({
  _tableName: 'view_boxes',
  id: s.sqlite({ type: 'int', pk: true }).client({
    value: () => `new_${crypto.randomUUID().slice(0, 8)}`,
    clientPk: true,
  }),
  factoryId: s.reference(() => factorySchema.id),
  label: s.sqlite({ type: 'varchar', length: 100 }).client({
    value: '',
  }),
  variant: s.hasOne(true),
});

const factoryBoxVariantSchema = schema({
  _tableName: 'view_box_variants',
  id: s.sqlite({ type: 'int', pk: true }).client({
    value: () => `new_${crypto.randomUUID().slice(0, 8)}`,
    clientPk: true,
  }),
  boxId: s.reference(() => factoryBoxSchema.id),
  color: s.sqlite({ type: 'varchar', length: 40 }).client({
    value: '',
  }),
});

const factoryViewBox = createSchemaBox(
  {
    factories: factorySchema,
    boxes: factoryBoxSchema,
    boxVariants: factoryBoxVariantSchema,
  },
  {
    factories: {
      boxes: { fromKey: 'id', toKey: factoryBoxSchema.factoryId },
    },
    boxes: {
      variant: { fromKey: 'id', toKey: factoryBoxVariantSchema.boxId },
    },
    boxVariants: {},
  },
);
export { box, aliasedBox, derivedBox, sqlOnlyRequiredBox, refinedBox, factoryViewBox };
