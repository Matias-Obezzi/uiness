import { BulletChart } from '@/components/ui/bullet-chart'

const kpis = [
  {
    label: 'Revenue',
    value: 270_000,
    target: 250_000,
    ranges: [150_000, 225_000, 300_000] as [number, number, number],
    format: { style: 'currency', currency: 'USD', notation: 'compact' } as const,
  },
  {
    label: 'Profit margin',
    value: 0.22,
    target: 0.26,
    ranges: [0.15, 0.25, 0.35] as [number, number, number],
    format: { style: 'percent' } as const,
  },
  {
    label: 'New customers',
    value: 1_650,
    target: 2_000,
    ranges: [1_400, 2_000, 2_500] as [number, number, number],
  },
  {
    label: 'Satisfaction',
    value: 4.6,
    target: 4.5,
    ranges: [3.5, 4.25, 5] as [number, number, number],
    format: { minimumFractionDigits: 1 },
  },
]

export default function BulletChartDemo() {
  return <BulletChart data={kpis} locale="en-US" className="w-full" />
}
