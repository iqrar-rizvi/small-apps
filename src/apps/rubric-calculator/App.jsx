import { useEffect, useRef, useState } from 'react';
import { CRITERIA, LEVEL_NAMES, scoreRubric, groupSummary, focusNext, trainerSummary, SAMPLE } from './logic.mjs';
import { Ring, useCopy, useStored } from '../../ui.jsx';

export default function Rubric() {
  const [scores, setScores] = useState([null, null, null, null, null]);
  const [na, setNa] = useState(false);
  const [step, setStep] = useState(0); // 0 to 4 are the criteria, 5 is the result
  const [saved, setSaved] = useStored('rubric.saved', []);
  const [name, setName] = useState('');
  const [notes, setNotes] = useState('');
  const [copied, copy] = useCopy();
  const head = useRef();
  const result = scoreRubric(scores, na);
  const answered = scores.filter(Boolean).length;
  const points = scores.reduce((a, b) => a + (b || 0), 0);
  useEffect(() => { head.current?.focus({ preventScroll: true }); }, [step]);

  const pick = (i, v) => setScores((s) => s.map((x, k) => (k === i ? v : x)));
  const onKey = (e) => {
    const t = e.target;
    const typing = t.tagName === 'TEXTAREA' || (t.tagName === 'INPUT' && t.type === 'text');
    if (step < 5 && !na && /^[1-4]$/.test(e.key) && !typing) pick(step, Number(e.key));
  };
  const reset = () => { setScores([null, null, null, null, null]); setNa(false); setStep(0); setName(''); setNotes(''); };
  const sample = () => { setNa(false); setScores(SAMPLE); setStep(5); };
  const save = () => {
    setSaved((l) => [...l, { id: Date.now(), name: name.trim() || `Learner ${l.length + 1}`, scores }]);
    reset();
  };
  const group = groupSummary(saved);
  const live = answered === 5 ? scoreRubric(scores) : null;

  return (
    <div className="rb" onKeyDown={onKey}>
      <div className="stack">
        {step < 5 && !na && (
          <section className="card" aria-labelledby="crit">
            <h2 id="crit" ref={head} tabIndex={-1}>{CRITERIA[step].name} <span className="saved">(criterion {step + 1} of 5)</span></h2>
            <p className="hint">Pick what the learner did. You can press 1 to 4 on the keyboard.</p>
            <fieldset className="opts" style={{ border: 0, padding: 0, margin: 0 }}>
              <legend className="sr">{CRITERIA[step].name}</legend>
              {CRITERIA[step].levels.map((text, k) => (
                <label className="opt" key={k}>
                  <input type="radio" name={`c${step}`} value={k + 1} checked={scores[step] === k + 1} onChange={() => pick(step, k + 1)} />
                  <span><b>{k + 1} {LEVEL_NAMES[k]}</b><em>{text}</em></span>
                </label>
              ))}
            </fieldset>
            <div className="row">
              <button type="button" className="btn ghost" disabled={step === 0} onClick={() => setStep(step - 1)}>Back</button>
              {step < 4
                ? <button type="button" className="btn" disabled={!scores[step]} onClick={() => setStep(step + 1)}>Next</button>
                : <button type="button" className="btn" disabled={answered < 5} onClick={() => setStep(5)}>See the Result</button>}
              <span className="saved" role="status">{answered ? `${points} points so far, ${answered} of 5 scored` : ''}</span>
            </div>
          </section>
        )}

        {step === 5 && (
          <section className="card result" aria-labelledby="res" data-testid="rubric-result">
            <h2 id="res" ref={head} tabIndex={-1}>Result</h2>
            {result.state === 'not-attempted' && <p role="status">{result.message}</p>}
            {result.state === 'partial' && <p role="status">{result.left} {result.left === 1 ? 'criterion' : 'criteria'} left to score.</p>}
            {result.state === 'done' && (
              <>
                <Ring value={result.total} max={20} label={`${result.total} out of 20`} />
                <p className="badge" data-testid="rubric-level">{result.level}</p>
                <p data-testid="rubric-next"><b>Next step:</b> {result.next}.</p>
                <p data-testid="rubric-lowest">Lowest: {result.lowest.join(', ')}.</p>
                {result.note && <p className="callout">{result.note}</p>}
                {focusNext(scores).length > 0 && (
                  <div className="focus" data-testid="rubric-focus">
                    <h3>Where to focus next</h3>
                    <ul>{focusNext(scores).map((f) => <li key={f.name}><b>{f.name}:</b> to move from {f.from} to {f.to}, {f.text.charAt(0).toLowerCase() + f.text.slice(1)}.</li>)}</ul>
                  </div>
                )}
                <div className="field notes">
                  <label htmlFor="notes">Trainer notes (optional, added to the summary)</label>
                  <textarea id="notes" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
                </div>
                <div className="row">
                  <button type="button" className="btn" data-testid="rubric-copy" onClick={() => copy(trainerSummary({ name, scores, notes }))}>Copy Trainer Summary</button>
                  <span className="saved" role="status">{copied}</span>
                </div>
                <div className="name">
                  <label htmlFor="who">Learner name (optional)</label>
                  <input id="who" type="text" value={name} onChange={(e) => setName(e.target.value)} />
                  <button type="button" className="btn" onClick={save}>Save Learner</button>
                </div>
              </>
            )}
            <div className="row">
              {!na && <button type="button" className="btn ghost" onClick={() => setStep(0)}>Edit Scores</button>}
              <button type="button" className="btn ghost" onClick={reset}>Start Over</button>
            </div>
          </section>
        )}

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

      <aside className="side-panel" aria-label="Score so far">
        <section className="card live">
          <label className="na"><input type="checkbox" checked={na} onChange={(e) => { setNa(e.target.checked); setStep(e.target.checked ? 5 : 0); }} /> The learner did not attempt the task</label>
          <button type="button" className="btn ghost small" onClick={sample} data-testid="rubric-sample">Load a Sample</button>
          <Ring value={na ? 0 : points} max={20} label={na ? 'Not attempted' : `${points} points so far out of 20`} size={140} />
          <p className="lvl" role="status">{na ? 'Not attempted' : live ? `${live.level}` : `${answered} of 5 scored`}</p>
          {!na && (
            <ol className="crit" aria-label="Criteria">
              {CRITERIA.map((c, i) => (
                <li key={c.id}>
                  <button type="button" aria-current={step === i ? 'step' : undefined} aria-label={`${c.name}${scores[i] ? `, scored ${scores[i]}` : ', not scored'}`} onClick={() => setStep(i)}>
                    <span>{c.name}</span><span className={`chip${scores[i] ? ' on' : ''}`} aria-hidden="true">{scores[i] || '–'}</span>
                  </button>
                </li>
              ))}
              <li><button type="button" aria-current={step === 5 ? 'step' : undefined} aria-label="Result" disabled={answered < 5} onClick={() => setStep(5)}><span>Result</span><span className="chip" aria-hidden="true">✓</span></button></li>
            </ol>
          )}
        </section>
      </aside>
    </div>
  );
}
