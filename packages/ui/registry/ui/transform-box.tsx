'use client'

import * as React from 'react'
import { useClickOutside } from '@/hooks/use-click-outside'
import { useLabels } from '@/lib/labels'
import { cn } from '@/lib/utils'

export interface TransformBoxLabels {
  /** The box's name. */
  box: string
  /** How to work it from the keyboard. */
  hint: string
  /** Read once a move ends. */
  moved: (x: number, y: number) => string
  /** Read once a resize ends. */
  resized: (width: number, height: number) => string
  /** Read once a turn ends. */
  rotated: (degrees: number) => string
}

export const defaultTransformBoxLabels: TransformBoxLabels = {
  box: 'Transformable element',
  hint: 'Arrow keys move it, with Shift by 10 pixels. Alt or Control with the arrows resize it. The bracket keys rotate it.',
  moved: (x, y) => `Moved to ${x}, ${y}`,
  resized: (width, height) => `Resized to ${width} by ${height}`,
  rotated: (degrees) => `Rotated to ${degrees} degrees`,
}

/**
 * Where the element sits in its offset parent, in pixels: the top left corner and size of the
 * box before it turns, and the turn in degrees clockwise about its center (as CSS rotates it).
 */
export interface TransformValue {
  x: number
  y: number
  width: number
  height: number
  rotation: number
}

export type TransformHandle = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw'

const HANDLES: TransformHandle[] = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w']
/** The resize cursors in turn, one every 45 degrees from pointing up. */
const CURSORS = ['ns', 'nesw', 'ew', 'nwse']
const ANGLES = { n: 0, ne: 45, e: 90, se: 135, s: 180, sw: 225, w: 270, nw: 315 }

const normalize = (degrees: number) => ((degrees % 360) + 360) % 360

/** Turns the vector `x`, `y` by `degrees` clockwise on screen, where y points down. */
function turn(x: number, y: number, degrees: number): [number, number] {
  const a = (degrees * Math.PI) / 180
  return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]
}

/**
 * Drags one handle of `start` by `dx`, `dy` screen pixels. The travel is read in the element's
 * own axes, so a turned box resizes along its sides; the opposite handle stays put, or the
 * center with `fromCenter`. `keepAspect` holds the shape: a corner follows the side that grew
 * more, an edge brings the other side along, centered.
 */
export function resizeTransform(
  start: TransformValue,
  handle: TransformHandle,
  dx: number,
  dy: number,
  { keepAspect = false, fromCenter = false, minSize = 1 } = {},
): TransformValue {
  const sx = handle.includes('e') ? 1 : handle.includes('w') ? -1 : 0
  const sy = handle.includes('s') ? 1 : handle.includes('n') ? -1 : 0
  const [lx, ly] = turn(dx, dy, -start.rotation)
  const k = fromCenter ? 2 : 1
  let width = sx ? Math.max(minSize, start.width + sx * lx * k) : start.width
  let height = sy ? Math.max(minSize, start.height + sy * ly * k) : start.height
  if (keepAspect) {
    const byWidth =
      !sy || (sx && Math.abs(width / start.width - 1) > Math.abs(height / start.height - 1))
    const s = Math.max(
      byWidth ? width / start.width : height / start.height,
      minSize / start.width,
      minSize / start.height,
    )
    width = start.width * s
    height = start.height * s
  }
  const [ox, oy] = fromCenter
    ? [0, 0]
    : turn((sx * (width - start.width)) / 2, (sy * (height - start.height)) / 2, start.rotation)
  return {
    ...start,
    x: start.x + start.width / 2 + ox - width / 2,
    y: start.y + start.height / 2 + oy - height / 2,
    width,
    height,
  }
}

/** Half the width and height of the upright box around the turned element. */
function extent({ width, height, rotation }: TransformValue) {
  const a = (rotation * Math.PI) / 180
  const c = Math.abs(Math.cos(a))
  const s = Math.abs(Math.sin(a))
  return [(width * c + height * s) / 2, (width * s + height * c) / 2] as const
}

/** Whether the turned element lies wholly inside a `width` by `height` parent. */
export function fitsIn(value: TransformValue, width: number, height: number) {
  const [ex, ey] = extent(value)
  const cx = value.x + value.width / 2
  const cy = value.y + value.height / 2
  // Half a pixel of slack, so rounding at the edge does not count as leaving.
  return cx - ex > -0.5 && cy - ey > -0.5 && cx + ex < width + 0.5 && cy + ey < height + 0.5
}

/** Moves the element back inside a `width` by `height` parent, turn and all. */
export function clampMove(value: TransformValue, width: number, height: number): TransformValue {
  const [ex, ey] = extent(value)
  const cx = Math.min(Math.max(value.x + value.width / 2, ex), Math.max(ex, width - ex))
  const cy = Math.min(Math.max(value.y + value.height / 2, ey), Math.max(ey, height - ey))
  return { ...value, x: cx - value.width / 2, y: cy - value.height / 2 }
}

