import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#cogsbox')).toHaveAttribute('aria-busy', 'false', { timeout: 30000 });
});

test('Shape shows the generated outputs before introducing State', async ({ page }) => {
  const demo = page.locator('#examples');
  const schema = demo.getByLabel('schema.ts');
  const types = demo.getByLabel('Client type');
  const database = demo.getByLabel('Database type');
  const sql = demo.getByLabel('SQLite', { exact: true });
  const defaults = demo.getByLabel('Defaults', { exact: true });
  await expect(schema).toContainText('email: s.sqlite');
  await expect(schema).toContainText('.client({ value: "email" })');
  await expect(schema).not.toContainText('.transform(');
  await expect(types).toContainText('active: number');
  await expect(types).toContainText('email: string');
  await expect(types).toContainText('channel: string');
  await expect(database).toContainText('active: number');
  await expect(sql).toContainText('CREATE TABLE contacts');
  await expect(sql).toContainText('email TEXT NOT NULL');
  await expect(sql).toContainText('active INTEGER NOT NULL');
  await expect(sql).toContainText('channel TEXT NOT NULL');
  await expect(sql).not.toContainText('DEFAULT');
  const originalSql = await sql.innerText();
  await expect(defaults).toContainText('"active": 0');
  await expect(defaults).toContainText('"email": ""');
  await expect(defaults).toContainText('"channel": "email"');
  await expect(demo.getByRole('region', { name: 'Client code' })).toHaveCount(0);

  await demo.getByRole('button', { name: 'Transforms', exact: true }).click();
  await expect(schema).toContainText('toClient');
  await expect(schema).toContainText('toDb');
  await expect(types).toContainText('active: boolean');
  await expect(database).toContainText('active: number');
  await expect(defaults).toContainText('"active": false');
  await expect(defaults).toContainText('"channel": "email"');
  await expect(demo.locator('.cb-conversions strong')).toHaveText(['true', '0']);
  await expect(demo.getByRole('region', { name: 'Client code' })).toHaveCount(0);
  await expect(sql).toHaveText(originalSql, { useInnerText: true });
});

test('field types distinguish storage, client values and defaults', async ({ page }) => {
  const demo = page.locator('#examples');
  await demo.getByRole('button', { name: 'Field types' }).click();
  const client = demo.getByLabel('Client type');
  const db = demo.getByLabel('Database type');
  await expect(client).toContainText('selected: boolean');
  await expect(client).not.toContainText('source:');
  await expect(db).toContainText('source: string');
  await expect(db).not.toContainText('selected:');
  const sql = demo.getByLabel('SQLite', { exact: true });
  await expect(sql).toContainText('source TEXT NOT NULL');
  await expect(sql).not.toContainText('selected');
  await expect(demo.getByLabel('Defaults', { exact: true })).toContainText('"selected": false');
});

test('hasMany loads each matching contact and transforms its active flag', async ({ page }) => {
  const demo = page.locator('#examples');
  await demo.getByRole('button', { name: 'Define relations' }).click();
  await expect(demo.getByLabel('contacts.ts')).toContainText('contacts: s.hasMany()');
  await expect(demo.getByLabel('SQLite', { exact: true })).toContainText(
    'FOREIGN KEY (teamId) REFERENCES teams(id)',
  );
  const matches = demo.getByRole('table', { name: 'Contact rows' }).locator('[data-focus=true]');
  await expect(matches.locator('td')).toHaveText(['1', 'Sam', '1', '1', 'Ava', '0']);
  await demo.getByRole('button', { name: 'Sales' }).click();
  await expect(matches).toHaveCount(0);
  await demo.getByRole('button', { name: 'Query relations' }).click();
  await expect(demo.getByLabel('query.ts')).toContainText('createView({ contacts: true })');
  const result = demo.getByLabel('Team with contacts');
  expect(JSON.parse(await result.innerText())).toEqual({ id: 2, name: 'Sales', contacts: [] });
  await demo.getByRole('button', { name: 'Studio' }).click();
  expect(JSON.parse(await result.innerText())).toEqual({
    id: 1,
    name: 'Studio',
    contacts: [
      { teamId: 1, name: 'Sam', active: true },
      { teamId: 1, name: 'Ava', active: false },
    ],
  });
});

