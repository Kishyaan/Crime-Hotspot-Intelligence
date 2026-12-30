// Shared API types for Crime Hotspot Intelligence.

export interface Meta {
  generated_at: string; source_file: string; source_sha256: string;
  n_records: number; n_districts: number; n_states: number;
  years: [number, number]; grand_total: number;
  national_by_year: Record<string, number>;
  periods: Record<string, [number, number]>;
}
export interface RankRow { rank: number; district: string; state: string; crimes: number; share: number; cum_share: number; }
export interface StateCmp { state: string; crimes: number; share: number; districts: number; gini: number; }
export interface Concentration {
  gini: number; grand_total: number; n_districts: number;
  topk: Record<string, number>; n_for_80pct: number;
  lorenz: [number, number][]; ranking: RankRow[]; state_comparison: StateCmp[];
  by_year: Record<string, number>; composition: { type: string; label: string; crimes: number }[];
  state_by_year: Record<string, Record<string, number>>;
  empty?: boolean; message?: string;
}
export interface Finding { title: string; description: string; metric: string; period: string; scope: string; method: string; caveat: string; }
export interface ClusterProfile { cluster: number; label: string; size: number; avg_total: number; mean_composition: Record<string, number>; dominant_types: { type: string; label: string; share: number }[]; }
export interface ClusterDistrict { district: string; state: string; cluster: number; total: number; pc1: number; pc2: number; composition: Record<string, number>; }
export interface Clusters { k_selected: number; silhouette_by_k: Record<string, number>; selection_rule: string; silhouette_peak_k: number; stability_ari: number; pca_evr: number[]; profiles: ClusterProfile[]; districts?: ClusterDistrict[]; }
export interface McoData {
  national_by_year: Record<string, number>;
  national_periods: Record<string, number>;
  national_change: Record<string, number | null>;
  type_changes: any[]; district_changes: any[]; biggest_decline: any[]; biggest_increase: any[];
  composition: Record<string, Record<string, number>>;
}
export interface DivergenceRow { district: string; state: string; type: string; label: string; category: string; district_pct: number | null; national_pct: number | null; divergence: number | null; volatility: number | null; classification: string; robust_z: number | null; anomaly: boolean; total: number; }
export interface Divergence { last_transition: string; national_pct_latest: Record<string, number | null>; top_divergence: DivergenceRow[]; rows: DivergenceRow[]; }
export interface DistrictProfile { district: string; state: string; total: number; annual: Record<string, number>; composition: Record<string, number>; cluster: number | null; cluster_pc: [number, number]; divergence: DivergenceRow[]; }
export interface DataQualityIssue { issue_type: string; affected_geography: string; affected_year: string; source_value: string; analytical_value: string; description: string; }
export interface Overview {
  meta: Meta; total_recorded: number; n_districts: number; n_states: number;
  study_period: [number, number]; national_by_year: Record<string, number>;
  highest_district: RankRow; top10_share: number; gini: number;
  national_change: Record<string, number | null>; findings: Finding[]; state_comparison: StateCmp[];
}
