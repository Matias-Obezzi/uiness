import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Status01 } from './status-01'
import { Status02 } from './status-02'
import { maintenanceState, Status03 } from './status-03'
import { Status04 } from './status-04'
import { Status05 } from './status-05'

beforeEach(() => {
  window.matchMedia = ((query: string) => ({
    matches: false,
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

describe('Status01', () => {
  it('sums the components up in the banner and the group headers', () => {
    render(<Status01 />)
    expect(screen.getByText('Degraded performance')).toBeTruthy()
    expect(screen.getByRole('button', { name: /Core.*Degraded/ })).toBeTruthy()
    expect(screen.getByRole('button', { name: /Infrastructure.*Operational/ })).toBeTruthy()
    expect(screen.getByText('API outage in us-east')).toBeTruthy()
    expect(screen.getAllByText('No incidents reported.')).toHaveLength(2)
  })

  it('reads all clear when every component is up', () => {
    const days = [{ date: '2026-12-22', status: 'up' as const }]
    render(<Status01 groups={[{ name: 'Core', services: [{ name: 'API', days }] }]} history={[]} />)
    expect(screen.getByText('All systems operational')).toBeTruthy()
  })

  it('opens the log of a day from its bar and folds a group', () => {
    render(<Status01 />)
    const core = screen.getByRole('button', { name: /Core/ })
    const region = screen.getByRole('region', { name: /Core/ })
    fireEvent.click(within(region).getByRole('button', { name: /Dec 22, Degraded, 1 incident/ }))
    expect(within(region).getByText('Webhook deliveries delayed')).toBeTruthy()
    fireEvent.click(core)
    expect(core.getAttribute('aria-expanded')).toBe('false')
  })
})

describe('Status02', () => {
  it('marks the phase the latest update reached', () => {
    render(<Status02 />)
    const steps = within(screen.getByRole('list', { name: 'Progress' })).getAllByRole('listitem')
    expect(steps[2]?.getAttribute('aria-current')).toBe('step')
    expect(steps[2]?.textContent).toBe('Monitoring')
    expect(screen.getByText('Minor impact')).toBeTruthy()
    expect(screen.getByText('Partial outage')).toBeTruthy()
  })

  it('checks the address, then subscribes by email', async () => {
    const user = userEvent.setup()
    const onSubscribe = vi.fn()
    render(<Status02 onSubscribe={onSubscribe} />)
    const field = screen.getByLabelText('Email address')
    await user.type(field, 'nope')
    await user.click(screen.getByRole('button', { name: 'Subscribe' }))
    expect(screen.getByText(/Enter an email address/)).toBeTruthy()
    expect(document.activeElement).toBe(field)
    expect(onSubscribe).not.toHaveBeenCalled()

    await user.clear(field)
    await user.type(field, 'ana@example.com')
    await user.click(screen.getByRole('button', { name: 'Subscribe' }))
    expect(onSubscribe).toHaveBeenCalledWith({ method: 'email', target: 'ana@example.com' })
    expect(screen.getByRole('status').textContent).toContain('ana@example.com')
  })

  it('takes an https webhook and shows the feed for RSS', async () => {
    const user = userEvent.setup()
    const onSubscribe = vi.fn()
    render(<Status02 onSubscribe={onSubscribe} />)
    await user.click(screen.getByRole('radio', { name: 'Webhook' }))
    const field = screen.getByLabelText('Webhook URL')
    await user.type(field, 'http://example.com')
    await user.click(screen.getByRole('button', { name: 'Subscribe' }))
    expect(screen.getByText(/starts with https/)).toBeTruthy()
    await user.clear(field)
    await user.type(field, 'https://example.com/hook')
    await user.click(screen.getByRole('button', { name: 'Subscribe' }))
    expect(onSubscribe).toHaveBeenCalledWith({
      method: 'webhook',
      target: 'https://example.com/hook',
    })

    await user.click(screen.getByRole('radio', { name: 'RSS' }))
    expect(screen.getByRole('link', { name: /\.rss$/ })).toBeTruthy()
  })
})

const windows = [
  {
    id: 'a',
    title: 'Database failover drill',
    start: '2026-12-24T02:00:00',
    end: '2026-12-24T04:00:00',
    regions: ['US East'],
  },
  {
    id: 'b',
    title: 'CDN certificate rotation',
    start: '2026-12-28T22:00:00',
    end: '2026-12-29T00:00:00',
    regions: ['Europe'],
  },
]

describe('Status03', () => {
  it('tells upcoming, running and finished windows apart', () => {
    const w = windows[0] as (typeof windows)[number]
    expect(maintenanceState(w, Date.parse('2026-12-24T01:00:00'))).toBe('upcoming')
    expect(maintenanceState(w, Date.parse('2026-12-24T03:00:00'))).toBe('active')
    expect(maintenanceState(w, Date.parse('2026-12-24T05:00:00'))).toBe('completed')
  })

  it('counts down to the next window every second', () => {
    vi.useFakeTimers({ now: new Date('2026-12-23T23:59:50') })
    render(<Status03 windows={windows} now={new Date('2026-12-23T23:59:50')} />)
    const countdown = () => document.querySelector('[data-slot="status-countdown"]')?.textContent
    expect(countdown()).toContain('02:00:10')
    act(() => vi.advanceTimersByTime(3000))
    expect(countdown()).toContain('02:00:07')
    expect(countdown()).toContain('Starts in')
  })

  it('filters by region and by a day picked on the calendar', () => {
    render(<Status03 windows={windows} now={new Date('2026-12-23T12:00:00')} />)
    const titles = () => screen.getAllByRole('heading', { level: 4 }).map((h) => h.textContent)
    expect(titles()).toEqual(['Database failover drill', 'CDN certificate rotation'])

    fireEvent.click(screen.getByRole('button', { name: 'Europe' }))
    expect(titles()).toEqual(['CDN certificate rotation'])
    fireEvent.click(screen.getByRole('button', { name: 'Europe' }))

    fireEvent.click(screen.getByRole('button', { name: /December 24/ }))
    expect(titles()).toEqual(['Database failover drill'])
    expect(screen.getByRole('button', { name: /December 25/ }).getAttribute('aria-disabled')).toBe(
      'true',
    )
    fireEvent.click(screen.getByRole('button', { name: 'Show every day' }))
    expect(titles()).toHaveLength(2)
  })
})

describe('Status04', () => {
  it('starts on the region with a problem and switches from the cards and the pins', () => {
    const { container } = render(<Status04 />)
    expect(screen.getByText('5 of 6 regions operational')).toBeTruthy()
    expect(screen.getByRole('radio', { name: 'Europe' }).getAttribute('aria-checked')).toBe('true')
    expect(screen.getByRole('heading', { name: /Response time in Europe/ })).toBeTruthy()

    fireEvent.click(screen.getByRole('radio', { name: 'Australia' }))
    expect(screen.getByRole('heading', { name: /Response time in Australia/ })).toBeTruthy()

    const pins = container.querySelectorAll<HTMLButtonElement>('button[aria-hidden]')
    expect(pins).toHaveLength(6)
    fireEvent.click(pins[0] as HTMLButtonElement)
    expect(screen.getByRole('radio', { name: 'US East' }).getAttribute('aria-checked')).toBe('true')
  })
})

describe('Status05', () => {
  it('sums the services on the pill and lists them in its popover', async () => {
    const user = userEvent.setup()
    render(<Status05 />)
    await user.click(screen.getByRole('button', { name: 'Degraded performance' }))
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByText('Sync')).toBeTruthy()
    expect(within(dialog).getByText('Maintenance')).toBeTruthy()
    expect(within(dialog).getByRole('link', { name: /Open status page/ })).toBeTruthy()
  })

  it('closes the banner and hands the focus to the pill', async () => {
    const onDismiss = vi.fn()
    render(<Status05 onDismiss={onDismiss} />)
    expect(screen.getByRole('status').textContent).toContain('Sync is slower than usual')
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }))
    expect(onDismiss).toHaveBeenCalled()
    expect(screen.queryByRole('status')).toBeNull()
    await waitFor(() =>
      expect(document.activeElement).toBe(
        screen.getByRole('button', { name: 'Degraded performance' }),
      ),
    )
  })
})
