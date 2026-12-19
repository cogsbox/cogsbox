import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#cogsbox')).toHaveAttribute('aria-busy', 'false', { timeout: 30000 });
});

test('Shape transforms, validates and infers from the selected column', async ({ page }) => {
  await expect(page.getByRole('heading', { name: 'Cogsbox' })).toBeVisible();
  await page.getByRole('switch').click();
  const result = page.locator('.cb-result');
  await expect(result.locator('output')).toHaveText(['false', '0']);
  await page.getByText('Server validation', { exact: true }).click();
  await page.getByText('Try invalid').click();
  await expect(result.getByRole('status')).toContainText('Enter a valid');
  await page.getByText('Fix email').click();
  await expect(result.getByRole('status')).toContainText('Valid email');
  await page.getByText('Type inference', { exact: true }).click();
  await result.getByText('text', { exact: true }).click();
  await expect(result.getByRole('status')).toContainText('stock: string');
});

test('State updates the intended field and product', async ({ page }) => {
  await page.getByText('Try State').click();
  await page.getByLabel('Increase counter').click();
  await expect(page.locator('.cb-count output')).toHaveText('5');
  await page.getByText('Form bindings').click();
  await page.getByLabel('First name').fill('Jo');
  await expect(page.getByLabel('Surname')).toHaveValue('Bell');
  await page.getByText('Reactive lists').click();
  await page.getByLabel('Reverse price order').click();
  await page.getByLabel('In stock for Dune').click();
  await expect(page.getByLabel('In stock for Dune')).toHaveText('Sold out');
  await expect(page.getByLabel('In stock for Headphones')).toHaveText('In stock');
});

test('compares field rules and shows local vs shared cart state without shifting the page', async ({
  page,
}) => {
  for (const [file, rule] of [
    ['schema.sql', '.sqlite('],
    ['contact.ts', '.client('],
    ['index.ts', 'toClient:'],
    ['[id].ts', 'toDb:'],
  ] as const) {
    await page.getByRole('button', { name: file }).click();
    await expect(page.locator('.cb-lit')).toContainText(rule);
  }
  const guide = page.locator('#ai');
  const height = () => guide.evaluate((element) => element.getBoundingClientRect().height);
  const initialHeight = await height();
  const shape = guide.locator('.cb-twocol').first();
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
  const copied = guide.getByRole('region', { name: 'Separate copies' });
  const shared = guide.getByRole('region', { name: 'Shared state' });
  await expect(shared).toBeVisible();
  expect(await height()).toBe(initialHeight);

  await expect(copied.locator('.cb-bag-file b')).toHaveText([
    'CartItem.tsx',
    'Summary.tsx',
    'Shipping.tsx',
  ]);
  await expect(shared.locator('.cb-bag-store b')).toHaveText('cart.quantity');
  await expect(shared.getByLabel('Shared quantity')).toHaveText('3');
  await expect(shared.locator('.cb-bag-total').getByText('$75')).toBeVisible();
  await expect(shared.getByText('Free shipping', { exact: true })).toBeVisible();
  const remove = copied.getByRole('button', { name: 'Remove one tote' });
  await remove.click();
  for (const example of [copied, shared]) {
    await expect(example.locator('.cb-bag-total').getByText('$50')).toBeVisible();
    await expect(example.getByText('$25 to free shipping')).toBeVisible();
  }
  await remove.click();
  await expect(remove).toBeDisabled();
  await expect(shared.getByText('$50 to free shipping')).toBeVisible();
  const add = shared.getByRole('button', { name: 'Add one tote' });
  await add.click();
  await add.click();
  await expect(shared.locator('.cb-bag-total').getByText('$75')).toBeVisible();
  await expect(shared.getByText('Free shipping', { exact: true })).toBeVisible();
  await expect(copied.locator('.cb-bag-total').getByText('$50')).toBeVisible();
  await expect(copied.getByText('$25 to free shipping')).toBeVisible();
  await expect(copied.getByLabel('Tote quantity')).toHaveText('3');
  await expect(shared.getByLabel('Shared quantity')).toHaveText('3');
  expect(await height()).toBe(initialHeight);
  await views.getByText('Shape').click();
  await expect(shared).toBeHidden();
  expect(await shape.evaluate((el) => el.getBoundingClientRect().height)).toBe(naturalHeight);
  await expect(guide.locator('.cb-lit')).toContainText('toDb:');
  expect(await height()).toBe(initialHeight);
  expect(await page.evaluate(() => document.body.scrollWidth <= innerWidth)).toBe(true);
});

test('Install keeps the current example, its input and the scroll position', async ({ page }) => {
  const nav = page.getByRole('navigation', { name: 'Main navigation' });
  const install = nav.getByRole('button', { name: 'Install' });
  await nav.getByRole('link', { name: 'Examples' }).click();
  await expect(page).toHaveURL(/#examples$/);
  const toggle = page.getByRole('switch');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-checked', 'false');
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
  await expect(toggle).toHaveAttribute('aria-checked', 'false');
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

test('the header and section backgrounds reach both viewport edges', async ({ page }) => {
  for (const selector of ['.cb-mast', '.cb-twins', '#examples', '#ai']) {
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
