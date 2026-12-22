import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { formatDuration, parseDuration, Timer } from './timer'

const shown = () => screen.getByRole('timer', { name: 'Timer' }).textContent
const live = () => document.querySelector('[aria-live=polite]')?.textContent

describe('Timer', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('reads typed times', () => {
    expect(parseDuration('5')).toBe(300_000)
    expect(parseDuration('1:30')).toBe(90_000)
    expect(parseDuration('1:00:00')).toBe(3_600_000)
    expect(parseDuration('0')).toBeNull()
    expect(parseDuration('a:10')).toBeNull()
    expect(formatDuration(65_000)).toBe('1:05')
    expect(formatDuration(3_725_000)).toBe('1:02:05')
    expect(formatDuration(400)).toBe('0:01')
  })

  it('counts down, pauses and resets', () => {
    render(<Timer defaultDuration={90} />)
    expect(shown()).toBe('1:30')
    fireEvent.click(screen.getByRole('button', { name: 'Start' }))
    act(() => vi.advanceTimersByTime(10_000))
    expect(shown()).toBe('1:20')
    fireEvent.click(screen.getByRole('button', { name: 'Pause' }))
    act(() => vi.advanceTimersByTime(10_000))
    expect(shown()).toBe('1:20')
    fireEvent.click(screen.getByRole('button', { name: 'Reset' }))
    expect(shown()).toBe('1:30')
  })

  // The interval can be held back in a background tab; the time comes from the clock anyway.
  it('keeps time from the clock, not from ticks', () => {
    render(<Timer defaultDuration={60} />)
    fireEvent.click(screen.getByRole('button', { name: 'Start' }))
    act(() => {
      vi.setSystemTime(Date.now() + 25_000)
      vi.advanceTimersByTime(250)
    })
    expect(shown()).toBe('0:35')
  })

  it('takes a typed time and adds minutes with the chips', () => {
    render(<Timer />)
    const field = screen.getByRole('textbox', { name: 'Duration' })
    fireEvent.change(field, { target: { value: '2:15' } })
    fireEvent.keyDown(field, { key: 'Enter' })
    expect(shown()).toBe('2:15')
    fireEvent.click(screen.getByRole('button', { name: '+1 min' }))
    expect(shown()).toBe('3:15')
    fireEvent.change(field, { target: { value: 'soon' } })
    expect(field.getAttribute('aria-invalid')).toBe('true')
    fireEvent.blur(field)
    expect(shown()).toBe('3:15')
  })

  it('calls onComplete once at zero and says so', () => {
    const onComplete = vi.fn()
    render(<Timer defaultDuration={12} onComplete={onComplete} />)
    fireEvent.click(screen.getByRole('button', { name: 'Start' }))
    act(() => vi.advanceTimersByTime(2_500))
    expect(live()).toBe('10 seconds left')
    act(() => vi.advanceTimersByTime(20_000))
    expect(onComplete).toHaveBeenCalledTimes(1)
    expect(shown()).toBe('0:00')
    expect(live()).toBe('Time’s up')
    expect(screen.getByRole('button', { name: 'Start' }).getAttribute('aria-disabled')).toBe('true')
  })

  it('announces minutes, not every second', () => {
    render(<Timer defaultDuration={150} />)
    fireEvent.click(screen.getByRole('button', { name: 'Start' }))
    act(() => vi.advanceTimersByTime(20_000))
    expect(live()).toBe('')
    act(() => vi.advanceTimersByTime(10_000))
    expect(live()).toBe('2 minutes left')
  })
})
