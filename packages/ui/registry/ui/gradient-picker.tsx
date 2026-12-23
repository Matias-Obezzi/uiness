'use client'

import { Trash2Icon } from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { ColorPicker, formatColor, parseColor } from '@/components/ui/color-picker'
import { CopyButton } from '@/components/ui/copy-button'
import { NumberField } from '@/components/ui/number-field'
import { SegmentedControl, SegmentedControlItem } from '@/components/ui/segmented-control'
import { useLabels } from '@/lib/labels'
import { cn } from '@/lib/utils'

/* -------------------------------------------------------------------------------------------------
 * Value
 * -----------------------------------------------------------------------------------------------*/

export type GradientType = 'linear' | 'radial' | 'conic'

/** The color space the stops blend in. `oklch` and `oklab` skip the grey middle sRGB gives. */
export type GradientSpace = 'srgb' | 'oklch' | 'oklab'

export interface GradientStop {
  /** A hex, rgb(), hsl() or oklch() color. */
  color: string
  /** Where along the gradient, 0 to 100 percent. */
  position: number
}

export interface GradientValue {
  type: GradientType
  /** Degrees, clockwise from the top. Where a linear gradient points and where a conic one starts. */
  angle: number
  /** Percent of the box. The middle of a radial or conic gradient. */
  center: { x: number; y: number }
  space: GradientSpace
  /** Two or more, in any order: they are sorted when written out. */
  stops: GradientStop[]
}

const round1 = (n: number) => Math.round(n * 10) / 10 || 0
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n))
const wrap = (deg: number) => ((Math.round(deg) % 360) + 360) % 360

const stopList = (stops: GradientStop[]) =>
  [...stops]
    .sort((a, b) => a.position - b.position)
    .map((s) => `${s.color} ${round1(s.position)}%`)
    .join(', ')

/**
 * The CSS of a gradient value, for `background`. The color space is always written, because the
 * default changes with the colors: sRGB for hex and rgb(), OKLab once any stop is oklch().
 */
export function gradientToCss(value: GradientValue): string {
  const at = `at ${round1(value.center.x)}% ${round1(value.center.y)}%`
  const head =
    value.type === 'linear'
      ? `${wrap(value.angle)}deg`
      : value.type === 'radial'
        ? at
        : `from ${wrap(value.angle)}deg ${at}`
  return `${value.type}-gradient(${head} in ${value.space}, ${stopList(value.stops)})`
}

/**
 * The color the bar shows at a position, so a new stop does not change the gradient.
 * shortcut: mixes in sRGB whatever the space, so a new stop in oklch can differ slightly; mix in
 * OKLab if that shows.
 */
function colorAt(stops: GradientStop[], position: number): string {
  const sorted = [...stops].sort((a, b) => a.position - b.position)
  const after = sorted.find((s) => s.position >= position)
  const before = [...sorted].reverse().find((s) => s.position <= position)
  if (!after || !before) return (after ?? before ?? sorted[0])?.color ?? '#000000'
  const a = parseColor(before.color)
  const b = parseColor(after.color)
  if (!a || !b || after.position === before.position) return before.color
  const t = (position - before.position) / (after.position - before.position)
  const mix = (x: number, y: number) => x + (y - x) * t
  return formatColor(
    { r: mix(a.r, b.r), g: mix(a.g, b.g), b: mix(a.b, b.b), a: mix(a.a, b.a) },
    'hex',
  )
}

type PresetName = 'sunset' | 'ocean' | 'aurora' | 'candy'

const PRESETS: Record<PresetName, Pick<GradientValue, 'space' | 'stops'>> = {
  sunset: {
    space: 'oklch',
    stops: [
      { color: '#f97316', position: 0 },
      { color: '#ec4899', position: 50 },
      { color: '#8b5cf6', position: 100 },
    ],
  },
  ocean: {
    space: 'oklab',
    stops: [
      { color: '#22d3ee', position: 0 },
      { color: '#2563eb', position: 55 },
      { color: '#1e1b4b', position: 100 },
    ],
  },
  aurora: {
    space: 'oklch',
    stops: [
      { color: '#34d399', position: 0 },
      { color: '#22d3ee', position: 45 },
      { color: '#6366f1', position: 100 },
    ],
  },
  candy: {
    space: 'oklch',
    stops: [
      { color: '#f472b6', position: 0 },
      { color: '#fde68a', position: 100 },
    ],
  },
}

const DEFAULT_VALUE: GradientValue = {
  type: 'linear',
  angle: 90,
  center: { x: 50, y: 50 },
  ...PRESETS.sunset,
}

