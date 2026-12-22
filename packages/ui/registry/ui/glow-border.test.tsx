import { render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { GlowBorder } from './glow-border'

afterEach(() => {
  vi.restoreAllMocks()
  vi.useRealTimers()
})

function stubAnimate() {
  const runs: {
    play: ReturnType<typeof vi.fn>
    pause: ReturnType<typeof vi.fn>
    cancel: ReturnType<typeof vi.fn>
  }[] = []
  Element.prototype.animate = vi.fn(() => {
    const run = { play: vi.fn(), pause: vi.fn(), cancel: vi.fn() }
    runs.push(run)
    return run as unknown as Animation
  })
  return runs
}

describe('GlowBorder', () => {
  it('keeps the child as is, with the light hidden from screen readers', () => {
    render(
      <GlowBorder>
        <textarea aria-label="Message" className="rounded-2xl" />
      </GlowBorder>,
    )
    const field = screen.getByRole('textbox', { name: 'Message' })
    const root = field.parentElement as HTMLElement
    expect(root.getAttribute('data-slot')).toBe('glow-border')
    expect(root.hasAttribute('data-active')).toBe(true)
    expect(root.querySelectorAll(':scope > [aria-hidden=true]')).toHaveLength(2)
  })

  it('orbits while active, and rests once it has faded out', () => {
    vi.useFakeTimers()
    const runs = stubAnimate()
    const { rerender } = render(
      <GlowBorder active>
        <div />
      </GlowBorder>,
    )
    // The band and the glow each orbit.
    expect(runs).toHaveLength(2)
    rerender(
      <GlowBorder active={false}>
        <div />
      </GlowBorder>,
    )
    expect(runs[0]?.cancel).not.toHaveBeenCalled()
    expect(runs[0]?.pause).not.toHaveBeenCalled()
    vi.advanceTimersByTime(700)
    expect(runs.every((run) => run.pause.mock.calls.length === 1)).toBe(true)
    rerender(
      <GlowBorder active>
        <div />
      </GlowBorder>,
    )
    // Played on mount and again now.
    expect(runs.every((run) => run.play.mock.calls.length === 2)).toBe(true)
  })
})
