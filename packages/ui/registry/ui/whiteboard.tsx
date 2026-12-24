'use client'

import {
  ArrowUpRightIcon,
  CircleIcon,
  DownloadIcon,
  EraserIcon,
  HighlighterIcon,
  MousePointer2Icon,
  PenLineIcon,
  Redo2Icon,
  SquareIcon,
  Trash2Icon,
  TypeIcon,
  Undo2Icon,
} from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { Toolbar } from '@/components/ui/toolbar'
import { type Viewport, ZoomPan } from '@/components/ui/zoom-pan'
import { useLabels } from '@/lib/labels'
import { cn } from '@/lib/utils'

/* -------------------------------------------------------------------------------------------------
 * Shapes. Plain JSON in canvas pixels, so they can be stored and passed back through `value`.
 * -----------------------------------------------------------------------------------------------*/

export type WhiteboardTool =
  | 'select'
  | 'pen'
  | 'highlighter'
  | 'eraser'
  | 'rectangle'
  | 'ellipse'
  | 'arrow'
  | 'text'

interface ShapeBase {
  id: string
  /** Any CSS color. `currentColor` follows the text color, so it flips with the theme. */
  color: string
  /** Stroke width in canvas pixels; text grows with it. */
  size: number
}

export type WhiteboardShape = ShapeBase &
  (
    | {
        type: 'pen' | 'highlighter'
        /** `[x, y, pressure]`, pressure 0 to 1 (0.5 without a pen). */
        points: [number, number, number][]
      }
    | { type: 'rectangle' | 'ellipse' | 'arrow'; from: [number, number]; to: [number, number] }
    | { type: 'text'; x: number; y: number; text: string }
  )

type Box = { x: number; y: number; width: number; height: number }
type Pt = [number, number]

const round = (n: number) => Math.round(n * 100) / 100
const mid = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
const pt = (p: number[]) => `${round(p[0] ?? 0)} ${round(p[1] ?? 0)}`
const fontSize = (size: number) => 12 + size * 3.5

/** Quadratic curves through the midpoints, which is what keeps a hand-drawn line round. */
function curve(points: Pt[]) {
  let d = ''
  for (let i = 1; i < points.length - 1; i++) {
    d += `Q${pt(points[i] as Pt)} ${pt(mid(points[i] as Pt, points[i + 1] as Pt))}`
  }
  const last = points[points.length - 1]
  return last ? `${d}L${pt(last)}` : d
}

/**
 * A pen stroke as a filled outline: each point pushed out to both sides by its own width, so
 * pressure shows as a thicker line, with round caps at both ends.
 */
function penPath(points: [number, number, number][], size: number) {
  const width = (p: number) => size * (0.25 + 1.5 * p)
  const first = points[0]
  if (!first) return ''
  if (points.length === 1) {
    const r = width(first[2]) / 2
    return `M${round(first[0] - r)} ${round(first[1])}a${round(r)} ${round(r)} 0 1 0 ${round(r * 2)} 0a${round(r)} ${round(r)} 0 1 0 ${round(-r * 2)} 0Z`
  }
  const left: Pt[] = []
  const right: Pt[] = []
  points.forEach(([x, y, p], i) => {
    const prev = points[i - 1] ?? points[i]
    const next = points[i + 1] ?? points[i]
    if (!prev || !next) return
    const tx = next[0] - prev[0]
    const ty = next[1] - prev[1]
    const k = width(p) / 2 / (Math.hypot(tx, ty) || 1)
    left.push([x - ty * k, y + tx * k])
    right.push([x + ty * k, y - tx * k])
  })
  right.reverse()
  const r0 = round(width(first[2]) / 2)
  const r1 = round(width(points[points.length - 1]?.[2] ?? 0.5) / 2)
  return `M${pt(left[0] as Pt)}${curve(left)}A${r1} ${r1} 0 0 0 ${pt(right[0] as Pt)}${curve(right)}A${r0} ${r0} 0 0 0 ${pt(left[0] as Pt)}Z`
}