// Drawn under the stop bar so see-through stops show.
const CHECKER = 'repeating-conic-gradient(#d4d4d4 0% 25%, #fafafa 0% 50%) 50% / 8px 8px'

/** Invisible area that brings small handles to 44px on touch screens. */
const TOUCH =
  'pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))]'

/* -------------------------------------------------------------------------------------------------
 * Props
 * -----------------------------------------------------------------------------------------------*/

export interface GradientPickerLabels {
  /** Name of the Linear, Radial and Conic switch. */
  type: string
  linear: string
  radial: string
  conic: string
  /** Name of the color space switch. */
  space: string
  /** Name of the bar that holds the stops. */
  stops: string
  /** Shown under the bar. */
  stopsHint: string
  /** Name of one stop handle, counted from 1. */
  stop: (n: number) => string
  color: string
  position: string
  removeStop: string
  angle: string
  center: string
  /** What the center pad is announced as, in place of "slider". */
  centerRole: string
  /** How the center pad reads its position, in percents. */
  centerValue: (x: number, y: number) => string
  presets: string
  sunset: string
  ocean: string
  aurora: string
  candy: string
  preview: string
  output: string
}

export const defaultGradientPickerLabels: GradientPickerLabels = {
  type: 'Gradient type',
  linear: 'Linear',
  radial: 'Radial',
  conic: 'Conic',
  space: 'Color space',
  stops: 'Color stops',
  stopsHint: 'Click the bar to add a stop. Delete removes the focused one.',
  stop: (n: number) => `Stop ${n}`,
  color: 'Color',
  position: 'Position',
  removeStop: 'Remove stop',
  angle: 'Angle',
  center: 'Center',
  centerRole: '2D slider',
  centerValue: (x: number, y: number) => `x ${x}%, y ${y}%`,
  presets: 'Presets',
  sunset: 'Sunset',
  ocean: 'Ocean',
  aurora: 'Aurora',
  candy: 'Candy',
  preview: 'Gradient preview',
  output: 'CSS gradient',
}

export interface GradientPickerProps
  extends Omit<React.ComponentProps<'div'>, 'defaultValue' | 'onChange'> {
  /** The gradient being edited. Controlled. */
  value?: GradientValue
  /** The starting gradient when uncontrolled. Default a three stop linear sunset. */
  defaultValue?: GradientValue
  /** Called on every change. `gradientToCss(value)` turns it into CSS. */
  onValueChange?: (value: GradientValue) => void
  /** Words to use instead of the English ones. A `LabelsProvider` sets them for the whole app. */
  labels?: Partial<GradientPickerLabels>
}

/* -------------------------------------------------------------------------------------------------
 * GradientPicker
 * -----------------------------------------------------------------------------------------------*/

/**
 * Edits a CSS gradient: linear, radial or conic, its angle or center, the color stops on a bar
 * you click to add to and drag along, and the color space they blend in. A large preview shows
 * it and the CSS is one click from the clipboard.
 */
