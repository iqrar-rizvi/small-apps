import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { scoreRubric, groupSummary, CRITERIA } from '../src/apps/rubric-calculator/logic.mjs';
import { draftIssue, EXAMPLE, MISSING } from '../src/apps/release-issue-previewer/logic.mjs';
import { checkTicket, GOOD, POOR, TEMPLATES } from '../src/apps/bug-ticket-checker/logic.mjs';

const SLUGS = ['rubric-calculator', 'release-issue-previewer', 'bug-ticket-checker'];

// ---- the rules, one at a time ----
test('rubric: every total lands in the band the scoring guide gives', () => {
  const at = (n) => {
    const s = [1, 1, 1, 1, 1];
    let left = n - 5;
    for (let i = 0; left > 0; i = (i + 1) % 5) if (s[i] < 4) { s[i]++; left--; }
    return scoreRubric(s).level;
  };
  expect([5, 8, 9, 12, 13, 16, 17, 20].map(at)).toEqual(['Beginning', 'Beginning', 'Developing', 'Developing', 'Proficient', 'Proficient', 'Strong', 'Strong']);
});
test('rubric: not scored until all five are scored, and "not attempted" gives no score', () => {
  expect(scoreRubric([3, 3, null, 3, 3])).toEqual({ state: 'partial', left: 1 });
  expect(scoreRubric([3, 3, 3, 3, 3], true).state).toBe('not-attempted');
  expect(scoreRubric([5, 3, 3, 3, 3]).state).toBe('partial');
});
test('rubric: names the lowest criteria and adds the Day 8 note only for "A real check"', () => {
  const r = scoreRubric([4, 4, 4, 2, 4]);
  expect(r.lowest).toEqual(['A real check']);
  expect(r.note).toMatch(/Day 8/);
  expect(scoreRubric([2, 4, 4, 4, 4]).note).toBe('');
  expect(scoreRubric([2, 2, 4, 4, 4]).lowest).toEqual(['Choice of flow', 'Prompt quality']);
  expect(CRITERIA).toHaveLength(5);
});
test('rubric group: counts how often each criterion is the lowest and adds the Day 8 note when "A real check" leads', () => {
  const g = groupSummary([{ scores: [4, 4, 4, 2, 4] }, { scores: [3, 3, 3, 1, 3] }, { scores: [2, 4, 4, 4, 4] }, { scores: [3, 3, null, 3, 3] }]);
  expect(g.count).toBe(3);
  expect(g.counts['A real check']).toBe(2);
  expect(g.top).toEqual(['A real check']);
  expect(g.note).toMatch(/Day 8/);
  expect(g.average).toBe(16.3);
  expect(groupSummary([]).top).toEqual([]);
  expect(groupSummary([{ scores: [2, 4, 4, 4, 4] }]).note).toBe('');
});
test('issue: matches the example issue on the workflow page, section by section', () => {
  const d = draftIssue(EXAMPLE);
  expect(d.title).toBe('Enablement review: Add saved filters to the task list (PR #14)');
  expect(d.missing).toEqual([]);
  expect(d.sections.map((s) => s.label)).toEqual(['What Changed', 'Why It Matters', 'What To Tell Customers']);
  for (const text of [EXAMPLE.changed, EXAMPLE.why, EXAMPLE.tell, '### Review Checklist', '- [ ] Release note added in `playbook/release-notes/`']) expect(d.body).toContain(text);
});
test('issue: a skipped section says so and never guesses; digits only in the number', () => {
  const d = draftIssue({ ...EXAMPLE, why: '   ', number: '#14x' });
  expect(d.missing).toEqual(['Why It Matters']);
  expect(d.body).toContain(`### Why It Matters\n\n${MISSING}`);
  expect(d.sections[1]).toEqual({ label: 'Why It Matters', text: MISSING, missing: true });
  expect(d.title).toContain('(PR #14)');
  expect(draftIssue({}).missing).toHaveLength(3);
});
test('ticket: the good example has all six parts, the poor one only the summary', () => {
  expect(checkTicket(GOOD).found).toBe(6);
  const poor = checkTicket(POOR);
  expect(poor.parts.filter((p) => p.status === 'ok').map((p) => p.id)).toEqual(['summary']);
  expect(checkTicket('').blank).toBe(true);
});
test('ticket: each part is found by its label and reported when its label is empty', () => {
  const only = (id) => checkTicket(GOOD.split('\n').filter((l) => !new RegExp(id, 'i').test(l)).join('\n')).parts.find((p) => p.id === (id === 'Expected' ? 'expected' : id.toLowerCase())).status;
  expect(only('Expected')).toBe('missing');
  expect(checkTicket('Checkout fails\nExpected:\nActual: a blank page').parts.find((p) => p.id === 'expected').status).toBe('empty');
  expect(checkTicket('Checkout fails on submit\nSeverity: nasty').parts.find((p) => p.id === 'severity').status).toBe('no-level');
  expect(checkTicket('Checkout fails on submit\n1. Open it\n2. Click pay').parts.find((p) => p.id === 'steps').status).toBe('ok');
});
test('ticket: adding a part template makes its label count as found, but empty until written', () => {
  for (const id of Object.keys(TEMPLATES)) {
    const r = checkTicket(`Checkout fails on submit\n${TEMPLATES[id]}`);
    expect(['empty', 'ok']).toContain(r.parts.find((p) => p.id === id).status);
  }
  expect(checkTicket(`Checkout fails\n${TEMPLATES.expected}`).parts.find((p) => p.id === 'expected').status).toBe('empty');
});