/** Two lines for the head: a third of a turn wide, longer for thicker arrows. */
function arrowPath(from: Pt, to: Pt, size: number) {
  const angle = Math.atan2(to[1] - from[1], to[0] - from[0])
  const head = 8 + size * 3
  const wing = (turn: number): Pt => [
    to[0] - head * Math.cos(angle + turn),
    to[1] - head * Math.sin(angle + turn),
  ]
  return `M${pt(from)}L${pt(to)}M${pt(wing(0.5))}L${pt(to)}L${pt(wing(-0.5))}`
}

/** The box around a shape. */
export function shapeBounds(shape: WhiteboardShape): Box {
  if (shape.type === 'text') {
    const f = fontSize(shape.size)
    // shortcut: guesses text width from its length; measure with canvas measureText if a font is far from average
    return { x: shape.x, y: shape.y, width: shape.text.length * f * 0.6, height: f * 1.2 }
  }
  const pts: Pt[] =
    'points' in shape ? shape.points.map(([x, y]) => [x, y]) : [shape.from, shape.to]
  const xs = pts.map((p) => p[0])
  const ys = pts.map((p) => p[1])
  const pad = shape.type === 'highlighter' ? shape.size * 2 : shape.size
  const x = Math.min(...xs) - pad
  const y = Math.min(...ys) - pad
  return { x, y, width: Math.max(...xs) + pad - x, height: Math.max(...ys) + pad - y }
}

function unionBounds(shapes: WhiteboardShape[]): Box | null {
  if (!shapes.length) return null
  const boxes = shapes.map(shapeBounds)
  const x = Math.min(...boxes.map((b) => b.x))
  const y = Math.min(...boxes.map((b) => b.y))
  const right = Math.max(...boxes.map((b) => b.x + b.width))
  const bottom = Math.max(...boxes.map((b) => b.y + b.height))
  return { x, y, width: right - x, height: bottom - y }
}

function distanceToSegment(p: Pt, a: Pt, b: Pt) {
  const dx = b[0] - a[0]
  const dy = b[1] - a[1]
  const t = Math.max(
    0,
    Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)),
  )
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy)
}

/** Whether a point touches a shape: along the line for strokes and arrows, in the box otherwise. */
export function hitShape(shape: WhiteboardShape, p: Pt, tolerance: number) {
  if (shape.type === 'pen' || shape.type === 'highlighter' || shape.type === 'arrow') {
    const pts: Pt[] =
      'points' in shape ? shape.points.map(([x, y]) => [x, y]) : [shape.from, shape.to]
    const reach = tolerance + shape.size * (shape.type === 'highlighter' ? 2 : 0.75)
    if (pts.length === 1)
      return Math.hypot(p[0] - (pts[0]?.[0] ?? 0), p[1] - (pts[0]?.[1] ?? 0)) <= reach
    return pts.some((a, i) => i > 0 && distanceToSegment(p, pts[i - 1] as Pt, a) <= reach)
  }
  const b = shapeBounds(shape)
  return (
    p[0] >= b.x - tolerance &&
    p[0] <= b.x + b.width + tolerance &&
    p[1] >= b.y - tolerance &&
    p[1] <= b.y + b.height + tolerance
  )
}

function moveShape(shape: WhiteboardShape, dx: number, dy: number): WhiteboardShape {
  if (shape.type === 'text') return { ...shape, x: shape.x + dx, y: shape.y + dy }
  if ('points' in shape)
    return { ...shape, points: shape.points.map(([x, y, p]) => [x + dx, y + dy, p]) }
  return {
    ...shape,
    from: [shape.from[0] + dx, shape.from[1] + dy],
    to: [shape.to[0] + dx, shape.to[1] + dy],
  }
}

