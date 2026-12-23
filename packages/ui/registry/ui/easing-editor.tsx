'use client'

import { PlayIcon } from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { CopyButton } from '@/components/ui/copy-button'
import { SegmentedControl, SegmentedControlItem } from '@/components/ui/segmented-control'
import { Slider } from '@/components/ui/slider'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { useLabels } from '@/lib/labels'
import { cn } from '@/lib/utils'

/* -------------------------------------------------------------------------------------------------
 * Spring math. Solved in closed form, so a stiff spring needs no tiny time steps.
 * -----------------------------------------------------------------------------------------------*/

export interface SpringOptions {
  stiffness: number
  damping: number
  mass: number
}

/** Where a spring let go at 0, at rest, pulled toward 1, sits `t` seconds later. */
function springAt({ stiffness: k, damping: c, mass: m }: SpringOptions, t: number) {
  const w0 = Math.sqrt(k / m)
  const zeta = c / (2 * Math.sqrt(k * m))
  if (Math.abs(zeta - 1) < 1e-4) return 1 - Math.exp(-w0 * t) * (1 + w0 * t)
  if (zeta < 1) {
    const wd = w0 * Math.sqrt(1 - zeta * zeta)
    const decay = Math.exp(-zeta * w0 * t)
    return 1 - decay * (Math.cos(wd * t) + ((zeta * w0) / wd) * Math.sin(wd * t))
  }
  const s = w0 * Math.sqrt(zeta * zeta - 1)
  const r1 = -zeta * w0 + s
  const r2 = -zeta * w0 - s
  return 1 + (r2 * Math.exp(r1 * t) - r1 * Math.exp(r2 * t)) / (r1 - r2)
}

/** Settled once it stays within a thousandth of the target. */
const SETTLE = 0.001
// shortcut: a very soft, heavily damped spring is cut at 10 s and snaps to 1, raise if needed.
const MAX_MS = 10_000

const round3 = (n: number) => Math.round(n * 1000) / 1000 || 0

/**
 * A spring as a CSS `linear()` easing and the time it takes to settle, in milliseconds. Use both
 * together: `transition: transform ${duration}ms ${easing}`. One point every 15 ms or so, between
 * 10 and 120, which keeps every bounce and the string short.
 */
export function springToLinear(spring: SpringOptions): { easing: string; duration: number } {
  if (!(spring.stiffness > 0 && spring.mass > 0 && spring.damping >= 0)) {
    throw new RangeError('springToLinear needs a positive stiffness and mass')
  }
  // The last millisecond it was still outside the settle band.
  let duration = 1
  for (let ms = 0; ms <= MAX_MS; ms++) {
    if (Math.abs(springAt(spring, ms / 1000) - 1) > SETTLE) duration = ms + 1
  }
  duration = Math.min(duration, MAX_MS)
  const n = Math.min(120, Math.max(10, Math.round(duration / 15)))
  const points = Array.from({ length: n + 1 }, (_, i) =>
    i === n ? 1 : round3(springAt(spring, ((i / n) * duration) / 1000)),
  )
  return { easing: `linear(${points.join(', ')})`, duration }
}

/* -------------------------------------------------------------------------------------------------
 * Value
 * -----------------------------------------------------------------------------------------------*/

export type BezierPoints = [x1: number, y1: number, x2: number, y2: number]

export type EasingValue =
  | { type: 'bezier'; points: BezierPoints }
  | ({ type: 'spring' } & SpringOptions)

/** The CSS easing of a value, and for a spring the duration it needs in milliseconds. */
export function easingToCss(value: EasingValue): { easing: string; duration?: number } {
  return value.type === 'spring'
    ? springToLinear(value)
    : { easing: `cubic-bezier(${value.points.join(', ')})` }
}

const BEZIER_PRESETS: Record<string, BezierPoints> = {
  ease: [0.25, 0.1, 0.25, 1],
  'ease-in': [0.42, 0, 1, 1],
  'ease-out': [0, 0, 0.58, 1],
  'ease-in-out': [0.42, 0, 0.58, 1],
  'back-in': [0.36, 0, 0.66, -0.56],
  'back-out': [0.34, 1.56, 0.64, 1],
  'expo-out': [0.16, 1, 0.3, 1],
}

