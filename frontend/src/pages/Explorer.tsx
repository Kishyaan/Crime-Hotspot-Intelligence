import { useState, useMemo } from 'react';
import { api } from '../services/api';
import { useAsync } from '../hooks/useAsync';
import { Kpi, Loading, DataTable } from '../components/Common';
import EChart from '../components/EChart';
import { fmt, pct, axisStyle, tooltip, baseGrid, PAL } from '../utils/palette';
import type { DistrictProfile } from '../types';

export default function Explorer() {
  const { data: districts } = useAsync(() => api.districts(), []);
  const [sel, setSel] = useState('');
  const key = sel || (districts && districts.length ? `${districts[0].state}||${districts[0].district}` : '');
  const [state, district] = key.split('||');
  const { data: ov } = useAsync(() => api.overview(), []);
  const { data: prof } = useAsync<DistrictProfile>(
    () => state ? api.district(state, district) : Promise.reject('none'), [key]);
  if (!districts) return <Loading />;
  return (
    <>
      <div className="title" style={{ marginBottom: 16 }}><h2>Explorer</h2><p>Full profile for any district.</p></div>
      <div className="card" style={{ position: 'relative', zIndex: 30, overflow: 'visible' }}>
        <h3>Select a district</h3>
        <p className="sub">Type to search all {districts.length} districts, or use ↑ ↓ and Enter.</p>
        <DistrictCombo districts={districts} value={key} onSelect={setSel} />
      </div>
      {!prof ? <Loading /> : <Profile prof={prof} national={ov?.national_by_year} />}
    </>
  );
}

function DistrictCombo({ districts, value, onSelect }:
  { districts: { state: string; district: string }[]; value: string; onSelect: (k: string) => void }) {
  const label = (k: string) => { const [s, d] = k.split('||'); return `${d} — ${s}`; };
  const [q, setQ] = useState('');           // input holds ONLY the query — always visible as you type
  const [open, setOpen] = useState(false);
  const [hi, setHi] = useState(0);
  const items = useMemo(() => {
    const ql = q.trim().toLowerCase();
    return districts.map(d => ({ key: `${d.state}||${d.district}`, d: d.district, s: d.state }))
      .filter(x => !ql || (x.d + ' ' + x.s).toLowerCase().includes(ql));
  }, [q, districts]);
  const choose = (k: string) => { onSelect(k); setQ(''); setOpen(false); };
  return (
    <div className="combo">
      <input className="search" autoComplete="off" spellCheck={false} placeholder={label(value)}
        value={q}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 130)}
        onChange={e => { setQ(e.target.value); setOpen(true); setHi(0); }}
        onKeyDown={e => {
          if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setHi(h => Math.min(items.length - 1, h + 1)); }
          else if (e.key === 'ArrowUp') { e.preventDefault(); setHi(h => Math.max(0, h - 1)); }
          else if (e.key === 'Enter') { e.preventDefault(); if (items[hi]) choose(items[hi].key); }
          else if (e.key === 'Escape') { setOpen(false); (e.target as HTMLInputElement).blur(); }
        }} />
      {open && (
        <div className="combo-list">
          {items.length ? items.map((x, i) => (
            <div key={x.key} className={`combo-item ${x.key === value ? 'sel' : ''} ${i === hi ? 'hi' : ''}`}
              onMouseDown={e => { e.preventDefault(); choose(x.key); }} onMouseEnter={() => setHi(i)}>
              <span>{x.d}</span><span className="st">{x.s}</span>
            </div>
          )) : <div className="combo-empty">No district matches “{q.trim()}”.</div>}
        </div>
      )}
    </div>
  );
}

function Profile({ prof, national }: { prof: DistrictProfile; national?: Record<string, number> }) {
  const years = Object.keys(prof.annual);
  const idx = (arr: number[]) => { const b = arr.find(v => v > 0) || 1; return arr.map(v => +(v / b * 100).toFixed(1)); };
  const nat = national ? years.map(y => national[y]) : [];
  const trend = {
    tooltip: tooltip({ trigger: 'axis' }), grid: baseGrid, legend: { bottom: 0, textStyle: { fontSize: 10, color: '#55597a' } },
    xAxis: { type: 'category', data: years, ...axisStyle }, yAxis: { type: 'value', ...axisStyle },
    series: [
      { name: prof.district, type: 'line', smooth: 0.35, data: idx(Object.values(prof.annual)), lineStyle: { width: 3, color: '#4f6ef7' }, itemStyle: { color: '#4f6ef7' } },
      ...(nat.length ? [{ name: 'National', type: 'line', smooth: 0.35, data: idx(nat), lineStyle: { width: 2, color: '#94a3b8', type: 'dashed' }, itemStyle: { color: '#94a3b8' } }] : []),
    ],
  };
  const comp = Object.entries(prof.composition).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
  const pie = {
    tooltip: tooltip({ formatter: (p: any) => `${p.name}<br>${fmt(p.value)} (${p.percent}%)` }),
    series: [{ type: 'pie', radius: ['50%', '78%'], data: comp.map(([k, v]) => ({ name: k, value: v, itemStyle: { color: PAL[k] } })), label: { show: false } }],
  };
  return (
    <>
      <div className="grid" style={{ gridTemplateColumns: 'repeat(3,1fr)', marginTop: 16 }}>
        <Kpi v={fmt(prof.total)} l="Recorded crime" d="2016–2023" />
        <Kpi v={prof.cluster != null ? `Cluster ${prof.cluster}` : '—'} l="Archetype" d="composition cluster" />
        <Kpi v={prof.state} l="State" />
      </div>
      <div className="grid" style={{ gridTemplateColumns: '1fr 1fr', marginTop: 16 }}>
        <div className="card"><h3>Annual trend vs national (indexed to 2016)</h3><p className="sub">Both series set to 100 in 2016 to compare shape, not scale.</p><EChart option={trend} /></div>
        <div className="card"><h3>Crime-type composition</h3><EChart option={pie} /></div>
      </div>
      <div className="card" style={{ marginTop: 16 }}>
        <h3>Trend divergence (latest year)</h3>
        <DataTable
          cols={[
            { key: 'label', label: 'Crime type' }, { key: 'district_pct', label: 'District %', render: pct },
            { key: 'national_pct', label: 'National %', render: pct },
            { key: 'divergence', label: 'Divergence', render: (v: number | null) => v == null ? '—' : `${v > 0 ? '+' : ''}${v} pts` },
            { key: 'classification', label: 'Classification' },
          ]}
          rows={prof.divergence} />
      </div>
    </>
  );
}
