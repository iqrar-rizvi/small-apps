import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { scoreRubric, CRITERIA } from '../apps/rubric-calculator/logic.mjs';
import { draftIssue, EXAMPLE, MISSING } from '../apps/release-issue-previewer/logic.mjs';
import { checkTicket, GOOD, POOR } from '../apps/bug-ticket-checker/logic.mjs';

const PAGES = ['/apps/rubric-calculator/', '/apps/release-issue-previewer/', '/apps/bug-ticket-checker/'];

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
test('issue: matches the example issue on the workflow page, section by section', () => {
  const d = draftIssue(EXAMPLE);
  expect(d.title).toBe('Enablement review: Add saved filters to the task list (PR #14)');
  expect(d.missing).toEqual([]);
  for (const text of [EXAMPLE.changed, EXAMPLE.why, EXAMPLE.tell, '### Review Checklist', '- [ ] Release note added in `playbook/release-notes/`']) expect(d.body).toContain(text);
});
test('issue: a skipped section says so and never guesses; digits only in the number', () => {
  const d = draftIssue({ ...EXAMPLE, why: '   ', number: '#14x' });
  expect(d.missing).toEqual(['Why It Matters']);
  expect(d.body).toContain(`### Why It Matters\n\n${MISSING}`);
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

// ---- the pages ----
test('the hub lists the three apps and each card opens its page', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.cards a')).toHaveCount(3);
  for (const url of PAGES) await expect(page.locator(`.cards a[href="${url.slice(1)}"]`)).toHaveCount(1);
  await page.locator('.cards a').first().click();
  await expect(page).toHaveURL(/\/apps\/rubric-calculator\/$/);
  await expect(page.locator('h1')).toHaveText('Day 10 Rubric Calculator');
  await page.getByRole('link', { name: 'All Apps' }).click();
  await expect(page).toHaveURL(/\/$/);
});

test('rubric page: scoring all five shows the total, level and next step; not attempted switches it off', async ({ page }) => {
  await page.goto(PAGES[0]);
  const result = page.locator('[data-result]');
  await expect(result).toContainText('5 criteria left to score');
  for (let i = 0; i < 5; i++) await page.locator(`input[name="c${i}"][value="${i === 3 ? 2 : 4}"]`).check({ force: true });
  await expect(result).toContainText('18 out of 20');
  await expect(result).toContainText('Strong: Pair on a real test next week');
  await expect(result).toContainText('Lowest: A real check');
  await expect(result).toContainText('Day 8');
  await expect(page.locator('[data-desc="3"]')).toHaveText('A check that would pass whatever the page showed');
  await page.locator('#na').check();
  await expect(result).toContainText('Not attempted');
  await page.locator('#na').uncheck();
  await page.locator('[data-reset]').click();
  await expect(page.locator('input[type=radio]:checked')).toHaveCount(0);
  await expect(result).toContainText('5 criteria left');
});

test('issue page: the preview follows the fields, flags a skipped section and copies', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
  await page.goto(PAGES[1]);
  await page.locator('[data-example]').click();
  await expect(page.locator('[data-issue]')).toContainText('Enablement review: Add saved filters to the task list (PR #14)');
  await expect(page.locator('[data-status]')).toHaveText('All three answers are filled in.');
  await page.locator('#why').fill('');
  await expect(page.locator('[data-issue]')).toContainText(MISSING);
  await expect(page.locator('[data-status]')).toContainText('Missing: Why It Matters');
  await page.locator('[data-clear]').click();
  await expect(page.locator('#title')).toBeFocused();
  await expect(page.locator('[data-status]')).toContainText('What Changed, Why It Matters, What To Tell Customers');
  await page.locator('[data-copy]').click();
  await expect(page.locator('[data-copied]')).toBeVisible();
});

test('ticket page: poor and good examples score 1 and 6, and the parts are words as well as marks', async ({ page }) => {
  await page.goto(PAGES[2]);
  await expect(page.locator('[data-score]')).toHaveText('Paste a ticket to check it.');
  await page.locator('[data-poor]').click();
  await expect(page.locator('[data-score]')).toHaveText('1 of 6 parts found');
  await expect(page.locator('[data-list] li').nth(2)).toContainText('Expected result: Missing');
  await page.locator('[data-good]').click();
  await expect(page.locator('[data-score]')).toHaveText('6 of 6 parts found');
  await page.locator('#ticket').fill('Checkout fails\nExpected: it works');
  await expect(page.locator('[data-score]')).toHaveText('2 of 6 parts found');
});

for (const url of PAGES) {
  test(`${url} has one h1, the Claude note, a link back to the portfolio, no sideways scroll at 390px and sends nothing out`, async ({ page }) => {
    const requests = [];
    page.on('request', (r) => { if (!r.url().startsWith('http://127.0.0.1') && !r.url().startsWith('data:')) requests.push(r.url()); });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.setViewportSize({ width: 390, height: 800 });
    await page.goto(url);
    await page.waitForLoadState('networkidle');
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('.note')).toContainText('Built with Claude and reviewed by me.');
    await expect(page.getByRole('link', { name: /About This App/ })).toHaveAttribute('href', /^https:\/\/iqrar-rizvi\.github\.io\/apps\//);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    expect(errors).toEqual([]);
    expect(requests).toEqual([]);
  });

  for (const scheme of ['light', 'dark']) {
    test(`${url} has no serious accessibility problems, empty and filled in (${scheme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
      await page.goto(url);
      await page.waitForLoadState('networkidle');
      const run = async (label) => {
        const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
        expect(r.violations.flatMap((v) => v.nodes.map((x) => `${label} ${v.id}: ${x.html.slice(0, 80)} ${x.any[0]?.message ?? ''}`))).toEqual([]);
      };
      await run('empty');
      if (url.includes('rubric')) for (let i = 0; i < 5; i++) await page.locator(`input[name="c${i}"][value="3"]`).check({ force: true });
      else await page.locator(url.includes('release') ? '[data-example]' : '[data-poor]').click();
      await run('filled');
    });
  }
}
