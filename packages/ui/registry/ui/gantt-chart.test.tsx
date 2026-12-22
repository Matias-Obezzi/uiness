import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { GanttChart, type GanttTask } from './gantt-chart'

const tasks: GanttTask[] = [
  {
    id: 'plan',
    name: 'Plan',
    start: new Date(2026, 11, 1),
    end: new Date(2026, 11, 3),
    progress: 1,
  },
  {
    id: 'build',
    name: 'Build',
    start: new Date(2026, 11, 4),
    end: new Date(2026, 11, 10),
    progress: 0.4,
    dependsOn: ['plan'],
  },
  // Starts the day Build ends, so its arrow has to go round.
  {
    id: 'ship',
    name: 'Ship',
    start: new Date(2026, 11, 10),
    end: new Date(2026, 11, 11),
    dependsOn: ['build', 'missing'],
  },
  {
    id: 'qa',
    name: 'QA',
    start: new Date(2026, 11, 14),
    end: new Date(2026, 11, 14),
    dependsOn: ['ship'],
  },
]

const base = { tasks, locale: 'en-US', today: new Date(2026, 11, 5, 12) } as const

describe('GanttChart', () => {
  it('gives screen readers a table of each task with its dates', () => {
    render(<GanttChart {...base} />)
    const region = screen.getByRole('region', { name: 'Schedule' })
    expect(region.tabIndex).toBe(0)
    const table = within(region).getByRole('table', { name: 'Schedule' })
    const rows = within(table)
      .getAllByRole('row')
      .map((r) => r.textContent)
    expect(rows).toEqual([
      'TaskStartEndProgressDepends on',
      'PlanDec 1, 2026Dec 3, 2026100%',
      'BuildDec 4, 2026Dec 10, 202640%Plan',
      'ShipDec 10, 2026Dec 11, 2026Build',
      'QADec 14, 2026Dec 14, 2026Ship',
    ])
  })

  it('places the bars by day with their progress, the end day included', () => {
    const { container } = render(<GanttChart {...base} />)
    const bars = [...container.querySelectorAll<HTMLElement>('[data-slot=gantt-chart-bar]')]
    // The timeline starts a day before the first task, at 32px a day.
    expect(bars.map((b) => [b.style.left, b.style.width])).toEqual([
      ['34px', '92px'],
      ['130px', '220px'],
      ['322px', '60px'],
      ['450px', '28px'],
    ])
    expect((bars[1]?.firstElementChild as HTMLElement | null)?.style.width).toBe('40%')
    expect(bars[2]?.firstElementChild).toBeNull()
  })

  it('draws an elbow arrow per known dependency and a line on today', () => {
    const { container } = render(<GanttChart {...base} />)
    const arrows = container.querySelectorAll('[data-slot=gantt-chart-arrows] > g')
    const d = [...arrows].map((a) => a.querySelector('path')?.getAttribute('d'))
    expect(d).toEqual([
      // Plan ends at 126px and Build starts at 130px: no room to turn, so it drops onto Build.
      'M126 20H138V48',
      // Ship starts before Build ends: round between the rows.
      'M350 60H358V80H314V100H322',
      // Room before QA: a plain elbow into its left end.
      'M382 100H390V140H450',
    ])
    const line = container.querySelector('[data-slot=gantt-chart-today]')
    expect(line?.getAttribute('x1')).toBe(String(5.5 * 32))
  })

  it('leaves out the today line when today is off the timeline', () => {
    const { container } = render(<GanttChart {...base} today={new Date(2027, 5, 1)} />)
    expect(container.querySelector('[data-slot=gantt-chart-today]')).toBeNull()
  })
})
