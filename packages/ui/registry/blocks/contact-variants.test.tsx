import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { Contact02 } from './contact-02'
import { Contact03, zonedTime } from './contact-03'
import { Contact04 } from './contact-04'
import { Contact05 } from './contact-05'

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

describe('Contact02', () => {
  it('asks one question at a time, checks the email, and sends the answers', async () => {
    reduce = true
    const user = userEvent.setup()
    const onSubmit = vi.fn()
    render(<Contact02 onSubmit={onSubmit} />)
    const log = screen.getByRole('log', { name: 'Conversation' })
    expect(within(log).getByText('Hi there! What should we call you?')).toBeTruthy()

    await user.type(screen.getByLabelText('Your answer'), 'Ada Lovelace{Enter}')
    expect(within(log).getByText('Nice to meet you, Ada. Where can we reply?')).toBeTruthy()

    await user.type(screen.getByLabelText('Your answer'), 'nope{Enter}')
    expect(within(log).getByText(/does not look like an email/)).toBeTruthy()
    await user.clear(screen.getByLabelText('Your answer'))
    await user.type(screen.getByLabelText('Your answer'), 'ada@example.com{Enter}')

    // A choice shows quick replies and no field.
    expect(screen.queryByLabelText('Your answer')).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Pricing' }))
    // The message is optional, so an empty field offers to skip.
    await user.click(screen.getByRole('button', { name: 'Skip' }))
    expect(within(log).getByText('Here is what I have. Shall I send it?')).toBeTruthy()
    expect(within(log).getByText('ada@example.com', { selector: 'dd' })).toBeTruthy()

    await user.click(screen.getByRole('button', { name: 'Send it' }))
    expect(onSubmit).toHaveBeenCalledWith({
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      topic: 'Pricing',
      message: '',
    })
    expect(await within(log).findByText(/Done! Thanks, Ada/)).toBeTruthy()

    await user.click(screen.getAllByRole('button', { name: 'Start over' })[0] as HTMLElement)
    expect(within(log).getAllByText(/./)).toHaveLength(1)
  })

  it('types before each reply when motion is allowed', async () => {
    const user = userEvent.setup()
    render(<Contact02 />)
    await user.type(screen.getByLabelText('Your answer'), 'Ada{Enter}')
    expect(document.querySelector('[data-slot=contact-typing]')).toBeTruthy()
    expect(await screen.findByText(/Where can we reply/, {}, { timeout: 3000 })).toBeTruthy()
    expect(document.querySelector('[data-slot=contact-typing]')).toBeNull()
  })
})

describe('Contact03', () => {
  it('works out times in the host zone across daylight saving', () => {
    expect(zonedTime(2026, 3, 7, 9 * 60, 'America/New_York').toISOString()).toBe(
      '2026-03-07T14:00:00.000Z',
    )
    expect(zonedTime(2026, 3, 9, 9 * 60, 'America/New_York').toISOString()).toBe(
      '2026-03-09T13:00:00.000Z',
    )
    expect(zonedTime(2026, 3, 9, 9 * 60, 'Asia/Kolkata').toISOString()).toBe(
      '2026-03-09T03:30:00.000Z',
    )
  })

  it('shows the free times in the picked zone and books one', async () => {
    const user = userEvent.setup()
    const onBook = vi.fn()
    render(
      <Contact03
        from={new Date('2026-03-02T12:00:00Z')}
        isBusy={(start) => start.toISOString() === '2026-03-02T14:30:00.000Z'}
        timeZones={['Europe/London', 'Asia/Tokyo']}
        locale="en-US"
        onBook={onBook}
      />,
    )
    const days = screen.getByRole('group', { name: 'Pick a day' })
    expect(within(days).getAllByRole('button')).toHaveLength(10)
    expect(
      within(days).getByRole('button', { name: 'Monday, March 2' }).getAttribute('aria-pressed'),
    ).toBe('true')
    // Saturday and Sunday are skipped.
    expect(within(days).queryByRole('button', { name: /Saturday/ })).toBeNull()

    await user.selectOptions(screen.getByLabelText('Time zone'), 'Europe/London')
    const times = () =>
      within(screen.getByRole('group', { name: 'Pick a time' })).getAllByRole('button')
    // 9:00 to 17:00 in New York is 14:00 to 22:00 in London, less the taken 9:30.
    expect(times()[0]?.textContent).toBe('2:00 PM')
    expect(times()[1]?.textContent).toBe('3:00 PM')
    expect(times()).toHaveLength(15)

    await user.selectOptions(screen.getByLabelText('Time zone'), 'Asia/Tokyo')
    const late = screen.getByRole('button', { name: /12:00 AM\s*next day/ })
    await user.click(late)
    expect(late.getAttribute('aria-pressed')).toBe('true')

    await user.click(screen.getByRole('button', { name: /Confirm call/ }))
    expect(screen.getAllByText('This field is required.')).toHaveLength(2)
    expect(onBook).not.toHaveBeenCalled()
    await user.type(screen.getByLabelText('Name'), 'Ada')
    await user.type(screen.getByLabelText('Work email'), 'ada@example.com')
    await user.click(screen.getByRole('button', { name: /Confirm call/ }))
    expect(onBook).toHaveBeenCalledWith({
      start: new Date('2026-03-02T15:00:00Z'),
      end: new Date('2026-03-02T15:30:00Z'),
      timeZone: 'Asia/Tokyo',
      name: 'Ada',
      email: 'ada@example.com',
    })
    const done = await screen.findByRole('status')
    expect(within(done).getByText('You’re booked')).toBeTruthy()
    expect(within(done).getByText('Tuesday, March 3, 12:00 AM')).toBeTruthy()
    expect(within(done).getByText('10:00 AM New York time')).toBeTruthy()
  })
})

