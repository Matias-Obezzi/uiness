'use client'

import {
  CircleIcon,
  Redo2Icon,
  SplineIcon,
  SquareIcon,
  Trash2Icon,
  TypeIcon,
  Undo2Icon,
} from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import {
  type BezierPoints,
  EasingEditor,
  type EasingValue,
  springToLinear,
} from '@/components/ui/easing-editor'
import {
  formatTimecode,
  type KeyframeEasing,
  MotionTimeline,
  type TimelineKeyframe,
  type TimelineTrack,
  valueAt,
} from '@/components/ui/motion-timeline'
import { NumberField } from '@/components/ui/number-field'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { TransformBox, type TransformValue } from '@/components/ui/transform-box'
import { cn } from '@/lib/utils'

export type MotionProperty = 'x' | 'y' | 'scale' | 'rotation' | 'opacity'

export interface MotionLayer {
  id: string
  /** Unique: the timeline groups tracks by it. */
  name: string
  kind: 'rect' | 'ellipse' | 'text'
  /** Size before scaling, in stage units (the stage is 640 by 360). */
  width: number
  height: number
  /** Any CSS color. */
  color: string
  text?: string
  /** Where its center sits, and its look, when the property has no keyframes. */
  x: number
  y: number
  scale: number
  rotation: number
  opacity: number
}

export interface MotionScene {
  /** Front to back. */
  layers: MotionLayer[]
  /** One per animated property, with the id `layerId:property`. */
  tracks: TimelineTrack[]
  /** Custom curves by keyframe id, set in the easing editor. They shape the way to the next key. */
  curves: Record<string, EasingValue>
}

export interface Editor01Labels {
  title: string
  undo: string
  redo: string
  layers: string
  addRect: string
  addEllipse: string
  addText: string
  deleteLayer: string
  stage: string
  inspector: string
  noSelection: string
  keyframe: string
  noKeyframe: string
  easing: string
  hint: string
  properties: Record<MotionProperty, string>
  kinds: Record<MotionLayer['kind'], string>
}

export interface Editor01Props extends Omit<React.ComponentProps<'section'>, 'onChange'> {
  /** The scene it opens with. */
  defaultScene?: MotionScene
  /** Seconds. */
  duration?: number
  fps?: number
  /** Every edit, undo and redo, with the whole scene. */
  onChange?: (scene: MotionScene) => void
  labels?: Partial<Editor01Labels>
}

const defaultLabels: Editor01Labels = {
  title: 'Motion',
  undo: 'Undo',
  redo: 'Redo',
  layers: 'Layers',
  addRect: 'Add rectangle',
  addEllipse: 'Add ellipse',
  addText: 'Add text',
  deleteLayer: 'Delete layer',
  stage: 'Stage',
  inspector: 'Properties',
  noSelection: 'Select a layer on the stage or in the list.',
  keyframe: 'Keyframe',
  noKeyframe: 'Pick a keyframe in the timeline to shape its easing.',
  easing: 'Easing',
  hint: 'Edits on an animated property set a keyframe at the playhead.',
  properties: { x: 'X', y: 'Y', scale: 'Scale', rotation: 'Rotation', opacity: 'Opacity' },
  kinds: { rect: 'Rectangle', ellipse: 'Ellipse', text: 'Text' },
}

const STAGE_W = 640
const STAGE_H = 360
const PROPERTIES: MotionProperty[] = ['x', 'y', 'scale', 'rotation', 'opacity']

const key = (id: string, time: number, value: number, easing?: KeyframeEasing) => ({
  id,
  time,
  value,
  easing,
})

