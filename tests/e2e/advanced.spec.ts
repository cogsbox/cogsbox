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
  return { section, menu, live, topic, choose, press };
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
    for (const link of await menu.getByRole('link').all()) {
      await link.click();
      await expect(link).toHaveAttribute('data-selected', 'true');
      const variants = await section.locator('.cb-variants a').all();
      for (const variant of variants.length ? variants : [link]) {
        if (variant !== link) await variant.click();
        await expect(variant).toHaveAttribute('data-selected', 'true');
        count++;
        if (await section.locator('.cb-relations').count()) {
          await expect(section.locator('.cb-relations > section')).toHaveCount(9);
          expect(await page.evaluate(() => document.body.scrollWidth <= innerWidth)).toBe(true);
          continue;
        }
        const panel = section.getByRole('tabpanel');
        if (await section.getByLabel('Schema result').count()) {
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
  await choose('Text plugin');
  await expect(section.locator('.cb-instruction h2')).toBeInViewport();
  await expect.poll(position).toEqual(start);

  await menu.getByText('Nested defaults').evaluate((el) => el.scrollIntoView({ block: 'center' }));
  const end = await position();
  expect(end.offset).toBeGreaterThan(0);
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
  await expect(menu.getByText('Collections and reactivity')).toBeInViewport();
  await expect.poll(position).toEqual(start);
});

test('the table plugin is nested under Shape and Plugins and has shareable examples', async ({
  page,
}) => {
  const { section, menu, choose, live } = gallery(page);
  await expect(menu.locator('details')).toHaveCount(0);
  await expect(menu.locator('div').first().getByRole('link')).toHaveText([
    'Table plugin',
    'Text plugin',
    'Bookmarks plugin',
  ]);
  await expect(menu.getByText('Column controls')).toHaveCount(0);
  await expect(menu.getByRole('heading', { name: 'Plugins' })).toBeVisible();
  await expect(menu.getByRole('link', { name: 'Table plugin' })).toHaveAttribute(
    'data-selected',
    'true',
  );
  await expect(section.getByRole('tabpanel')).toContainText('const pluginName = "table"');
  await expect(section.getByRole('tabpanel')).toContainText('createPlugin(pluginName)');
  await section.getByRole('tab', { name: 'Register.tsx' }).click();
  await expect(section.getByRole('tabpanel')).toContainText('plugins: [tablePlugin]');
  await choose('Column controls');
  await expect(page).toHaveURL(/example=columns$/);
  await page.reload();
  await expect(live.getByRole('button', { name: 'Move Room left' })).toBeVisible();
  await expect(section.getByRole('link', { name: 'Column controls' })).toHaveAttribute(
    'data-selected',
    'true',
  );
});

test('column order, visibility, sorting, filters and pagination stay local to an array', async ({
  page,
}, info) => {
  const { live, press, choose } = gallery(page);
  await choose('Column controls');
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
  await choose('Independent tables');
  await press('Move Item right');
  await live.getByRole('combobox', { name: 'Room' }).selectOption('Office');
  await live.getByRole('searchbox').fill('Shelf');
  await expect(first).toHaveText(['0', 'Shelf', 'Office']);
  await press('West');
  await expect(first).toHaveText(['Rug', '8', 'Hall']);
  await press('East');
  await expect(first).toHaveText(['0', 'Shelf', 'Office']);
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

test('State methods, metadata and Shape forms respond to edits', async ({ page }) => {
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
  await choose('Isolated rendering');
  await press('Home +1');
  await expect(live).toContainText('Home · 1');
  await topic('Shape');
  await choose('Text plugin');
  await press('Format URL');
  await expect(live.getByRole('textbox')).toHaveValue('shape-state');
  await choose('Bookmarks plugin');
  await press('Docs · Pin');
  await expect(live).toContainText('Docs · Pinned');
  await expect(live.locator('pre')).not.toContainText('pinned');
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
