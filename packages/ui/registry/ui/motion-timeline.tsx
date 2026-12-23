'use client'

import {
  ChevronRightIcon,
  PauseIcon,
  PlayIcon,
  PlusIcon,
  RepeatIcon,
  Trash2Icon,
  ZoomInIcon,
} from 'lucide-react'
import * as React from 'react'
import { Slider } from '@/components/ui/slider'
import { useLabels } from '@/lib/labels'
import { cn } from '@/lib/utils'

export type KeyframeEasing = 'linear' | 'ease-in' | 'ease-out' | 'ease-in-out' | 'step'

export interface TimelineKeyframe {
  /** Unique across the whole timeline: selection goes by id. */
  id: string
  /** Seconds. */
  time: number
  value: number
  /** How the value travels to the next key. Default `linear`. */
  easing?: KeyframeEasing
}

export interface TimelineTrack {
  id: string
  /** The element it animates, like "Logo". Tracks of one layer fold together. */
  layer: string
  /** The property, like "opacity". */
  property: string
  keyframes: TimelineKeyframe[]
}

export interface MotionTimelineLabels {
  /** The timeline's name for screen readers. */
  timeline: string
  play: string
  pause: string
  loop: string
  /** The ruler, a slider for the playhead. */
  time: string
  zoom: string
  /** The button that deletes the selected keys. */
  remove: string
  /** The button on each track that adds a key at the playhead. */
  add: (track: string) => string
  /** A keyframe button. */
  keyframe: (track: string, value: number, time: string, easing: string) => string
  easings: Record<KeyframeEasing, string>
}

export const defaultMotionTimelineLabels: MotionTimelineLabels = {
  timeline: 'Timeline',
  play: 'Play',
  pause: 'Pause',
  loop: 'Loop',
  time: 'Time',
  zoom: 'Zoom',
  remove: 'Delete selected keyframes',
  add: (track) => `Add keyframe to ${track} at the playhead`,
  keyframe: (track, value, time, easing) => `${track}: ${value} at ${time}, ${easing}`,
  easings: {
    linear: 'linear',
    'ease-in': 'ease in',
    'ease-out': 'ease out',
    'ease-in-out': 'ease in and out',
    step: 'hold',
  },
}

const EASE: Record<KeyframeEasing, (t: number) => number> = {
  linear: (t) => t,
  'ease-in': (t) => t * t,
  'ease-out': (t) => 1 - (1 - t) ** 2,
  'ease-in-out': (t) => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2),
  step: () => 0,
}

/** The key's shape says its easing: a diamond is linear, round sides ease, a square holds. */
const SHAPES: Record<KeyframeEasing, string> = {
  linear: 'M6 0L12 6L6 12L0 6Z',
  'ease-in': 'M6 0A6 6 0 0 1 6 12L0 6Z',
  'ease-out': 'M6 0L12 6L6 12A6 6 0 0 1 6 0Z',
  'ease-in-out': 'M6 0A6 6 0 0 1 6 12A6 6 0 0 1 6 0Z',
  step: 'M1 1H11V11H1Z',
}

/**
 * A track's value at `time`: the first key's value before it, the last one's after, and between
 * two keys the way the earlier key's easing shapes it.
 */
export function valueAt(keyframes: TimelineKeyframe[], time: number) {
  const keys = [...keyframes].sort((a, b) => a.time - b.time)
  const next = keys.findIndex((k) => k.time > time)
  const a = keys[next - 1]
  const b = keys[next]
  if (!b) return keys[keys.length - 1]?.value ?? 0
  if (!a) return b.value
  return (
    a.value + (b.value - a.value) * EASE[a.easing ?? 'linear']((time - a.time) / (b.time - a.time))
  )
}

