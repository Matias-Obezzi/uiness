import { WaterfallChart } from '@/components/ui/waterfall-chart'

const data = [
  { step: 'Revenue', value: 420 },
  { step: 'Refunds', value: -35 },
  { step: 'Services', value: 80 },
  { step: 'Gross', total: true },
  { step: 'Salaries', value: -210 },
  { step: 'Rent', value: -48 },
  { step: 'Tools', value: -22 },
  { step: 'Net', total: true },
]

export default function WaterfallChartDemo() {
  return (
    <WaterfallChart
      className="w-full"
      data={data}
      x="step"
      yFormat={(v) => `$${v}k`}
      locale="en-US"
    />
  )
}
