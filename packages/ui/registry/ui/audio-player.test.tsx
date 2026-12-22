import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AudioPlayer, downsamplePeaks } from './audio-player'

// jsdom has media elements but does not play them: give them a clock and a duration.
beforeEach(() => {
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(function (
    this: HTMLMediaElement,
  ) {
    Object.defineProperty(this, 'paused', { configurable: true, value: false })
    this.dispatchEvent(new Event('play'))
    return Promise.resolve()
  })
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(function (
    this: HTMLMediaElement,
  ) {
    Object.defineProperty(this, 'paused', { configurable: true, value: true })
    this.dispatchEvent(new Event('pause'))
  })
})

afterEach(() => {
  vi.restoreAllMocks()
})

function setup(node = <AudioPlayer src="/a.wav" peaks={[0.2, 1, 0.5, 0.8]} />) {
  const view = render(node)
  const audio = view.container.querySelector('audio') as HTMLAudioElement
  let now = 0
  Object.defineProperty(audio, 'duration', { configurable: true, value: 90 })
  Object.defineProperty(audio, 'currentTime', {
    configurable: true,
    get: () => now,
    set: (value: number) => {
      now = value
    },
  })
  act(() => {
    audio.dispatchEvent(new Event('durationchange'))
  })
  return { ...view, audio, seek: screen.getByRole('slider', { name: 'Seek' }), time: () => now }
}

describe('downsamplePeaks', () => {
  it('keeps the loudest sample of each slice, across channels, scaled to 1', () => {
    const left = new Float32Array([0.125, -0.25, 0.0625, 0.125, 0, 0])
    const right = new Float32Array([0, 0, 0, -0.5, 0, 0.125])
    expect(downsamplePeaks([left, right], 3)).toEqual([0.5, 1, 0.25])
  })

  it('stays at zero for silence and never makes more bars than samples', () => {
    expect(downsamplePeaks([new Float32Array(4)], 2)).toEqual([0, 0])
    expect(downsamplePeaks([new Float32Array([0.5, 1])], 10)).toEqual([0.5, 1])
  })
})

describe('AudioPlayer', () => {
  it('draws the given peaks twice: the waveform and its played tint', () => {
    const { seek } = setup()
    expect(seek.querySelectorAll('span.rounded-full')).toHaveLength(8)
  })

  it('plays and pauses from its button and from Space on the waveform', async () => {
    const { audio, seek } = setup()
    fireEvent.click(screen.getByRole('button', { name: 'Play' }))
    expect(audio.play).toHaveBeenCalled()
    expect(await screen.findByRole('button', { name: 'Pause' })).toBeTruthy()
    fireEvent.keyDown(seek, { key: ' ' })
    expect(audio.pause).toHaveBeenCalled()
  })

  it('seeks five seconds with the arrows and reads the time out', () => {
    const { seek, time } = setup()
    fireEvent.keyDown(seek, { key: 'ArrowRight' })
    fireEvent.keyDown(seek, { key: 'ArrowRight' })
    expect(time()).toBe(10)
    fireEvent.keyDown(seek, { key: 'ArrowLeft' })
    expect(time()).toBe(5)
    expect(seek.getAttribute('aria-valuetext')).toBe('0:05 of 1:30')
    fireEvent.keyDown(seek, { key: 'End' })
    expect(time()).toBe(90)
    fireEvent.keyDown(seek, { key: 'ArrowRight' })
    expect(time()).toBe(90)
  })

  it('steps through 1×, 1.5× and 2×', () => {
    const { audio } = setup()
    fireEvent.click(screen.getByRole('button', { name: 'Playback speed 1×' }))
    expect(audio.playbackRate).toBe(1.5)
    act(() => {
      audio.dispatchEvent(new Event('ratechange'))
    })
    fireEvent.click(screen.getByRole('button', { name: 'Playback speed 1.5×' }))
    expect(audio.playbackRate).toBe(2)
  })

  it('falls back to a plain bar when the audio cannot be decoded', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('offline'))
    const { seek } = setup(<AudioPlayer src="/a.wav" />)
    await act(async () => {})
    expect(seek.querySelectorAll('span.rounded-full')).toHaveLength(0)
    expect(seek.querySelectorAll('div.h-1')).toHaveLength(2)
  })
})
