import { act, fireEvent, render, screen } from '@testing-library/react'
import * as React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  formatTimecode,
  MotionTimeline,
  type MotionTimelineProps,
  type TimelineTrack,
  valueAt,
} from './motion-timeline'

const tracks: TimelineTrack[] = [
  {
    id: 'logo-opacity',
    layer: 'Logo',
    property: 'opacity',
    keyframes: [
      { id: 'a', time: 0, value: 0 },
      { id: 'b', time: 1, value: 1, easing: 'ease-in' },
    ],
  },
  {
    id: 'title-scale',
    layer: 'Title',
    property: 'scale',
    keyframes: [{ id: 'c', time: 2, value: 1.5, easing: 'step' }],
  },
]

/** Holds the state like an app would, and reports every change. */
function Harness(props: Partial<MotionTimelineProps> & { spy?: (t: TimelineTrack[]) => void }) {
  const { spy, ...rest } = props
  const [value, setValue] = React.useState(tracks)
  const [time, setTime] = React.useState(props.time ?? 0)
  return (
    <MotionTimeline
      tracks={value}
      onTracksChange={(next) => {
        setValue(next)
        spy?.(next)
      }}
      time={time}
      onTimeChange={setTime}
      duration={3}
      {...rest}
    />
  )
}

const key = (name: RegExp) => screen.getByRole('button', { name })
const keyTime = (spy: ReturnType<typeof vi.fn>, id: string) =>
  ((spy.mock.lastCall?.[0] ?? []) as TimelineTrack[])
    .flatMap((t) => t.keyframes)
    .find((k) => k.id === id)?.time

afterEach(() => {
  vi.restoreAllMocks()
})

describe('valueAt', () => {
  const keys = tracks[0]?.keyframes ?? []
  it('holds the end values outside the keys and eases between them', () => {
    expect(valueAt(keys, -1)).toBe(0)
    expect(valueAt(keys, 5)).toBe(1)
    expect(valueAt(keys, 0.5)).toBe(0.5)
    expect(valueAt([...keys, { id: 'z', time: 2, value: 0 }], 1.5)).toBe(0.75)
  })

  it('holds a step key until the next one', () => {
    const step = [
      { id: 'x', time: 0, value: 2, easing: 'step' as const },
      { id: 'y', time: 1, value: 4 },
    ]
    expect(valueAt(step, 0.99)).toBe(2)
    expect(valueAt(step, 1)).toBe(4)
    expect(valueAt([], 1)).toBe(0)
  })
})

describe('formatTimecode', () => {
  it('writes seconds and frames, with minutes past one', () => {
    expect(formatTimecode(1.4, 30)).toBe('01:12')
    expect(formatTimecode(75.5, 24)).toBe('1:15:12')
  })
})

