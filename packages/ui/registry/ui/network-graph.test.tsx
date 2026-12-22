import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { forceLayout, NetworkGraph, nodeRadii } from './network-graph'

// Reduced motion draws the settled layout right away.
const realMatchMedia = window.matchMedia
beforeAll(() => {
  window.matchMedia = ((query: string) => ({
    matches: query.includes('reduce'),
    addEventListener() {},
    removeEventListener() {},
  })) as unknown as typeof window.matchMedia
})
afterAll(() => {
  window.matchMedia = realMatchMedia
})

const nodes = [
  { id: 'ana', label: 'Ana', value: 40, group: 'Design' },
  { id: 'ben', label: 'Ben', value: 10, group: 'Code' },
  { id: 'cy', label: 'Cy', value: 10, group: 'Code' },
  { id: 'dee', label: 'Dee' },
]
const links = [
  { source: 'ana', target: 'ben' },
  { source: 'ana', target: 'cy' },
  { source: 'ana', target: 'ghost' },
]

const circle = (el: Element | undefined) => {
  const c = el?.querySelector('circle')
  return { x: Number(c?.getAttribute('cx')), y: Number(c?.getAttribute('cy')) }
}

describe('forceLayout', () => {
  it('settles the same way every run, linked nodes closer than unlinked ones', () => {
    const radii = [10, 10, 10, 10, 10, 10]
    const edges: [number, number][] = [
      [0, 1],
      [1, 2],
      [3, 4],
    ]
    const a = forceLayout(radii, edges).end
    expect(forceLayout(radii, edges).end).toEqual(a)
    const d = (i: number, j: number) =>
      Math.hypot((a[i]?.x ?? 0) - (a[j]?.x ?? 0), (a[i]?.y ?? 0) - (a[j]?.y ?? 0))
    expect(a.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y))).toBe(true)
    expect(d(0, 1)).toBeLessThan(d(0, 5))
    expect(d(3, 4)).toBeLessThan(d(3, 5))
    // Nothing overlaps: every pair sits at least a node apart.
    for (let i = 0; i < a.length; i++)
      for (let j = i + 1; j < a.length; j++) expect(d(i, j)).toBeGreaterThan(20)
  })
})

describe('nodeRadii', () => {
  it('grows area with value, from 6 to 18, and gives nodes without one a middle size', () => {
    expect(nodeRadii([{ value: 100 }, { value: 25 }, { value: 0 }, {}])).toEqual([18, 12, 6, 10])
  })
})

describe('NetworkGraph', () => {
  it('names the canvas and reads each node out with its value and neighbors', () => {
    const { container } = render(<NetworkGraph nodes={nodes} links={links} locale="en-US" />)
    expect(screen.getByRole('group', { name: 'Network of 4 nodes and 2 links' })).toBeTruthy()
    expect(
      [...container.querySelectorAll('[data-slot=network-graph-node]')].map((n) =>
        n.getAttribute('aria-label'),
      ),
    ).toEqual([
      'Ana: 40, linked to Ben, Cy',
      'Ben: 10, linked to Ana',
      'Cy: 10, linked to Ana',
      'Dee, no links',
    ])
    expect(container.querySelectorAll('[data-slot=network-graph-link]')).toHaveLength(2)
    expect(screen.getByText('Design')).toBeTruthy()
  })

  it('highlights a focused node and its neighbors, and moves it with the arrow keys', async () => {
    const { container } = render(<NetworkGraph nodes={nodes} links={links} locale="en-US" />)
    const all = () => [...container.querySelectorAll('[data-slot=network-graph-node]')]
    const before = circle(all()[1])
    act(() => (all()[1] as SVGGElement).focus())
    expect(all().map((n) => n.getAttribute('opacity'))).toEqual(['1', '1', '0.3', '0.3'])
    await userEvent.keyboard('{ArrowRight}{ArrowDown}')
    expect(circle(all()[1])).toEqual({ x: before.x + 10, y: before.y + 10 })
  })

  it('drags a node with the pointer', () => {
    const { container } = render(<NetworkGraph nodes={nodes} links={links} locale="en-US" />)
    const node = () => container.querySelectorAll('[data-slot=network-graph-node]')[0] as Element
    const before = circle(node())
    fireEvent.pointerDown(node(), { button: 0, clientX: 100, clientY: 100, pointerId: 1 })
    fireEvent.pointerMove(node(), { clientX: 130, clientY: 120, pointerId: 1 })
    fireEvent.pointerUp(node(), { pointerId: 1 })
    const after = circle(node())
    // The canvas zoom scales the pointer move; the node moves the same way, by the same ratio.
    expect(after.x - before.x).toBeGreaterThan(0)
    expect((after.y - before.y) / (after.x - before.x)).toBeCloseTo(20 / 30)
  })

  it('shows the empty state without nodes', () => {
    render(<NetworkGraph nodes={[]} links={[]} empty="Nothing yet" />)
    expect(screen.getByText('Nothing yet')).toBeTruthy()
  })
})
