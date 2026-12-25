import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { gate, EXAMPLES, BLANK } from '../src/apps/release-gate/logic.mjs';

const ok = { ...BLANK, version: '1.0.0', ran: '10', failed: '0', flaky: '0', contract: 'pass', perf: 'pass' };

// ---- the rules ----
test('the five examples give go, then four different reasons for no-go, then go with a looser policy', () => {
  const g = EXAMPLES.map(gate);
  expect(g.map((x) => x.go)).toEqual([true, false, false, false, true]);
  expect(g[1].blocking).toEqual(['API contract: the check reported a failure.']);
  expect(g[2].blocking).toEqual(['Smoke tests: 2 tests passed only on retry, 1 allowed.']);
  expect(g[3].blocking).toEqual(['Performance: did not run, and the policy requires it.']);
});
test('failed tests: equal to the limit is fine, one more blocks', () => {
  expect(gate({ ...ok, failed: '1', maxFailed: '1' }).go).toBe(true);
  expect(gate({ ...ok, failed: '2', maxFailed: '1' }).blocking).toEqual(['Smoke tests: 2 tests failed, 1 allowed.']);
  expect(gate({ ...ok, failed: '1', maxFailed: '0' }).blocking).toEqual(['Smoke tests: 1 test failed, 0 allowed.']);
});
test('flaky tests: equal to the limit is fine, one more blocks', () => {
  expect(gate({ ...ok, flaky: '1', maxFlaky: '1' }).go).toBe(true);
  expect(gate({ ...ok, flaky: '2', maxFlaky: '1' }).go).toBe(false);
  expect(gate({ ...ok, flaky: '1', maxFlaky: '0' }).go).toBe(false);
});
test('a required check with no result blocks, and so does a run of zero tests', () => {
  expect(gate({ ...ok, ran: '', failed: '', flaky: '' }).blocking).toEqual(['Smoke tests: did not run, and the policy requires it.']);
  expect(gate({ ...ok, ran: '0', failed: '0', flaky: '0' }).blocking).toEqual(['Smoke tests: ran zero tests, so nothing was checked.']);
  expect(gate({ ...ok, contract: 'none' }).blocking).toEqual(['API contract: did not run, and the policy requires it.']);
  expect(gate({ ...ok, perf: 'fail' }).blocking).toEqual(['Performance: a threshold was missed.']);
});
test('several problems are all listed', () => {
  const r = gate({ ...ok, failed: '3', contract: 'fail', perf: 'none' });
  expect(r.blocking).toHaveLength(3);
  expect(r.go).toBe(false);
});
test('blank policy boxes use the usual policy: no failed tests, one flaky test', () => {
  const r = gate({ ...ok, flaky: '1', maxFailed: '', maxFlaky: '' });
  expect(r.go).toBe(true);
  expect(r.limits).toEqual({ failed: 0, flaky: 1 });
  expect(gate({ ...ok, flaky: '2', maxFailed: '', maxFlaky: '' }).go).toBe(false);
});
test('nothing entered, or a number that makes no sense, gives no verdict', () => {
  expect(gate(BLANK).state).toBe('empty');
  expect(gate({ ...ok, ran: 'ten' })).toMatchObject({ state: 'invalid', message: 'Tests run must be a whole number, zero or more.' });
  expect(gate({ ...ok, failed: '-1' }).state).toBe('invalid');
  expect(gate({ ...ok, failed: '1.5' }).state).toBe('invalid');
  expect(gate({ ...ok, ran: '5', failed: '4', flaky: '2' })).toMatchObject({ state: 'invalid', message: 'Failed and flaky tests together cannot be more than the tests run.' });
});
test('the Markdown has the verdict, the table, the policy and the blocking list only on no-go', () => {
  const no = gate({ ...ok, version: '1.4.0', contract: 'fail' }).markdown;
  expect(no).toContain('## Release Gate for 1.4.0: NO-GO');
  expect(no).toContain('| Smoke tests | pass | 10/10 passed, 0 failed, 0 flaky (passed only on retry) |');
  expect(no).toContain('| API contract | fail | Reported a failure |');
  expect(no).toContain('**Blocking:**\n- API contract: the check reported a failure.');
  expect(no).toContain('Policy: 0 failed tests allowed, 1 flaky test allowed.');
  const go = gate(ok).markdown;
  expect(go).toContain('## Release Gate for 1.0.0: GO');
  expect(go).not.toContain('Blocking');
  expect(gate({ ...ok, version: '' }).markdown).toContain('Release Gate for this release: GO');
});

