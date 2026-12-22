import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SocialProof, timeAgo } from './social-proof'

const NOW = new Date('2026-12-01T12:00:00Z').getTime()
const events = [
  { name: 'Ana', location: 'Lisbon', action: 'started a trial', time: NOW - 2 * 60_000 },
  { name: 'Kenji', action: 'bought the Pro plan', time: NOW - 3 * 3_600_000 },
]
const item = () => document.querySelector('[data-slot=social-proof-item]')

describe('SocialProof', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(NOW)
  })
  afterEach(() => {
    vi.useRealTimers()
    window.sessionStorage.clear()
  })

  it('formats how long ago, in the largest unit that fits', () => {
    expect(timeAgo(NOW - 2 * 60_000, NOW, 'en')).toBe('2 min. ago')
    expect(timeAgo(NOW - 3 * 3_600_000, NOW, 'en')).toBe('3 hr. ago')
    expect(timeAgo(NOW, NOW, 'en')).toBe('now')
    expect(timeAgo(NOW - 2 * 86_400_000, NOW, 'es')).toBe('anteayer')
  })

  it('shows the events one at a time, up to max per visit', () => {
    render(<SocialProof events={events} interval={1000} duration={2000} max={2} />)
    expect(item()).toBeNull()
    act(() => vi.advanceTimersByTime(1000))
    expect(
      screen.getByRole('group', { name: 'Recent activity' }).querySelector('p')?.textContent,
    ).toBe('Ana from Lisbon started a trial · 2 min. ago')
    act(() => vi.advanceTimersByTime(2000)) // leaving
    act(() => vi.advanceTimersByTime(1000)) // gone
    expect(item()).toBeNull()
    act(() => vi.advanceTimersByTime(1000))
    expect(item()?.textContent).toContain('Kenji bought the Pro plan')
    act(() => vi.advanceTimersByTime(2000))
    act(() => vi.advanceTimersByTime(1000))
    act(() => vi.advanceTimersByTime(20_000))
    expect(item()).toBeNull()
    expect(window.sessionStorage.getItem('uiness-social-proof:default:shown')).toBe('2')
  })

  it('keeps a popup while hovered', () => {
    render(<SocialProof events={events} interval={1000} duration={2000} />)
    act(() => vi.advanceTimersByTime(1000))
    fireEvent.pointerEnter(item() as Element, { pointerType: 'mouse' })
    act(() => vi.advanceTimersByTime(10_000))
    expect(item()?.getAttribute('data-state')).toBe('showing')
    fireEvent.pointerLeave(item() as Element)
    act(() => vi.advanceTimersByTime(2000))
    expect(item()?.getAttribute('data-state')).toBe('leaving')
  })

  it('stops for the session when closed', () => {
    const { unmount } = render(<SocialProof events={events} interval={1000} />)
    act(() => vi.advanceTimersByTime(1000))
    fireEvent.click(screen.getByRole('button', { name: 'Hide recent activity' }))
    expect(item()).toBeNull()
    act(() => vi.advanceTimersByTime(60_000))
    expect(item()).toBeNull()
    unmount()
    render(<SocialProof events={events} interval={1000} />)
    act(() => vi.advanceTimersByTime(60_000))
    expect(item()).toBeNull()
  })

  // Popups that come by themselves are not read out unless asked for.
  it('announces only when asked to', () => {
    const { rerender } = render(<SocialProof events={events} />)
    const live = document.querySelector('[data-slot=social-proof]')
    expect(live?.getAttribute('aria-live')).toBe('off')
    rerender(<SocialProof events={events} announce />)
    expect(live?.getAttribute('aria-live')).toBe('polite')
  })
})
