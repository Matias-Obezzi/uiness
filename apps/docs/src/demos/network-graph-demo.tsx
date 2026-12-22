import { NetworkGraph } from '@/components/ui/network-graph'

const people = [
  { id: 'maya', label: 'Maya', value: 42, group: 'Design' },
  { id: 'leo', label: 'Leo', value: 18, group: 'Design' },
  { id: 'ines', label: 'Inés', value: 25, group: 'Design' },
  { id: 'sam', label: 'Sam', value: 38, group: 'Engineering' },
  { id: 'kai', label: 'Kai', value: 30, group: 'Engineering' },
  { id: 'noor', label: 'Noor', value: 12, group: 'Engineering' },
  { id: 'teo', label: 'Teo', value: 20, group: 'Engineering' },
  { id: 'ada', label: 'Ada', value: 34, group: 'Product' },
  { id: 'ravi', label: 'Ravi', value: 15, group: 'Product' },
  { id: 'zoe', label: 'Zoe', value: 22, group: 'Sales' },
  { id: 'omar', label: 'Omar', value: 10, group: 'Sales' },
]

const links = [
  { source: 'maya', target: 'leo' },
  { source: 'maya', target: 'ines' },
  { source: 'leo', target: 'ines' },
  { source: 'maya', target: 'ada' },
  { source: 'maya', target: 'sam' },
  { source: 'sam', target: 'kai' },
  { source: 'sam', target: 'noor' },
  { source: 'kai', target: 'teo' },
  { source: 'kai', target: 'noor' },
  { source: 'sam', target: 'ada' },
  { source: 'ada', target: 'ravi' },
  { source: 'ada', target: 'zoe' },
  { source: 'zoe', target: 'omar' },
  { source: 'ravi', target: 'teo' },
]

export default function NetworkGraphDemo() {
  return <NetworkGraph nodes={people} links={links} locale="en-US" className="w-full" />
}
