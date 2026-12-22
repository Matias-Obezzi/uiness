import { act, render, screen, within } from '@testing-library/react'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { Features03 } from './features-03'
import { Logos02 } from './logos-02'

let reduce = false
beforeAll(() => {
  window.matchMedia = ((query: string) => ({
    matches: reduce && query.includes('reduce'),
    media: query,
    onchange: null,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
    dispatchEvent: () => false,
  })) as typeof window.matchMedia
})

afterEach(() => {
  reduce = false
  vi.useRealTimers()
})

/** The section a heading labels, found by the heading's own text. */
function regionOf(level: number) {
  const heading = screen.getByRole('heading', { level })
  return screen.getByRole('region', { name: heading.textContent ?? '' })
}

const searchText = (container: HTMLElement) =>
  container.querySelector('[data-slot=features-03-demo] .truncate')?.textContent

describe('Features03', () => {
  it('renders six tiles whose demos are hidden from assistive technology', () => {
    const { container } = render(<Features03 />)
    expect(within(regionOf(2)).getAllByRole('heading', { level: 3 })).toHaveLength(6)
    const demos = container.querySelectorAll('[data-slot=features-03-demo]')
    expect(demos).toHaveLength(6)
    for (const demo of demos) expect(demo.getAttribute('aria-hidden')).toBe('true')
    expect(container.querySelectorAll('[data-slot=spotlight-card]')).toHaveLength(6)
  })

  it('types the search query while on screen', () => {
    vi.useFakeTimers()
    const { container } = render(
      <Features03 features={[{ title: 'S', description: 'S.', demo: 'search' }]} />,
    )
    expect(searchText(container)).toBe('')
    act(() => vi.advanceTimersByTime(110 * 4))
    expect(searchText(container)).toBe('invo')
  })

  it('stands at the end state with reduced motion', () => {
    reduce = true
    vi.useFakeTimers()
    const { container } = render(
      <Features03
        features={[
          { title: 'S', description: 'S.', demo: 'search' },
          { title: 'K', description: 'K.', demo: 'shortcut' },
        ]}
      />,
    )
    expect(searchText(container)).toBe('invoices from march')
    act(() => vi.advanceTimersByTime(5000))
    expect(searchText(container)).toBe('invoices from march')
    expect(container.querySelector('.animate-pulse')).toBeNull()
    expect(screen.getByText('New project')).toBeTruthy()
  })

  it('renders the tiles it is given, sized as asked', () => {
    const { container } = render(
      <Features03
        eyebrow={null}
        title="Bento"
        features={[
          { title: 'Alpha', description: 'A.', demo: 'chart', size: 'wide' },
          { title: 'Beta', description: 'B.', demo: 'map', size: 'tall' },
        ]}
      />,
    )
    expect(screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual([
      'Alpha',
      'Beta',
    ])
    const tiles = container.querySelectorAll('[data-slot=spotlight-card]')
    expect(tiles[0]?.className).toContain('@xl:col-span-2')
    expect(tiles[1]?.className).toContain('@3xl:row-span-2')
  })
})

const wallNames = (container: HTMLElement) =>
  [...container.querySelectorAll('[data-slot=logos-02-wall] > div')].map(
    (cell) => cell.lastElementChild?.textContent,
  )

describe('Logos02', () => {
  it('renders the caption, the full list for screen readers and eight cells', () => {
    const { container } = render(<Logos02 />)
    expect(regionOf(2).textContent).toContain('Trusted by 4,000+ teams')
    expect(within(regionOf(2)).getAllByRole('listitem')).toHaveLength(16)
    expect(container.querySelector('[data-slot=logos-02-wall]')?.getAttribute('aria-hidden')).toBe(
      'true',
    )
    expect(wallNames(container)).toHaveLength(8)
  })

  it('swaps one cell at a time, in a scattered order, to logos not on the wall', () => {
    vi.useFakeTimers()
    const { container } = render(<Logos02 />)
    const first = wallNames(container)
    act(() => vi.advanceTimersByTime(1400))
    const second = wallNames(container)
    expect(second.filter((name, i) => name !== first[i])).toHaveLength(1)
    expect(second[0]).not.toBe(first[0])
    act(() => vi.advanceTimersByTime(1400))
    const third = wallNames(container)
    // The next swap skips the neighbour.
    expect(third[1]).toBe(second[1])
    expect(third[3]).not.toBe(second[3])
    expect(new Set(third).size).toBe(8)
  })

  it('stands still with reduced motion or with eight logos or fewer', () => {
    reduce = true
    vi.useFakeTimers()
    const { container, unmount } = render(<Logos02 />)
    const first = wallNames(container)
    act(() => vi.advanceTimersByTime(10_000))
    expect(wallNames(container)).toEqual(first)
    unmount()

    reduce = false
    const few = render(<Logos02 logos={[{ name: 'One' }, { name: 'Two', mark: 'T' }]} />)
    act(() => vi.advanceTimersByTime(10_000))
    expect(wallNames(few.container)).toEqual(['One', 'TTwo'])
  })
})
