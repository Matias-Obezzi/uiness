'use client'

import {
  BookmarkPlusIcon,
  PauseIcon,
  PlayIcon,
  Redo2Icon,
  ScissorsIcon,
  SkipBackIcon,
  Trash2Icon,
  Undo2Icon,
} from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Slider } from '@/components/ui/slider'
import { SyncedTranscript, type TranscriptSegment } from '@/components/ui/synced-transcript'
import { cn } from '@/lib/utils'

export interface PodcastTrack {
  id: string
  name: string
  /** Whose turns in the transcript make this track loud. Without it the track is a steady bed. */
  speaker?: string
  /** Decibels, -24 to 6. */
  gain: number
  muted: boolean
  solo: boolean
  /** Seconds of fade at the start and the end of the episode. */
  fadeIn: number
  fadeOut: number
}

export interface PodcastChapter {
  id: string
  /** Seconds in the original recording, so a chapter keeps its place through cuts. */
  time: number
  title: string
}

export interface PodcastEdit {
  /** The parts of the recording that are kept, in order, as `[from, to]` seconds of the original. */
  kept: [number, number][]
  tracks: PodcastTrack[]
  chapters: PodcastChapter[]
}

export interface Editor04Labels {
  title: string
  undo: string
  redo: string
  play: string
  pause: string
  toStart: string
  cut: string
  addChapter: string
  time: string
  tracks: string
  gain: (track: string) => string
  mute: (track: string) => string
  solo: (track: string) => string
  level: (track: string) => string
  master: string
  fadeIn: (track: string) => string
  fadeOut: (track: string) => string
  selection: (from: string, to: string) => string
  noSelection: string
  chapters: string
  noChapters: string
  chapterTitle: string
  jump: (time: string) => string
  removeChapter: (title: string) => string
  newChapter: (n: number) => string
  transcript: string
}

export interface Editor04Props extends Omit<React.ComponentProps<'section'>, 'onChange'> {
  /** The transcript, in seconds of the original recording. */
  transcript?: TranscriptSegment[]
  defaultEdit?: PodcastEdit
  /** Every edit, undo and redo. */
  onChange?: (edit: PodcastEdit) => void
  labels?: Partial<Editor04Labels>
}

const defaultLabels: Editor04Labels = {
  title: 'Episode 42',
  undo: 'Undo',
  redo: 'Redo',
  play: 'Play',
  pause: 'Pause',
  toStart: 'Go to start',
  cut: 'Cut selection',
  addChapter: 'Add chapter at playhead',
  time: 'Playhead',
  tracks: 'Tracks',
  gain: (track) => `${track} gain`,
  mute: (track) => `Mute ${track}`,
  solo: (track) => `Solo ${track}`,
  level: (track) => `${track} level`,
  master: 'Master',
  fadeIn: (track) => `${track} fade in`,
  fadeOut: (track) => `${track} fade out`,
  selection: (from, to) => `Selected ${from} to ${to}`,
  noSelection: 'Drag across the waveforms, or press I and O, to select a range.',
  chapters: 'Chapters',
  noChapters: 'Press M or the bookmark button to mark a chapter at the playhead.',
  chapterTitle: 'Chapter title',
  jump: (time) => `Jump to ${time}`,
  removeChapter: (title) => `Remove ${title}`,
  newChapter: (n) => `Chapter ${n}`,
  transcript: 'Transcript',
}

/** Words spaced evenly from `start`, enough to stand in for a real transcript. */
const turn = (speaker: string, start: number, text: string): TranscriptSegment => ({
  speaker,
  words: text.split(' ').map((word, i) => ({ text: word, start: start + i * 0.42 })),
})