/** Seconds as seconds and frames, `01:12`, with minutes in front past one. */
export function formatTimecode(time: number, fps: number) {
  const frames = Math.round(time * fps)
  const s = Math.floor(frames / fps)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${s >= 60 ? `${Math.floor(s / 60)}:` : ''}${pad(s % 60)}:${pad(frames % fps)}`
}

export interface MotionTimelineProps extends React.ComponentProps<'section'> {
  tracks: TimelineTrack[]
  /** Every edit: a drag, a nudge, an added or deleted key. Without it the keys stay put. */
  onTracksChange?: (tracks: TimelineTrack[]) => void
  /** The playhead in seconds. Leave it out and the timeline keeps its own. */
  time?: number
  onTimeChange?: (time: number) => void
  /** Seconds. */
  duration: number
  /** Frames per second: the grid that times snap to. Default 30. */
  fps?: number
  playing?: boolean
  onPlayingChange?: (playing: boolean) => void
  labels?: Partial<MotionTimelineLabels>
}

const NAME = 144 // px of the track name column
const PAD = 12 // px before 0s and after the end, so the end keys are not cut in half
const MIN_ZOOM = 30 // px per second
const MAX_ZOOM = 1200
/** Spacings in frames that the ruler may use, the smallest one that fits wins. */
const STEPS = [1, 2, 5, 10, 15, 30, 60, 150, 300, 900, 1800, 3600]

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))

const control =
  'relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))] inline-flex size-8 shrink-0 items-center justify-center rounded-md outline-none transition-colors hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 aria-pressed:bg-accent aria-pressed:text-accent-foreground'

/**
 * A keyframe timeline editor drawn from plain data: tracks grouped by layer, keys as shapes that
 * say their easing, a ruler in seconds and frames, and a playhead. It is the editor only: it
 * plays the playhead, and you read `valueAt` for each track to move your own elements.
 *
 * Click the ruler or drag on it to scrub. Click a key to select it, shift-click for more, drag
 * them in time (they snap to frames and to other keys), Delete removes them and the arrows nudge
 * them a frame. Ctrl or ⌘ and the wheel, a pinch, or the slider zoom.
 */
function MotionTimeline({
  tracks,
  onTracksChange,
  time: timeProp,
  onTimeChange,
  duration,
  fps = 30,
  playing: playingProp,
  onPlayingChange,
  labels: labelsProp,
  className,
  ...props
}: MotionTimelineProps) {
  const labels = useLabels('motion-timeline', defaultMotionTimelineLabels, labelsProp)
  const [innerTime, setInnerTime] = React.useState(0)
  const [innerPlaying, setInnerPlaying] = React.useState(false)
  const time = timeProp ?? innerTime
  const playing = playingProp ?? innerPlaying
  const [loop, setLoop] = React.useState(true)
  const [zoom, setZoom] = React.useState(120)
  const [selected, setSelected] = React.useState<string[]>([])
  const [collapsed, setCollapsed] = React.useState<string[]>([])
  const scroller = React.useRef<HTMLDivElement>(null)
  const ruler = React.useRef<HTMLDivElement>(null)
  const scrubbing = React.useRef(false)
  const anchor = React.useRef<{ time: number; x: number } | null>(null)
  const jump = React.useRef<number | null>(null)
  const drag = React.useRef<{
    x: number
    id: string
    moved: boolean
    origin: Map<string, number>
    targets: number[]
  } | null>(null)

  const setTime = React.useCallback(
    (t: number) => {
      setInnerTime(t)
      onTimeChange?.(t)
    },
    [onTimeChange],
  )
  const setPlaying = React.useCallback(
    (p: boolean) => {
      setInnerPlaying(p)
      onPlayingChange?.(p)
    },
    [onPlayingChange],
  )
  // The clock reads these each frame; an inline callback from the parent must not restart it.
  const latest = React.useRef({ time, loop, setTime, setPlaying })
  React.useLayoutEffect(() => {
    latest.current = { time, loop, setTime, setPlaying }
  })

  React.useEffect(() => {
    if (!playing) return
    jump.current = null
    let t = latest.current.time >= duration ? 0 : latest.current.time
    let last = performance.now()
    let frame = 0
    const tick = (now: number) => {
      // A scrub while playing carries on from where it lands.
      t = jump.current ?? t + (now - last) / 1000
      jump.current = null
      last = now
      if (t >= duration) {
        if (!latest.current.loop) {
          latest.current.setTime(duration)
          latest.current.setPlaying(false)
          return
        }
        t %= duration
      }
      latest.current.setTime(t)
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [playing, duration])

  const snap = (t: number) => clamp(Math.round(t * fps) / fps, 0, duration)
  const seek = (t: number) => {
    const to = snap(t)
    jump.current = to
    setTime(to)
  }
  const x = (t: number) => PAD + t * zoom

  // Zoom keeps a moment still on screen: the one under the pointer, or the playhead.
  const zoomTo = (z: number, at: { time: number; x: number }) => {
    anchor.current = at
    setZoom(clamp(z, MIN_ZOOM, MAX_ZOOM))
  }
  React.useLayoutEffect(() => {
    const el = scroller.current
    if (!el || !anchor.current) return
    el.scrollLeft = PAD + anchor.current.time * zoom - anchor.current.x
    anchor.current = null
  }, [zoom])

  // React's wheel listener is passive, and ctrl and the wheel must not zoom the page.
  React.useEffect(() => {
    const el = scroller.current
    if (!el) return
    const wheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return
      e.preventDefault()
      const at = e.clientX - el.getBoundingClientRect().left - NAME
      const delta = clamp(e.deltaY * (e.deltaMode === 1 ? 16 : 1), -30, 30)
      zoomTo(zoom * Math.exp(-delta * 0.01), { time: (el.scrollLeft + at - PAD) / zoom, x: at })
    }
    el.addEventListener('wheel', wheel, { passive: false })
    return () => el.removeEventListener('wheel', wheel)
  })

  const layers: { name: string; tracks: TimelineTrack[] }[] = []
  for (const track of tracks) {
    const layer = layers.find((l) => l.name === track.layer)
    if (layer) layer.tracks.push(track)
    else layers.push({ name: track.layer, tracks: [track] })
  }

  const edit = (map: (k: TimelineKeyframe, track: TimelineTrack) => TimelineKeyframe | null) =>
    onTracksChange?.(
      tracks.map((track) => ({
        ...track,
        keyframes: track.keyframes.flatMap((k) => map(k, track) ?? []),
      })),
    )

  // Moves the keys in `origin` by `delta` seconds, held so none leaves the timeline.
  const move = (origin: Map<string, number>, delta: number) => {
    const times = [...origin.values()]
    const d = clamp(delta, -Math.min(...times), duration - Math.max(...times))
    edit((k) => {
      const from = origin.get(k.id)
      return from === undefined ? k : { ...k, time: snap(from + d) }
    })
  }

  const originOf = (ids: string[]) =>
    new Map(
      tracks
        .flatMap((t) => t.keyframes.filter((k) => ids.includes(k.id)))
        .map((k) => [k.id, k.time]),
    )

  const remove = () => {
    if (!selected.length) return
    edit((k) => (selected.includes(k.id) ? null : k))
    setSelected([])
  }

  // The first `key-n` no key has, so ids stay unique without a random source.
  const freeId = () => {
    const ids = new Set(tracks.flatMap((t) => t.keyframes.map((k) => k.id)))
    let n = ids.size
    while (ids.has(`key-${n}`)) n++
    return `key-${n}`
  }

  const add = (track: TimelineTrack) => {
    const at = snap(time)
    const existing = track.keyframes.find((k) => Math.round(k.time * fps) === Math.round(at * fps))
    const key = existing ?? {
      id: freeId(),
      time: at,
      value: valueAt(track.keyframes, at),
    }
    if (!existing)
      onTracksChange?.(
        tracks.map((t) => (t.id === track.id ? { ...t, keyframes: [...t.keyframes, key] } : t)),
      )
    setSelected([key.id])
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    const target = e.target as HTMLElement
    const key = target.dataset.slot === 'motion-timeline-key' ? target.dataset.id : undefined
    if (!key && target !== ruler.current) return
    const dir = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key]
    if (e.key === ' ') setPlaying(!playing)
    else if (e.key === 'Home') seek(0)
    else if (e.key === 'End') seek(duration)
    else if (e.key === 'Delete' || e.key === 'Backspace') {
      remove()
      ruler.current?.focus()
    } else if (dir && key) {
      const ids = selected.includes(key) ? selected : [key]
      setSelected(ids)
      move(originOf(ids), (dir * (e.shiftKey ? 10 : 1)) / fps)
    } else if (dir) seek(time + (dir * (e.shiftKey ? fps : 1)) / fps)
    else return
    e.preventDefault()
  }

  const framePx = zoom / fps
  const minor = (STEPS.find((n) => n * framePx >= 8) ?? fps) * framePx
  const every = STEPS.find((n) => n * framePx >= 56) ?? 3600
  const marks = Array.from(
    { length: Math.floor((duration * fps) / every) + 1 },
    (_, i) => i * every,
  )
  const width = 2 * PAD + duration * zoom
  const easing = (k: TimelineKeyframe) => k.easing ?? 'linear'

  return (
    <section
      data-slot="motion-timeline"
      aria-label={labels.timeline}
      className={cn(
        'flex min-w-0 flex-col overflow-hidden rounded-lg border bg-card text-xs',
        className,
      )}
      {...props}
    >
      <div className="flex items-center gap-1 border-b p-1.5">
        <button
          type="button"
          aria-label={playing ? labels.pause : labels.play}
          onClick={() => setPlaying(!playing)}
          className={cn(control, 'bg-primary text-primary-foreground hover:bg-primary/90')}
        >
          {playing ? (
            <PauseIcon className="size-4 fill-current" />
          ) : (
            <PlayIcon className="size-4 translate-x-px fill-current" />
          )}
        </button>
        <button
          type="button"
          aria-label={labels.loop}
          aria-pressed={loop}
          onClick={() => setLoop(!loop)}
          className={control}
        >
          <RepeatIcon className="size-4" />
        </button>
        <span className="whitespace-nowrap px-2 font-medium tabular-nums">
          {formatTimecode(time, fps)}
          <span className="text-muted-foreground"> / {formatTimecode(duration, fps)}</span>
        </span>
        <button
          type="button"
          aria-label={labels.remove}
          disabled={!selected.length}
          onClick={remove}
          className={cn(control, 'ml-auto')}
        >
          <Trash2Icon className="size-4" />
        </button>
        <ZoomInIcon aria-hidden className="ml-2 size-4 shrink-0 text-muted-foreground" />
        <Slider
          aria-label={labels.zoom}
          min={MIN_ZOOM}
          max={MAX_ZOOM}
          value={[zoom]}
          onValueChange={([z]) => {
            const left = scroller.current?.scrollLeft ?? 0
            zoomTo(z ?? zoom, { time, x: x(time) - left })
          }}
          className="mr-2 w-24 sm:w-32"
        />
      </div>

      {/* biome-ignore lint/a11y/noStaticElementInteractions: keys from the ruler and the keyframes bubble here; the box itself takes no focus */}
      <div ref={scroller} className="relative overflow-x-auto" onKeyDown={onKeyDown}>
        <div className="relative min-w-full" style={{ width: NAME + width }}>
          <div className="flex border-b">
            <div className="sticky left-0 z-20 shrink-0 border-r bg-card" style={{ width: NAME }} />
            <div
              ref={ruler}
              role="slider"
              tabIndex={0}
              data-slot="motion-timeline-ruler"
              aria-label={labels.time}
              aria-valuemin={0}
              aria-valuemax={duration}
              aria-valuenow={Math.round(time * 100) / 100}
              aria-valuetext={formatTimecode(time, fps)}
              className="relative h-7 shrink-0 cursor-pointer touch-none select-none outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset pointer-coarse:h-11"
              style={{ width }}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture?.(e.pointerId)
                scrubbing.current = true
                seek((e.clientX - e.currentTarget.getBoundingClientRect().left - PAD) / zoom)
              }}
              onPointerMove={(e) => {
                if (scrubbing.current)
                  seek((e.clientX - e.currentTarget.getBoundingClientRect().left - PAD) / zoom)
              }}
              onPointerUp={() => {
                scrubbing.current = false
              }}
              onPointerCancel={() => {
                scrubbing.current = false
              }}
            >
              <div
                aria-hidden
                className="absolute bottom-0 h-1.5 text-border"
                style={{
                  left: PAD,
                  width: duration * zoom + 1,
                  backgroundImage: `repeating-linear-gradient(to right, currentColor 0 1px, transparent 1px ${minor}px)`,
                }}
              />
              {marks.map((f) => (
                <span
                  key={f}
                  aria-hidden
                  className="absolute top-0 bottom-0 border-l pt-1 pl-1 text-muted-foreground tabular-nums"
                  style={{ left: x(f / fps) }}
                >
                  {formatTimecode(f / fps, fps)}
                </span>
              ))}
              <span
                aria-hidden
                className="absolute bottom-0 size-2.5 -translate-x-1/2 rotate-45 translate-y-1/2 bg-primary"
                style={{ left: x(time) }}
              />
            </div>
          </div>

          {layers.map((layer) => {
            const open = !collapsed.includes(layer.name)
            return (
              // biome-ignore lint/a11y/useSemanticElements: a fieldset would bring its own box model
              <div
                key={layer.name}
                data-slot="motion-timeline-layer"
                role="group"
                aria-label={layer.name}
              >
                <div className="flex h-8 border-b bg-muted/40 pointer-coarse:h-11">
                  <div
                    className="sticky left-0 z-20 flex shrink-0 items-center border-r bg-muted px-1"
                    style={{ width: NAME }}
                  >
                    <button
                      type="button"
                      aria-expanded={open}
                      onClick={() =>
                        setCollapsed(
                          open
                            ? [...collapsed, layer.name]
                            : collapsed.filter((n) => n !== layer.name),
                        )
                      }
                      className={cn(control, 'w-full justify-start gap-1 px-1 font-medium text-sm')}
                    >
                      <ChevronRightIcon
                        className={cn('size-4 shrink-0 transition-transform', open && 'rotate-90')}
                      />
                      <span className="truncate">{layer.name}</span>
                    </button>
                  </div>
                  <div className="relative shrink-0" style={{ width }}>
                    {!open &&
                      layer.tracks.flatMap((t) =>
                        t.keyframes.map((k) => (
                          <svg
                            key={k.id}
                            aria-hidden
                            viewBox="0 0 12 12"
                            className="absolute top-1/2 size-2 -translate-x-1/2 -translate-y-1/2 fill-muted-foreground/70"
                            style={{ left: x(k.time) }}
                          >
                            <path d={SHAPES[easing(k)]} />
                          </svg>
                        )),
                      )}
                  </div>
                </div>
                {open &&
                  layer.tracks.map((track) => {
                    const name = `${track.layer} · ${track.property}`
                    return (
                      <div
                        key={track.id}
                        data-slot="motion-timeline-track"
                        className="flex h-8 border-b pointer-coarse:h-11"
                      >
                        <div
                          className="sticky left-0 z-20 flex shrink-0 items-center gap-1 border-r bg-card pr-1 pl-7"
                          style={{ width: NAME }}
                        >
                          <span className="flex-1 truncate text-muted-foreground">
                            {track.property}
                          </span>
                          <button
                            type="button"
                            aria-label={labels.add(name)}
                            onClick={() => add(track)}
                            className={cn(control, 'size-6')}
                          >
                            <PlusIcon className="size-3.5" />
                          </button>
                        </div>
                        <div
                          className="relative shrink-0"
                          style={{ width }}
                          onPointerDown={(e) => {
                            if (e.target === e.currentTarget) setSelected([])
                          }}
                        >
                          {track.keyframes.map((k) => {
                            const on = selected.includes(k.id)
                            return (
                              <button
                                key={k.id}
                                type="button"
                                data-slot="motion-timeline-key"
                                data-id={k.id}
                                aria-pressed={on}
                                aria-label={labels.keyframe(
                                  name,
                                  Math.round(k.value * 100) / 100,
                                  formatTimecode(k.time, fps),
                                  labels.easings[easing(k)],
                                )}
                                className={cn(
                                  'absolute top-1/2 flex size-5 -translate-x-1/2 -translate-y-1/2 cursor-ew-resize touch-none items-center justify-center rounded-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))]',
                                  on && 'text-primary hover:text-primary',
                                )}
                                style={{ left: x(k.time) }}
                                onClick={(e) => {
                                  // Pointer clicks are handled on press; this is Enter.
                                  if (e.detail !== 0) return
                                  setSelected(
                                    e.shiftKey
                                      ? on
                                        ? selected.filter((id) => id !== k.id)
                                        : [...selected, k.id]
                                      : [k.id],
                                  )
                                }}
                                onPointerDown={(e) => {
                                  const ids = e.shiftKey
                                    ? on
                                      ? selected.filter((id) => id !== k.id)
                                      : [...selected, k.id]
                                    : on
                                      ? selected
                                      : [k.id]
                                  setSelected(ids)
                                  if (!ids.includes(k.id)) return
                                  e.currentTarget.setPointerCapture?.(e.pointerId)
                                  const origin = originOf(ids)
                                  drag.current = {
                                    x: e.clientX,
                                    id: k.id,
                                    moved: false,
                                    origin,
                                    targets: [
                                      time,
                                      ...tracks.flatMap((t) =>
                                        t.keyframes
                                          .filter((o) => !origin.has(o.id))
                                          .map((o) => o.time),
                                      ),
                                    ],
                                  }
                                }}
                                onPointerMove={(e) => {
                                  const d = drag.current
                                  if (!d || d.id !== k.id) return
                                  const dx = e.clientX - d.x
                                  if (!d.moved && Math.abs(dx) < 3) return
                                  d.moved = true
                                  const from = d.origin.get(k.id) ?? 0
                                  const to = from + dx / zoom
                                  // Close enough to another key or the playhead, it lands on it.
                                  const near = d.targets.find((t) => Math.abs(t - to) * zoom < 6)
                                  move(d.origin, (near ?? snap(to)) - from)
                                }}
                                onPointerUp={(e) => {
                                  const d = drag.current
                                  drag.current = null
                                  // A plain click on one of several selected keys picks just it.
                                  if (d && !d.moved && !e.shiftKey && on) setSelected([k.id])
                                }}
                                onPointerCancel={() => {
                                  drag.current = null
                                }}
                              >
                                <svg
                                  aria-hidden
                                  viewBox="0 0 12 12"
                                  className="size-3 fill-current"
                                >
                                  <path d={SHAPES[easing(k)]} />
                                </svg>
                              </button>
                            )
                          })}
                        </div>
                      </div>
                    )
                  })}
              </div>
            )
          })}

          <div
            aria-hidden
            data-slot="motion-timeline-playhead"
            className="pointer-events-none absolute top-0 bottom-0 z-10 w-px bg-primary"
            style={{ left: NAME + x(time) }}
          />
        </div>
      </div>
    </section>
  )
}

export { MotionTimeline }
