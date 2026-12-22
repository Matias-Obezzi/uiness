import { fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { Process02 } from './process-02'
import { Process03 } from './process-03'
import { Process04 } from './process-04'
import { Process05 } from './process-05'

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
  vi.restoreAllMocks()
})

const steps = ['One', 'Two', 'Three'].map((title) => ({
  title,
  description: `${title} described.`,
}))

describe('Process02', () => {
  // Numbers 300px apart from the top of the path; the anchor line sits at 0.6 of 768px.
  const layout = () =>
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: HTMLElement,
    ) {
      const nodes = [...document.querySelectorAll('[data-slot=process-02-node]')]
      const index = nodes.indexOf(this)
      const top = index >= 0 ? index * 300 : 0
      return { top, bottom: top + 48, left: 0, right: 48, width: 48, height: 48 } as DOMRect
    })

  const reached = (container: HTMLElement) =>
    [...container.querySelectorAll('[data-slot=process-02-node]')].map((n) =>
      n.hasAttribute('data-reached'),
    )

  it('draws the path down to the anchor line and fills the numbers it reached', () => {
    layout()
    const { container } = render(<Process02 steps={steps} />)
    expect(within(screen.getByRole('list')).getAllByRole('listitem')).toHaveLength(3)
    // Line at 460.8px: past the numbers at 24 and 324, short of the one at 624.
    expect(reached(container)).toEqual([true, true, false])
    const fills = [...container.querySelectorAll<SVGPathElement>('[data-slot=process-02-fill]')]
    expect(fills).toHaveLength(2)
    expect(fills[0]?.getAttribute('d')).toBe('M 24 24 C 24 174 24 174 24 324')
    expect(fills[0]?.style.strokeDashoffset).toBe('0')
    expect(Number(fills[1]?.style.strokeDashoffset)).toBeCloseTo(1 - 136.8 / 300)
  })

  it('draws everything and drops the tip with reduced motion', () => {
    reduce = true
    layout()
    const { container } = render(<Process02 steps={steps} />)
    expect(reached(container)).toEqual([true, true, true])
    for (const fill of container.querySelectorAll<SVGPathElement>('[data-slot=process-02-fill]')) {
      expect(fill.style.strokeDashoffset).toBe('0')
    }
    expect(container.querySelector('[data-slot=process-02-tip]')).toBeNull()
  })
})

describe('Process03', () => {
  it('stacks one card per step with its points and visual', () => {
    render(
      <Process03
        title="Steps"
        steps={[
          { title: 'Upload', points: ['Fast', 'Safe'], visual: <p>Upload visual</p> },
          { title: 'Ship' },
        ]}
      />,
    )
    expect(screen.getByRole('region', { name: 'Steps' })).toBeTruthy()
    const cards = screen.getAllByRole('listitem')
    expect(cards.filter((c) => c.dataset.slot === 'stack-scroll-item')).toHaveLength(2)
    expect(screen.getByRole('heading', { level: 3, name: /^1\.\s*Upload$/ })).toBeTruthy()
    expect(screen.getByText('Safe')).toBeTruthy()
    expect(screen.getByText('Upload visual')).toBeTruthy()
  })
})

describe('Process04', () => {
  it('shows each screen in a phone, labelled, with a beam between neighbours', () => {
    const { container } = render(<Process04 />)
    expect(screen.getAllByRole('img')).toHaveLength(3)
    expect(screen.getByRole('img', { name: /sign-up form/ })).toBeTruthy()
    expect(container.querySelectorAll('[data-slot=animated-beam]')).toHaveLength(2)
    expect(
      screen.getByRole('heading', { level: 3, name: /^2\.\s*Tell us what you like$/ }),
    ).toBeTruthy()
  })
})

describe('Process05', () => {
  it('starts on the first stage and explains the one pointed at, focused or pressed', () => {
    const { container } = render(<Process05 />)
    const nodes = screen.getAllByRole('button')
    expect(nodes).toHaveLength(4)
    expect(nodes[0]?.getAttribute('aria-pressed')).toBe('true')
    const panel = container.querySelector('[data-slot=process-05-panel]') as HTMLElement
    expect(within(panel).getByRole('heading').textContent).toBe('Collect')

    fireEvent.pointerEnter(nodes[2] as HTMLElement)
    expect(nodes[2]?.getAttribute('aria-pressed')).toBe('true')
    expect(nodes[0]?.getAttribute('data-state')).toBe('done')
    expect(within(panel).getByText('Stage 3 of 4')).toBeTruthy()
    expect(within(panel).getByText(/"campaign": "winter-26"/)).toBeTruthy()

    fireEvent.focus(nodes[1] as HTMLElement)
    expect(within(panel).getByRole('heading').textContent).toBe('Validate')
    fireEvent.click(nodes[3] as HTMLElement)
    expect(within(panel).getByRole('heading').textContent).toBe('Deliver')
    expect(nodes[3]?.getAttribute('aria-controls')).toBe(panel.id)
  })

  it('lights the beams up to the picked stage', () => {
    const { container } = render(<Process05 defaultStage={2} />)
    const beams = [...container.querySelectorAll<SVGElement>('[data-slot=animated-beam]')]
    expect(beams.map((b) => b.style.color)).toEqual([
      'var(--primary)',
      'var(--primary)',
      'var(--muted-foreground)',
    ])
  })
})