const defaultScene: MotionScene = {
  layers: [
    {
      id: 'title',
      name: 'Title',
      kind: 'text',
      width: 300,
      height: 56,
      color: 'var(--foreground)',
      text: 'Hello, motion',
      x: 320,
      y: 290,
      scale: 1,
      rotation: 0,
      opacity: 1,
    },
    {
      id: 'badge',
      name: 'Badge',
      kind: 'ellipse',
      width: 64,
      height: 64,
      color: 'var(--chart-2)',
      x: 120,
      y: 80,
      scale: 1,
      rotation: 0,
      opacity: 1,
    },
    {
      id: 'card',
      name: 'Card',
      kind: 'rect',
      width: 240,
      height: 150,
      color: 'var(--primary)',
      x: 320,
      y: 160,
      scale: 1,
      rotation: 0,
      opacity: 1,
    },
  ],
  tracks: [
    {
      id: 'title:opacity',
      layer: 'Title',
      property: 'opacity',
      keyframes: [key('t1', 0.6, 0, 'ease-out'), key('t2', 1.2, 1)],
    },
    {
      id: 'title:y',
      layer: 'Title',
      property: 'y',
      keyframes: [key('t3', 0.6, 320, 'ease-out'), key('t4', 1.2, 290)],
    },
    {
      id: 'badge:x',
      layer: 'Badge',
      property: 'x',
      keyframes: [key('b1', 0.4, 120, 'ease-in-out'), key('b2', 2.4, 520)],
    },
    {
      id: 'badge:rotation',
      layer: 'Badge',
      property: 'rotation',
      keyframes: [key('b3', 0.4, 0), key('b4', 2.4, 360)],
    },
    {
      id: 'card:scale',
      layer: 'Card',
      property: 'scale',
      keyframes: [key('c1', 0, 0.6, 'ease-out'), key('c2', 0.8, 1)],
    },
    {
      id: 'card:rotation',
      layer: 'Card',
      property: 'rotation',
      keyframes: [key('c3', 0, -12, 'ease-out'), key('c4', 0.8, 0)],
    },
  ],
  curves: {},
}

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))

/** The named easings the timeline draws, as curves, to start the editor from and map back to. */
const NAMED: [KeyframeEasing, BezierPoints][] = [
  ['linear', [0, 0, 1, 1]],
  ['ease-in', [0.42, 0, 1, 1]],
  ['ease-out', [0, 0, 0.58, 1]],
  ['ease-in-out', [0.42, 0, 0.58, 1]],
]

/** The timeline only draws named easings, so a custom curve shows as the closest one. */
function nearestNamed(value: EasingValue): KeyframeEasing {
  if (value.type === 'spring') return 'ease-out'
  let best = NAMED[0] as [KeyframeEasing, BezierPoints]
  let bestDistance = Number.POSITIVE_INFINITY
  for (const named of NAMED) {
    const d = named[1].reduce((sum, p, i) => sum + (p - (value.points[i] ?? 0)) ** 2, 0)
    if (d < bestDistance) {
      best = named
      bestDistance = d
    }
  }
  return best[0]
}

/** Progress in, eased progress out: a cubic bezier solved by bisection, or a sampled spring. */
function curveOf(value: EasingValue): (p: number) => number {
  if (value.type === 'bezier') {
    const [x1, y1, x2, y2] = value.points
    const at = (a: number, b: number, t: number) =>
      3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + t ** 3
    return (p) => {
      let lo = 0
      let hi = 1
      for (let i = 0; i < 24; i++) {
        const mid = (lo + hi) / 2
        if (at(x1, x2, mid) < p) lo = mid
        else hi = mid
      }
      return at(y1, y2, (lo + hi) / 2)
    }
  }
  // The spring's shape, stretched over the segment: its linear() points, evenly spaced.
  const points = springToLinear(value).easing.slice(7, -1).split(', ').map(Number)
  return (p) => {
    const i = clamp(p, 0, 1) * (points.length - 1)
    const lo = Math.floor(i)
    const a = points[lo] ?? 1
    return a + ((points[lo + 1] ?? 1) - a) * (i - lo)
  }
}

/** `valueAt`, except a segment whose first key has a custom curve follows that curve. */
function sample(
  keyframes: TimelineKeyframe[],
  time: number,
  curves: Map<string, (p: number) => number>,
) {
  const keys = [...keyframes].sort((a, b) => a.time - b.time)
  const next = keys.findIndex((k) => k.time > time)
  const a = keys[next - 1]
  const b = keys[next]
  const curve = a && b ? curves.get(a.id) : undefined
  if (!a || !b || !curve) return valueAt(keyframes, time)
  return a.value + (b.value - a.value) * curve((time - a.time) / (b.time - a.time))
}

