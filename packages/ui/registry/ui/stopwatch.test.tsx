import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { formatElapsed, Stopwatch } from './stopwatch'

const shown = () => screen.getByRole('timer', { name: 'Stopwatch' }).textContent
const live = () => document.querySelector('[aria-live=polite]')?.textContent
const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms))

describe('Stopwatch', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('formats centiseconds and hours', () => {
    expect(formatElapsed(65_429)).toBe('1:05.42')
    expect(formatElapsed(3_723_450)).toBe('1:02:03.45')
  })

  it('starts, stops and resets', () => {
    render(<Stopwatch />)
    expect(shown()).toBe('0:00.00')
    fireEvent.click(screen.getByRole('button', { name: 'Start' }))
    wait(1_500)
    fireEvent.click(screen.getByRole('button', { name: 'Stop' }))
    expect(shown()).toBe('0:01.50')
    expect(live()).toBe('Stopped at 0:01.50')
    wait(5_000)
    expect(shown()).toBe('0:01.50')
    fireEvent.click(screen.getByRole('button', { name: 'Reset' }))
    expect(shown()).toBe('0:00.00')
  })

  it('lists laps with split and total, marking the fastest and slowest', () => {
    render(<Stopwatch />)
    fireEvent.click(screen.getByRole('button', { name: 'Start' }))
    for (const ms of [2_000, 1_000, 3_000]) {
      wait(ms)
      fireEvent.click(screen.getByRole('button', { name: 'Lap' }))
    }
    expect(live()).toBe('Lap 3: 0:03.00')
    const rows = [...document.querySelectorAll('[data-slot=stopwatch-lap]')]
    // Newest first.
    expect(rows.map((row) => row.textContent)).toEqual([
      '3Slowest0:03.000:06.00',
      '2Fastest0:01.000:03.00',
      '10:02.000:02.00',
    ])
    expect(rows[0]?.getAttribute('data-mark')).toBe('slowest')
    expect(rows[1]?.getAttribute('data-mark')).toBe('fastest')
  })

  it('works from the keyboard while focus is inside', () => {
    render(<Stopwatch />)
    const group = screen.getByRole('group', { name: 'Stopwatch' })
    fireEvent.keyDown(group, { key: ' ' })
    wait(1_000)
    fireEvent.keyDown(group, { key: 'l' })
    expect(document.querySelectorAll('[data-slot=stopwatch-lap]')).toHaveLength(1)
    fireEvent.keyDown(group, { key: ' ' })
    expect(shown()).toBe('0:01.00')
    fireEvent.keyDown(group, { key: 'r' })
    expect(shown()).toBe('0:00.00')
    expect(document.querySelectorAll('[data-slot=stopwatch-lap]')).toHaveLength(0)
    expect(screen.getByRole('button', { name: 'Start' }).getAttribute('aria-keyshortcuts')).toBe(
      'Space',
    )
  })
})
