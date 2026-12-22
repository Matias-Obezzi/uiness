'use client'

import { PauseIcon, PlayIcon } from 'lucide-react'
import * as React from 'react'
import { useLabels } from '@/lib/labels'
import { cn } from '@/lib/utils'

export interface AudioPlayerLabels {
  /** The player's name for screen readers. */
  player: string
  play: string
  pause: string
  seek: string
  /** The speed button, given the current rate. */
  speed: (rate: number) => string
  /** Where playback is, for the seek bar. */
  progress: (current: string, total: string) => string
}

export const defaultAudioPlayerLabels: AudioPlayerLabels = {
  player: 'Audio player',
  play: 'Play',
  pause: 'Pause',
  seek: 'Seek',
  speed: (rate) => `Playback speed ${rate}×`,
  progress: (current, total) => `${current} of ${total}`,
}

/** Bars drawn when the peaks are worked out from the audio. */
const BARS = 72
const RATES = [1, 1.5, 2]

const time = (seconds: number) => {
  if (!Number.isFinite(seconds)) return '0:00'
  const s = Math.max(0, Math.floor(seconds))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

/**
 * The loudest sample of each of `bars` equal slices across every channel, scaled so the loudest
 * slice is 1: quiet recordings still fill the bar.
 */
export function downsamplePeaks(channels: Float32Array[], bars: number) {
  const length = channels[0]?.length ?? 0
  const size = Math.max(1, Math.floor(length / bars))
  const peaks = Array.from({ length: Math.min(bars, length) }, (_, i) => {
    let peak = 0
    for (const data of channels) {
      for (let j = i * size; j < (i + 1) * size; j++) peak = Math.max(peak, Math.abs(data[j] ?? 0))
    }
    return peak
  })
  const top = Math.max(...peaks, 0)
  return top ? peaks.map((p) => p / top) : peaks
}

/** Decodes the file once to draw its waveform; null while it works or if it cannot. */
function useComputedPeaks(src: string | undefined, skip: boolean) {
  const [peaks, setPeaks] = React.useState<{ src: string; peaks: number[] } | null>(null)
  React.useEffect(() => {
    if (skip || !src) return
    let cancelled = false
    ;(async () => {
      // An offline context decodes without asking for the speakers, so no autoplay prompt.
      const context = new OfflineAudioContext(1, 1, 44100)
      const buffer = await context.decodeAudioData(await (await fetch(src)).arrayBuffer())
      const channels = Array.from({ length: buffer.numberOfChannels }, (_, i) =>
        buffer.getChannelData(i),
      )
      if (!cancelled) setPeaks({ src, peaks: downsamplePeaks(channels, BARS) })
    })().catch(() => {
      // Another origin without CORS, an odd format, no Web Audio: the plain bar stays.
    })
    return () => {
      cancelled = true
    }
  }, [src, skip])
  return peaks && peaks.src === src ? peaks.peaks : null
}

export interface AudioPlayerProps extends Omit<React.ComponentProps<'audio'>, 'controls'> {
  /**
   * The waveform, as heights from 0 to 1. Without it the player decodes `src` to draw one,
   * which needs the file to be same origin or served with CORS; failing that it shows a plain bar.
   */
  peaks?: number[]
  /** Classes for the `<audio>` element; `className` goes on the player. */
  audioClassName?: string
  labels?: Partial<AudioPlayerLabels>
}

const control =
  'relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))] inline-flex size-9 shrink-0 items-center justify-center rounded-md outline-none transition-colors hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50'

/**
 * A compact audio player whose seek bar is the waveform: the played part takes the primary
 * color, the pointer shows the time under it, and a click or a drag seeks. The waveform is a
 * slider for the keyboard: the arrows seek 5 seconds, Home and End jump to the ends and Space
 * plays. A button steps the speed through 1×, 1.5× and 2×.
 */
function AudioPlayer({
  peaks: peaksProp,
  src,
  className,
  audioClassName,
  labels: labelsProp,
  children,
  ...props
}: AudioPlayerProps) {
  const labels = useLabels('audio-player', defaultAudioPlayerLabels, labelsProp)
  const audioRef = React.useRef<HTMLAudioElement>(null)
  const computed = useComputedPeaks(src, !!peaksProp)
  const peaks = peaksProp ?? computed
  const [state, setState] = React.useState({ paused: true, duration: 0, rate: 1, now: 0 })
  const [hover, setHover] = React.useState<number | null>(null)
  const dragging = React.useRef(false)

  React.useEffect(() => {
    const audio = audioRef.current
    if (!audio) return
    const read = () =>
      setState({
        paused: audio.paused,
        duration: Number.isFinite(audio.duration) ? audio.duration : 0,
        rate: audio.playbackRate,
        now: audio.currentTime,
      })
    const events = [
      'play',
      'pause',
      'ended',
      'loadedmetadata',
      'durationchange',
      'ratechange',
      'timeupdate',
      'seeked',
    ]
    for (const name of events) audio.addEventListener(name, read)
    // timeupdate comes a few times a second; while playing the bar follows every frame.
    let frame = 0
    const loop = () => {
      if (!audio.paused) read()
      frame = requestAnimationFrame(loop)
    }
    frame = requestAnimationFrame(loop)
    read()
    return () => {
      cancelAnimationFrame(frame)
      for (const name of events) audio.removeEventListener(name, read)
    }
  }, [])

  const { paused, duration, rate, now } = state
  const toggle = () => {
    const a = audioRef.current
    if (!a) return
    if (a.paused) void a.play().catch(() => {})
    else a.pause()
  }
  const seek = (to: number) => {
    const a = audioRef.current
    if (!a || !duration) return
    a.currentTime = Math.min(Math.max(0, to), duration)
    setState((s) => ({ ...s, now: a.currentTime }))
  }
  const timeAt = (e: React.PointerEvent<HTMLElement>) => {
    const box = e.currentTarget.getBoundingClientRect()
    return (Math.min(1, Math.max(0, (e.clientX - box.left) / (box.width || 1))) || 0) * duration
  }
  const share = (value: number) => `${duration ? (value / duration) * 100 : 0}%`

  const bars = (tint: string) =>
    peaks?.length ? (
      <div className="absolute inset-0 flex items-center gap-px">
        {peaks.map((p, i) => (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: bar n is always the same slice
            key={i}
            className={cn('min-w-0 flex-1 rounded-full', tint)}
            style={{ height: `${Math.max(8, Math.min(1, p) * 100)}%` }}
          />
        ))}
      </div>
    ) : (
      <div className={cn('absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full', tint)} />
    )

  return (
    <section
      aria-label={labels.player}
      data-slot="audio-player"
      data-playing={paused ? undefined : ''}
      className={cn(
        'flex w-full items-center gap-2 rounded-xl border bg-card p-2 text-card-foreground',
        className,
      )}
    >
      <audio ref={audioRef} src={src} preload="metadata" className={audioClassName} {...props}>
        {children}
      </audio>
      <button
        type="button"
        onClick={toggle}
        aria-label={paused ? labels.play : labels.pause}
        className={cn(
          control,
          'rounded-full bg-primary text-primary-foreground hover:bg-primary/90',
        )}
      >
        {paused ? (
          <PlayIcon className="size-4 translate-x-px fill-current" />
        ) : (
          <PauseIcon className="size-4 fill-current" />
        )}
      </button>
      <span className="w-9 shrink-0 text-right font-medium text-muted-foreground text-xs tabular-nums">
        {time(now)}
      </span>
      <div
        role="slider"
        tabIndex={0}
        data-slot="audio-player-waveform"
        aria-label={labels.seek}
        aria-valuemin={0}
        aria-valuemax={Math.floor(duration)}
        aria-valuenow={Math.floor(now)}
        aria-valuetext={labels.progress(time(now), time(duration))}
        className="group/wave relative h-10 min-w-0 flex-1 cursor-pointer touch-none select-none rounded-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 pointer-coarse:h-11"
        onKeyDown={(e) => {
          const a = audioRef.current
          if (!a) return
          const to = {
            ArrowLeft: a.currentTime - 5,
            ArrowDown: a.currentTime - 5,
            ArrowRight: a.currentTime + 5,
            ArrowUp: a.currentTime + 5,
            Home: 0,
            End: duration,
          }[e.key]
          if (e.key === ' ' || e.key === 'Enter') toggle()
          else if (to !== undefined) seek(to)
          else return
          e.preventDefault()
        }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture?.(e.pointerId)
          dragging.current = true
          seek(timeAt(e))
        }}
        onPointerMove={(e) => {
          const at = timeAt(e)
          setHover(at)
          if (dragging.current) seek(at)
        }}
        onPointerUp={() => {
          dragging.current = false
        }}
        onPointerCancel={() => {
          dragging.current = false
        }}
        onPointerLeave={() => setHover(null)}
      >
        {bars('bg-muted-foreground/30')}
        {/* The same bars in the primary color, cut at the playhead, so a bar fills part way. */}
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{ clipPath: `inset(0 calc(100% - ${share(now)}) 0 0)` }}
        >
          {bars('bg-primary')}
        </div>
        {hover !== null && duration > 0 && (
          <>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 w-px bg-foreground/50"
              style={{ left: share(hover) }}
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-full mb-1 -translate-x-1/2 rounded bg-popover px-1.5 py-0.5 font-medium text-popover-foreground text-xs tabular-nums shadow-md"
              style={{ left: share(hover) }}
            >
              {time(hover)}
            </span>
          </>
        )}
      </div>
      <span className="w-9 shrink-0 font-medium text-muted-foreground text-xs tabular-nums">
        {time(duration)}
      </span>
      <button
        type="button"
        onClick={() => {
          const a = audioRef.current
          if (a) a.playbackRate = RATES[(RATES.indexOf(a.playbackRate) + 1) % RATES.length] ?? 1
        }}
        aria-label={labels.speed(rate)}
        className={cn(control, 'w-auto min-w-9 px-1.5 font-semibold text-xs tabular-nums')}
      >
        {rate}×
      </button>
    </section>
  )
}

export { AudioPlayer }
