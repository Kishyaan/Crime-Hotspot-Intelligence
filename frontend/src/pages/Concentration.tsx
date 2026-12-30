import { useState } from 'react';
import { api } from '../services/api';
import { useAsync } from '../hooks/useAsync';
import { Kpi, Loading, DataTable } from '../components/Common';
import EChart from '../components/EChart';
import { fmt, axisStyle, tooltip, baseGrid } from '../utils/palette';
import Dropdown, { type Opt } from '../components/Dropdown';
import type { Concentration as Conc } from '../types';

const YEARS = [2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023];
const TYPE_LABELS: Record<string, [string, string]> = {
  causing_injury: ['Causing injury', 'assault'], murder: ['Murder', 'assault'], rape: ['Rape', 'assault'],
  robbery_gang_armed: ['Gang robbery (armed)', 'assault'], robbery_gang_unarmed: ['Gang robbery (unarmed)', 'assault'],
  robbery_solo_armed: ['Solo robbery (armed)', 'assault'], robbery_solo_unarmed: ['Solo robbery (unarmed)', 'assault'],
  break_in: ['Break-in', 'property'], theft_other: ['Other theft', 'property'],
  theft_vehicle_lorry: ['Lorry theft', 'property'], theft_vehicle_motorcar: ['Car theft', 'property'],
  theft_vehicle_motorcycle: ['Motorcycle theft', 'property'],
};

export default function Concentration() {
  const [f, setF] = useState({ year_from: 2016, year_to: 2023, state: 'all', category: 'all', crime_type: 'all' });
  const { data } = useAsync<Conc>(() => api.concentration(f), [JSON.stringify(f)]);
  const { data: states } = useAsync(() => api.districts(), []);
  const stateList = states ? [...new Set(states.map(d => d.state))].sort() : [];
  const up = (k: string, v: any) => setF(s => {
    const n = { ...s, [k]: v };
    if (k === 'year_from' && n.year_from > n.year_to) n.year_to = n.year_from;
    if (k === 'year_to' && n.year_to < n.year_from) n.year_from = n.year_to;
    if (k === 'category' && v !== 'all' && n.crime_type !== 'all' && TYPE_LABELS[n.crime_type]?.[1] !== v) n.crime_type = 'all';
    return n;
  });
  const yearOpts: Opt[] = YEARS.map(y => ({ v: String(y), t: String(y) }));
  const stateOpts: Opt[] = [{ v: 'all', t: 'All states' }, ...stateList.map(s => ({ v: s, t: s }))];
  const catOpts: Opt[] = [{ v: 'all', t: 'All' }, { v: 'assault', t: 'Assault' }, { v: 'property', t: 'Property' }];
  const typeOpts: Opt[] = [{ v: 'all', t: 'All types' },
    ...Object.entries(TYPE_LABELS).filter(([, m]) => f.category === 'all' || m[1] === f.category).map(([k, m]) => ({ v: k, t: m[0] }))];

  return (
    <>
      <div className="topbar">
        <div className="title"><h2>Concentration</h2><p>How unevenly crime spreads across districts.</p></div>
        <div className="filters">
          <Dropdown label="From" value={String(f.year_from)} options={yearOpts} onChange={v => up('year_from', +v)} />
          <Dropdown label="To" value={String(f.year_to)} options={yearOpts} onChange={v => up('year_to', +v)} />
          <Dropdown label="State" value={f.state} options={stateOpts} onChange={v => up('state', v)} searchable />
          <Dropdown label="Category" value={f.category} options={catOpts} onChange={v => up('category', v)} />
          <Dropdown label="Crime type" value={f.crime_type} options={typeOpts} onChange={v => up('crime_type', v)} searchable />
          <button className="btn" onClick={() => setF({ year_from: 2016, year_to: 2023, state: 'all', category: 'all', crime_type: 'all' })}>Reset</button>
        </div>
      </div>
      {!data ? <Loading /> : data.empty ? <div className="card">{data.message}</div> : <Body data={data} />}
    </>
  );
}

