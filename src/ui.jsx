import { useEffect, useRef, useState } from 'react';

// Saved on this device only. If storage is blocked the app still works; it just forgets on close.
export function useStored(key, initial) {
  const k = `small-apps:${key}`; // old name kept on purpose, so drafts saved before the rename still load
  const [value, setValue] = useState(() => {
    try { const s = localStorage.getItem(k); return s ? JSON.parse(s) : initial; } catch { return initial; }
  });
  useEffect(() => { try { localStorage.setItem(k, JSON.stringify(value)); } catch { /* storage blocked */ } }, [k, value]);
  return [value, setValue];
}

export function useTheme() {
  const [theme, setTheme] = useState(() => document.documentElement.getAttribute('data-theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
  useEffect(() => { document.documentElement.setAttribute('data-theme', theme); }, [theme]);
  const toggle = () => setTheme((t) => { const n = t === 'dark' ? 'light' : 'dark'; try { localStorage.setItem('theme', n); } catch { /* blocked */ } return n; });
  return [theme, toggle];
}

export function useCopy() {
  const [state, setState] = useState('');
  const timer = useRef();
  const copy = async (text) => {
    try { await navigator.clipboard.writeText(text); setState('Copied'); } catch { setState('Select the text and copy it'); }
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setState(''), 3000);
  };
  return [state, copy];
}

// The strip above every app: where you are on the left, the quick actions on the right.
export function Bar({ meta, children }) {
  return (
    <div className="bar">
      <nav className="crumbs" aria-label="Breadcrumb"><a href="#/">Workbench</a><span aria-hidden="true">/</span><h1 tabIndex={-1}>{meta.title}</h1></nav>
      <div className="actions" role="group" aria-label="Quick actions">{children}</div>
    </div>
  );
}

export function Ring({ value, max, label, size = 170 }) {
  const r = 54, c = 2 * Math.PI * r;
  return (
    <svg className="ring" viewBox="0 0 140 140" width={size} height={size} role="img" aria-label={label}>
      <circle className="track" cx="70" cy="70" r={r} />
      <circle className="val" cx="70" cy="70" r={r} strokeDasharray={c} strokeDashoffset={c * (1 - value / max)} />
      <text x="70" y="76" fontSize="34" fontWeight="700">{value}</text>
      <text x="70" y="98" fontSize="13">{`of ${max}`}</text>
    </svg>
  );
}
