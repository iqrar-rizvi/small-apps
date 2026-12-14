// Day 10 practical round rubric: five criteria, each scored 1 to 4, out of 20.
// The wording comes from content/training/qa-automation-onboarding/rubric-day-10-practical-round.md.
export const META = {
  slug: 'rubric-calculator',
  title: 'Day 10 Rubric Calculator',
  intro: 'Score the five criteria from the Day 10 practical round and see the level and the next step.',
  how: 'Pick one level for each criterion. The total, the level and the next step appear as soon as all five are scored.',
  source: { label: 'Day 10 Scoring Guide', href: 'https://iqrar-rizvi.github.io/training/qa-automation-onboarding/scoring-guide/' },
};

export const LEVEL_NAMES = ['Beginning', 'Developing', 'Proficient', 'Strong'];

export const CRITERIA = [
  { id: 'flow', name: 'Choice of flow', levels: ['No clear flow, or too big to finish', 'A flow, but vague, such as "test the site"', 'One specific flow, finished in the hour', 'One specific flow with a clear expected result, such as "log in and see the dashboard"'] },
  { id: 'prompt', name: 'Prompt quality', levels: ['No prompt, or just "write a test"', 'Names the page or the action, not both', 'Names the page, the action and the expected result', 'Names all three, and improves the prompt after seeing the first result'] },
  { id: 'runs', name: 'A test that runs', levels: ['Does not run', 'Runs but fails, and the learner cannot say why', 'Runs, and the learner can say what each step does', 'Runs, and the learner fixes a failure without help'] },
  { id: 'check', name: 'A real check', levels: ['No check at all', 'A check that would pass whatever the page showed', 'At least one check that would fail if the feature broke', 'A check that is shown to fail when the feature is broken on purpose'] },
  { id: 'result', name: 'Reading the result', levels: ['Cannot find the pass or fail result', 'Finds it but cannot explain it', 'Explains what passed, or why it failed', 'Explains it, and says what to test next'] },
];

export const TOTALS = [
  { min: 17, max: 20, level: 'Strong', next: 'Pair on a real test next week' },
  { min: 13, max: 16, level: 'Proficient', next: 'Repeat the practice with a second flow' },
  { min: 9, max: 12, level: 'Developing', next: 'Repeat the practice with a trainer beside them, focusing on the lowest criteria' },
  { min: 5, max: 8, level: 'Beginning', next: 'Redo Days 7 to 9 with a trainer' },
];

const DAY8 = 'If "A real check" is the lowest across your group, add a short exercise to Day 8: break the app on purpose and see whether the test notices.';

// scores: five values, each 1 to 4 or null (not scored yet). notAttempted: the learner did not try the task.
export function scoreRubric(scores, notAttempted = false) {
  if (notAttempted) return { state: 'not-attempted', message: 'Not attempted. Write "Not attempted" instead of a score and offer another try.' };
  const given = scores.filter((s) => Number.isInteger(s) && s >= 1 && s <= 4);
  if (given.length !== CRITERIA.length) return { state: 'partial', left: CRITERIA.length - given.length };
  const total = given.reduce((a, b) => a + b, 0);
  const band = TOTALS.find((t) => total >= t.min && total <= t.max);
  const low = Math.min(...given);
  const lowest = CRITERIA.filter((c, i) => scores[i] === low).map((c) => c.name);
  return { state: 'done', total, level: band.level, next: band.next, lowest, note: lowest.includes('A real check') ? DAY8 : '' };
}

const DAY8_GROUP = 'A real check is the lowest across the group. Add a short exercise to Day 8: break the app on purpose and see whether the test notices.';

// results: saved learners, each with five scores. Counts how often each criterion is the lowest, as the trainer note asks.
export function groupSummary(results) {
  const full = results.filter((x) => scoreRubric(x.scores).state === 'done');
  const counts = Object.fromEntries(CRITERIA.map((c) => [c.name, 0]));
  for (const x of full) {
    const low = Math.min(...x.scores);
    CRITERIA.forEach((c, i) => { if (x.scores[i] === low) counts[c.name]++; });
  }
  const max = Math.max(0, ...Object.values(counts));
  const top = max ? Object.keys(counts).filter((k) => counts[k] === max) : [];
  const average = full.length ? full.reduce((a, x) => a + x.scores.reduce((p, q) => p + q, 0), 0) / full.length : 0;
  return { count: full.length, counts, top, average: Math.round(average * 10) / 10, note: top.includes('A real check') ? DAY8_GROUP : '' };
}

// For each lowest criterion: what the next level up looks like, taken from the rubric wording.
export function focusNext(scores) {
  const r = scoreRubric(scores);
  if (r.state !== 'done') return [];
  const low = Math.min(...scores);
  return CRITERIA.map((c, i) => ({ c, i })).filter(({ i }) => scores[i] === low && low < 4).map(({ c, i }) => ({ name: c.name, from: LEVEL_NAMES[low - 1], to: LEVEL_NAMES[low], text: c.levels[low] }));
}

// A note a trainer can paste into a tracker or a message.
export function trainerSummary({ name = '', scores, notes = '' }) {
  const r = scoreRubric(scores);
  if (r.state !== 'done') return '';
  const lines = [`**Day 10 practical round${name.trim() ? `: ${name.trim()}` : ''}**`, '', `- Total: ${r.total} out of 20 (${r.level})`, `- Next step: ${r.next}`, ''];
  CRITERIA.forEach((c, i) => lines.push(`- ${c.name}: ${scores[i]} ${LEVEL_NAMES[scores[i] - 1]}`));
  const focus = focusNext(scores);
  if (focus.length) { lines.push('', '**Where to focus next**'); focus.forEach((f) => lines.push(`- ${f.name}: to reach ${f.to}, ${f.text.charAt(0).toLowerCase()}${f.text.slice(1)}`)); }
  if (notes.trim()) lines.push('', '**Trainer notes**', notes.trim());
  return lines.join('\n');
}

export const SAMPLE = [3, 3, 4, 2, 3];
