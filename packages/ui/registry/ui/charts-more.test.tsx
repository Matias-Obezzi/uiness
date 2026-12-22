import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { FunnelChart } from './funnel-chart'
import { RadarChart } from './radar-chart'
import { RadialBarChart } from './radial-bar-chart'
import { SankeyChart } from './sankey-chart'
import { TreemapChart } from './treemap-chart'

// jsdom has no layout and recharts draws nothing at 0 by 0, so every box gets a size. Reduced
// motion turns the recharts animations off and draws the final frame right away.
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

const tooltip = () => document.querySelector<HTMLElement>('[data-slot="chart-tooltip"]')

describe('SankeyChart', () => {
  const nodes = [
    { key: 'visit', label: 'Visit' },
    { key: 'signup', label: 'Signup' },
    { key: 'bounce', label: 'Bounce' },
    { key: 'paid', label: 'Paid' },
    { key: 'orphan', label: 'Orphan' },
  ]
  const links = [
    { source: 'visit', target: 'signup', value: 400 },
    { source: 'visit', target: 'bounce', value: 600 },
    { source: 'signup', target: 'paid', value: 120 },
    { source: 'visit', target: 'nowhere', value: 50 },
  ]
  const link = (name: string) => screen.getByRole('img', { name: new RegExp(`^${name}`) })

  it('draws the nodes and flows it can, tinted by the node a flow leaves', () => {
    const { container } = render(<SankeyChart nodes={nodes} links={links} locale="en-US" />)
    expect(container.querySelectorAll('[data-slot=sankey-chart-node]')).toHaveLength(4)
    expect(link('Visit to Signup').getAttribute('stroke')).toBe('var(--color-visit)')
    expect(link('Signup to Paid').getAttribute('stroke')).toBe('var(--color-signup)')
    expect(screen.getByRole('figure').getAttribute('aria-label')).toBe(
      'Sankey chart of the flows between Visit, Signup, Bounce, Paid',
    )
  })

  it('lights the whole path of a focused flow and dims the rest', () => {
    render(<SankeyChart nodes={nodes} links={links} locale="en-US" />)
    fireEvent.focus(link('Signup to Paid'))
    expect(link('Visit to Signup').getAttribute('stroke-opacity')).toBe('0.6')
    expect(link('Signup to Paid').getAttribute('stroke-opacity')).toBe('0.6')
    expect(link('Visit to Bounce').getAttribute('stroke-opacity')).toBe('0.08')
    expect(tooltip()?.textContent).toContain('Signup → Paid')
    expect(tooltip()?.textContent).toContain('120')
    fireEvent.blur(link('Signup to Paid'))
    expect(link('Visit to Bounce').getAttribute('stroke-opacity')).toBe('0.35')
    expect(tooltip()).toBeNull()
  })

  it('lights everything through a hovered node', () => {
    render(<SankeyChart nodes={nodes} links={links} locale="en-US" />)
    fireEvent.pointerEnter(screen.getByRole('img', { name: 'Bounce: 600' }))
    expect(link('Visit to Bounce').getAttribute('stroke-opacity')).toBe('0.6')
    expect(link('Visit to Signup').getAttribute('stroke-opacity')).toBe('0.08')
    expect(screen.getByRole('img', { name: 'Paid: 120' }).getAttribute('opacity')).toBe('0.35')
  })

  it('shows the empty state when there is no flow', () => {
    render(<SankeyChart nodes={nodes} links={[]} empty="No flows" />)
    expect(screen.getByText('No flows')).toBeTruthy()
  })
})

describe('RadarChart', () => {
  const data = [
    { skill: 'Speed', ana: 80, bo: 60 },
    { skill: 'Power', ana: 40, bo: 90 },
    { skill: 'Range', ana: 60, bo: 30 },
  ]
  const series = [
    { key: 'ana', label: 'Ana' },
    { key: 'bo', label: 'Bo' },
  ]
  const headline = () => document.querySelector('[data-slot=radar-chart-headline]')?.textContent

  it('draws a shape per series and heads it with each average', () => {
    const { container } = render(
      <RadarChart data={data} x="skill" series={series} locale="en-US" />,
    )
    expect(container.querySelectorAll('.recharts-radar-polygon')).toHaveLength(2)
    expect(headline()).toBe('Average6060')
    expect(screen.getByRole('figure').getAttribute('aria-label')).toBe(
      'Radar chart of Ana, Bo across Speed, Power, Range',
    )
  })

  it('reads each axis with the arrow keys, in the tooltip and the headline', async () => {
    const { container } = render(
      <RadarChart data={data} x="skill" series={series} locale="en-US" />,
    )
    act(() => container.querySelector<SVGElement>('.recharts-surface')?.focus())
    await userEvent.keyboard('{ArrowRight}{ArrowLeft}')
    expect(tooltip()?.textContent).toContain('Speed')
    expect(headline()).toBe('Speed8060')
  })

  it('hides a series from the legend', async () => {
    const { container } = render(<RadarChart data={data} x="skill" series={series} />)
    await userEvent.click(screen.getByRole('button', { name: 'Bo' }))
    expect(container.querySelectorAll('.recharts-radar-polygon')).toHaveLength(1)
    expect(headline()).toBe('Average60')
  })

  it('shows the empty state when there is no data', () => {
    render(<RadarChart data={[]} x="skill" series={series} />)
    expect(screen.getByText('No data')).toBeTruthy()
  })
})

