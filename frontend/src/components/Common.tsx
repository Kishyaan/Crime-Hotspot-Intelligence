import { useMemo, useState } from 'react';

export function Kpi({ v, l, d, dir }: { v: React.ReactNode; l: string; d?: string; dir?: 'up' | 'down' }) {
  return (
    <div className="card kpi">
      <div className="v" style={typeof v === 'string' && v.length > 14 ? { fontSize: 18 } : undefined}>{v}</div>
      <div className="l">{l}</div>
      {d && <div className={`d ${dir ?? ''}`}>{d}</div>}
    </div>
  );
}

export function Loading() { return <div className="loading">Loading analysis…</div>; }

export function ScopeNote({ children }: { children: React.ReactNode }) {
  return <div className="scope-note">⚠ {children}</div>;
}

type Col = { key: string; label: string; render?: (v: any, row: any) => React.ReactNode };
export function DataTable({ cols, rows, initialSort, limit }:
  { cols: Col[]; rows: any[]; initialSort?: string; limit?: number }) {
  const [sort, setSort] = useState<string | null>(initialSort ?? null);
  const [dir, setDir] = useState(1);
  const sorted = useMemo(() => {
    const r = sort ? [...rows].sort((a, b) => {
      const x = a[sort], y = b[sort];
      if (typeof x === 'number' || typeof y === 'number') return (((x ?? -1e15) - (y ?? -1e15)) * dir);
      return String(x).localeCompare(String(y)) * dir;
    }) : rows;
    return limit ? r.slice(0, limit) : r;   // sort full set, render only the first `limit`
  }, [rows, sort, dir, limit]);
  return (
    <div className="tbl-wrap">
      <table className="tbl">
        <thead><tr>{cols.map(c => (
          <th key={c.key} onClick={() => { if (sort === c.key) setDir(-dir); else { setSort(c.key); setDir(1); } }}>
            {c.label}{sort === c.key ? (dir > 0 ? ' ▲' : ' ▼') : ''}
          </th>))}</tr></thead>
        <tbody>{sorted.map((row, i) => (
          <tr key={i}>{cols.map(c => <td key={c.key}>{c.render ? c.render(row[c.key], row) : (row[c.key] ?? '—')}</td>)}</tr>
        ))}</tbody>
      </table>
    </div>
  );
}
