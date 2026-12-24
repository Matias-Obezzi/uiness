import { act, render, screen } from '@testing-library/react'
import * as React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AudioVisualizer, bands } from './audio-visualizer'

const g = globalThis as Record<string, unknown>
const realMatchMedia = window.matchMedia
let createMediaElementSource: ReturnType<typeof vi.fn<(element: HTMLMediaElement) => void>>
let resume: ReturnType<typeof vi.fn<() => Promise<void>>>

beforeEach(() => {
  createMediaElementSource = vi.fn<(element: HTMLMediaElement) => void>()
  resume = vi.fn<() => Promise<void>>().mockResolvedValue(undefined)
  g.AudioContext = class {
    state = 'suspended'
    destination = {}
    resume = resume
    close = vi.fn().mockResolvedValue(undefined)
    createAnalyser = () => ({
      fftSize: 2048,
      frequencyBinCount: 1024,
      smoothingTimeConstant: 0.8,
      getByteFrequencyData: () => {},
      getByteTimeDomainData: () => {},
    })
    createMediaElementSource = (element: HTMLMediaElement) => {
      createMediaElementSource(element)
      return { context: this, connect: vi.fn(), disconnect: vi.fn() }
    }
    createMediaStreamSource = () => ({ context: this, connect: vi.fn(), disconnect: vi.fn() })
  }
})

afterEach(() => {
  delete g.AudioContext
  window.matchMedia = realMatchMedia
})

function Player({ variant }: { variant?: 'bars' | 'radial' }) {
  const audio = React.useRef<HTMLAudioElement>(null)
  return (
    <>
      {/* biome-ignore lint/a11y/useMediaCaption: test fixture */}
      <audio ref={audio} />
      <AudioVisualizer source={audio} variant={variant} />
    </>
  )
}

describe('AudioVisualizer', () => {
  it('spreads frequency bins into bars from 0 to 1, low notes getting more bars', () => {
    const bins = new Uint8Array(1024).fill(255)
    expect(bands(bins, 8)).toEqual(Array(8).fill(1))
    const quiet = bands(new Uint8Array(1024), 4)
    expect(quiet).toEqual([0, 0, 0, 0])
    const low = new Uint8Array(1024)
    low.fill(255, 0, 48)
    const result = bands(low, 8)
    expect(result[0]).toBe(1)
    expect(result[7]).toBe(0)
  })

  it('is a named image with a canvas, and the content goes in the middle', () => {
    render(
      <AudioVisualizer variant="radial" labels={{ visualizer: 'Música' }}>
        <img src="/cover.png" alt="Cover" />
      </AudioVisualizer>,
    )
    const visualizer = screen.getByRole('img', { name: 'Música' })
    expect(visualizer.dataset.variant).toBe('radial')
    expect(visualizer.querySelector('canvas')).toBeTruthy()
    expect(screen.getByAltText('Cover').closest('[data-slot=audio-visualizer-center]')).toBeTruthy()
  })

  it('routes an element into Web Audio only once, however often it mounts', () => {
    const audio = document.createElement('audio')
    const ref = { current: audio }
    const { unmount } = render(<AudioVisualizer source={ref} />)
    unmount()
    render(<AudioVisualizer source={ref} variant="wave" />)
    render(<AudioVisualizer source={ref} variant="dots" />)
    expect(createMediaElementSource).toHaveBeenCalledTimes(1)
  })

  it('draws only while the element plays, and wakes the audio on play', () => {
    render(<Player />)
    const visualizer = screen.getByRole('img')
    const audio = document.querySelector('audio') as HTMLAudioElement
    expect(visualizer.dataset.playing).toBeUndefined()
    Object.defineProperty(audio, 'paused', { configurable: true, value: false })
    act(() => {
      audio.dispatchEvent(new Event('play'))
    })
    expect(visualizer.dataset.playing).toBe('')
    expect(resume).toHaveBeenCalled()
    Object.defineProperty(audio, 'paused', { configurable: true, value: true })
    act(() => {
      audio.dispatchEvent(new Event('pause'))
    })
    expect(visualizer.dataset.playing).toBeUndefined()
  })

  it('draws a microphone stream without sending it to the speakers', () => {
    const stream = {} as MediaStream
    render(<AudioVisualizer source={stream} variant="line" />)
    expect(screen.getByRole('img').dataset.playing).toBe('')
  })

  it('is a calm level meter with reduced motion', () => {
    window.matchMedia = ((query: string) => ({
      matches: query.includes('reduce'),
      addEventListener() {},
      removeEventListener() {},
    })) as unknown as typeof window.matchMedia
    render(<Player />)
    const visualizer = screen.getByRole('img')
    expect(visualizer.querySelector('canvas')).toBeNull()
    expect(visualizer.querySelector('[data-slot=audio-visualizer-meter]')).toBeTruthy()
  })
})
