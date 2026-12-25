// Compares tests/contract/gate-cases.json with the copy on the main branch of the QA automation platform.
// The platform file is the source of truth: change a Release Gate rule there first, then copy the file here.
// A real difference fails. If GitHub cannot be reached after three tries, or sends something that is not the file,
// it says so and passes, so a network problem never turns CI red (the shared cases still run in the tests either way).
// A missing file on the platform (404) fails: that is an answer, not a network problem.
import fs from 'node:fs';
import { isDeepStrictEqual } from 'node:util';

const UP = 'https://raw.githubusercontent.com/rizvihiqrar/qa-automation-platform/main/packages/release-gate/test/contract/gate-cases.json';
const mine = JSON.parse(fs.readFileSync(new URL('../tests/contract/gate-cases.json', import.meta.url), 'utf8'));

let theirs = null, status = 0, why = '';
for (let i = 1; i <= 3 && theirs === null; i++) {
  try {
    const res = await fetch(UP, { signal: AbortSignal.timeout(10000), headers: { 'cache-control': 'no-cache' } });
    status = res.status;
    if (res.ok) {
      try { theirs = JSON.parse(await res.text()); } catch { why = 'the reply was not the JSON file'; }
    } else if (res.status === 404) break;
    else why = `HTTP ${res.status}`;
  } catch (e) { why = e.message; }
  if (theirs === null && status !== 404) await new Promise((r) => setTimeout(r, 1000 * i));
}

if (status === 404) {
  console.error('The platform has no packages/release-gate/test/contract/gate-cases.json on main, so this copy has nothing to follow.');
  process.exit(1);
}
if (theirs === null) {
  console.log(`::warning::Could not read the platform copy of the Release Gate cases (${why}); skipped. The cases still ran in the tests.`);
  process.exit(0);
}
if (!isDeepStrictEqual(mine, theirs)) {
  console.error('tests/contract/gate-cases.json is not the same as the platform copy.');
  const left = new Map(mine.cases.map((c) => [c.name, c])), right = new Map(theirs.cases.map((c) => [c.name, c]));
  for (const [name, c] of right) {
    if (!left.has(name)) console.error(`  only on the platform: ${name}`);
    else if (!isDeepStrictEqual(left.get(name), c)) console.error(`  different: ${name}`);
  }
  for (const name of left.keys()) if (!right.has(name)) console.error(`  only here: ${name}`);
  for (const key of Object.keys({ ...mine, ...theirs })) {
    if (key !== 'cases' && !isDeepStrictEqual(mine[key], theirs[key])) console.error(`  different header field: ${key}`);
  }
  console.error('Copy packages/release-gate/test/contract/gate-cases.json from the platform repo, then check the Release Gate rules still match.');
  process.exit(1);
}
console.log(`The ${mine.cases.length} Release Gate cases match the platform copy.`);
