import { RadarChart } from '@/components/ui/radar-chart'

const data = [
  { axis: 'Speed', current: 82, previous: 64 },
  { axis: 'Reliability', current: 91, previous: 85 },
  { axis: 'Support', current: 68, previous: 72 },
  { axis: 'Price', current: 55, previous: 70 },
  { axis: 'Features', current: 77, previous: 58 },
  { axis: 'Docs', current: 73, previous: 49 },
]

export default function RadarChartDemo() {
  return (
    <RadarChart
      data={data}
      x="axis"
      series={[
        { key: 'current', label: 'This quarter' },
        { key: 'previous', label: 'Last quarter' },
      ]}
      locale="en-US"
    />
  )
}
