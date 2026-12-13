import { useRef } from 'react';
import { checkTicket, GOOD, POOR, TEMPLATES } from './logic.mjs';
import { Ring, useStored } from '../../ui.jsx';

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
    <div className="editor">
      <section className="card stack" aria-labelledby="in">
        <h2 id="in">Your Ticket</h2>
        <div className="field">
          <label htmlFor="ticket">Draft bug ticket</label>
          <p className="hint" id="ticket-h">Paste your ticket, or press Add beside a missing part. Write each part on its own line with a label, such as "Expected: ...".</p>
          <textarea id="ticket" ref={box} rows={14} value={text} onChange={(e) => setText(e.target.value)} aria-describedby="ticket-h" />
        </div>
        <div className="row">
          <button type="button" className="btn" onClick={() => setText(GOOD)}>Load a Good Example</button>
          <button type="button" className="btn ghost" onClick={() => setText(POOR)}>Load a Poor Example</button>
          <button type="button" className="btn ghost" onClick={() => { setText(''); box.current.focus(); }}>Clear</button>
        </div>
        <p className="saved">Your draft is kept on this device only. This checks that each part is written down, not that it is any good.</p>
      </section>

      <section className="card sticky" aria-labelledby="out">
        <h2 id="out">The Six Parts</h2>
        {r.blank ? <p role="status">Paste a ticket to check it.</p> : (
          <>
            <div className="meter">
              <Ring value={r.found} max={r.total} label={`${r.found} of ${r.total} parts found`} size={120} />
              <p role="status" data-testid="ticket-score"><b>{r.found} of {r.total} parts found</b></p>
            </div>
            <ul className="parts">
              {r.parts.map((p) => (
                <li key={p.id} data-testid={`part-${p.id}`} className={p.status === 'ok' ? 'yes' : 'no'}>
                  <b>{p.status === 'ok' ? '✓' : '✗'} {p.name}: {WORDS[p.status]}</b>
                  {p.status !== 'ok' && <span className="tip">{p.tip}</span>}
                  {p.status === 'missing' && <button type="button" className="btn ghost small" aria-label={`Add ${p.name} to the ticket`} onClick={() => add(p.id)}>Add</button>}
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    </div>
  );
}
