import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { TemplateAgent } from './template-agent'
import { TemplateDashboard } from './template-dashboard'
import { TemplateEvent } from './template-event'

beforeAll(() => {
  window.matchMedia ??= ((query: string) => ({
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

// A template is a whole page: React or a block complaining while it renders is a bug.
let consoleError: ReturnType<typeof vi.spyOn>
beforeEach(() => {
  consoleError = vi.spyOn(console, 'error')
})
afterEach(() => {
  expect(consoleError).not.toHaveBeenCalled()
  consoleError.mockRestore()
})

/** Heading levels in document order, so a skipped level or a second h1 shows up. */
const expectOrderedHeadings = () => {
  const list = [...document.querySelectorAll('h1, h2, h3, h4, h5, h6')].map((h) =>
    Number(h.tagName[1]),
  )
  expect(list.filter((l) => l === 1)).toHaveLength(1)
  expect(list[0]).toBe(1)
  for (let i = 1; i < list.length; i++) {
    expect((list[i] as number) - (list[i - 1] as number)).toBeLessThanOrEqual(1)
  }
}

const h2s = () => screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)

describe('TemplateDashboard', () => {
  it('asks the morning questions, the first with the most room', () => {
    render(<TemplateDashboard />)
    expect(screen.getByRole('main')).toBeTruthy()
    expect(screen.getByRole('navigation', { name: 'Send' })).toBeTruthy()
    expectOrderedHeadings()
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Overview')
    expect(h2s()).toEqual([
      'Is mail getting through?',
      'What needs fixing?',
      'Will we hit the plan limit?',
      'Anything going out this week?',
    ])
    // The incident is three days ago, so the default 30 days always show it and explain it.
    expect(screen.getByText(/stopped\s+resolving/)).toBeTruthy()
    // Things to act on, blocking first.
    const table = screen.getByRole('table')
    const rows = within(table).getAllByRole('row')
    expect(rows[1]?.textContent).toContain('DKIM record not found')
    expect(screen.getByRole('link', { name: /^Fix\s*DKIM record not found/ })).toBeTruthy()
    expect(screen.getByRole('meter', { name: 'Emails this month' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'No broadcasts scheduled' })).toBeTruthy()
    // The period picker sits in the header, and nothing in the header pulses.
    expect(screen.getByRole('button', { name: /–/ })).toBeTruthy()
    expect(document.querySelector('.animate-ping')).toBeNull()
  })

  it('shows placeholders while loading and takes its words from props', () => {
    render(<TemplateDashboard brand="Mailroom" workspace="Acme" domain="mail.acme.dev" loading />)
    expect(screen.getAllByText('Mailroom').length).toBeGreaterThan(0)
    expect(screen.getByRole('link', { name: 'Acme' })).toBeTruthy()
    expect(screen.queryByRole('meter')).toBeNull()
    expect(document.querySelectorAll('[aria-busy="true"]').length).toBeGreaterThan(0)
    expect(screen.queryByText(/stopped\s+resolving/)).toBeNull()
  })
})

describe('TemplateEvent', () => {
  it('puts date, place and tickets first, then schedule, speakers, tickets and venue', () => {
    render(<TemplateEvent />)
    expect(screen.getByRole('banner')).toBeTruthy()
    expect(screen.getByRole('main')).toBeTruthy()
    expect(screen.getByRole('contentinfo')).toBeTruthy()
    expect(screen.getByRole('navigation', { name: 'Sections' })).toBeTruthy()
    expectOrderedHeadings()
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Fieldwork 27')
    expect(screen.getByText('Thursday 15 and Friday 16 April 2027')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Buy a ticket' }).getAttribute('href')).toBe('#tickets')
    expect(h2s()).toEqual(['Schedule', 'Watching from elsewhere', 'Speakers', 'Tickets', 'Venue'])
    // Speakers with initials, not stock faces.
    const speakers = screen.getByRole('region', { name: 'Speakers' })
    expect(within(speakers).getAllByRole('listitem')).toHaveLength(6)
    expect(within(speakers).queryByRole('img')).toBeNull()
    expect(within(speakers).getByText('PR')).toBeTruthy()
    // Every ticket says its price and what it includes.
    const tickets = screen.getByRole('region', { name: 'Tickets' })
    for (const price of ['€95', '€420', '€1,800'])
      expect(within(tickets).getByText(price)).toBeTruthy()
    expect(within(tickets).getByText('Lunch and coffee both days')).toBeTruthy()
    expect(screen.getByRole('slider')).toBeTruthy()
    expect(screen.getByText('Rijnhavenkade 12', { exact: false })).toBeTruthy()
  })

  it('hands the ticket to onBuy when given one', () => {
    const onBuy = vi.fn()
    render(<TemplateEvent brand="Signal Week" onBuy={onBuy} />)
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Signal Week')
    fireEvent.click(screen.getByRole('button', { name: 'Buy in person' }))
    expect(onBuy).toHaveBeenCalledWith('in-person')
  })
})

describe('TemplateAgent', () => {
  it('shows the agent’s work and asks before refunding', () => {
    render(<TemplateAgent />)
    expect(screen.getByRole('main')).toBeTruthy()
    expect(screen.getByRole('navigation', { name: 'Today' })).toBeTruthy()
    expectOrderedHeadings()
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(
      'Refunds waiting on the warehouse',
    )
    const log = screen.getByRole('log', { name: 'Conversation with Harbor' })
    expect(within(log).getByRole('list', { name: /attachments/i })).toBeTruthy()
    expect(within(log).getByText('Thought for 9s')).toBeTruthy()
    expect(within(log).getByText('Refund the 4 orders')).toBeTruthy()
    expect(within(log).getByText('shopify.search_orders')).toBeTruthy()
    expect(within(log).getByRole('table')).toBeTruthy()
    expect(within(log).getAllByRole('link', { name: /^Source \d/ })).toHaveLength(3)
    expect(within(log).getByRole('group', { name: 'Allow shopify.refund_orders?' })).toBeTruthy()
    expect(screen.getByRole('button', { name: /Context window/ })).toBeTruthy()
    expect(screen.getByRole('button', { name: /Model: Thorough/ })).toBeTruthy()
    // No orb, no sparkles.
    expect(document.querySelector('.lucide-sparkles, [data-slot="voice-orb"]')).toBeNull()
  })

  it('declining the refund marks the step and ends the run', () => {
    render(<TemplateAgent />)
    fireEvent.click(screen.getByRole('button', { name: 'Deny' }))
    expect(screen.getByText('You declined: nothing was refunded')).toBeTruthy()
  })

  it('opens a new chat on three specific asks and works on the one picked', () => {
    render(<TemplateAgent brand="Quay" />)
    fireEvent.click(screen.getByRole('link', { name: 'New chat' }))
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('New chat')
    expect(screen.getByRole('heading', { name: 'What should Quay look into?' })).toBeTruthy()
    const asks = screen.getAllByRole('button', { name: /orders|returns|tickets/ })
    expect(asks).toHaveLength(3)
    act(() => {
      asks[0]?.click()
    })
    const log = screen.getByRole('log', { name: 'Conversation with Quay' })
    expect(within(log).getByText(/shipped late this week/)).toBeTruthy()
    expect(screen.getByRole('status', { name: '' }).textContent).toMatch(/Reading the orders/)
  })
})
