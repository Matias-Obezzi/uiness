import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { Calendar01 } from './calendar-01'
import { Calendar02 } from './calendar-02'
import { Calendar03 } from './calendar-03'
import { Calendar04 } from './calendar-04'
import { Calendar05 } from './calendar-05'

beforeAll(() => {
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
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver
  Element.prototype.hasPointerCapture ??= () => false
  Element.prototype.scrollIntoView ??= () => {}
})

// Monday 21 December 2026, 10:00. Only the clock is faked, so user-event's timers still run.
const setNow = (hour: number, minute = 0) =>
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 21, hour, minute) })
beforeEach(() => setNow(10))
afterEach(() => vi.useRealTimers())

describe('Calendar01', () => {
  it('turns calendars off and on', async () => {
    const user = userEvent.setup()
    const onVisibleChange = vi.fn()
    render(<Calendar01 onVisibleChange={onVisibleChange} />)
    expect(screen.getByRole('button', { name: /^Team standup,/ })).toBeTruthy()
    await user.click(screen.getByRole('checkbox', { name: 'Work' }))
    expect(screen.queryByRole('button', { name: /^Team standup,/ })).toBeNull()
    expect(screen.getByRole('button', { name: /^Gym,/ })).toBeTruthy()
    expect(onVisibleChange).toHaveBeenLastCalledWith(['personal', 'family', 'holidays'])
  })

  it('shows an event in a popover and deletes it', async () => {
    const user = userEvent.setup()
    const onDelete = vi.fn()
    render(<Calendar01 onDelete={onDelete} />)
    await user.click(screen.getByRole('button', { name: /^Design review,/ }))
    const popover = screen.getByRole('dialog', { name: 'Design review' })
    expect(within(popover).getByText('Room 4B')).toBeTruthy()
    expect(within(popover).getByText('Work')).toBeTruthy()
    await user.click(within(popover).getByRole('button', { name: 'Delete' }))
    expect(onDelete).toHaveBeenCalledWith('review')
    expect(screen.queryByRole('button', { name: /^Design review,/ })).toBeNull()
  })

  it('creates an event from the dialog', async () => {
    const user = userEvent.setup()
    const onCreate = vi.fn()
    render(<Calendar01 onCreate={onCreate} />)
    await user.click(screen.getByRole('button', { name: 'New event' }))
    const dialog = screen.getByRole('dialog', { name: 'New event' })
    await user.type(within(dialog).getByLabelText('Title'), 'Dentist')
    await user.selectOptions(within(dialog).getByLabelText('Calendar'), 'personal')
    await user.click(within(dialog).getByRole('button', { name: 'Save' }))
    // Starts at the next full hour and lasts one.
    expect(onCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Dentist',
        calendar: 'personal',
        start: new Date(2026, 11, 21, 11),
        end: new Date(2026, 11, 21, 12),
      }),
    )
    expect(screen.queryByRole('dialog', { name: 'New event' })).toBeNull()
    expect(screen.getByRole('button', { name: /^Dentist,/ })).toBeTruthy()
  })
})

