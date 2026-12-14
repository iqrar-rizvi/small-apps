// The review issue the Release-to-Knowledge-Base workflow drafts from a pull request.
// The layout follows content/enablement/example-issue.md. The people and the product are invented.
export const META = {
  slug: 'release-issue-previewer',
  title: 'Release-to-KB Issue Previewer',
  intro: 'Fill in the three answers a pull request asks for and preview the review issue the workflow would open.',
  how: 'Leave a section empty to see what the issue says when an author skips it. The workflow never guesses.',
  source: { label: 'Release-to-Knowledge-Base Workflow', href: 'https://iqrar-rizvi.github.io/enablement/release-to-kb/' },
};

export const MISSING = '_Missing in the pull request. Ask the author._';
export const NO_CUSTOMER = 'No customer change needed.';

export const CHECKLIST = [
  'Release note added in `playbook/release-notes/`',
  'Entry added to `playbook/CHANGELOG.md`',
  'Troubleshooting and onboarding guides that mention this area updated',
  '`last_reviewed` and `applies_to` updated in every changed guide',
  'Customer team told, with the sentences from "What To Tell Customers"',
];

const clean = (s) => String(s ?? '').replaceAll('\r\n', '\n').trim();

// fields: { title, number, changed, why, tell, noTell }. noTell: the author says customers need nothing.
export function draftIssue(fields) {
  const title = clean(fields.title);
  const number = String(fields.number ?? '').replace(/\D/g, '');
  const missing = [];
  const sections = [];
  const part = (key, label) => {
    if (key === 'tell' && fields.noTell) {
      sections.push({ label, text: NO_CUSTOMER, missing: false });
      return `### ${label}\n\n${NO_CUSTOMER}`;
    }
    const text = clean(fields[key]);
    if (!text) missing.push(label);
    sections.push({ label, text: text || MISSING, missing: !text });
    return `### ${label}\n\n${text || MISSING}`;
  };
  const head = title && number ? `Enablement review: ${title} (PR #${number})` : title ? `Enablement review: ${title}` : 'Enablement review: (no pull request title yet)';
  const intro = number
    ? `A customer-facing change was merged in pull request #${number}.`
    : 'A customer-facing change was merged in a pull request.';
  const checklist = fields.noTell ? CHECKLIST.filter((c) => !c.startsWith('Customer team told')) : CHECKLIST;
  const body = [
    intro,
    'This is a draft from the pull request. A person must check it before any guide changes.',
    part('changed', 'What Changed'),
    part('why', 'Why It Matters'),
    part('tell', 'What To Tell Customers'),
    `### Review Checklist\n\n${checklist.map((c) => `- [ ] ${c}`).join('\n')}`,
  ].join('\n\n');
  return { title: head, body, missing, intro: [intro, 'This is a draft from the pull request. A person must check it before any guide changes.'], sections, checklist };
}

export const EXAMPLE = {
  title: 'Add saved filters to the task list',
  number: '14',
  changed: 'You can now save a filter on the task list and open it again with one click.',
  why: 'Teams that check the same view every morning no longer rebuild it each time.',
  tell: 'Saved filters are in release 4.2. Each person has their own list, and filters are not shared between people yet.',
};
