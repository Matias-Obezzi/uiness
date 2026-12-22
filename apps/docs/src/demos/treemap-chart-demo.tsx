import { TreemapChart } from '@/components/ui/treemap-chart'

const storage = [
  {
    label: 'Photos',
    children: [
      { label: '2026', value: 41 },
      { label: '2025', value: 28 },
      { label: '2024', value: 12 },
    ],
  },
  {
    label: 'Video',
    children: [
      { label: 'Trips', value: 36 },
      { label: 'Screen', value: 9 },
    ],
  },
  { label: 'Apps', value: 24 },
  { label: 'Documents', value: 11 },
  { label: 'Music', value: 6 },
]

export default function TreemapChartDemo() {
  return (
    <TreemapChart
      data={storage}
      format={{ style: 'unit', unit: 'gigabyte' }}
      locale="en-US"
      className="w-full"
    />
  )
}
