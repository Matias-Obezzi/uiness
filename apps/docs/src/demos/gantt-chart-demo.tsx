import { GanttChart, type GanttTask } from '@/components/ui/gantt-chart'

// A small launch plan around today, so the today line always falls inside it.
const now = new Date()
const day = (n: number) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + n)

const tasks: GanttTask[] = [
  { id: 'research', name: 'Research', start: day(-9), end: day(-6), progress: 1 },
  {
    id: 'design',
    name: 'Design',
    start: day(-5),
    end: day(-1),
    progress: 1,
    dependsOn: ['research'],
    color: 'var(--chart-2)',
  },
  {
    id: 'build',
    name: 'Build',
    start: day(0),
    end: day(8),
    progress: 0.3,
    dependsOn: ['design'],
    color: 'var(--chart-3)',
  },
  {
    id: 'docs',
    name: 'Write the docs',
    start: day(3),
    end: day(10),
    progress: 0.1,
    dependsOn: ['design'],
    color: 'var(--chart-4)',
  },
  {
    id: 'launch',
    name: 'Launch',
    start: day(12),
    end: day(13),
    dependsOn: ['build', 'docs'],
    color: 'var(--chart-5)',
  },
]

export default function GanttChartDemo() {
  return <GanttChart tasks={tasks} className="w-full" />
}
