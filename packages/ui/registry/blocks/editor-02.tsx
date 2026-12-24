'use client'

import {
  CaptionsIcon,
  DownloadIcon,
  FilmIcon,
  MusicIcon,
  PauseIcon,
  PlayIcon,
  PlusIcon,
  Redo2Icon,
  ScissorsIcon,
  SkipBackIcon,
  Trash2Icon,
  Undo2Icon,
  ZoomInIcon,
} from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Progress } from '@/components/ui/progress'
import { SegmentedControl, SegmentedControlItem } from '@/components/ui/segmented-control'
import { Slider } from '@/components/ui/slider'
import { cn } from '@/lib/utils'

export type VideoTrackKind = 'video' | 'audio' | 'text'

export interface VideoMedia {
  id: string
  kind: VideoTrackKind
  name: string
  /** Seconds it lasts when dropped on the timeline. */
  length: number
  /** An image that stands in for the footage, for video. */
  src?: string
  /** The caption, for text. */
  text?: string
}

export interface VideoClip {
  id: string
  /** The media it was cut from. */
  mediaId: string
  track: VideoTrackKind
  /** Seconds on the timeline. */
  start: number
  end: number
}

export interface VideoExportSettings {
  resolution: '720p' | '1080p' | '4k'
  format: 'mp4' | 'webm' | 'gif'
}

export interface Editor02Labels {
  title: string
  undo: string
  redo: string
  media: string
  add: (name: string) => string
  preview: string
  noClip: string
  play: string
  pause: string
  toStart: string
  split: string
  trimStart: string
  trimEnd: string
  remove: string
  zoom: string
  time: string
  timeline: string
  tracks: Record<VideoTrackKind, string>
  clip: (name: string, start: string, end: string) => string
  export: string
  exportTitle: string
  exportDescription: string
  resolution: string
  format: string
  render: string
  rendering: (percent: number) => string
  done: string
  cancel: string
  close: string
}

export interface Editor02Props extends Omit<React.ComponentProps<'section'>, 'onChange'> {
  /** The media bin. */
  media?: VideoMedia[]
  /** The clips it opens with. */
  defaultClips?: VideoClip[]
  /** Seconds the timeline shows. */
  duration?: number
  /** Every edit, undo and redo. */
  onChange?: (clips: VideoClip[]) => void
  /** The export finished, with what was picked. */
  onExport?: (settings: VideoExportSettings) => void
  labels?: Partial<Editor02Labels>
}

const defaultLabels: Editor02Labels = {
  title: 'Untitled edit',
  undo: 'Undo',
  redo: 'Redo',
  media: 'Media',
  add: (name) => `Add ${name} at the playhead`,
  preview: 'Preview',
  noClip: 'No clip at the playhead',
  play: 'Play',
  pause: 'Pause',
  toStart: 'Go to start',
  split: 'Split at playhead',
  trimStart: 'Trim start to playhead',
  trimEnd: 'Trim end to playhead',
  remove: 'Delete clip',
  zoom: 'Zoom',
  time: 'Playhead',
  timeline: 'Timeline',
  tracks: { video: 'Video', audio: 'Audio', text: 'Captions' },
  clip: (name, start, end) => `${name}, ${start} to ${end}`,
  export: 'Export',
  exportTitle: 'Export video',
  exportDescription: 'Renders the timeline from the first clip to the last.',
  resolution: 'Resolution',
  format: 'Format',
  render: 'Render',
  rendering: (percent) => `Rendering, ${percent}%`,
  done: 'Your video is ready.',
  cancel: 'Cancel',
  close: 'Close',
}

const defaultMedia: VideoMedia[] = [
  { id: 'm1', kind: 'video', name: 'Harbor', length: 6, src: '/img/gallery-1.png' },
  { id: 'm2', kind: 'video', name: 'Ridge', length: 5, src: '/img/gallery-2.png' },
  { id: 'm3', kind: 'video', name: 'Market', length: 4, src: '/img/gallery-3.png' },
  { id: 'm4', kind: 'audio', name: 'Morning theme', length: 14 },
  { id: 'm5', kind: 'audio', name: 'Voice over', length: 6 },
  { id: 'm6', kind: 'text', name: 'Intro caption', length: 3, text: 'Six days on the coast' },
  { id: 'm7', kind: 'text', name: 'Outro caption', length: 3, text: 'See you next summer' },
]