type Kind = 'move' | 'resize' | 'rotate'

export interface TransformBoxProps
  extends Omit<React.ComponentProps<'div'>, 'defaultValue' | 'onChange'> {
  value?: TransformValue
  /** Where it starts when the component owns the value. Default 160 by 120 at the top left. */
  defaultValue?: TransformValue
  /** Every change, including the ones during a drag. */
  onValueChange?: (value: TransformValue) => void
  /** Once a drag ends, and after each key press. */
  onChangeEnd?: (value: TransformValue) => void
  /** Whether the frame and handles show. */
  selected?: boolean
  defaultSelected?: boolean
  onSelectedChange?: (selected: boolean) => void
  /** Always keep the shape while resizing, as holding Shift does. */
  lockAspect?: boolean
  /** The smallest width and height, in pixels. Default 16. */
  minSize?: number
  /** `parent` keeps it, turn and all, inside its offset parent. */
  bounds?: 'parent'
  labels?: Partial<TransformBoxLabels>
}

/**
 * Wraps any element in a selection frame you can move, resize and rotate, like an object on a
 * design canvas. Drag the body to move it, the eight handles to resize it in its own axes even
 * when turned, and the round handle to rotate it. Shift keeps the shape while resizing and
 * snaps the turn to 15 degrees; Alt resizes from the center. It is placed absolutely, so give
 * the parent `position: relative`. Pressing outside deselects it.
 */
