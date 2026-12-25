import { useState, useRef, useEffect } from 'react';
import { META, STATES, PERF_STATES, EXAMPLES, BLANK, gate } from './logic.mjs';
import { Bar, useCopy, useStored, useUndo } from '../../ui.jsx';

const RESULT = { pass: 'Pass', fail: 'Fail', none: 'Did not run' };

export default function Gate() {
  const [s, setS] = useStored('gate.draft', { ...EXAMPLES[0], at: 0 });
  const [copied, copy] = useCopy();
  const [lit, setLit] = useState(false);
  const timer = useRef();
  const [undo, keep, drop] = useUndo();
  const r = gate(s);
  const set = (k) => (e) => setS({ ...s, [k]: e.target.value });
  const another = () => { keep(s); const at = ((s.at ?? 0) + 1) % EXAMPLES.length; setS({ ...EXAMPLES[at], at }); };
  const clear = () => { keep(s); setS({ ...BLANK, at: s.at ?? 0 }); document.getElementById('version').focus(); };
  const restore = () => { setS(undo.value); drop(); document.getElementById('version').focus(); };
  const policy = useRef();
  // The usual policy is none failed and one passed-only-on-retry; "00" or " 0" is still the usual policy.
  const asNumber = (v, usual) => { const t = String(v ?? '').trim(); return t === '' ? usual : /^\d+$/.test(t) ? Number(t) : NaN; };
  const custom = asNumber(s.maxFailed, 0) !== 0 || asNumber(s.maxFlaky, 1) !== 1;
  const badField = r.state === 'invalid' ? r.field : null;
  const badPolicy = badField === 'maxFailed' || badField === 'maxFlaky';
  // A bad limit opens the box, once. It is never closed for you and never rebuilt, so typing keeps its focus.
  useEffect(() => { if (badPolicy && policy.current) policy.current.open = true; }, [badPolicy]);
  const press = () => { copy(r.markdown); setLit(true); clearTimeout(timer.current); timer.current = setTimeout(() => setLit(false), 1500); };
  const num = (id, label, k) => (
    <div className="num"><label htmlFor={id}>{label}</label><input id={id} type="text" inputMode="numeric" autoComplete="off" value={s[k]} onChange={set(k)} {...(badField === k ? { 'aria-invalid': 'true', 'aria-describedby': 'gate-error' } : {})} /></div>
  );
  return (
    <>
      <Bar meta={META}>
        <button type="button" className="btn ghost small" onClick={another}>Try Another Example</button>
        <button type="button" className="btn quiet small" onClick={clear}>Clear</button>
        {undo && <button type="button" className="btn ghost small" onClick={restore}>Undo</button>}
        <span className="sr-only" role="status">{undo ? 'Changed. Undo is available for ten seconds.' : ''}</span>
      </Bar>
      <p className="sub">Decide if a release can ship, and say why not.</p>
      <div className="split">
        {r.state === 'ready' && <div className={`verdict-mini ${r.go ? 'go' : 'nogo'}`} aria-hidden="true"><b>{r.go ? 'GO' : 'NO-GO'}</b><span>{r.version} · {r.blocking.length} blocking</span></div>}
        <section className="pane in" aria-labelledby="in">
          <div className="pane-h"><h2 id="in">The Results</h2></div>
          <div className="stack">
            <div className="field">
              <label htmlFor="version">Release version</label>
              <input id="version" type="text" placeholder="For example: 2.3.0" autoComplete="off" value={s.version} onChange={set('version')} />
            </div>
            <fieldset className="field who">
              <legend>Smoke tests</legend>
              <p className="hint" id="smoke-h">Leave all three blank if they did not run.</p>
              <div className="nums">{num('ran', 'Tests run', 'ran')}{num('failed', 'Failed', 'failed')}{num('flaky', 'Passed only on retry', 'flaky')}</div>
            </fieldset>
            <div className="field">
              <label htmlFor="contract">API contract check</label>
              <select id="contract" value={s.contract} onChange={set('contract')}>{STATES.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}</select>
            </div>
            <div className="field">
              <label htmlFor="perf">Performance run</label>
              <select id="perf" value={s.perf} onChange={set('perf')}>{PERF_STATES.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}</select>
            </div>
            <details className="policy" ref={policy}>
              <summary>Policy limits{custom ? <em className="custom">Custom</em> : null}</summary>
              <p className="hint">What the policy allows. Blank uses the usual policy.</p>
              <div className="nums">{num('maxFailed', 'Allowed failed tests', 'maxFailed')}{num('maxFlaky', 'Allowed on retry', 'maxFlaky')}</div>
            </details>
          </div>
        </section>

        <section className="pane out" aria-labelledby="out">
          <div className="pane-h">
            <h2 id="out">The Verdict</h2>
            <span role="status" className="saved">{copied}</span>
          </div>
          <div className="copystrip" role="group" aria-label="Copy">
            <button type="button" className="btn dark small copybtn" disabled={r.state !== 'ready'} onClick={press}>{lit ? 'Copied ✓' : 'Copy Markdown'}</button>
            <p className="copynote" data-testid="copy-note">Only copies text. Nothing is sent anywhere.</p>
          </div>
          <p className="sr-only" role="status" data-testid="gate-announce">{r.state === 'ready' ? `${r.go ? 'GO' : 'NO-GO'}. ${r.go ? 'Nothing is blocking.' : `${r.blocking.length} ${r.blocking.length === 1 ? 'problem' : 'problems'} blocking.`}` : ''}</p>
          {r.state === 'empty' && <p className="hint" data-testid="gate-status">Enter the check results to see go or no-go.</p>}
          {r.state === 'invalid' && <p className="hint" id="gate-error" role="alert" data-testid="gate-status">{r.message}</p>}
          {r.state === 'ready' && (
            <div data-testid="gate-result">
              <p className={`verdict ${r.go ? 'go' : 'nogo'}`} data-testid="gate-verdict" data-go={r.go}>
                <b>{r.go ? 'GO' : 'NO-GO'}</b><span>{r.version}</span>
              </p>
              <ul className="gate-rows">
                {r.rows.map((x) => (
                  <li key={x.id} data-testid={`gate-${x.id}`} data-result={x.result}>
                    <b>{x.name}</b>
                    <span className={`res ${x.result}`}>{RESULT[x.result]}</span>
                    <span className="why">{x.detail}</span>
                  </li>
                ))}
              </ul>
              {r.blocking.length > 0 && (
                <>
                  <h3 className="skip-h">Blocking</h3>
                  <ul className="blocking" data-testid="gate-blocking">
                    {r.blocking.map((b) => <li key={b}>{b}</li>)}
                  </ul>
                </>
              )}
              <p className="hint" data-testid="gate-policy">Policy: {r.limits.failed} failed {r.limits.failed === 1 ? 'test' : 'tests'} allowed, {r.limits.flaky} passed only on retry allowed.</p>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