const defaultClips: VideoClip[] = [
  { id: 'c1', mediaId: 'm1', track: 'video', start: 0, end: 5 },
  { id: 'c2', mediaId: 'm2', track: 'video', start: 5, end: 9.5 },
  { id: 'c3', mediaId: 'm3', track: 'video', start: 9.5, end: 13 },
  { id: 'c4', mediaId: 'm4', track: 'audio', start: 0, end: 13 },
  { id: 'c5', mediaId: 'm6', track: 'text', start: 0.5, end: 3.5 },
  { id: 'c6', mediaId: 'm7', track: 'text', start: 10, end: 13 },
]

const TRACKS: VideoTrackKind[] = ['video', 'text', 'audio']
const TRACK_ICONS = { video: FilmIcon, audio: MusicIcon, text: CaptionsIcon }
const HEAD = 96 // px of the track name column
const MIN_CLIP = 0.5
const RESOLUTIONS = { '720p': '720p', '1080p': '1080p', '4k': '4K' }

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))
const snap = (t: number) => Math.round(t * 10) / 10
/** Seconds as m:ss.t, from whole tenths so 21.4 does not read as 21.3. */
const clock = (t: number) => {
  const tenths = Math.floor(t * 10 + 1e-6)
  const s = Math.floor(tenths / 10)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}.${tenths % 10}`
}

/** Bars for a clip's waveform, the same every render. Stands in for decoded audio. */
const peaks = (seed: number, count: number) =>
  Array.from(
    { length: count },
    (_, i) => 0.2 + 0.8 * Math.abs(Math.sin(i * 1.7 + seed) * Math.sin(i * 0.31 + seed * 2)),
  )

function freeId(prefix: string, taken: Set<string>) {
  let n = taken.size
  while (taken.has(`${prefix}-${n}`)) n++
  return `${prefix}-${n}`
}

/** Undo history where one gesture (a press or a key and what follows) is one step. */
function useHistory<T>(initial: T, onChange?: (value: T) => void) {
  const [history, setHistory] = React.useState({ steps: [initial], at: 0 })
  const fresh = React.useRef(true)
  const commit = (next: typeof history) => {
    setHistory(next)
    onChange?.(next.steps[next.at] as T)
  }
  const edit = (value: T) => {
    const push = fresh.current
    fresh.current = false
    const { steps, at } = history
    commit(
      push
        ? { steps: [...steps.slice(0, at + 1), value], at: at + 1 }
        : { steps: steps.map((s, i) => (i === at ? value : s)), at },
    )
  }
  const go = (by: number) => {
    const at = clamp(history.at + by, 0, history.steps.length - 1)
    if (at !== history.at) commit({ ...history, at })
  }
  return {
    present: history.steps[history.at] as T,
    edit,
    undo: () => go(-1),
    redo: () => go(1),
    canUndo: history.at > 0,
    canRedo: history.at < history.steps.length - 1,
    gesture: () => {
      fresh.current = true
    },
  }
}

const inField = (target: EventTarget) =>
  target instanceof Element && !!target.closest('input, textarea, select, [contenteditable="true"]')

/** Space presses the focused control, except a clip, where it plays as in any editor. */
const ownsSpace = (target: EventTarget) =>
  target instanceof Element &&
  !target.closest('[data-clip]') &&
  !!target.closest(
    'button, a, input, textarea, select, [role="slider"], [role="radio"], [role="tab"], [contenteditable="true"]',
  )

/**
 * A video editor. A preview plays the cut, a timeline holds clips on video, caption and audio
 * tracks, and a media bin adds more at the playhead. Drag a clip to move it and its edges to trim
 * it; split it at the playhead, trim either end to the playhead, or delete it. Export opens a
 * dialog that renders with a progress bar.
 *
 * Space plays, S splits, Q and W trim to the playhead, Delete removes the clip, the arrows move
 * it, and Ctrl or ⌘ Z undoes (Shift redoes). Footage is stood in by stills and audio by a drawn
 * waveform; nothing leaves the page.
 */
function Editor02({
  media = defaultMedia,
  defaultClips: initialClips = defaultClips,
  duration = 20,
  onChange,
  onExport,
  labels: labelsProp,
  className,
  ...props
}: Editor02Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const history = useHistory(initialClips, onChange)
  const clips = history.present
  const [selectedId, setSelectedId] = React.useState<string | null>(null)
  const [time, setTime] = React.useState(1)
  const [playing, setPlaying] = React.useState(false)
  const [zoom, setZoom] = React.useState(40)
  const drag = React.useRef<{ mode: 'move' | 'start' | 'end'; x: number; clip: VideoClip } | null>(
    null,
  )
  const scrubbing = React.useRef(false)
  const timeline = React.useRef<HTMLElement>(null)

  const mediaOf = (clip: VideoClip) => media.find((m) => m.id === clip.mediaId)
  const end = Math.max(0, ...clips.map((c) => c.end))
  const selected = clips.find((c) => c.id === selectedId)
  const at = (track: VideoTrackKind) =>
    // The last one wins where clips overlap, as it is drawn on top.
    clips.filter((c) => c.track === track && c.start <= time && time < c.end).at(-1)
  const shot = at('video')
  const caption = at('text')
  const sound = at('audio')

  // The playhead runs to the end of the last clip, then stops.
  const latest = React.useRef({ time, end })
  React.useLayoutEffect(() => {
    latest.current = { time, end }
  })
  React.useEffect(() => {
    if (!playing) return
    let last = performance.now()
    let t = latest.current.time >= latest.current.end ? 0 : latest.current.time
    let frame = requestAnimationFrame(function tick(now) {
      t += (now - last) / 1000
      last = now
      if (t >= latest.current.end) {
        setTime(latest.current.end)
        setPlaying(false)
        return
      }
      setTime(t)
      frame = requestAnimationFrame(tick)
    })
    return () => cancelAnimationFrame(frame)
  }, [playing])

  const update = (clip: VideoClip, next: Partial<VideoClip>) =>
    history.edit(clips.map((c) => (c.id === clip.id ? { ...c, ...next } : c)))

  const split = () => {
    if (!selected || time <= selected.start + 0.05 || time >= selected.end - 0.05) return
    const t = snap(time)
    const second = { ...selected, id: freeId('clip', new Set(clips.map((c) => c.id))), start: t }
    history.edit(clips.flatMap((c) => (c === selected ? [{ ...c, end: t }, second] : [c])))
    setSelectedId(second.id)
  }
  const trimStart = () =>
    selected && update(selected, { start: clamp(snap(time), 0, selected.end - MIN_CLIP) })
  const trimEnd = () =>
    selected && update(selected, { end: clamp(snap(time), selected.start + MIN_CLIP, duration) })
  const remove = () => {
    if (!selected) return
    history.edit(clips.filter((c) => c !== selected))
    setSelectedId(null)
    // The focused clip is gone: the timeline keeps the keys working.
    timeline.current?.focus()
  }
  const add = (item: VideoMedia) => {
    const start = snap(Math.min(time, duration - MIN_CLIP))
    const clip: VideoClip = {
      id: freeId('clip', new Set(clips.map((c) => c.id))),
      mediaId: item.id,
      track: item.kind,
      start,
      end: Math.min(duration, start + item.length),
    }
    history.edit([...clips, clip])
    setSelectedId(clip.id)
  }

  const seekFrom = (e: React.PointerEvent<HTMLElement>) =>
    setTime(
      clamp(snap((e.clientX - e.currentTarget.getBoundingClientRect().left) / zoom), 0, duration),
    )

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.defaultPrevented) return
    const mod = e.ctrlKey || e.metaKey
    const letter = e.key.toLowerCase()
    const field = inField(e.target)
    if (mod && (letter === 'z' || letter === 'y') && !field) {
      if (letter === 'y' || e.shiftKey) history.redo()
      else history.undo()
    } else if (e.key === ' ' && !ownsSpace(e.target)) setPlaying(!playing)
    else if (field || mod || e.altKey) return
    else if (e.key === 'Delete' || e.key === 'Backspace') remove()
    else if (letter === 's') split()
    else if (letter === 'q') trimStart()
    else if (letter === 'w') trimEnd()
    else return
    e.preventDefault()
  }

  const step = [1, 2, 5, 10, 15, 30].find((n) => n * zoom >= 56) ?? 60
  const width = duration * zoom

  return (
    <section
      data-slot="block-editor-02"
      aria-labelledby={`${id}-title`}
      className={cn('@container w-full', className)}
      onKeyDown={onKeyDown}
      onPointerDownCapture={history.gesture}
      onKeyDownCapture={history.gesture}
      {...props}
    >
      <div className="mx-auto max-w-6xl px-4 py-10 @xl:px-6">
        <div className="overflow-clip rounded-2xl border bg-card shadow-sm">
          <header className="flex items-center gap-1 border-b px-3 py-2">
            <h2 id={`${id}-title`} className="me-auto truncate text-subheading">
              {labels.title}
            </h2>
            <Button
              variant="ghost"
              size="icon"
              className="size-8"
              aria-label={labels.undo}
              aria-keyshortcuts="Control+Z Meta+Z"
              disabled={!history.canUndo}
              onClick={history.undo}
            >
              <Undo2Icon />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="size-8"
              aria-label={labels.redo}
              aria-keyshortcuts="Control+Shift+Z Meta+Shift+Z"
              disabled={!history.canRedo}
              onClick={history.redo}
            >
              <Redo2Icon />
            </Button>
            <ExportDialog labels={labels} onExport={onExport} />
          </header>

          <div className="grid grid-cols-[minmax(0,1fr)] @3xl:grid-cols-[16rem_minmax(0,1fr)]">
            <section
              aria-label={labels.media}
              className="order-2 min-w-0 border-t @3xl:order-none @3xl:border-t-0 @3xl:border-e"
            >
              <h3 className="px-3 pt-3 pb-1 font-medium text-sm">{labels.media}</h3>
              {/* A strip that scrolls sideways under the preview, a column beside it on wide screens. */}
              <ul className="flex gap-1 overflow-x-auto overscroll-x-contain p-2 @3xl:flex-col @3xl:overflow-visible">
                {media.map((item) => {
                  const Icon = TRACK_ICONS[item.kind]
                  return (
                    <li
                      key={item.id}
                      className="flex w-56 shrink-0 items-center gap-2 rounded-md p-1.5 hover:bg-accent/50 @3xl:w-auto"
                    >
                      <div className="flex h-9 w-14 shrink-0 items-center justify-center overflow-hidden rounded bg-muted">
                        {item.src ? (
                          <img src={item.src} alt="" className="size-full object-cover" />
                        ) : (
                          <Icon aria-hidden className="size-4 text-muted-foreground" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm">{item.name}</p>
                        <p className="text-muted-foreground text-xs tabular-nums">
                          {labels.tracks[item.kind]} · {clock(item.length)}
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-7"
                        aria-label={labels.add(item.name)}
                        onClick={() => add(item)}
                      >
                        <PlusIcon />
                      </Button>
                    </li>
                  )
                })}
              </ul>
            </section>

            <div className="order-1 flex flex-col items-center gap-3 bg-muted/40 p-3 @3xl:order-none @xl:p-5">
              <figure
                aria-label={labels.preview}
                className="relative aspect-video w-full max-w-2xl overflow-hidden rounded-lg bg-black text-white shadow-sm"
              >
                {shot && mediaOf(shot)?.src ? (
                  <img
                    src={mediaOf(shot)?.src}
                    alt={mediaOf(shot)?.name ?? ''}
                    className="size-full object-cover"
                  />
                ) : (
                  <p className="flex size-full items-center justify-center text-sm text-white/60">
                    {labels.noClip}
                  </p>
                )}
                {caption && (
                  <figcaption className="absolute inset-x-0 bottom-[8%] text-center">
                    <span className="rounded bg-black/70 px-2 py-1 font-medium text-sm @xl:text-lg">
                      {mediaOf(caption)?.text}
                    </span>
                  </figcaption>
                )}
                {sound && (
                  <span className="absolute top-2 left-2 flex items-center gap-1 rounded bg-black/60 px-1.5 py-0.5 text-xs">
                    <MusicIcon aria-hidden className="size-3" />
                    {mediaOf(sound)?.name}
                  </span>
                )}
              </figure>
              <div className="flex w-full max-w-2xl flex-wrap items-center gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-8"
                  aria-label={labels.toStart}
                  onClick={() => setTime(0)}
                >
                  <SkipBackIcon />
                </Button>
                <Button
                  size="icon"
                  className="size-8"
                  aria-label={playing ? labels.pause : labels.play}
                  aria-keyshortcuts="Space"
                  onClick={() => setPlaying(!playing)}
                >
                  {playing ? (
                    <PauseIcon className="fill-current" />
                  ) : (
                    <PlayIcon className="fill-current" />
                  )}
                </Button>
                <span className="px-2 font-medium text-sm tabular-nums">
                  {clock(time)}
                  <span className="text-muted-foreground"> / {clock(end)}</span>
                </span>
                <div className="ms-auto flex items-center gap-1">
                  {(
                    [
                      [labels.split, 'S', split, ScissorsIcon],
                      [labels.trimStart, 'Q', trimStart, null],
                      [labels.trimEnd, 'W', trimEnd, null],
                      [labels.remove, 'Delete', remove, Trash2Icon],
                    ] as const
                  ).map(([label, keys, action, Icon]) => (
                    <Button
                      key={keys}
                      variant="ghost"
                      size="icon"
                      className="size-8 font-mono text-xs"
                      aria-label={label}
                      title={label}
                      aria-keyshortcuts={keys}
                      disabled={!selected}
                      onClick={action}
                    >
                      {Icon ? <Icon /> : keys === 'Q' ? '[' : ']'}
                    </Button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <section
            ref={timeline}
            tabIndex={-1}
            aria-label={labels.timeline}
            className="border-t outline-none"
          >
            <div className="flex items-center justify-end gap-2 px-3 py-1.5">
              <ZoomInIcon aria-hidden className="size-4 text-muted-foreground" />
              <Slider
                aria-label={labels.zoom}
                min={12}
                max={120}
                value={[zoom]}
                onValueChange={([z]) => setZoom(z ?? zoom)}
                className="w-28"
              />
            </div>
            <div className="overflow-x-auto overscroll-x-contain border-t">
              <div className="relative" style={{ width: HEAD + width }}>
                <div className="flex border-b">
                  <div
                    className="sticky left-0 z-20 shrink-0 border-e bg-card"
                    style={{ width: HEAD }}
                  />
                  <div
                    role="slider"
                    tabIndex={0}
                    aria-label={labels.time}
                    aria-valuemin={0}
                    aria-valuemax={duration}
                    aria-valuenow={Math.round(time * 10) / 10}
                    aria-valuetext={clock(time)}
                    className="relative h-7 shrink-0 cursor-pointer touch-none select-none outline-none focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:ring-inset pointer-coarse:h-11"
                    style={{ width }}
                    onPointerDown={(e) => {
                      e.currentTarget.setPointerCapture?.(e.pointerId)
                      scrubbing.current = true
                      seekFrom(e)
                    }}
                    onPointerMove={(e) => scrubbing.current && seekFrom(e)}
                    onPointerUp={() => {
                      scrubbing.current = false
                    }}
                    onKeyDown={(e) => {
                      const dir = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key]
                      if (dir)
                        setTime(clamp(snap(time + dir * (e.shiftKey ? 1 : 0.1)), 0, duration))
                      else if (e.key === 'Home') setTime(0)
                      else if (e.key === 'End') setTime(end)
                      else return
                      e.preventDefault()
                    }}
                  >
                    {Array.from(
                      { length: Math.floor(duration / step) + 1 },
                      (_, i) => i * step,
                    ).map((t) => (
                      <span
                        key={t}
                        aria-hidden
                        className="absolute top-0 bottom-0 border-s ps-1 pt-1 text-muted-foreground text-xs tabular-nums"
                        style={{ left: t * zoom }}
                      >
                        {clock(t).slice(0, -2)}
                      </span>
                    ))}
                  </div>
                </div>

                {TRACKS.map((track) => {
                  const Icon = TRACK_ICONS[track]
                  return (
                    // biome-ignore lint/a11y/useSemanticElements: a fieldset would bring its own box model
                    <div
                      key={track}
                      role="group"
                      aria-label={labels.tracks[track]}
                      className="flex border-b last:border-b-0"
                    >
                      <div
                        className="sticky left-0 z-20 flex shrink-0 items-center gap-1.5 border-e bg-card px-2 text-muted-foreground text-xs"
                        style={{ width: HEAD }}
                      >
                        <Icon aria-hidden className="size-3.5" />
                        {labels.tracks[track]}
                      </div>
                      <div
                        className={cn('relative shrink-0', track === 'text' ? 'h-9' : 'h-14')}
                        style={{ width }}
                        onPointerDown={(e) => {
                          if (e.target === e.currentTarget) setSelectedId(null)
                        }}
                      >
                        {clips
                          .filter((c) => c.track === track)
                          .map((clip) => (
                            <ClipView
                              key={clip.id}
                              clip={clip}
                              media={mediaOf(clip)}
                              zoom={zoom}
                              selected={clip.id === selectedId}
                              label={labels.clip(
                                mediaOf(clip)?.name ?? clip.id,
                                clock(clip.start),
                                clock(clip.end),
                              )}
                              onPointerDown={(e) => {
                                setSelectedId(clip.id)
                                e.currentTarget.setPointerCapture?.(e.pointerId)
                                const edge = (e.target as HTMLElement).dataset.edge
                                drag.current = {
                                  mode: edge === 'start' || edge === 'end' ? edge : 'move',
                                  x: e.clientX,
                                  clip,
                                }
                              }}
                              onPointerMove={(e) => {
                                const d = drag.current
                                if (!d || d.clip.id !== clip.id) return
                                const dt = snap((e.clientX - d.x) / zoom)
                                if (!dt && clip === d.clip) return
                                const { start, end: stop } = d.clip
                                if (d.mode === 'start')
                                  update(clip, { start: clamp(start + dt, 0, stop - MIN_CLIP) })
                                else if (d.mode === 'end')
                                  update(clip, {
                                    end: clamp(stop + dt, start + MIN_CLIP, duration),
                                  })
                                else {
                                  const move = clamp(dt, -start, duration - stop)
                                  update(clip, { start: start + move, end: stop + move })
                                }
                              }}
                              onPointerUp={() => {
                                drag.current = null
                              }}
                              onFocus={() => setSelectedId(clip.id)}
                              onKeyDown={(e) => {
                                const dir = { ArrowLeft: -1, ArrowRight: 1 }[e.key]
                                if (!dir || e.altKey || e.ctrlKey || e.metaKey) return
                                e.preventDefault()
                                const move = clamp(
                                  dir * (e.shiftKey ? 1 : 0.1),
                                  -clip.start,
                                  duration - clip.end,
                                )
                                update(clip, {
                                  start: snap(clip.start + move),
                                  end: snap(clip.end + move),
                                })
                              }}
                            />
                          ))}
                      </div>
                    </div>
                  )
                })}

                <div
                  aria-hidden
                  className="pointer-events-none absolute top-0 bottom-0 z-10 w-px bg-primary"
                  style={{ left: HEAD + time * zoom }}
                >
                  <span className="absolute top-0 left-1/2 size-2.5 -translate-x-1/2 rotate-45 bg-primary" />
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </section>
  )
}

function ClipView({
  clip,
  media,
  zoom,
  selected,
  label,
  ...props
}: {
  clip: VideoClip
  media?: VideoMedia
  zoom: number
  selected: boolean
  label: string
} & React.ComponentProps<'button'>) {
  const width = (clip.end - clip.start) * zoom
  const bars = Math.max(4, Math.round((clip.end - clip.start) * 6))
  return (
    <button
      type="button"
      data-clip
      aria-label={label}
      aria-pressed={selected}
      className={cn(
        'group absolute inset-y-1 flex cursor-grab touch-none select-none items-center overflow-hidden rounded-md border text-start text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing',
        clip.track === 'video' && 'border-primary/40 bg-primary/15',
        clip.track === 'audio' && 'border-chart-2/50 bg-chart-2/15 text-chart-2',
        clip.track === 'text' && 'border-chart-4/50 bg-chart-4/20',
        selected && 'ring-2 ring-primary',
      )}
      style={{ left: clip.start * zoom, width }}
      {...props}
    >
      {clip.track === 'video' && media?.src && (
        <span
          aria-hidden
          className="absolute inset-0 opacity-70"
          style={{
            backgroundImage: `url(${media.src})`,
            backgroundSize: 'auto 100%',
            backgroundRepeat: 'repeat-x',
          }}
        />
      )}
      {clip.track === 'audio' && (
        <svg
          aria-hidden
          viewBox={`0 0 ${bars} 1`}
          preserveAspectRatio="none"
          className="absolute inset-x-0 inset-y-2 h-[calc(100%-1rem)] w-full fill-current opacity-60"
        >
          {peaks(clip.mediaId.length + clip.start, bars).map((p, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: bars are positional
            <rect key={i} x={i + 0.15} width={0.7} y={(1 - p) / 2} height={p} />
          ))}
        </svg>
      )}
      <span className="relative mx-2 truncate rounded bg-card/80 px-1 font-medium text-foreground">
        {media?.kind === 'text' ? media.text : media?.name}
      </span>
      {(['start', 'end'] as const).map((edge) => (
        <span
          key={edge}
          aria-hidden
          data-edge={edge}
          className={cn(
            'absolute inset-y-0 w-2 cursor-ew-resize bg-primary/0 transition-colors group-hover:bg-primary/40 pointer-coarse:w-3',
            edge === 'start' ? 'left-0' : 'right-0',
            selected && 'bg-primary/60',
          )}
        />
      ))}
    </button>
  )
}

function ExportDialog({
  labels,
  onExport,
}: {
  labels: Editor02Labels
  onExport?: (settings: VideoExportSettings) => void
}) {
  const id = React.useId()
  const [open, setOpen] = React.useState(false)
  const [settings, setSettings] = React.useState<VideoExportSettings>({
    resolution: '1080p',
    format: 'mp4',
  })
  const [progress, setProgress] = React.useState<number | null>(null)
  const done = progress === 100

  // shortcut: a timer stands in for a renderer, swap it for your encoder's progress events.
  React.useEffect(() => {
    if (progress === null || progress >= 100) return
    const timer = setTimeout(() => {
      const next = Math.min(100, progress + 4)
      setProgress(next)
      if (next === 100) onExport?.(settings)
    }, 80)
    return () => clearTimeout(timer)
  }, [progress, settings, onExport])

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (!next) setProgress(null)
      }}
    >
      <DialogTrigger asChild>
        <Button size="sm" className="ms-2">
          <DownloadIcon />
          {labels.export}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{labels.exportTitle}</DialogTitle>
          <DialogDescription>{labels.exportDescription}</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <span id={`${id}-resolution`} className="font-medium text-sm">
              {labels.resolution}
            </span>
            <SegmentedControl
              aria-labelledby={`${id}-resolution`}
              value={settings.resolution}
              onValueChange={(v) =>
                setSettings({ ...settings, resolution: v as VideoExportSettings['resolution'] })
              }
              disabled={progress !== null}
            >
              {Object.entries(RESOLUTIONS).map(([value, text]) => (
                <SegmentedControlItem key={value} value={value}>
                  {text}
                </SegmentedControlItem>
              ))}
            </SegmentedControl>
          </div>
          <div className="flex flex-col gap-1.5">
            <span id={`${id}-format`} className="font-medium text-sm">
              {labels.format}
            </span>
            <SegmentedControl
              aria-labelledby={`${id}-format`}
              value={settings.format}
              onValueChange={(v) =>
                setSettings({ ...settings, format: v as VideoExportSettings['format'] })
              }
              disabled={progress !== null}
            >
              {['mp4', 'webm', 'gif'].map((f) => (
                <SegmentedControlItem key={f} value={f} className="uppercase">
                  {f}
                </SegmentedControlItem>
              ))}
            </SegmentedControl>
          </div>
          {progress !== null && (
            <div className="flex flex-col gap-1.5">
              <Progress value={progress} aria-label={labels.rendering(progress)} />
              <p aria-live="polite" className="text-muted-foreground text-sm tabular-nums">
                {done ? labels.done : labels.rendering(progress)}
              </p>
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            {done ? labels.close : labels.cancel}
          </Button>
          {!done && (
            <Button disabled={progress !== null} onClick={() => setProgress(0)}>
              {labels.render}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export { Editor02 }