/** One shape as plain SVG attributes, no classes, so the export looks like the screen. */
const ShapeView = React.memo(function ShapeView({ shape }: { shape: WhiteboardShape }) {
  const { color, size } = shape
  const line = {
    fill: 'none',
    stroke: color,
    strokeWidth: size,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  }
  switch (shape.type) {
    case 'pen':
      return <path d={penPath(shape.points, size)} fill={color} />
    case 'highlighter':
      return (
        <path
          d={`M${pt(shape.points[0] ?? [0, 0, 0])}${curve(shape.points.map(([x, y]) => [x, y]))}`}
          {...line}
          strokeWidth={size * 4}
          strokeOpacity={0.35}
        />
      )
    case 'rectangle':
    case 'ellipse': {
      const x = Math.min(shape.from[0], shape.to[0])
      const y = Math.min(shape.from[1], shape.to[1])
      const width = Math.abs(shape.to[0] - shape.from[0])
      const height = Math.abs(shape.to[1] - shape.from[1])
      return shape.type === 'rectangle' ? (
        <rect x={x} y={y} width={width} height={height} rx={4} {...line} />
      ) : (
        <ellipse cx={x + width / 2} cy={y + height / 2} rx={width / 2} ry={height / 2} {...line} />
      )
    }
    case 'arrow':
      return <path d={arrowPath(shape.from, shape.to, size)} {...line} />
    case 'text':
      return (
        <text
          x={shape.x}
          y={shape.y}
          fill={color}
          fontSize={fontSize(size)}
          fontFamily="system-ui, sans-serif"
          dominantBaseline="hanging"
        >
          {shape.text}
        </text>
      )
  }
})

/* -------------------------------------------------------------------------------------------------
 * Labels and props
 * -----------------------------------------------------------------------------------------------*/

export interface WhiteboardLabels {
  /** Name of the drawing surface. */
  board: string
  /** Read after the name when something is drawn. */
  shapes: (count: number) => string
  /** Read after the name when nothing is drawn. */
  empty: string
  select: string
  pen: string
  highlighter: string
  eraser: string
  rectangle: string
  ellipse: string
  arrow: string
  text: string
  /** Names the row of colors, sizes and actions. */
  style: string
  color: string
  size: string
  ink: string
  red: string
  orange: string
  green: string
  blue: string
  violet: string
  small: string
  medium: string
  large: string
  undo: string
  redo: string
  clear: string
  exportPng: string
  exportSvg: string
}

export const defaultWhiteboardLabels: WhiteboardLabels = {
  board: 'Whiteboard',
  shapes: (count: number) => `${count} ${count === 1 ? 'shape' : 'shapes'}`,
  empty: 'empty',
  select: 'Select',
  pen: 'Pen',
  highlighter: 'Highlighter',
  eraser: 'Eraser',
  rectangle: 'Rectangle',
  ellipse: 'Ellipse',
  arrow: 'Arrow',
  text: 'Text',
  style: 'Style',
  color: 'Color',
  size: 'Size',
  ink: 'Ink',
  red: 'Red',
  orange: 'Orange',
  green: 'Green',
  blue: 'Blue',
  violet: 'Violet',
  small: 'Small',
  medium: 'Medium',
  large: 'Large',
  undo: 'Undo',
  redo: 'Redo',
  clear: 'Clear',
  exportPng: 'Export PNG',
  exportSvg: 'Export SVG',
}

const COLORS = [
  ['ink', 'currentColor'],
  ['red', '#ef4444'],
  ['orange', '#f97316'],
  ['green', '#22c55e'],
  ['blue', '#3b82f6'],
  ['violet', '#8b5cf6'],
] as const

const SIZES = [
  ['small', 2],
  ['medium', 4],
  ['large', 8],
] as const

const TOOLS: [WhiteboardTool, React.ReactNode, string][] = [
  ['select', <MousePointer2Icon key="select" />, 'v'],
  ['pen', <PenLineIcon key="pen" />, 'p'],
  ['highlighter', <HighlighterIcon key="highlighter" />, 'h'],
  ['eraser', <EraserIcon key="eraser" />, 'e'],
  ['rectangle', <SquareIcon key="rectangle" />, 'r'],
  ['ellipse', <CircleIcon key="ellipse" />, 'o'],
  ['arrow', <ArrowUpRightIcon key="arrow" />, 'a'],
  ['text', <TypeIcon key="text" />, 't'],
]

export interface WhiteboardHandle {
  /** An SVG document of everything drawn, cropped to it. */
  toSVG: (options?: { background?: string; padding?: number }) => string
  /** A PNG data URL of the same. Scale defaults to 2 for sharp prints. */
  toPNG: (options?: { background?: string; padding?: number; scale?: number }) => Promise<string>
}

