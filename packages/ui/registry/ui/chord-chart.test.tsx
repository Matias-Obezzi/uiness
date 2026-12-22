import { act, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ChordChart, chordLayout } from './chord-chart'

const groups = [
  { key: 'a', label: 'North' },
  { key: 'b', label: 'South' },
  { key: 'c', label: 'East' },
]
const links = [
  { source: 'a', target: 'b', value: 30 },
  { source: 'b', target: 'a', value: 10 },
  { source: 'c', target: 'a', value: 20 },
  { source: 'a', target: 'a', value: 99 },
]

const text = (slot: string) => document.querySelector(`[data-slot=${slot}]`)?.textContent

describe('chordLayout', () => {
  it('sizes each group by what it sends and receives, and drops loops', () => {
    const { groups: g, ribbons } = chordLayout(['a', 'b', 'c'], links)
    expect(ribbons).toHaveLength(3)
    expect(g.map((x) => [x.sent, x.received])).toEqual([
      [30, 30],
      [10, 30],
      [20, 0],
    ])
    const span = (i: number) => (g[i]?.a1 ?? 0) - (g[i]?.a0 ?? 0)
    expect(span(0) / span(2)).toBeCloseTo(3)
  })

  it('keeps every ribbon end inside its group, sent before received', () => {
    const { groups: g, ribbons } = chordLayout(['a', 'b', 'c'], links)
    for (const r of ribbons) {
      const s = g[r.source]
      const t = g[r.target]
      expect(r.s0).toBeGreaterThanOrEqual((s?.a0 ?? 0) - 1e-9)
      expect(r.s1).toBeLessThanOrEqual((s?.a1 ?? 0) + 1e-9)
      expect(r.t0).toBeGreaterThanOrEqual((t?.a0 ?? 0) - 1e-9)
      expect(r.t1).toBeLessThanOrEqual((t?.a1 ?? 0) + 1e-9)
    }
    const aSends = ribbons.find((r) => r.source === 0)
    const aReceives = ribbons.filter((r) => r.target === 0)
    for (const r of aReceives) expect(r.t0).toBeGreaterThanOrEqual((aSends?.s1 ?? 0) - 1e-9)
  })
})

describe('ChordChart', () => {
  it('names groups and flows in words, and reads out the largest flow', () => {
    const { container } = render(<ChordChart groups={groups} links={links} locale="en-US" />)
    expect(
      [...container.querySelectorAll('[data-slot=chord-chart-group]')].map((g) =>
        g.getAttribute('aria-label'),
      ),
    ).toEqual([
      'North: Sends 30, receives 30',
      'South: Sends 10, receives 30',
      'East: Sends 20, receives 0',
    ])
    expect(
      [...container.querySelectorAll('[data-slot=chord-chart-ribbon]')].map((r) =>
        r.getAttribute('aria-label'),
      ),
    ).toEqual(['North to South: 30', 'South to North: 10', 'East to North: 20'])
    expect(screen.getByRole('figure').getAttribute('aria-label')).toBe(
      'Chord chart of the flows between North, South, East',
    )
    expect(text('chord-chart-headline')).toBe('Largest flow · North → South30')
  })

  it('fades what a focused group has no part in, and reads out a focused flow', () => {
    const { container } = render(<ChordChart groups={groups} links={links} locale="en-US" />)
    const groupEls = container.querySelectorAll<SVGGElement>('[data-slot=chord-chart-group]')
    const ribbons = container.querySelectorAll<SVGPathElement>('[data-slot=chord-chart-ribbon]')
    act(() => groupEls[2]?.focus())
    expect(text('chord-chart-headline')).toBe('EastSends 20, receives 0')
    expect(groupEls[1]?.getAttribute('opacity')).toBe('0.35')
    expect(ribbons[0]?.getAttribute('fill-opacity')).toBe('0.08')
    expect(ribbons[2]?.getAttribute('fill-opacity')).toBe('0.8')
    act(() => ribbons[1]?.focus())
    expect(text('chord-chart-headline')).toBe('South → North10')
  })

  it('shows the empty state without flows', () => {
    render(<ChordChart groups={groups} links={[]} empty="Nothing yet" />)
    expect(screen.getByText('Nothing yet')).toBeTruthy()
  })
})
