import { useEffect, useRef, useState } from 'react';
import { CRITERIA, LEVEL_NAMES, scoreRubric, groupSummary } from './logic.mjs';
import { Ring, useStored } from '../../ui.jsx';

export default function Rubric() {
  const [scores, setScores] = useState([null, null, null, null, null]);
  const [na, setNa] = useState(false);
  const [step, setStep] = useState(0); // 0 to 4 are the criteria, 5 is the result
  const [saved, setSaved] = useStored('rubric.saved', []);
  const [name, setName] = useState('');
  const head = useRef();
  const result = scoreRubric(scores, na);
  const answered = scores.filter(Boolean).length;
  useEffect(() => { head.current?.focus({ preventScroll: true }); }, [step]);

  const pick = (i, v) => setScores((s) => s.map((x, k) => (k === i ? v : x)));
  const onKey = (e) => {
    const t = e.target;
    const typing = t.tagName === 'TEXTAREA' || (t.tagName === 'INPUT' && t.type === 'text');
    if (step < 5 && !na && /^[1-4]$/.test(e.key) && !typing) pick(step, Number(e.key));
  };
  const reset = () => { setScores([null, null, null, null, null]); setNa(false); setStep(0); setName(''); };
  const save = () => {
    setSaved((l) => [...l, { id: Date.now(), name: name.trim() || `Learner ${l.length + 1}`, scores }]);
    reset();
  };
  const group = groupSummary(saved);

  return (
    <div onKeyDown={onKey}>
      <label className="na"><input type="checkbox" checked={na} onChange={(e) => { setNa(e.target.checked); setStep(e.target.checked ? 5 : 0); }} /> The learner did not attempt the task</label>

      {!na && (
        <>
          <ol className="steps" aria-label="Criteria">
            {CRITERIA.map((c, i) => (
              <li key={c.id}><button type="button" className={scores[i] ? 'done' : ''} aria-current={step === i ? 'step' : undefined} aria-label={`${c.name}${scores[i] ? `, scored ${scores[i]}` : ', not scored'}`} onClick={() => setStep(i)}>{i + 1}</button></li>
            ))}
            <li><button type="button" aria-current={step === 5 ? 'step' : undefined} aria-label="Result" disabled={answered < 5} onClick={() => setStep(5)}>✓</button></li>
          </ol>
          <div className="bar2" aria-hidden="true"><i style={{ width: `${(answered / 5) * 100}%` }} /></div>
        </>
      )}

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
            <span className="saved" role="status">{answered ? `${scores.reduce((a, b) => a + (b || 0), 0)} points so far, ${answered} of 5 scored` : ''}</span>
          </div>
        </section>
      )}

      {step === 5 && (
        <section className="card result" aria-labelledby="res">
          <h2 id="res" ref={head} tabIndex={-1}>Result</h2>
          {result.state === 'not-attempted' && <p role="status">{result.message}</p>}
          {result.state === 'partial' && <p role="status">{result.left} {result.left === 1 ? 'criterion' : 'criteria'} left to score.</p>}
          {result.state === 'done' && (
            <>
              <Ring value={result.total} max={20} label={`${result.total} out of 20`} />
              <p className="badge">{result.level}</p>
              <p><b>Next step:</b> {result.next}.</p>
              <p>Lowest: {result.lowest.join(', ')}.</p>
              {result.note && <p className="callout">{result.note}</p>}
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
        <section className="card" style={{ marginTop: 20 }} aria-labelledby="grp">
          <h2 id="grp">Saved learners ({saved.length})</h2>
          <p className="saved">Kept on this device only.</p>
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
          <div className="row"><button type="button" className="btn ghost" onClick={() => setSaved([])}>Clear All</button></div>
        </section>
      )}
    </div>
  );
}
