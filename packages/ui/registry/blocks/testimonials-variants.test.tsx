import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { Testimonials04 } from './testimonials-04'
import { Testimonials05 } from './testimonials-05'

let reduce = false
/** Every animation started, so a test can finish one and see the rotation move on. */
let runs: { el: Element; finish: () => void; paused: boolean; cancelled: boolean }[] = []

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

beforeEach(() => {
  runs = []
  Element.prototype.animate = function (this: Element) {
    const run = {
      el: this,
      paused: false,
      cancelled: false,
      onfinish: null as null | (() => void),
      finish: () => run.onfinish?.(),
      pause: () => {
        run.paused = true
      },
      play: () => {
        run.paused = false
      },
      cancel: () => {
        run.cancelled = true
      },
    }
    runs.push(run)
    return run as unknown as Animation
  }
})

afterEach(() => {
  reduce = false
})

/** The ring runs, not the word animations. */
const rings = () => runs.filter((r) => r.el.tagName === 'circle' && !r.cancelled)
const quote = () => screen.getByRole('tabpanel').querySelector('blockquote')?.textContent

describe('Testimonials04', () => {
  it('shows one quote over a strip of named faces', () => {
    render(<Testimonials04 />)
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('What our customers say')
    expect(screen.getAllByRole('tab')).toHaveLength(5)
    expect(screen.getByRole('tab', { selected: true }).getAttribute('aria-label')).toBe(
      'Maya Lindqvist',
    )
    expect(quote()).toContain('three internal tools')
  })

  it('rotates when the ring fills, words rising in, and stops once a face is picked', async () => {
    const user = userEvent.setup()
    render(<Testimonials04 />)
    expect(rings()).toHaveLength(1)
    act(() => rings()[0]?.finish())
    expect(quote()).toContain('defaults are better')
    expect(runs.some((r) => r.el.hasAttribute('data-word'))).toBe(true)

    await user.click(screen.getByRole('tab', { name: 'Aiko Tanaka' }))
    expect(quote()).toContain('feels fast')
    expect(rings()).toHaveLength(0)
    expect(within(screen.getByRole('tabpanel')).getByText('Founder, Kumo Studio')).toBeTruthy()
  })

  it('pauses while focus is inside', async () => {
    const user = userEvent.setup()
    render(<Testimonials04 />)
    await user.tab()
    expect(rings()[0]?.paused).toBe(true)
  })

  it('stands still with reduced motion, words and all', async () => {
    reduce = true
    const user = userEvent.setup()
    render(<Testimonials04 />)
    await user.click(screen.getByRole('tab', { name: 'Jonas Becker' }))
    expect(quote()).toContain('on a Sunday')
    expect(runs).toHaveLength(0)
  })
})

describe('Testimonials05', () => {
  it('renders a card per story with its metric, quote and link', () => {
    render(<Testimonials05 />)
    expect(screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual([
      'Ridgeline',
      'HEXA',
      'Fieldwork',
      'orbital',
      'Quill&Co',
    ])
    expect(screen.getAllByRole('article')).toHaveLength(5)
    expect(screen.getByRole('link', { name: /Read the story.*HEXA/ })).toBeTruthy()
    expect(screen.getByText('time spent in meetings')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Next' })).toBeTruthy()
  })

  it('leaves the link out when a story has no href', () => {
    render(
      <Testimonials05
        stories={[
          {
            company: 'Solo',
            image: { src: '/a.png', alt: 'A' },
            metric: { value: 2, suffix: '×', label: 'faster' },
            quote: 'Good.',
            name: 'Ana',
          },
        ]}
      />,
    )
    expect(screen.queryByRole('link')).toBeNull()
    expect(screen.getByText('faster')).toBeTruthy()
  })
})