function GradientPicker({
  value: valueProp,
  defaultValue = DEFAULT_VALUE,
  onValueChange,
  labels: labelsProp,
  className,
  ...props
}: GradientPickerProps) {
  const labels = useLabels('gradient-picker', defaultGradientPickerLabels, labelsProp)
  const [own, setOwn] = React.useState(defaultValue)
  const value = valueProp ?? own
  const [selectedState, setSelected] = React.useState(0)
  // A controlled value can lose stops from outside; the selection follows.
  const selected = Math.min(selectedState, value.stops.length - 1)
  const stop = value.stops[selected]
  const css = gradientToCss(value)
  const colorId = React.useId()
  const positionId = React.useId()

  const change = (next: GradientValue) => {
    setOwn(next)
    onValueChange?.(next)
  }

  const setStop = (index: number, patch: Partial<GradientStop>) =>
    change({ ...value, stops: value.stops.map((s, i) => (i === index ? { ...s, ...patch } : s)) })

  const removeStop = (index: number) => {
    if (value.stops.length <= 2) return
    change({ ...value, stops: value.stops.filter((_, i) => i !== index) })
    setSelected(Math.min(index, value.stops.length - 2))
  }

  return (
    <div
      data-slot="gradient-picker"
      className={cn('@container flex w-full flex-col gap-4', className)}
      {...props}
    >
      <div
        role="img"
        aria-label={labels.preview}
        data-slot="gradient-picker-preview"
        className="h-40 w-full rounded-lg ring-1 ring-foreground/10 ring-inset @lg:h-56"
        style={{ background: css }}
      />

      <div className="flex flex-wrap items-center gap-2">
        <SegmentedControl
          aria-label={labels.type}
          value={value.type}
          onValueChange={(type) => change({ ...value, type: type as GradientType })}
          size="sm"
        >
          <SegmentedControlItem value="linear">{labels.linear}</SegmentedControlItem>
          <SegmentedControlItem value="radial">{labels.radial}</SegmentedControlItem>
          <SegmentedControlItem value="conic">{labels.conic}</SegmentedControlItem>
        </SegmentedControl>
        <SegmentedControl
          aria-label={labels.space}
          value={value.space}
          onValueChange={(space) => change({ ...value, space: space as GradientSpace })}
          size="sm"
          className="font-mono"
        >
          <SegmentedControlItem value="srgb">srgb</SegmentedControlItem>
          <SegmentedControlItem value="oklch">oklch</SegmentedControlItem>
          <SegmentedControlItem value="oklab">oklab</SegmentedControlItem>
        </SegmentedControl>
      </div>

      <StopBar
        value={value}
        selected={selected}
        onSelect={setSelected}
        onChange={change}
        onRemove={removeStop}
        labels={labels}
      />

      <div className="grid items-start gap-4 @lg:grid-cols-2">
        {stop && (
          <div className="flex flex-wrap items-end gap-3" data-slot="gradient-picker-stop-editor">
            <div className="flex flex-col gap-1.5">
              <label htmlFor={colorId} className="font-medium text-muted-foreground text-xs">
                {labels.color}
              </label>
              <ColorPicker
                id={colorId}
                value={stop.color}
                onValueChange={(color) => setStop(selected, { color })}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor={positionId} className="font-medium text-muted-foreground text-xs">
                {labels.position}
              </label>
              <NumberField
                id={positionId}
                value={stop.position}
                min={0}
                max={100}
                onValueChange={(position) => position !== null && setStop(selected, { position })}
                className="w-32"
              />
            </div>
            <Button
              variant="outline"
              size="icon"
              aria-label={labels.removeStop}
              title={labels.removeStop}
              disabled={value.stops.length <= 2}
              onClick={() => removeStop(selected)}
            >
              <Trash2Icon />
            </Button>
          </div>
        )}
        <div className="flex flex-wrap items-start gap-4">
          {value.type !== 'radial' && (
            <AngleDial
              angle={wrap(value.angle)}
              onChange={(angle) => change({ ...value, angle })}
              label={labels.angle}
            />
          )}
          {value.type !== 'linear' && (
            <CenterPad
              value={value}
              css={css}
              onChange={(center) => change({ ...value, center })}
              labels={labels}
            />
          )}
        </div>
      </div>

      {/* biome-ignore lint/a11y/useSemanticElements: a fieldset would bring its own box model */}
      <div role="group" aria-label={labels.presets} className="flex flex-wrap gap-1.5">
        {(Object.keys(PRESETS) as PresetName[]).map((name) => {
          const preset = { ...value, ...PRESETS[name] }
          return (
            <Button
              key={name}
              variant="outline"
              size="sm"
              aria-pressed={gradientToCss(preset) === css}
              onClick={() => change(preset)}
              className="aria-pressed:border-primary aria-pressed:bg-primary/10"
            >
              <span
                aria-hidden
                className="size-4 rounded-sm ring-1 ring-foreground/15 ring-inset"
                style={{
                  background: `linear-gradient(90deg in ${preset.space}, ${stopList(preset.stops)})`,
                }}
              />
              {labels[name]}
            </Button>
          )
        })}
      </div>

      <div className="flex items-start gap-2 rounded-md border bg-muted/50 p-2">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="font-medium text-muted-foreground text-xs">{labels.output}</span>
          <code data-slot="gradient-picker-output" className="break-all font-mono text-xs">
            {css}
          </code>
        </div>
        <CopyButton value={css} size="icon" className="size-8 shrink-0" />
      </div>
    </div>
  )
}

/* -------------------------------------------------------------------------------------------------
 * Parts
 * -----------------------------------------------------------------------------------------------*/

