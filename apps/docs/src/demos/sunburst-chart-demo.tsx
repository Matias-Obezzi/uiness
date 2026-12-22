import { SunburstChart } from '@/components/ui/sunburst-chart'

const storage = [
  {
    label: 'Photos',
    children: [
      {
        label: '2026',
        children: [
          { label: 'Trips', value: 22 },
          { label: 'Family', value: 13 },
          { label: 'Screenshots', value: 6 },
        ],
      },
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
  {
    label: 'Apps',
    children: [
      { label: 'Games', value: 14 },
      { label: 'Tools', value: 10 },
    ],
  },
  { label: 'Documents', value: 11 },
  { label: 'Music', value: 6 },
]

export default function SunburstChartDemo() {
  return (
    <SunburstChart
      data={storage}
      format={{ style: 'unit', unit: 'gigabyte' }}
      locale="en-US"
      className="w-full"
    />
  )
}
