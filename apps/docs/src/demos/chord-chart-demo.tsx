import { ChordChart } from '@/components/ui/chord-chart'

const teams = [
  { key: 'design', label: 'Design' },
  { key: 'eng', label: 'Engineering' },
  { key: 'product', label: 'Product' },
  { key: 'sales', label: 'Sales' },
  { key: 'support', label: 'Support' },
]

// Messages sent from one team to another in a week.
const messages = [
  { source: 'design', target: 'eng', value: 180 },
  { source: 'design', target: 'product', value: 120 },
  { source: 'eng', target: 'design', value: 140 },
  { source: 'eng', target: 'product', value: 210 },
  { source: 'eng', target: 'support', value: 60 },
  { source: 'product', target: 'eng', value: 260 },
  { source: 'product', target: 'sales', value: 90 },
  { source: 'sales', target: 'product', value: 150 },
  { source: 'sales', target: 'support', value: 70 },
  { source: 'support', target: 'eng', value: 130 },
  { source: 'support', target: 'sales', value: 40 },
]

export default function ChordChartDemo() {
  return <ChordChart groups={teams} links={messages} locale="en-US" className="w-full" />
}
