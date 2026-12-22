/**
 * One voice of a sound: an oscillator, or filtered noise, shaped by a quick rise and a fall.
 * Times are in seconds from the moment the sound plays.
 */
export interface SoundLayer {
  /** An oscillator wave, or `noise` for a burst of filtered white noise. Default `sine`. */
  type?: OscillatorType | 'noise'
  /** Hz. The pitch of a wave, or the center of the band let through for noise. */
  freq: number
  /** Hz to glide to by the end. */
  to?: number
  /** Seconds after the sound starts. Default 0. */
  at?: number
  /** Seconds from start to silence. */
  duration: number
  /** Loudest point, 0 to 1, before the volumes. Default 0.2. */
  gain?: number
  /** Seconds to reach the loudest point. Default 0.005: a sharp edge without a click. */
  attack?: number
}

/** A sound is its layers, played together. */
export type Sound = SoundLayer[]

export interface PlayOptions {
  /** 0 to 1, times the master volume. Default 1. */
  volume?: number
  /** Multiplies every frequency: 2 is an octave up, 0.5 an octave down. Default 1. */
  pitch?: number
}

/** The built-in sounds, short and quiet, for the moments an interface makes them. */
export const sounds = {
  tap: [{ freq: 520, to: 260, duration: 0.05, gain: 0.25 }],
  click: [
    { type: 'noise', freq: 3200, duration: 0.02, gain: 0.35 },
    { type: 'square', freq: 1800, duration: 0.012, gain: 0.04 },
  ],
  'toggle-on': [
    { freq: 520, duration: 0.06 },
    { freq: 780, at: 0.05, duration: 0.09 },
  ],
  'toggle-off': [
    { freq: 780, duration: 0.06 },
    { freq: 520, at: 0.05, duration: 0.09 },
  ],
  success: [
    { type: 'triangle', freq: 523, duration: 0.16, gain: 0.18 },
    { type: 'triangle', freq: 659, at: 0.07, duration: 0.16, gain: 0.18 },
    { type: 'triangle', freq: 784, at: 0.14, duration: 0.3, gain: 0.18 },
  ],
  error: [
    { type: 'triangle', freq: 220, to: 185, duration: 0.14, gain: 0.3 },
    { type: 'triangle', freq: 185, to: 150, at: 0.13, duration: 0.2, gain: 0.3 },
  ],
  notify: [
    { freq: 988, duration: 0.25, gain: 0.16 },
    { freq: 1319, at: 0.1, duration: 0.5, gain: 0.16 },
  ],
  pop: [{ freq: 400, to: 900, duration: 0.07, gain: 0.25, attack: 0.002 }],
  swipe: [{ type: 'noise', freq: 800, to: 3200, duration: 0.18, gain: 0.25, attack: 0.06 }],
  keypress: [
    { type: 'noise', freq: 4000, duration: 0.015, gain: 0.15 },
    { freq: 250, duration: 0.02, gain: 0.08 },
  ],
  hover: [{ freq: 1200, duration: 0.015, gain: 0.05, attack: 0.002 }],
} satisfies Record<string, Sound>

export type SoundName = keyof typeof sounds

const STORAGE_KEY = 'uiness:sound'

let enabled: boolean | undefined
let volume = 1
let context: AudioContext | undefined
let noise: AudioBuffer | undefined
const listeners = new Set<() => void>()

/** Whether sounds play. Off until turned on: the visitor's choice is kept in localStorage. */
export function isSoundEnabled() {
  if (enabled === undefined) {
    try {
      enabled = typeof window !== 'undefined' && localStorage.getItem(STORAGE_KEY) === 'on'
    } catch {
      // Storage can be blocked (private modes, sandboxed frames): stay off.
      enabled = false
    }
  }
  return enabled
}

/** Turns every sound on or off, and remembers it for the next visit. */
export function setSoundEnabled(on: boolean) {
  if (on === isSoundEnabled()) return
  enabled = on
  try {
    localStorage.setItem(STORAGE_KEY, on ? 'on' : 'off')
  } catch {
    // Not kept, but the choice still holds for this page.
  }
  for (const listener of listeners) listener()
}

/** The master volume, 0 to 1. */
export function getSoundVolume() {
  return volume
}

/** Sets the master volume, 0 to 1, for every sound played after. */
export function setSoundVolume(value: number) {
  volume = Math.min(1, Math.max(0, value))
  for (const listener of listeners) listener()
}

/** Calls `listener` when sounds are turned on or off or the volume changes. Returns the unsubscribe. */
export function subscribeSound(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/**
 * The audio context, made on the first sound. Browsers only let audio start after the
 * visitor has interacted with the page, so until then there is none and nothing plays.
 */
function audio() {
  if (!context) {
    if (typeof AudioContext === 'undefined') return
    if (typeof navigator !== 'undefined' && navigator.userActivation?.hasBeenActive === false)
      return
    context = new AudioContext()
  }
  if (context.state === 'suspended') void context.resume()
  return context
}

/** One second of white noise, made once and reused by every noise layer. */
function noiseBuffer(ctx: AudioContext) {
  if (!noise) {
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
    const data = noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  }
  return noise
}

/**
 * Plays a built-in sound by name, or one of your own. Does nothing when sounds are off, on
 * the server, or before the visitor has interacted with the page.
 */
export function play(sound: SoundName | Sound, options: PlayOptions = {}) {
  if (!isSoundEnabled()) return
  const layers: Sound = typeof sound === 'string' ? sounds[sound] : sound
  const loudness = (options.volume ?? 1) * volume
  if (!layers || loudness <= 0) return
  const ctx = audio()
  if (!ctx) return
  const pitch = options.pitch ?? 1
  const now = ctx.currentTime
  for (const layer of layers) {
    const start = now + (layer.at ?? 0)
    const end = start + layer.duration
    const peak = (layer.gain ?? 0.2) * loudness
    const envelope = ctx.createGain()
    envelope.gain.setValueAtTime(0, start)
    envelope.gain.linearRampToValueAtTime(peak, start + (layer.attack ?? 0.005))
    // Exponential falls sound natural but cannot reach 0, so they stop just above it.
    envelope.gain.exponentialRampToValueAtTime(0.0001, end)
    envelope.connect(ctx.destination)

    let source: AudioScheduledSourceNode
    let frequency: AudioParam
    if (layer.type === 'noise') {
      const buffer = ctx.createBufferSource()
      buffer.buffer = noiseBuffer(ctx)
      const filter = ctx.createBiquadFilter()
      filter.type = 'bandpass'
      buffer.connect(filter)
      filter.connect(envelope)
      source = buffer
      frequency = filter.frequency
    } else {
      const oscillator = ctx.createOscillator()
      oscillator.type = layer.type ?? 'sine'
      oscillator.connect(envelope)
      source = oscillator
      frequency = oscillator.frequency
    }
    frequency.setValueAtTime(layer.freq * pitch, start)
    if (layer.to) frequency.exponentialRampToValueAtTime(layer.to * pitch, end)
    source.start(start)
    source.stop(end + 0.02)
  }
}

/**
 * Your own set of sounds, played by name next to the built-in ones. A name of yours replaces
 * the built-in sound of the same name.
 *
 * ```ts
 * const playSound = createSoundscape({ coin: [{ type: 'square', freq: 988, duration: 0.08 }] })
 * playSound('coin')
 * ```
 */
export function createSoundscape<T extends Record<string, Sound>>(custom: T) {
  const all: Record<string, Sound> = { ...sounds, ...custom }
  return (name: SoundName | (keyof T & string), options?: PlayOptions) => {
    const sound = all[name]
    if (sound) play(sound, options)
  }
}