// ---- the screen ----
test('it opens on a worked example with a GO verdict, and one plain line says what it is for', async ({ page }) => {
  await page.goto('./#/release-gate');
  await expect(page.locator('.sub')).toHaveText('Decide if a release can ship, and say why not.');
  await expect(page.getByLabel('Release version')).toHaveValue('2.3.0');
  await expect(page.getByTestId('gate-verdict')).toContainText('GO');
  await expect(page.getByTestId('gate-verdict')).toHaveAttribute('data-go', 'true');
  await expect(page.getByTestId('gate-blocking')).toHaveCount(0);
  await expect(page.getByTestId('gate-smoke')).toContainText('24/24 passed, 0 failed, 1 flaky (passed only on retry)');
});
test('changing a result changes the verdict and lists the reason', async ({ page }) => {
  await page.goto('./#/release-gate');
  await page.getByLabel('API contract check').selectOption('fail');
  await expect(page.getByTestId('gate-verdict')).toContainText('NO-GO');
  await expect(page.getByTestId('gate-contract')).toHaveAttribute('data-result', 'fail');
  await expect(page.getByTestId('gate-blocking')).toContainText('API contract: the check reported a failure.');
  await page.getByLabel('API contract check').selectOption('pass');
  await page.getByLabel('Passed only on retry', { exact: true }).fill('3');
  await expect(page.getByTestId('gate-blocking')).toContainText('3 tests passed only on retry, 1 allowed');
  await page.getByText('Policy limits').click();
  await page.getByLabel('Allowed on retry').fill('3');
  await expect(page.getByTestId('gate-verdict')).toContainText('GO');
  await page.getByLabel('Tests run').fill('x');
  await expect(page.getByTestId('gate-status')).toHaveText('Tests run must be a whole number, zero or more.');
  await expect(page.getByRole('button', { name: 'Copy Markdown' })).toBeDisabled();
});
test('Clear empties the form and focuses the version, Try Another Example cycles', async ({ page }) => {
  await page.goto('./#/release-gate');
  await page.getByRole('button', { name: 'Clear' }).click();
  await expect(page.getByLabel('Release version')).toHaveValue('');
  await expect(page.getByLabel('Release version')).toBeFocused();
  await expect(page.getByTestId('gate-status')).toHaveText('Enter the check results to see go or no-go.');
  await expect(page.getByRole('button', { name: 'Copy Markdown' })).toBeDisabled();
  await page.getByRole('button', { name: 'Try Another Example' }).click();
  await expect(page.getByLabel('Release version')).toHaveValue('2.4.0');
  await expect(page.getByTestId('gate-verdict')).toContainText('NO-GO');
  await page.getByRole('button', { name: 'Try Another Example' }).click();
  await expect(page.getByLabel('Release version')).toHaveValue('2.5.0');
});
test('Copy Markdown copies the verdict, shows Copied for a moment, and the work stays after a reload', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
  await page.goto('./#/release-gate');
  await page.getByLabel('Release version').fill('9.9.9');
  await page.reload();
  await expect(page.getByLabel('Release version')).toHaveValue('9.9.9');
  await page.getByRole('button', { name: 'Copy Markdown' }).click();
  await expect(page.getByRole('button', { name: 'Copied ✓' })).toHaveCount(1);
  const got = await page.evaluate(() => navigator.clipboard.readText()).catch(() => null);
  expect(got, 'the clipboard must be readable in this test').not.toBeNull();
  expect(got).toContain('## Release Gate for 9.9.9: GO');
  await expect(page.getByRole('button', { name: 'Copy Markdown' })).toBeVisible({ timeout: 3000 });
});
test('one h1, no sideways scroll at 390px, and nothing is sent out', async ({ page }) => {
  const out = [];
  page.on('request', (r) => { if (!r.url().startsWith('http://127.0.0.1')) out.push(r.url()); });
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto('./#/release-gate');
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.locator('h1')).toHaveText('Release Gate');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByLabel('Performance run').selectOption('fail');
  await page.getByRole('button', { name: 'Copy Markdown' }).click();
  expect(out).toEqual([]);
});
test('the verdict is written as a word and each result as a word, not only a colour', async ({ page }) => {
  await page.goto('./#/release-gate');
  await page.getByLabel('Performance run').selectOption('fail');
  await expect(page.getByTestId('gate-verdict').locator('b')).toHaveText('NO-GO');
  await expect(page.getByTestId('gate-perf').locator('.res')).toHaveText('Fail');
  await expect(page.getByTestId('gate-smoke').locator('.res')).toHaveText('Pass');
});
test('the tablet tile and the left panel list the app', async ({ page }) => {
  await page.goto('./');
  const tile = page.locator('.cards li').nth(1);
  await expect(tile.locator('b')).toHaveText('Release Gate');
  await expect(tile.locator('.d')).toHaveText('Check smoke, contract, and a11y for a release call.');
  await expect(page.locator('.rail').getByRole('link', { name: 'Release Gate' })).toHaveAttribute('href', '#/release-gate');
});
for (const scheme of ['light', 'dark']) {
  for (const clear of [false, true]) {
    test(`no serious accessibility problems ${clear ? 'after Clear' : 'at the start'} (${scheme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto('./#/release-gate');
      if (clear) await page.getByRole('button', { name: 'Clear' }).click();
      await page.getByLabel('Performance run').selectOption(clear ? 'none' : 'fail');
      const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
      expect(r.violations.map((v) => `${v.id}: ${v.nodes[0].target}`)).toEqual([]);
    });
  }
}
test('two panes split about 41 and 59 on desktop, and stack on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('./#/release-gate');
  const box = (sel) => page.locator(sel).evaluate((e) => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width }; });
  const a = await box('.pane.in'), b = await box('.pane.out');
  expect(a.w / (a.w + b.w)).toBeGreaterThan(0.39);
  expect(a.w / (a.w + b.w)).toBeLessThan(0.43);
  expect(Math.abs(a.y - b.y)).toBeLessThan(1);
  await page.setViewportSize({ width: 390, height: 800 });
  const c = await box('.pane.in'), d = await box('.pane.out');
  expect(d.y).toBeGreaterThan(c.y);
});

test('the three smoke test boxes line up even when a label wraps onto two lines', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 800 });
  await page.goto('./#/release-gate');
  const ys = await page.locator('.nums').first().locator('input').evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().bottom)));
  expect(new Set(ys).size).toBe(1);
});

test('Policy limits is closed by default, opens on click, and the retry label stays on one line', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 800 });
  await page.goto('./#/release-gate');
  const d = page.locator('details.policy');
  await expect(d).not.toHaveAttribute('open', '');
  await expect(page.getByLabel('Allowed failed tests')).toBeHidden();
  const label = page.locator('.nums').first().locator('label', { hasText: 'Passed only on retry' });
  const h = await label.evaluate((e) => e.getBoundingClientRect().height);
  expect(h, 'one line, not two (two would be about 42)').toBeLessThan(26);
  await page.getByText('Policy limits').click();
  await expect(page.getByLabel('Allowed failed tests')).toBeVisible();
});

test('a custom policy shows on the closed Policy limits row', async ({ page }) => {
  await page.goto('./#/release-gate');
  await page.getByRole('button', { name: 'Clear' }).click();
  await expect(page.locator('.policy .custom')).toHaveCount(0);
  await page.getByText('Policy limits').click();
  await page.getByLabel('Allowed failed tests').fill('5');
  await page.getByText('Policy limits').click();
  await expect(page.locator('.policy .custom')).toHaveText('Custom');
});

test('counts typed without a run count are flagged, not silently dropped', () => {
  for (const o of [{ failed: '3' }, { flaky: '1' }, { failed: '1', flaky: '1' }]) {
    const r = gate({ ...BLANK, version: '1.0.0', contract: 'pass', perf: 'pass', ...o });
    expect(r.state, JSON.stringify(o)).toBe('invalid');
    expect(r.message).toContain('tests run');
  }
  expect(gate({ ...ok, ran: '', failed: '', flaky: '' }).state, 'all three blank still means did not run').toBe('ready');
  expect(gate({ ...ok, ran: '', failed: '0', flaky: '0' }).state, 'a zero typed first is not an error').toBe('ready');
});
test('a seven-digit count says it is too large, not that it is not a number', () => {
  expect(gate({ ...ok, ran: '1000000' }).message).toBe('Tests run can be at most 999999.');
  expect(gate({ ...ok, ran: '999999' }).state).toBe('ready');
  for (const bad of ['1e3', '+5', '-1', '5.5', '\u0663']) expect(gate({ ...ok, ran: bad }).message, bad).toContain('whole number');
  expect(gate({ ...ok, ran: ' 5 ' }).state, 'spaces around a number are fine').toBe('ready');
  expect(gate({ ...ok, ran: '007' }).state, 'leading zeros are fine').toBe('ready');
});
test('a version with a newline or long text stays on one line in the Markdown heading', () => {
  const r = gate({ ...ok, version: '2.0\n# injected' });
  expect(r.markdown.split('\n')[0]).toBe('## Release Gate for 2.0 # injected: GO');
  expect(gate({ ...ok, version: 'x'.repeat(40) }).version).toHaveLength(30);
  expect(gate({ ...ok, version: '1.0 [x](http://a.b) `c`' }).markdown.split('\n')[0]).toBe('## Release Gate for 1.0 x(http://a.b) c: GO');
});
test('the verdict is announced to a screen reader when it changes', async ({ page }) => {
  await page.goto('./#/release-gate');
  const live = page.getByTestId('gate-announce');
  await expect(live).toHaveAttribute('role', 'status');
  await page.getByRole('button', { name: 'Clear' }).click();
  await expect(live).toHaveText('');
  await page.getByLabel('Release version').fill('3.1.0');
  await expect(live).toHaveText('NO-GO. 3 problems blocking.');
  await page.getByRole('button', { name: 'Try Another Example' }).click();
  await expect(live).toHaveText(/^(GO|NO-GO)\. /);
});

test('every input has its own name, and an invalid one says so and points at the message', async ({ page }) => {
  await page.goto('./#/release-gate');
  const names = await page.locator('input[type=text], select').evaluateAll((l) => l.map((e) => document.querySelector(`label[for="${e.id}"]`)?.textContent.trim()));
  expect(new Set(names).size, `duplicate names in ${names}`).toBe(names.length);
  await page.getByLabel('Tests run').fill('10');
  await page.getByLabel('Failed', { exact: true }).fill('abc');
  const bad = page.getByLabel('Failed', { exact: true });
  await expect(bad).toHaveAttribute('aria-invalid', 'true');
  await expect(bad).toHaveAttribute('aria-describedby', 'gate-error');
  await expect(page.locator('#gate-error')).toContainText('Failed tests must be a whole number');
  await expect(page.getByLabel('Tests run')).not.toHaveAttribute('aria-invalid', 'true');
});
test('a bad policy limit opens Policy limits and marks that box', async ({ page }) => {
  await page.goto('./#/release-gate');
  await page.locator('details.policy summary').click();
  await page.getByLabel('Allowed failed tests').fill('x');
  await expect(page.getByLabel('Allowed failed tests')).toBeVisible();
  await expect(page.getByLabel('Allowed failed tests')).toHaveAttribute('aria-invalid', 'true');
});
test('00 is still the usual policy, so Custom does not show', async ({ page }) => {
  await page.goto('./#/release-gate');
  await page.locator('details.policy summary').click();
  await page.getByLabel('Allowed failed tests').fill('00');
  await page.getByLabel('Allowed on retry').fill(' 1');
  await expect(page.locator('details.policy .custom')).toHaveCount(0);
  await page.getByLabel('Allowed failed tests').fill('2');
  await expect(page.locator('details.policy .custom')).toHaveCount(1);
});
test('Clear and Try Another Example can be undone, and the Undo goes away after use', async ({ page }) => {
  await page.goto('./#/release-gate');
  await page.getByLabel('Release version').fill('7.7.7');
  await page.getByRole('button', { name: 'Clear' }).click();
  await expect(page.getByLabel('Release version')).toHaveValue('');
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByLabel('Release version')).toHaveValue('7.7.7');
  await expect(page.getByRole('button', { name: 'Undo' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Try Another Example' }).click();
  await expect(page.getByLabel('Release version')).not.toHaveValue('7.7.7');
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByLabel('Release version')).toHaveValue('7.7.7');
});
test('a broken saved draft does not crash the app: null, an empty object, or the wrong kind of value', async ({ page }) => {
  for (const bad of ['null', '{}', '{"ran":5,"contract":"pass"}', '"text"', '[1,2]']) {
    await page.addInitScript((v) => localStorage.setItem('small-apps:gate.draft', v), bad);
    await page.goto('./#/release-gate');
    await expect(page.locator('h1')).toBeVisible();
    await expect(page.getByLabel('Tests run')).toBeVisible();
    await page.evaluate(() => localStorage.clear());
    await page.reload();
  }
});
test('on a phone the verdict stays in view while you fill in the results, and the top links are 44px tall and not cut off', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto('./#/release-gate');
  await expect(page.locator('.verdict-mini')).toBeVisible();
  await page.evaluate(() => scrollTo({ top: 600, behavior: 'instant' }));
  const box = await page.locator('.verdict-mini').boundingBox();
  expect(box.y, 'pinned at the top of the window').toBeLessThanOrEqual(2);
  await expect(page.locator('.verdict-mini')).toContainText(/GO|NO-GO/);
  for (const link of await page.locator('.rail .item').all()) {
    const b = await link.boundingBox();
    expect(parseFloat(await link.evaluate((e) => getComputedStyle(e).height)), 'touch target').toBeGreaterThanOrEqual(44);
    expect(Math.round(b.height)).toBeGreaterThanOrEqual(44);
    expect(b.x + b.width, 'inside the window').toBeLessThanOrEqual(390);
  }
});
test('on a desktop the compact verdict bar is hidden', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('./#/release-gate');
  await expect(page.locator('.verdict-mini')).toBeHidden();
});

test('typing a bad policy limit keeps the focus and the box open, and fixing it does not close the box', async ({ page }) => {
  await page.goto('./#/release-gate');
  await page.locator('details.policy summary').click();
  const box = page.getByLabel('Allowed failed tests');
  await box.click();
  await page.keyboard.type('x');
  await expect(box).toHaveAttribute('aria-invalid', 'true');
  await expect(box, 'still the focused box after one keystroke').toBeFocused();
  await page.keyboard.press('Backspace');
  await page.keyboard.type('2');
  await expect(box).toBeFocused();
  await expect(page.locator('details.policy')).toHaveAttribute('open', '');
  await expect(box).not.toHaveAttribute('aria-invalid', 'true');
});
test('pressing Clear twice, or Clear then Try Another Example, still undoes back to your own work', async ({ page }) => {
  await page.goto('./#/release-gate');
  await page.getByLabel('Release version').fill('5.5.5');
  await page.getByRole('button', { name: 'Clear' }).click();
  await page.getByRole('button', { name: 'Clear' }).click();
  await page.getByRole('button', { name: 'Try Another Example' }).click();
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByLabel('Release version')).toHaveValue('5.5.5');
  await expect(page.getByLabel('Release version'), 'focus goes back into the form').toBeFocused();
});
test('Undo is announced, and an odd saved example number is repaired', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('small-apps:gate.draft', JSON.stringify({ at: -3, version: '1.0' })));
  await page.goto('./#/release-gate');
  await page.getByRole('button', { name: 'Try Another Example' }).click();
  await expect(page.getByLabel('Release version')).not.toHaveValue('');
  await expect(page.locator('.sr-only[role=status]').filter({ hasText: 'Undo is available' })).toHaveCount(1);
});