const SPRING_PRESETS = {
  gentle: { stiffness: 120, damping: 14, mass: 1 },
  bouncy: { stiffness: 400, damping: 12, mass: 1 },
  snappy: { stiffness: 500, damping: 40, mass: 1 },
} satisfies Record<string, SpringOptions>

const DEFAULT_BEZIER: EasingValue = { type: 'bezier', points: BEZIER_PRESETS.ease as BezierPoints }
const DEFAULT_SPRING: EasingValue = { type: 'spring', ...SPRING_PRESETS.gentle }

/** Room above 1 and below 0, so overshooting handles like back-out's stay on the graph. */
const PAD = 0.6
const SPAN = 1 + 2 * PAD
/** A bezier curve previews over one second; a spring takes the time it needs. */
const BEZIER_PREVIEW_MS = 1000

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n))
const round2 = (n: number) => Math.round(n * 100) / 100 || 0

/* -------------------------------------------------------------------------------------------------
 * Props
 * -----------------------------------------------------------------------------------------------*/

export interface EasingEditorLabels {
  /** Name of the Curve and Spring switch. */
  mode: string
  bezier: string
  spring: string
  startHandle: string
  endHandle: string
  /** What a handle is announced as, in place of "slider". */
  handleRole: string
  /** How a handle reads its position. */
  handleValue: (x: number, y: number) => string
  presets: string
  stiffness: string
  damping: string
  mass: string
  gentle: string
  bouncy: string
  snappy: string
  duration: string
  preview: string
  replay: string
  /** Name of the ball that moves with the edited easing. */
  eased: string
  /** Name of the ball that moves at a steady speed, for comparison. */
  linear: string
  output: string
}

export const defaultEasingEditorLabels: EasingEditorLabels = {
  mode: 'Easing type',
  bezier: 'Curve',
  spring: 'Spring',
  startHandle: 'Start handle',
  endHandle: 'End handle',
  handleRole: '2D slider',
  handleValue: (x, y) => `x ${x}, y ${y}`,
  presets: 'Presets',
  stiffness: 'Stiffness',
  damping: 'Damping',
  mass: 'Mass',
  gentle: 'Gentle',
  bouncy: 'Bouncy',
  snappy: 'Snappy',
  duration: 'Duration',
  preview: 'Preview',
  replay: 'Replay',
  eased: 'Eased',
  linear: 'Linear',
  output: 'CSS easing',
}

export interface EasingEditorProps
  extends Omit<React.ComponentProps<'div'>, 'defaultValue' | 'onChange'> {
  /** The easing being edited. Controlled. */
  value?: EasingValue
  /** The starting easing when uncontrolled. Default the `ease` curve. */
  defaultValue?: EasingValue
  /** Called on every change. `easingToCss(value)` turns it into CSS. */
  onValueChange?: (value: EasingValue) => void
  /** Words to use instead of the English ones. A `LabelsProvider` sets them for the whole app. */
  labels?: Partial<EasingEditorLabels>
}

/* -------------------------------------------------------------------------------------------------
 * EasingEditor
 * -----------------------------------------------------------------------------------------------*/

/**
 * Edits an easing two ways: a cubic bezier curve with two draggable handles, or a spring from
 * stiffness, damping and mass, written out as a CSS `linear()` easing with its settle time. A
 * ball previews it against a linear one, and the CSS is one click from the clipboard.
 */
