import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { WorldClock, wallClock } from './world-clock'

const zones = [
  { city: 'London', timeZone: 'Europe/London' },
  { city: 'Tokyo', timeZone: 'Asia/Tokyo' },
  { city: 'New York', timeZone: 'America/New_York' },
  { city: 'Kolkata', timeZone: 'Asia/Kolkata' },
]
const row = (city: string) =>
  [...document.querySelectorAll('[data-slot=world-clock-zone]')].find((li) =>
    li.textContent?.startsWith(city),
  )

describe('WorldClock', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-22T22:30:00Z'))
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('reads the wall clock and offset of a zone', () => {
    const at = Date.parse('2026-07-01T12:00:00Z')
    expect(wallClock('America/New_York', at)).toMatchObject({ hour: 8, minute: 0, offset: -240 })
    expect(wallClock('Asia/Kolkata', at)).toMatchObject({ hour: 17, minute: 30, offset: 330 })
  })

  it('shows each time with its offset from the viewer, the day and day or night', () => {
    render(<WorldClock zones={zones} timeZone="Europe/London" locale="en-US" />)
    expect(row('London')?.textContent).toBe('LondonSame time10:30 PMNight')
    expect(row('Tokyo')?.textContent).toBe('Tokyotomorrow, +9h7:30 AMDay')
    expect(row('New York')?.textContent).toBe('New York−5h5:30 PMDay')
    expect(row('Kolkata')?.textContent).toBe('Kolkatatomorrow, +5h 30m4:00 AMNight')
    expect(row('Kolkata')?.getAttribute('data-night')).toBe('true')
  })

  it('moves every clock together with the scrubber', () => {
    render(<WorldClock zones={zones} timeZone="Europe/London" locale="en-US" variant="digital" />)
    const scrubber = screen.getByRole('slider', { name: 'Plan a time' })
    expect(scrubber.getAttribute('aria-valuetext')).toBe('Now')
    act(() => scrubber.focus())
    fireEvent.keyDown(scrubber, { key: 'PageUp' })
    fireEvent.keyDown(scrubber, { key: 'PageUp' })
    expect(scrubber.getAttribute('aria-valuenow')).toBe('300')
    expect(scrubber.getAttribute('aria-valuetext')).toBe('3:30 AM your time')
    expect(row('New York')?.textContent).toBe('New Yorkyesterday, −5h10:30 PMNight')
    expect(row('Tokyo')?.textContent).toContain('12:30 PM')
    fireEvent.click(screen.getByRole('button', { name: 'Back to now' }))
    expect(scrubber.getAttribute('aria-valuetext')).toBe('Now')
  })

  it('shades working hours on the scrubber, a row per clock', () => {
    render(<WorldClock zones={zones} timeZone="Europe/London" />)
    const bands = document.querySelectorAll('[data-slot=world-clock-band]')
    expect(bands).toHaveLength(4)
    // London at 22:30: today's 9 to 18 behind, and tomorrow's from 9 ahead.
    expect(bands[0]?.querySelectorAll('[data-slot=world-clock-work]')).toHaveLength(2)
  })
})
