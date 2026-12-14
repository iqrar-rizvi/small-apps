import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { scoreRubric, groupSummary, focusNext, trainerSummary, SAMPLE, CRITERIA } from '../src/apps/rubric-calculator/logic.mjs';
import { draftIssue, EXAMPLE, MISSING, NO_CUSTOMER } from '../src/apps/release-issue-previewer/logic.mjs';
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
test('rubric: focus next names each lowest criterion and the wording of the level above it', () => {
  expect(focusNext([4, 4, 4, 2, 4])).toEqual([{ name: 'A real check', from: 'Developing', to: 'Proficient', text: 'At least one check that would fail if the feature broke' }]);
  expect(focusNext([4, 4, 4, 4, 4])).toEqual([]);
  expect(focusNext([2, 2, 4, 4, 4]).map((f) => f.name)).toEqual(['Choice of flow', 'Prompt quality']);
  expect(focusNext([3, 3, null, 3, 3])).toEqual([]);
});
test('rubric: the trainer summary has the score, level, next step, every criterion, the focus and the notes', () => {
  const s = trainerSummary({ name: ' Asha ', scores: SAMPLE, notes: ' Strong start. ' });
  for (const part of ['Day 10 practical round: Asha', 'Total: 15 out of 20 (Proficient)', 'Next step: Repeat the practice with a second flow', 'A real check: 2 Developing', 'Where to focus next', 'to reach Proficient, at least one check that would fail if the feature broke', 'Trainer notes', 'Strong start.']) expect(s).toContain(part);
  expect(trainerSummary({ scores: [3, 3, null, 3, 3] })).toBe('');
  expect(trainerSummary({ scores: [4, 4, 4, 4, 4] })).not.toContain('Where to focus next');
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
test('issue: "No customer change needed" fills the customer section, is not flagged and drops the customer checklist line', () => {
  const d = draftIssue({ ...EXAMPLE, tell: '', noTell: true });
  expect(d.missing).toEqual([]);
  expect(d.sections[2]).toEqual({ label: 'What To Tell Customers', text: NO_CUSTOMER, missing: false });
  expect(d.body).toContain(`### What To Tell Customers\n\n${NO_CUSTOMER}`);
  expect(d.body).not.toContain('Customer team told');
  expect(draftIssue({ ...EXAMPLE, noTell: false }).body).toContain('Customer team told');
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

test('each app links to its detail page, its source and the portfolio, from the breadcrumb and the About box', async ({ page }) => {
  for (const s of SLUGS) {
    await page.goto(`./#/${s}`);
    await expect(page.getByRole('link', { name: 'Portfolio' })).toHaveAttribute('href', 'https://iqrar-rizvi.github.io/#apps');
    await expect(page.getByRole('navigation', { name: 'Breadcrumb' }).getByRole('link', { name: 'Small Apps' })).toHaveAttribute('href', '#/');
    await expect(page.getByRole('navigation', { name: 'Breadcrumb' })).toContainText('Small Apps›');
    await page.getByRole('button', { name: 'About' }).click();
    const box = page.getByRole('dialog');
    await expect(box.getByRole('link', { name: /^(Day 10 Scoring Guide|Release-to-Knowledge-Base Workflow|Jira for New Testers)$/ })).toHaveAttribute('href', /^https:\/\/iqrar-rizvi\.github\.io\//);
    await expect(box).toContainText('Built with Claude and reviewed by me.');
    await expect(box.getByRole('link', { name: /how it decides/i })).toHaveAttribute('href', `https://iqrar-rizvi.github.io/apps/${s}/`);
    await page.keyboard.press('Escape');
    await expect(box).toBeHidden();
  }
});

test('a route that does not exist shows a way back instead of a blank page', async ({ page }) => {
  await page.goto('./#/no-such-app');
  await expect(page.getByTestId('not-found')).toContainText('That app does not exist');
  await expect(page.locator('h1')).toHaveText('App not found');
  await expect(page).toHaveTitle('App not found | Iqrar Rizvi');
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

// ---- the rubric ----
const row = (page, name) => page.getByRole('radiogroup', { name });
test('rubric: all five criteria are on one screen and a click scores at once', async ({ page }) => {
  await page.goto('./#/rubric-calculator');
  for (const n of ['Choice of flow', 'Prompt quality', 'A test that runs', 'A real check', 'Reading the result']) {
    await expect(row(page, n)).toBeVisible();
    await expect(row(page, n).getByRole('radio')).toHaveCount(4);
  }
  await expect(page.getByRole('button', { name: /^(Next|Back|See the Result)$/ })).toHaveCount(0);
  await expect(page.getByTestId('rubric-score')).toHaveText('0 / 20');
  await row(page, 'Choice of flow').getByRole('radio', { name: /^4 Strong/ }).check();
  await expect(page.getByTestId('rubric-score')).toHaveText('4 / 20');
  await expect(page.getByText('1 of 5 scored')).toBeVisible();
  await expect(page.getByTestId('rubric-copy')).toBeDisabled();
  await expect(page.getByRole('progressbar', { name: 'Points out of 20' })).toHaveAttribute('aria-valuenow', '4');
});

test('rubric: the keyboard scores the marked row and moves down, then a result', async ({ page }) => {
  await page.goto('./#/rubric-calculator');
  for (const key of ['4', '4', '2', '4', '4']) await page.keyboard.press(key);
  await expect(row(page, 'A test that runs').getByRole('radio', { name: /^2 Developing/ })).toBeChecked();
  await expect(page.getByTestId('rubric-score')).toHaveText('18 / 20');
  await expect(page.getByTestId('rubric-level')).toHaveText('Strong');
  await expect(page.getByTestId('rubric-next')).toContainText('Pair on a real test next week');
  await expect(page.getByTestId('rubric-lowest')).toHaveText('Lowest: A test that runs.');
  await expect(page.getByTestId('rubric-focus')).toContainText('to move from Developing to Proficient, runs, and the learner can say what each step does');
  await expect(page.getByText(/Day 8/)).toHaveCount(0);
  // typing in a text box never scores
  await page.getByLabel(/Trainer notes/).fill('3 things to say');
  await expect(page.getByTestId('rubric-score')).toHaveText('18 / 20');
});

test('rubric: Set All to 3 scores every row Proficient in one click', async ({ page }) => {
  await page.goto('./#/rubric-calculator');
  await page.getByRole('button', { name: 'Set All to 3' }).click();
  await expect(page.getByTestId('rubric-score')).toHaveText('15 / 20');
  await expect(page.getByTestId('rubric-level')).toHaveText('Proficient');
  await expect(page.getByRole('radio', { name: /^3 Proficient/, checked: true })).toHaveCount(5);
  await expect(page.getByTestId('rubric-copy')).toBeEnabled();
});

test('rubric: Load a Sample fills the scores, and Copy Trainer Summary copies a note with the trainer notes', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
  await page.goto('./#/rubric-calculator');
  await page.getByTestId('rubric-sample').click();
  await expect(page.getByTestId('rubric-level')).toHaveText('Proficient');
  await expect(page.getByTestId('rubric-score')).toHaveText('15 / 20');
  await expect(row(page, 'A real check').getByRole('radio', { name: /^2 Developing/ })).toBeChecked();
  await page.getByLabel(/Trainer notes/).fill('Ask about the second check.');
  await page.getByTestId('rubric-copy').click();
  await expect(page.getByRole('status').filter({ hasText: /Copied|Select the text/ })).toBeVisible();
  const text = await page.evaluate(() => navigator.clipboard.readText()).catch(() => '');
  if (text) { expect(text).toContain('Total: 15 out of 20 (Proficient)'); expect(text).toContain('Ask about the second check.'); }
  await page.getByRole('button', { name: 'Reset' }).click();
  await expect(page.getByTestId('rubric-score')).toHaveText('0 / 20');
  await expect(row(page, 'Choice of flow').getByRole('radio', { checked: true })).toHaveCount(0);
});

test('rubric: the toolbar holds the quick actions, and not attempted gives no score', async ({ page }) => {
  await page.goto('./#/rubric-calculator');
  const bar = page.getByRole('group', { name: 'Quick actions' });
  await expect(bar.getByLabel('Not attempted', { exact: true })).toBeVisible();
  await expect(bar.getByRole('button', { name: 'Load a Sample' })).toBeVisible();
  await expect(bar.getByRole('button', { name: 'Reset' })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Breadcrumb' })).toContainText('Day 10 Rubric Calculator');
  await bar.getByLabel('Not attempted', { exact: true }).check();
  await expect(page.getByText('Not attempted. Write "Not attempted"')).toBeVisible();
  await expect(row(page, 'Choice of flow').getByRole('radio').first()).toBeDisabled();
  await page.keyboard.press('3');
  await bar.getByLabel('Not attempted', { exact: true }).uncheck();
  await expect(page.getByTestId('rubric-score')).toHaveText('0 / 20');
});

test('rubric: saved learners stay after a reload and the group note appears', async ({ page }) => {
  await page.goto('./#/rubric-calculator');
  const learner = async (name, level) => {
    for (const [i, n] of ['Choice of flow', 'Prompt quality', 'A test that runs', 'A real check', 'Reading the result'].entries()) {
      await row(page, n).getByRole('radio', { name: new RegExp(`^${i === 3 ? 1 : level} `) }).check();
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

test('rubric: four choices in a row on a wide screen, two by two on a phone, and nothing sticks out', async ({ page }) => {
  await page.goto('./#/rubric-calculator');
  await page.addStyleTag({ content: '*{font-family:"Courier New",monospace !important}' }); // a wide font, as on the CI machine
  for (const [w, cols] of [[1440, 4], [1100, 4], [390, 2]]) {
    await page.setViewportSize({ width: w, height: 900 });
    const tops = await row(page, 'Choice of flow').getByRole('radio').evaluateAll((els) => els.map((e) => Math.round(e.parentElement.getBoundingClientRect().top)));
    expect(new Set(tops).size, `${w}px`).toBe(4 / cols);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), `${w}px`).toBeLessThanOrEqual(w);
  }
});

// ---- the issue previewer ----
test('issue: the preview follows the fields, flags a skipped section, switches to Markdown and copies', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
  await page.goto('./#/release-issue-previewer');
  await page.getByRole('group', { name: 'Quick actions' }).getByRole('button', { name: 'Load a Sample' }).click();
  await expect(page.getByRole('heading', { name: 'Enablement review: Add saved filters to the task list (PR #14)' })).toBeVisible();
  await expect(page.getByText('All three answers are filled in.')).toBeVisible();
  await page.getByLabel('Why it matters').fill('');
  await expect(page.locator('.missing')).toContainText('Missing in the pull request. Ask the author.');
  await expect(page.getByTestId('issue-status')).toContainText('Missing: Why It Matters.');
  await page.getByRole('button', { name: 'Markdown', exact: true }).click();
  await expect(page.locator('pre.md')).toContainText(MISSING);
  await page.getByRole('button', { name: 'Copy Markdown' }).click();
  await expect(page.getByRole('status').filter({ hasText: /Copied|Select the text/ })).toBeVisible();
  await page.reload();
  await expect(page.getByLabel('Pull request number')).toHaveValue('14');
  await page.getByRole('button', { name: 'Clear' }).click();
  await expect(page.getByLabel('Pull request title')).toBeFocused();
  await expect(page.getByText('Missing: What Changed, Why It Matters, What To Tell Customers.')).toBeVisible();
});

test('issue: the no-customer-change box locks the field, clears the missing flag and is remembered', async ({ page }) => {
  await page.goto('./#/release-issue-previewer');
  await page.getByRole('button', { name: 'Load a Sample' }).click();
  await page.getByLabel('What to tell customers', { exact: true }).fill('');
  await expect(page.getByTestId('issue-status')).toContainText('Missing: What To Tell Customers.');
  await page.getByLabel('No customer change needed').check();
  await expect(page.getByLabel('What to tell customers', { exact: true })).toBeDisabled();
  await expect(page.getByTestId('issue-status')).toHaveText('All three answers are filled in.');
  await expect(page.locator('.missing')).toHaveCount(0);
  await expect(page.getByTestId('issue-preview')).toContainText('No customer change needed.');
  await page.reload();
  await expect(page.getByLabel('No customer change needed')).toBeChecked();
  // the copy button sits in the output header
  await expect(page.locator('#out').locator('..').getByRole('button', { name: 'Copy Markdown' })).toBeVisible();
});

// ---- the ticket checker ----
test('ticket: examples, the Add buttons and the draft that stays', async ({ page }) => {
  await page.goto('./#/bug-ticket-checker');
  // The six parts show before a word is typed, each with an Add button.
  await expect(page.getByTestId('ticket-score')).toHaveText('0 of 6 parts found');
  await expect(page.locator('.parts li')).toHaveCount(6);
  await expect(page.getByRole('button', { name: /^Add .* to the ticket$/ })).toHaveCount(6);
  const bar = page.getByRole('group', { name: 'Quick actions' });
  await expect(bar.getByRole('button')).toHaveText(['Load a Good Example', 'Load a Poor Example', 'Clear']);
  await page.getByRole('button', { name: 'Load a Poor Example' }).click();
  await expect(page.getByTestId('ticket-score')).toHaveText('1 of 6 parts found');
  await expect(page.getByTestId('part-expected')).toContainText('Expected result: Missing');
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
    await page.getByRole('button', { name: 'About' }).click();
    await expect(page.getByRole('dialog')).toContainText('Built with Claude and reviewed by me.');
    await page.keyboard.press('Escape');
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
      await page.getByRole('button', { name: 'About' }).click();
      await run('about');
      await page.keyboard.press('Escape');
      if (s === 'rubric-calculator') {
        await page.getByTestId('rubric-sample').click();
        await run('scored');
        await page.getByRole('button', { name: 'Save Learner' }).click();
        await page.getByLabel('Not attempted', { exact: true }).check();
      } else if (s === 'release-issue-previewer') {
        await page.getByRole('button', { name: 'Load a Sample' }).click();
        await page.getByLabel('Why it matters').fill('');
        await run('preview');
        await page.getByRole('button', { name: 'Markdown', exact: true }).click();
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

test('on a phone the side menu becomes a bar at the bottom and the apps still open', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto('./');
  await expect(page.locator('.side')).toBeHidden();
  const bar = page.getByRole('navigation', { name: 'Apps, small screens' });
  await expect(bar.locator('a')).toHaveCount(4);
  await bar.getByRole('link', { name: 'Ticket' }).click();
  await expect(page.locator('h1')).toHaveText('Bug Ticket Completeness Checker');
  await expect(bar.getByRole('link', { name: 'Ticket' })).toHaveAttribute('aria-current', 'page');
});

test('the phone tab bar keeps clear of the home bar and browser bars', async ({ page }) => {
  await page.goto('./');
  await expect(page.locator('meta[name=viewport]')).toHaveAttribute('content', /viewport-fit=cover/);
  await page.setViewportSize({ width: 390, height: 800 });
  const pad = await page.locator('.tabbar').evaluate((e) => getComputedStyle(e).paddingBottom);
  expect(pad).toBe('0px'); // the safe-area inset is 0 in a desktop browser and grows on a phone with a home bar
  // The last line of every page must not hide behind the bar.
  expect(parseFloat(await page.evaluate(() => getComputedStyle(document.querySelector('main')).paddingBottom))).toBeGreaterThanOrEqual(90);
});