function EasingEditor({
  value: valueProp,
  defaultValue = DEFAULT_BEZIER,
  onValueChange,
  labels: labelsProp,
  className,
  ...props
}: EasingEditorProps) {
  const labels = useLabels('easing-editor', defaultEasingEditorLabels, labelsProp)
  const [own, setOwn] = React.useState(defaultValue)
  const value = valueProp ?? own
  // The settings of the mode not shown, so switching back and forth keeps them.
  const [stash, setStash] = React.useState({ bezier: DEFAULT_BEZIER, spring: DEFAULT_SPRING })
  const css = React.useMemo(() => easingToCss(value), [value])

  const change = (next: EasingValue) => {
    setOwn(next)
    onValueChange?.(next)
  }

  const switchMode = (type: string) => {
    if (type === value.type || (type !== 'bezier' && type !== 'spring')) return
    setStash({ ...stash, [value.type]: value })
    change(stash[type])
  }

  const controlsId = React.useId()

  return (
    <div
      data-slot="easing-editor"
      className={cn('@container flex w-full flex-col gap-4', className)}
      {...props}
    >
      <SegmentedControl
        aria-label={labels.mode}
        value={value.type}
        onValueChange={switchMode}
        size="sm"
      >
        <SegmentedControlItem value="bezier">{labels.bezier}</SegmentedControlItem>
        <SegmentedControlItem value="spring">{labels.spring}</SegmentedControlItem>
      </SegmentedControl>

      <div className="grid items-start gap-4 @lg:grid-cols-2">
        <Graph value={value} duration={css.duration} onChange={change} labels={labels} />

        <div id={controlsId} className="flex flex-col gap-4">
          {value.type === 'bezier' ? (
            <Presets label={labels.presets}>
              {Object.entries(BEZIER_PRESETS).map(([name, points]) => (
                <Button
                  key={name}
                  variant="outline"
                  size="sm"
                  aria-pressed={points.every((p, i) => p === value.points[i])}
                  onClick={() => change({ type: 'bezier', points })}
                  className="font-mono aria-pressed:border-primary aria-pressed:bg-primary/10"
                >
                  {name}
                </Button>
              ))}
            </Presets>
          ) : (
            <>
              <Presets label={labels.presets}>
                {(Object.keys(SPRING_PRESETS) as (keyof typeof SPRING_PRESETS)[]).map((name) => {
                  const preset = SPRING_PRESETS[name]
                  return (
                    <Button
                      key={name}
                      variant="outline"
                      size="sm"
                      aria-pressed={
                        preset.stiffness === value.stiffness &&
                        preset.damping === value.damping &&
                        preset.mass === value.mass
                      }
                      onClick={() => change({ type: 'spring', ...preset })}
                      className="aria-pressed:border-primary aria-pressed:bg-primary/10"
                    >
                      {labels[name]}
                    </Button>
                  )
                })}
              </Presets>
              <SpringSlider
                label={labels.stiffness}
                value={value.stiffness}
                min={10}
                max={1000}
                step={1}
                onChange={(stiffness) => change({ ...value, stiffness })}
              />
              <SpringSlider
                label={labels.damping}
                value={value.damping}
                min={1}
                max={100}
                step={1}
                onChange={(damping) => change({ ...value, damping })}
              />
              <SpringSlider
                label={labels.mass}
                value={value.mass}
                min={0.1}
                max={10}
                step={0.1}
                onChange={(mass) => change({ ...value, mass })}
              />
            </>
          )}
          <Preview
            easing={css.easing}
            duration={css.duration ?? BEZIER_PREVIEW_MS}
            labels={labels}
          />
        </div>
      </div>

      <div className="flex items-start gap-2 rounded-md border bg-muted/50 p-2">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="font-medium text-muted-foreground text-xs">{labels.output}</span>
          <code
            data-slot="easing-editor-output"
            className="max-h-24 overflow-y-auto break-all font-mono text-xs"
          >
            {css.easing}
          </code>
          {css.duration !== undefined && (
            <span className="text-muted-foreground text-xs tabular-nums">
              {labels.duration}: {css.duration} ms
            </span>
          )}
        </div>
        <CopyButton value={css.easing} size="icon" className="size-8 shrink-0" />
      </div>
    </div>
  )
}

/* -------------------------------------------------------------------------------------------------
 * Parts
 * -----------------------------------------------------------------------------------------------*/

function Presets({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset would bring its own box model
    <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
      {children}
    </div>
  )
}

function SpringSlider({
  label,
  value,
  min,
  max,
  step,
  onChange,
}: {
  label: string
  value: number
  min: number
  max: number
  step: number
  onChange: (value: number) => void
}) {
  const id = React.useId()
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between text-sm">
        <span id={id}>{label}</span>
        <span className="text-muted-foreground tabular-nums">{value}</span>
      </div>
      <Slider
        aria-labelledby={id}
        value={[value]}
        min={min}
        max={max}
        step={step}
        onValueChange={([v]) => v !== undefined && onChange(v)}
      />
    </div>
  )
}

/** Graph x is input progress, y is output; SVG y grows downward, so it is flipped. */
const pct = (x: number, y: number) => ({
  left: `${((x + PAD) / SPAN) * 100}%`,
  top: `${((1 - y + PAD) / SPAN) * 100}%`,
})

