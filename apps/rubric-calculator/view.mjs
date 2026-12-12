import { CRITERIA, LEVEL_NAMES, scoreRubric } from './logic.mjs';

function markup() {
  const groups = CRITERIA.map((c, i) => {
    const radios = c.levels.map((_, k) => `<label class="ap-seg"><input type="radio" name="c${i}" value="${k + 1}"><span><b>${k + 1}</b> ${LEVEL_NAMES[k]}</span></label>`).join('');
    return `<fieldset class="ap-group"><legend>${c.name}</legend><div class="ap-segs">${radios}</div><p class="ap-desc" data-desc="${i}">Pick a level to see what it looks like.</p></fieldset>`;
  }).join('');
  return `<div class="ap-form" data-app="rubric"><label class="ap-check"><input type="checkbox" id="na"> <span>The learner did not attempt the task</span></label>${groups}</div>
<div class="ap-result" role="status" aria-live="polite" data-result><p>Score all five criteria to see the total.</p></div>
<p class="ap-actions"><button type="button" class="ap-btn" data-reset>Start Over</button></p>`;
}

document.querySelector('#root').innerHTML = markup();

const root = document.querySelector('[data-app="rubric"]');
const out = document.querySelector('[data-result]');
const na = root.querySelector('#na');

function read() {
  return CRITERIA.map((_, i) => {
    const el = root.querySelector(`input[name="c${i}"]:checked`);
    return el ? Number(el.value) : null;
  });
}

function show() {
  const scores = read();
  scores.forEach((s, i) => {
    root.querySelector(`[data-desc="${i}"]`).textContent = s ? CRITERIA[i].levels[s - 1] : 'Pick a level to see what it looks like.';
  });
  root.classList.toggle('ap-off', na.checked);
  root.querySelectorAll('input[type=radio]').forEach((r) => { r.disabled = na.checked; });
  const r = scoreRubric(scores, na.checked);
  out.replaceChildren();
  const add = (tag, text, cls) => { const e = document.createElement(tag); e.textContent = text; if (cls) e.className = cls; out.append(e); return e; };
  if (r.state === 'not-attempted') add('p', r.message);
  else if (r.state === 'partial') add('p', `${r.left} ${r.left === 1 ? 'criterion' : 'criteria'} left to score.`);
  else {
    add('p', `${r.total} out of 20`, 'ap-big');
    add('p', `${r.level}: ${r.next}.`, 'ap-lead');
    add('p', `Lowest: ${r.lowest.join(', ')}.`);
    if (r.note) add('p', r.note, 'ap-note');
  }
}

root.addEventListener('change', show);
document.querySelector('[data-reset]').addEventListener('click', () => {
  na.checked = false;
  root.querySelectorAll('input[type=radio]').forEach((r) => { r.checked = false; });
  show();
  na.focus();
});
show();
