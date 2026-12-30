import { useState } from 'react';
import { api } from '../services/api';
import { useAsync } from '../hooks/useAsync';
import { Kpi, Loading, ScopeNote, DataTable } from '../components/Common';
import EChart from '../components/EChart';
import { pct, axisStyle, tooltip, baseGrid } from '../utils/palette';
import type { Divergence as Div } from '../types';

const BADGE: Record<string, string> = {
  'Increasing against national trend': 'b-against', 'Declining against national trend': 'b-decl',
  'Moving with national trend': 'b-with', 'Insufficient baseline': 'b-insuf',
};

export default function Divergence() {
  const { data } = useAsync<Div>(() => api.divergence(), []);
  const [q, setQ] = useState('');
  if (!data) return <Loading />;
  const td = data.top_divergence.slice(0, 22).reverse();
  const opt = {
    tooltip: tooltip({ formatter: (p: any) => { const r = td[p.dataIndex]; return `<b>${r.district}</b> · ${r.label}<br>District ${pct(r.district_pct)} vs national ${pct(r.national_pct)}<br>Divergence <b>${r.divergence} pts</b>`; } }),
    grid: { ...baseGrid, left: 8 }, xAxis: { type: 'value', ...axisStyle, name: 'pts' },
    yAxis: { type: 'category', data: td.map(r => `${r.district} · ${r.label}`), ...axisStyle, axisLabel: { ...axisStyle.axisLabel, fontSize: 9 } },
    series: [{ type: 'bar', data: td.map(r => ({ value: r.divergence, itemStyle: { color: (r.divergence ?? 0) > 0 ? '#f43f5e' : '#14b8a6', borderRadius: (r.divergence ?? 0) > 0 ? [0, 5, 5, 0] : [5, 0, 0, 5] } })), barWidth: '64%' }],
  };
  const against = data.rows.filter(r => r.classification === 'Increasing against national trend').length;
  const anom = data.rows.filter(r => r.anomaly).length;
  const base = data.rows.filter(r => r.divergence != null || r.classification === 'Insufficient baseline');
  const rows = base
    .filter(r => !q || (r.district + r.state + r.label).toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => Math.abs(b.divergence ?? 0) - Math.abs(a.divergence ?? 0));
  return (
    <>
      <div className="title" style={{ marginBottom: 16 }}><h2>Divergence</h2><p>Districts moving against the national trend.</p></div>
      <ScopeNote>Divergence compares each district's latest-year change ({data.last_transition.replace('->', '→')}) with the national change for the same crime type. Based on 8 annual points — single-year divergence is volatile.</ScopeNote>
      <div className="grid" style={{ gridTemplateColumns: 'repeat(4,1fr)' }}>
        <Kpi v={data.last_transition.replace('->', '→')} l="Transition" d="year-over-year" />
        <Kpi v={against} l="Against national" d="rising while nation falls" />
        <Kpi v={`${anom}`} l="Robust anomalies" d="|robust-Z| ≥ 3.5" />
        <Kpi v={data.top_divergence.length} l="Flagged series" d="largest divergence" />
      </div>
      <div className="card" style={{ marginTop: 16 }}><h3>Largest divergences from the national trend</h3><EChart option={opt} height={460} /></div>
      <div className="card" style={{ marginTop: 16 }}>
        <h3>Divergence & anomaly table</h3>
        <p className="sub">"Insufficient baseline" = prior-year value was zero (percentage change undefined — never imputed).</p>
        <div className="search-row">
          <input className="search" placeholder="Search district, state or crime type…" value={q} onChange={e => setQ(e.target.value)} />
          <span className="count">{rows.length > 150 ? `${rows.length} matches · showing 150` : `${rows.length} of ${base.length}`}</span>
        </div>
        <DataTable
          cols={[
            { key: 'district', label: 'District' }, { key: 'state', label: 'State' }, { key: 'label', label: 'Crime type' },
            { key: 'district_pct', label: 'District %', render: pct }, { key: 'national_pct', label: 'National %', render: pct },
            { key: 'divergence', label: 'Divergence', render: (v: number | null) => v == null ? '—' : `${v > 0 ? '+' : ''}${v} pts` },
            { key: 'robust_z', label: 'Robust Z', render: (v: number | null) => v == null ? '—' : v },
            { key: 'classification', label: 'Classification', render: (v: string, r: any) => (<><span className={`badge ${BADGE[v]}`}>{v}</span>{r.anomaly ? ' ⚑' : ''}</>) },
          ]}
          rows={rows} limit={150} />
      </div>
    </>
  );
}