function Graph({
  value,
  duration,
  onChange,
  labels,
}: {
  value: EasingValue
  duration?: number
  onChange: (value: EasingValue) => void
  labels: EasingEditorLabels
}) {
  const area = React.useRef<HTMLDivElement>(null)
  const dragging = React.useRef(0)

  let curve: string
  if (value.type === 'bezier') {
    const [x1, y1, x2, y2] = value.points
    curve = `M0 1C${x1} ${1 - y1} ${x2} ${1 - y2} 1 0`
  } else {
    const ms = duration ?? BEZIER_PREVIEW_MS
    curve = `M${Array.from({ length: 121 }, (_, i) => `${i / 120} ${1 - springAt(value, ((i / 120) * ms) / 1000)}`).join('L')}`
  }

  const move = (handle: number, x: number, y: number) => {
    if (value.type !== 'bezier') return
    const points: BezierPoints = [...value.points]
    points[handle * 2] = round2(clamp(x, 0, 1))
    points[handle * 2 + 1] = round2(clamp(y, -PAD, 1 + PAD))
    if (points.every((p, i) => p === value.points[i])) return
    onChange({ type: 'bezier', points })
  }

  const fromPointer = (e: React.PointerEvent<HTMLDivElement>) => {
    const box = area.current?.getBoundingClientRect()
    if (!box || box.width === 0 || box.height === 0) return null
    return {
      x: ((e.clientX - box.left) / box.width) * SPAN - PAD,
      y: 1 + PAD - ((e.clientY - box.top) / box.height) * SPAN,
    }
  }

  const handles = value.type === 'bezier' ? value.points : null

  return (
    <div
      ref={area}
      data-slot="easing-editor-graph"
      onPointerDown={(e) => {
        if (!handles || e.button !== 0) return
        const p = fromPointer(e)
        if (!p) return
        // The nearer handle follows the pointer, so a press anywhere on the graph grabs one.
        const d = (i: number) =>
          Math.hypot((handles[i * 2] as number) - p.x, (handles[i * 2 + 1] as number) - p.y)
        dragging.current = d(0) <= d(1) ? 0 : 1
        e.currentTarget.setPointerCapture(e.pointerId)
        e.preventDefault()
        e.currentTarget.querySelectorAll<HTMLElement>('[role=slider]')[dragging.current]?.focus()
        move(dragging.current, p.x, p.y)
      }}
      onPointerMove={(e) => {
        if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
        const p = fromPointer(e)
        if (p) move(dragging.current, p.x, p.y)
      }}
      className={cn(
        'relative aspect-square w-full max-w-80 touch-none select-none justify-self-center',
        handles && 'cursor-crosshair',
      )}
    >
      <svg
        aria-hidden
        viewBox={`${-PAD} ${-PAD} ${SPAN} ${SPAN}`}
        className="absolute inset-0 size-full overflow-hidden rounded-md bg-muted/40"
      >
        <rect
          x={0}
          y={0}
          width={1}
          height={1}
          vectorEffect="non-scaling-stroke"
          className="fill-background stroke-border"
        />
        {[0.25, 0.5, 0.75].map((g) => (
          <g key={g} className="stroke-border/60">
            <line x1={g} x2={g} y1={0} y2={1} vectorEffect="non-scaling-stroke" />
            <line x1={0} x2={1} y1={g} y2={g} vectorEffect="non-scaling-stroke" />
          </g>
        ))}
        {/* The 0 and 1 lines run edge to edge, so overshoot reads against them. */}
        {[0, 1].map((g) => (
          <line
            key={g}
            x1={-PAD}
            x2={1 + PAD}
            y1={g}
            y2={g}
            strokeDasharray="3 3"
            vectorEffect="non-scaling-stroke"
            className="stroke-muted-foreground/40"
          />
        ))}
        {handles && (
          <g strokeWidth={1.5} className="stroke-muted-foreground">
            <line
              x1={0}
              y1={1}
              x2={handles[0]}
              y2={1 - handles[1]}
              vectorEffect="non-scaling-stroke"
            />
            <line
              x1={1}
              y1={0}
              x2={handles[2]}
              y2={1 - handles[3]}
              vectorEffect="non-scaling-stroke"
            />
          </g>
        )}
        <path
          d={curve}
          fill="none"
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
          className="stroke-primary"
        />
      </svg>
      {handles &&
        [0, 1].map((i) => {
          const x = handles[i * 2] as number
          const y = handles[i * 2 + 1] as number
          return (
            <div
              key={i}
              role="slider"
              tabIndex={0}
              aria-label={i === 0 ? labels.startHandle : labels.endHandle}
              aria-roledescription={labels.handleRole}
              aria-valuemin={0}
              aria-valuemax={1}
              aria-valuenow={x}
              aria-valuetext={labels.handleValue(x, y)}
              data-slot="easing-editor-handle"
              onKeyDown={(e) => {
                const step = e.shiftKey ? 0.1 : 0.01
                const moves: Record<string, [number, number]> = {
                  ArrowLeft: [-step, 0],
                  ArrowRight: [step, 0],
                  ArrowUp: [0, step],
                  ArrowDown: [0, -step],
                }
                const delta = moves[e.key]
                if (!delta) return
                e.preventDefault()
                move(i, x + delta[0], y + delta[1])
              }}
              className="pointer-coarse:after:absolute absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))] size-4 -translate-x-1/2 -translate-y-1/2 cursor-grab rounded-full border-2 border-background bg-primary shadow-[0_0_0_1px_rgb(0_0_0/0.2),0_1px_3px_rgb(0_0_0/0.3)] outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 active:cursor-grabbing"
              style={pct(x, y)}
            />
          )
        })}
    </div>
  )
}