describe('MotionTimeline', () => {
  it('draws keys as buttons that read their track, value, time and easing', () => {
    render(<Harness />)
    expect(key(/Logo · opacity: 1 at 01:00, ease in/)).toBeTruthy()
    expect(key(/Title · scale: 1.5 at 02:00, hold/)).toBeTruthy()
    expect(screen.getByRole('slider', { name: 'Time' }).getAttribute('aria-valuetext')).toBe(
      '00:00',
    )
  })

  it('moves the playhead from the ruler by frames, seconds and to the ends', () => {
    const onTimeChange = vi.fn()
    render(<MotionTimeline tracks={tracks} duration={3} onTimeChange={onTimeChange} />)
    const ruler = screen.getByRole('slider', { name: 'Time' })
    fireEvent.keyDown(ruler, { key: 'ArrowRight' })
    expect(onTimeChange).toHaveBeenLastCalledWith(1 / 30)
    fireEvent.keyDown(ruler, { key: 'ArrowRight', shiftKey: true })
    expect(onTimeChange).toHaveBeenLastCalledWith(1 + 1 / 30)
    fireEvent.keyDown(ruler, { key: 'End' })
    expect(onTimeChange).toHaveBeenLastCalledWith(3)
    expect(ruler.getAttribute('aria-valuetext')).toBe('03:00')
    fireEvent.keyDown(ruler, { key: 'Home' })
    expect(onTimeChange).toHaveBeenLastCalledWith(0)
  })

  it('plays and pauses from the button and from Space', () => {
    const onPlayingChange = vi.fn()
    render(<MotionTimeline tracks={tracks} duration={3} onPlayingChange={onPlayingChange} />)
    fireEvent.click(screen.getByRole('button', { name: 'Play' }))
    expect(onPlayingChange).toHaveBeenLastCalledWith(true)
    fireEvent.keyDown(screen.getByRole('slider', { name: 'Time' }), { key: ' ' })
    expect(onPlayingChange).toHaveBeenLastCalledWith(false)
  })

  it('advances while playing, wraps with loop on and stops at the end with it off', () => {
    const frames: FrameRequestCallback[] = []
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => frames.push(cb))
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {})
    vi.spyOn(performance, 'now').mockReturnValue(0)
    const onTimeChange = vi.fn()
    const onPlayingChange = vi.fn()
    const view = render(
      <MotionTimeline
        tracks={tracks}
        duration={3}
        time={2.5}
        playing
        onTimeChange={onTimeChange}
        onPlayingChange={onPlayingChange}
      />,
    )
    act(() => frames.shift()?.(250))
    expect(onTimeChange).toHaveBeenLastCalledWith(2.75)
    act(() => frames.shift()?.(1000))
    expect(onTimeChange.mock.lastCall?.[0]).toBeCloseTo(0.5)

    fireEvent.click(screen.getByRole('button', { name: 'Loop' }))
    view.rerender(
      <MotionTimeline
        tracks={tracks}
        duration={3}
        time={2.5}
        playing={false}
        onTimeChange={onTimeChange}
        onPlayingChange={onPlayingChange}
      />,
    )
    view.rerender(
      <MotionTimeline
        tracks={tracks}
        duration={3}
        time={2.5}
        playing
        onTimeChange={onTimeChange}
        onPlayingChange={onPlayingChange}
      />,
    )
    act(() => frames.pop()?.(1000))
    expect(onTimeChange).toHaveBeenLastCalledWith(3)
    expect(onPlayingChange).toHaveBeenLastCalledWith(false)
  })

  it('selects a key, nudges it a frame with the arrows and deletes it', () => {
    const spy = vi.fn()
    render(<Harness spy={spy} />)
    const b = key(/Logo · opacity: 1 at/)
    fireEvent.click(b)
    expect(b.getAttribute('aria-pressed')).toBe('true')
    fireEvent.keyDown(b, { key: 'ArrowRight' })
    expect(keyTime(spy, 'b')).toBeCloseTo(1 + 1 / 30)
    fireEvent.keyDown(key(/Logo · opacity: 1 at/), { key: 'ArrowLeft', shiftKey: true })
    expect(keyTime(spy, 'b')).toBeCloseTo(1 - 9 / 30)
    fireEvent.click(screen.getByRole('button', { name: 'Delete selected keyframes' }))
    expect(screen.queryByRole('button', { name: /Logo · opacity: 1 at/ })).toBeNull()
    expect(screen.getByRole('button', { name: 'Delete selected keyframes' })).toHaveProperty(
      'disabled',
      true,
    )
  })

  it('drags the selected keys together in time, snapped to frames and to other keys', () => {
    const spy = vi.fn()
    render(<Harness spy={spy} />)
    const a = key(/Logo · opacity: 0 at/)
    const b = key(/Logo · opacity: 1 at/)
    fireEvent.pointerDown(a, { clientX: 0 })
    fireEvent.pointerUp(a, { clientX: 0 })
    fireEvent.pointerDown(b, { clientX: 120, shiftKey: true })
    // 120px a second by default: 61px is just over half a second, snapped to a frame.
    fireEvent.pointerMove(b, { clientX: 181 })
    expect(keyTime(spy, 'a')).toBeCloseTo(0.5)
    expect(keyTime(spy, 'b')).toBeCloseTo(1.5)
    // 118px lands within a few pixels of the key at 2s, so it sticks to it.
    fireEvent.pointerMove(b, { clientX: 238 })
    expect(keyTime(spy, 'b')).toBe(2)
    expect(keyTime(spy, 'a')).toBeCloseTo(1)
    fireEvent.pointerUp(b)
  })

  it('adds a key at the playhead with the value the track has there', () => {
    const spy = vi.fn()
    render(<Harness spy={spy} time={0.5} />)
    fireEvent.click(
      screen.getByRole('button', { name: 'Add keyframe to Logo · opacity at the playhead' }),
    )
    const added = spy.mock.lastCall?.[0][0].keyframes[2]
    expect(added).toMatchObject({ time: 0.5, value: 0.5 })
    expect(key(/Logo · opacity: 0.5 at 00:15/).getAttribute('aria-pressed')).toBe('true')
  })

  it('folds a layer away', () => {
    render(<Harness />)
    const logo = screen.getByRole('button', { name: 'Logo' })
    expect(logo.getAttribute('aria-expanded')).toBe('true')
    fireEvent.click(logo)
    expect(logo.getAttribute('aria-expanded')).toBe('false')
    expect(screen.queryByRole('button', { name: /Logo · opacity/ })).toBeNull()
    expect(key(/Title · scale: /)).toBeTruthy()
  })
})