function StopBar({
  value,
  selected,
  onSelect,
  onChange,
  onRemove,
  labels,
}: {
  value: GradientValue
  selected: number
  onSelect: (index: number) => void
  onChange: (value: GradientValue) => void
  onRemove: (index: number) => void
  labels: GradientPickerLabels
}) {
  const bar = React.useRef<HTMLDivElement>(null)
  const dragging = React.useRef(-1)
  // A stop added or removed gets focus once it is rendered.
  const focusNext = React.useRef(-1)
  const hintId = React.useId()

  React.useEffect(() => {
    if (focusNext.current < 0) return
    bar.current
      ?.querySelector<HTMLElement>(
        `[data-slot=gradient-picker-stop][data-index="${focusNext.current}"]`,
      )
      ?.focus()
    focusNext.current = -1
  })

  const positionAt = (clientX: number) => {
    const box = bar.current?.getBoundingClientRect()
    if (!box || box.width === 0) return null
    return Math.round(clamp(((clientX - box.left) / box.width) * 100, 0, 100))
  }

  const move = (index: number, position: number) => {
    const p = clamp(Math.round(position), 0, 100)
    if (value.stops[index]?.position === p) return
    onChange({
      ...value,
      stops: value.stops.map((s, i) => (i === index ? { ...s, position: p } : s)),
    })
  }

  return (
    <div className="flex flex-col gap-1.5">
      {/* biome-ignore lint/a11y/useSemanticElements: a fieldset would bring its own box model */}
      <div
        ref={bar}
        role="group"
        aria-label={labels.stops}
        aria-describedby={hintId}
        data-slot="gradient-picker-bar"
        onPointerDown={(e) => {
          if (e.button !== 0) return
          const p = positionAt(e.clientX)
          if (p === null) return
          const handle = (e.target as HTMLElement).closest<HTMLElement>(
            '[data-slot=gradient-picker-stop]',
          )
          let index: number
          if (handle) {
            index = Number(handle.dataset.index)
            handle.focus()
          } else {
            index = value.stops.length
            focusNext.current = index
            onChange({
              ...value,
              stops: [...value.stops, { color: colorAt(value.stops, p), position: p }],
            })
          }
          dragging.current = index
          onSelect(index)
          e.currentTarget.setPointerCapture(e.pointerId)
          e.preventDefault()
        }}
        onPointerMove={(e) => {
          if (dragging.current < 0 || !e.currentTarget.hasPointerCapture(e.pointerId)) return
          const p = positionAt(e.clientX)
          if (p !== null) move(dragging.current, p)
        }}
        onPointerUp={() => {
          dragging.current = -1
        }}
        className="relative mx-2.5 h-8 cursor-copy touch-none select-none rounded-md ring-1 ring-foreground/15 ring-inset"
        style={{
          background: `linear-gradient(to right in ${value.space}, ${stopList(value.stops)}), ${CHECKER}`,
        }}
      >
        {value.stops.map((s, i) => (
          <div
            // biome-ignore lint/suspicious/noArrayIndexKey: stops are edited in place by index, so the key must not follow the sort
            key={i}
            role="slider"
            tabIndex={0}
            aria-label={labels.stop(i + 1)}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={s.position}
            aria-valuetext={`${s.color}, ${s.position}%`}
            data-slot="gradient-picker-stop"
            data-index={i}
            data-selected={i === selected ? '' : undefined}
            onFocus={() => onSelect(i)}
            onKeyDown={(e) => {
              const step = e.shiftKey ? 10 : 1
              const moves: Record<string, number> = {
                ArrowLeft: s.position - step,
                ArrowDown: s.position - step,
                ArrowRight: s.position + step,
                ArrowUp: s.position + step,
                PageDown: s.position - 10,
                PageUp: s.position + 10,
                Home: 0,
                End: 100,
              }
              if (e.key === 'Delete' || e.key === 'Backspace') {
                e.preventDefault()
                if (value.stops.length <= 2) return
                focusNext.current = Math.min(i, value.stops.length - 2)
                onRemove(i)
                return
              }
              const next = moves[e.key]
              if (next === undefined) return
              e.preventDefault()
              move(i, next)
            }}
            className={cn(
              TOUCH,
              'absolute top-1/2 h-10 w-5 -translate-x-1/2 -translate-y-1/2 cursor-grab rounded-md border-2 border-white shadow-[0_0_0_1px_rgb(0_0_0/0.3),0_1px_3px_rgb(0_0_0/0.3)] outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 active:cursor-grabbing data-[selected]:z-10 data-[selected]:shadow-[0_0_0_2px_var(--color-foreground),0_1px_3px_rgb(0_0_0/0.3)]',
            )}
            style={{ left: `${s.position}%`, background: s.color }}
          />
        ))}
      </div>
      <p id={hintId} className="text-muted-foreground text-xs">
        {labels.stopsHint}
      </p>
    </div>
  )
}

