import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const PARKED = ['rubric-calculator', 'release-issue-previewer', 'bug-ticket-checker'];

test('the hub shows no parked app, no card and no broken link', async ({ page }) => {
  await page.goto('./');
  await expect(page.locator('h1')).toHaveText('Workbench');
  await expect(page.locator('.cards li')).toHaveCount(2);
  await expect(page.getByTestId('hub-empty')).toHaveCount(0);
  for (const slug of PARKED) await expect(page.locator(`a[href*="${slug}"]`), slug).toHaveCount(0);
  await expect(page.getByText(/coming soon|draft|wip/i)).toHaveCount(0);
  // The left panel holds the hub, the portfolio and the live apps only.
  await expect(page.getByRole('navigation', { name: 'Workbench' }).locator('a')).toHaveText(['Workbench', 'Portfolio', 'All Tools', 'Release Triage', 'Release Gate']);
  await expect(page.getByRole('navigation', { name: 'Workbench' }).getByRole('link', { name: 'All Tools', exact: true })).toHaveAttribute('aria-current', 'page');
});

test('the portfolio link goes to the portfolio home page', async ({ page }) => {
  await page.goto('./');
  await expect(page.locator('.rail').getByRole('link', { name: 'Portfolio' })).toHaveAttribute('href', 'https://iqrar-rizvi.github.io/');
});

for (const slug of PARKED) {
  test(`${slug}: an old link shows a calm parked page with a way back`, async ({ page }) => {
    await page.goto(`./#/${slug}`);
    await expect(page.locator('h1')).toHaveText('Parked for Now');
    await expect(page).toHaveTitle('Parked for Now | Iqrar Rizvi');
    await expect(page.getByTestId('parked')).toContainText('Parked for now');
    await expect(page.getByTestId('not-found')).toHaveCount(0);
    await page.getByRole('link', { name: 'Back to Workbench' }).click();
    await expect(page.locator('h1')).toHaveText('Workbench');
    await expect(page.locator('.cards li')).toHaveCount(2);
  });
}

test('a route that does not exist shows a way back instead of a blank page', async ({ page }) => {
  await page.goto('./#/no-such-app');
  await expect(page.getByTestId('not-found')).toContainText('That app does not exist');
  await expect(page.locator('h1')).toHaveText('App not found');
  await page.getByRole('link', { name: 'Back to Workbench' }).click();
  await expect(page.locator('h1')).toHaveText('Workbench');
});

