import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { HeatmapChart, heatmapPosition } from './heatmap-chart'
import { SunburstChart, sunburstLayout } from './sunburst-chart'
import { WaterfallChart, waterfallSteps } from './waterfall-chart'

// jsdom has no layout and recharts draws nothing at 0 by 0, so every box gets a size. Reduced
// motion turns the animations off and draws the final frame right away.
const realRect = HTMLElement.prototype.getBoundingClientRect
const realMatchMedia = window.matchMedia
beforeAll(() => {
  HTMLElement.prototype.getBoundingClientRect = () =>
    ({ x: 0, y: 0, top: 0, left: 0, right: 600, bottom: 280, width: 600, height: 280 }) as DOMRect
  window.matchMedia = ((query: string) => ({
    matches: query.includes('reduce'),
    addEventListener() {},
    removeEventListener() {},
  })) as unknown as typeof window.matchMedia
})
afterAll(() => {
  HTMLElement.prototype.getBoundingClientRect = realRect
  window.matchMedia = realMatchMedia
})

const text = (slot: string) => document.querySelector(`[data-slot=${slot}]`)?.textContent

describe('heatmapPosition', () => {
  it('runs 0 to 1 on a sequential scale', () => {
    expect(heatmapPosition(5, 0, 10)).toBe(0.5)
    expect(heatmapPosition(0, 0, 10)).toBe(0)
    expect(heatmapPosition(3, 3, 3)).toBe(1)
  })

  it('runs -1 to 1 around a midpoint, both sides on the larger distance', () => {
    expect(heatmapPosition(0, -5, 10, 0)).toBe(0)
    expect(heatmapPosition(10, -5, 10, 0)).toBe(1)
    expect(heatmapPosition(-5, -5, 10, 0)).toBe(-0.5)
  })
})

describe('HeatmapChart', () => {
  const data = [
    { day: 'Mon', am: 1, pm: 4 },
    { day: 'Tue', am: 9, pm: null },
  ]
  const columns = [
    { key: 'am', label: 'Morning' },
    { key: 'pm', label: 'Evening' },
  ]
  const cells = (container: HTMLElement) => [
    ...container.querySelectorAll<HTMLElement>('[data-slot=heatmap-chart-cell]'),
  ]

  it('draws a cell per value with a text alternative, and names the grid with the range', () => {
    const { container } = render(
      <HeatmapChart data={data} x="day" columns={columns} locale="en-US" showValues />,
    )
    const all = cells(container)
    expect(all).toHaveLength(4)
    expect(all.map((c) => c.getAttribute('aria-label'))).toEqual([
      'Mon, Morning: 1',
      'Mon, Evening: 4',
      'Tue, Morning: 9',
      'Tue, Evening: No data',
    ])
    expect(all[2]?.textContent).toBe('9')
    expect(screen.getByRole('grid').getAttribute('aria-label')).toBe(
      'Heatmap of 2 rows by 2 columns, from 1 to 9',
    )
    expect(screen.getAllByRole('columnheader').map((h) => h.textContent)).toEqual([
      'MorningMorning',
      'EveningEvening',
    ])
  })

  it('heads with the highest cell, then follows focus and the arrow keys', async () => {
    const { container } = render(<HeatmapChart data={data} x="day" columns={columns} />)
    expect(text('heatmap-chart-headline')).toBe('Highest · Tue · Morning9')
    const all = cells(container)
    expect(all.map((c) => c.tabIndex)).toEqual([0, -1, -1, -1])
    act(() => all[0]?.focus())
    await userEvent.keyboard('{ArrowRight}')
    expect(document.activeElement).toBe(all[1])
    expect(text('heatmap-chart-headline')).toBe('Mon · Evening4')
    await userEvent.keyboard('{ArrowDown}{Home}')
    expect(document.activeElement).toBe(all[2])
    await userEvent.keyboard('{ArrowDown}')
    expect(document.activeElement).toBe(all[2])
  })

  it('shows the midpoint in the legend of a diverging scale', () => {
    render(
      <HeatmapChart
        data={[{ r: 'A', a: -2, b: 6 }]}
        x="r"
        columns={[{ key: 'a' }, { key: 'b' }]}
        midpoint={0}
        locale="en-US"
      />,
    )
    expect(text('heatmap-chart-legend')).toBe('-606')
  })

  it('shows the empty state when no cell has a number', () => {
    render(<HeatmapChart data={[{ day: 'Mon' }]} x="day" columns={columns} empty="Nothing yet" />)
    expect(screen.getByText('Nothing yet')).toBeTruthy()
  })
})

describe('waterfallSteps', () => {
  it('keeps a running total from the start through changes and totals', () => {
    expect(
      waterfallSteps([
        { value: 100 },
        { value: 30 },
        { value: -50 },
        { value: null, total: true },
        { value: -100 },
        { value: 999, total: true },
      ]),
    ).toEqual([
      { kind: 'start', from: 0, to: 100 },
      { kind: 'up', from: 100, to: 130 },
      { kind: 'down', from: 130, to: 80 },
      { kind: 'total', from: 0, to: 80 },
      { kind: 'down', from: 80, to: -20 },
      { kind: 'total', from: 0, to: -20 },
    ])
  })
})

