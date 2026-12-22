import { act, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Dashboard02 } from './dashboard-02'
import { Dashboard03 } from './dashboard-03'
import { Dashboard04 } from './dashboard-04'
import { Dashboard05 } from './dashboard-05'

let reduced = false
beforeEach(() => {
  reduced = false
  window.matchMedia = ((query: string) => ({
    matches: query.includes('reduce') && reduced,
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
  vi.useRealTimers()
  vi.restoreAllMocks()
})

/** What screen readers get from an odometer: the formatted value, once. */
const spoken = (root: ParentNode) =>
  root.querySelector('[data-slot="odometer"] > .sr-only')?.textContent

const columnTitles = () =>
  [...document.querySelectorAll('[data-slot=kanban-column-title]')].map((el) => el.textContent)

describe('Dashboard02', () => {
  it('lays the deals out by stage with each column’s count and total', () => {
    render(<Dashboard02 />)
    expect(columnTitles()).toEqual([
      'Lead3 deals · $57K',
      'Qualified2 deals · $59K',
      'Proposal2 deals · $37K',
      'Negotiation1 deals · $64K',
      'Won2 deals · $53K',
    ])
    expect(screen.getByRole('meter', { name: 'Quota' })).toBeTruthy()
  })

  it('moves a deal to the next stage with the keyboard and reports it', async () => {
    const user = userEvent.setup()
    const onDealMove = vi.fn()
    render(<Dashboard02 onDealMove={onDealMove} />)
    screen.getByRole('button', { name: /^Northwind, \$18,000/ }).focus()
    await user.keyboard(' ')
    await user.keyboard('{ArrowRight}')
    await user.keyboard(' ')
    expect(onDealMove).toHaveBeenCalledWith('d1', 'qualified')
    expect(columnTitles().slice(0, 2)).toEqual(['Lead2 deals · $39K', 'Qualified3 deals · $77K'])
  })
})

describe('Dashboard03', () => {
  it('filters the transactions by category and clears the filter', async () => {
    const user = userEvent.setup()
    render(<Dashboard03 />)
    const list = () =>
      within(screen.getByRole('list', { name: 'Transactions' })).getAllByRole('listitem')
    expect(list()).toHaveLength(9)
    await user.click(screen.getByRole('radio', { name: 'Food' }))
    expect(list().map((li) => li.textContent)).toEqual([
      expect.stringContaining('Green Grocer'),
      expect.stringContaining('Café Nube'),
    ])
    await user.click(screen.getByRole('radio', { name: 'Food' }))
    expect(list()).toHaveLength(9)
  })

  it('adds up the month against the budget', () => {
    const { container, rerender } = render(<Dashboard03 />)
    expect(screen.getByText('$778 left to spend')).toBeTruthy()
    expect(spoken(container)).toBe('$12,482.36')
    rerender(<Dashboard03 budget={1000} />)
    expect(screen.getByText('$822 over budget')).toBeTruthy()
  })

  it('says so when a category has nothing', async () => {
    const user = userEvent.setup()
    render(<Dashboard03 categories={[{ id: 'travel', label: 'Travel' }]} />)
    await user.click(screen.getByRole('radio', { name: 'Travel' }))
    expect(screen.getByText('Nothing in this category this month.')).toBeTruthy()
  })
})

describe('Dashboard04', () => {
  it('opens on the first troubled service and follows the pick', async () => {
    const user = userEvent.setup()
    render(<Dashboard04 />)
    expect(screen.getByRole('button', { name: /^Checkout/, pressed: true })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Incidents · Checkout' })).toBeTruthy()
    expect(
      within(screen.getByRole('list', { name: 'Incidents · Checkout' })).getAllByRole('listitem'),
    ).toHaveLength(2)
    expect(screen.getByText('2 need attention')).toBeTruthy()
    await user.click(screen.getByRole('button', { name: /^Search/ }))
    expect(screen.getByRole('heading', { name: 'Incidents · Search' })).toBeTruthy()
    expect(screen.getByText('No incidents in the last 24 hours.')).toBeTruthy()
  })

  it('streams latency until paused', () => {
    vi.useFakeTimers()
    render(<Dashboard04 />)
    const figure = () =>
      screen.getByRole('button', { name: /^API/ }).querySelector('.text-base')?.textContent
    const first = figure()
    act(() => vi.advanceTimersByTime(2000))
    const second = figure()
    expect(second).not.toBe(first)
    fireEvent.click(screen.getByRole('button', { name: 'Pause live data' }))
    act(() => vi.advanceTimersByTime(10000))
    expect(figure()).toBe(second)
  })

  it('starts paused under reduced motion', () => {
    reduced = true
    vi.useFakeTimers()
    render(<Dashboard04 />)
    expect(screen.getByRole('button', { name: 'Resume live data' })).toBeTruthy()
  })
})

describe('Dashboard05', () => {
  const widgets = () => screen.getAllByRole('article').map((a) => a.getAttribute('aria-label'))

  it('hides and widens widgets from the customize list', async () => {
    const user = userEvent.setup()
    const onLayoutChange = vi.fn()
    render(<Dashboard05 onLayoutChange={onLayoutChange} />)
    expect(widgets()).toEqual([
      'Traffic',
      'Right now',
      'Top pages',
      'Sources to pages',
      'Devices',
      'Signup funnel',
    ])
    await user.click(screen.getByRole('button', { name: 'Customize' }))
    await user.click(screen.getByRole('switch', { name: 'Devices' }))
    expect(onLayoutChange).toHaveBeenLastCalledWith(
      expect.arrayContaining([{ id: 'devices', size: 'small', hidden: true }]),
    )
    const size = screen.getByRole('radiogroup', { name: 'Size of Right now' })
    await user.click(within(size).getByRole('radio', { name: 'Wide' }))
    await user.click(screen.getByRole('button', { name: 'Done' }))
    expect(widgets()).not.toContain('Devices')
    expect(screen.getByRole('article', { name: 'Right now' }).className).toContain('@xl:col-span-2')
  })

  it('reorders the tiles with the keyboard while customizing', async () => {
    const user = userEvent.setup()
    const onLayoutChange = vi.fn()
    render(<Dashboard05 onLayoutChange={onLayoutChange} />)
    await user.click(screen.getByRole('button', { name: 'Customize' }))
    // While customizing, the cards are previews: nothing inside them takes the focus.
    expect(screen.queryAllByRole('article')).toHaveLength(0)
    screen.getByRole('button', { name: 'Traffic' }).focus()
    await user.keyboard(' ')
    await user.keyboard('{ArrowRight}')
    await user.keyboard(' ')
    expect(onLayoutChange.mock.lastCall?.[0].map((w: { id: string }) => w.id)).toEqual([
      'live',
      'traffic',
      'pages',
      'sources',
      'devices',
      'funnel',
    ])
  })

  it('keeps the live count still under reduced motion', () => {
    reduced = true
    vi.useFakeTimers()
    const { container } = render(<Dashboard05 visitors={100} />)
    act(() => vi.advanceTimersByTime(10000))
    expect(spoken(container)).toBe('100')
  })
})
