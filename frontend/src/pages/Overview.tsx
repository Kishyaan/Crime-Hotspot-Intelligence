import { useState } from 'react';
import * as echarts from 'echarts';
import { api } from '../services/api';
import { useAsync } from '../hooks/useAsync';
import { Kpi, Loading } from '../components/Common';
import EChart from '../components/EChart';
import StateMap from '../components/StateMap';
import Dropdown, { type Opt } from '../components/Dropdown';
import { fmt, pct, axisStyle, tooltip, baseGrid, PAL } from '../utils/palette';
import type { Concentration as Conc, Finding, Overview as Ov } from '../types';

const YEARS = [2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023];
const TYPES: Record<string, [string, string]> = {
  causing_injury: ['Causing injury', 'assault'], murder: ['Murder', 'assault'], rape: ['Rape', 'assault'],
  robbery_gang_armed: ['Gang robbery (armed)', 'assault'], robbery_gang_unarmed: ['Gang robbery (unarmed)', 'assault'],
  robbery_solo_armed: ['Solo robbery (armed)', 'assault'], robbery_solo_unarmed: ['Solo robbery (unarmed)', 'assault'],
  break_in: ['Break-in', 'property'], theft_other: ['Other theft', 'property'],
  theft_vehicle_lorry: ['Lorry theft', 'property'], theft_vehicle_motorcar: ['Car theft', 'property'],
  theft_vehicle_motorcycle: ['Motorcycle theft', 'property'],
};
const DEFAULT = { year_from: 2016, year_to: 2023, state: 'all', category: 'all', crime_type: 'all' };
const grad = (a: string, b: string, h = false) =>
  new echarts.graphic.LinearGradient(0, 0, h ? 1 : 0, h ? 0 : 1, [{ offset: 0, color: a }, { offset: 1, color: b }]);

export default function Overview() {
  const [f, setF] = useState(DEFAULT);
  const [sel, setSel] = useState<string | null>(null);
  const { data: ov } = useAsync<Ov>(() => api.overview(), []);
  const { data } = useAsync<Conc>(() => api.concentration(f), [JSON.stringify(f)]);
  const { data: dists } = useAsync(() => api.districts(), []);

  const stateList = dists ? [...new Set(dists.map(d => d.state))].sort() : [];
  const up = (k: string, v: any) => setF(s => {
    const n = { ...s, [k]: v };
    if (k === 'year_from' && n.year_from > n.year_to) n.year_to = n.year_from;
    if (k === 'year_to' && n.year_to < n.year_from) n.year_from = n.year_to;
    if (k === 'category' && v !== 'all' && n.crime_type !== 'all' && TYPES[n.crime_type]?.[1] !== v) n.crime_type = 'all';
    return n;
  });
  const yearOpts: Opt[] = YEARS.map(y => ({ v: String(y), t: String(y) }));
  const stateOpts: Opt[] = [{ v: 'all', t: 'All states' }, ...stateList.map(s => ({ v: s, t: s }))];
  const catOpts: Opt[] = [{ v: 'all', t: 'All' }, { v: 'assault', t: 'Assault' }, { v: 'property', t: 'Property' }];
  const typeOpts: Opt[] = [{ v: 'all', t: 'All types' },
    ...Object.entries(TYPES).filter(([, m]) => f.category === 'all' || m[1] === f.category).map(([k, m]) => ({ v: k, t: m[0] }))];
  const chips = [`${f.year_from}–${f.year_to}`, f.state !== 'all' && f.state,
    f.crime_type !== 'all' ? TYPES[f.crime_type][0] : f.category !== 'all' && f.category[0].toUpperCase() + f.category.slice(1)]
    .filter(Boolean) as string[];

  return (
    <>
      <div className="topbar">
        <div className="title"><h2>Overview</h2><p>Where crime sits and how it moved.</p></div>
        <div className="filters">
          <Dropdown label="From" value={String(f.year_from)} options={yearOpts} onChange={v => up('year_from', +v)} />
          <Dropdown label="To" value={String(f.year_to)} options={yearOpts} onChange={v => up('year_to', +v)} />
          <Dropdown label="State" value={f.state} options={stateOpts} onChange={v => up('state', v)} searchable />
          <Dropdown label="Category" value={f.category} options={catOpts} onChange={v => up('category', v)} />
          <Dropdown label="Crime type" value={f.crime_type} options={typeOpts} onChange={v => up('crime_type', v)} searchable />
          <button className="btn" onClick={() => { setF(DEFAULT); setSel(null); }}>Reset</button>
        </div>
      </div>
      <div className="chips">{chips.map(c => <span key={c} className="chip">{c}</span>)}</div>
      {!data ? <Loading /> : data.empty ? <div className="card">{data.message}</div>
        : <Body data={data} f={f} sel={sel} setSel={setSel} findings={ov?.findings ?? []} />}
    </>
  );
}

