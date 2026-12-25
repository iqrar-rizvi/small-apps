import { useEffect, useRef, useState } from 'react';
import { useTheme } from './ui.jsx';
import Triage from './apps/release-triage/App.jsx';
import { META as triageMeta } from './apps/release-triage/logic.mjs';
import Gate from './apps/release-gate/App.jsx';
import { META as gateMeta } from './apps/release-gate/logic.mjs';

export const SITE = 'https://iqrar-rizvi.github.io';
export const HUB = 'Workbench';
export const NOTE = 'Built with Claude and reviewed by me. Every example is invented, and nothing you type leaves this device.';

const Icon = ({ d }) => <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">{d}</svg>;
const ICONS = {
  home: <path d="M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10" />,
  rubric: <><rect x="4" y="3" width="16" height="18" rx="3" /><path d="M8 9h8M8 13h8M8 17h5" /></>,
  issue: <><circle cx="12" cy="12" r="9" /><path d="M12 7v6M12 16.5v.5" /></>,
  ticket: <><path d="M9 3h6l1 2h3v16H5V5h3z" /><path d="M9 12l2 2 4-4" /></>,
  gate: <><path d="M12 3l8 3v6c0 4.5-3.2 7.8-8 9-4.8-1.2-8-4.5-8-9V6z" /><path d="M8.5 12l2.5 2.5 4.5-5" /></>,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>,
  moon: <path d="M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z" />,
  back: <path d="M15 5l-7 7 7 7" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v6M12 7.5v.5" /></>,
  logo: <><rect x="4" y="4" width="7" height="7" rx="2" /><rect x="13" y="4" width="7" height="7" rx="2" /><rect x="4" y="13" width="7" height="7" rx="2" /><path d="M16.5 13v7M13 16.5h7" /></>,
};

// The apps shown in the hub and the menu. Each entry is { meta: { slug, title, intro, how, source }, Comp, img, icon, short, menu }.
// The first three apps are parked: their code is kept in /archive and nothing here imports it.
const APPS = [
  { meta: triageMeta, Comp: Triage, icon: 'ticket', short: 'Triage', menu: 'Release Triage', blurb: 'Paste a release and see what to write.', out: 'Markdown + prompt' },
  { meta: gateMeta, Comp: Gate, icon: 'gate', short: 'Gate', menu: 'Release Gate', blurb: 'Enter the check results and see if a release can ship.', out: 'GO/NO-GO verdict' },
];

// Routes of parked apps show a calm page instead of a blank one or an error.
const PARKED = ['rubric-calculator', 'release-issue-previewer', 'bug-ticket-checker'];

