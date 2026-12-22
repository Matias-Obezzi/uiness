import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Stats02 } from './stats-02'
import { Stats03 } from './stats-03'
import { Stats04 } from './stats-04'
import { Stats05 } from './stats-05'

/** What screen readers get from an odometer: the formatted value, once. */
const odometerText = (root: ParentNode) =>
  root.querySelector('[data-slot="odometer"] > .sr-only')?.textContent

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('Stats02', () => {
  it('renders a card per metric, with the first period selected', () => {
    render(<Stats02 />)
    const heading = screen.getByRole('heading', { level: 2 })
    expect(screen.getByRole('region', { name: heading.textContent ?? '' })).toBeTruthy()
    expect(screen.getAllByRole('group').map((g) => g.getAttribute('aria-labelledby'))).toHaveLength(
      5,
    )
    expect(screen.getByRole('radio', { name: '7 days' }).getAttribute('aria-checked')).toBe('true')
    expect(screen.getAllByText('vs the previous 7 days')).toHaveLength(5)
  })

  it('switches every figure and comparison to the picked period', () => {
    render(<Stats02 />)
    fireEvent.click(screen.getByRole('radio', { name: '12 months' }))
    expect(screen.getAllByText('vs the year before')).toHaveLength(5)
    expect(screen.getByText('$8.4M')).toBeTruthy()
  })

  it('hides the switch with a single period', () => {
    render(
      <Stats02
        periods={[{ value: 'q', label: 'Quarter' }]}
        metrics={[{ label: 'Signups', data: { q: { value: 900, delta: 0.1, trend: [1, 2, 3] } } }]}
      />,
    )
    expect(screen.queryByRole('radiogroup')).toBeNull()
    expect(screen.getByRole('group', { name: 'Signups' })).toBeTruthy()
  })
})

describe('Stats03', () => {
  it('keeps the live count climbing until it is paused', () => {
    vi.useFakeTimers()
    vi.spyOn(Math, 'random').mockReturnValue(0)
    const { container } = render(<Stats03 live={{ value: 1000, label: 'Requests' }} />)
    expect(odometerText(container)).toBe('1,000')
    act(() => vi.advanceTimersByTime(1600))
    expect(odometerText(container)).toBe('1,001')
    fireEvent.click(screen.getByRole('button', { name: 'Pause the live count' }))
    act(() => vi.advanceTimersByTime(5000))
    expect(odometerText(container)).toBe('1,001')
    expect(screen.getByRole('button', { name: 'Resume the live count' })).toBeTruthy()
  })

  it('starts paused under reduced motion and keeps the map out of the reading order', () => {
    vi.stubGlobal(
      'matchMedia',
      vi.fn(() => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
    )
    vi.useFakeTimers()
    const { container } = render(<Stats03 live={{ value: 50, label: 'Requests' }} />)
    act(() => vi.advanceTimersByTime(5000))
    expect(odometerText(container)).toBe('50')
    expect(screen.getByRole('button', { name: 'Resume the live count' })).toBeTruthy()
    expect(container.querySelector('[data-slot="dotted-map"]')?.getAttribute('aria-hidden')).toBe(
      'true',
    )
  })

  it('drops the live counter when it is null', () => {
    render(<Stats03 live={null} stats={[{ value: 3, label: 'Regions' }]} />)
    expect(screen.queryByRole('button')).toBeNull()
    expect(screen.getByText('Regions')).toBeTruthy()
  })
})

describe('Stats04', () => {
  it('tells the year as an ordered list of chapters', () => {
    render(<Stats04 />)
    expect(screen.getByRole('heading', { level: 2, name: 'The year in numbers' })).toBeTruthy()
    const items = within(screen.getByRole('list')).getAllByRole('listitem')
    expect(items).toHaveLength(4)
    expect(items[0]?.textContent).toContain('meetings planned')
    expect(items[0]?.textContent).toContain('2.4')
  })

  it('takes its chapters from props and hides the year when asked', () => {
    const { container } = render(
      <Stats04
        year={null}
        chapters={[{ value: 7, prefix: '$', label: 'raised', story: 'Seed.' }]}
      />,
    )
    expect(container.textContent).not.toContain('2026')
    expect(screen.getAllByRole('listitem')).toHaveLength(1)
    expect(screen.getByText('Seed.')).toBeTruthy()
  })
})

describe('Stats05', () => {
  it('answers the default inputs with the savings, return and payback', () => {
    const { container } = render(<Stats05 />)
    const output = container.querySelector('output') as HTMLElement
    // 25 people × 3 h × 48 weeks × $60, less 25 seats × $12 × 12 months.
    expect(odometerText(output)).toBe('$212,400')
    expect(screen.getAllByRole('term').map((t) => t.textContent)).toEqual([
      'Hours back a year',
      'Return on spend',
      'Days to pay back',
    ])
    const values = screen.getAllByRole('definition').map((d) => odometerText(d))
    expect(values).toEqual(['3,600', '60.0', '7'])
    expect(screen.getByRole('meter').getAttribute('aria-valuenow')).toBe('7.5')
    expect(screen.getByText(/\$12 per seat a month/)).toBeTruthy()
  })

  it('recomputes every figure as a slider moves with the keyboard', () => {
    const { container } = render(<Stats05 action={null} footnote={null} />)
    const team = screen.getByRole('slider', { name: 'Team size' })
    fireEvent.keyDown(team, { key: 'ArrowRight' })
    expect(team.getAttribute('aria-valuenow')).toBe('26')
    expect(odometerText(container.querySelector('output') as HTMLElement)).toBe('$220,896')
    const hours = screen.getByRole('slider', { name: 'Hours saved per person, each week' })
    fireEvent.keyDown(hours, { key: 'ArrowRight' })
    expect(screen.getByRole('meter').getAttribute('aria-valuenow')).toBe('8.75')
    expect(screen.queryByRole('link')).toBeNull()
  })
})
