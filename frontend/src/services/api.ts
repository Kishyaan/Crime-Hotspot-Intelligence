// Typed API client. All analytical results come from the FastAPI backend.
import type {
  Overview, Concentration, Clusters, McoData, Divergence,
  DistrictProfile, DataQualityIssue, Meta, DivergenceRow, RankRow,
} from '../types';

const BASE = import.meta.env.VITE_API_BASE || '/api';

async function get<T>(path: string): Promise<T> {
  const r = await fetch(`${BASE}${path}`);
  if (!r.ok) throw new Error(`${path} -> ${r.status}`);
  return r.json() as Promise<T>;
}

export interface ConcFilters { year_from?: number; year_to?: number; state?: string; category?: string; crime_type?: string; }

export const api = {
  overview: () => get<Overview>('/overview'),
  concentration: (f: ConcFilters = {}) => {
    const q = new URLSearchParams(Object.entries(f).filter(([, v]) => v != null).map(([k, v]) => [k, String(v)]));
    return get<Concentration>(`/concentration?${q}`);
  },
  clusters: () => get<Clusters>('/clusters'),
  clusterDistricts: () => get<Clusters['districts']>('/clusters/districts'),
  mco: () => get<McoData>('/mco-analysis'),
  divergence: () => get<Divergence>('/trend-divergence'),
  anomalies: () => get<DivergenceRow[]>('/anomalies'),
  districts: () => get<{ state: string; district: string }[]>('/districts'),
  district: (state: string, district: string) =>
    get<DistrictProfile>(`/districts/${encodeURIComponent(state)}/${encodeURIComponent(district)}`),
  methodology: () => get<{ meta: Meta; dims: any; cluster_method: string }>('/methodology'),
  dataQuality: () => get<DataQualityIssue[]>('/data-quality'),
};