test('the theme button says what it will do, for screen readers and as a tooltip', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('./');
  const b = page.locator('.rail .icon-btn');
  await expect(b).toHaveAttribute('aria-label', 'Switch to Dark Mode');
  await expect(b).toHaveAttribute('title', 'Switch to Dark Mode');
  await b.click();
  await expect(b).toHaveAttribute('aria-label', 'Switch to Light Mode');
  await expect(b).toHaveAttribute('title', 'Switch to Light Mode');
});
test('the theme choice is remembered between visits', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('./');
  await page.getByRole('button', { name: 'Switch to Dark Mode' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

test('the About drawer opens in one click and closes with Esc, the backdrop or Close, and the page sends nothing out', async ({ page }) => {
  const out = [];
  page.on('request', (r) => { if (!r.url().startsWith('http://127.0.0.1')) out.push(r.url()); });
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('./#/release-triage');
  const about = page.getByRole('button', { name: 'About' });
  await about.click();
  const drawer = page.getByRole('dialog');
  await expect(drawer).toContainText('Built with Claude');
  expect(await drawer.getByRole('button', { name: 'Close' }).locator('svg path').evaluate((p) => parseFloat(getComputedStyle(p).strokeWidth)), 'the close icon is drawn').toBeGreaterThan(0);
  await expect(drawer.getByRole('list', { name: 'At a glance' }).locator('li')).toHaveText(['Runs Locally', 'No Sign-in', 'Example Data']);
  const box = await drawer.boundingBox();
  expect(box.x + box.width, 'docked to the right edge').toBeGreaterThanOrEqual(1279);
  expect(box.width, 'a slide-over, not a full-width popup').toBeLessThanOrEqual(441);
  expect(Math.round(box.height)).toBe(800);
  await page.keyboard.press('Escape');
  await expect(drawer).toBeHidden();
  await expect(about, 'focus goes back to the About button').toBeFocused();
  await about.click();
  await page.mouse.click(100, 400);
  await expect(drawer, 'a click on the dimmed page closes it').toBeHidden();
  await about.click();
  await page.waitForTimeout(400);
  await page.mouse.click(848, 780);
  await expect(drawer, 'a click in the drawer padding keeps it open').toBeVisible();
  await page.getByRole('button', { name: 'Close' }).click();
  await expect(drawer).toBeHidden();
  expect(out).toEqual([]);
});

test('a left panel like the portfolio, one title, and a footer with the copyright', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('./#/release-triage');
  const rail = await page.locator('.rail').boundingBox();
  expect([rail.x, rail.width, Math.round(rail.height)]).toEqual([0, 280, 800]);
  await expect(page.locator('.topnav, .side, .tabbar, .toolbar')).toHaveCount(0);
  // The theme button sits on the same line as the name at the top of the panel.
  const brand = await page.locator('.rail .brand').boundingBox();
  const theme = await page.locator('.rail .icon-btn').boundingBox();
  expect(Math.abs((brand.y + brand.height / 2) - (theme.y + theme.height / 2))).toBeLessThan(6);
  expect(theme.x).toBeGreaterThan(brand.x + brand.width);
  // Portfolio and About come first, then the apps.
  const y = async (name) => (await page.locator('.rail').getByText(name, { exact: true }).first().boundingBox()).y;
  expect(await y('Portfolio')).toBeLessThan(await y('About'));
  expect(await y('About')).toBeLessThan(await y('Release Triage'));
  await expect(page.locator('h1')).toHaveCount(1);
  const shown = await page.evaluate(() => [...document.querySelectorAll('body *')].filter((e) => e.children.length === 0 && e.offsetParent !== null && e.textContent.includes('Release Triage')).length);
  expect(shown).toBe(1);
  await expect(page.locator('.crumbs')).toContainText('Workbench');
  await expect(page.locator('.foot')).toContainText('Saved on this device only');
  await expect(page.locator('.foot')).toContainText('© 2026 Iqrar Rizvi. All rights reserved.');
  const foot = await page.locator('.foot').boundingBox();
  expect(foot.x).toBe(280);
  expect(foot.height).toBeLessThan(50);
});

test('the hub shows each app as a preview card with an icon badge, a name, one short line, a Runs Locally badge and an Open cue', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('./');
  const foot = await page.locator('.foot').boundingBox();
  expect(Math.abs(800 - (foot.y + foot.height))).toBeLessThan(3);
  const tile = page.locator('.cards li').first();
  await expect(tile.locator('.tile svg')).toHaveCount(1);
  await expect(tile.locator('img')).toHaveCount(0);
  await expect(tile.locator('b')).toHaveText('Release Triage');
  await expect(tile.locator('.d')).toHaveText('Paste a release and see what to write.');
  await expect(tile.locator('.local')).toHaveText('Runs Locally');
  await expect(tile.locator('.go')).toHaveText('Open →');
  await expect(page.locator('.lead')).toHaveText('Each one runs in your browser. Your work stays on this device.');
});

test('on a phone the panel becomes a strip at the top, and nothing sticks out', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto('./');
  await expect(page.locator('.side, .tabbar, .topnav')).toHaveCount(0);
  await page.locator('.rail').getByRole('link', { name: 'Release Triage' }).click();
  await expect(page.locator('h1')).toHaveText('Release Triage');
  expect((await page.locator('.rail').boundingBox()).y).toBe(0);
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
  expect(m.start_url).toBe('/workbench/');
  for (const icon of m.icons) expect((await request.get(icon.src)).status(), icon.src).toBe(200);
  expect((await request.get('/workbench/sw.js')).status()).toBe(200);
});

test('the apps use the portfolio look: Roboto, near-black page, #15181d cards, a coral accent and no blue', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('./');
  const s = await page.evaluate(() => {
    const css = (el, p) => getComputedStyle(el)[p];
    const card = document.querySelector('.cards a'), tile = document.querySelector('.cards .tile'), go = document.querySelector('.cards .go');
    return { font: css(document.body, 'fontFamily'), page: css(document.body, 'backgroundColor'), card: css(card, 'backgroundColor'), hair: css(card, 'borderTopColor'), tile: css(tile, 'backgroundImage'), go: css(go, 'color') };
  });
  expect(s.font).toContain('Roboto');
  expect(s.page).toBe('rgb(14, 16, 19)');
  expect(s.card).toBe('rgb(21, 24, 29)');
  expect(s.tile, 'a flat badge, not a bright gradient tile').toBe('none');
  expect(s.go).toBe('rgb(217, 119, 87)');
  await page.goto('./#/release-triage');
  const btn = await page.locator('.btn:not(.ghost)').first().evaluate((e) => getComputedStyle(e).backgroundColor);
  const [r, g, b] = btn.match(/\d+/g).map(Number);
  expect(b > r + 40 && b > g + 40, 'the primary button is not blue: ' + btn).toBe(false);
});

test('each launcher card names its output, and the grid stays narrow on a wide screen', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1000 });
  await page.goto('./');
  await expect(page.locator('.cards .out')).toHaveText(['Output Markdown + prompt', 'Output GO/NO-GO verdict']);
  const w = await page.locator('.cards').evaluate((e) => e.getBoundingClientRect().width);
  expect(w, 'cards do not stretch across a wide screen').toBeLessThanOrEqual(761);
});

test('no address still points at the old small-apps path', async ({ request }) => {
  const html = await (await request.get('/workbench/')).text();
  const bundle = html.match(/src="([^"]+\.js)"/)[1];
  for (const [name, url] of [['index.html', '/workbench/'], ['manifest', '/workbench/manifest.webmanifest'], ['service worker', '/workbench/sw.js'], ['script bundle', bundle]]) {
    expect(await (await request.get(url)).text(), name).not.toContain('/small-apps/');
  }
});
