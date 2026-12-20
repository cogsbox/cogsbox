import { test, expect, type Page } from '@playwright/test';

function gallery(page: Page) {
  const section = page.locator('#advanced');
  const menu = section.getByRole('navigation', { name: 'Example menu' });
  const live = section.getByRole('region', { name: 'Live example' });
  const topic = (name: string) =>
    section
      .getByRole('navigation', { name: 'Libraries' })
      .getByRole('link', { name, exact: true })
      .click();
  const choose = (name: string) => section.getByRole('link', { name, exact: true }).click();
  const press = (name: string) => live.getByRole('button', { name, exact: true }).click();
  const openDemo = () => section.getByRole('tab', { name: 'Demo', exact: true }).click();
  return { section, menu, live, topic, choose, press, openDemo };
}

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#cogsbox')).toHaveAttribute('aria-busy', 'false', { timeout: 30000 });
  await expect(page.locator('#advanced')).toHaveCount(0);
  await page.getByRole('link', { name: 'Examples', exact: true }).click();
  await expect(page).toHaveURL(/\/examples$/);
  await expect(page.locator('#cogsbox')).toHaveAttribute('aria-busy', 'false');
});

test('the server renders the draft example before hydration', async ({ request }) => {
  const response = await request.get('/examples?example=drafts');
  expect(response.status()).toBe(200);
  const html = await response.text();
  expect(html).toContain('aria-label="Example menu"');
  expect(html).toContain('aria-label="Schema result"');
});