function Body({ data, f, sel, setSel, findings }:
  { data: Conc; f: typeof DEFAULT; sel: string | null; setSel: (s: string | null) => void; findings: Finding[] }) {
  const yrs = Object.keys(data.by_year);
  const vals = Object.values(data.by_year);
  const change = vals.length > 1 && vals[0] ? ((vals[vals.length - 1] - vals[0]) / vals[0]) * 100 : null;
  const stateRow = sel ? data.state_comparison.find(s => s.state === sel) : null;

  const trend = {
    tooltip: tooltip({ trigger: 'axis', formatter: (p: any) => `${p[0].axisValue}<br><b>${fmt(p[0].value)}</b> crimes` }),
    grid: baseGrid, xAxis: { type: 'category', data: yrs, ...axisStyle }, yAxis: { type: 'value', ...axisStyle },
    series: [{ type: 'line', smooth: 0.4, data: vals, symbolSize: 7, lineStyle: { width: 3, color: '#4f6ef7' },
      itemStyle: { color: '#4f6ef7' }, areaStyle: { color: grad('rgba(79,110,247,.25)', 'rgba(79,110,247,0)') } }],
  };
  const comp = {
    tooltip: tooltip({ formatter: (p: any) => `<b>${p.name}</b><br>${fmt(p.value)} (${p.percent}%)` }),
    series: [{ type: 'pie', radius: ['52%', '78%'], avoidLabelOverlap: true, label: { show: false },
      itemStyle: { borderColor: '#fff', borderWidth: 2, borderRadius: 4 },
      data: data.composition.map(c => ({ name: c.label, value: c.crimes, itemStyle: { color: PAL[c.type] } })) }],
  };
  const top = data.ranking.slice(0, 10).reverse();
  const topOpt = {
    tooltip: tooltip({ formatter: (p: any) => `<b>${p.name}</b><br>${fmt(p.value)} crimes` }),
    grid: { ...baseGrid, top: 8 }, xAxis: { type: 'value', ...axisStyle },
    yAxis: { type: 'category', data: top.map(r => r.district), ...axisStyle },
    series: [{ type: 'bar', data: top.map(r => r.crimes), barWidth: '60%',
      itemStyle: { borderRadius: [0, 6, 6, 0], color: grad('#4f6ef7', '#8b5cf6', true) } }],
  };

  return (
    <>
      <div className="grid" style={{ gridTemplateColumns: 'repeat(4,1fr)' }}>
        <Kpi v={fmt(data.grand_total)} l="Crimes" d="current filters" />
        <Kpi v={data.n_districts} l="Districts" d={f.state === 'all' ? 'nationwide' : f.state} />
        <Kpi v={data.gini.toFixed(3)} l="Gini" d="concentration" />
        <Kpi v={pct(change)} l="Change" d={`${f.year_from}→${f.year_to}`} dir={change != null && change > 0 ? 'up' : 'down'} />
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <h3>Recorded crime by state</h3>
        <p className="sub">Click a state to drill down. Labuan &amp; Putrajaya excluded.</p>
        <StateMap data={data.state_comparison} selected={sel} onSelect={setSel} />
      </div>

      {stateRow && <StateDetail row={stateRow} data={data} f={f} onClear={() => setSel(null)} />}

      <div className="grid" style={{ gridTemplateColumns: '1fr 1fr', marginTop: 16 }}>
        <div className="card"><h3>Annual trend</h3><p className="sub">Yearly total, current filters.</p><EChart option={trend} /></div>
        <div className="card"><h3>Composition</h3><p className="sub">Share by crime type.</p><EChart option={comp} height={230} />
          <div className="legend">{data.composition.map(c => <span key={c.type}><i style={{ background: PAL[c.type] }} />{c.label}</span>)}</div></div>
      </div>
      <div className="card" style={{ marginTop: 16 }}>
        <h3>Top 10 districts</h3><p className="sub">Total crimes, current filters.</p><EChart option={topOpt} height={320} />
      </div>
      <div className="card" style={{ marginTop: 16 }}>
        <h3>Key findings</h3>
        <p className="sub">Tap to expand. Full 2016–23, ignores filters.</p>
        <div className="grid" style={{ gridTemplateColumns: 'repeat(2,1fr)' }}>
          {findings.map((x, i) => <FindingCard key={i} f={x} />)}
        </div>
      </div>
    </>
  );
}