export interface WhiteboardProps
  extends Omit<React.ComponentProps<'div'>, 'onChange' | 'defaultValue' | 'ref'> {
  /** Export the drawing from code. */
  ref?: React.Ref<WhiteboardHandle>
  /** The shapes. Controlled. */
  value?: WhiteboardShape[]
  /** The starting shapes when uncontrolled. */
  defaultValue?: WhiteboardShape[]
  /** Called after every finished stroke, shape, move, erase, undo, redo and clear. */
  onChange?: (shapes: WhiteboardShape[]) => void
  /** Classes for the canvas, its height included. `className` goes on the wrapper. */
  canvasClassName?: string
  /** Words to use instead of the English ones. A `LabelsProvider` sets them for the whole app. */
  labels?: Partial<WhiteboardLabels>
}

type Gesture = {
  toWorld: (clientX: number, clientY: number) => Pt
  start: Pt
  base: WhiteboardShape[]
  zoom: number
  draft?: WhiteboardShape
  moving?: string
  /** The shapes as the gesture left them, committed on release. */
  result?: WhiteboardShape[]
}

let next = 0
const uid = () => `${Date.now().toString(36)}${(next++).toString(36)}`

/** A target the keyboard types into, where the board's keys must stay out of the way. */
const typing = (target: EventTarget) =>
  target instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)

function download(url: string, filename: string) {
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
}

/* -------------------------------------------------------------------------------------------------
 * Whiteboard
 * -----------------------------------------------------------------------------------------------*/

/**
 * A board to sketch on: pen with pressure, highlighter, eraser, boxes, ellipses, arrows and
 * text, on a canvas that pans and zooms. Shapes are data, so `onChange` hands over JSON and
 * `value` brings it back. Undo, redo, clear and export to PNG or SVG sit above the canvas.
 */
