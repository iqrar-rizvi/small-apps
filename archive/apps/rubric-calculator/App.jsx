import { useEffect, useRef, useState } from 'react';
import { META, CRITERIA, LEVEL_NAMES, scoreRubric, groupSummary, focusNext, trainerSummary, SAMPLE } from './logic.mjs';
import { Bar, useCopy, useStored } from '../../../src/ui.jsx';

const BLANK = [null, null, null, null, null];

export default function Rubric() {
  const [scores, setScores] = useState(BLANK);
  const [na, setNa] = useState(false);
  const [active, setActive] = useState(0); // the row the number keys score
  const [saved, setSaved] = useStored('rubric.saved', []);
  const [name, setName] = useState('');
  const [notes, setNotes] = useState('');
  const [copied, copy] = useCopy();
  const result = scoreRubric(scores, na);
  const answered = scores.filter(Boolean).length;
  const points = scores.reduce((a, b) => a + (b || 0), 0);
  const done = result.state === 'done';

  const pick = (i, v) => { setScores((s) => s.map((x, k) => (k === i ? v : x))); setActive(Math.min(i + 1, CRITERIA.length - 1)); };

  // The number keys 1 to 4 score the highlighted row, wherever the focus is, unless you are typing.
  const onKey = useRef();
  onKey.current = (e) => {
    const t = e.target;
    if (na || e.ctrlKey || e.metaKey || e.altKey || !/^[1-4]$/.test(e.key)) return;
    if (t.closest?.('dialog') || t.tagName === 'TEXTAREA' || (t.tagName === 'INPUT' && t.type === 'text')) return;
    pick(active, Number(e.key));
  };
  useEffect(() => {
    const f = (e) => onKey.current(e);
    document.addEventListener('keydown', f);
    return () => document.removeEventListener('keydown', f);
  }, []);

  const reset = () => { setScores(BLANK); setNa(false); setActive(0); setName(''); setNotes(''); };
  const sample = () => { setNa(false); setScores(SAMPLE); setActive(CRITERIA.length - 1); };
  const allThree = () => { setNa(false); setScores([3, 3, 3, 3, 3]); setActive(CRITERIA.length - 1); };
  const save = () => {
    setSaved((l) => [...l, { id: Date.now(), name: name.trim() || `Learner ${l.length + 1}`, scores }]);
    reset();
  };
  const group = groupSummary(saved);
  const focus = focusNext(scores);

  return (
    <>
      <Bar meta={META}>
        <label className="switch">
          <input type="checkbox" checked={na} onChange={(e) => setNa(e.target.checked)} />
          <span className="track" aria-hidden="true" />
          Not attempted
        </label>
        <button type="button" className="btn ghost small" onClick={sample} data-testid="rubric-sample">Load a Sample</button>
        <button type="button" className="btn ghost small" onClick={allThree}>Set All to 3</button>
        <button type="button" className="btn ghost small" onClick={reset}>Reset</button>
      </Bar>

      <div className="rb">
        <div className="stack">
          <section className="card rubric" aria-labelledby="crit">
            <h2 id="crit" className="sr">Score each criterion</h2>
            <p className="hint tablehint">Pick a level for each row, or press 1 to 4 to score the marked row. Based on the <a href={META.source.href}>{META.source.label}</a>.</p>
            {CRITERIA.map((c, i) => (
              <div className="rrow" key={c.id} role="radiogroup" aria-labelledby={`n-${c.id}`} data-active={active === i && !na} onFocus={() => setActive(i)}>
                <div className="rname">
                  <b id={`n-${c.id}`}>{c.name}</b>
                  <span>{scores[i] ? `${scores[i]} of 4, ${LEVEL_NAMES[scores[i] - 1]}` : 'Not scored'}</span>
                </div>
                <div className="seg">
                  {c.levels.map((text, k) => (
                    <label className="lv" key={k}>
                      <input type="radio" name={`c${i}`} value={k + 1} checked={scores[i] === k + 1} disabled={na} onChange={() => pick(i, k + 1)} />
                      <span><b>{k + 1} {LEVEL_NAMES[k]}</b><em>{text}</em></span>
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </section>

          {saved.length > 0 && (
            <section className="card" aria-labelledby="grp">
              <div className="pane-h"><h2 id="grp">Saved learners ({saved.length})</h2><button type="button" className="btn ghost small" onClick={() => setSaved([])}>Clear All</button></div>
              <table className="table">
                <thead><tr><th>Learner</th><th>Total</th><th>Level</th><th>Lowest</th><th><span className="sr">Remove</span></th></tr></thead>
                <tbody>
                  {saved.map((x) => { const r = scoreRubric(x.scores); return (
                    <tr key={x.id}><td>{x.name}</td><td>{r.total} / 20</td><td>{r.level}</td><td>{r.lowest.join(', ')}</td>
                      <td><button type="button" className="btn ghost small" aria-label={`Remove ${x.name}`} onClick={() => setSaved((l) => l.filter((y) => y.id !== x.id))}>Remove</button></td></tr>
                  ); })}
                </tbody>
              </table>
              {group.count > 1 && (
                <div style={{ marginTop: 14 }} role="status">
                  <p><b>Group:</b> average {group.average} out of 20. Most often lowest: {group.top.join(', ')}.</p>
                  {group.note && <p className="callout">{group.note}</p>}
                </div>
              )}
            </section>
          )}
        </div>

        <aside className="card summary" aria-labelledby="sum" data-testid="rubric-result">
          <h2 id="sum" className="sr">Summary</h2>
          <p className="score" data-testid="rubric-score"><b>{na ? '–' : points}</b><span> / 20</span></p>
          <div className="prog" role="progressbar" aria-label="Points out of 20" aria-valuemin={0} aria-valuemax={20} aria-valuenow={na ? 0 : points}><i style={{ width: `${na ? 0 : (points / 20) * 100}%` }} /></div>

          {na && <p role="status">{result.message}</p>}
          {!na && !done && <p className="muted" role="status">{answered} of 5 scored</p>}
          {done && (
            <>
              <p className="badge" data-testid="rubric-level" data-level={result.level}>{result.level}</p>
              <p data-testid="rubric-next"><b>Next step:</b> {result.next}.</p>
              <p data-testid="rubric-lowest">Lowest: {result.lowest.join(', ')}.</p>
              {result.note && <p className="callout">{result.note}</p>}
              {focus.length > 0 && (
                <div className="focus" data-testid="rubric-focus">
                  <h3>Where to focus next</h3>
                  <ul>{focus.map((f) => <li key={f.name}><b>{f.name}:</b> to move from {f.from} to {f.to}, {f.text.charAt(0).toLowerCase() + f.text.slice(1)}.</li>)}</ul>
                </div>
              )}
            </>
          )}

          <div className="field notes">
            <label htmlFor="notes">Trainer notes (optional, added to the summary)</label>
            <textarea id="notes" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
          <div className="row tight">
            <button type="button" className="btn dark" data-testid="rubric-copy" disabled={!done} onClick={() => copy(trainerSummary({ name, scores, notes }))}>Copy Trainer Summary</button>
            <span className="saved" role="status">{copied}</span>
          </div>
          <div className="name">
            <label htmlFor="who">Learner name (optional)</label>
            <input id="who" type="text" value={name} onChange={(e) => setName(e.target.value)} />
            <button type="button" className="btn ghost small" disabled={!done} onClick={save}>Save Learner</button>
          </div>
        </aside>
      </div>
    </>
  );
}
