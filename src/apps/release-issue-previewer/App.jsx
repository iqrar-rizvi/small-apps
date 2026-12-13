import { useState } from 'react';
import { draftIssue, EXAMPLE } from './logic.mjs';
import { useCopy, useStored } from '../../ui.jsx';

const EMPTY = { title: '', number: '', changed: '', why: '', tell: '' };

export default function Issue() {
  const [f, setF] = useStored('issue.draft', EMPTY);
  const [tab, setTab] = useState('preview');
  const [copied, copy] = useCopy();
  const d = draftIssue(f);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const markdown = `${d.title}\n\n${d.body}`;
  const field = (id, label, hint, rows) => (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <p className="hint" id={`${id}-h`}>{hint}</p>
      {rows ? <textarea id={id} rows={rows} value={f[id]} onChange={set(id)} aria-describedby={`${id}-h`} /> : <input id={id} type="text" value={f[id]} onChange={set(id)} aria-describedby={`${id}-h`} />}
    </div>
  );
  return (
    <div className="editor">
      <section className="card stack" aria-labelledby="in">
        <h2 id="in">The Pull Request</h2>
        {field('title', 'Pull request title', 'What the pull request is called.')}
        {field('number', 'Pull request number', 'Digits only, for example 14.')}
        {field('changed', 'What changed', 'One or two sentences, in words a customer would use.', 3)}
        {field('why', 'Why it matters', 'Who it helps and what problem it removes.', 3)}
        {field('tell', 'What to tell customers', 'The sentences the customer team can say or send. Include limits.', 4)}
        <div className="row">
          <button type="button" className="btn" onClick={() => setF(EXAMPLE)}>Fill In an Example</button>
          <button type="button" className="btn ghost" onClick={() => { setF(EMPTY); document.getElementById('title').focus(); }}>Clear</button>
        </div>
        <p className="saved">Your draft is kept on this device only.</p>
      </section>

      <section className="card sticky" aria-labelledby="out">
        <h2 id="out">The Review Issue</h2>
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
                {s.missing ? <p className="missing"><span aria-hidden="true">⚠</span><i>{s.text.replaceAll('_', '')}</i></p> : <p>{s.text}</p>}
              </div>
            ))}
            <h4>Review Checklist</h4>
            <ul className="check">{d.checklist.map((c) => <li key={c}><input type="checkbox" disabled aria-label={c.replaceAll('`', '')} /><span>{c.replaceAll('`', '')}</span></li>)}</ul>
          </div>
        ) : <pre className="md" tabIndex={0} aria-label="Issue as Markdown">{markdown}</pre>}
        <div className="row">
          <button type="button" className="btn" onClick={() => copy(markdown)}>Copy the Issue</button>
          <span role="status" className="saved">{copied}</span>
        </div>
      </section>
    </div>
  );
}
