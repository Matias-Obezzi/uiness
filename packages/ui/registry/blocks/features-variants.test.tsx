import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { Features04 } from './features-04'
import { Features05 } from './features-05'

let reduce = false
/** Every animation started, so a test can finish one and see the tour move on. */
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

const live = () => runs.filter((r) => !r.cancelled)
const selected = () => screen.getByRole('tab', { selected: true }).textContent

describe('Features04', () => {
  it('renders a tab per feature and one visible panel with its shot', () => {
    render(<Features04 />)
    expect(screen.getAllByRole('tab')).toHaveLength(4)
    expect(selected()).toContain('Plan the week')
    // Every panel stays mounted for the cross-fade; CSS hides the inactive ones.
    const panels = screen.getAllByRole('tabpanel', { hidden: true })
    expect(panels).toHaveLength(4)
    const shown = panels.find((p) => p.dataset.state === 'active') as HTMLElement
    expect(within(shown).getByRole('img').getAttribute('alt')).toContain('weekly board')
    expect(shown.className).toContain('data-[state=inactive]:invisible')
  })

  it('moves on when the bar finishes, pauses under the pointer, and stops once picked', async () => {
    const user = userEvent.setup()
    const { container } = render(<Features04 />)
    expect(live()).toHaveLength(1)
    act(() => live()[0]?.finish())
    expect(selected()).toContain('Hand work off')

    const section = container.querySelector('[data-slot=block-features-04]') as HTMLElement
    await user.hover(section)
    expect(live()[0]?.paused).toBe(true)
    await user.unhover(section)
    expect(live()[0]?.paused).toBe(false)

    await user.click(screen.getByRole('tab', { name: /Keep clients/ }))
    expect(selected()).toContain('Keep clients')
    expect(live()).toHaveLength(0)
  })

  it('moves between features with the arrow keys', async () => {
    const user = userEvent.setup()
    render(<Features04 />)
    await user.click(screen.getByRole('tab', { name: /Plan the week/ }))
    await user.keyboard('{ArrowDown}')
    expect(selected()).toContain('Hand work off')
  })

  it('never runs with reduced motion', () => {
    reduce = true
    render(<Features04 />)
    expect(runs).toHaveLength(0)
  })
})

describe('Features05', () => {
  it('folds away removed steps and rolls the total down when flipped', async () => {
    const user = userEvent.setup()
    const { container } = render(<Features05 />)
    const total = () =>
      container.querySelector('[data-slot=features-05-total] .sr-only')?.textContent
    const hidden = () => container.querySelectorAll('li[aria-hidden=true]').length
    expect(total()).toMatch(/260/)
    expect(hidden()).toBe(1)

    await user.click(screen.getByRole('radio', { name: /With us/ }))
    expect(total()).toMatch(/11/)
    expect(hidden()).toBe(4)
    expect(screen.getByText('96% less time')).toBeTruthy()
    expect(screen.getByText('Export numbers from three dashboards').className).toContain(
      'line-through',
    )

    await user.click(screen.getByRole('radio', { name: 'The old way' }))
    expect(total()).toMatch(/260/)
  })

  it('names the switch after the heading', () => {
    render(<Features05 title="Two ways" />)
    expect(screen.getByRole('radiogroup', { name: 'Two ways' })).toBeTruthy()
  })
})