/** The first `prefix-n` that is not taken, so ids stay unique without a random source. */
function freeId(prefix: string, taken: Set<string>) {
  let n = taken.size
  while (taken.has(`${prefix}-${n}`)) n++
  return `${prefix}-${n}`
}

/** Width of an element, kept up to date. `fallback` until it is measured. */
function useWidth(fallback: number) {
  const [node, setNode] = React.useState<HTMLElement | null>(null)
  const [width, setWidth] = React.useState(fallback)
  React.useEffect(() => {
    if (!node) return
    const observer = new ResizeObserver(([entry]) => {
      if (entry?.contentRect.width) setWidth(entry.contentRect.width)
    })
    observer.observe(node)
    return () => observer.disconnect()
  }, [node])
  return [setNode, width, node] as const
}

/**
 * Undo history where one gesture is one step: the first edit after a press or a key starts a
 * step, and the edits a drag keeps sending update that step instead of piling up.
 */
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

/** Keys typed into a field belong to the field. */
const inField = (target: EventTarget) =>
  target instanceof Element && !!target.closest('input, textarea, select, [contenteditable="true"]')

/** Space presses the focused control; it only plays from the stage or empty space. */
const ownsSpace = (target: EventTarget) =>
  target instanceof Element &&
  !!target.closest(
    'button, a, input, textarea, select, [role="slider"], [role="radio"], [role="tab"], [role="option"], [role="checkbox"], [contenteditable="true"]',
  )

const KIND_ICONS = { rect: SquareIcon, ellipse: CircleIcon, text: TypeIcon }

/**
 * A motion design editor. Layers sit on a stage where you select them and drag, resize and turn
 * them; a properties panel edits the same values with number fields; and a keyframe timeline at
 * the bottom drives the stage as it plays or scrubs. Changing a property that has keyframes sets
 * one at the playhead, the way After Effects does. Pick a key and the easing button opens a
 * curve or spring editor for the way to the next one.
 *
 * Space plays, Delete removes the selected layer, Ctrl or ⌘ Z undoes and Shift redoes. The stage
 * scales to its container, and in a narrow one the panels stack under it.
 */
