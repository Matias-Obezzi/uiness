import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { type OrderEvent, OrderTracker } from './order-tracker'

const events: OrderEvent[] = [
  { time: '2026-12-20T09:00:00Z', stage: 'ordered', description: 'Order placed' },
  {
    time: '2026-12-22T15:30:00Z',
    stage: 'shipped',
    description: 'Left the warehouse',
    location: 'Reno, NV',
  },
  { time: '2026-12-21T11:00:00Z', stage: 'packed', description: 'Packed', location: 'Reno, NV' },
  {
    time: '2026-12-23T08:00:00Z',
    description: 'Held by weather',
    exception: 'delayed',
    location: 'Denver, CO',
  },
]

const stages = () =>
  within(screen.getByRole('list', { name: 'Shipment progress' })).getAllByRole('listitem')

describe('OrderTracker', () => {
  it('lists the five stages in order and marks the current one', () => {
    render(<OrderTracker stage="shipped" events={events} />)
    const items = stages()
    expect(items.map((li) => li.getAttribute('data-status'))).toEqual([
      'complete',
      'complete',
      'current',
      'upcoming',
      'upcoming',
    ])
    expect(items[2]?.getAttribute('aria-current')).toBe('step')
    expect(items[2]?.textContent).toContain('Shipped, current stage')
    // The stage shows where and when it was reached.
    expect(items[2]?.textContent).toContain('Reno, NV')
    expect(screen.getByRole('status').textContent).toContain('Shipped')
  })

  it('draws an exception on the current stage with its reason, and announces it', () => {
    render(
      <OrderTracker
        stage="outForDelivery"
        exception={{ type: 'failedAttempt', reason: 'No one was home to sign.' }}
      />,
    )
    expect(stages()[3]?.getAttribute('data-exception')).toBe('failedAttempt')
    const status = screen.getByRole('status')
    expect(status.textContent).toContain('Delivery attempt failed')
    expect(status.textContent).toContain('No one was home to sign.')
  })

  it('updates the estimated window in the live region', () => {
    const { rerender } = render(
      <OrderTracker stage="shipped" locale="en-US" estimate={{ from: '2026-12-26T12:00:00Z' }} />,
    )
    const before = screen.getByRole('status').textContent
    rerender(
      <OrderTracker stage="shipped" locale="en-US" estimate={{ from: '2026-12-28T12:00:00Z' }} />,
    )
    const after = screen.getByRole('status').textContent
    expect(after).toContain('Estimated delivery')
    expect(after).not.toBe(before)
  })

  it('unfolds the history newest first, with exceptions marked', async () => {
    render(<OrderTracker stage="shipped" events={events} />)
    const trigger = screen.getByRole('button', { name: /Shipment history/ })
    expect(trigger.getAttribute('aria-expanded')).toBe('false')
    await userEvent.click(trigger)
    expect(trigger.getAttribute('aria-expanded')).toBe('true')
    const rows = document.querySelectorAll('[data-slot=order-tracker-history] > li')
    expect(rows[0]?.textContent).toContain('Delayed: Held by weather')
    expect(rows[0]?.getAttribute('data-exception')).toBe('delayed')
    expect(rows[3]?.textContent).toContain('Order placed')
  })

  it('shows the carrier and copies the tracking number', () => {
    render(<OrderTracker stage="packed" carrier="UPS" trackingNumber="1Z999AA10123456784" />)
    expect(screen.getByText('UPS')).toBeTruthy()
    screen.getByRole('button', { name: 'Copy tracking number' })
  })

  it('shows a route map with a legend, and takes other words', () => {
    render(
      <OrderTracker
        stage="shipped"
        route={{ origin: [-119.8, 39.5], current: [-104.9, 39.7], destination: [-87.6, 41.9] }}
        labels={{ shipped: 'En camino', now: 'Ahora' }}
      />,
    )
    screen.getByRole('region', { name: 'Map' })
    expect(screen.getByText('Ahora')).toBeTruthy()
    expect(screen.getByRole('status').textContent).toContain('En camino')
  })
})
