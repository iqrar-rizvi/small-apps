import { META, AUDIENCES, EXAMPLES, triage } from './logic.mjs';
import { Bar, useCopy, useStored } from '../../ui.jsx';

export default function Triage() {
  const [s, setS] = useStored('triage.draft', { ...EXAMPLES[0], at: 0 });
  const [copied, copy] = useCopy();
  const r = triage(s.summary, s.audiences);
  const toggle = (id) => setS({ ...s, audiences: s.audiences.includes(id) ? s.audiences.filter((x) => x !== id) : [...s.audiences, id] });
  const another = () => { const at = ((s.at ?? 0) + 1) % EXAMPLES.length; setS({ ...EXAMPLES[at], at }); };
  return (
    <>
      <Bar meta={META}>
        <button type="button" className="btn ghost small" onClick={another}>Try Another Example</button>
        <button type="button" className="btn ghost small" onClick={() => { setS({ summary: '', audiences: [], at: s.at ?? 0 }); document.getElementById('summary').focus(); }}>Clear</button>
      </Bar>
      <p className="sub">Decide which release notes, guides and replies a change needs.</p>
      <div className="split">
        <section className="pane in" aria-labelledby="in">
          <div className="pane-h"><h2 id="in">The Release</h2></div>
          <div className="stack">
            <div className="field">
              <label htmlFor="summary">Release summary</label>
              <p className="hint" id="summary-h">One or two plain sentences: what changed and for whom.</p>
              <textarea id="summary" rows={5} value={s.summary} onChange={(e) => setS({ ...s, summary: e.target.value })} aria-describedby="summary-h" />
            </div>
            <fieldset className="field who">
              <legend>Who is affected</legend>
              {AUDIENCES.map((a) => (
                <label key={a.id} className="check-line"><input type="checkbox" checked={s.audiences.includes(a.id)} onChange={() => toggle(a.id)} /> {a.label}</label>
              ))}
            </fieldset>
          </div>
        </section>

        <section className="pane out" aria-labelledby="out">
          <div className="pane-h">
            <h2 id="out">The Checklist</h2>
            <span role="status" className="saved">{copied}</span>
            <button type="button" className="btn dark small" disabled={r.state !== 'ready'} onClick={() => copy(r.markdown)}>Copy Markdown</button>
          </div>
          {r.state === 'empty' && <p className="hint" data-testid="triage-status">Write a release summary to see what it needs.</p>}
          {r.state === 'no-audience' && <p className="hint" data-testid="triage-status">Pick who is affected to see what it needs.</p>}
          {r.state === 'ready' && (
            <div data-testid="triage-result">
              <p className="hint" data-testid="triage-status">{r.kind.label} · Affects {r.picked.join(', ')}</p>
              <ul className="tri">
                {r.items.map((i) => (
                  <li key={i.id} data-needed={i.needed} data-testid={`triage-${i.id}`}>
                    <input type="checkbox" disabled checked={false} aria-label={`${i.title}: ${i.needed ? 'needed' : 'skip'}`} />
                    <span>
                      <b>{i.title}{i.needed ? '' : ' (skip)'}</b>
                      <span className="why">{i.reason}</span>
                      {i.needed && <span className="do"><strong>Do:</strong> {i.start}</span>}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="gem">
                <button type="button" className="btn ghost small" onClick={() => copy(r.prompt)}>Copy Gemini Prompt</button>
                <p className="hint" data-testid="triage-prompt-note">Only copies text. Nothing is sent anywhere. Paste it into Gemini yourself to draft the pieces above.</p>
              </div>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
