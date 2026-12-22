import { FunnelChart } from '@/components/ui/funnel-chart'

const stages = [
  { key: 'visits', label: 'Visits', value: 12_400 },
  { key: 'product', label: 'Product view', value: 7_830 },
  { key: 'cart', label: 'Added to cart', value: 2_910 },
  { key: 'checkout', label: 'Checkout', value: 1_640 },
  { key: 'paid', label: 'Paid', value: 1_120 },
]

export default function FunnelChartDemo() {
  return <FunnelChart data={stages} locale="en-US" className="max-w-xl" />
}
