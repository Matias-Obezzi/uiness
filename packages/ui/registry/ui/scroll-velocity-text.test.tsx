import { act, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { lean, ScrollVelocityText } from './scroll-velocity-text'

let frames: FrameRequestCallback[] = []
let now = 0

/** Runs the next animation frame, `ms` after the last one. */
function step(ms = 16) {
  now += ms
  const queued = frames
  frames = []
  act(() => {
    for (const run of queued) run(now)
  })
}

function scrollTo(y: number) {
  Object.defineProperty(window, 'scrollY', { configurable: true, value: y })
  act(() => {
    window.dispatchEvent(new Event('scroll'))
  })
}

beforeEach(() => {
  frames = []
  now = 0
  vi.spyOn(performance, 'now').mockImplementation(() => now)
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => frames.push(cb))
  vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {})
})

afterEach(() => {
  vi.restoreAllMocks()
  scrollTo(0)
})

describe('ScrollVelocityText', () => {
  it('leans with the scroll and settles upright once it stops', () => {
    render(
      <ScrollVelocityText asChild>
        <h2>Fast</h2>
      </ScrollVelocityText>,
    )
    const heading = screen.getByRole('heading', { name: 'Fast' })
    expect(heading.getAttribute('data-slot')).toBe('scroll-velocity-text')

    scrollTo(40)
    step()
    expect(heading.style.transform).toMatch(/^skewY\(-[\d.]+deg\) scaleY\(1\.\d+\)$/)

    // The page stops: it eases back and then lets go of the transform.
    for (let i = 0; i < 120 && frames.length; i++) step()
    expect(heading.style.transform).toBe('')
    expect(frames).toHaveLength(0)
  })

  it('leans the other way going up, and not at all with intensity 0', () => {
    expect(lean(-1500)).toBeCloseTo(-lean(1500))
    expect(lean(10_000)).toBe(1)
    render(<ScrollVelocityText intensity={0}>Still</ScrollVelocityText>)
    scrollTo(300)
    expect(frames).toHaveLength(0)
  })
})
