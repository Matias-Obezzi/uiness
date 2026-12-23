import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AnimationScrubber } from './animation-scrubber'

/** Just enough of an Animation for the bar: jsdom has no Web Animations. */
function fake(duration: number, { delay = 0, iterations = 1 } = {}) {
  const a = {
    currentTime: 0 as number | null,
    playbackRate: 1,
    playState: 'running' as AnimationPlayState,
    play: vi.fn(() => {
      a.playState = 'running'
    }),
    pause: vi.fn(() => {
      a.playState = 'paused'
    }),
    effect: {
      getComputedTiming: () => ({ delay, duration, endTime: delay + duration * iterations }),
    },
  }
  return a
}

let animations: ReturnType<typeof fake>[] = []
let frames: FrameRequestCallback[] = []
const flush = () =>
  act(() => {
    for (const cb of frames.splice(0)) cb(0)
  })

beforeEach(() => {
  animations = [fake(1000, { delay: 200 }), fake(500, { iterations: Number.POSITIVE_INFINITY })]
  frames = []
  Object.defineProperty(HTMLElement.prototype, 'getAnimations', {
    configurable: true,
    value: () => animations,
  })
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => frames.push(cb))
  vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {})
})

afterEach(() => {
  delete (HTMLElement.prototype as Partial<HTMLElement>).getAnimations
  vi.restoreAllMocks()
})

function setup() {
  render(
    <AnimationScrubber>
      <p>Moving</p>
    </AnimationScrubber>,
  )
  return screen.getByRole('slider', { name: 'Scrub' })
}

describe('AnimationScrubber', () => {
  it('scrubs as far as the longest animation, one iteration for one that repeats', () => {
    const slider = setup()
    expect(slider.getAttribute('aria-valuemax')).toBe('1200')
    expect(slider.getAttribute('aria-valuetext')).toBe('0.00s of 1.20s')
    expect(screen.getByRole('group', { name: 'Animation controls' })).toBeTruthy()
  })

  it('pauses and plays every animation inside', () => {
    setup()
    fireEvent.click(screen.getByRole('button', { name: 'Pause' }))
    for (const a of animations) expect(a.pause).toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Play' }))
    for (const a of animations) expect(a.play).toHaveBeenCalled()
  })

  it('slows them all down', () => {
    setup()
    const quarter = screen.getByRole('button', { name: '0.25×' })
    fireEvent.click(quarter)
    expect(quarter.getAttribute('aria-pressed')).toBe('true')
    expect(animations.map((a) => a.playbackRate)).toEqual([0.25, 0.25])
  })

  it('scrubs from the keyboard and plays on again when the key is let go', () => {
    const slider = setup()
    fireEvent.keyDown(slider, { key: 'End' })
    expect(animations.map((a) => a.currentTime)).toEqual([1200, 1200])
    expect(animations[0]?.pause).toHaveBeenCalled()
    fireEvent.keyUp(slider, { key: 'End' })
    // The finite one is over and stays on its last frame; the endless one carries on.
    expect(animations[0]?.play).not.toHaveBeenCalled()
    expect(animations[1]?.play).toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Pause' })).toBeTruthy()
  })

  it('scrubs with the pointer and stays paused if it was paused', () => {
    const slider = setup()
    vi.spyOn(slider, 'getBoundingClientRect').mockReturnValue({
      left: 0,
      width: 100,
    } as DOMRect)
    fireEvent.click(screen.getByRole('button', { name: 'Pause' }))
    fireEvent.pointerDown(slider, { clientX: 50 })
    expect(animations.map((a) => a.currentTime)).toEqual([600, 600])
    fireEvent.pointerMove(slider, { clientX: 25 })
    expect(animations[1]?.currentTime).toBe(300)
    fireEvent.pointerUp(slider)
    expect(animations[1]?.play).not.toHaveBeenCalled()
    expect(slider.getAttribute('aria-valuetext')).toBe('0.30s of 1.20s')
  })

  it('gives an animation that starts later the current speed and pause', () => {
    setup()
    fireEvent.click(screen.getByRole('button', { name: '0.5×' }))
    fireEvent.click(screen.getByRole('button', { name: 'Pause' }))
    const late = fake(2000)
    animations.push(late)
    fireEvent.animationStart(screen.getByText('Moving'))
    flush()
    expect(late.playbackRate).toBe(0.5)
    expect(late.pause).toHaveBeenCalled()
    expect(screen.getByRole('slider', { name: 'Scrub' }).getAttribute('aria-valuemax')).toBe('2000')
  })
})
