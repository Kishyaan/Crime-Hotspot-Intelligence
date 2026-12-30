import { useState, useRef, useMemo, useEffect } from 'react';

export type Opt = { v: string; t: string };

const Chev = () => (
  <svg className="chev" width="10" height="6" viewBox="0 0 10 6" aria-hidden>
    <path d="M1 1l4 4 4-4" stroke="#55597a" strokeWidth="1.6" fill="none" strokeLinecap="round" />
  </svg>
);

/** Glass-themed custom dropdown. Optional type-to-search for longer lists. */
export default function Dropdown({ label, options, value, onChange, searchable }:
  { label: string; options: Opt[]; value: string; onChange: (v: string) => void; searchable?: boolean }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [hi, setHi] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const cur = options.find(o => o.v === value) ?? options[0];
  const view = useMemo(() => {
    const ql = q.trim().toLowerCase();
    return options.filter(o => !ql || o.t.toLowerCase().includes(ql));
  }, [q, options]);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [open]);

  const pick = (v: string) => { onChange(v); setOpen(false); setQ(''); };
  const toggle = () => { setOpen(o => !o); setQ(''); setHi(Math.max(0, options.findIndex(o => o.v === value))); };
  const nav = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); if (!open) { setOpen(true); return; } setHi(h => Math.min(view.length - 1, h + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setHi(h => Math.max(0, h - 1)); }
    else if (e.key === 'Enter') { e.preventDefault(); if (view[hi]) pick(view[hi].v); }
    else if (e.key === 'Escape') { setOpen(false); }
  };
  return (
    <div className="filt">
      <label>{label}</label>
      <div className={`dd ${open ? 'open' : ''}`} ref={ref}>
        <button className="dd-btn" type="button" onClick={toggle} onKeyDown={!searchable ? nav : undefined}>
          <span>{cur?.t}</span><Chev />
        </button>
        {open && (
          <div className="dd-panel">
            {searchable && (
              <input className="dd-search" autoFocus autoComplete="off" spellCheck={false} placeholder="Search…"
                value={q} onChange={e => { setQ(e.target.value); setHi(0); }} onKeyDown={nav} />
            )}
            <div className="dd-list">
              {view.length ? view.map((o, i) => (
                <div key={o.v} className={`dd-item ${o.v === value ? 'sel' : ''} ${i === hi ? 'hi' : ''}`}
                  onMouseDown={e => { e.preventDefault(); pick(o.v); }} onMouseEnter={() => setHi(i)}>{o.t}</div>
              )) : <div className="dd-empty">No match</div>}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
