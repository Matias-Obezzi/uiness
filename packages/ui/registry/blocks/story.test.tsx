import { act, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { Event01, eventToIcs } from './event-01'
import { Process01 } from './process-01'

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
  vi.restoreAllMocks()
})

const steps = ['One', 'Two', 'Three'].map((title) => ({
  title,
  description: `${title} described.`,
  visual: <p>{title} visual</p>,
}))

describe('Process01', () => {
  it('numbers the steps and shows the first one in the panel', () => {
    const { container } = render(<Process01 steps={steps} />)
    const items = within(screen.getByRole('list')).getAllByRole('listitem')
    expect(items).toHaveLength(3)
    expect(items[0]?.getAttribute('aria-current')).toBe('step')
    const layers = container.querySelectorAll('[data-slot=process-01-visual]')
    expect(layers).toHaveLength(3)
    expect([...layers].map((l) => l.getAttribute('aria-hidden'))).toEqual(['false', 'true', 'true'])
  })

  it('moves to the step that crosses the anchor line, completing the ones before', () => {
    vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame'] })
    let scrolled = 0
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: HTMLElement,
    ) {
      const index = [...(this.parentElement?.children ?? [])].indexOf(this)
      const top = this.dataset.slot === 'process-01-step' ? index * 400 - scrolled : 0
      return { top, bottom: top + 400, left: 0, right: 0, width: 0, height: 400 } as DOMRect
    })
    const { container } = render(<Process01 steps={steps} />)
    const state = () =>
      [...container.querySelectorAll('[data-slot=process-01-step]')].map((s) =>
        s.getAttribute('data-state'),
      )
    expect(state()).toEqual(['active', 'upcoming', 'upcoming'])
    scrolled = 400
    act(() => {
      fireEvent.scroll(window)
      vi.advanceTimersByTime(20)
    })
    expect(state()).toEqual(['complete', 'active', 'upcoming'])
  })

  it('drops the panel and shows every visual in place with reduced motion', () => {
    reduce = true
    const { container } = render(<Process01 steps={steps} />)
    expect(container.querySelector('[data-slot=process-01-panel]')).toBeNull()
    expect(screen.getAllByText(/visual$/)).toHaveLength(3)
    expect(container.querySelector('[aria-current]')).toBeNull()
    const fill = container.querySelector<HTMLElement>('[data-slot=process-01-progress]')
    expect(fill?.style.transform).toBe('scaleY(1)')
  })
})

const event = {
  title: 'Summit, 2027',
  description: 'Talks; and more.',
  start: '2027-03-09T19:00:00Z',
  end: '2027-03-10T22:00:00Z',
  locale: 'en-US',
  timeZone: 'America/New_York',
  speakers: [{ name: 'Ada Okafor', role: 'CTO', bio: 'Builds sync engines.' }],
  agenda: [
    { title: 'Keynote', start: '2027-03-09T19:00:00Z', end: '2027-03-09T20:00:00Z' },
    { title: 'Panel', start: '2027-03-09T20:30:00Z', end: '2027-03-09T21:30:00Z' },
    { title: 'Workshop', start: '2027-03-10T19:00:00Z', end: '2027-03-10T22:00:00Z' },
  ],
}

