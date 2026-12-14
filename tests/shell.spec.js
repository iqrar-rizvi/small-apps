import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const PARKED = ['rubric-calculator', 'release-issue-previewer', 'bug-ticket-checker'];

test('the hub shows no parked app, no card and no broken link', async ({ page }) => {
  await page.goto('./');
  await expect(page.locator('h1')).toHaveText('Small Apps');
  await expect(page.locator('.cards li')).toHaveCount(1);
  await expect(page.getByTestId('hub-empty')).toHaveCount(0);
  for (const slug of PARKED) await expect(page.locator(`a[href*="${slug}"]`), slug).toHaveCount(0);
  await expect(page.getByText(/coming soon|draft|wip/i)).toHaveCount(0);
  // The menu holds the way home and the live apps only.
  await expect(page.getByRole('navigation', { name: 'Apps' }).locator('a')).toHaveText(['All Apps', 'Release Triage']);
});

test('the portfolio link goes to the portfolio home page', async ({ page }) => {
  await page.goto('./');
  await expect(page.locator('.topnav').getByRole('link', { name: 'Portfolio' })).toHaveAttribute('href', 'https://iqrar-rizvi.github.io/');
});

for (const slug of PARKED) {
  test(`${slug}: an old link shows a calm parked page with a way back`, async ({ page }) => {
    await page.goto(`./#/${slug}`);
    await expect(page.locator('h1')).toHaveText('Parked for Now');
    await expect(page).toHaveTitle('Parked for Now | Iqrar Rizvi');
    await expect(page.getByTestId('parked')).toContainText('Parked for now');
    await expect(page.getByTestId('not-found')).toHaveCount(0);
    await page.getByRole('link', { name: 'Back to Small Apps' }).click();
    await expect(page.locator('h1')).toHaveText('Small Apps');
    await expect(page.locator('.cards li')).toHaveCount(1);
  });
}

test('a route that does not exist shows a way back instead of a blank page', async ({ page }) => {
  await page.goto('./#/no-such-app');
  await expect(page.getByTestId('not-found')).toContainText('That app does not exist');
  await expect(page.locator('h1')).toHaveText('App not found');
  await page.getByRole('link', { name: 'Back to All Apps' }).click();
  await expect(page.locator('h1')).toHaveText('Small Apps');
});

test('the theme choice is remembered between visits', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('./');
  await page.getByRole('button', { name: 'Switch to Dark Mode' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

test('the About box opens and closes, and the page sends nothing out', async ({ page }) => {
  const out = [];
  page.on('request', (r) => { if (!r.url().startsWith('http://127.0.0.1')) out.push(r.url()); });
  await page.goto('./');
  await page.getByRole('button', { name: 'About' }).click();
  await expect(page.getByRole('dialog')).toContainText('Built with Claude');
  await page.getByRole('button', { name: 'Close' }).click();
  await expect(page.getByRole('dialog')).toBeHidden();
  expect(out).toEqual([]);
});

test('there is one slim top bar, no side menu and no repeated title, and the footer line is quiet', async ({ page }) => {
  await page.goto('./#/release-triage');
  expect((await page.locator('.topnav').boundingBox()).height).toBe(56);
  await expect(page.locator('.side, .tabbar, .toolbar')).toHaveCount(0);
  await expect(page.locator('h1')).toHaveCount(1);
  // The title is written once on the page; the About box is closed, so its heading is not on screen.
  const shown = await page.evaluate(() => [...document.querySelectorAll('body *')].filter((e) => e.children.length === 0 && e.offsetParent !== null && e.textContent.includes('Release-to-KB Triage Checklist')).length);
  expect(shown).toBe(1);
  await expect(page.locator('.crumbs')).toContainText('Small Apps');
  await expect(page.locator('.foot')).toContainText('Saved on this device only');
});

test('on a phone the top bar keeps the switcher in reach, and nothing sticks out', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto('./');
  await expect(page.locator('.side, .tabbar')).toHaveCount(0);
  await page.locator('.switcher').getByRole('link', { name: 'Release Triage' }).click();
  await expect(page.locator('h1')).toHaveText('Release-to-KB Triage Checklist');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

for (const scheme of ['light', 'dark']) {
  for (const hash of ['', PARKED[0], 'no-such-app']) {
    test(`no serious accessibility problems at #/${hash} (${scheme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto(`./#/${hash}`);
      await expect(page.locator('h1')).toBeVisible();
      const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
      expect(r.violations.map((v) => `${v.id}: ${v.nodes[0].target}`)).toEqual([]);
    });
  }
}

test('the app can be installed: a manifest with icons that exist', async ({ page, request }) => {
  await page.goto('./');
  const href = await page.locator('link[rel=manifest]').getAttribute('href');
  const m = await (await request.get(href)).json();
  expect(m.display).toBe('standalone');
  expect(m.start_url).toBe('/small-apps/');
  for (const icon of m.icons) expect((await request.get(icon.src)).status(), icon.src).toBe(200);
  expect((await request.get('/small-apps/sw.js')).status()).toBe(200);
});
