import { act, render, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

type Call = [string, ...number[]]

/** An AudioParam that records what is scheduled on it. */
function param() {
  const calls: Call[] = []
  return {
    calls,
    value: 0,
    setValueAtTime: (v: number, t: number) => calls.push(['set', v, t]),
    linearRampToValueAtTime: (v: number, t: number) => calls.push(['linear', v, t]),
    exponentialRampToValueAtTime: (v: number, t: number) => calls.push(['exp', v, t]),
  }
}

const node = () => ({ connect: vi.fn() })

/** Enough of the Web Audio API to see what a sound schedules, without making any. */
class FakeAudioContext {
  static made: FakeAudioContext[] = []
  state = 'running'
  currentTime = 10
  sampleRate = 100
  destination = {}
  gains: ReturnType<typeof param>[] = []
  oscillators: {
    type: string
    frequency: ReturnType<typeof param>
    start: unknown
    stop: unknown
  }[] = []
  filters: { frequency: ReturnType<typeof param> }[] = []
  resume = vi.fn(async () => {
    this.state = 'running'
  })
  constructor() {
    FakeAudioContext.made.push(this)
  }
  createGain() {
    const gain = param()
    this.gains.push(gain)
    return { ...node(), gain }
  }
  createOscillator() {
    const oscillator = {
      ...node(),
      type: 'sine',
      frequency: param(),
      start: vi.fn(),
      stop: vi.fn(),
    }
    this.oscillators.push(oscillator)
    return oscillator
  }
  createBiquadFilter() {
    const filter = { ...node(), type: 'lowpass', frequency: param() }
    this.filters.push(filter)
    return filter
  }
  createBufferSource() {
    return { ...node(), buffer: null, start: vi.fn(), stop: vi.fn() }
  }
  createBuffer(_channels: number, length: number) {
    const data = new Float32Array(length)
    return { getChannelData: () => data }
  }
}

/** A fresh copy of the module, so each test starts with no context and nothing stored. */
async function load() {
  vi.resetModules()
  return {
    ...(await import('./index')),
    ...(await import('./react')),
  }
}

const peak = (ctx: FakeAudioContext, i = 0) => ctx.gains[i]?.calls[1]?.[1]

beforeEach(() => {
  localStorage.clear()
  FakeAudioContext.made = []
  vi.stubGlobal('AudioContext', FakeAudioContext)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('enabled', () => {
  it('is off by default and plays nothing, without making a context', async () => {
    const sound = await load()
    expect(sound.isSoundEnabled()).toBe(false)
    sound.play('tap')
    expect(FakeAudioContext.made).toHaveLength(0)
  })

  it('remembers the choice in localStorage for the next visit', async () => {
    let sound = await load()
    sound.setSoundEnabled(true)
    expect(localStorage.getItem('uiness:sound')).toBe('on')
    sound = await load()
    expect(sound.isSoundEnabled()).toBe(true)
    sound.setSoundEnabled(false)
    sound = await load()
    expect(sound.isSoundEnabled()).toBe(false)
  })

  it('stays off when storage is blocked', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    const sound = await load()
    expect(sound.isSoundEnabled()).toBe(false)
    vi.restoreAllMocks()
  })

  it('tells subscribers when it changes', async () => {
    const sound = await load()
    const listener = vi.fn()
    const stop = sound.subscribeSound(listener)
    sound.setSoundEnabled(true)
    sound.setSoundEnabled(true)
    expect(listener).toHaveBeenCalledOnce()
    stop()
    sound.setSoundEnabled(false)
    expect(listener).toHaveBeenCalledOnce()
  })
})

describe('play', () => {
  it('makes one context on the first sound and reuses it', async () => {
    const sound = await load()
    sound.setSoundEnabled(true)
    sound.play('tap')
    sound.play('pop')
    expect(FakeAudioContext.made).toHaveLength(1)
  })

  it('waits for the visitor to interact with the page', async () => {
    vi.stubGlobal('navigator', { userActivation: { hasBeenActive: false } })
    const sound = await load()
    sound.setSoundEnabled(true)
    sound.play('tap')
    expect(FakeAudioContext.made).toHaveLength(0)
  })

  it('resumes a suspended context', async () => {
    const sound = await load()
    sound.setSoundEnabled(true)
    sound.play('tap')
    const ctx = FakeAudioContext.made[0] as FakeAudioContext
    ctx.state = 'suspended'
    sound.play('tap')
    expect(ctx.resume).toHaveBeenCalledOnce()
  })

  it('shapes each layer with a rise and a fall from now', async () => {
    const sound = await load()
    sound.setSoundEnabled(true)
    sound.play([{ freq: 440, to: 220, at: 0.5, duration: 1, gain: 0.5, attack: 0.1 }])
    const ctx = FakeAudioContext.made[0] as FakeAudioContext
    expect(ctx.gains[0]?.calls).toEqual([
      ['set', 0, 10.5],
      ['linear', 0.5, 10.6],
      ['exp', 0.0001, 11.5],
    ])
    expect(ctx.oscillators[0]?.frequency.calls).toEqual([
      ['set', 440, 10.5],
      ['exp', 220, 11.5],
    ])
    expect(ctx.oscillators[0]?.start).toHaveBeenCalledWith(10.5)
  })

  it('multiplies the layer gain by the call volume and the master volume', async () => {
    const sound = await load()
    sound.setSoundEnabled(true)
    sound.setSoundVolume(0.5)
    sound.play([{ freq: 440, duration: 0.1, gain: 0.4 }], { volume: 0.5 })
    expect(peak(FakeAudioContext.made[0] as FakeAudioContext)).toBeCloseTo(0.1)
  })

  it('keeps the master volume between 0 and 1, and plays nothing at 0', async () => {
    const sound = await load()
    sound.setSoundVolume(3)
    expect(sound.getSoundVolume()).toBe(1)
    sound.setSoundVolume(-1)
    expect(sound.getSoundVolume()).toBe(0)
    sound.setSoundEnabled(true)
    sound.play('tap')
    expect(FakeAudioContext.made).toHaveLength(0)
  })

  it('shifts every frequency by pitch', async () => {
    const sound = await load()
    sound.setSoundEnabled(true)
    sound.play('swipe', { pitch: 2 })
    const ctx = FakeAudioContext.made[0] as FakeAudioContext
    // swipe is noise: its band moves instead of an oscillator.
    expect(ctx.oscillators).toHaveLength(0)
    expect(ctx.filters[0]?.frequency.calls[0]?.[1]).toBe(1600)
  })

  it('plays every built-in sound', async () => {
    const sound = await load()
    sound.setSoundEnabled(true)
    for (const name of Object.keys(sound.sounds) as (keyof typeof sound.sounds)[]) {
      expect(() => sound.play(name)).not.toThrow()
    }
    const ctx = FakeAudioContext.made[0] as FakeAudioContext
    expect(ctx.gains.length).toBeGreaterThanOrEqual(Object.keys(sound.sounds).length)
  })

  it('does nothing without the Web Audio API, as on a server', async () => {
    vi.stubGlobal('AudioContext', undefined)
    const sound = await load()
    sound.setSoundEnabled(true)
    expect(() => sound.play('tap')).not.toThrow()
  })
})

describe('createSoundscape', () => {
  it('plays your sounds and the built-in ones by name', async () => {
    const sound = await load()
    sound.setSoundEnabled(true)
    const playSound = sound.createSoundscape({ coin: [{ freq: 988, duration: 0.08 }] })
    playSound('coin')
    const ctx = FakeAudioContext.made[0] as FakeAudioContext
    expect(ctx.oscillators[0]?.frequency.calls[0]?.[1]).toBe(988)
    playSound('tap')
    expect(ctx.oscillators[1]?.frequency.calls[0]?.[1]).toBe(520)
  })
})

describe('react', () => {
  it('useSound plays with its options, overridden per call', async () => {
    const sound = await load()
    sound.setSoundEnabled(true)
    const { result } = renderHook(() =>
      sound.useSound([{ freq: 440, duration: 0.1, gain: 1 }], { volume: 0.5 }),
    )
    result.current()
    result.current({ volume: 0.25 })
    const ctx = FakeAudioContext.made[0] as FakeAudioContext
    expect(peak(ctx, 0)).toBeCloseTo(0.5)
    expect(peak(ctx, 1)).toBeCloseTo(0.25)
  })

  it('useSoundEnabled follows changes made anywhere', async () => {
    const sound = await load()
    const { result } = renderHook(() => sound.useSoundEnabled())
    expect(result.current[0]).toBe(false)
    act(() => sound.setSoundEnabled(true))
    expect(result.current[0]).toBe(true)
  })

  it('SoundProvider sets sounds and the volume from props', async () => {
    const sound = await load()
    const { rerender } = render(<sound.SoundProvider enabled volume={0.3} />)
    expect(sound.isSoundEnabled()).toBe(true)
    expect(sound.getSoundVolume()).toBe(0.3)
    rerender(<sound.SoundProvider enabled={false} />)
    expect(sound.isSoundEnabled()).toBe(false)
  })
})