describe('Calendar02', () => {
  // 10:00 to 11:00 in New York on Wednesday 23 December.
  const busy = [
    { start: new Date(Date.UTC(2026, 11, 23, 15)), end: new Date(Date.UTC(2026, 11, 23, 16)) },
  ]

  it('lists the free times of a day in the visitor zone and books one', async () => {
    const user = userEvent.setup()
    const onBook = vi.fn()
    render(<Calendar02 busy={busy} onBook={onBook} locale="en-US" />)
    await user.click(screen.getByRole('radio', { name: '30 min' }))
    await user.selectOptions(screen.getByLabelText('Time zone'), 'America/New_York')
    await user.click(screen.getByRole('button', { name: 'Wednesday, December 23, 2026' }))
    const list = () => screen.getByRole('list', { name: 'Times on Wednesday, December 23, 2026' })
    const times = () =>
      within(list())
        .getAllByRole('button')
        .map((b) => b.textContent)
    expect(times()).toContain('9:30 AM')
    expect(times()).not.toContain('10:00 AM')
    expect(times()).not.toContain('10:30 AM')
    expect(times().at(-1)).toBe('4:30 PM')
    // Weekends are off.
    expect(
      (screen.getByRole('button', { name: 'Saturday, December 26, 2026' }) as HTMLButtonElement)
        .disabled,
    ).toBe(true)

    // The same hours, read in Paris.
    await user.selectOptions(screen.getByLabelText('Time zone'), 'Europe/Paris')
    expect(times()[0]).toBe('3:00 PM')
    await user.click(within(list()).getByRole('button', { name: '3:00 PM' }))
    await waitFor(() =>
      expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Your details' })),
    )
    await user.type(screen.getByLabelText('Name'), 'Ana Silva')
    await user.type(screen.getByLabelText('Email'), 'ana@example.com')
    await user.click(screen.getByRole('button', { name: 'Schedule' }))
    expect(onBook).toHaveBeenCalledWith(
      expect.objectContaining({
        start: new Date(Date.UTC(2026, 11, 23, 14)),
        end: new Date(Date.UTC(2026, 11, 23, 14, 30)),
        timeZone: 'Europe/Paris',
        name: 'Ana Silva',
        email: 'ana@example.com',
      }),
    )
    expect(await screen.findByRole('heading', { name: 'You are booked' })).toBeTruthy()
    expect(screen.getByText('An invitation is on its way to ana@example.com.')).toBeTruthy()

    // The booked time is no longer offered.
    await user.click(screen.getByRole('button', { name: 'Book another time' }))
    await user.click(screen.getByRole('button', { name: 'Wednesday, December 23, 2026' }))
    expect(times()[0]).toBe('3:30 PM')
  })

  it('keeps the form when booking fails', async () => {
    const user = userEvent.setup()
    render(<Calendar02 busy={busy} onBook={() => Promise.reject(new Error('nope'))} />)
    await user.click(screen.getByRole('button', { name: 'Wednesday, December 23, 2026' }))
    await user.click(
      within(screen.getAllByRole('list')[0] as HTMLElement).getAllByRole(
        'button',
      )[0] as HTMLElement,
    )
    await user.type(screen.getByLabelText('Name'), 'Ana')
    await user.type(screen.getByLabelText('Email'), 'ana@example.com')
    await user.click(screen.getByRole('button', { name: 'Schedule' }))
    expect(await screen.findByRole('alert')).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Your details' })).toBeTruthy()
  })
})

describe('Calendar03', () => {
  it('finds the first time everyone is free, and follows who is invited', async () => {
    const user = userEvent.setup()
    render(<Calendar03 locale="en-US" />)
    // Today from 10:00: everyone is free 10:30 to 11:00.
    expect(screen.getByText('Everyone is free 10:30 AM – 11:00 AM')).toBeTruthy()
    await user.click(screen.getByRole('radio', { name: '60 min' }))
    expect(screen.getByText('Everyone is free 12:00 PM – 1:00 PM')).toBeTruthy()
    await user.click(screen.getByRole('checkbox', { name: 'Invite Wei Zhang' }))
    expect(screen.getByText('Everyone is free 11:30 AM – 12:30 PM')).toBeTruthy()
    expect(
      screen.getByText(/^Camille Laurent is busy 9:00 AM – 10:30 AM, 1:00 PM – 2:00 PM$/),
    ).toBeTruthy()
  })

  it('drags the meeting past busy times with the keyboard', async () => {
    const user = userEvent.setup()
    render(<Calendar03 locale="en-US" />)
    screen.getByRole('slider').focus()
    await user.keyboard('{ArrowRight}')
    expect(screen.getByText('Everyone is free 12:00 PM – 12:30 PM')).toBeTruthy()
  })

  it('looks ahead when today is full, and sends the invite', async () => {
    const user = userEvent.setup()
    const onSchedule = vi.fn()
    const people = [
      {
        id: 'ana',
        name: 'Ana Silva',
        busy: [{ start: new Date(2026, 11, 21), end: new Date(2026, 11, 22) }],
      },
    ]
    render(<Calendar03 people={people} onSchedule={onSchedule} locale="en-US" />)
    expect(screen.getByText('No time works for everyone on this day.')).toBeTruthy()
    expect(screen.queryByRole('slider')).toBeNull()
    await user.click(screen.getByRole('button', { name: 'First free time' }))
    expect(screen.getByText('Everyone is free 8:00 AM – 8:30 AM')).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Send invite' }))
    expect(onSchedule).toHaveBeenCalledWith({
      start: new Date(2026, 11, 22, 8),
      end: new Date(2026, 11, 22, 8, 30),
      attendees: ['ana'],
    })
    expect(screen.getByRole('status').textContent).toBe('Invite sent for Tue, Dec 22, 8:00 AM.')
  })
})

