import { api } from '../services/api';
import { useAsync } from '../hooks/useAsync';
import { Kpi, Loading, ScopeNote, DataTable } from '../components/Common';
import EChart from '../components/EChart';
import { fmt, axisStyle, tooltip, baseGrid, CLUSTER_COLORS } from '../utils/palette';
import type { Clusters } from '../types';

export default function Archetypes() {
  const { data } = useAsync<Clusters>(() => api.clusters(), []);
  const { data: dists } = useAsync(() => api.clusterDistricts(), []);
  if (!data) return <Loading />;
  const sil = {
    tooltip: tooltip({ trigger: 'axis' }), grid: { ...baseGrid, top: 16 },
    xAxis: { type: 'category', data: Object.keys(data.silhouette_by_k), ...axisStyle, name: 'k' },
    yAxis: { type: 'value', ...axisStyle },
    series: [{ type: 'line', data: Object.values(data.silhouette_by_k), smooth: 0.3, lineStyle: { color: '#14b8a6', width: 3 }, itemStyle: { color: '#14b8a6' }, symbolSize: 7 }],
  };
  const pca = dists ? {
    tooltip: tooltip({ formatter: (p: any) => `<b>${p.data[2]}</b> · ${p.data[3]}` }), grid: baseGrid,
    legend: { bottom: 0, textStyle: { fontSize: 10, color: '#55597a' } },
    xAxis: { type: 'value', ...axisStyle, name: 'PC1' }, yAxis: { type: 'value', ...axisStyle, name: 'PC2' },
    series: data.profiles.map((pr, ci) => ({
      name: pr.label, type: 'scatter', symbolSize: 9, itemStyle: { color: CLUSTER_COLORS[ci], opacity: 0.72 },
      data: dists.filter(d => d.cluster === ci).map(d => [d.pc1, d.pc2, d.district, d.state]),
    })),
  } : null;
  return (
    <>
      <div className="title" style={{ marginBottom: 16 }}>
        <h2>Archetypes</h2><p>District groups by crime mix — not risk.</p>
      </div>
      <ScopeNote>Computed over 2016–23 crime mix. Filters off here.</ScopeNote>
      <div className="grid" style={{ gridTemplateColumns: 'repeat(4,1fr)' }}>
        <Kpi v={data.k_selected} l="Archetypes (k)" d="silhouette-selected" />
        <Kpi v={data.silhouette_by_k[String(data.k_selected)]} l="Silhouette" d="weak separation" />
        <Kpi v={data.stability_ari} l="Stability (ARI)" d="across random seeds" />
        <Kpi v={`${(data.pca_evr[0] * 100).toFixed(0)}%`} l="PC1 variance" d={`PC2 ${(data.pca_evr[1] * 100).toFixed(0)}%`} />
      </div>
      <div className="card" style={{ marginTop: 16 }}>
        <h3>How many archetypes?</h3><p className="sub">{data.selection_rule} Districts vary along a gradient of composition rather than forming cleanly separated groups.</p>
        <EChart option={sil} height={200} />
      </div>
      <div className="grid" style={{ gridTemplateColumns: '1fr 1fr', marginTop: 16 }}>
        {pca && <div className="card"><h3>PCA projection</h3><p className="sub">Each point a district; colour = archetype.</p><EChart option={pca} height={340} /></div>}
        <div className="card"><h3>Archetype profiles</h3>
          <div className="grid" style={{ gridTemplateColumns: `repeat(${data.k_selected},1fr)`, marginTop: 6 }}>
            {data.profiles.map((p, ci) => (
              <div key={ci} style={{ border: '1px solid var(--line)', borderRadius: 14, padding: 13, background: 'var(--glass-strong)' }}>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <span style={{ width: 12, height: 12, borderRadius: 4, background: CLUSTER_COLORS[ci] }} /><b style={{ fontSize: 13 }}>{p.label}</b>
                </div>
                <div style={{ fontSize: 11.5, color: 'var(--ink-soft)', margin: '7px 0' }}>{p.size} districts · avg {fmt(p.avg_total)} crimes</div>
                {p.dominant_types.map(t => (
                  <div key={t.type} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, padding: '2px 0' }}><span>{t.label}</span><b>{t.share}%</b></div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
      {dists && (
        <div className="card" style={{ marginTop: 16 }}>
          <h3>District membership</h3>
          <DataTable
            cols={[
              { key: 'district', label: 'District' }, { key: 'state', label: 'State' },
              { key: 'cluster', label: 'Archetype', render: (v: number) => data.profiles[v].label },
              { key: 'total', label: 'Recorded crimes', render: v => fmt(v) },
            ]}
            rows={dists} />
        </div>
      )}
    </>
  );
}
