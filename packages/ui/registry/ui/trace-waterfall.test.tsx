import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { formatMs, niceStep, type TraceSpan, TraceWaterfall } from './trace-waterfall'

const spans: TraceSpan[] = [
  { id: 'run', name: 'agent.run', kind: 'custom', start: 1000, end: 3400 },
  { id: 'plan', parentId: 'run', name: 'plan', kind: 'llm', start: 1000, end: 1800 },
  {
    id: 'search',
    parentId: 'run',
    name: 'search',
    kind: 'tool',
    start: 1900,
    end: 2600,
    attributes: { query: 'pricing' },
  },
  {
    id: 'fetch',
    parentId: 'search',
    name: 'GET /docs',
    kind: 'http',
    start: 2000,
    end: 2500,
    status: 'error',
  },
]

const item = (name: string) => screen.getByRole('treeitem', { name: new RegExp(`^${name},`) })
const focused = () => (document.activeElement as HTMLElement).dataset.id

describe('niceStep and formatMs', () => {
  it('rounds ticks to 1, 2 or 5 times a power of ten', () => {
    expect(niceStep(2400)).toBe(500)
    expect(niceStep(90)).toBe(20)
    expect(niceStep(7)).toBe(1)
    expect(formatMs(420.4)).toBe('420ms')
    expect(formatMs(1500)).toBe('1.5s')
  })
})

describe('TraceWaterfall', () => {
  it('exposes the spans as a tree that says each kind, timing and failure', () => {
    render(<TraceWaterfall spans={spans} />)
    expect(screen.getByRole('tree', { name: 'Trace' })).toBeTruthy()
    const run = item('agent.run')
    expect(run.getAttribute('aria-level')).toBe('1')
    expect(run.getAttribute('aria-expanded')).toBe('true')
    expect(item('search').getAttribute('aria-posinset')).toBe('2')
    expect(item('GET /docs').getAttribute('aria-label')).toBe(
      'GET /docs, HTTP, 500ms, starts at +1s, Failed',
    )
    expect(item('plan').hasAttribute('aria-expanded')).toBe(false)
  })

  it('moves, folds and picks with the keyboard', async () => {
    const user = userEvent.setup()
    const onSpanSelect = vi.fn()
    render(<TraceWaterfall spans={spans} onSpanSelect={onSpanSelect} />)
    await user.tab()
    expect(focused()).toBe('run')
    await user.keyboard('{ArrowDown}{ArrowDown}{ArrowRight}')
    expect(focused()).toBe('fetch')
    await user.keyboard('{ArrowLeft}')
    expect(focused()).toBe('search')
    await user.keyboard('{ArrowLeft}')
    expect(item('search').getAttribute('aria-expanded')).toBe('false')
    expect(screen.queryByRole('treeitem', { name: /^GET/ })).toBeNull()
    await user.keyboard('{End}{Enter}')
    expect(onSpanSelect).toHaveBeenCalledWith(spans[2])
    expect(item('search').getAttribute('aria-selected')).toBe('true')
  })

  it('reads out a hovered span and shows the picked one in the details', async () => {
    const user = userEvent.setup()
    const { container } = render(<TraceWaterfall spans={spans} />)
    const readout = container.querySelector('[data-slot=trace-waterfall-readout]')
    expect(readout?.textContent).toBe('Total 2.4s')
    const row = item('plan').querySelector('[data-slot=trace-waterfall-row]') as HTMLElement
    fireEvent.pointerEnter(row)
    expect(readout?.textContent).toBe('plan · 800ms, starts at +0ms')
    await user.click(item('search').querySelector('[data-slot=trace-waterfall-row]') as HTMLElement)
    const details = container.querySelector('[data-slot=trace-waterfall-details]')
    expect(details?.textContent).toContain('pricing')
  })

  it('takes custom details', async () => {
    const user = userEvent.setup()
    render(<TraceWaterfall spans={spans} renderDetails={(s) => <p>Custom {s.id}</p>} />)
    await user.click(item('plan').querySelector('[data-slot=trace-waterfall-row]') as HTMLElement)
    expect(screen.getByText('Custom plan')).toBeTruthy()
  })
})
