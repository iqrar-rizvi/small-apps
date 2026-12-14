import { useEffect, useRef, useState } from 'react';
import { useTheme } from './ui.jsx';
import Triage from './apps/release-triage/App.jsx';
import triageImg from './img/release-triage.svg';
import { META as triageMeta } from './apps/release-triage/logic.mjs';

export const SITE = 'https://iqrar-rizvi.github.io';
export const NOTE = 'Built with Claude and reviewed by me. Every example is invented, and nothing you type leaves this device.';

const Icon = ({ d }) => <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">{d}</svg>;
const ICONS = {
  home: <path d="M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10" />,
  rubric: <><rect x="4" y="3" width="16" height="18" rx="3" /><path d="M8 9h8M8 13h8M8 17h5" /></>,
  issue: <><circle cx="12" cy="12" r="9" /><path d="M12 7v6M12 16.5v.5" /></>,
  ticket: <><path d="M9 3h6l1 2h3v16H5V5h3z" /><path d="M9 12l2 2 4-4" /></>,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>,
  moon: <path d="M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z" />,
  back: <path d="M15 5l-7 7 7 7" />,
  info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v6M12 7.5v.5" /></>,
  logo: <><rect x="4" y="4" width="7" height="7" rx="2" /><rect x="13" y="4" width="7" height="7" rx="2" /><rect x="4" y="13" width="7" height="7" rx="2" /><path d="M16.5 13v7M13 16.5h7" /></>,
};

// The apps shown in the hub and the menu. Each entry is { meta: { slug, title, intro, how, source }, Comp, img, icon, short, menu }.
// The first three apps are parked: their code is kept in /archive and nothing here imports it.
const APPS = [
  { meta: triageMeta, Comp: Triage, img: triageImg, icon: 'issue', short: 'Triage', menu: 'Release Triage' },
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
  const h1 = useRef();
  const about = useRef();
  const first = useRef(true);
  const title = app ? app.meta.title : unknown ? 'App not found' : parked ? 'Parked for Now' : 'Small Apps';
  useEffect(() => {
    document.title = `${title} | Iqrar Rizvi`;
    if (first.current) { first.current = false; return; }
    h1.current?.focus();
    scrollTo(0, 0);
  }, [slug, title]);
  const label = theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode';
  const links = [{ slug: '', title: 'All Apps', icon: 'home', short: 'Home' }, ...APPS.map((a) => ({ slug: a.meta.slug, title: a.menu, icon: a.icon, short: a.short }))];
  return (
    <div className="shell">
      <a className="skip" href="#main" onClick={(e) => { e.preventDefault(); h1.current?.focus(); }}>Skip to Content</a>
      <aside className="side">
        <a className="logo" href="#/"><span className="logo-mark"><Icon d={ICONS.logo} /></span>Small Apps</a>
        <nav aria-label="Apps">
          <ul className="menu">
            {links.map((l) => (
              <li key={l.slug}><a href={`#/${l.slug}`} aria-current={l.slug === slug ? 'page' : undefined}><Icon d={ICONS[l.icon]} />{l.title}</a></li>
            ))}
          </ul>
        </nav>
        <div className="side-foot">
          <a href={`${SITE}/`}><Icon d={ICONS.back} />Portfolio</a>
          <button type="button" onClick={toggle}><Icon d={ICONS[theme === 'dark' ? 'sun' : 'moon']} />{label}</button>
          <p className="saved-dot"><i aria-hidden="true" />Saved on this device only</p>
        </div>
      </aside>

      <div className="work">
        <header className="toolbar">
          <h1 ref={h1} tabIndex={-1}>{title}</h1>
          <span className="grow" />
          <button type="button" className="btn ghost small" onClick={() => about.current.showModal()}>About</button>
          <button type="button" className="btn ghost small mobile-only-theme" onClick={toggle} aria-label={label}><Icon d={ICONS[theme === 'dark' ? 'sun' : 'moon']} /></button>
        </header>
        <main id="main">
          {parked ? (
            <section className="card" data-testid="parked">
              <h2>Parked for now</h2>
              <p>This app is resting while a new set of tools is designed.</p>
              <div className="row"><a className="btn" href="#/">Back to Small Apps</a></div>
            </section>
          ) : unknown ? (
            <section className="card" data-testid="not-found">
              <h2>That app does not exist</h2>
              <p>There is no app at <code>#/{slug}</code>. Pick one from the menu, or go back to the hub.</p>
              <div className="row"><a className="btn" href="#/">Back to All Apps</a></div>
            </section>
          ) : app ? <app.Comp /> : (
            APPS.length ? (
              <>
                <p className="lead">Pick an app. Each one runs in your browser, keeps your work on this device, and can be installed like any other app.</p>
                <ul className="cards">
                  {APPS.map(({ meta, img }) => (
                    <li key={meta.slug}><a href={`#/${meta.slug}`}><img src={img} alt="" width="1200" height="630" /><div className="t"><b>{meta.title}</b><span>{meta.intro}</span></div></a></li>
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
      </div>

      {APPS.length > 0 && (
        <nav className="tabbar" aria-label="Apps, small screens">
          {links.map((l) => <a key={l.slug} href={`#/${l.slug}`} aria-current={l.slug === slug ? 'page' : undefined}><Icon d={ICONS[l.icon]} />{l.short}</a>)}
        </nav>
      )}

      <dialog ref={about} aria-labelledby="about-t" onClick={(e) => { if (e.target === about.current) about.current.close(); }}>
        <h2 id="about-t">About {title}</h2>
        <p className="note">{NOTE}</p>
        {app ? (
          <>
            <p>{app.meta.intro}</p>
            <p>{app.meta.how}</p>
            <p>Based on <a href={app.meta.source.href}>{app.meta.source.label}</a>.</p>
            <p><a href={`${SITE}/apps/${app.meta.slug}/`}>How it decides, how it was checked and its limits</a></p>
          </>
        ) : <p>Small tools that go with my training, enablement and testing work. Each one has tests for every rule it applies.</p>}
        <div className="row"><button type="button" className="btn" autoFocus onClick={() => about.current.close()}>Close</button></div>
      </dialog>
    </div>
  );
}
