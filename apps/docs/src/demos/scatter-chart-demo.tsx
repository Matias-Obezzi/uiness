import { ScatterChart } from '@/components/ui/scatter-chart'

// Made up ad campaigns: spend against signups, sized by reach. The same on every render.
const data = Array.from({ length: 24 }, (_, i) => {
  const spend = 200 + ((i * 137) % 1800)
  const noise = Math.sin(i * 1.7) * 40
  return i % 2
    ? { spend, search: Math.round(spend * 0.18 + 30 + noise), reach: 2 + (i % 5) }
    : { spend, social: Math.round(spend * 0.1 + 60 + noise), reach: 1 + ((i * 3) % 6) }
})

export default function ScatterChartDemo() {
  return (
    <ScatterChart
      trend
      className="w-full"
      data={data}
      x="spend"
      z="reach"
      xLabel="Spend"
      zLabel="Reach (k)"
      xFormat={(v) => `$${Number(v).toLocaleString('en-US')}`}
      series={[
        { key: 'search', label: 'Search signups' },
        { key: 'social', label: 'Social signups' },
      ]}
      locale="en-US"
    />
  )
}