// ---- the hub ----
test('the hub lists the three apps with their picture and each card opens its app', async ({ page }) => {
  await page.goto('./');
  await expect(page.locator('h1')).toHaveText('Small Apps');
  await expect(page.locator('.cards a')).toHaveCount(3);
  for (const s of SLUGS) await expect(page.locator(`.cards a[href="#/${s}"] img`)).toHaveCount(1);
  await page.locator('.cards a').first().click();
  await expect(page).toHaveURL(/#\/rubric-calculator$/);
  await expect(page.locator('h1')).toHaveText('Day 10 Rubric Calculator');
  await expect(page.locator('h1')).toBeFocused();
  await expect(page).toHaveTitle('Day 10 Rubric Calculator | Iqrar Rizvi');
  await page.getByRole('navigation', { name: 'Apps' }).getByRole('link', { name: 'All Apps' }).click();
  await expect(page.locator('h1')).toHaveText('Small Apps');
  await page.goto('about:blank'); // Firefox can crash while closing a page that has several history entries
});

test('each app links to its detail page on the portfolio and to its source', async ({ page }) => {
  for (const s of SLUGS) {
    await page.goto(`./#/${s}`);
    await expect(page.getByRole('link', { name: /About this app/ })).toHaveAttribute('href', `https://iqrar-rizvi.github.io/apps/${s}/`);
    await expect(page.getByRole('link', { name: /Portfolio/ })).toHaveAttribute('href', 'https://iqrar-rizvi.github.io/#apps');
    await expect(page.locator('.about a').first()).toHaveAttribute('href', /^https:\/\/iqrar-rizvi\.github\.io\//);
  }
});

test('the theme choice is remembered between visits', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('./');
  await page.getByRole('button', { name: 'Switch to Dark Mode' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

// ---- the rubric ----
test('rubric: five steps, one criterion at a time, with the keyboard, then a result', async ({ page }) => {
  await page.goto('./#/rubric-calculator');
  await expect(page.getByRole('heading', { name: /Choice of flow/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Next' })).toBeDisabled();
  await page.getByLabel(/4 Strong/).check();
  await expect(page.getByText('1 of 5 scored')).toBeVisible();
  for (let i = 0; i < 4; i++) {
    await page.getByRole('button', { name: 'Next' }).click();
    await page.keyboard.press(i === 2 ? '2' : '4'); // the keyboard picks a level
  }
  await expect(page.getByRole('button', { name: 'See the Result' })).toBeEnabled();
  await page.getByRole('button', { name: 'See the Result' }).click();
  await expect(page.getByRole('img', { name: '18 out of 20' })).toBeVisible();
  await expect(page.getByText('Strong', { exact: true })).toBeVisible();
  await expect(page.getByText('Pair on a real test next week')).toBeVisible();
  await expect(page.getByText('Lowest: A real check.')).toBeVisible();
  await expect(page.getByText(/Day 8/)).toBeVisible();
});

test('rubric: not attempted gives no score; saved learners stay after a reload and the group note appears', async ({ page }) => {
  await page.goto('./#/rubric-calculator');
  await page.getByLabel('The learner did not attempt the task').check();
  await expect(page.getByText('Not attempted. Write "Not attempted"')).toBeVisible();
  await page.getByLabel('The learner did not attempt the task').uncheck();
  const learner = async (name, level) => {
    for (let i = 0; i < 5; i++) {
      await page.getByLabel(new RegExp(`^${i === 3 ? 1 : level} `)).check();
      await page.getByRole('button', { name: i < 4 ? 'Next' : 'See the Result' }).click();
    }
    await page.getByLabel('Learner name (optional)').fill(name);
    await page.getByRole('button', { name: 'Save Learner' }).click();
  };
  await learner('Asha', 3);
  await expect(page.getByRole('heading', { name: 'Saved learners (1)' })).toBeVisible();
  await learner('Ben', 4);
  await expect(page.getByRole('heading', { name: 'Saved learners (2)' })).toBeVisible();
  await expect(page.getByText('Most often lowest: A real check.')).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Saved learners (2)' })).toBeVisible();
  await page.getByRole('button', { name: 'Remove Asha' }).click();
  await expect(page.getByRole('heading', { name: 'Saved learners (1)' })).toBeVisible();
  await page.getByRole('button', { name: 'Clear All' }).click();
  await expect(page.getByRole('heading', { name: /Saved learners/ })).toHaveCount(0);
});

// ---- the issue previewer ----
test('issue: the preview follows the fields, flags a skipped section, switches to Markdown and copies', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
  await page.goto('./#/release-issue-previewer');
  await page.getByRole('button', { name: 'Fill In an Example' }).click();
  await expect(page.getByRole('heading', { name: 'Enablement review: Add saved filters to the task list (PR #14)' })).toBeVisible();
  await expect(page.getByText('All three answers are filled in.')).toBeVisible();
  await page.getByLabel('Why it matters').fill('');
  await expect(page.locator('.missing')).toContainText('Missing in the pull request. Ask the author.');
  await expect(page.getByText('Missing: Why It Matters.')).toBeVisible();
  await page.getByRole('button', { name: 'Markdown' }).click();
  await expect(page.locator('pre.md')).toContainText(MISSING);
  await page.getByRole('button', { name: 'Copy the Issue' }).click();
  await expect(page.getByRole('status').filter({ hasText: /Copied|Select the text/ })).toBeVisible();
  await page.reload();
  await expect(page.getByLabel('Pull request number')).toHaveValue('14');
  await page.getByRole('button', { name: 'Clear' }).click();
  await expect(page.getByLabel('Pull request title')).toBeFocused();
  await expect(page.getByText('Missing: What Changed, Why It Matters, What To Tell Customers.')).toBeVisible();
});

// ---- the ticket checker ----
test('ticket: examples, the Add buttons and the draft that stays', async ({ page }) => {
  await page.goto('./#/bug-ticket-checker');
  await expect(page.getByText('Paste a ticket to check it.')).toBeVisible();
  await page.getByRole('button', { name: 'Load a Poor Example' }).click();
  await expect(page.getByText('1 of 6 parts found')).toBeVisible();
  await expect(page.getByText('Expected result: Missing')).toBeVisible();
  await page.getByRole('button', { name: 'Add Expected result to the ticket' }).click();
  await expect(page.locator('#ticket')).toBeFocused();
  await expect(page.locator('#ticket')).toHaveValue(/Expected: $/);
  await expect(page.getByText('Expected result: Label found, nothing written')).toBeVisible();
  await page.keyboard.type('the login works');
  await expect(page.getByText('Expected result: Found')).toBeVisible();
  await expect(page.getByText('2 of 6 parts found')).toBeVisible();
  await page.reload();
  await expect(page.locator('#ticket')).toHaveValue(/Expected: the login works/);
  await page.getByRole('button', { name: 'Load a Good Example' }).click();
  await expect(page.getByText('6 of 6 parts found')).toBeVisible();
});

// ---- every page ----
for (const s of SLUGS) {
  test(`${s}: has one h1, the Claude note, no sideways scroll at 390px and sends nothing out`, async ({ page }) => {
    const requests = [];
    page.on('request', (r) => { if (!r.url().startsWith('http://127.0.0.1') && !r.url().startsWith('data:')) requests.push(r.url()); });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.setViewportSize({ width: 390, height: 800 });
    await page.goto(`./#/${s}`);
    await page.waitForLoadState('networkidle');
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('.note')).toContainText('Built with Claude and reviewed by me.');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    expect(errors).toEqual([]);
    expect(requests).toEqual([]);
  });

  for (const scheme of ['light', 'dark']) {
    test(`${s}: no serious accessibility problems, at the start and after use (${scheme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
      await page.goto(`./#/${s}`);
      await page.waitForLoadState('networkidle');
      const run = async (label) => {
        const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
        expect(r.violations.flatMap((v) => v.nodes.map((x) => `${label} ${v.id}: ${x.html.slice(0, 80)} ${x.any[0]?.message ?? ''}`))).toEqual([]);
      };
      await run('start');
      if (s === 'rubric-calculator') {
        for (let i = 0; i < 5; i++) { await page.getByLabel(/^3 /).check(); await page.getByRole('button', { name: i < 4 ? 'Next' : 'See the Result' }).click(); }
        await page.getByRole('button', { name: 'Save Learner' }).click();
        await page.getByLabel('The learner did not attempt the task').check();
      } else if (s === 'release-issue-previewer') {
        await page.getByRole('button', { name: 'Fill In an Example' }).click();
        await page.getByLabel('Why it matters').fill('');
        await run('preview');
        await page.getByRole('button', { name: 'Markdown' }).click();
      } else {
        await page.getByRole('button', { name: 'Load a Poor Example' }).click();
      }
      await run('used');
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
