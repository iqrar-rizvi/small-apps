import { useEffect, useRef, useState } from 'react';
import { useTheme } from './ui.jsx';
import Rubric from './apps/rubric-calculator/App.jsx';
import Issue from './apps/release-issue-previewer/App.jsx';
import Ticket from './apps/bug-ticket-checker/App.jsx';
import rubricImg from './img/rubric-calculator.svg';
import issueImg from './img/release-issue-previewer.svg';
import ticketImg from './img/bug-ticket-checker.svg';
import { META as rubric } from './apps/rubric-calculator/logic.mjs';
import { META as issue } from './apps/release-issue-previewer/logic.mjs';
import { META as ticket } from './apps/bug-ticket-checker/logic.mjs';

export const SITE = 'https://iqrar-rizvi.github.io';
export const NOTE = 'Built with Claude and reviewed by me. Every example is invented, and nothing you type leaves this device.';
const APPS = [
  { meta: rubric, Comp: Rubric, img: rubricImg },
  { meta: issue, Comp: Issue, img: issueImg },
  { meta: ticket, Comp: Ticket, img: ticketImg },
];

const SUN = <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>;
const MOON = <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z" /></svg>;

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
  const h1 = useRef();
  const first = useRef(true);
  useEffect(() => {
    document.title = `${app ? app.meta.title : 'Small Apps'} | Iqrar Rizvi`;
    if (first.current) { first.current = false; return; }
    h1.current?.focus();
    scrollTo(0, 0);
  }, [slug]);
  const label = theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode';
  return (
    <>
      <a className="skip" href="#main" onClick={(e) => { e.preventDefault(); h1.current?.focus(); }}>Skip to Content</a>
      <header className="bar">
        <a className="brand" href="#/">Small Apps</a>
        <a className="pill pill-white" href={`${SITE}/#apps`}>&larr; Portfolio</a>
        <span className="grow" />
        <button type="button" className="icon-btn" onClick={toggle} aria-label={label} title={label}>{theme === 'dark' ? SUN : MOON}</button>
      </header>
      <nav className="nav" aria-label="Apps">
        <a href="#/" aria-current={app ? undefined : 'page'}>All Apps</a>
        {APPS.map(({ meta }) => <a key={meta.slug} href={`#/${meta.slug}`} aria-current={meta.slug === slug ? 'page' : undefined}>{meta.title}</a>)}
      </nav>
      <main id="main">
        {app ? (
          <>
            <h1 ref={h1} tabIndex={-1}>{app.meta.title}</h1>
            <p className="note">{NOTE}</p>
            <p className="lead">{app.meta.intro}</p>
            <app.Comp />
            <p className="about">
              Based on <a href={app.meta.source.href}>{app.meta.source.label}</a>. <a href={`${SITE}/apps/${app.meta.slug}/`}>About this app: how it decides, how it was checked and its limits</a>.
            </p>
          </>
        ) : (
          <>
            <h1 ref={h1} tabIndex={-1}>Small Apps</h1>
            <p className="note">{NOTE}</p>
            <p className="lead">Small tools that go with my training, enablement and testing work. Each one runs in your browser with no account, keeps your work on this device, and has tests. They can be installed like an app.</p>
            <ul className="cards">
              {APPS.map(({ meta, img }) => (
                <li key={meta.slug}><a href={`#/${meta.slug}`}><img src={img} alt="" width="1200" height="630" /><div className="t"><b>{meta.title}</b><span>{meta.intro}</span></div></a></li>
              ))}
            </ul>
          </>
        )}
      </main>
      <footer><span>Built with help from Claude Code, using React and Vite.</span><span>© 2026 Iqrar Rizvi. All rights reserved.</span></footer>
    </>
  );
}
