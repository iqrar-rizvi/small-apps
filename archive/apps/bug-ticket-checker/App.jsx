import { useRef } from 'react';
import { META, checkTicket, GOOD, POOR, TEMPLATES } from './logic.mjs';
import { Bar, Ring, useStored } from '../../../src/ui.jsx';

const WORDS = { ok: 'Found', missing: 'Missing', empty: 'Label found, nothing written', 'no-level': 'Found, but no level given' };

export default function Ticket() {
  const [text, setText] = useStored('bug.draft', '');
  const box = useRef();
  const r = checkTicket(text);
  const add = (id) => {
    const next = `${text}${text && !text.endsWith('\n') ? '\n' : ''}${TEMPLATES[id]}`;
    setText(next);
    requestAnimationFrame(() => { box.current.focus(); box.current.setSelectionRange(next.length, next.length); });
  };
  return (
    <>
      <Bar meta={META}>
        <button type="button" className="btn ghost small" onClick={() => setText(GOOD)}>Load a Good Example</button>
        <button type="button" className="btn ghost small" onClick={() => setText(POOR)}>Load a Poor Example</button>
        <button type="button" className="btn ghost small" onClick={() => { setText(''); box.current.focus(); }}>Clear</button>
      </Bar>
      <div className="editor">
        <section className="card stack" aria-labelledby="in">
          <h2 id="in">Your Ticket</h2>
          <div className="field">
            <label htmlFor="ticket">Draft bug ticket</label>
            <p className="hint" id="ticket-h">Paste a ticket, or press Add beside a missing part. Put each part on its own line, such as "Expected: ...".</p>
            <textarea id="ticket" ref={box} rows={14} value={text} onChange={(e) => setText(e.target.value)} aria-describedby="ticket-h" />
          </div>
          <p className="saved">Checks that each part is present, not how good it is.</p>
        </section>

        <section className="card sticky" aria-labelledby="out">
          <h2 id="out">The Six Parts</h2>
          <div className="meter">
            <Ring value={r.found} max={r.total} label={`${r.found} of ${r.total} parts found`} size={110} />
            <p role="status" data-testid="ticket-score"><b>{r.found} of {r.total} parts found</b></p>
          </div>
          <ul className="parts">
            {r.parts.map((p) => (
              <li key={p.id} data-testid={`part-${p.id}`} className={p.status === 'ok' ? 'yes' : 'no'}>
                <b>{p.status === 'ok' ? '✓' : '✗'} {p.name}: {WORDS[p.status]}</b>
                {p.status !== 'ok' && <span className="tip">{p.tip}</span>}
                {p.status === 'missing' && <button type="button" className="btn ghost small" aria-label={`Add ${p.name} to the ticket`} onClick={() => add(p.id)}>+ Insert</button>}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