test('all advanced demos have runnable source and fit the viewport', async ({ page }, info) => {
  if (info.project.name === 'mobile') await page.setViewportSize({ width: 320, height: 850 });
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const { section, menu } = gallery(page);
  let count = 0;
  for (const library of await section
    .getByRole('navigation', { name: 'Libraries' })
    .getByRole('link')
    .all()) {
    await library.click();
    await expect(library).toHaveAttribute('data-selected', 'true');
    for (const link of await menu.locator(':scope > div > a').all()) {
      await link.click();
      await expect(link).toHaveAttribute('data-selected', 'true');
      const variants = await menu
        .getByRole('list', { name: 'Table plugin chapters' })
        .getByRole('link')
        .all();
      for (const variant of variants.length ? variants : [link]) {
        if (variant !== link) await variant.click();
        if (variant !== link) await expect(variant).toHaveAttribute('aria-current', 'page');
        count++;
        if (await section.locator('.cb-relations').count()) {
          await expect(section.locator('.cb-relations > section')).toHaveCount(9);
          expect(await page.evaluate(() => document.body.scrollWidth <= innerWidth)).toBe(true);
          continue;
        }
        const panel = section.getByRole('tabpanel');
        if (await section.locator('.cb-plugin-overview').count()) {
          await expect(section.locator('.cb-plugin-overview tbody .cb-code pre')).toHaveText([
            /\.root\(/,
            /\.initialState\(/,
            /\.transformState\(/,
            /setFieldMetaData/,
            /onFormUpdate/,
            /useHook/,
          ]);
          await expect(section.locator('.cb-plugin-overview tbody th strong')).toHaveText([
            'Custom methods',
            'Initial state',
            'State updates',
            'Metadata',
            'Event listeners',
            'React hooks',
          ]);
        } else if (await section.locator('.cb-plugin-guide').count()) {
          const guide = section.locator('.cb-plugin-guide');
          const demo = guide.getByRole('tab', { name: 'Demo', exact: true });
          const code = guide.getByRole('tab', { name: 'Code', exact: true });
          await demo.click();
          await expect(guide.getByLabel('Live example')).toBeVisible();
          await code.click();
          const source = guide.getByRole('region', { name: /plugin source/ });
          await expect(source.getByRole('tabpanel')).toContainText(
            /export default function|export const tablePlugin/,
          );
          await expect(source.locator('[data-focus=true]').first()).toBeVisible();
        } else if (await section.getByLabel('Schema result').count()) {
          await expect(panel).toContainText(/export const (result|box)/);
          await expect(panel).not.toContainText(/useState|react|<button/);
        } else {
          await expect(section.getByLabel('Live example')).toBeVisible();
          await expect(panel).toContainText(/export default function|export const tablePlugin/);
        }
        expect(await page.evaluate(() => document.body.scrollWidth <= innerWidth)).toBe(true);
        expect(await section.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
      }
    }
  }
  expect(count).toBeGreaterThanOrEqual(29);
  expect(errors).toEqual([]);
});

test('switching examples keeps the same menu and scrolls only the selected content', async ({
  page,
}, info) => {
  const { section, menu, choose, topic } = gallery(page);
  const position = () =>
    menu.evaluate((el) => ({
      top: el.getBoundingClientRect().top + window.scrollY,
      height: el.clientHeight,
      offset: el.scrollTop,
    }));
  const start = await position();
  await choose('Teams and members');
  await expect(section.locator('#step-Relations')).toBeInViewport();
  await expect.poll(position).toEqual(start);
  await menu.getByText('Nested defaults').evaluate((el) => el.scrollIntoView({ block: 'center' }));
  const end = await position();
  if (info.project.name === 'mobile') expect(end.offset).toBeGreaterThan(0);
  await choose('Nested defaults');
  await expect(section.locator('#step-Defaults')).toBeInViewport();
  await expect.poll(position).toEqual(end);
  await choose('Derived fields');
  await expect(section.locator('.cb-instruction h2')).toBeInViewport();
  await expect.poll(position).toEqual(end);
  if (info.project.name === 'desktop') {
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    await expect(section.getByLabel('Search examples')).toBeInViewport();
  } else {
    await section.getByText('Back to examples menu').click();
    await expect(menu).toBeInViewport();
  }
  await topic('State');
  await expect(menu.getByRole('heading', { name: 'Plugins' })).toBeInViewport();
  await choose('History plugin');
  await expect(
    section.getByRole('heading', { name: 'Give each field its own history' }),
  ).toBeInViewport();
});

test('the table plugin chapters keep their links and live demos', async ({ page }) => {
  const { section, menu, topic, choose, live, openDemo } = gallery(page);
  await expect(menu.getByRole('heading', { name: 'Plugins' })).toHaveCount(0);
  await topic('State');
  await choose('Table plugin');
  await expect(menu.getByRole('link', { name: 'Table plugin', exact: true })).toHaveAttribute(
    'data-selected',
    'true',
  );
  await expect(
    menu.getByRole('list', { name: 'Table plugin chapters' }).getByRole('link'),
  ).toHaveText([
    'Add a method to arrays',
    'Pass options to the method',
    'Use State inside a method',
    'Return JSX from a method',
    'Store settings on each array',
  ]);
  const views = section.getByRole('tablist', { name: 'Table plugin view' });
  const code = views.getByRole('tab', { name: 'Code' });
  const client = views.getByRole('tab', { name: 'Demo' });
  const files = section.getByRole('tablist', { name: 'Example files' });
  await expect(live).toBeVisible();
  await code.click();
  await expect(files.getByRole('tab')).toHaveText(['Register.tsx', 'plugin.tsx']);
  await expect(live).toBeHidden();
  await code.focus();
  await code.press('ArrowRight');
  await expect(client).toBeFocused();
  await expect(client).toHaveAttribute('aria-selected', 'true');
  await expect(files).toBeHidden();
  const stock = live.getByRole('button', { name: 'Stock' });
  const items = live.locator('tbody tr td:first-child');
  await stock.click();
  await expect(items).toHaveText(['Shelf', 'Stool', 'Lamp']);
  await live.getByRole('searchbox').fill('s');
  await expect(items).toHaveText(['Shelf', 'Stool']);
  await stock.click();
  await expect(items).toHaveText(['Stool', 'Shelf']);
  await code.click();
  await openDemo();
  await expect(live.getByRole('searchbox')).toHaveValue('s');
  await choose('Pass options to the method');
  await expect(page).toHaveURL(/example=columns$/);
  await page.reload();
  await expect(page.locator('#cogsbox')).toHaveAttribute('aria-busy', 'false');
  await expect(section.getByRole('link', { name: 'Pass options to the method' })).toHaveAttribute(
    'aria-current',
    'page',
  );
  await openDemo();
  await expect(live.getByRole('button', { name: 'Move Room left' })).toBeVisible();
});

test('the table walkthrough scrolls as a page and highlights each annotated source step', async ({
  page,
}, info) => {
  const { section, menu, topic, choose, live, openDemo } = gallery(page);
  await topic('State');
  await choose('Table plugin');
  const guide = section.getByRole('article', { name: 'Table plugin' });
  const panel = (name: string) => guide.getByRole('tabpanel', { name, exact: true });
  const marked = (file: string, line: string) =>
    panel(file).locator('[data-focus=true]').filter({ hasText: line });
  await expect(guide.locator('[data-plugin-step] h2')).toHaveText([
    'Add a method to arrays',
    'Pass options to the method',
    'Use State inside a method',
    'Return JSX from a method',
    'Store settings on each array',
  ]);
  await expect(guide.locator('[data-plugin-step] .cb-plugin-steps')).toHaveCount(5);
  await expect(guide.locator('[data-plugin-step] .cb-plugin-steps li .cb-code pre')).toHaveCount(
    13,
  );
  await expect(guide.locator('[data-plugin-step] :is(details,figure)')).toHaveCount(0);
  await guide.getByRole('tab', { name: 'Code', exact: true }).click();
  await expect(marked('plugin.tsx', '.array({ table })')).toBeVisible();
  await expect(marked('plugin.tsx', '.array({ table })')).toHaveCSS('border-left-width', '0px');
  await expect(menu.getByRole('link', { name: 'Table plugin', exact: true })).toHaveCSS(
    'box-shadow',
    'none',
  );
  const registration = guide.locator('#plugin-register .cb-lesson-focus');
  await expect(registration.locator('pre')).toHaveText([
    'export const tablePlugin = createPlugin("table").array({ table });',
    'return products.$table(["item", "stock"], { pageSize: 3 });',
    'const arrayField = ctx.state;',
  ]);
  if (info.project.name === 'desktop') {
    await registration.nth(2).hover();
    await expect(registration.nth(2)).toHaveCSS('background-color', 'rgb(244, 244, 245)');
    await expect(registration.nth(2)).toHaveCSS('box-shadow', 'none');
    await expect(registration.nth(2)).toHaveCSS('border-left-width', '0px');
  } else {
    await registration.nth(2).tap();
  }
  await expect(marked('plugin.tsx', 'const arrayField = ctx.state')).toBeVisible();
  await registration.nth(1).focus();
  await expect(marked('Register.tsx', 'products.$table')).toBeVisible();
  await registration.first().focus();
  await expect(marked('plugin.tsx', '.array({ table })')).toBeVisible();
  await choose('Pass options to the method');
  const arrayMethod = guide.locator('#plugin-columns');
  await expect(arrayMethod.getByRole('heading', { level: 3 })).toHaveText([
    'Pass the column names and options',
    'Keep the visible columns',
  ]);
  const signature = arrayMethod.locator('.cb-plugin-steps pre').first();
  const separator = await arrayMethod
    .locator('.cb-plugin-steps li')
    .nth(1)
    .evaluate((step) => getComputedStyle(step, '::before').borderTopWidth);
  expect(separator).toBe('1px');
  await expect(arrayMethod.locator('.cb-plugin-steps .cb-code').first()).toHaveCSS(
    'background-color',
    'rgb(34, 33, 41)',
  );
  await expect(signature).toContainText('customize: true');
  await arrayMethod.locator('.cb-lesson-focus').last().click();
  await expect(panel('plugin.tsx')).toContainText('import { createPluginContext');
  await expect(panel('plugin.tsx')).toContainText('export type TableState');
  const declaration = marked('plugin.tsx', 'const columns = order.filter');
  await expect(declaration).toBeVisible();
  expect(
    await declaration.evaluate((row) => {
      const pane = row.closest('pre')!.getBoundingClientRect();
      const rect = row.getBoundingClientRect();
      return rect.bottom > pane.top && rect.top < pane.bottom;
    }),
  ).toBe(true);
  await choose('Store settings on each array');
  await expect(menu.getByRole('link', { name: 'Store settings on each array' })).toHaveAttribute(
    'data-reading',
    'true',
  );
  const metadata = guide.locator('#plugin-branches .cb-lesson-focus').first();
  if (info.project.name === 'mobile') await metadata.tap();
  else await metadata.focus();
  const context = marked('plugin.tsx', 'const state: TableState = ctx.getFieldMetaData()');
  await expect(context).toBeVisible();
  expect(
    await context.evaluate((row) => {
      const pane = row.closest('pre')!.getBoundingClientRect();
      const rect = row.getBoundingClientRect();
      return rect.bottom > pane.top && rect.top < pane.bottom;
    }),
  ).toBe(true);
  await openDemo();
  await expect(live.getByRole('searchbox')).toBeVisible();
  if (info.project.name === 'mobile') await metadata.tap();
  else await metadata.click();
  await expect(context).toBeVisible();

  if (info.project.name === 'desktop')
    await guide.getByRole('tab', { name: 'Code', exact: true }).hover();

  const formatting = guide.locator('#plugin-prices');
  await formatting.evaluate((element) => element.scrollIntoView({ block: 'start' }));
  await expect(menu.getByRole('link', { name: 'Return JSX from a method' })).toHaveAttribute(
    'data-reading',
    'true',
  );
  await expect(marked('plugin.tsx', 'const value = row[key]?.$get()')).toBeVisible();
  const reference = guide.locator('.cb-plugin-reference');
  await expect(reference).toBeInViewport();
  expect(await page.evaluate(() => scrollY)).toBeGreaterThan(0);
  expect(await guide.evaluate((element) => element.scrollTop)).toBe(0);
  if (info.project.name === 'mobile') {
    const heading = await formatting
      .getByRole('heading', { name: 'Return JSX from a method' })
      .boundingBox();
    const pane = await reference.boundingBox();
    expect(heading!.y).toBeGreaterThanOrEqual(pane!.y + pane!.height);
  } else {
    const bottomGap = await reference.evaluate(
      (pane) => innerHeight - pane.getBoundingClientRect().bottom,
    );
    expect(bottomGap).toBeCloseTo(16, 0);
  }
  await openDemo();
  await expect(live.getByRole('button', { name: 'Retail' })).toBeVisible();
});

test('column order, visibility, sorting, filters and pagination stay local to an array', async ({
  page,
}, info) => {
  const { live, press, topic, choose, openDemo } = gallery(page);
  await topic('State');
  await choose('Table plugin');
  await choose('Pass options to the method');
  await openDemo();
  const headers = live.getByRole('columnheader');
  const first = live.locator('tbody tr').first().getByRole('cell');
  await press('Move Room left');
  await expect(first).toHaveText(['Office', 'Lamp', '14']);
  await headers.last().getByRole('button', { name: 'Stock', exact: true }).click();
  await expect(first).toHaveText(['Office', 'Shelf', '0']);
  if (info.project.name === 'desktop') {
    await headers.last().dragTo(headers.first());
    await expect(first).toHaveText(['0', 'Office', 'Shelf']);
  }
  await live.getByRole('group', { name: 'Visible columns' }).getByText('Room').click();
  await expect(headers).toHaveCount(2);
  await live.getByLabel('Rows per page').selectOption('5');
  await expect(live.locator('tbody tr')).toHaveCount(5);
  await press('Reset');
  await expect(first).toHaveText(['Lamp', 'Office', '14']);
  await choose('Store settings on each array');
  await openDemo();
  await press('Move Item right');
  await live.getByRole('combobox', { name: 'Room' }).selectOption('Office');
  await live.getByRole('searchbox').fill('Shelf');
  await expect(first).toHaveText(['0', 'Shelf', 'Office']);
  await press('West');
  await expect(first).toHaveText(['Rug', '8', 'Hall']);
  await press('East');
  await expect(first).toHaveText(['0', 'Shelf', 'Office']);
});

test('the table plugin filters and sorts before paging and formatting cells', async ({ page }) => {
  const { live, topic, choose, press, openDemo } = gallery(page);
  await topic('State');
  await choose('Table plugin');
  const items = live.locator('tbody tr td:first-child');
  await choose('Use State inside a method');
  await openDemo();
  await live.getByRole('combobox', { name: 'Room' }).selectOption('Office');
  await press('Stock');
  await expect(items).toHaveText(['Shelf', 'Desk']);
  await press('Next');
  await expect(items).toHaveText(['Lamp']);
  const search = live.getByRole('searchbox');
  await search.fill('desk');
  await expect(items).toHaveText(['Desk']);
  await search.fill('stool');
  await expect(live.getByRole('status')).toHaveText('No matches');
  await choose('Return JSX from a method');
  await openDemo();
  await press('Retail');
  await expect(items).toHaveText(['Tray', 'Clock', 'Lamp', 'Rug', 'Stool']);
  await press('Next');
  await expect(live.locator('tbody tr').first().getByRole('cell')).toHaveText([
    'Shelf',
    '$125.00',
    'Sold out',
  ]);
});

test('one continuous walkthrough connects the schema, stored rows and view results', async ({
  page,
}, info) => {
  const { section, choose } = gallery(page);
  const search = section.getByLabel('Search examples');
  await search.fill('no-such-method');
  await section.getByText('Clear search').click();
  await search.fill('hasMany');
  await choose('One to many');
  const guide = section.getByRole('article', { name: 'ORM and relations' });
  await expect(guide.locator('h2')).toHaveText([
    '01Teams and members',
    '02ORM reads and writes',
    '03One to many',
    '04Many to one',
    '05Nested relations',
    '06One to one',
    '07Many to many',
    '08Named views',
    '09Nested defaults',
  ]);
  await expect(guide.getByRole('tab')).toHaveCount(0);
  await expect(section.getByRole('link', { name: 'Stored rows' })).toHaveCount(0);
  await expect(guide.locator('[data-focus=true]')).toHaveCount(0);
  const setup = guide.locator('#relation-relations');
  await expect(setup.getByRole('table')).toHaveCount(2);
  await expect(setup.getByLabel('schema.ts')).not.toContainText(/tasks|profiles|links|tags/);
  await expect(guide.getByLabel('schema.ts')).toContainText('s.reference(() => teams.id)');
  await expect(setup.getByLabel('schema.sql')).toBeVisible();
  if (info.project.name === 'desktop') {
    const schema = await setup.getByLabel('schema.ts').boundingBox();
    const rows = await setup.getByRole('table', { name: 'members' }).boundingBox();
    const sql = await setup.getByLabel('schema.sql').boundingBox();
    expect(sql!.x).toBeGreaterThanOrEqual(schema!.x + schema!.width);
    expect(sql!.y).toBeGreaterThanOrEqual(rows!.y + rows!.height);
  }
  await setup.getByText('Inserts and setup commands').click();
  await expect(setup.getByLabel('rows inserts')).toContainText('INSERT INTO members');
  await expect(guide.getByLabel('schema.sql')).toContainText(
    'FOREIGN KEY (teamId) REFERENCES teams(id)',
  );
  await expect(setup.getByLabel('schema.sql')).not.toContainText(/tasks|profiles|task_tags/);
  for (const id of ['nested', 'profile', 'junction']) {
    await guide.locator('#relation-' + id + ' > details > summary').click();
  }
  await expect(guide.getByRole('table')).toHaveCount(6);
  await expect(guide.getByRole('table', { name: 'members' })).toContainText('Kit');
  await expect(guide.getByLabel('relations.ts')).toContainText('toKey: members.teamId');
  await expect(guide.getByLabel('Many.ts')).toContainText('roster.findById(1)');
  await expect(guide.getByLabel('Many.ts')).not.toContainText(/parse\(|Sam|Ava/);
  const result = async (slug: string) =>
    JSON.parse(
      await guide
        .locator('#relation-' + slug)
        .getByLabel('Result')
        .innerText(),
    );
  expect(await result('orm')).toEqual({
    added: { id: 5, teamId: 1, name: 'Jo' },
    moved: { id: 5, teamId: 2, name: 'Jo' },
    afterDelete: null,
  });
  expect((await result('many')).members.map((r: { name: string }) => r.name)).toEqual([
    'Sam',
    'Ava',
  ]);
  expect((await result('one'))[2].team.name).toBe('Sales');
  expect((await result('profile')).profile.role).toBe('Designer');
  expect((await result('junction'))[0].links[1].tag.name).toBe('Priority');
  expect((await result('nested')).members[0].tasks[0].title).toBe('Sketch');
  const views = await result('views');
  expect(views.roster.members[0]).not.toHaveProperty('tasks');
  expect(views.board.members[0].tasks[0].title).toBe('Sketch');
  const defaults = await result('defaults');
  expect(defaults.members).toHaveLength(2);
  expect(defaults.members[0].tasks).toHaveLength(1);
  await choose('Nested relations');
  await expect(guide.locator('#step-Nested')).toBeInViewport();
  await page.reload();
  await expect(guide.locator('#step-Nested')).toBeInViewport();
  await choose('Teams and members');
  await expect(guide.locator('#step-Relations')).toBeInViewport();
});

test('the plugin overview lists capabilities and history tracks each field separately', async ({
  page,
}) => {
  const { section, live, topic, choose, press } = gallery(page);
  await topic('State');
  await expect(section.getByRole('heading', { name: 'What is a State plugin?' })).toBeVisible();
  await expect(section.getByLabel('stock.ts')).toContainText('createPlugin("stock").number(');
  await expect(section.getByLabel('stock.ts')).toContainText('plugins: [stockPlugin]');
  await expect(section.getByLabel('App.tsx')).toContainText('lamps.$adjust(-1)');
  await expect(section.getByLabel('App.tsx')).toContainText('<PluginRunner>');
  await choose('History plugin');
  await section.locator('.cb-lesson-focus').last().click();
  await expect(section.locator('[data-focus=true]')).toHaveText([
    'ctx.$update(to);',
    'ctx.setFieldMetaData(stacks);',
    'ctx.notifyPluginMeta();',
  ]);
  await section.getByRole('tab', { name: 'Demo' }).click();
  await press('Increase Lamp');
  await press('Decrease Desk');
  await press('Undo Lamp');
  await expect(live.getByLabel('Lamp stock')).toHaveText('14');
  await expect(live.getByLabel('Desk stock')).toHaveText('6');
  await press('Redo Lamp');
  await expect(live.getByLabel('Lamp stock')).toHaveText('15');
  await press('Undo Lamp');
  await press('Decrease Lamp');
  await expect(live.getByRole('button', { name: 'Redo Lamp' })).toBeDisabled();
  expect(JSON.parse(await live.locator('pre').innerText())).toEqual({
    Lamp: 13,
    Desk: 6,
    Stool: 3,
  });
});

test('the draft plugin restores edits on reload and clears the saved copy', async ({ page }) => {
  const { live, topic, choose, press } = gallery(page);
  await topic('State');
  await choose('Draft plugin');
  const supplier = live.getByLabel('Supplier');
  const notes = live.getByLabel('Order notes');
  await supplier.fill('Oak & Co.');
  await notes.fill('Six lamps');
  await Promise.all([page.waitForEvent('load'), press('Reload tab')]);
  await expect(supplier).toHaveValue('Oak & Co.');
  await expect(notes).toHaveValue('Six lamps');
  await press('Clear draft');
  await expect(supplier).toHaveValue('');
  await page.reload();
  await expect(page.locator('#cogsbox')).toHaveAttribute('aria-busy', 'false');
  await expect(notes).toHaveValue('');
  await expect(live.getByRole('button', { name: 'Clear draft' })).toBeDisabled();
});

test('validation layers show which names pass each check', async ({ page }) => {
  const { section, choose } = gallery(page);
  await choose('Validation layers');
  const table = section.getByRole('table', { name: 'Username validation' });
  const checks = (name: string) =>
    table
      .getByRole('row')
      .filter({ has: page.getByRole('rowheader', { name, exact: true }) })
      .getByRole('cell');
  await expect(checks('ab')).toHaveText(['Pass', 'Fail', 'Fail']);
  await expect(checks('sam')).toHaveText(['Pass', 'Pass', 'Fail']);
  await expect(checks('samantha')).toHaveText(['Pass', 'Pass', 'Pass']);
});

test('each score renders independently', async ({ page }) => {
  const { live, topic, choose, press } = gallery(page);
  await topic('State');
  await choose('Isolated rendering');
  const home = live.getByLabel('Home renders');
  const away = live.getByLabel('Away renders');
  const initialHome = Number(await home.innerText());
  const initialAway = Number(await away.innerText());
  await press('Home +1');
  await expect(live).toContainText('Home · 1');
  await expect(home).toHaveText(String(initialHome + 1));
  await expect(away).toHaveText(String(initialAway));
  await press('Away +1');
  await expect(live).toContainText('Away · 1');
  await expect(home).toHaveText(String(initialHome + 1));
  await expect(away).toHaveText(String(initialAway + 1));
});

test('State methods and Shape forms respond to edits', async ({ page }) => {
  const { live, topic, choose, press } = gallery(page);
  await topic('State');
  await choose('Merge duplicates');
  await press('Add lamp');
  await expect(live).toContainText('Lamp × 2');
  await press('Add desk');
  await press('Remove Desk');
  await expect(live).not.toContainText('Desk × 1');
  await expect(live).toContainText('Lamp × 2');
  await choose('Toggle values');
  await press('Code');
  await expect(live.locator('pre')).toContainText('Code');
  await topic('Shape + State');
  await choose('Editable relations');
  await live.getByRole('textbox').first().fill('Taylor');
  await expect(live.locator('pre')).toContainText('Taylor');
  await choose('Validation groups');
  await press('Check name');
  await expect(live.getByRole('alert')).toHaveCount(1);
  await press('Check both');
  await expect(live.getByRole('alert')).toHaveCount(2);
  await live.getByRole('textbox').first().fill('Taylor');
  await live.getByRole('textbox').last().fill('taylor@example.com');
  await expect(live.getByRole('alert')).toHaveCount(0);
  await choose('Save and reload');
  await live.getByRole('textbox').fill('Draft 1');
  await press('Save locally');
  await expect(live.getByRole('status')).toContainText('Save · success');
  await live.getByRole('textbox').fill('Draft 2');
  await press('Reload saved');
  await expect(live.getByRole('textbox')).toHaveValue('Draft 1');
});