function TransformBox({
  value: valueProp,
  defaultValue = { x: 0, y: 0, width: 160, height: 120, rotation: 0 },
  onValueChange,
  onChangeEnd,
  selected: selectedProp,
  defaultSelected = false,
  onSelectedChange,
  lockAspect = false,
  minSize = 16,
  bounds,
  labels: labelsProp,
  className,
  style,
  children,
  ...props
}: TransformBoxProps) {
  const labels = useLabels('transform-box', defaultTransformBoxLabels, labelsProp)
  const hintId = React.useId()
  const ref = React.useRef<HTMLDivElement>(null)
  const [inner, setInner] = React.useState(defaultValue)
  const value = valueProp ?? inner
  const [innerSelected, setInnerSelected] = React.useState(defaultSelected)
  const selected = selectedProp ?? innerSelected
  const [announcement, setAnnouncement] = React.useState('')
  const drag = React.useRef<{
    kind: Kind
    handle?: TransformHandle
    x: number
    y: number
    start: TransformValue
    last: TransformValue
    angle: number
  } | null>(null)

  const select = (next: boolean) => {
    if (next === selected) return
    setInnerSelected(next)
    onSelectedChange?.(next)
  }
  useClickOutside(ref, () => select(false))

  const parent = () => {
    const p = ref.current?.offsetParent
    const r = p?.getBoundingClientRect()
    return {
      left: (r?.left ?? 0) + (p?.clientLeft ?? 0),
      top: (r?.top ?? 0) + (p?.clientTop ?? 0),
      width: p?.clientWidth ?? Number.POSITIVE_INFINITY,
      height: p?.clientHeight ?? Number.POSITIVE_INFINITY,
    }
  }

  /** Applies a change, held to the bounds. Returns what was kept. */
  const apply = (next: TransformValue, kind: Kind, from: TransformValue) => {
    let kept = next
    if (bounds === 'parent') {
      const { width, height } = parent()
      if (kind === 'move') kept = clampMove(next, width, height)
      // A resize or turn that would leave the parent stops where it was.
      else if (!fitsIn(next, width, height)) kept = from
    }
    if (kept !== from) {
      setInner(kept)
      onValueChange?.(kept)
    }
    return kept
  }

  const finish = (end: TransformValue, kind: Kind) => {
    onChangeEnd?.(end)
    setAnnouncement(
      kind === 'move'
        ? labels.moved(Math.round(end.x), Math.round(end.y))
        : kind === 'resize'
          ? labels.resized(Math.round(end.width), Math.round(end.height))
          : labels.rotated(Math.round(end.rotation)),
    )
  }

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return
    select(true)
    e.currentTarget.setPointerCapture?.(e.pointerId)
    const handle = (e.target as HTMLElement).dataset.handle
    const p = parent()
    const x = e.clientX - p.left
    const y = e.clientY - p.top
    const cx = value.x + value.width / 2
    const cy = value.y + value.height / 2
    drag.current = {
      kind: handle === 'rotate' ? 'rotate' : handle ? 'resize' : 'move',
      handle: handle && handle !== 'rotate' ? (handle as TransformHandle) : undefined,
      x,
      y,
      start: value,
      last: value,
      angle: (Math.atan2(y - cy, x - cx) * 180) / Math.PI,
    }
  }

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d) return
    const p = parent()
    const x = e.clientX - p.left
    const y = e.clientY - p.top
    const { start } = d
    let next: TransformValue
    if (d.kind === 'move') next = { ...start, x: start.x + x - d.x, y: start.y + y - d.y }
    else if (d.kind === 'resize' && d.handle)
      next = resizeTransform(start, d.handle, x - d.x, y - d.y, {
        keepAspect: lockAspect || e.shiftKey,
        fromCenter: e.altKey,
        minSize,
      })
    else {
      const cy = start.y + start.height / 2
      const cx = start.x + start.width / 2
      const angle = (Math.atan2(y - cy, x - cx) * 180) / Math.PI
      const raw = start.rotation + angle - d.angle
      next = { ...start, rotation: normalize(e.shiftKey ? Math.round(raw / 15) * 15 : raw) }
    }
    d.last = apply(next, d.kind, d.last)
  }

  const onPointerUp = () => {
    const d = drag.current
    drag.current = null
    if (d && d.last !== d.start) finish(d.last, d.kind)
  }

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const arrow = (
      { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<
        string,
        [number, number]
      >
    )[e.key]
    const step = e.shiftKey ? 10 : 1
    const spin =
      e.key === '[' || e.key === '{' || e.code === 'BracketLeft'
        ? -1
        : e.key === ']' || e.key === '}' || e.code === 'BracketRight'
          ? 1
          : 0
    let next: TransformValue
    let kind: Kind
    if (arrow && (e.altKey || e.ctrlKey || e.metaKey)) {
      // Right and down grow it from its own left and top sides, wherever it points.
      const [dx, dy] = turn(arrow[0] * step, arrow[1] * step, value.rotation)
      next = resizeTransform(value, arrow[0] ? 'e' : 's', dx, dy, {
        keepAspect: lockAspect,
        minSize,
      })
      kind = 'resize'
    } else if (arrow) {
      next = { ...value, x: value.x + arrow[0] * step, y: value.y + arrow[1] * step }
      kind = 'move'
    } else if (spin) {
      next = { ...value, rotation: normalize(value.rotation + spin * (e.shiftKey ? 15 : 1)) }
      kind = 'rotate'
    } else {
      if (e.key === 'Escape') select(false)
      return
    }
    e.preventDefault()
    select(true)
    const kept = apply(next, kind, value)
    if (kept !== value) finish(kept, kind)
  }

  return (
    // biome-ignore lint/a11y/useSemanticElements: no element is a movable box; a group names it
    <div
      ref={ref}
      role="group"
      // biome-ignore lint/a11y/noNoninteractiveTabindex: it takes focus so the keys can move it
      tabIndex={0}
      data-slot="transform-box"
      data-selected={selected || undefined}
      aria-label={labels.box}
      aria-describedby={hintId}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onKeyDown={onKeyDown}
      onFocus={() => select(true)}
      // An image inside would otherwise start the browser's own drag and drop.
      onDragStart={(e) => e.preventDefault()}
      className={cn(
        'absolute cursor-move touch-none select-none outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
        className,
      )}
      style={{
        left: value.x,
        top: value.y,
        width: value.width,
        height: value.height,
        transform: `rotate(${value.rotation}deg)`,
        ...style,
      }}
      {...props}
    >
      {children}
      {selected && (
        <div
          aria-hidden="true"
          data-slot="transform-box-frame"
          className="pointer-events-none absolute inset-0 outline outline-1 outline-primary"
        >
          <span className="absolute bottom-full left-1/2 h-6 w-px bg-primary" />
          <span
            data-handle="rotate"
            className="pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))] pointer-events-auto absolute -top-6 left-1/2 size-3 -translate-x-1/2 -translate-y-1/2 cursor-grab rounded-full border border-primary bg-background shadow-sm active:cursor-grabbing"
          />
          {HANDLES.map((h) => (
            <span
              key={h}
              data-handle={h}
              className="pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))] pointer-events-auto absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-[2px] border border-primary bg-background shadow-sm"
              style={{
                left: h.includes('w') ? '0%' : h.includes('e') ? '100%' : '50%',
                top: h.includes('n') ? '0%' : h.includes('s') ? '100%' : '50%',
                // The cursor follows where the handle points once the box has turned.
                cursor: `${CURSORS[Math.round(normalize(ANGLES[h] + value.rotation) / 45) % 4]}-resize`,
              }}
            />
          ))}
        </div>
      )}
      <span id={hintId} className="sr-only">
        {labels.hint}
      </span>
      <span aria-live="polite" className="sr-only">
        {announcement}
      </span>
    </div>
  )
}

export { TransformBox }