describe('WaterfallChart', () => {
  const data = [
    { step: 'Start', value: 100 },
    { step: 'Sales', value: 40 },
    { step: 'Costs', value: -60 },
    { step: 'End', total: true },
  ]
  const bars = (container: HTMLElement) => [
    ...container.querySelectorAll('[data-slot=waterfall-chart-bar]'),
  ]

  it('colors each bar by its kind, with a text alternative of change and running total', () => {
    const { container } = render(<WaterfallChart data={data} x="step" locale="en-US" />)
    const all = bars(container)
    expect(all.map((b) => b.getAttribute('data-kind'))).toEqual(['start', 'up', 'down', 'total'])
    expect(all.map((b) => b.querySelector('path')?.getAttribute('fill'))).toEqual([
      'var(--color-total)',
      'var(--color-up)',
      'var(--color-down)',
      'var(--color-total)',
    ])
    expect(all.map((b) => b.getAttribute('aria-label'))).toEqual([
      'Start: 100',
      'Sales: +40, running total 140',
      'Costs: -60, running total 80',
      'End: 80',
    ])
    expect(screen.getByRole('figure').getAttribute('aria-label')).toBe(
      'Waterfall chart of 4 steps, from 100 to 80',
    )
  })

  it('carries each running total to the next bar with a connector', () => {
    const { container } = render(<WaterfallChart data={data} x="step" />)
    const lines = [...container.querySelectorAll('[data-slot=waterfall-chart-connector]')]
    expect(lines).toHaveLength(3)
    // Start ends at 100 and Costs at 80, so the third line sits lower than the first.
    const y = lines.map((l) => Number(l.getAttribute('y1')))
    expect(y[2]).toBeGreaterThan(y[0] as number)
    expect(y[1]).toBeLessThan(y[0] as number)
  })

  it('reads out the last bar, then each change with the arrow keys', async () => {
    const { container } = render(<WaterfallChart data={data} x="step" locale="en-US" />)
    expect(text('waterfall-chart-headline')).toBe('EndRunning total80')
    act(() => container.querySelector<SVGElement>('.recharts-surface')?.focus())
    await userEvent.keyboard('{ArrowRight}{ArrowRight}{ArrowLeft}')
    expect(text('waterfall-chart-headline')).toBe('SalesChange+40Running total140')
  })

  it('shows the empty state when no row has a value', () => {
    render(<WaterfallChart data={[{ step: 'A' }]} x="step" empty="Nothing yet" />)
    expect(screen.getByText('Nothing yet')).toBeTruthy()
  })
})

describe('sunburstLayout', () => {
  it('splits each span by value and sums the parents', () => {
    const root = sunburstLayout(
      [
        {
          label: 'A',
          children: [
            { label: 'A1', value: 1 },
            { label: 'A2', value: 3 },
          ],
        },
        { label: 'B', value: 4, color: 'red' },
        { label: 'C', value: -2 },
      ],
      'All',
    )
    expect(root.value).toBe(8)
    expect(root.label).toBe('All')
    const [a, b, c] = root.children
    expect([a?.x0, a?.x1, b?.x0, b?.x1]).toEqual([0, 0.5, 0.5, 1])
    expect(c?.x1).toBe(c?.x0)
    expect(a?.children.map((n) => [n.id, n.depth, n.x0, n.x1])).toEqual([
      ['0/0', 2, 0, 0.125],
      ['0/1', 2, 0.125, 0.5],
    ])
    expect([a?.color, a?.children[0]?.color, b?.color]).toEqual([
      'var(--chart-1)',
      'var(--chart-1)',
      'red',
    ])
  })
})

describe('SunburstChart', () => {
  const data = [
    {
      label: 'Photos',
      children: [
        { label: '2026', value: 30 },
        { label: '2025', value: 10 },
      ],
    },
    { label: 'Apps', value: 60 },
  ]
  const arcs = (container: HTMLElement) => [
    ...container.querySelectorAll<SVGPathElement>('[data-slot=sunburst-chart-arc]'),
  ]

  it('draws an arc per node, branches as buttons, with value and share of the parent', () => {
    const { container } = render(<SunburstChart data={data} locale="en-US" />)
    const all = arcs(container)
    expect(all.map((a) => a.getAttribute('aria-label'))).toEqual([
      'Photos: 40, 40% of Total',
      '2026: 30, 75% of Photos',
      '2025: 10, 25% of Photos',
      'Apps: 60, 60% of Total',
    ])
    expect(all.map((a) => a.getAttribute('role'))).toEqual(['button', 'img', 'img', 'img'])
    expect(screen.getByRole('figure').getAttribute('aria-label')).toBe(
      'Sunburst of Photos: 40%, Apps: 60%',
    )
    expect(text('sunburst-chart-headline')).toBe('Total100')
  })

  it('reads out a focused arc', () => {
    const { container } = render(<SunburstChart data={data} locale="en-US" />)
    act(() => arcs(container)[1]?.focus())
    expect(text('sunburst-chart-headline')).toBe('Photos / 20263075% of Photos')
  })

  it('zooms into a branch and back out with the center button and the breadcrumb', async () => {
    const { container } = render(<SunburstChart data={data} locale="en-US" />)
    act(() => arcs(container)[0]?.focus())
    await userEvent.keyboard('{Enter}')
    expect(arcs(container).map((a) => a.getAttribute('aria-label'))).toEqual([
      '2026: 30, 75% of Photos',
      '2025: 10, 25% of Photos',
    ])
    expect(screen.getByRole('navigation').textContent).toBe('TotalPhotos')
    const back = screen.getByRole('button', { name: 'Back to Total' })
    expect(document.activeElement).toBe(back)
    fireEvent.click(back)
    expect(arcs(container)).toHaveLength(4)
    expect(document.activeElement).toBe(arcs(container)[0])
    fireEvent.click(arcs(container)[0] as SVGPathElement)
    fireEvent.click(screen.getByRole('button', { name: 'Total' }))
    expect(screen.queryByRole('button', { name: 'Back to Total' })).toBeNull()
  })

  it('shows the empty state when every value is zero', () => {
    render(<SunburstChart data={[{ label: 'A', value: 0 }]} empty="Nothing yet" />)
    expect(screen.getByText('Nothing yet')).toBeTruthy()
  })
})