test('State updates the field readouts independently and keeps edits in the directory', async ({
  page,
}) => {
  const demo = page.locator('#examples');
  await page.getByText('Try State').click();
  const code = demo.getByRole('tabpanel', { name: 'contact.tsx' });
  await expect(code).toContainText('email.$update');
  await expect(code).toContainText('active.$toggle()');
  await expect(code).not.toContainText('createShapePlugin');
  await expect(demo.getByLabel('SQLite', { exact: true })).toHaveCount(0);
  const email = demo.getByLabel('email renders');
  const active = demo.getByLabel('active renders');
  const before = await active.innerText();
  const emailBefore = await email.innerText();
  await demo.getByRole('textbox').fill('rose@example.com');
  await expect(demo.locator('.cb-readouts')).toContainText('rose@example.com');
  await expect(email).not.toHaveText(emailBefore);
  await expect(active).toHaveText(before);
  const after = await email.innerText();
  await demo.getByRole('switch').click();
  await expect(active).not.toHaveText(before);
  await expect(email).toHaveText(after);
  await demo.getByRole('button', { name: 'Collections' }).click();
  await expect(demo.locator('.cb-person').filter({ hasText: 'rose@example.com' })).toContainText(
    'Inactive',
  );
});

test('the same row edit works before and after filtering and sorting', async ({ page }) => {
  const demo = page.locator('#examples');
  await demo.getByRole('button', { name: 'Collections' }).click();
  const code = demo.getByRole('tabpanel', { name: 'contact.tsx' });
  const rows = demo.locator('.cb-person');
  await expect(code).toContainText('person.active.$toggle()');
  await expect(code).not.toContainText('$filter');
  await expect(demo.locator('.cb-compare')).toContainText('setContacts');
  await expect(rows.locator('span')).toHaveText([
    'sam@example.com',
    'ava@example.com',
    'lee@example.com',
  ]);
  await demo.getByRole('button', { name: 'Add contact' }).click();
  await expect(rows).toHaveCount(4);
  await demo.getByRole('button', { name: 'Remove last' }).click();
  await expect(rows).toHaveCount(3);
  await rows.last().getByRole('button').click();
  await expect(rows.last()).toContainText('Inactive');
  await rows.last().getByRole('button').click();
  await demo.getByRole('button', { name: 'Filter & sort' }).click();
  await expect(code).toContainText('person.active.$toggle()');
  await expect(code).toContainText('$filter');
  await expect(code).toContainText('$sort');
  await expect(rows.locator('span')).toHaveText(['lee@example.com', 'sam@example.com']);
  await rows.first().getByRole('button').click();
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toContainText('sam@example.com');
  const original = demo.locator('.cb-original div');
  await expect(original.locator('code')).toHaveText(['true', 'false', 'false']);
  await demo.getByRole('button', { name: 'Active only' }).click();
  await expect(rows.nth(1)).toContainText('Inactive');
  await demo.getByRole('button', { name: /Email A/ }).click();
  await expect(rows.first()).toContainText('sam@example.com');
  await expect(original.locator('span')).toHaveText([
    'sam@example.com',
    'ava@example.com',
    'lee@example.com',
  ]);
});