/** Restarts both balls: one on the edited easing, one at a steady speed. */
function play(balls: (HTMLElement | null)[], easing: string, duration: number) {
  balls.forEach((ball, i) => {
    if (!ball?.parentElement || typeof ball.animate !== 'function') return
    const distance = ball.parentElement.clientWidth - ball.offsetWidth
    for (const a of ball.getAnimations()) a.cancel()
    ball.animate([{ transform: 'translateX(0)' }, { transform: `translateX(${distance}px)` }], {
      duration,
      easing: i === 0 ? easing : 'linear',
      fill: 'both',
    })
  })
}

function Preview({
  easing,
  duration,
  labels,
}: {
  easing: string
  duration: number
  labels: EasingEditorLabels
}) {
  const reduced = useReducedMotion()
  const eased = React.useRef<HTMLSpanElement>(null)
  const linear = React.useRef<HTMLSpanElement>(null)

  // Replays a moment after the last change, so dragging a handle does not restart it every frame.
  // With reduced motion it waits for the play button.
  React.useEffect(() => {
    if (reduced) return
    const timer = setTimeout(() => play([eased.current, linear.current], easing, duration), 250)
    return () => clearTimeout(timer)
  }, [easing, duration, reduced])

  const lanes = [
    { ref: eased, label: labels.eased, ball: 'bg-primary' },
    { ref: linear, label: labels.linear, ball: 'bg-muted-foreground/50' },
  ]

  return (
    <section
      aria-label={labels.preview}
      data-slot="easing-editor-preview"
      className="flex flex-col gap-2"
    >
      <div className="flex items-center justify-between">
        <span className="font-medium text-muted-foreground text-xs">{labels.preview}</span>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => play([eased.current, linear.current], easing, duration)}
        >
          <PlayIcon />
          {labels.replay}
        </Button>
      </div>
      {lanes.map((lane) => (
        <div key={lane.label} className="grid grid-cols-[4rem_1fr] items-center gap-2">
          <span className="truncate text-muted-foreground text-xs">{lane.label}</span>
          {/* Start and end marks show both states, even when nothing moves. */}
          <div className="relative h-5 rounded-full bg-muted">
            <span
              aria-hidden
              className="absolute top-0 left-0 size-5 rounded-full border border-muted-foreground/30 border-dashed"
            />
            <span
              aria-hidden
              className="absolute top-0 right-0 size-5 rounded-full border border-muted-foreground/30 border-dashed"
            />
            <span
              ref={lane.ref}
              aria-hidden
              className={cn('absolute top-0 left-0 size-5 rounded-full shadow-sm', lane.ball)}
            />
          </div>
        </div>
      ))}
    </section>
  )
}

export { EasingEditor }
