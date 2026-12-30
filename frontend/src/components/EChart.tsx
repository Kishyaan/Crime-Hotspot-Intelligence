import ReactECharts from 'echarts-for-react';

// Thin wrapper so pages pass a plain ECharts option + height.
export default function EChart({ option, height = 300 }: { option: any; height?: number }) {
  return <ReactECharts option={option} style={{ height, width: '100%' }} notMerge lazyUpdate />;
}
