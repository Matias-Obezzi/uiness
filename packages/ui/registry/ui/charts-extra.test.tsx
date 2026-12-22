import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { AreaChart } from './area-chart'
import { CandlestickChart } from './candlestick-chart'
import { linearFit, ScatterChart } from './scatter-chart'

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

const text = (slot: string) => document.querySelector(`[data-slot=${slot}]`)?.textContent

async function arrows(container: HTMLElement, keys: string) {
  act(() => container.querySelector<SVGElement>('.recharts-surface')?.focus())
  await userEvent.keyboard(keys)
}

describe('AreaChart', () => {
  const data = [
    { month: 'Jan', web: 10, app: 30 },
    { month: 'Feb', web: 20, app: 20 },
    { month: 'Mar', web: 40, app: 10 },
  ]
  const series = [
    { key: 'web', label: 'Web' },
    { key: 'app', label: 'App' },
  ]

  it('fills each series with its gradient and heads it with the last point', () => {
    const { container } = render(<AreaChart data={data} x="month" series={series} />)
    const fills = [...container.querySelectorAll('.recharts-area-area')].map((a) =>
      a.getAttribute('fill'),
    )
    expect(fills).toHaveLength(2)
    expect(fills[0]).toMatch(/^url\(#area-chart.+-web\)$/)
    expect(container.querySelectorAll('linearGradient')).toHaveLength(2)
    expect(text('area-chart-headline')).toBe('Mar4010')
    expect(screen.getByRole('figure').getAttribute('aria-label')).toBe(
      'Area chart of Web, App, 3 points, from Jan to Mar',
    )
  })

  it('reads each point with the arrow keys, in the tooltip and the headline', async () => {
    const { container } = render(<AreaChart data={data} x="month" series={series} />)
    await arrows(container, '{ArrowRight}{ArrowLeft}')
    expect(text('chart-tooltip')).toContain('Jan')
    expect(text('area-chart-headline')).toBe('Jan1030')
  })

  it('stacks the series as shares of 100%', () => {
    const { container } = render(<AreaChart data={data} x="month" series={series} percent />)
    const ticks = [...container.querySelectorAll('text.recharts-cartesian-axis-tick-value')]
    expect(ticks.map((t) => t.textContent)).toEqual(
      expect.arrayContaining(['0%', '25%', '50%', '75%', '100%']),
    )
  })

  it('hides a series from the legend and shows the empty state', async () => {
    const { container, unmount } = render(<AreaChart data={data} x="month" series={series} />)
    await userEvent.click(screen.getByRole('button', { name: 'App' }))
    expect(container.querySelectorAll('.recharts-area-area')).toHaveLength(1)
    expect(text('area-chart-headline')).toBe('Mar40')
    unmount()
    render(<AreaChart data={[]} x="month" series={series} />)
    expect(screen.getByText('No data')).toBeTruthy()
  })
})

describe('linearFit', () => {
  it('finds the least squares line', () => {
    const fit = linearFit([
      { x: 1, y: 2 },
      { x: 2, y: 4.1 },
      { x: 3, y: 5.9 },
      { x: 4, y: 8 },
    ])
    expect(fit?.slope).toBeCloseTo(1.98, 5)
    expect(fit?.intercept).toBeCloseTo(0.05, 5)
    expect(linearFit([{ x: 1, y: 1 }])).toBeNull()
    expect(
      linearFit([
        { x: 2, y: 1 },
        { x: 2, y: 5 },
      ]),
    ).toBeNull()
  })
})

describe('ScatterChart', () => {
  const data = [
    { h: 150, ana: 50, size: 2 },
    { h: 160, ana: 58, size: 4 },
    { h: 170, bo: 70, size: 1 },
    { h: 180, ana: 74, size: 3 },
  ]
  const series = [
    { key: 'ana', label: 'Ana' },
    { key: 'bo', label: 'Bo' },
  ]
  const figure = () => screen.getByRole('figure')

  it('draws a point per value and names the chart with its trends', () => {
    const { container } = render(
      <ScatterChart data={data} x="h" series={series} trend locale="en-US" />,
    )
    expect(container.querySelectorAll('.recharts-scatter-symbol')).toHaveLength(4)
    expect(text('scatter-chart-headline')).toBe('Points4')
    expect(figure().getAttribute('aria-label')).toBe(
      'Scatter chart of Ana, Bo, 4 points. Ana trend slope 0.8',
    )
    expect(
      container.querySelectorAll('.recharts-reference-line line[stroke-dasharray]'),
    ).toHaveLength(1)
  })

  it('walks the points left to right with the arrow keys', async () => {
    render(
      <ScatterChart data={data} x="h" series={series} z="size" zLabel="Size" xLabel="Height" />,
    )
    act(() => figure().focus())
    await userEvent.keyboard('{ArrowRight}{ArrowRight}')
    expect(text('scatter-chart-headline')).toBe('Height160Ana58Size4')
    await userEvent.keyboard('{ArrowRight}')
    expect(text('scatter-chart-headline')).toBe('Height170Bo70Size1')
    await userEvent.keyboard('{Home}')
    expect(text('scatter-chart-headline')).toBe('Height150Ana50Size2')
    await userEvent.keyboard('{Escape}')
    expect(text('scatter-chart-headline')).toBe('Points4')
  })

  it('reads out a hovered point', () => {
    const { container } = render(<ScatterChart data={data} x="h" series={series} />)
    const symbol = container.querySelector('.recharts-scatter-symbol')
    if (!symbol) throw new Error('no point')
    fireEvent.mouseEnter(symbol)
    expect(text('scatter-chart-headline')).toBe('h150Ana50')
  })

  it('shows the empty state when no row has both values', () => {
    render(<ScatterChart data={[{ h: 'x', ana: 1 }]} x="h" series={series} />)
    expect(screen.getByText('No data')).toBeTruthy()
  })
})

describe('CandlestickChart', () => {
  const data = [
    { day: 'Mon', open: 10, high: 14, low: 9, close: 13, volume: 1200 },
    { day: 'Tue', open: 13, high: 13.5, low: 11, close: 11.5, volume: 800 },
    { day: 'Wed', open: 11.5, high: 15, low: 11, close: 14, volume: 1500 },
  ]
  const candles = (container: HTMLElement) => [
    ...container.querySelectorAll('[data-slot=candlestick-chart-candle]'),
  ]

  it('draws a candle per row, green up and red down, each with a text alternative', () => {
    const { container } = render(<CandlestickChart data={data} x="day" locale="en-US" />)
    const all = candles(container)
    expect(all).toHaveLength(3)
    expect(all.map((c) => c.querySelector('rect')?.getAttribute('fill'))).toEqual([
      'var(--color-up)',
      'var(--color-down)',
      'var(--color-up)',
    ])
    expect(all[1]?.getAttribute('aria-label')).toBe(
      'Tue: down, open 13, high 13.5, low 11, close 11.5, volume 800',
    )
    expect(screen.getByRole('figure').getAttribute('aria-label')).toBe(
      'Candlestick chart of 3 candles from Mon to Wed, opening at 10 and closing at 14',
    )
    expect(container.querySelectorAll('.recharts-bar-rectangle path')).toHaveLength(3)
  })

  it('puts the body between open and close along the wick', () => {
    const { container } = render(<CandlestickChart data={data} x="day" showVolume={false} />)
    const first = candles(container)[0]
    const wick = first?.querySelector('line')
    const body = first?.querySelector('rect')
    const y1 = Number(wick?.getAttribute('y1'))
    const y2 = Number(wick?.getAttribute('y2'))
    const top = Number(body?.getAttribute('y'))
    const size = Number(body?.getAttribute('height'))
    // High 14, low 9: the body runs from close 13 (1/5 down) to open 10 (4/5 down).
    expect((top - y1) / (y2 - y1)).toBeCloseTo(0.2, 5)
    expect((top + size - y1) / (y2 - y1)).toBeCloseTo(0.8, 5)
  })

  it('reads out the last candle, then each one with the arrow keys', async () => {
    const { container } = render(<CandlestickChart data={data} x="day" locale="en-US" />)
    expect(text('candlestick-chart-headline')).toBe('WedOpen11.5High15Low11Close14Volume1.5K')
    await arrows(container, '{ArrowRight}{ArrowLeft}')
    expect(text('candlestick-chart-headline')).toBe('MonOpen10High14Low9Close13Volume1.2K')
  })

  it('shows the empty state when no row is a whole candle', () => {
    render(<CandlestickChart data={[{ day: 'Mon', open: 1 }]} x="day" empty="Nothing yet" />)
    expect(screen.getByText('Nothing yet')).toBeTruthy()
  })
})