const defaultTranscript: TranscriptSegment[] = [
  turn('Ana', 1, 'Welcome back to Field Notes, the show about the tools we make things with.'),
  turn('Leo', 6, 'Thanks for having me. Um, I mean, uh, it is good to be back.'),
  turn('Ana', 11, 'Today we talk about editing audio by reading it, like a document.'),
  turn('Leo', 16, 'You cut a sentence from the text and the waveform follows along.'),
  turn('Ana', 21.5, 'Sorry, my cat walked over the desk. Let me say that again.'),
  turn('Ana', 26, 'So what changed for you once the transcript became the timeline?'),
  turn('Leo', 31, 'I stopped scrubbing for the take I wanted and just searched for it.'),
  turn('Ana', 36, 'That is all for this week. Thanks for listening, see you next time.'),
]

const defaultEdit: PodcastEdit = {
  kept: [[0, 42]],
  tracks: [
    {
      id: 'ana',
      name: 'Ana',
      speaker: 'Ana',
      gain: 0,
      muted: false,
      solo: false,
      fadeIn: 0,
      fadeOut: 0,
    },
    {
      id: 'leo',
      name: 'Leo',
      speaker: 'Leo',
      gain: -2,
      muted: false,
      solo: false,
      fadeIn: 0,
      fadeOut: 0,
    },
    { id: 'music', name: 'Music', gain: -12, muted: false, solo: false, fadeIn: 3, fadeOut: 4 },
  ],
  chapters: [
    { id: 'ch-0', time: 0, title: 'Intro' },
    { id: 'ch-1', time: 11, title: 'Editing by text' },
  ],
}

