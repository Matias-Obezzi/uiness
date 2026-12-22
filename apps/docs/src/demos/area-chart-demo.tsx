import { AreaChart } from '@/components/ui/area-chart'

// Thirty days of made up visitors, the same on every render.
const data = Array.from({ length: 30 }, (_, i) => ({
  date: new Date(2026, 8, i + 1),
  desktop: Math.round(1400 + Math.sin(i / 3) * 380 + i * 28),
  mobile: Math.round(900 + Math.cos(i / 4) * 220 + i * 18),
}))

export default function AreaChartDemo() {
  return (
    <AreaChart
      className="w-full"
      data={data}
      x="date"
      series={[
        { key: 'desktop', label: 'Desktop' },
        { key: 'mobile', label: 'Mobile' },
      ]}
      locale="en-US"
    />
  )
}
