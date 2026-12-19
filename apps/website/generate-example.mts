// Run with pnpm --filter cogsbox-shape exec tsx --tsconfig ../../tsconfig.source.json ../../apps/website/generate-example.mts
import { fileURLToPath } from 'node:url';
import { generateSQL } from '../../packages/cogsbox-shape/src/generateSQL.ts';
import * as basic from './src/example/basic.ts';
import * as transformed from './src/example/transforms.ts';
import * as validated from './src/example/schema.ts';

const file = fileURLToPath(new URL('./src/example/contacts.sql', import.meta.url));
const sql = await generateSQL({ contact: basic.contact }, file);
for (const { contact } of [transformed, validated]) {
  if ((await generateSQL({ contact }, file)) !== sql) throw new Error('The contact table changed');
}
console.log(sql);
