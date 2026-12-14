import { useState } from 'react';
import { META, draftIssue, EXAMPLE } from './logic.mjs';
import { Bar, useCopy, useStored } from '../../../src/ui.jsx';

const EMPTY = { title: '', number: '', changed: '', why: '', tell: '', noTell: false };

export default function Issue() {
  const [f, setF] = useStored('issue.draft', EMPTY);
  const [tab, setTab] = useState('preview');
  const [copied, copy] = useCopy();
  const d = draftIssue(f);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const markdown = `${d.title}\n\n${d.body}`;
  const field = (id, label, hint, rows, off) => (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <p className="hint" id={`${id}-h`}>{hint}</p>
      {rows ? <textarea id={id} rows={rows} value={f[id]} onChange={set(id)} aria-describedby={`${id}-h`} disabled={off} /> : <input id={id} type="text" value={f[id]} onChange={set(id)} aria-describedby={`${id}-h`} />}
    </div>
  );
  return (
    <>
      <Bar meta={META}>
        <button type="button" className="btn ghost small" onClick={() => setF(EXAMPLE)}>Load a Sample</button>
        <button type="button" className="btn ghost small" onClick={() => { setF(EMPTY); document.getElementById('title').focus(); }}>Clear</button>
      </Bar>
      <div className="editor">
        <section className="card stack" aria-labelledby="in">
          <h2 id="in">The Pull Request</h2>
          {field('title', 'Pull request title', 'What the pull request is called.')}
          {field('number', 'Pull request number', 'Digits only, such as 14.')}
          {field('changed', 'What changed', 'One or two plain sentences.', 3)}
          {field('why', 'Why it matters', 'Who it helps, and how.', 3)}
          {field('tell', 'What to tell customers', 'Sentences to send, including limits.', 4, f.noTell)}
          <label className="check-line"><input type="checkbox" checked={Boolean(f.noTell)} onChange={(e) => setF({ ...f, noTell: e.target.checked })} /> No customer change needed</label>
        </section>

        <section className="card sticky" aria-labelledby="out">
          <div className="pane-h">
            <h2 id="out">The Review Issue</h2>
            <span role="status" className="saved">{copied}</span>
            <button type="button" className="btn dark small" onClick={() => copy(markdown)}>Copy Markdown</button>
          </div>
          <p className="hint" role="status" data-testid="issue-status">{d.missing.length ? `Missing: ${d.missing.join(', ')}. The issue asks the author instead of guessing.` : 'All three answers are filled in.'}</p>
          <div className="tabs">
            <button type="button" aria-pressed={tab === 'preview'} onClick={() => setTab('preview')}>Preview</button>
            <button type="button" aria-pressed={tab === 'markdown'} onClick={() => setTab('markdown')}>Markdown</button>
          </div>
          {tab === 'preview' ? (
            <div className="issue" data-testid="issue-preview">
              <h3>{d.title}</h3>
              {d.intro.map((t) => <p key={t}>{t}</p>)}
              {d.sections.map((s) => (
                <div key={s.label}>
                  <h4>{s.label}</h4>
                  {s.missing ? <p className="missing">{s.text.replaceAll('_', '')}</p> : <p>{s.text}</p>}
                </div>
              ))}
              <h4>Review Checklist</h4>
              <ul className="check">{d.checklist.map((c) => <li key={c}><input type="checkbox" disabled aria-label={c.replaceAll('`', '')} /><span>{c.replaceAll('`', '')}</span></li>)}</ul>
            </div>
          ) : <pre className="md" tabIndex={0} aria-label="Issue as Markdown">{markdown}</pre>}
        </section>
      </div>
    </>
  );
}