test('selection opens an editor for the original contact and can be cleared', async ({ page }) => {
  const demo = page.locator('#examples');
  await demo.getByRole('button', { name: 'Selection' }).click();
  const code = demo.getByRole('tabpanel', { name: 'contact.tsx' });
  await expect(code).toContainText('contacts.$getSelected()');
  await expect(code).toContainText('person.$toggleSelected()');
  const rows = demo.locator('.cb-select-person');
  const editor = demo.getByRole('region', { name: 'Selected contact' });
  const ava = rows.filter({ hasText: 'ava@example.com' });
  const sam = rows.filter({ hasText: 'sam@example.com' });
  await expect(editor).toHaveCount(0);
  await ava.click();
  await expect(ava).toHaveAttribute('aria-pressed', 'true');
  const email = editor.getByRole('textbox', { name: 'Email' });
  const active = editor.getByRole('switch', { name: 'Active' });
  await expect(email).toHaveValue('ava@example.com');
  await expect(active).not.toBeChecked();
  await active.click();
  await expect(ava.getByText('Active', { exact: true })).toBeVisible();
  await email.fill('ava.updated@example.com');
  await sam.click();
  await expect(email).toHaveValue('sam@example.com');
  const edited = rows.filter({ hasText: 'ava.updated@example.com' });
  await expect(edited).toHaveAttribute('aria-pressed', 'false');
  await edited.click();
  await expect(email).toHaveValue('ava.updated@example.com');
  await expect(active).toBeChecked();
  await edited.click();
  await expect(editor).toHaveCount(0);
  await expect(edited).toHaveAttribute('aria-pressed', 'false');
});

test('the same contact carries through integration, form binding and validation', async ({
  page,
}) => {
  const demo = page.locator('#examples');
  await demo.getByRole('button', { name: 'Integration' }).click();
  const code = demo.getByRole('tabpanel', { name: 'contact.tsx' });
  const tabs = demo.getByRole('tab');
  await expect(tabs).toHaveText(['schema.ts', 'setup.ts', 'contact.tsx']);
  const store = demo.getByRole('tabpanel', { name: 'setup.ts' });
  await expect(store).toContainText('createShapePlugin(box)');
  await expect(store).toContainText('from "./schema"');
  await tabs.nth(1).press('ArrowLeft');
  const schema = demo.getByRole('tabpanel', { name: 'schema.ts' });
  await expect(schema).toContainText('toClient');
  await expect(schema).not.toContainText('z.email(');
  await tabs.first().press('End');
  await expect(tabs.last()).toBeFocused();
  await expect(code).toContainText('from "./setup"');
  await expect(code).toContainText('active.$toggle()');
  const toggle = demo.getByRole('switch');
  await expect(toggle).not.toBeChecked();
  await expect(demo.getByRole('textbox')).toHaveValue('');
  await toggle.click();
  await expect(toggle).toBeChecked();
  await demo.getByRole('button', { name: 'Forms', exact: true }).click();
  await expect(code).toContainText('email.$formElement');
  const input = demo.getByRole('textbox');
  await input.fill('sam@');
  await input.blur();
  await expect(demo.locator('.cb-readouts')).toContainText('sam@');
  await tabs.nth(1).click();
  await expect(store).toContainText('createShapePlugin(box)');
  await expect(input).toHaveValue('sam@');
  await expect(demo.getByRole('alert')).toHaveCount(0);
  await expect(demo.getByRole('button', { name: 'Save' })).toHaveCount(0);

  await demo.getByRole('button', { name: 'Validation', exact: true }).click();
  await expect(input).toHaveValue('sam@');
  await expect(toggle).toBeChecked();
  await expect(code).toContainText('$validateGroup');
  const save = demo.getByRole('button', { name: 'Save' });
  await save.click();
  await expect(demo.getByRole('alert')).toHaveText('Enter a valid email.');
  await tabs.first().click();
  await expect(schema).toContainText('z.email(');
  await expect(demo.getByRole('alert')).toHaveText('Enter a valid email.');
  await tabs.last().click();
  const payload = demo.getByRole('status');
  await expect(payload).toBeEmpty();
  await input.fill('sam@example.com');
  await save.click();
  await expect(demo.getByRole('alert')).toHaveCount(0);
  await expect(payload.locator('dd')).toHaveText(['"sam@example.com"', '1', '"email"']);
  await toggle.click();
  await expect(payload).toBeEmpty();
  await save.click();
  await expect(payload.locator('dd')).toHaveText(['"sam@example.com"', '0', '"email"']);
  await page.getByText('Try Shape').click();
  await expect(demo.getByLabel('schema.ts')).not.toContainText('.transform(');
});

