// Consistent crime-type colour mapping + shared chart tokens, matching the brief's
// colour system (blue primary, purple secondary, teal positive, coral warning, amber).
export const PAL: Record<string, string> = {
  causing_injury: '#f43f5e', murder: '#9f1239', rape: '#fb7185',
  robbery_gang_armed: '#e11d48', robbery_gang_unarmed: '#f97316',
  robbery_solo_armed: '#c026d3', robbery_solo_unarmed: '#d946ef',
  break_in: '#8b5cf6', theft_other: '#4f6ef7', theft_vehicle_lorry: '#0ea5e9',
  theft_vehicle_motorcar: '#14b8a6', theft_vehicle_motorcycle: '#2563eb',
};
export const CLUSTER_COLORS = ['#4f6ef7', '#8b5cf6', '#14b8a6', '#f59e0b', '#f43f5e', '#0ea5e9'];

export const fmt = (n: number) => n.toLocaleString('en-US');
export const pct = (n: number | null | undefined) =>
  n == null ? '—' : `${n > 0 ? '+' : ''}${n.toFixed(1)}%`;

export const axisStyle = {
  axisLine: { lineStyle: { color: 'rgba(30,33,58,.15)' } },
  axisLabel: { color: '#55597a', fontSize: 11 },
  splitLine: { lineStyle: { color: 'rgba(30,33,58,.06)' } },
};
export const tooltip = (extra: object = {}) => ({
  backgroundColor: 'rgba(30,33,58,.94)', borderWidth: 0,
  textStyle: { color: '#fff', fontSize: 12 }, padding: [8, 11],
  extraCssText: 'border-radius:10px;box-shadow:0 8px 24px rgba(0,0,0,.25)', ...extra,
});
export const baseGrid = { left: 8, right: 16, top: 28, bottom: 8, containLabel: true };