function Body({ data }: { data: Conc }) {
  const pareto = data.ranking.slice(0, 40);
  const paretoOpt = {
    tooltip: tooltip({ trigger: 'axis' }), grid: { ...baseGrid, bottom: 60 },
    xAxis: { type: 'category', data: pareto.map(r => r.district), ...axisStyle, axisLabel: { ...axisStyle.axisLabel, rotate: 55, fontSize: 9, interval: 0 } },
    yAxis: [{ type: 'value', ...axisStyle }, { type: 'value', max: 100, ...axisStyle, splitLine: { show: false } }],
    series: [
      { type: 'bar', data: pareto.map(r => r.share), itemStyle: { color: '#8b5cf6', borderRadius: [4, 4, 0, 0] } },
      { type: 'line', yAxisIndex: 1, smooth: 0.3, data: pareto.map(r => r.cum_share), lineStyle: { color: '#f59e0b', width: 2.5 }, itemStyle: { color: '#f59e0b' },
        markLine: { silent: true, symbol: 'none', lineStyle: { color: '#f43f5e', type: 'dashed' }, data: [{ yAxis: 80 }] } },
    ],
  };
  const lorenz = {
    tooltip: tooltip({ trigger: 'axis' }), grid: baseGrid,
    xAxis: { type: 'value', max: 1, ...axisStyle }, yAxis: { type: 'value', max: 1, ...axisStyle },
    series: [
      { type: 'line', data: [[0, 0], [1, 1]], lineStyle: { type: 'dashed', color: '#94a3b8' }, symbol: 'none' },
      { type: 'line', data: data.lorenz, smooth: 0.2, showSymbol: false, lineStyle: { color: '#4f6ef7', width: 3 }, areaStyle: { color: 'rgba(79,110,247,.2)' } },
    ],
  };
  return (
    <>
      <div className="grid" style={{ gridTemplateColumns: 'repeat(4,1fr)' }}>
        <Kpi v={data.gini} l="Gini coefficient" d="0=even · 1=concentrated" />
        <Kpi v={`${data.topk[10]}%`} l="Top 10 share" d={`of ${fmt(data.grand_total)} crimes`} />
        <Kpi v={data.n_for_80pct} l="Districts = 80%" d={`of ${data.n_districts}`} />
        <Kpi v={`${data.topk[20]}%`} l="Top 20 share" d="cumulative" />
      </div>
      <div className="card" style={{ marginTop: 16 }}>
        <h3>Is it 80/20? — tested, not assumed</h3>
        <p className="sub">Reaching 80% of recorded crime needs the top {data.n_for_80pct} of {data.n_districts} districts
          ({((data.n_for_80pct / data.n_districts) * 100).toFixed(0)}%). Concentration is
          {data.gini > 0.6 ? ' high' : data.gini > 0.45 ? ' moderate' : ' relatively low'} (Gini {data.gini}) — a gradient, not a clean 80/20 split.</p>
      </div>
      <div className="grid" style={{ gridTemplateColumns: '1fr 1fr', marginTop: 16 }}>
        <div className="card"><h3>Pareto — contribution & cumulative %</h3><EChart option={paretoOpt} height={340} /></div>
        <div className="card"><h3>Lorenz curve</h3><EChart option={lorenz} height={340} /></div>
      </div>
      <div className="card" style={{ marginTop: 16 }}>
        <h3>District contribution table</h3>
        <DataTable initialSort="rank"
          cols={[
            { key: 'rank', label: '#' }, { key: 'district', label: 'District' }, { key: 'state', label: 'State' },
            { key: 'crimes', label: 'Crimes', render: v => fmt(v) },
            { key: 'share', label: 'Share %', render: v => `${v}%` },
            { key: 'cum_share', label: 'Cum %', render: v => `${v}%` },
          ]}
          rows={data.ranking} />
      </div>
    </>
  );
}

