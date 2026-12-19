import { createSchema, s, schema } from 'cogsbox-shape';
import { createSqliteDb } from 'cogsbox-shape/db/sqlite';
import { createShapePlugin } from 'cogsbox-shape/state';
import { createD1Db } from 'cogsbox-shape/db/cloudflare-d1';
import { connect } from 'cogsbox-shape/db';
const user = createSchema(schema({ _tableName: 'user', name: s.sqlite({ type: 'text' }) }));
user.toDb({ name: 'Ada' });
// @ts-expect-error name is a string
user.toDb({ name: 10 });
export { createShapePlugin, createSqliteDb, createD1Db, connect };