function StateDetail({ row, data, f, onClear }: { row: Conc['state_comparison'][number]; data: Conc; f: typeof DEFAULT; onClear: () => void }) {
  const dists = data.ranking.filter(r => r.state === row.state);
  const byYear = data.state_by_year[row.state] ?? {};
  const yrs = Object.keys(byYear);
  const tb = dists.slice(0, 8).reverse();
  const bar = {
    tooltip: tooltip({ formatter: (p: any) => `<b>${p.name}</b><br>${fmt(p.value)}` }),
    grid: { ...baseGrid, top: 8 }, xAxis: { type: 'value', ...axisStyle },
    yAxis: { type: 'category', data: tb.map(d => d.district), ...axisStyle, axisLabel: { ...axisStyle.axisLabel, fontSize: 10 } },
    series: [{ type: 'bar', data: tb.map(d => d.crimes), barWidth: '60%',
      itemStyle: { borderRadius: [0, 6, 6, 0], color: grad('#4f6ef7', '#8b5cf6', true) } }],
  };
  const line = {
    tooltip: tooltip({ trigger: 'axis', formatter: (p: any) => `${p[0].axisValue}<br><b>${fmt(p[0].value)}</b> crimes` }),
    grid: { ...baseGrid, top: 8 }, xAxis: { type: 'category', data: yrs, ...axisStyle }, yAxis: { type: 'value', ...axisStyle },
    series: [{ type: 'line', smooth: 0.4, data: Object.values(byYear), symbolSize: 6, lineStyle: { width: 3, color: '#8b5cf6' },
      itemStyle: { color: '#8b5cf6' }, areaStyle: { color: grad('rgba(139,92,246,.25)', 'rgba(139,92,246,0)') } }],
  };
  void f;
  return (
    <div className="card" style={{ marginTop: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
        <h3 style={{ fontSize: 16 }}>{row.state}</h3><button className="btn" onClick={onClear}>Show all states</button>
      </div>
      <div className="grid" style={{ gridTemplateColumns: 'repeat(4,1fr)', marginTop: 10 }}>
        <Kpi v={fmt(row.crimes)} l="Crimes" d={`${row.share.toFixed(1)}% of national`} />
        <Kpi v={row.districts} l="Districts" d="in state" />
        <Kpi v={row.gini.toFixed(3)} l="Within-state Gini" d="concentration" />
        <Kpi v={dists[0]?.district ?? '—'} l="Top district" d={dists[0] ? `${fmt(dists[0].crimes)} crimes` : ''} />
      </div>
      <div className="grid" style={{ gridTemplateColumns: '1fr 1fr', marginTop: 14 }}>
        <div style={{ minWidth: 0 }}><div className="sub" style={{ fontWeight: 800, color: 'var(--ink)', marginBottom: 6 }}>Top districts</div><EChart option={bar} height={260} /></div>
        <div style={{ minWidth: 0 }}><div className="sub" style={{ fontWeight: 800, color: 'var(--ink)', marginBottom: 6 }}>Annual trend</div><EChart option={line} height={260} /></div>
      </div>
    </div>
  );
}

function FindingCard({ f }: { f: Finding }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="finding" onClick={() => setOpen(o => !o)}>
      <div className="ft"><span>{f.title}</span><span className="fm">{f.metric}</span></div>
      <div className="fd">{f.description}</div>
      {open && (
        <div className="meta">
          <div><b>Period:</b> {f.period} · <b>Scope:</b> {f.scope}</div>
          <div><b>Method:</b> {f.method}</div>
          <div><b>Caveat:</b> {f.caveat}</div>
        </div>
      )}
    </div>
  );
}