test('all walkthrough steps and generated outputs fit on narrow screens with reduced motion', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const demo = page.locator('#examples');
  const menu = demo.getByRole('navigation');
  await expect(menu.getByRole('button')).toHaveCount(13);
  for (const width of [1280, 1000, 820, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    for (const step of await menu.getByRole('button').all()) {
      await step.click();
      await expect(step).toHaveAttribute('aria-current', 'step');
      const tabs = demo.getByRole('tab');
      const group = await step.evaluate((el) => el.parentElement!.dataset.lib);
      const id = await step.getAttribute('data-step');
      await expect(tabs).toHaveCount(group === 'shape' ? 0 : group === 'state' ? 2 : 3);
      if (id === 'schema-validation') {
        const results = demo.getByLabel('Validation results', { exact: true });
        await expect(results).toContainText('"valid": true');
        await expect(results).toContainText('Enter a valid email.');
      } else if (group === 'shape') {
        const label = id === 'query' ? 'Team with contacts' : 'SQLite';
        await expect(demo.getByLabel(label, { exact: true })).toBeVisible();
      } else {
        await expect(demo.getByRole('tabpanel')).toHaveAccessibleName(
          id === 'integration' ? 'setup.ts' : 'contact.tsx',
        );
        if (id === 'reactive' || id === 'integration' || id === 'validation') {
          for (const tab of await tabs.all()) {
            await tab.click();
            const panel = demo.getByRole('tabpanel');
            const line = panel.locator('[data-row]').first();
            const inset = await line.evaluate((el) => {
              const style = getComputedStyle(el);
              return parseFloat(style.paddingLeft) + parseFloat(style.textIndent);
            });
            expect(inset).toBeGreaterThanOrEqual(10);
            expect(
              await panel.locator('pre').evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
            ).toBe(true);
          }
        }
      }
      expect(await demo.evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0);
      expect(
        await demo
          .locator('pre')
          .evaluateAll((nodes) => nodes.every((el) => el.scrollWidth <= el.clientWidth + 1)),
      ).toBe(true);
      expect(await page.evaluate(() => document.body.scrollWidth <= innerWidth)).toBe(true);
    }
  }
});

