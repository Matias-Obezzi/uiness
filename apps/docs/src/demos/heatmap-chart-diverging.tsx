import { HeatmapChart } from '@/components/ui/heatmap-chart'

const columns = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'].map((key) => ({ key }))

// Change against last year per region, in percent.
const data = [
  { region: 'North', Jan: 4.2, Feb: 2.1, Mar: -1.5, Apr: -3.8, May: 0.4, Jun: 5.6 },
  { region: 'South', Jan: -6.1, Feb: -4.4, Mar: -2.0, Apr: 1.2, May: 3.3, Jun: 2.8 },
  { region: 'East', Jan: 1.0, Feb: 0.2, Mar: 2.6, Apr: 4.9, May: 6.4, Jun: 7.1 },
  { region: 'West', Jan: -2.3, Feb: -0.8, Mar: 0.0, Apr: -1.1, May: -4.7, Jun: -5.9 },
]

export default function HeatmapChartDiverging() {
  return (
    <HeatmapChart
      className="w-full"
      data={data}
      x="region"
      columns={columns}
      midpoint={0}
      showValues
      format={{ signDisplay: 'exceptZero', maximumFractionDigits: 1 }}
      locale="en-US"
    />
  )
}