describe('FunnelChart', () => {
  const data = [
    { key: 'visit', label: 'Visits', value: 1000 },
    { key: 'cart', label: 'Cart', value: 400 },
    { key: 'paid', label: 'Paid', value: 100 },
  ]

  it('narrows each bar and shows the percent between stages', () => {
    const { container } = render(<FunnelChart data={data} locale="en-US" />)
    const widths = [...container.querySelectorAll<HTMLElement>('[data-slot=funnel-chart-bar]')].map(
      (b) => b.style.width,
    )
    expect(widths).toEqual(['100%', '40%', '10%'])
    expect(screen.getAllByRole('listitem')).toHaveLength(3)
    expect(screen.getByText('40% of the previous stage')).toBeTruthy()
    expect(screen.getByText('25% of the previous stage')).toBeTruthy()
    expect(screen.getByText('1,000')).toBeTruthy()
  })

  it('shows the empty state when every value is zero', () => {
    render(<FunnelChart data={[{ key: 'a', value: 0 }]} empty="Nothing yet" />)
    expect(screen.getByText('Nothing yet')).toBeTruthy()
  })
})

describe('TreemapChart', () => {
  const data = [
    {
      label: 'Fruit',
      children: [
        { label: 'Apple', value: 300 },
        { label: 'Pear', value: 100 },
      ],
    },
    { label: 'Bread', value: 600 },
  ]

  it('draws a cell per leaf, children in their parent color', () => {
    const { container } = render(<TreemapChart data={data} locale="en-US" />)
    const cells = container.querySelectorAll('[data-slot=treemap-chart-cell] rect')
    expect(cells).toHaveLength(3)
    const fill = (name: string) =>
      screen
        .getByRole('img', { name: new RegExp(name) })
        .querySelector('rect')
        ?.getAttribute('fill')
    expect(fill('Apple')).toBe('var(--chart-1)')
    expect(fill('Pear')).toBe('var(--chart-1)')
    expect(fill('Bread')).toBe('var(--chart-2)')
    expect(screen.getByRole('figure').getAttribute('aria-label')).toBe(
      'Treemap of Fruit: 40%, Bread: 60%',
    )
  })

  it('shows value and share of a focused cell', () => {
    render(<TreemapChart data={data} locale="en-US" />)
    const apple = screen.getByRole('img', { name: 'Fruit, Apple: 300, 30%' })
    fireEvent.focus(apple)
    expect(tooltip()?.textContent).toContain('Fruit')
    expect(tooltip()?.textContent).toContain('300 · 30%')
    fireEvent.blur(apple)
    expect(tooltip()).toBeNull()
  })

  it('shows the empty state when every value is zero', () => {
    render(<TreemapChart data={[{ label: 'a', value: 0 }]} />)
    expect(screen.getByText('No data')).toBeTruthy()
  })
})

describe('RadialBarChart', () => {
  const data = [
    { key: 'move', label: 'Move', value: 80 },
    { key: 'exercise', label: 'Exercise', value: 40 },
    { key: 'stand', label: 'Stand', value: 60 },
  ]
  const sectors = (container: HTMLElement) =>
    [...container.querySelectorAll('.recharts-radial-bar-sectors path.recharts-sector')].map((s) =>
      s.getAttribute('fill'),
    )

  it('draws a ring per value, the first outermost, each named along its start', () => {
    const { container } = render(<RadialBarChart data={data} locale="en-US" />)
    expect(sectors(container)).toEqual([
      'var(--color-stand)',
      'var(--color-exercise)',
      'var(--color-move)',
    ])
    const names = [...container.querySelectorAll('[data-slot=radial-bar-chart-label]')].map(
      (t) => t.textContent,
    )
    expect(names).toEqual(['Stand', 'Exercise', 'Move'])
    expect(screen.getByRole('figure').getAttribute('aria-label')).toBe(
      'Radial bar chart, Move: 80, Exercise: 40, Stand: 60',
    )
  })

  it('dims the other rings while a legend entry is focused, and hides one on click', () => {
    const { container } = render(<RadialBarChart data={data} />)
    const exercise = screen.getByRole('button', { name: /Exercise/ })
    fireEvent.focus(exercise)
    const opacity = [...container.querySelectorAll('.recharts-radial-bar-sectors g[opacity]')].map(
      (g) => g.getAttribute('opacity'),
    )
    expect(opacity).toEqual(['0.35', '1', '0.35'])
    fireEvent.click(exercise)
    expect(exercise.getAttribute('aria-pressed')).toBe('false')
    expect(sectors(container)).toHaveLength(2)
  })

  it('shows the empty state when every value is zero', () => {
    render(<RadialBarChart data={[{ key: 'a', value: 0 }]} empty="Nothing yet" />)
    expect(screen.getByText('Nothing yet')).toBeTruthy()
  })
})
