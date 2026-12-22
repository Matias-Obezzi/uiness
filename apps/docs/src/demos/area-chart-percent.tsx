import { AreaChart } from '@/components/ui/area-chart'

const data = [
  { month: 'Jan', search: 420, social: 180, direct: 260 },
  { month: 'Feb', search: 460, social: 220, direct: 240 },
  { month: 'Mar', search: 510, social: 300, direct: 250 },
  { month: 'Apr', search: 480, social: 390, direct: 270 },
  { month: 'May', search: 530, social: 450, direct: 290 },
  { month: 'Jun', search: 560, social: 520, direct: 300 },
]

export default function AreaChartPercent() {
  return (
    <AreaChart
      percent
      className="w-full"
      data={data}
      x="month"
      series={[
        { key: 'search', label: 'Search' },
        { key: 'social', label: 'Social' },
        { key: 'direct', label: 'Direct' },
      ]}
      locale="en-US"
    />
  )
}
