// The Release Gate app promises the same rules as the release-gate package of the QA automation platform.
// tests/contract/gate-cases.json is shared with that package (packages/release-gate/test/contract/gate-cases.json there):
// both sides run every case and must give the same decision and block the same checks.
// `npm run check:contract` (and CI) compares this copy with the one on the platform's main branch, so a rule changed on one side shows up here.
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import { gate, BLANK } from '../src/apps/release-gate/logic.mjs';

const shared = JSON.parse(fs.readFileSync(new URL('./contract/gate-cases.json', import.meta.url), 'utf8'));

// A case becomes what a person types: counts as text, a blank for "did not run".
const typed = (c) => ({
  ...BLANK,
  version: '1.0.0',
  ran: c.smoke ? String(c.smoke.ran) : '',
  failed: c.smoke ? String(c.smoke.failed) : '',
  flaky: c.smoke ? String(c.smoke.flaky) : '',
  contract: c.contract,
  perf: c.perf,
  maxFailed: String(c.limits.failed),
  maxFlaky: String(c.limits.flaky),
});
const names = { smoke: 'smoke', contract: 'contract', perf: 'perf' };
const base = shared.cases.find((c) => c.name === 'everything passes');
// How each smoke reason reads in this app's own words.
const REASON = { failed: /tests? failed, \d+ allowed/, flaky: /passed only on retry, \d+ allowed/, zero: /ran zero tests/, missing: /did not run/ };

for (const c of shared.cases) {
  test(`shared case: ${c.name}`, () => {
    const r = gate(typed(c));
    expect(r.state).toBe('ready');
    expect(r.go, r.blocking.join(' | ')).toBe(c.go);
    expect(r.rows.filter((x) => x.result !== 'pass').map((x) => names[x.id]).sort()).toEqual(c.blocks);
    // Not only that smoke blocks, but why: the rule that fires must be the one the case names.
    const why = r.blocking.filter((b) => b.startsWith('Smoke tests')).join(' | ');
    const seen = Object.entries(REASON).filter(([, re]) => re.test(why)).map(([k]) => k).sort();
    expect(seen, why).toEqual([...c.smokeBecause].sort());
  });
}

test('blank policy boxes mean the usual policy of the platform package (none failed, one flaky)', () => {
  const r = gate({ ...typed(base), maxFailed: '', maxFlaky: '' });
  expect({ failed: r.limits.failed, flaky: r.limits.flaky }).toEqual(shared.usualPolicy);
});

test('the shared file lists the same three checks the app shows', () => {
  const r = gate(typed(base));
  expect(r.rows.map((x) => names[x.id])).toEqual(shared.checks);
});