describe('Event01', () => {
  it('shows the dates in the given time zone and counts down to the start', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2027-03-08T17:58:56Z'))
    render(<Event01 {...event} />)
    expect(screen.getByText(/Mar 9.*2:00.*PM.*Mar 10.*5:00.*PM/)).toBeTruthy()
    expect(screen.getByText('Times shown in your time zone, America/New York')).toBeTruthy()
    const timer = screen.getByRole('timer')
    expect(timer.getAttribute('aria-label')).toBe('Starts in 1d 1h 1m 4s')
    act(() => vi.advanceTimersByTime(2000))
    expect(timer.getAttribute('aria-label')).toBe('Starts in 1d 1h 1m 2s')
  })

  it('groups the agenda by day in the shown zone', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2027-03-01T00:00:00Z'))
    const { unmount } = render(<Event01 {...event} />)
    expect(screen.getAllByRole('tab').map((t) => t.textContent)).toEqual([
      'Tue, Mar 9',
      'Wed, Mar 10',
    ])
    unmount()
    // In Tokyo the second session starts past midnight, on the next day.
    render(<Event01 {...event} timeZone="Asia/Tokyo" />)
    expect(screen.getAllByRole('tab').map((t) => t.textContent)).toEqual([
      'Wed, Mar 10',
      'Thu, Mar 11',
    ])
  })

  it('marks the live session during the event and opens on today', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2027-03-10T19:30:00Z'))
    render(<Event01 {...event} />)
    expect(screen.queryByRole('timer')).toBeNull()
    expect(screen.getByText('Live now')).toBeTruthy()
    expect(screen.getByRole('tab', { name: 'Wed, Mar 10' }).getAttribute('aria-selected')).toBe(
      'true',
    )
    const live = screen.getByText('Workshop').closest('li')
    expect(live?.getAttribute('aria-current')).toBe('time')
    expect(within(live as HTMLElement).getByText('Now')).toBeTruthy()
  })

  it('draws a now line between two sessions, and says when it is over', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2027-03-09T20:10:00Z'))
    const { container, unmount } = render(<Event01 {...event} />)
    const line = container.querySelector('[data-slot=event-01-now]')
    expect(line?.textContent).toMatch(/Now · 3:10/)
    expect(line?.nextElementSibling?.textContent).toMatch(/Panel/)
    unmount()
    vi.setSystemTime(new Date('2027-04-01T00:00:00Z'))
    render(<Event01 {...event} />)
    expect(screen.getByText(/This event has ended/)).toBeTruthy()
  })

  it('downloads a calendar file built in the browser', async () => {
    let blob: Blob | undefined
    URL.createObjectURL = vi.fn((b: Blob) => {
      blob = b
      return 'blob:event'
    })
    URL.revokeObjectURL = vi.fn()
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    render(<Event01 {...event} location="Online" url="https://example.com/summit" />)
    fireEvent.click(screen.getByRole('button', { name: 'Add to calendar' }))
    expect(click).toHaveBeenCalled()
    const ics = await blob?.text()
    expect(ics).toMatch(/^BEGIN:VCALENDAR\r\n/)
    expect(ics).toContain('DTSTART:20270309T190000Z\r\n')
    expect(ics).toContain('DTEND:20270310T220000Z\r\n')
    expect(ics).toContain('SUMMARY:Summit\\, 2027\r\n')
    expect(ics).toContain('DESCRIPTION:Talks\\; and more.\r\n')
    expect(ics).toContain('URL:https://example.com/summit\r\n')
  })

  it('folds long lines', () => {
    const ics = eventToIcs({ ...event, description: 'x'.repeat(200) })
    for (const line of ics.split('\r\n')) expect(line.length).toBeLessThanOrEqual(75)
    expect(ics.replace(/\r\n /g, '')).toContain(`DESCRIPTION:${'x'.repeat(200)}`)
  })

  it('pins a speaker bio open on press', async () => {
    const user = userEvent.setup()
    render(<Event01 {...event} />)
    const card = screen.getByRole('button', { name: /Ada Okafor/ })
    const bio = screen.getByText('Builds sync engines.')
    expect(card.getAttribute('aria-expanded')).toBe('false')
    expect(bio.getAttribute('aria-hidden')).toBe('true')
    await user.click(card)
    expect(card.getAttribute('aria-expanded')).toBe('true')
    expect(bio.getAttribute('aria-hidden')).toBe('false')
  })

  it('checks the form, registers and takes a seat', async () => {
    const user = userEvent.setup()
    const onRegister = vi.fn()
    render(<Event01 {...event} seats={100} taken={12} onRegister={onRegister} />)
    expect(screen.getByRole('progressbar').getAttribute('aria-valuetext')).toBe(
      '88 of 100 seats left',
    )
    await user.click(screen.getByRole('button', { name: 'Register for free' }))
    expect(screen.getByRole('alert').textContent).toBe('Enter your name.')
    expect(document.activeElement).toBe(screen.getByLabelText('Full name'))
    await user.type(screen.getByLabelText('Full name'), ' Ada ')
    await user.type(screen.getByLabelText('Work email'), 'nope')
    await user.click(screen.getByRole('button', { name: 'Register for free' }))
    expect(screen.getByLabelText('Work email').getAttribute('aria-invalid')).toBe('true')
    expect(onRegister).not.toHaveBeenCalled()
    await user.clear(screen.getByLabelText('Work email'))
    await user.type(screen.getByLabelText('Work email'), 'ada@example.com')
    await user.click(screen.getByRole('button', { name: 'Register for free' }))
    expect(onRegister).toHaveBeenCalledWith({ name: 'Ada', email: 'ada@example.com' })
    const done = await screen.findByText('You’re in, Ada')
    expect(document.activeElement).toBe(done)
    expect(screen.getByText('87 of 100 seats left')).toBeTruthy()
  })

  it('shows the error onRegister throws, and closes the form when full', async () => {
    const user = userEvent.setup()
    const { unmount } = render(
      <Event01
        {...event}
        onRegister={() => {
          throw new Error('Registration is closed.')
        }}
      />,
    )
    await user.type(screen.getByLabelText('Full name'), 'Ada')
    await user.type(screen.getByLabelText('Work email'), 'ada@example.com')
    await user.click(screen.getByRole('button', { name: 'Register for free' }))
    expect((await screen.findByRole('alert')).textContent).toBe('Registration is closed.')
    unmount()
    render(<Event01 {...event} seats={10} taken={10} />)
    expect(screen.getByText('All seats are taken.')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Register for free' })).toHaveProperty(
      'disabled',
      true,
    )
  })
})
