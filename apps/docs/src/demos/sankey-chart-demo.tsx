import { SankeyChart } from '@/components/ui/sankey-chart'

const nodes = [
  { key: 'visits', label: 'Visits' },
  { key: 'signup', label: 'Sign-ups' },
  { key: 'bounce', label: 'Bounced' },
  { key: 'trial', label: 'Trial' },
  { key: 'free', label: 'Free plan' },
  { key: 'paid', label: 'Paid' },
  { key: 'churn', label: 'Churned' },
]

const links = [
  { source: 'visits', target: 'signup', value: 4_200 },
  { source: 'visits', target: 'bounce', value: 7_800 },
  { source: 'signup', target: 'trial', value: 2_600 },
  { source: 'signup', target: 'free', value: 1_600 },
  { source: 'trial', target: 'paid', value: 1_150 },
  { source: 'trial', target: 'churn', value: 1_450 },
]

export default function SankeyChartDemo() {
  return <SankeyChart nodes={nodes} links={links} locale="en-US" className="w-full" />
}
