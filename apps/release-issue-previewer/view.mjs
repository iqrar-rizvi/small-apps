import { draftIssue, EXAMPLE } from './logic.mjs';

function markup() {
  const f = (id, label, hint, rows) => `<div class="ap-field"><label for="${id}">${label}</label><p class="ap-hint" id="${id}-h">${hint}</p>${rows ? `<textarea id="${id}" rows="${rows}" aria-describedby="${id}-h"></textarea>` : `<input id="${id}" type="text" aria-describedby="${id}-h">`}</div>`;
  return `<div class="ap-form" data-app="kb">
${f('title', 'Pull request title', 'What the pull request is called.')}
${f('number', 'Pull request number', 'Digits only, for example 14.')}
${f('changed', 'What changed', 'One or two sentences, in words a customer would use.', 3)}
${f('why', 'Why it matters', 'Who it helps and what problem it removes.', 3)}
${f('tell', 'What to tell customers', 'The sentences the customer team can say or send. Include limits.', 4)}
<p class="ap-actions"><button type="button" class="ap-btn" data-example>Fill In an Example</button> <button type="button" class="ap-btn ap-ghost" data-clear>Clear</button></p>
</div>
<div class="ap-result"><h2 class="ap-h" id="prev-h">Preview</h2><p class="ap-status" data-status role="status" aria-live="polite"></p><pre class="ap-pre" tabindex="0" aria-labelledby="prev-h" data-issue></pre><p class="ap-actions"><button type="button" class="ap-btn" data-copy>Copy the Issue</button> <span class="ap-ok" data-copied hidden>Copied</span></p></div>`;
}

document.querySelector('#root').innerHTML = markup();

const root = document.querySelector('[data-app="kb"]');
const pre = document.querySelector('[data-issue]');
const status = document.querySelector('[data-status]');
const copied = document.querySelector('[data-copied]');
const ids = { title: 'title', number: 'number', changed: 'changed', why: 'why', tell: 'tell' };
const val = () => Object.fromEntries(Object.entries(ids).map(([k, id]) => [k, root.querySelector('#' + id).value]));
let last = '';

function show() {
  const d = draftIssue(val());
  last = d.title + '\n\n' + d.body;
  pre.textContent = last;
  status.textContent = d.missing.length ? `Missing: ${d.missing.join(', ')}. The issue asks the author instead of guessing.` : 'All three answers are filled in.';
  copied.hidden = true;
}

root.addEventListener('input', show);
document.querySelector('[data-example]').addEventListener('click', () => {
  Object.entries(EXAMPLE).forEach(([k, v]) => { root.querySelector('#' + ids[k]).value = v; });
  show();
});
document.querySelector('[data-clear]').addEventListener('click', () => {
  Object.values(ids).forEach((id) => { root.querySelector('#' + id).value = ''; });
  show();
  root.querySelector('#title').focus();
});
document.querySelector('[data-copy]').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(last); copied.textContent = 'Copied'; } catch { copied.textContent = 'Select the text above and copy it'; }
  copied.hidden = false;
});
show();
