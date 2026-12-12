import { checkTicket, GOOD, POOR } from './logic.mjs';

function markup() {
  return `<div class="ap-form" data-app="bug">
<div class="ap-field"><label for="ticket">Draft bug ticket</label><p class="ap-hint" id="ticket-h">Paste your ticket here. Nothing you type leaves this page.</p><textarea id="ticket" rows="12" aria-describedby="ticket-h"></textarea></div>
<p class="ap-actions"><button type="button" class="ap-btn" data-good>Load a Good Example</button> <button type="button" class="ap-btn" data-poor>Load a Poor Example</button> <button type="button" class="ap-btn ap-ghost" data-clear>Clear</button></p>
</div>
<div class="ap-result"><h2 class="ap-h">Result</h2><p class="ap-big" data-score role="status" aria-live="polite"></p><ul class="ap-list" data-list></ul></div>`;
}

document.querySelector('#root').innerHTML = markup();

const box = document.querySelector('#ticket');
const score = document.querySelector('[data-score]');
const list = document.querySelector('[data-list]');
const WORDS = { ok: 'Found', missing: 'Missing', empty: 'Label found, nothing written', 'no-level': 'Found, but no level given' };

function show() {
  const r = checkTicket(box.value);
  score.textContent = r.blank ? 'Paste a ticket to check it.' : `${r.found} of ${r.total} parts found`;
  list.replaceChildren();
  if (r.blank) return;
  for (const p of r.parts) {
    const li = document.createElement('li');
    li.className = p.status === 'ok' ? 'ap-yes' : 'ap-no';
    const b = document.createElement('b');
    b.textContent = `${p.status === 'ok' ? '✓' : '✗'} ${p.name}: ${WORDS[p.status]}`;
    li.append(b);
    if (p.status !== 'ok') { const s = document.createElement('span'); s.textContent = p.tip; li.append(s); }
    list.append(li);
  }
}

box.addEventListener('input', show);
document.querySelector('[data-good]').addEventListener('click', () => { box.value = GOOD; show(); });
document.querySelector('[data-poor]').addEventListener('click', () => { box.value = POOR; show(); });
document.querySelector('[data-clear]').addEventListener('click', () => { box.value = ''; show(); box.focus(); });
show();