test('compares Shape and State agent patterns without shifting the page', async ({ page }) => {
  const guide = page.locator('#ai');
  const shape = guide.locator('.cb-twocol').first();
  const shapeBenefits = guide.getByRole('region', { name: 'How Shape helps coding agents' });
  await expect(shapeBenefits.getByRole('heading', { level: 4 })).toHaveText([
    'One definition, multiple layers',
    'Explicit data boundaries',
    'Schema-aware relationships',
  ]);
  for (const [file, rule] of [
    ['schema.sql', '.sqlite('],
    ['contact.ts', '.client('],
    ['index.ts', 'toClient:'],
    ['[id].ts', 'toDb:'],
  ] as const) {
    await page.getByRole('button', { name: file }).click();
    await expect(shape.locator('.cb-lit')).toContainText(rule);
  }
  const height = () => guide.evaluate((element) => element.getBoundingClientRect().height);
  const initialHeight = await height();
  const naturalHeight = await shape.evaluate((el) => el.getBoundingClientRect().height);
  // An oversized hidden State example must not stretch the visible file tree.
  const withTallSibling = await shape.evaluate((el) => {
    const sibling = el.parentElement!.nextElementSibling as HTMLElement;
    sibling.style.minHeight = '2000px';
    const measured = el.getBoundingClientRect().height;
    sibling.style.removeProperty('min-height');
    return measured;
  });
  expect(withTallSibling).toBe(naturalHeight);

  const views = guide.getByRole('group', { name: 'How each library helps a coding agent' });
  await views.getByText('State').click();
  const requests = guide.getByRole('group', { name: 'Packing list requests' });
  const code = guide.getByLabel('PackingList.tsx');
  for (const [prompt, method] of [
    ['tick off', 'packed.$toggle()'],
    ['carry-on view', '.$filter('],
    ['sort it', '.$sort('],
  ] as const) {
    await requests.getByText(prompt).click();
    await expect(code.locator('[aria-current]')).toContainText(method);
    await expect(code).toContainText('packed.$toggle()');
    expect(await height()).toBe(initialHeight);
  }

  const stateBenefits = guide.getByRole('region', { name: 'How State helps coding agents' });
  await expect(shapeBenefits).toBeHidden();
  await expect(stateBenefits.getByRole('heading', { level: 4 })).toHaveText([
    'The data is the API',
    'Reactivity built into reads',
    'Teach agents your own operations',
  ]);
  await views.getByText('Plugins').click();
  await expect(stateBenefits).toBeHidden();
  await expect(guide.getByLabel('Directory.tsx')).toContainText('contacts.$table');
  expect(await height()).toBe(initialHeight);
  await views.getByText('Shape').click();
  await expect(stateBenefits).toBeHidden();
  await expect(shapeBenefits).toBeVisible();
  expect(await shape.evaluate((el) => el.getBoundingClientRect().height)).toBe(naturalHeight);
  await expect(shape.locator('.cb-lit')).toContainText('toDb:');
  expect(await height()).toBe(initialHeight);
  expect(await page.evaluate(() => document.body.scrollWidth <= innerWidth)).toBe(true);
});

test('a table plugin shares its behavior but keeps separate settings for each array', async ({
  page,
}) => {
  const guide = page.locator('#ai');
  await guide.getByRole('button', { name: 'Plugins' }).click();
  const table = guide.getByRole('table');
  const search = guide.getByRole('searchbox');
  const source = guide.getByLabel('plugin.tsx');
  await expect(source.locator('.cb-code-type')).toContainText([
    'Row',
    'MethodContext<Row[]>',
    'string[]',
  ]);
  await expect(source).toContainText('.$filter(');
  await expect(source).toContainText('.$sort(');
  await expect(source).toContainText('rows.$list(');
  const panel = guide.getByLabel('Directory.tsx');
  await expect(panel).toContainText('contacts.$table(["name", "city"], search, sortBy)');
  await expect(panel).toContainText('companies.$table(["company", "employees"], search, sortBy)');
  await expect(panel.locator('[aria-current]')).toContainText('["name", "city"]');
  await expect(guide.getByRole('button', { name: 'Next', exact: true })).toHaveCount(0);
  await expect(table.getByRole('cell')).toHaveCount(12);
  await table.getByRole('button', { name: 'Name' }).click();
  await expect(table.getByRole('cell').first()).toHaveText('Alex Park');
  await search.fill('London');
  await expect(table.getByRole('cell')).toHaveText(['Ava Chen', 'London', 'River Cruz', 'London']);
  await guide.getByRole('button', { name: 'Companies', exact: true }).click();
  await expect(panel.locator('[aria-current]')).toContainText('["company", "employees"]');
  await expect(search).toHaveValue('');
  await expect(table.getByRole('columnheader')).toHaveText([/Company/, /Employees/]);
  await expect(table.getByRole('cell').first()).toHaveText('Copper Works');
  await table.getByRole('button', { name: 'Employees' }).click();
  await expect(table.getByRole('cell')).toHaveText([
    'Arrow',
    '7',
    'Elm Studio',
    '9',
    'Larch',
    '14',
    'North Press',
    '32',
    'Copper Works',
    '84',
    'Beacon',
    '120',
  ]);
  await guide.getByRole('button', { name: 'Contacts', exact: true }).click();
  await expect(search).toHaveValue('London');
  await expect(table.getByRole('columnheader').first()).toHaveAttribute('aria-sort', 'ascending');
  await guide.getByRole('button', { name: 'Companies', exact: true }).click();
  await expect(table.getByRole('cell').first()).toHaveText('Arrow');
});

