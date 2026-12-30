import { useEffect, useMemo, useState } from 'react';
import * as echarts from 'echarts';
import ReactECharts from 'echarts-for-react';
import { fmt, tooltip } from '../utils/palette';
import type { StateCmp } from '../types';

let registered = false;

/** Malaysia state choropleth. Click a state to select it; click again to clear. */
export default function StateMap({ data, selected, onSelect }:
  { data: StateCmp[]; selected: string | null; onSelect: (s: string | null) => void }) {
  const [ready, setReady] = useState(registered);

  useEffect(() => {
    if (registered) return;
    fetch('/malaysia_states.geojson')
      .then(r => r.json())
      .then(geo => { echarts.registerMap('MY', geo); registered = true; setReady(true); });
  }, []);

  const max = Math.max(...data.map(d => d.crimes), 1);
  const option = useMemo(() => ({
    tooltip: tooltip({
      formatter: (p: any) => p.data
        ? `<b>${p.name}</b><br>${fmt(p.data.real)} crimes<br><span style="opacity:.7">click for breakdown</span>`
        : `<b>${p.name}</b><br>no district data`,
    }),
    visualMap: {
      left: 4, top: 8, min: 0, max: +Math.sqrt(max).toFixed(2), calculable: true,
      inRange: { color: ['#eef2ff', '#c4b5fd', '#8b5cf6', '#6d28d9', '#4c1d95'] },
      text: ['More', 'Fewer'], textStyle: { fontSize: 10, color: '#55597a' }, itemWidth: 11, itemHeight: 90,
    },
    series: [{
      type: 'map', map: 'MY', roam: false, selectedMode: 'single', nameProperty: 'state', aspectScale: 1,
      data: data.map(d => ({ name: d.state, value: +Math.sqrt(d.crimes).toFixed(2), real: d.crimes, selected: d.state === selected })),
      itemStyle: { borderColor: '#fff', borderWidth: 1, areaColor: '#eef1fb', shadowColor: 'rgba(76,29,149,.18)', shadowBlur: 8, shadowOffsetY: 3 },
      emphasis: { itemStyle: { areaColor: '#f59e0b' }, label: { show: true, color: '#1e213a', fontSize: 11, fontWeight: 'bold' } },
      select: { itemStyle: { areaColor: '#f59e0b', borderColor: '#fff', borderWidth: 1.4 }, label: { show: true, color: '#1e213a', fontSize: 11, fontWeight: 'bold' } },
      label: { show: false },
    }],
  }), [data, max, selected]);

  const onEvents = {
    click: (p: any) => {
      if (!p.name || !data.some(d => d.state === p.name)) return;
      onSelect(p.name === selected ? null : p.name);
    },
  };

  return ready
    ? <ReactECharts option={option} onEvents={onEvents} style={{ height: 380, width: '100%' }} lazyUpdate />
    : <div className="loading">Loading map…</div>;
}
