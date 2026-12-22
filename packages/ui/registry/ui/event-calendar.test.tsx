import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { type CalendarEvent, EventCalendar } from './event-calendar'

// Monday 21 December 2026.
const today = new Date(2026, 11, 21)
const at = (day: number, hour: number, minute = 0) => new Date(2026, 11, day, hour, minute)

const events: CalendarEvent[] = [
  { id: 'a', title: 'Standup', start: at(21, 9), end: at(21, 9, 30) },
  { id: 'b', title: 'Review', start: at(21, 9, 15), end: at(21, 10) },
  { id: 'c', title: 'Lunch', start: at(21, 12), end: at(21, 13) },
  { id: 'd', title: 'Retro', start: at(21, 16), end: at(21, 17) },
  { id: 'e', title: 'Offsite', start: at(23, 10), end: at(24, 12), color: 'tomato' },
]

const base = { events, today, locale: 'en-US' } as const

describe('EventCalendar', () => {
  it('shows the month as a grid of days with event chips and a +N more', () => {
    render(<EventCalendar {...base} />)
    const grid = screen.getByRole('grid', { name: 'December 2026' })
    expect(
      within(grid)
        .getAllByRole('columnheader')
        .map((h) => h.textContent),
    ).toEqual(['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'])
    const day = screen.getByRole('button', { name: 'Monday, December 21, 2026' })
    expect(day.getAttribute('aria-current')).toBe('date')
    expect(day.tabIndex).toBe(0)
    // Four events: two chips and "+2 more".
    expect(screen.getByRole('button', { name: /^Standup,/ })).toBeTruthy()
    expect(screen.getByRole('button', { name: /^Review,/ })).toBeTruthy()
    expect(screen.queryByRole('button', { name: /^Lunch,/ })).toBeNull()
    // A two-day event shows on both days.
    expect(screen.getAllByRole('button', { name: /^Offsite,/ })).toHaveLength(2)
    expect(screen.getByRole('button', { name: '+2 more' })).toBeTruthy()
  })

  it('reports clicks on days and events', async () => {
    const onSlotClick = vi.fn()
    const onEventClick = vi.fn()
    render(<EventCalendar {...base} onSlotClick={onSlotClick} onEventClick={onEventClick} />)
    await userEvent.click(screen.getByRole('button', { name: 'Tuesday, December 22, 2026' }))
    expect(onSlotClick).toHaveBeenCalledWith(new Date(2026, 11, 22))
    await userEvent.click(screen.getByRole('button', { name: /^Standup,/ }))
    expect(onEventClick).toHaveBeenCalledWith(events[0])
  })

  it('moves by month, back to today, and with the arrow keys', async () => {
    const onDateChange = vi.fn()
    render(<EventCalendar {...base} onDateChange={onDateChange} />)
    await userEvent.click(screen.getByRole('button', { name: 'Next month' }))
    expect(screen.getByRole('grid', { name: 'January 2027' })).toBeTruthy()
    expect(onDateChange).toHaveBeenLastCalledWith(new Date(2027, 0, 1))
    await userEvent.click(screen.getByRole('button', { name: 'Today' }))
    expect(screen.getByRole('grid', { name: 'December 2026' })).toBeTruthy()

    screen.getByRole('button', { name: 'Monday, December 21, 2026' }).focus()
    await userEvent.keyboard('{ArrowRight}')
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Tuesday, December 22, 2026')
    await userEvent.keyboard('{ArrowDown}{ArrowDown}')
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Tuesday, January 5, 2027')
    expect(screen.getByRole('grid', { name: 'January 2027' })).toBeTruthy()
    await userEvent.keyboard('{Home}')
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Sunday, January 3, 2027')
  })

  it('follows the locale and weekStartsOn', () => {
    render(<EventCalendar {...base} locale="es" weekStartsOn={1} />)
    const grid = screen.getByRole('grid', { name: 'diciembre de 2026' })
    expect(within(grid).getAllByRole('columnheader')[0]?.textContent).toBe('lun')
  })

  it('opens the week from +N more, with hour slots and overlapping events side by side', async () => {
    const onSlotClick = vi.fn()
    const onViewChange = vi.fn()
    render(<EventCalendar {...base} onSlotClick={onSlotClick} onViewChange={onViewChange} />)
    await userEvent.click(screen.getByRole('button', { name: '+2 more' }))
    expect(onViewChange).toHaveBeenCalledWith('week')
    expect(screen.getByRole('radio', { name: 'Week' }).getAttribute('aria-checked')).toBe('true')
    expect(screen.getByText('Dec 20 – 26, 2026')).toBeTruthy()

    const standup = screen.getByRole('button', { name: /^Standup,/ })
    const review = screen.getByRole('button', { name: /^Review,/ })
    const lunch = screen.getByRole('button', { name: /^Lunch,/ })
    expect(standup.style.top).toBe(`${((9 * 60) / 1440) * 100}%`)
    expect(standup.style.width).toBe('calc(50% - 3px)')
    expect(review.style.left).toBe('calc(50% + 1px)')
    expect(lunch.style.width).toBe('calc(100% - 3px)')
    // The two-day event fills the rest of Wednesday and the morning of Thursday.
    const [wed, thu] = screen.getAllByRole('button', { name: /^Offsite,/ })
    expect(wed?.style.height).toBe(`${((14 * 60) / 1440) * 100}%`)
    expect(thu?.style.top).toBe('0%')

    const slot = screen.getByRole('button', { name: 'Tuesday, December 22, 2026 at 3:00 PM' })
    await userEvent.click(slot)
    expect(onSlotClick).toHaveBeenCalledWith(new Date(2026, 11, 22, 15))
    await userEvent.keyboard('{ArrowUp}{ArrowLeft}')
    expect(document.activeElement?.getAttribute('aria-label')).toBe(
      'Monday, December 21, 2026 at 2:00 PM',
    )
    await userEvent.keyboard('{PageDown}')
    expect(screen.getByText('Dec 27, 2026 – Jan 2, 2027')).toBeTruthy()
  })
})
