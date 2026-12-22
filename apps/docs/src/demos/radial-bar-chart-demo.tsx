import { RadialBarChart } from '@/components/ui/radial-bar-chart'

const goals = [
  { key: 'move', label: 'Move', value: 86 },
  { key: 'exercise', label: 'Exercise', value: 62 },
  { key: 'stand', label: 'Stand', value: 75 },
  { key: 'sleep', label: 'Sleep', value: 48 },
]

export default function RadialBarChartDemo() {
  return (
    <RadialBarChart
      data={goals}
      max={100}
      format={{ style: 'unit', unit: 'percent' }}
      locale="en-US"
    />
  )
}
