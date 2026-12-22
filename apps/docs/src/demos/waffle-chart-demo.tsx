import { WaffleChart } from '@/components/ui/waffle-chart'

const budget = [
  { key: 'housing', label: 'Housing', value: 1_450 },
  { key: 'food', label: 'Food', value: 620 },
  { key: 'transport', label: 'Transport', value: 310 },
  { key: 'savings', label: 'Savings', value: 540 },
  { key: 'fun', label: 'Fun', value: 260 },
]

export default function WaffleChartDemo() {
  return (
    <WaffleChart data={budget} format={{ style: 'currency', currency: 'USD' }} locale="en-US" />
  )
}