// shortcut: no multi select, resize handles, text re-editing or live collaboration; reach for tldraw or Excalidraw when a board needs those
function Whiteboard({
  ref,
  value: valueProp,
  defaultValue,
  onChange,
  canvasClassName,
  labels: labelsProp,
  className,
  onKeyDown,
  onKeyUp,
  ...props
}: WhiteboardProps) {
  const labels = useLabels('whiteboard', defaultWhiteboardLabels, labelsProp)
  const [internal, setInternal] = React.useState<WhiteboardShape[]>(defaultValue ?? [])
  const shapes = valueProp ?? internal
  const shapesRef = React.useRef(shapes)
  React.useLayoutEffect(() => {
    shapesRef.current = shapes
  })
  const [past, setPast] = React.useState<WhiteboardShape[][]>([])
  const [future, setFuture] = React.useState<WhiteboardShape[][]>([])
  const [working, setWorking] = React.useState<WhiteboardShape[] | null>(null)
  const [tool, setTool] = React.useState<WhiteboardTool>('pen')
  const [color, setColor] = React.useState<string>('currentColor')
  const [size, setSize] = React.useState(4)
  const [selected, setSelected] = React.useState<string | null>(null)
  const [editing, setEditing] = React.useState<{ x: number; y: number } | null>(null)
  const stageRef = React.useRef<HTMLDivElement>(null)
  const shapesLayer = React.useRef<SVGGElement>(null)
  const viewRef = React.useRef<Viewport>({ x: 0, y: 0, zoom: 1 })
  const gesture = React.useRef<Gesture | null>(null)
  const spaceRef = React.useRef(false)

  const apply = (list: WhiteboardShape[]) => {
    shapesRef.current = list
    if (valueProp === undefined) setInternal(list)
    onChange?.(list)
  }
  const commit = (list: WhiteboardShape[]) => {
    // Read now: the updater runs later, after `apply` has moved the ref on.
    const previous = shapesRef.current
    setPast((p) => [...p.slice(-99), previous])
    setFuture([])
    apply(list)
  }
  const undo = () => {
    const previous = past[past.length - 1]
    if (!previous) return
    setPast(past.slice(0, -1))
    setFuture([shapesRef.current, ...future])
    apply(previous)
  }
  const redo = () => {
    const [following, ...rest] = future
    if (!following) return
    setFuture(rest)
    setPast([...past, shapesRef.current])
    apply(following)
  }
  const canvas = () => stageRef.current?.querySelector<HTMLElement>('[data-slot=zoom-pan]')

  const toSVG: WhiteboardHandle['toSVG'] = ({ background, padding = 16 } = {}) => {
    const box = unionBounds(shapesRef.current) ?? { x: 0, y: 0, width: 0, height: 0 }
    const x = round(box.x - padding)
    const y = round(box.y - padding)
    const width = round(box.width + padding * 2)
    const height = round(box.height + padding * 2)
    const layer = shapesLayer.current
    // currentColor in an exported file means the ink of the board as it is on screen now.
    const ink = layer ? getComputedStyle(layer).color || '#000' : '#000'
    const body = layer ? new XMLSerializer().serializeToString(layer) : ''
    const bg = background
      ? `<rect x="${x}" y="${y}" width="${width}" height="${height}" fill="${background}"/>`
      : ''
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${x} ${y} ${width} ${height}" color="${ink}">${bg}${body}</svg>`
  }

  const toPNG: WhiteboardHandle['toPNG'] = async ({ scale = 2, ...options } = {}) => {
    const svg = toSVG(options)
    const image = new Image()
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
    await image.decode()
    const out = document.createElement('canvas')
    out.width = Math.max(1, Math.round(image.width * scale))
    out.height = Math.max(1, Math.round(image.height * scale))
    out.getContext('2d')?.drawImage(image, 0, 0, out.width, out.height)
    return out.toDataURL('image/png')
  }

  React.useImperativeHandle(ref, () => ({ toSVG, toPNG }))

  const exportAs = async (kind: 'png' | 'svg') => {
    const el = canvas()
    const background = el ? getComputedStyle(el).backgroundColor : undefined
    if (kind === 'png') return download(await toPNG({ background }), 'whiteboard.png')
    const url = URL.createObjectURL(new Blob([toSVG({ background })], { type: 'image/svg+xml' }))
    download(url, 'whiteboard.svg')
    setTimeout(() => URL.revokeObjectURL(url), 0)
  }

  /* Drawing */

  const pressure = (e: PointerEvent | React.PointerEvent) =>
    round(e.pointerType === 'pen' && e.pressure > 0 ? e.pressure : 0.5)

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || spaceRef.current || typing(e.target)) return
    const box = e.currentTarget.getBoundingClientRect()
    const view = viewRef.current
    const toWorld = (clientX: number, clientY: number): Pt => [
      (clientX - box.left - view.x) / view.zoom,
      (clientY - box.top - view.y) / view.zoom,
    ]
    const start = toWorld(e.clientX, e.clientY)
    const base = shapesRef.current
    const g: Gesture = { toWorld, start, base, zoom: view.zoom }
    if (tool === 'select') {
      const hit = [...base].reverse().find((s) => hitShape(s, start, 6 / view.zoom))
      setSelected(hit?.id ?? null)
      // Pressing empty space with the select tool lets the canvas pan instead.
      if (!hit) return
      g.moving = hit.id
    } else if (tool === 'eraser') {
      g.base = base.filter((s) => !hitShape(s, start, 8 / view.zoom))
      if (g.base.length !== base.length) g.result = g.base
      setWorking(g.base)
    } else if (tool === 'pen' || tool === 'highlighter') {
      g.draft = { id: uid(), type: tool, color, size, points: [[...start, pressure(e)]] }
    } else if (tool !== 'text') {
      g.draft = { id: uid(), type: tool, color, size, from: start, to: start }
    }
    if (g.draft) setWorking([...base, g.draft])
    if (tool !== 'select') setSelected(null)
    e.preventDefault()
    e.currentTarget.focus({ preventScroll: true })
    stageRef.current?.setPointerCapture?.(e.pointerId)
    gesture.current = g
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const g = gesture.current
    if (!g) return
    const at = g.toWorld(e.clientX, e.clientY)
    const draft = g.draft
    if (g.moving) {
      const dx = at[0] - g.start[0]
      const dy = at[1] - g.start[1]
      g.result = g.base.map((s) => (s.id === g.moving ? moveShape(s, dx, dy) : s))
      setWorking(g.result)
    } else if (tool === 'eraser') {
      const kept = g.base.filter((s) => !hitShape(s, at, 8 / g.zoom))
      if (kept.length === g.base.length) return
      g.base = kept
      g.result = kept
      setWorking(kept)
    } else if (draft && 'points' in draft) {
      const points = [...draft.points]
      const events = e.nativeEvent.getCoalescedEvents?.() ?? []
      for (const ev of events.length ? events : [e.nativeEvent]) {
        const raw = g.toWorld(ev.clientX, ev.clientY)
        const last = points[points.length - 1] as [number, number, number]
        // Ease each point toward the pointer, and drop ones under a screen pixel: steadier ink.
        const x = round(last[0] + (raw[0] - last[0]) * 0.6)
        const y = round(last[1] + (raw[1] - last[1]) * 0.6)
        if (Math.hypot(x - last[0], y - last[1]) * g.zoom < 1) continue
        points.push([x, y, pressure(ev)])
      }
      g.draft = { ...draft, points }
      setWorking([...g.base, g.draft])
    } else if (draft && 'to' in draft) {
      g.draft = { ...draft, to: [round(at[0]), round(at[1])] }
      setWorking([...g.base, g.draft])
    }
  }

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const g = gesture.current
    if (!g) return
    gesture.current = null
    setWorking(null)
    let draft = g.draft
    if (tool === 'text') {
      // Opened on release: the press itself moves the focus, which would close the field at once.
      setEditing({ x: round(g.start[0]), y: round(g.start[1]) })
      return
    }
    if (draft && 'to' in draft) {
      const end = g.toWorld(e.clientX, e.clientY)
      if (Math.hypot(end[0] - g.start[0], end[1] - g.start[1]) * g.zoom < 2) return
    }
    if (draft && 'points' in draft) {
      // The eased points trail the pointer; end the line where the pointer let go.
      const end = g.toWorld(e.clientX, e.clientY)
      const last = draft.points[draft.points.length - 1] as [number, number, number]
      if (Math.hypot(end[0] - last[0], end[1] - last[1]) * g.zoom >= 1)
        draft = { ...draft, points: [...draft.points, [round(end[0]), round(end[1]), last[2]]] }
    }
    if (draft) commit([...g.base, draft])
    else if (g.result) commit(g.result)
  }

  const finishText = (input: HTMLInputElement, keep: boolean) => {
    const text = input.value.trim()
    if (keep && text && editing) {
      commit([...shapesRef.current, { id: uid(), type: 'text', color, size, ...editing, text }])
    }
    setEditing(null)
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(e)
    if (e.defaultPrevented || typing(e.target)) return
    const key = e.key.toLowerCase()
    if (e.key === ' ') spaceRef.current = true
    if ((e.ctrlKey || e.metaKey) && (key === 'z' || key === 'y')) {
      if (e.shiftKey || key === 'y') redo()
      else undo()
    } else if ((e.key === 'Delete' || e.key === 'Backspace') && selected) {
      commit(shapes.filter((s) => s.id !== selected))
      setSelected(null)
    } else if (e.key === 'Escape' && selected) setSelected(null)
    else return
    e.preventDefault()
  }

  const drawn = working ?? shapes
  const selection = tool === 'select' ? drawn.find((s) => s.id === selected) : undefined
  const selectedBox = selection ? shapeBounds(selection) : null
  const contentBox = unionBounds(shapes)

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: the shortcuts are a convenience, the buttons do the same
    <div
      data-slot="whiteboard"
      className={cn('flex w-full flex-col gap-2', className)}
      onKeyDown={handleKeyDown}
      onKeyUp={(e) => {
        onKeyUp?.(e)
        if (e.key === ' ') spaceRef.current = false
      }}
      {...props}
    >
      {/* biome-ignore lint/a11y/useSemanticElements: a fieldset would bring its own box model */}
      <div
        role="group"
        aria-label={labels.style}
        data-slot="whiteboard-style"
        className="flex flex-wrap items-center gap-2"
      >
        <ToggleGroup
          type="single"
          size="sm"
          aria-label={labels.color}
          value={color}
          onValueChange={(v) => v && setColor(v)}
        >
          {COLORS.map(([name, value]) => (
            <ToggleGroupItem key={name} value={value} aria-label={labels[name]}>
              <span
                aria-hidden="true"
                className={cn('size-4 rounded-full border', name === 'ink' && 'bg-foreground')}
                style={name === 'ink' ? undefined : { background: value }}
              />
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <ToggleGroup
          type="single"
          size="sm"
          aria-label={labels.size}
          value={String(size)}
          onValueChange={(v) => v && setSize(Number(v))}
        >
          {SIZES.map(([name, value]) => (
            <ToggleGroupItem key={name} value={String(value)} aria-label={labels[name]}>
              <span
                aria-hidden="true"
                className="rounded-full bg-foreground"
                style={{ width: value + 2, height: value + 2 }}
              />
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <div className="flex items-center">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-8"
            aria-label={labels.undo}
            aria-keyshortcuts="Control+Z Meta+Z"
            disabled={!past.length}
            onClick={undo}
          >
            <Undo2Icon />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-8"
            aria-label={labels.redo}
            aria-keyshortcuts="Control+Shift+Z Meta+Shift+Z"
            disabled={!future.length}
            onClick={redo}
          >
            <Redo2Icon />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-8"
            aria-label={labels.clear}
            disabled={!shapes.length}
            onClick={() => commit([])}
          >
            <Trash2Icon />
          </Button>
        </div>
        <div className="ml-auto flex items-center gap-1">
          <Button
            type="button"
            variant="outline"
            size="sm"
            aria-label={labels.exportPng}
            disabled={!shapes.length}
            onClick={() => exportAs('png')}
          >
            <DownloadIcon />
            PNG
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            aria-label={labels.exportSvg}
            disabled={!shapes.length}
            onClick={() => exportAs('svg')}
          >
            <DownloadIcon />
            SVG
          </Button>
        </div>
      </div>
      <div
        ref={stageRef}
        className="relative"
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        <ZoomPan
          labels={{
            canvas: `${labels.board}, ${shapes.length ? labels.shapes(shapes.length) : labels.empty}`,
          }}
          onViewportChange={(view) => {
            viewRef.current = view
          }}
          onPointerDown={handlePointerDown}
          className={cn(
            // Touch-size tools make the side toolbar taller: give it room above the zoom controls.
            'h-[28rem] w-full pointer-coarse:h-[34rem]',
            tool === 'select'
              ? 'cursor-default'
              : tool === 'text'
                ? 'cursor-text'
                : 'cursor-crosshair',
            canvasClassName,
          )}
        >
          {/* An empty box around the drawing, so fit and the minimap know where it is. */}
          {contentBox ? (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute"
              style={{
                left: contentBox.x,
                top: contentBox.y,
                width: contentBox.width,
                height: contentBox.height,
              }}
            />
          ) : null}
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-0 size-px overflow-visible text-foreground"
          >
            <g ref={shapesLayer} data-slot="whiteboard-shapes">
              {drawn.map((shape) => (
                <ShapeView key={shape.id} shape={shape} />
              ))}
            </g>
            {selectedBox ? (
              <rect
                data-slot="whiteboard-selection"
                x={selectedBox.x - 4}
                y={selectedBox.y - 4}
                width={selectedBox.width + 8}
                height={selectedBox.height + 8}
                fill="none"
                strokeDasharray="4 4"
                vectorEffect="non-scaling-stroke"
                className="stroke-primary"
              />
            ) : null}
          </svg>
          {editing ? (
            <input
              ref={(el) => el?.focus({ preventScroll: true })}
              aria-label={labels.text}
              data-slot="whiteboard-text-input"
              className="absolute min-w-24 rounded-sm bg-transparent p-0 leading-none outline-1 outline-ring outline-dashed [field-sizing:content]"
              style={{
                left: editing.x,
                top: editing.y,
                fontSize: fontSize(size),
                color: color === 'currentColor' ? undefined : color,
              }}
              onBlur={(e) => finishText(e.currentTarget, true)}
              onKeyDown={(e) => {
                if (e.key !== 'Enter' && e.key !== 'Escape') return
                e.preventDefault()
                // Blurring commits; Escape empties it first so nothing is kept.
                if (e.key === 'Escape') e.currentTarget.value = ''
                canvas()?.focus({ preventScroll: true })
              }}
            />
          ) : null}
        </ZoomPan>
        <Toolbar
          defaultEdge="left"
          value={tool}
          onValueChange={(id) => {
            setTool(id as WhiteboardTool)
            if (id !== 'select') setSelected(null)
          }}
          tools={TOOLS.map(([id, icon, shortcut]) => ({ id, icon, shortcut, label: labels[id] }))}
        />
      </div>
    </div>
  )
}

export { Whiteboard }