describe('Calendar04', () => {
  const rows = () => screen.getAllByRole('listitem').map((li) => li.textContent ?? '')

  it('counts down the event under way and flags a trip that does not fit', () => {
    render(<Calendar04 locale="en-US" />)
    const review = screen.getByRole('heading', { name: 'Design review' }).closest('article')
    expect(review?.getAttribute('aria-current')).toBe('time')
    expect(within(review as HTMLElement).getByText('Ends in 30 min')).toBeTruthy()
    // The workshop is 30 minutes after the review and 35 away.
    expect(screen.getByText('35 min drive · 5 min short')).toBeTruthy()
    // With an event under way, its countdown is the marker.
    expect(rows().some((r) => r.startsWith('Now'))).toBe(false)
  })

  it('marks now between events, with the free time and when to leave', () => {
    setNow(12, 20)
    render(<Calendar04 locale="en-US" />)
    const all = rows()
    const now = all.indexOf('Now · 12:20 PM')
    expect(now).toBeGreaterThan(all.findIndex((r) => r.startsWith('11:00 AMClient workshop')))
    expect(all[now + 1]).toBe('Free for 50 min')
    expect(all[now + 2]).toBe('10 min walk · leave by 12:50 PM')
  })

  it('moves between days', async () => {
    const user = userEvent.setup()
    render(<Calendar04 locale="en-US" />)
    const today = screen.getByRole('button', { name: 'Monday, December 21, 2026' })
    expect(today.getAttribute('aria-pressed')).toBe('true')
    expect(today.getAttribute('aria-current')).toBe('date')
    await user.click(screen.getByRole('button', { name: 'Tuesday, December 22, 2026' }))
    expect(screen.getByRole('heading', { name: 'Investor pitch' })).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Thursday, December 24, 2026' }))
    expect(screen.getByText('Nothing planned.')).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Next week' }))
    await user.click(screen.getByRole('button', { name: 'Today' }))
    expect(screen.getByRole('heading', { name: 'Coffee with Mia' })).toBeTruthy()
  })
})

describe('Calendar05', () => {
  it('reschedules a post with the keyboard', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Calendar05 onChange={onChange} locale="en-US" />)
    expect(screen.getByText('December 2026')).toBeTruthy()
    const teaser = screen.getByRole('button', { name: /Launch teaser/ })
    expect(teaser.textContent).toContain('Instagram, Scheduled')
    teaser.focus()
    await user.keyboard(' ')
    await user.keyboard('{ArrowRight}')
    await user.keyboard(' ')
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'post-6', date: new Date(2026, 11, 23, 10) }),
    )
    const day = screen.getByRole('group', { name: /Wednesday, December 23$/ })
    expect(within(day).getByRole('button', { name: /Launch teaser/ })).toBeTruthy()
  })

  it('filters by channel and edits the picked post', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Calendar05 onChange={onChange} locale="en-US" />)
    await user.click(screen.getByRole('button', { name: /Quarter in numbers/ }))
    const panel = screen.getByRole('complementary', { name: 'Quarter in numbers' })
    expect(within(panel).getByText('LinkedIn')).toBeTruthy()
    await user.selectOptions(within(panel).getByLabelText('Status'), 'draft')
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ id: 'post-5', status: 'draft' }),
    )
    expect(screen.getByRole('button', { name: /Quarter in numbers/ }).dataset.status).toBe('draft')

    await user.click(screen.getByRole('button', { name: 'LinkedIn' }))
    expect(screen.queryByRole('button', { name: /Quarter in numbers/ })).toBeNull()
    expect(screen.getByRole('button', { name: /Launch teaser/ })).toBeTruthy()
  })
})