function AngleDial({
  angle,
  onChange,
  label,
}: {
  angle: number
  onChange: (angle: number) => void
  label: string
}) {
  const ref = React.useRef<HTMLDivElement>(null)

  const fromPointer = (e: React.PointerEvent<HTMLDivElement>) => {
    const box = ref.current?.getBoundingClientRect()
    if (!box || box.width === 0) return
    const dx = e.clientX - (box.left + box.width / 2)
    const dy = e.clientY - (box.top + box.height / 2)
    // 0 at the top and clockwise, the way CSS measures gradient angles.
    const next = wrap((Math.atan2(dx, -dy) * 180) / Math.PI)
    if (next !== angle) onChange(next)
  }

  return (
    <div className="flex flex-col items-center gap-1.5">
      <div
        ref={ref}
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={359}
        aria-valuenow={angle}
        aria-valuetext={`${angle}°`}
        data-slot="gradient-picker-angle"
        onKeyDown={(e) => {
          const step = e.shiftKey ? 15 : 1
          const moves: Record<string, number> = {
            ArrowRight: angle + step,
            ArrowUp: angle + step,
            ArrowLeft: angle - step,
            ArrowDown: angle - step,
            PageUp: angle + 15,
            PageDown: angle - 15,
            Home: 0,
            End: 359,
          }
          const next = moves[e.key]
          if (next === undefined) return
          e.preventDefault()
          onChange(wrap(next))
        }}
        onPointerDown={(e) => {
          if (e.button !== 0) return
          e.currentTarget.setPointerCapture(e.pointerId)
          e.currentTarget.focus()
          e.preventDefault()
          fromPointer(e)
        }}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) fromPointer(e)
        }}
        className="relative size-20 cursor-grab touch-none select-none rounded-full border bg-muted/40 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 active:cursor-grabbing"
      >
        <span
          aria-hidden
          className="absolute inset-0 flex justify-center"
          style={{ transform: `rotate(${angle}deg)` }}
        >
          <span className="mt-1.5 size-3 rounded-full bg-primary shadow-sm" />
          <span className="absolute top-4.5 h-2.5 w-0.5 rounded-full bg-primary/50" />
        </span>
        <span
          aria-hidden
          className="absolute inset-0 flex items-center justify-center font-mono text-xs tabular-nums"
        >
          {angle}°
        </span>
      </div>
      <span className="font-medium text-muted-foreground text-xs">{label}</span>
    </div>
  )
}

function CenterPad({
  value,
  css,
  onChange,
  labels,
}: {
  value: GradientValue
  css: string
  onChange: (center: { x: number; y: number }) => void
  labels: GradientPickerLabels
}) {
  const ref = React.useRef<HTMLDivElement>(null)
  const { x, y } = value.center

  const set = (nx: number, ny: number) => {
    const next = { x: clamp(Math.round(nx), 0, 100), y: clamp(Math.round(ny), 0, 100) }
    if (next.x !== x || next.y !== y) onChange(next)
  }

  const fromPointer = (e: React.PointerEvent<HTMLDivElement>) => {
    const box = ref.current?.getBoundingClientRect()
    if (!box || box.width === 0 || box.height === 0) return
    set(((e.clientX - box.left) / box.width) * 100, ((e.clientY - box.top) / box.height) * 100)
  }

  return (
    <div className="flex flex-col items-center gap-1.5">
      <div
        ref={ref}
        role="slider"
        tabIndex={0}
        aria-label={labels.center}
        aria-roledescription={labels.centerRole}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={x}
        aria-valuetext={labels.centerValue(x, y)}
        data-slot="gradient-picker-center"
        onKeyDown={(e) => {
          const step = e.shiftKey ? 10 : 1
          const moves: Record<string, [number, number]> = {
            ArrowLeft: [x - step, y],
            ArrowRight: [x + step, y],
            ArrowUp: [x, y - step],
            ArrowDown: [x, y + step],
            Home: [50, 50],
          }
          const next = moves[e.key]
          if (!next) return
          e.preventDefault()
          set(next[0], next[1])
        }}
        onPointerDown={(e) => {
          if (e.button !== 0) return
          e.currentTarget.setPointerCapture(e.pointerId)
          e.currentTarget.focus()
          e.preventDefault()
          fromPointer(e)
        }}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) fromPointer(e)
        }}
        className="relative h-20 w-32 cursor-crosshair touch-none select-none rounded-md outline-none ring-1 ring-foreground/15 ring-inset focus-visible:ring-[3px] focus-visible:ring-ring/50"
        style={{ background: css }}
      >
        <span
          aria-hidden
          className="pointer-events-none absolute size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgb(0_0_0/0.3),0_1px_3px_rgb(0_0_0/0.3)]"
          style={{ left: `${x}%`, top: `${y}%` }}
        />
      </div>
      <span className="font-medium text-muted-foreground text-xs">{labels.center}</span>
    </div>
  )
}

export { GradientPicker }