const ZOOM = 16 // px per second
const COLORS = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-4)', 'var(--chart-5)']

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))
const snap = (t: number) => Math.round(t * 10) / 10
/** Seconds as m:ss.t, from whole tenths so 21.4 does not read as 21.3. */
const clock = (t: number) => {
  const tenths = Math.floor(t * 10 + 1e-6)
  const s = Math.floor(tenths / 10)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}.${tenths % 10}`
}

const lengthOf = (kept: [number, number][]) => kept.reduce((sum, [a, b]) => sum + b - a, 0)

/** Where a moment of the recording lands in the edit, or `null` if it was cut. */
export function toEdit(kept: [number, number][], source: number) {
  let t = 0
  for (const [a, b] of kept) {
    if (source >= a && source < b) return t + source - a
    t += b - a
  }
  return null
}

/** The moment of the recording that plays at `time` in the edit. */
export function toSource(kept: [number, number][], time: number) {
  let t = 0
  for (const [a, b] of kept) {
    if (time < t + b - a) return a + time - t
    t += b - a
  }
  return kept[kept.length - 1]?.[1] ?? 0
}

/** Removes `from` to `to`, in edit time, from every track at once: a ripple cut. */
export function cutRange(kept: [number, number][], from: number, to: number) {
  const out: [number, number][] = []
  let t = 0
  for (const [a, b] of kept) {
    const start = t
    const end = t + b - a
    t = end
    if (end <= from || start >= to) out.push([a, b])
    else {
      if (start < from) out.push([a, a + from - start])
      if (end > to) out.push([a + to - start, b])
    }
  }
  return out
}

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

const ownsSpace = (target: EventTarget) =>
  target instanceof Element &&
  !!target.closest(
    'button, a, input, textarea, select, [role="slider"], [role="radio"], [role="tab"], [contenteditable="true"]',
  )

/**
 * A podcast editor. Each voice and the music bed get a waveform lane with gain, mute, solo and
 * fade handles; a meter on each lane and a master one show the level at the playhead; chapters
 * mark the ruler; and the transcript follows along, a word click away from any moment. Select a
 * range by dragging across the lanes, or with I and O, and cut it: every track, the transcript
 * and the chapters close the gap together.
 *
 * Space plays, Delete cuts the selection, M marks a chapter, Ctrl or ⌘ Z undoes (Shift redoes).
 * The waveforms are drawn from the transcript's turns rather than decoded audio.
 */
function Editor04({
  transcript = defaultTranscript,
  defaultEdit: initialEdit = defaultEdit,
  onChange,
  labels: labelsProp,
  className,
  ...props
}: Editor04Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const history = useHistory(initialEdit, onChange)
  const edit = history.present
  const [time, setTime] = React.useState(0)
  const [playing, setPlaying] = React.useState(false)
  const [selection, setSelection] = React.useState<[number, number] | null>([21.4, 26.4])
  const drag = React.useRef<{ x: number; from: number; moved: boolean } | null>(null)
  const fadeDrag = React.useRef<{
    track: string
    side: 'fadeIn' | 'fadeOut'
    x: number
    from: number
  } | null>(null)
  const length = lengthOf(edit.kept)
  const width = length * ZOOM

  const latest = React.useRef({ time, length })
  React.useLayoutEffect(() => {
    latest.current = { time, length }
  })
  React.useEffect(() => {
    if (!playing) return
    let last = performance.now()
    let t = latest.current.time >= latest.current.length ? 0 : latest.current.time
    let frame = requestAnimationFrame(function tick(now) {
      t += (now - last) / 1000
      last = now
      if (t >= latest.current.length) {
        setTime(latest.current.length)
        setPlaying(false)
        return
      }
      setTime(t)
      frame = requestAnimationFrame(tick)
    })
    return () => cancelAnimationFrame(frame)
  }, [playing])

  // Each turn's span in the recording, so a voice's lane is loud while that voice speaks.
  const turns = React.useMemo(
    () =>
      transcript.map((s) => ({
        speaker: s.speaker,
        from: s.words[0]?.start ?? 0,
        to: (s.words[s.words.length - 1]?.start ?? 0) + 0.5,
      })),
    [transcript],
  )
  const raw = (track: PodcastTrack, source: number) => {
    const wobble = Math.abs(Math.sin(source * 9.1 + track.id.length) * Math.sin(source * 2.3))
    if (!track.speaker) return 0.3 + 0.15 * wobble
    const talking = turns.some(
      (t) => t.speaker === track.speaker && source >= t.from && source < t.to,
    )
    return talking ? 0.25 + 0.75 * wobble : 0.03
  }
  const soloing = edit.tracks.some((t) => t.solo)
  const audible = (track: PodcastTrack) => !track.muted && (!soloing || track.solo)
  /** A track's level at a moment of the edit: its waveform with gain and fades applied. */
  const levelAt = (track: PodcastTrack, t: number) => {
    const fade = Math.min(
      track.fadeIn ? clamp(t / track.fadeIn, 0, 1) : 1,
      track.fadeOut ? clamp((length - t) / track.fadeOut, 0, 1) : 1,
    )
    return clamp(raw(track, toSource(edit.kept, t)) * 10 ** (track.gain / 20) * fade, 0, 1)
  }

  const words = transcript
    .map((s) => ({
      speaker: s.speaker,
      words: s.words.flatMap((w) => {
        const start = toEdit(edit.kept, w.start)
        return start === null ? [] : [{ ...w, start }]
      }),
    }))
    .filter((s) => s.words.length)

  const chapters = edit.chapters
    .map((c) => ({ ...c, at: toEdit(edit.kept, c.time) }))
    .filter((c): c is PodcastChapter & { at: number } => c.at !== null)
    .sort((a, b) => a.at - b.at)

  const setTrack = (track: PodcastTrack, next: Partial<PodcastTrack>) =>
    history.edit({
      ...edit,
      tracks: edit.tracks.map((t) => (t.id === track.id ? { ...t, ...next } : t)),
    })

  const cut = () => {
    if (!selection || selection[1] - selection[0] < 0.05) return
    history.edit({ ...edit, kept: cutRange(edit.kept, selection[0], selection[1]) })
    setTime(clamp(selection[0], 0, length - (selection[1] - selection[0])))
    setSelection(null)
  }

  const addChapter = () => {
    const chapter: PodcastChapter = {
      id: freeId('ch', new Set(edit.chapters.map((c) => c.id))),
      time: snap(toSource(edit.kept, time)),
      title: labels.newChapter(edit.chapters.length + 1),
    }
    history.edit({ ...edit, chapters: [...edit.chapters, chapter] })
  }

  const mark = (side: 0 | 1) => {
    const t = snap(time)
    const [a, b] = selection ?? [t, t]
    setSelection(side === 0 ? [t, Math.max(t, b)] : [Math.min(a, t), t])
  }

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
    else if (e.key === 'Delete' || e.key === 'Backspace') cut()
    else if (letter === 'm') addChapter()
    else if (letter === 'i') mark(0)
    else if (letter === 'o') mark(1)
    else if (e.key === 'Escape') setSelection(null)
    else return
    e.preventDefault()
  }

  const timeAt = (e: React.PointerEvent<HTMLElement>) =>
    clamp(snap((e.clientX - e.currentTarget.getBoundingClientRect().left) / ZOOM), 0, length)

  const bars = Math.max(1, Math.round(length * 4))
  const master = Math.max(0, ...edit.tracks.filter(audible).map((t) => levelAt(t, time)))

  return (
    <section
      data-slot="block-editor-04"
      aria-labelledby={`${id}-title`}
      className={cn('@container w-full', className)}
      onKeyDown={onKeyDown}
      onPointerDownCapture={history.gesture}
      onKeyDownCapture={history.gesture}
      {...props}
    >
      <div className="mx-auto max-w-6xl px-4 py-10 @xl:px-6">
        <div className="overflow-clip rounded-2xl border bg-card shadow-sm">
          <header className="flex flex-wrap items-center gap-1 border-b px-3 py-2">
            <h2 id={`${id}-title`} className="me-2 text-subheading">
              {labels.title}
            </h2>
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
              <span className="text-muted-foreground"> / {clock(length)}</span>
            </span>
            <Meter label={labels.master} value={master} className="h-2 w-20" horizontal />
            <div className="ms-auto flex items-center">
              <Button
                variant="ghost"
                size="icon"
                className="size-8"
                aria-label={labels.cut}
                aria-keyshortcuts="Delete"
                disabled={!selection || selection[1] - selection[0] < 0.05}
                onClick={cut}
              >
                <ScissorsIcon />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="size-8"
                aria-label={labels.addChapter}
                aria-keyshortcuts="M"
                onClick={addChapter}
              >
                <BookmarkPlusIcon />
              </Button>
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
            </div>
          </header>

          <div className="grid @4xl:grid-cols-[minmax(0,1fr)_18rem]">
            <section aria-label={labels.tracks} className="min-w-0">
              <div className="overflow-x-auto overscroll-x-contain">
                {/* The track controls column narrows in a small container, so the lanes keep room. */}
                <div
                  className="relative [--head:7.5rem] @lg:[--head:11rem]"
                  style={{ width: `calc(var(--head) + ${width}px)` }}
                >
                  <div className="flex border-b">
                    <div
                      className="sticky left-0 z-20 shrink-0 border-e bg-card"
                      style={{ width: 'var(--head)' }}
                    />
                    <div
                      role="slider"
                      tabIndex={0}
                      aria-label={labels.time}
                      aria-valuemin={0}
                      aria-valuemax={Math.round(length * 10) / 10}
                      aria-valuenow={Math.round(time * 10) / 10}
                      aria-valuetext={clock(time)}
                      className="relative h-8 shrink-0 cursor-pointer touch-none select-none outline-none focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:ring-inset pointer-coarse:h-11"
                      style={{ width }}
                      onPointerDown={(e) => setTime(timeAt(e))}
                      onKeyDown={(e) => {
                        const dir = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[
                          e.key
                        ]
                        if (dir)
                          setTime(clamp(snap(time + dir * (e.shiftKey ? 1 : 0.1)), 0, length))
                        else if (e.key === 'Home') setTime(0)
                        else if (e.key === 'End') setTime(length)
                        else return
                        e.preventDefault()
                      }}
                    >
                      {Array.from({ length: Math.floor(length / 5) + 1 }, (_, i) => i * 5).map(
                        (t) => (
                          <span
                            key={t}
                            aria-hidden
                            className="absolute top-0 bottom-0 border-s ps-1 pt-1 text-muted-foreground text-xs tabular-nums"
                            style={{ left: t * ZOOM }}
                          >
                            {clock(t).slice(0, -2)}
                          </span>
                        ),
                      )}
                      {chapters.map((c) => (
                        <span
                          key={c.id}
                          aria-hidden
                          title={c.title}
                          className="absolute bottom-0 h-3 border-chart-3 border-s-2 ps-1 text-[10px] text-chart-3 leading-3"
                          style={{ left: c.at * ZOOM }}
                        >
                          <span className="block max-w-24 truncate">{c.title}</span>
                        </span>
                      ))}
                    </div>
                  </div>

                  {edit.tracks.map((track, ti) => (
                    // biome-ignore lint/a11y/useSemanticElements: a fieldset would bring its own box model
                    <div
                      key={track.id}
                      role="group"
                      aria-label={track.name}
                      className={cn('flex border-b', !audible(track) && 'opacity-60')}
                    >
                      <div
                        className="sticky left-0 z-20 flex shrink-0 flex-col justify-center gap-1.5 border-e bg-card px-2 py-2"
                        style={{ width: 'var(--head)' }}
                      >
                        <div className="flex items-center gap-1">
                          <span className="me-auto truncate font-medium text-sm">{track.name}</span>
                          {(['muted', 'solo'] as const).map((flag) => (
                            <button
                              key={flag}
                              type="button"
                              aria-label={
                                flag === 'muted' ? labels.mute(track.name) : labels.solo(track.name)
                              }
                              aria-pressed={track[flag]}
                              onClick={() => setTrack(track, { [flag]: !track[flag] })}
                              className="relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))] flex size-6 items-center justify-center rounded border font-semibold text-[11px] outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring/60 aria-pressed:border-transparent aria-pressed:bg-primary aria-pressed:text-primary-foreground"
                            >
                              {flag === 'muted' ? 'M' : 'S'}
                            </button>
                          ))}
                          <Meter
                            label={labels.level(track.name)}
                            value={audible(track) ? levelAt(track, time) : 0}
                            className="h-6 w-1.5"
                          />
                        </div>
                        <div className="flex items-center gap-2">
                          <Slider
                            aria-label={labels.gain(track.name)}
                            aria-valuetext={`${track.gain} dB`}
                            min={-24}
                            max={6}
                            value={[track.gain]}
                            onValueChange={([g = 0]) => setTrack(track, { gain: g })}
                          />
                          <span className="hidden w-10 shrink-0 text-end text-muted-foreground text-xs tabular-nums @lg:inline">
                            {track.gain > 0 ? '+' : ''}
                            {track.gain} dB
                          </span>
                        </div>
                      </div>
                      <div
                        className="relative h-[4.5rem] shrink-0 cursor-text touch-none select-none"
                        style={{ width, color: COLORS[ti % COLORS.length] }}
                        onPointerDown={(e) => {
                          if ((e.target as HTMLElement).dataset.fade) return
                          e.currentTarget.setPointerCapture?.(e.pointerId)
                          drag.current = { x: e.clientX, from: timeAt(e), moved: false }
                        }}
                        onPointerMove={(e) => {
                          const d = drag.current
                          if (!d || (!d.moved && Math.abs(e.clientX - d.x) < 4)) return
                          d.moved = true
                          const to = timeAt(e)
                          setSelection([Math.min(d.from, to), Math.max(d.from, to)])
                        }}
                        onPointerUp={() => {
                          const d = drag.current
                          drag.current = null
                          if (d && !d.moved) {
                            setTime(d.from)
                            setSelection(null)
                          }
                        }}
                      >
                        <svg
                          aria-hidden
                          viewBox={`0 0 ${bars} 1`}
                          preserveAspectRatio="none"
                          className="absolute inset-x-0 inset-y-2 h-[calc(100%-1rem)] w-full fill-current"
                        >
                          {Array.from({ length: bars }, (_, i) => {
                            const level = levelAt(track, (i + 0.5) / 4)
                            return (
                              <rect
                                // biome-ignore lint/suspicious/noArrayIndexKey: bars are positional
                                key={i}
                                x={i + 0.15}
                                width={0.7}
                                y={(1 - level) / 2}
                                height={Math.max(level, 0.02)}
                              />
                            )
                          })}
                        </svg>
                        {(['fadeIn', 'fadeOut'] as const).map((side) => {
                          const seconds = track[side]
                          const x = side === 'fadeIn' ? seconds * ZOOM : width - seconds * ZOOM
                          return (
                            <React.Fragment key={side}>
                              <svg
                                aria-hidden
                                className="pointer-events-none absolute inset-y-0 text-foreground/15"
                                style={{
                                  [side === 'fadeIn' ? 'left' : 'right']: 0,
                                  width: seconds * ZOOM,
                                }}
                                viewBox="0 0 1 1"
                                preserveAspectRatio="none"
                              >
                                <path
                                  d={side === 'fadeIn' ? 'M0 0H1L0 1Z' : 'M0 0H1V1Z'}
                                  className="fill-current"
                                />
                              </svg>
                              <span
                                role="slider"
                                tabIndex={0}
                                data-fade={side}
                                aria-label={
                                  side === 'fadeIn'
                                    ? labels.fadeIn(track.name)
                                    : labels.fadeOut(track.name)
                                }
                                aria-valuemin={0}
                                aria-valuemax={10}
                                aria-valuenow={seconds}
                                aria-valuetext={`${seconds} s`}
                                className="pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))] absolute top-1 z-10 size-3 -translate-x-1/2 cursor-ew-resize rounded-sm border border-foreground/40 bg-card outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                style={{ left: x }}
                                onPointerDown={(e) => {
                                  e.stopPropagation()
                                  e.currentTarget.setPointerCapture?.(e.pointerId)
                                  fadeDrag.current = {
                                    track: track.id,
                                    side,
                                    x: e.clientX,
                                    from: seconds,
                                  }
                                }}
                                onPointerMove={(e) => {
                                  const d = fadeDrag.current
                                  if (!d || d.track !== track.id || d.side !== side) return
                                  const dx = (e.clientX - d.x) / ZOOM
                                  setTrack(track, {
                                    [side]: clamp(
                                      snap(d.from + (side === 'fadeIn' ? dx : -dx)),
                                      0,
                                      10,
                                    ),
                                  })
                                }}
                                onPointerUp={() => {
                                  fadeDrag.current = null
                                }}
                                onKeyDown={(e) => {
                                  const dir = {
                                    ArrowLeft: -1,
                                    ArrowDown: -1,
                                    ArrowRight: 1,
                                    ArrowUp: 1,
                                  }[e.key]
                                  if (!dir) return
                                  e.preventDefault()
                                  const by =
                                    (side === 'fadeIn' ? dir : -dir) * (e.shiftKey ? 1 : 0.1)
                                  setTrack(track, { [side]: clamp(snap(seconds + by), 0, 10) })
                                }}
                              />
                            </React.Fragment>
                          )
                        })}
                      </div>
                    </div>
                  ))}

                  {selection && (
                    <div
                      aria-hidden
                      className="pointer-events-none absolute top-8 bottom-0 z-10 border-primary border-x bg-primary/15"
                      style={{
                        left: `calc(var(--head) + ${selection[0] * ZOOM}px)`,
                        width: (selection[1] - selection[0]) * ZOOM,
                      }}
                    />
                  )}
                  <div
                    aria-hidden
                    className="pointer-events-none absolute top-0 bottom-0 z-10 w-px bg-primary"
                    style={{ left: `calc(var(--head) + ${time * ZOOM}px)` }}
                  />
                </div>
              </div>
              <p
                aria-live="polite"
                className="px-3 py-2 text-muted-foreground text-xs tabular-nums"
              >
                {selection
                  ? labels.selection(clock(selection[0]), clock(selection[1]))
                  : labels.noSelection}
              </p>
            </section>

            <aside className="flex min-w-0 flex-col gap-4 border-t p-3 @4xl:border-t-0 @4xl:border-s">
              <section aria-labelledby={`${id}-chapters`} className="flex flex-col gap-2">
                <h3 id={`${id}-chapters`} className="font-medium text-sm">
                  {labels.chapters}
                </h3>
                {chapters.length === 0 && (
                  <p className="text-muted-foreground text-xs">{labels.noChapters}</p>
                )}
                <ol className="flex flex-col gap-1">
                  {chapters.map((c) => (
                    <li key={c.id} className="flex items-center gap-1">
                      <button
                        type="button"
                        aria-label={labels.jump(clock(c.at))}
                        onClick={() => setTime(c.at)}
                        className="relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))] w-12 shrink-0 rounded px-1 py-1 text-start text-muted-foreground text-xs tabular-nums outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60"
                      >
                        {clock(c.at).slice(0, -2)}
                      </button>
                      <Input
                        // Remounts on undo, so the field shows the title it went back to.
                        key={c.title}
                        aria-label={labels.chapterTitle}
                        defaultValue={c.title}
                        className="h-8 text-sm"
                        onBlur={(e) => {
                          const title = e.currentTarget.value.trim()
                          if (title && title !== c.title)
                            history.edit({
                              ...edit,
                              chapters: edit.chapters.map((x) =>
                                x.id === c.id ? { ...x, title } : x,
                              ),
                            })
                        }}
                        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
                      />
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-8 shrink-0"
                        aria-label={labels.removeChapter(c.title)}
                        onClick={() =>
                          history.edit({
                            ...edit,
                            chapters: edit.chapters.filter((x) => x.id !== c.id),
                          })
                        }
                      >
                        <Trash2Icon />
                      </Button>
                    </li>
                  ))}
                </ol>
              </section>
              <SyncedTranscript
                segments={words}
                time={time}
                onSeek={setTime}
                labels={{ transcript: labels.transcript }}
                className="[&>section]:max-h-72 [&>section]:p-3 [&>section]:text-sm [&>section]:leading-6"
              />
            </aside>
          </div>
        </div>
      </div>
    </section>
  )
}

/** A level from 0 to 1 as a bar that fills, green to amber to red near the top. */
function Meter({
  label,
  value,
  horizontal,
  className,
}: {
  label: string
  value: number
  horizontal?: boolean
  className?: string
}) {
  const percent = Math.round(value * 100)
  return (
    // biome-ignore lint/a11y/useSemanticElements: a native meter cannot be drawn as a gradient that fills
    <div
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      className={cn('relative shrink-0 overflow-hidden rounded-full bg-muted', className)}
    >
      <div
        className="absolute inset-0 bg-[linear-gradient(to_top,var(--chart-2)_60%,var(--chart-4)_85%,var(--destructive))] data-horizontal:bg-[linear-gradient(to_right,var(--chart-2)_60%,var(--chart-4)_85%,var(--destructive))]"
        data-horizontal={horizontal || undefined}
        style={{
          clipPath: horizontal
            ? `inset(0 ${100 - percent}% 0 0)`
            : `inset(${100 - percent}% 0 0 0)`,
        }}
      />
    </div>
  )
}

export { Editor04 }