function Editor01({
  defaultScene: initialScene = defaultScene,
  duration = 3,
  fps = 30,
  onChange,
  labels: labelsProp,
  className,
  ...props
}: Editor01Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const history = useHistory(initialScene, onChange)
  const scene = history.present
  const [selectedId, setSelectedId] = React.useState<string | null>(
    initialScene.layers[0]?.id ?? null,
  )
  const [keyId, setKeyId] = React.useState<string | null>(null)
  const [time, setTime] = React.useState(1.2)
  const [playing, setPlaying] = React.useState(false)
  const [setStage, stageWidth, stage] = useWidth(STAGE_W)
  const s = stageWidth / STAGE_W

  const curves = React.useMemo(
    () => new Map(Object.entries(scene.curves).map(([k, v]) => [k, curveOf(v)])),
    [scene.curves],
  )
  const trackOf = (layerId: string, property: MotionProperty) =>
    scene.tracks.find((t) => t.id === `${layerId}:${property}`)
  const read = (layer: MotionLayer, property: MotionProperty) => {
    const track = trackOf(layer.id, property)
    return track?.keyframes.length ? sample(track.keyframes, time, curves) : layer[property]
  }

  const selected = scene.layers.find((l) => l.id === selectedId)
  const pickedKey = keyId
    ? scene.tracks
        .flatMap((t) => t.keyframes.map((k) => ({ track: t, key: k })))
        .find((e) => e.key.id === keyId)
    : undefined

  /** Sets properties at the playhead: a keyframe where the property is animated, else the layer's own value. */
  const write = (layerId: string, changes: Partial<Record<MotionProperty, number>>) => {
    let { layers, tracks } = scene
    const at = Math.round(time * fps)
    for (const [property, value] of Object.entries(changes) as [MotionProperty, number][]) {
      const track = tracks.find((t) => t.id === `${layerId}:${property}`)
      if (track?.keyframes.length) {
        const hit = track.keyframes.find((k) => Math.round(k.time * fps) === at)
        const taken = new Set(tracks.flatMap((t) => t.keyframes.map((k) => k.id)))
        const keyframes = hit
          ? track.keyframes.map((k) => (k === hit ? { ...k, value } : k))
          : [...track.keyframes, { id: freeId('key', taken), time: at / fps, value }]
        tracks = tracks.map((t) => (t === track ? { ...t, keyframes } : t))
      } else {
        layers = layers.map((l) => (l.id === layerId ? { ...l, [property]: value } : l))
      }
    }
    history.edit({ ...scene, layers, tracks })
  }

  const toBox = (layer: MotionLayer): TransformValue => {
    const scale = read(layer, 'scale')
    const width = layer.width * scale
    const height = layer.height * scale
    return {
      x: (read(layer, 'x') - width / 2) * s,
      y: (read(layer, 'y') - height / 2) * s,
      width: width * s,
      height: height * s,
      rotation: read(layer, 'rotation'),
    }
  }

  const fromBox = (layer: MotionLayer, box: TransformValue) => {
    const before = toBox(layer)
    const changes: Partial<Record<MotionProperty, number>> = {}
    // Only what the gesture changed, so a move does not key the scale or the turn.
    if (Math.abs(box.width - before.width) > 0.01)
      changes.scale = Math.round((box.width / s / layer.width) * 100) / 100
    if (Math.abs(box.rotation - before.rotation) > 0.01)
      changes.rotation = Math.round(box.rotation > 180 ? box.rotation - 360 : box.rotation)
    if (Math.abs(box.x - before.x) > 0.01 || Math.abs(box.y - before.y) > 0.01) {
      changes.x = Math.round((box.x + box.width / 2) / s)
      changes.y = Math.round((box.y + box.height / 2) / s)
    }
    if (Object.keys(changes).length) write(layer.id, changes)
  }

  const addLayer = (kind: MotionLayer['kind']) => {
    const names = new Set(scene.layers.map((l) => l.name))
    let n = 1
    while (names.has(`${labels.kinds[kind]} ${n}`)) n++
    const layer: MotionLayer = {
      id: freeId('layer', new Set(scene.layers.map((l) => l.id))),
      name: `${labels.kinds[kind]} ${n}`,
      kind,
      width: kind === 'text' ? 220 : 120,
      height: kind === 'text' ? 48 : 120,
      color:
        kind === 'text' ? 'var(--foreground)' : `var(--chart-${(scene.layers.length % 5) + 1})`,
      text: kind === 'text' ? labels.kinds.text : undefined,
      x: STAGE_W / 2,
      y: STAGE_H / 2,
      scale: 1,
      rotation: 0,
      opacity: 1,
    }
    history.edit({
      ...scene,
      layers: [layer, ...scene.layers],
      tracks: [
        ...scene.tracks,
        ...PROPERTIES.map((p) => ({
          id: `${layer.id}:${p}`,
          layer: layer.name,
          property: p,
          keyframes: [],
        })),
      ],
    })
    setSelectedId(layer.id)
  }

  const removeLayer = () => {
    if (!selected) return
    history.edit({
      ...scene,
      layers: scene.layers.filter((l) => l !== selected),
      tracks: scene.tracks.filter((t) => !t.id.startsWith(`${selected.id}:`)),
    })
    setSelectedId(null)
    // The focused box is gone: the stage keeps the keys working.
    stage?.focus()
  }

  const setEasing = (value: EasingValue) => {
    if (!pickedKey) return
    const easing = nearestNamed(value)
    history.edit({
      ...scene,
      curves: { ...scene.curves, [pickedKey.key.id]: value },
      tracks: scene.tracks.map((t) =>
        t === pickedKey.track
          ? {
              ...t,
              keyframes: t.keyframes.map((k) => (k === pickedKey.key ? { ...k, easing } : k)),
            }
          : t,
      ),
    })
  }

  // Every property gets a track, empty ones included, so the timeline's + can start one.
  const tracks = scene.layers.flatMap((layer) =>
    PROPERTIES.map(
      (p) =>
        trackOf(layer.id, p) ?? {
          id: `${layer.id}:${p}`,
          layer: layer.name,
          property: p,
          keyframes: [],
        },
    ),
  )

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.defaultPrevented) return
    const mod = e.ctrlKey || e.metaKey
    const letter = e.key.toLowerCase()
    if (mod && (letter === 'z' || letter === 'y') && !inField(e.target)) {
      if (letter === 'y' || e.shiftKey) history.redo()
      else history.undo()
    } else if (e.key === ' ' && !ownsSpace(e.target)) setPlaying(!playing)
    else if ((e.key === 'Delete' || e.key === 'Backspace') && !inField(e.target) && selected)
      removeLayer()
    else return
    e.preventDefault()
  }

  const pickKey = (e: React.SyntheticEvent) => {
    const target = e.target as HTMLElement
    const keyEl = target.closest<HTMLElement>('[data-slot="motion-timeline-key"]')
    if (keyEl?.dataset.id) setKeyId(keyEl.dataset.id)
  }

  const iconButton = 'size-8'

  return (
    <section
      data-slot="block-editor-01"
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
            <h2 id={`${id}-title`} className="me-auto text-subheading">
              {labels.title}
            </h2>
            <Button
              variant="ghost"
              size="icon"
              className={iconButton}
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
              className={iconButton}
              aria-label={labels.redo}
              aria-keyshortcuts="Control+Shift+Z Meta+Shift+Z"
              disabled={!history.canRedo}
              onClick={history.redo}
            >
              <Redo2Icon />
            </Button>
          </header>

          <div className="grid @3xl:grid-cols-[12rem_minmax(0,1fr)_15rem]">
            <div className="order-2 border-t @3xl:order-none @3xl:border-t-0 @3xl:border-e">
              <div className="flex items-center gap-0.5 px-3 py-2">
                <h3 className="me-auto font-medium text-sm">{labels.layers}</h3>
                {(['rect', 'ellipse', 'text'] as const).map((kind) => {
                  const Icon = KIND_ICONS[kind]
                  return (
                    <Button
                      key={kind}
                      variant="ghost"
                      size="icon"
                      className="size-7"
                      aria-label={
                        kind === 'rect'
                          ? labels.addRect
                          : kind === 'ellipse'
                            ? labels.addEllipse
                            : labels.addText
                      }
                      onClick={() => addLayer(kind)}
                    >
                      <Icon />
                    </Button>
                  )
                })}
              </div>
              <ul aria-label={labels.layers} className="flex flex-col gap-0.5 px-1.5 pb-2">
                {scene.layers.map((layer) => {
                  const Icon = KIND_ICONS[layer.kind]
                  return (
                    <li key={layer.id}>
                      <button
                        type="button"
                        aria-pressed={layer.id === selectedId}
                        onClick={() => setSelectedId(layer.id)}
                        className="relative flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-sm outline-none hover:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring/60 aria-pressed:bg-accent pointer-coarse:py-3"
                      >
                        <Icon aria-hidden className="size-3.5 text-muted-foreground" />
                        <span className="truncate">{layer.name}</span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            </div>

            <div className="order-1 bg-muted/40 p-3 @3xl:order-none @xl:p-5">
              <section
                ref={setStage}
                tabIndex={-1}
                aria-label={labels.stage}
                className="relative aspect-video w-full overflow-hidden rounded-lg border bg-background shadow-sm outline-none"
                onPointerDown={(e) => {
                  if (e.target === e.currentTarget) setSelectedId(null)
                }}
              >
                {[...scene.layers].reverse().map((layer) => (
                  <TransformBox
                    key={layer.id}
                    aria-label={layer.name}
                    value={toBox(layer)}
                    selected={layer.id === selectedId}
                    onSelectedChange={(on) => on && setSelectedId(layer.id)}
                    onValueChange={(box) => fromBox(layer, box)}
                    lockAspect
                    minSize={8}
                  >
                    <div
                      className={cn(
                        'flex size-full items-center justify-center',
                        layer.kind === 'rect' && 'rounded-[12%] shadow-md',
                        layer.kind === 'ellipse' && 'rounded-full shadow-md',
                      )}
                      style={{
                        opacity: clamp(read(layer, 'opacity'), 0, 1),
                        background: layer.kind === 'text' ? undefined : layer.color,
                        color: layer.color,
                      }}
                    >
                      {layer.kind === 'text' && (
                        <span
                          className="whitespace-nowrap font-semibold tracking-tight"
                          style={{ fontSize: toBox(layer).height * 0.6 }}
                        >
                          {layer.text}
                        </span>
                      )}
                    </div>
                  </TransformBox>
                ))}
              </section>
            </div>

            <aside
              aria-label={labels.inspector}
              className="order-3 flex flex-col gap-4 border-t p-3 @3xl:order-none @3xl:border-t-0 @3xl:border-s"
            >
              <h3 className="font-medium text-sm">{labels.inspector}</h3>
              {selected ? (
                <>
                  <div className="flex items-center gap-2">
                    <span className="me-auto truncate text-sm">{selected.name}</span>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-7"
                      aria-label={labels.deleteLayer}
                      aria-keyshortcuts="Delete"
                      onClick={removeLayer}
                    >
                      <Trash2Icon />
                    </Button>
                  </div>
                  <div className="grid gap-x-4 gap-y-2 @md:grid-cols-2 @3xl:grid-cols-1">
                    {PROPERTIES.map((p) => {
                      const animated = !!trackOf(selected.id, p)?.keyframes.length
                      const percent = p === 'scale' || p === 'opacity'
                      return (
                        <div
                          key={p}
                          className="grid min-w-0 grid-cols-[4.5rem_minmax(0,1fr)] items-center gap-2 text-xs"
                        >
                          <span
                            aria-hidden
                            className="flex items-center gap-1 text-muted-foreground"
                          >
                            {labels.properties[p]}
                            {animated && (
                              <span aria-hidden className="size-1.5 rotate-45 bg-primary" />
                            )}
                          </span>
                          <NumberField
                            aria-label={labels.properties[p]}
                            value={Math.round(read(selected, p) * 100) / 100}
                            onValueChange={(v) => v !== null && write(selected.id, { [p]: v })}
                            step={percent ? 0.05 : 1}
                            largeStep={percent ? 0.25 : 10}
                            min={p === 'opacity' ? 0 : p === 'scale' ? 0.05 : undefined}
                            max={p === 'opacity' ? 1 : undefined}
                            formatOptions={
                              percent
                                ? { style: 'percent' }
                                : p === 'rotation'
                                  ? { style: 'unit', unit: 'degree' }
                                  : undefined
                            }
                            className="h-8 w-full"
                          />
                        </div>
                      )
                    })}
                  </div>
                  <p className="text-muted-foreground text-xs">{labels.hint}</p>
                </>
              ) : (
                <p className="text-muted-foreground text-sm">{labels.noSelection}</p>
              )}

              <div className="flex flex-col gap-2 border-t pt-3">
                <h3 className="font-medium text-sm">{labels.keyframe}</h3>
                {pickedKey ? (
                  <>
                    <p className="text-xs tabular-nums">
                      {pickedKey.track.layer} · {pickedKey.track.property}{' '}
                      <span className="text-muted-foreground">
                        {formatTimecode(pickedKey.key.time, fps)}
                      </span>
                    </p>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button variant="outline" size="sm" className="self-start">
                          <SplineIcon />
                          {labels.easing}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent align="end" className="w-[min(92vw,34rem)]">
                        <EasingEditor
                          value={
                            scene.curves[pickedKey.key.id] ?? {
                              type: 'bezier',
                              points: NAMED.find(([n]) => n === pickedKey.key.easing)?.[1] ?? [
                                0, 0, 1, 1,
                              ],
                            }
                          }
                          onValueChange={setEasing}
                        />
                      </PopoverContent>
                    </Popover>
                  </>
                ) : (
                  <p className="text-muted-foreground text-xs">{labels.noKeyframe}</p>
                )}
              </div>
            </aside>
          </div>

          <div className="border-t p-2" onPointerDownCapture={pickKey} onFocusCapture={pickKey}>
            <MotionTimeline
              tracks={tracks}
              onTracksChange={(next) =>
                history.edit({ ...scene, tracks: next.filter((t) => t.keyframes.length) })
              }
              time={time}
              onTimeChange={setTime}
              playing={playing}
              onPlayingChange={setPlaying}
              duration={duration}
              fps={fps}
              className="max-h-72 overflow-y-auto"
            />
          </div>
        </div>
      </div>
    </section>
  )
}

export { Editor01 }