describe('Contact04', () => {
  it('narrows the articles as you type and by topic, and marks what matched', async () => {
    const user = userEvent.setup()
    render(<Contact04 channels={[]} />)
    expect(screen.getByRole('heading', { name: 'Popular articles' })).toBeTruthy()
    expect(screen.getAllByRole('link', { name: /./ })).toHaveLength(6) // status + 5 articles

    await user.type(screen.getByLabelText('Search help articles'), 'invoice')
    expect(screen.getByRole('status').textContent).toBe('1 article')
    const link = screen.getByRole('link', { name: /Download invoices/ })
    expect(link.querySelector('mark')?.textContent).toBe('invoice')

    await user.clear(screen.getByLabelText('Search help articles'))
    await user.click(screen.getByRole('button', { name: 'Security' }))
    expect(screen.getByRole('status').textContent).toBe('2 articles')

    await user.type(screen.getByLabelText('Search help articles'), 'zzz')
    expect(screen.getByText('No articles match “zzz”.')).toBeTruthy()
  })

  it('says which channels are staffed now, in the visitor’s time', () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-03-07T12:00:00Z')) // a Saturday
    render(<Contact04 locale="en-US" />)
    const cards = screen.getAllByRole('article')
    expect(within(cards[0] as HTMLElement).getByText('Closed')).toBeTruthy()
    expect(within(cards[1] as HTMLElement).getAllByText('Always open')).toHaveLength(1)
    // The phone line opens on Monday at 9:00 in New York.
    expect(within(cards[2] as HTMLElement).getByText(/opens Mon/)).toBeTruthy()
  })
})

describe('Contact05', () => {
  it('copies the address on click and rolls over to say so', async () => {
    const user = userEvent.setup()
    render(<Contact05 email="hi@studio.com" />)
    const button = screen.getByRole('button', { name: 'hi@studio.com' })
    await user.click(button)
    expect(await navigator.clipboard.readText()).toBe('hi@studio.com')
    expect(button.dataset.state).toBe('copied')
    expect(screen.getByRole('status').textContent).toBe('Copied to clipboard')
    expect(screen.getByRole('link', { name: /Open in your mail app/ }).getAttribute('href')).toBe(
      'mailto:hi@studio.com',
    )
  })

  it('lights the pin of the city you point at', async () => {
    const user = userEvent.setup()
    render(<Contact05 />)
    expect(screen.getByRole('img', { name: 'Map of our studios' })).toBeTruthy()
    await user.hover(screen.getByText('Barcelona', { selector: 'p' }))
    const active = document.querySelectorAll('[data-active]')
    expect([...active].map((el) => el.textContent)).toEqual([
      expect.stringContaining('Barcelona'),
      'Barcelona',
    ])
  })
})