test('Install keeps the current example, its input and the scroll position', async ({ page }) => {
  const nav = page.getByRole('navigation', { name: 'Main navigation' });
  const install = nav.getByRole('button', { name: 'Install' });
  await nav.getByRole('link', { name: 'Features' }).click();
  await expect(page).toHaveURL(/#examples$/);
  await page.locator('#contact-steps').getByRole('button', { name: 'Forms', exact: true }).click();
  const input = page.locator('#examples').getByRole('textbox');
  await input.fill('rose@example.com');
  await input.blur();
  const position = () => page.evaluate(() => window.scrollY);
  const y = await position();
  expect(y).toBeGreaterThan(0);
  await install.click();
  const dialog = page.getByRole('dialog', { name: 'Install Cogsbox' });
  await expect(dialog).toBeVisible();
  expect(await position()).toBe(y);
  await dialog.getByRole('button', { name: 'pnpm' }).click();
  await expect(dialog.locator('code')).toHaveText([
    'pnpm add cogsbox-shape zod@4',
    'pnpm add cogsbox-state',
  ]);
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(install).toBeFocused();
  await expect(input).toHaveValue('rose@example.com');
  expect(await position()).toBe(y);
  await install.click();
  await dialog.getByRole('button', { name: 'Close installation' }).click();
  await expect(dialog).toBeHidden();
  expect(await position()).toBe(y);
  await nav.getByRole('link', { name: /AI/ }).click();
  await expect(page).toHaveURL(/#ai$/);
  await page.getByRole('link', { name: 'Cogsbox' }).click();
  await expect.poll(position).toBe(0);
});

test('the agent banner links the library cards to the AI examples', async ({ page }) => {
  const banner = page.locator('.cb-twins + .cb-agent-banner');
  await expect(banner.getByRole('heading')).toHaveText('A pit of success for coding agents.');
  await expect(banner.locator(':scope > svg')).toBeInViewport({ ratio: 0.99 });
  await banner.getByRole('link', { name: 'See how it works' }).click();
  await expect(page).toHaveURL(/#ai$/);
  await expect(page.locator('#ai h2')).toBeInViewport();
});

test('the header and section backgrounds reach both viewport edges', async ({ page }) => {
  for (const selector of ['.cb-mast', '.cb-twins', '.cb-agent-banner', '#examples', '#ai']) {
    const bounds = await page.locator(selector).evaluate((el) => {
      const rect = el.getBoundingClientRect();
      return [rect.left, document.documentElement.clientWidth - rect.right];
    });
    expect(bounds).toEqual([0, 0]);
  }
});

test('both library illustrations stay in their panels across resizes', async ({ page }) => {
  const original = page.viewportSize()!;
  const figures = page.locator('.cb-product .cb-figure > svg');
  await expect(figures).toHaveCount(2);
  for (const viewport of [original, { width: 820, height: 900 }, original]) {
    await page.setViewportSize(viewport);
    for (const illustration of await figures.all()) {
      await expect(illustration).toBeInViewport({ ratio: 0.99 });
      const layout = await illustration.evaluate((svg) => {
        const panel = svg.closest('article')!;
        const art = svg.getBoundingClientRect();
        const copy = panel.querySelector('.cb-intro')!.getBoundingClientRect();
        return {
          visible: art.width > 0 && art.height > 0,
          separate: art.left >= copy.right || art.bottom <= copy.top,
        };
      });
      expect(layout).toEqual({ visible: true, separate: true });
    }
  }
});