function useSlug() {
  const read = () => location.hash.replace(/^#\/?/, '').split('?')[0];
  const [slug, setSlug] = useState(read);
  useEffect(() => { const f = () => setSlug(read()); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  return slug;
}

export default function App() {
  const slug = useSlug();
  const [theme, toggle] = useTheme();
  const app = APPS.find((a) => a.meta.slug === slug);
  const parked = !app && PARKED.includes(slug);
  const unknown = Boolean(slug) && !app && !parked;
  const about = useRef();
  const first = useRef(true);
  const title = app ? app.meta.title : unknown ? 'App not found' : parked ? 'Parked for Now' : HUB;
  useEffect(() => {
    document.title = `${title} | Iqrar Rizvi`;
    if (first.current) { first.current = false; return; }
    document.querySelector('main h1')?.focus();
    scrollTo(0, 0);
  }, [slug, title]);
  const label = theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode';
  return (
    <div className="shell">
      <a className="skip" href="#main" onClick={(e) => { e.preventDefault(); document.querySelector('main h1')?.focus(); }}>Skip to Content</a>
      <nav className="rail" aria-label="Workbench">
        <div className="top">
          <a className="brand" href="#/">Workbench</a>
          <button type="button" className="icon-btn" onClick={toggle} aria-label={label} title={label}><Icon d={ICONS[theme === 'dark' ? 'sun' : 'moon']} /></button>
        </div>
        <a className="item" href={`${SITE}/`}><span><Icon d={ICONS.home} /></span>Portfolio</a>
        <button type="button" className="item" onClick={() => about.current.showModal()}><span><Icon d={ICONS.info} /></span>About</button>
        <p className="rail-h">Tools</p>
        <ul>
          <li><a className="item" href="#/" aria-current={!slug ? 'page' : undefined}><span><Icon d={ICONS.logo} /></span>All Tools</a></li>
          {APPS.map((p) => (
            <li key={p.meta.slug}><a className="item" href={`#/${p.meta.slug}`} aria-current={p.meta.slug === slug ? 'page' : undefined}><span><Icon d={ICONS[p.icon]} /></span>{p.menu}</a></li>
          ))}
        </ul>
      </nav>


      <main id="main">
        {!app && <h1 className="page-h" tabIndex={-1}>{title}</h1>}
        {parked ? (
            <section className="card" data-testid="parked">
              <h2>Parked for now</h2>
              <p>This app is resting while a new set of tools is designed.</p>
              <div className="row"><a className="btn" href="#/">Back to Workbench</a></div>
            </section>
          ) : unknown ? (
            <section className="card" data-testid="not-found">
              <h2>That app does not exist</h2>
              <p>There is no app at <code>#/{slug}</code>. Pick one from the menu, or go back to the hub.</p>
              <div className="row"><a className="btn" href="#/">Back to Workbench</a></div>
            </section>
          ) : app ? <app.Comp /> : (
            APPS.length ? (
              <>
                <p className="lead">Each one runs in your browser. Your work stays on this device.</p>
                <ul className="cards">
                  {APPS.map(({ meta, icon, blurb, out }) => (
                    <li key={meta.slug}><a href={`#/${meta.slug}`}><span className="tile"><Icon d={ICONS[icon]} /></span><b>{meta.title}</b><span className="d">{blurb}</span><span className="out"><em>Output</em> {out}</span><span className="meta"><em className="local">Runs Locally</em><i className="go" aria-hidden="true">Open →</i></span></a></li>
                  ))}
                </ul>
              </>
            ) : (
              <section className="card" data-testid="hub-empty">
                <h2>A new set of tools is on the way</h2>
                <p>Small tools for enablement, training and operations work, each on one screen. They run in your browser and keep your work on this device.</p>
                <div className="row"><a className="btn" href={`${SITE}/`}>Back to the Portfolio</a></div>
              </section>
            )
          )}
      </main>
      <footer className="foot"><p className="saved-dot"><i aria-hidden="true" />Saved on this device only</p><p>© 2026 Iqrar Rizvi. All rights reserved.</p></footer>


      <dialog ref={about} className="drawer" aria-labelledby="about-t" onClick={(e) => { const r = about.current.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) about.current.close(); }}>
        <div className="drawer-h">
          <h2 id="about-t">About {title}</h2>
          <button type="button" className="icon-btn" aria-label="Close" title="Close" autoFocus onClick={() => about.current.close()}><Icon d={ICONS.close} /></button>
        </div>
        <ul className="tags" aria-label="At a glance"><li>Runs Locally</li><li>No Sign-in</li><li>Example Data</li></ul>
        <p className="note">{NOTE}</p>
        {app ? (
          <>
            <p>{app.meta.intro}</p>
            <p>{app.meta.how}</p>
            <ul className="links">
              <li><a href={`${SITE}/apps/${app.meta.slug}/`}>How it decides, how it was checked and its limits <span aria-hidden="true">↗</span></a></li>
              <li><a href={app.meta.source.href}>Based on {app.meta.source.label} <span aria-hidden="true">↗</span></a></li>
            </ul>
          </>
        ) : <p>Small tools that go with my training, enablement and testing work. Each one has tests for every rule it applies.</p>}
      </dialog>
    </div>
  );
}
