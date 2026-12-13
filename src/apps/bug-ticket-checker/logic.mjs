// Checks that a bug ticket has the six parts the Jira course asks for: summary, steps, expected,
// actual, severity and evidence. It checks that each part is written down, not that it is any good.
export const META = {
  slug: 'bug-ticket-checker',
  title: 'Bug Ticket Completeness Checker',
  intro: 'Paste a draft bug ticket and see which of the six parts are there and which are missing.',
  how: 'Write each part on its own line with a label, such as "Expected: ...". Numbered steps and the first line as the summary also count.',
  source: { label: 'Jira for New Testers', href: 'https://iqrar-rizvi.github.io/training/jira-workflow-guide/' },
};

export const PARTS = [
  { id: 'summary', name: 'Summary', alias: ['summary', 'title', 'bug', 'issue'], tip: 'Start with one line that says what is wrong and where.' },
  { id: 'steps', name: 'Steps to reproduce', alias: ['steps', 'steps to reproduce', 'reproduction steps', 'repro steps', 'how to reproduce', 'repro'], tip: 'Number the steps so another person can follow them from the start.' },
  { id: 'expected', name: 'Expected result', alias: ['expected', 'expected result', 'expected behaviour', 'expected behavior', 'expected outcome'], tip: 'Say what should have happened. This is the part most often missing.' },
  { id: 'actual', name: 'Actual result', alias: ['actual', 'actual result', 'actual behaviour', 'actual behavior', 'observed', 'result'], tip: 'Say what happened instead.' },
  { id: 'severity', name: 'Severity', alias: ['severity', 'priority', 'impact'], tip: 'Give a level, such as Critical, High, Medium or Low.' },
  { id: 'evidence', name: 'Evidence', alias: ['evidence', 'screenshot', 'screenshots', 'attachment', 'attachments', 'video', 'log', 'logs'], tip: 'Attach a screenshot, a recording or a log, or say where to find one.' },
];

const LEVEL = /\b(critical|blocker|high|medium|low|minor|major|trivial|s[1-4]|p[1-4])\b/i;
const MENTION = /\b(screenshot|screenshots|attached|attachment|video|recording|log file|stack trace)\b/i;
const alias = new Map(PARTS.flatMap((p) => p.alias.map((a) => [a, p.id])));
const norm = (s) => s.toLowerCase().replace(/[*_`#>\-]+/g, ' ').replace(/\s+/g, ' ').trim();

function sections(text) {
  const out = new Map();
  let cur = null;
  for (const raw of String(text ?? '').replaceAll('\r\n', '\n').split('\n')) {
    const m = raw.match(/^\W*([A-Za-z][A-Za-z ]{0,30}?)\s*:\s*(.*)$/) || raw.match(/^\W*([A-Za-z][A-Za-z ]{0,30})\W*$/);
    const id = m && alias.get(norm(m[1]));
    if (id && !out.has(id)) { cur = id; out.set(id, (m[2] ?? '').trim()); continue; }
    if (cur && raw.trim()) out.set(cur, (out.get(cur) + ' ' + raw.trim()).trim());
  }
  return out;
}

export function checkTicket(text) {
  const t = String(text ?? '').replaceAll('\r\n', '\n');
  const lines = t.split('\n').filter((l) => l.trim());
  const sec = sections(t);
  const numbered = lines.filter((l) => /^\s*\d+[.)]\s+\S/.test(l)).length >= 2;
  const first = lines[0] ?? '';
  const firstIsSummary = first && !alias.get(norm(first.split(':')[0])) && first.trim().split(/\s+/).length >= 2;
  const parts = PARTS.map((p) => {
    const body = sec.get(p.id);
    let status = 'missing';
    if (body !== undefined) status = body.length >= 3 ? 'ok' : 'empty';
    if (p.id === 'steps' && status !== 'ok' && numbered) status = 'ok';
    if (p.id === 'summary' && status !== 'ok' && firstIsSummary) status = 'ok';
    if (p.id === 'severity' && status === 'ok' && !LEVEL.test(body)) status = 'no-level';
    if (p.id === 'evidence' && status !== 'ok' && MENTION.test(t)) status = 'ok';
    return { id: p.id, name: p.name, status, tip: p.tip };
  });
  return { found: parts.filter((p) => p.status === 'ok').length, total: PARTS.length, parts, blank: lines.length === 0 };
}

export const POOR = 'Login broken\nIt does not work when I try it. Please fix.';
export const GOOD = `Saved filter disappears after refresh on the task list
Steps to reproduce:
1. Sign in as a test user.
2. Open the task list and save the filter "Due this week".
3. Refresh the page.
Expected: the saved filter is still in the filter menu.
Actual: the menu is empty and the filter is gone.
Severity: Medium, with a workaround (save it again).
Evidence: screenshot attached, taken after step 3.`;

// What the Add button puts in the box for a missing part.
export const TEMPLATES = {
  summary: 'Summary: ',
  steps: 'Steps to reproduce:\n1. ',
  expected: 'Expected: ',
  actual: 'Actual: ',
  severity: 'Severity: ',
  evidence: 'Evidence: ',
};
