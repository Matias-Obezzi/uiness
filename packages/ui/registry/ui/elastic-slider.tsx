'use client'

import * as React from 'react'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { cn } from '@/lib/utils'

export interface ElasticSliderProps
  extends Omit<React.ComponentProps<'div'>, 'children' | 'defaultValue' | 'onChange'> {
  value?: number
  defaultValue?: number
  onValueChange?: (value: number) => void
  /** Default 0. */
  min?: number
  /** Default 100. */
  max?: number
  /** Default 1. */
  step?: number
  /** Names the slider. */
  label: string
  /** Drawn before the track. It grows as the track is pulled past the start. */
  startIcon?: React.ReactNode
  /** Drawn after the track. It grows as the track is pulled past the end. */
  endIcon?: React.ReactNode
}

/** The most the track stretches, in pixels, however far the pointer goes. */
const LIMIT = 48
const spring = 'linear(0, 0.55 12%, 1.1 30%, 1.02 45%, 0.98 60%, 1)'

/** Rubber band: the further past the end, the less each extra pixel stretches. */
export function rubber(overshoot: number) {
  const d = Math.abs(overshoot)
  return Math.sign(overshoot) * LIMIT * (1 - 1 / ((d * 0.55) / LIMIT + 1))
}

interface Stretch {
  /** Pixels the track is stretched, below 0 past the start. */
  pull: number
  width: number
  /** Which end it was last pulled from, kept while it springs back so it shrinks to that side. */
  side: 'start' | 'end'
}

function pose({ pull, width }: Stretch) {
  const amount = Math.abs(pull) / LIMIT
  const icon = (active: boolean) =>
    active
      ? { translate: `${pull}px 0`, scale: `${1 + amount * 0.5}` }
      : { translate: '0px 0', scale: '1' }
  return {
    track: { scale: `${1 + Math.abs(pull) / Math.max(1, width)} ${1 - amount * 0.35}` },
    thumb: { translate: `${pull}px 0` },
    start: icon(pull < 0),
    end: icon(pull > 0),
  }
}

/**
 * A slider whose track stretches like rubber when you drag past either end, and snaps back with
 * a spring when you let go. The thumb squashes while you drag and the icon at the pulled end
 * grows with the pull. A slider on the keyboard too.
 */
function ElasticSlider({
  value,
  defaultValue = 50,
  onValueChange,
  min = 0,
  max = 100,
  step = 1,
  label,
  startIcon,
  endIcon,
  className,
  ...props
}: ElasticSliderProps) {
  const reduced = useReducedMotion()
  const [own, setOwn] = React.useState(defaultValue)
  const current = value ?? own
  const [stretch, setStretch] = React.useState<Stretch>({ pull: 0, width: 1, side: 'end' })
  const [dragging, setDragging] = React.useState(false)
  const area = React.useRef<HTMLDivElement>(null)
  const thumb = React.useRef<HTMLDivElement>(null)
  const track = React.useRef<HTMLDivElement>(null)
  const start = React.useRef<HTMLSpanElement>(null)
  const end = React.useRef<HTMLSpanElement>(null)
  const decimals = (String(step).split('.')[1] ?? '').length

  const set = (next: number) => {
    const snapped = Math.min(max, Math.max(min, min + Math.round((next - min) / step) * step))
    const clean = Number(snapped.toFixed(decimals))
    if (clean === current) return
    if (value === undefined) setOwn(clean)
    onValueChange?.(clean)
  }

  const fromPointer = (event: React.PointerEvent) => {
    const box = area.current?.getBoundingClientRect()
    if (!box?.width) return
    set(min + ((event.clientX - box.left) / box.width) * (max - min))
    if (reduced) return
    const over =
      event.clientX < box.left
        ? event.clientX - box.left
        : event.clientX > box.right
          ? event.clientX - box.right
          : 0
    const pull = rubber(over)
    setStretch((s) => ({
      pull,
      width: box.width,
      side: pull < 0 ? 'start' : pull > 0 ? 'end' : s.side,
    }))
  }

  const release = () => {
    setDragging(false)
    if (stretch.pull === 0) return
    // Spring from the stretched pose back to rest; the state is already at rest underneath.
    const from = pose(stretch)
    const to = pose({ ...stretch, pull: 0 })
    const parts = { track, thumb, start, end }
    for (const key of ['track', 'thumb', 'start', 'end'] as const)
      parts[key].current?.animate?.([from[key], to[key]], { duration: 600, easing: spring })
    setStretch({ ...stretch, pull: 0 })
  }

  const shape = pose(stretch)
  const percent = ((current - min) / (max - min)) * 100

  return (
    <div
      data-slot="elastic-slider"
      className={cn('flex w-full items-center gap-3', className)}
      {...props}
    >
      {startIcon && (
        <span
          ref={start}
          aria-hidden="true"
          className="flex shrink-0 text-muted-foreground [&_svg]:size-5"
          style={shape.start}
        >
          {startIcon}
        </span>
      )}
      <div
        ref={area}
        onPointerDown={(event) => {
          if (event.pointerType === 'mouse' && event.button !== 0) return
          event.currentTarget.setPointerCapture?.(event.pointerId)
          event.preventDefault()
          thumb.current?.focus()
          setDragging(true)
          fromPointer(event)
        }}
        onPointerMove={(event) => {
          if (dragging) fromPointer(event)
        }}
        onPointerUp={release}
        onPointerCancel={release}
        className="relative h-10 flex-1 cursor-pointer touch-none pointer-coarse:h-11"
      >
        <div
          ref={track}
          aria-hidden="true"
          className="absolute inset-x-0 top-1/2 h-2 -mt-1 overflow-hidden rounded-full bg-muted"
          style={{ ...shape.track, transformOrigin: stretch.side === 'start' ? 'right' : 'left' }}
        >
          {/* Fills to the middle of the thumb, which travels inside the track. */}
          <div
            className="h-full bg-primary"
            style={{ width: `calc(${percent}% + ${10 - percent * 0.2}px)` }}
          />
        </div>
        <div
          ref={thumb}
          role="slider"
          tabIndex={0}
          aria-label={label}
          aria-orientation="horizontal"
          aria-valuemin={min}
          aria-valuemax={max}
          aria-valuenow={current}
          data-dragging={dragging || undefined}
          onKeyDown={(event) => {
            const by: Record<string, number> = {
              ArrowRight: step,
              ArrowUp: step,
              ArrowLeft: -step,
              ArrowDown: -step,
              PageUp: step * 10,
              PageDown: -step * 10,
            }
            if (event.key === 'Home') set(min)
            else if (event.key === 'End') set(max)
            else if (by[event.key] !== undefined) set(current + (by[event.key] as number))
            else return
            event.preventDefault()
          }}
          className="absolute top-1/2 -mt-2.5 size-5 rounded-full border-2 border-primary bg-background shadow-sm outline-none ring-ring/50 transition-[scale,box-shadow] duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:ring-4 focus-visible:ring-4 motion-safe:data-dragging:scale-x-125 motion-safe:data-dragging:scale-y-75 pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))]"
          style={{ left: `calc(${percent}% - ${percent * 0.2}px)`, ...shape.thumb }}
        />
      </div>
      {endIcon && (
        <span
          ref={end}
          aria-hidden="true"
          className="flex shrink-0 text-muted-foreground [&_svg]:size-5"
          style={shape.end}
        >
          {endIcon}
        </span>
      )}
    </div>
  )
}

export { ElasticSlider }
