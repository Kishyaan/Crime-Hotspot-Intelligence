import { api } from '../services/api';
import { useAsync } from '../hooks/useAsync';
import { Kpi, Loading, ScopeNote } from '../components/Common';
import EChart from '../components/EChart';
import { fmt, pct, axisStyle, tooltip, baseGrid } from '../utils/palette';
import type { McoData } from '../types';

export default function MCO() {
  const { data } = useAsync<McoData>(() => api.mco(), []);
  if (!data) return <Loading />;
  const years = Object.keys(data.national_by_year);
  const timeline = {
    tooltip: tooltip({ trigger: 'axis', formatter: (p: any) => `${p[0].axisValue}<br><b>${fmt(p[0].value)}</b> crimes` }),
    grid: baseGrid, xAxis: { type: 'category', data: years, ...axisStyle }, yAxis: { type: 'value', ...axisStyle },
    series: [{
      type: 'line', smooth: 0.35, data: Object.values(data.national_by_year), symbolSize: 7,
      lineStyle: { width: 3, color: '#4f6ef7' }, itemStyle: { color: '#4f6ef7' }, areaStyle: { color: 'rgba(79,110,247,.18)' },
      markArea: { silent: true, itemStyle: { color: 'rgba(244,63,94,.1)' }, data: [[{ xAxis: '2020', label: { show: true, formatter: 'MCO', color: '#be123c' } }, { xAxis: '2021' }]] },
    }],
  };
  const ty = [...data.type_changes].sort((a, b) => a.pre_to_mco - b.pre_to_mco);
  const typeOpt = {
    tooltip: tooltip({ formatter: (p: any) => `${p.name}<br>${pct(p.value)}` }), grid: { ...baseGrid, left: 8 },
    xAxis: { type: 'value', ...axisStyle, axisLabel: { ...axisStyle.axisLabel, formatter: '{value}%' } },
    yAxis: { type: 'category', data: ty.map(t => t.label), ...axisStyle, axisLabel: { ...axisStyle.axisLabel, fontSize: 10 } },
    series: [{ type: 'bar', data: ty.map(t => ({ value: t.pre_to_mco, itemStyle: { color: t.pre_to_mco > 0 ? '#f43f5e' : '#14b8a6', borderRadius: [0, 5, 5, 0] } })), barWidth: '62%' }],
  };
  const mkBar = (rows: any[], pos: boolean) => ({
    tooltip: tooltip({ formatter: (p: any) => `<b>${p.name}</b><br>${pct(p.value)}` }), grid: { ...baseGrid, left: 8 },
    xAxis: { type: 'value', ...axisStyle, axisLabel: { ...axisStyle.axisLabel, formatter: '{value}%' } },
    yAxis: { type: 'category', data: rows.map(r => r.district), ...axisStyle, axisLabel: { ...axisStyle.axisLabel, fontSize: 10 } },
    series: [{ type: 'bar', data: rows.map(r => r.pre_to_mco), itemStyle: { color: pos ? '#f43f5e' : '#14b8a6', borderRadius: [0, 5, 5, 0] }, barWidth: '62%' }],
  });
  const per = [['Pre-MCO', 'pre', '2016–2019'], ['MCO', 'mco', '2020–2021'], ['Post-MCO', 'post', '2022–2023']] as const;
  return (
    <>
      <div className="title" style={{ marginBottom: 16 }}><h2>MCO Impact</h2><p>Crime before, during and after 2020–21.</p></div>
      <ScopeNote>Mean annual (periods differ in length). Not causal.</ScopeNote>
      <div className="grid" style={{ gridTemplateColumns: 'repeat(3,1fr)' }}>
        {per.map(([l, k, r]) => <Kpi key={k} v={fmt(Math.round(data.national_periods[k]))} l={`${l} (mean/yr)`} d={r} />)}
      </div>
      <div className="grid" style={{ gridTemplateColumns: 'repeat(3,1fr)', marginTop: 12 }}>
        <Kpi v={pct(data.national_change.pre_to_mco)} l="Pre → MCO" d="national" dir={(data.national_change.pre_to_mco ?? 0) > 0 ? 'up' : 'down'} />
        <Kpi v={pct(data.national_change.mco_to_post)} l="MCO → Post" d="recovery?" dir={(data.national_change.mco_to_post ?? 0) > 0 ? 'up' : 'down'} />
        <Kpi v={pct(data.national_change.pre_to_post)} l="Pre → Post" d="net change" dir={(data.national_change.pre_to_post ?? 0) > 0 ? 'up' : 'down'} />
      </div>
      <div className="card" style={{ marginTop: 16 }}><h3>National timeline — MCO highlighted</h3><EChart option={timeline} /></div>
      <div className="grid" style={{ gridTemplateColumns: '1fr 1fr', marginTop: 16 }}>
        <div className="card"><h3>Crime-type change, Pre → MCO</h3><EChart option={typeOpt} height={340} /></div>
        <div className="card"><h3>Largest district declines</h3><EChart option={mkBar([...data.biggest_decline].reverse(), false)} height={340} /></div>
      </div>
      <div className="card" style={{ marginTop: 16 }}><h3>Largest district increases (against the national decline)</h3><EChart option={mkBar([...data.biggest_increase].reverse(), true)} height={320} /></div>
    </>
  );
}
