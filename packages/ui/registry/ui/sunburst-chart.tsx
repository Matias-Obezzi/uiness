'use client'

import { ArrowLeftIcon } from 'lucide-react'
import * as React from 'react'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'
import { ChartEmpty, seriesColor } from '@/components/ui/chart'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { useLabels, useLocale } from '@/lib/labels'
import { cn } from '@/lib/utils'

export interface SunburstChartLabels {
  /** Name of the center, the whole of the data. */
  total: string
  /** Name of the breadcrumb of the current path. */
  path: string
  /** Name of the center button that zooms back out. */
  back: (parent: string) => string
  /** Share of an arc in its parent, under the headline. The share comes formatted. */
  share: (share: string, parent: string) => string
  /** Name of the chart. Each top-level item comes as "Name: 40%". */
  summary: (items: string[]) => string
  /** Text alternative of an arc. The value and the share come formatted. */
  arc: (name: string, value: string, share: string, parent: string) => string
}

export const defaultSunburstChartLabels: SunburstChartLabels = {
  total: 'Total',
  path: 'Path',
  back: (parent) => `Back to ${parent}`,
  share: (share, parent) => `${share} of ${parent}`,
  summary: (items) => `Sunburst of ${items.join(', ')}`,
  arc: (name, value, share, parent) => `${name}: ${value}, ${share} of ${parent}`,
}

export interface SunburstChartDatum {
  /** Name in the readout and for screen readers. */
  label: string
  /** Size of the arc. Ignored when the item has children: it is then the sum of theirs. */
  value?: number
  /** Any CSS color. Top-level items default to `var(--chart-1)` to `var(--chart-5)`; children take their parent's. */
  color?: string
  /** Nested items, drawn in the next ring out. */
  children?: SunburstChartDatum[]
}

export interface SunburstChartProps extends Omit<React.ComponentProps<'div'>, 'children'> {
  /** The items, nested as deep as needed. */
  data: SunburstChartDatum[]
  /** Size of the chart in pixels, as wide as it is tall. Default 320. */
  height?: number
  /** Extra Intl.NumberFormat options for values, for currency or units. */
  format?: Intl.NumberFormatOptions
  /** Locale of the formats. Defaults to the browser's. */
  locale?: string
  /** Shown in place of the chart when every value is zero or missing. Default "No data". */
  empty?: React.ReactNode
  /** Words to use instead of the English ones. A `LabelsProvider` sets them for the whole app. */
  labels?: Partial<SunburstChartLabels>
}

export interface SunburstNode {
  /** Path of child indexes from the root, like `0/2`; the root is the empty string. */
  id: string
  label: string
  value: number
  color: string
  /** Ring the node sits in: 0 for the root, 1 for the top-level items. */
  depth: number
  /** Start and end of the node around the circle, as fractions of a full turn. */
  x0: number
  x1: number
  parent: SunburstNode | null
  children: SunburstNode[]
}

/**
 * Lays the items out as a partition of one turn: each node gets a slice of its parent's span in
 * proportion to its value, and a parent's value is the sum of its children's.
 */
export function sunburstLayout(data: SunburstChartDatum[], label = ''): SunburstNode {
  const build = (
    d: SunburstChartDatum,
    id: string,
    depth: number,
    color: string,
    parent: SunburstNode | null,
  ): SunburstNode => {
    const node: SunburstNode = {
      id,
      label: d.label,
      value: 0,
      color,
      depth,
      x0: 0,
      x1: 0,
      parent,
      children: [],
    }
    node.children = (d.children ?? []).map((c, i) =>
      build(
        c,
        id ? `${id}/${i}` : `${i}`,
        depth + 1,
        c.color ?? (depth === 0 ? seriesColor(i) : color),
        node,
      ),
    )
    node.value = node.children.length
      ? node.children.reduce((sum, c) => sum + c.value, 0)
      : Number.isFinite(d.value)
        ? Math.max(0, d.value ?? 0)
        : 0
    return node
  }
  const place = (node: SunburstNode) => {
    let at = node.x0
    for (const c of node.children) {
      c.x0 = at
      at += node.value ? ((node.x1 - node.x0) * c.value) / node.value : 0
      c.x1 = at
      place(c)
    }
  }
  const root = build({ label, children: data }, '', 0, '', null)
  root.x1 = 1
  place(root)
  return root
}

// Drawn in a 200 by 200 box: the hole holds the back button, the rest is split into rings.
const R = 100
const HOLE = 30
const RINGS = 3
const TURN = Math.PI * 2
const DURATION = 600

type View = { x0: number; x1: number; depth: number }

const point = (a: number, r: number) =>
  `${(r * Math.sin(a)).toFixed(3)} ${(-r * Math.cos(a)).toFixed(3)}`

/** An annular sector from angle `a0` to `a1` (radians, clockwise from twelve), radii `r0` to `r1`. */
function arcPath(a0: number, a1: number, r0: number, r1: number) {
  // A whole ring would start and end on the same point, which draws nothing, so it stops just short.
  const end = Math.min(a1, a0 + TURN - 1e-4)
  const large = end - a0 > Math.PI ? 1 : 0
  return `M${point(a0, r1)}A${r1} ${r1} 0 ${large} 1 ${point(end, r1)}L${point(end, r0)}A${r0} ${r0} 0 ${large} 0 ${point(a0, r0)}Z`
}

const ancestors = (node: SunburstNode) => {
  const out: SunburstNode[] = []
  for (let n: SunburstNode | null = node; n; n = n.parent) out.unshift(n)
  return out
}

/**
 * A hierarchy as rings of arcs, each sized by its share of the arc it grows from. Clicking an arc
 * with children zooms into that branch, with a center button and a breadcrumb to come back out.
 * A headline reads out the hovered or focused arc's value and its share of its parent.
 */
function SunburstChart({
  data,
  height = 320,
  format,
  locale: localeProp,
  empty,
  labels: labelsProp,
  className,
  'aria-label': ariaLabel,
  ...props
}: SunburstChartProps) {
  const labels = useLabels('sunburst-chart', defaultSunburstChartLabels, labelsProp)
  const locale = useLocale(localeProp)
  const reduced = useReducedMotion()
  const root = React.useMemo(() => sunburstLayout(data, labels.total), [data, labels.total])
  const nodes = React.useMemo(() => {
    const all = new Map<string, SunburstNode>()
    const walk = (n: SunburstNode) => {
      all.set(n.id, n)
      n.children.forEach(walk)
    }
    walk(root)
    return all
  }, [root])
  const [currentId, setCurrentId] = React.useState('')
  const [activeId, setActiveId] = React.useState<string | null>(null)
  const [view, setView] = React.useState<View>({ x0: 0, x1: 1, depth: 0 })
  const frame = React.useRef(0)
  const arcs = React.useRef(new Map<string, SVGPathElement>())
  const back = React.useRef<HTMLButtonElement>(null)
  const focusAfter = React.useRef<string | null>(null)

  React.useEffect(() => () => cancelAnimationFrame(frame.current), [])
  // A zoom moves focus off an element that goes away, onto the one that stands for the same node.
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs after each zoom has rendered
  React.useEffect(() => {
    const id = focusAfter.current
    if (id === null) return
    focusAfter.current = null
    if (id === 'back') back.current?.focus()
    else arcs.current.get(id)?.focus()
  }, [currentId])

  const numberFormat = React.useMemo(
    () => new Intl.NumberFormat(locale, { maximumFractionDigits: 2, ...format }),
    [locale, format],
  )
  const percentFormat = React.useMemo(
    () => new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 1 }),
    [locale],
  )

  if (root.value === 0) {
    return (
      <ChartEmpty height={height} className={className} {...props}>
        {empty}
      </ChartEmpty>
    )
  }

  // A new data set without the zoomed branch falls back to the whole.
  const current = nodes.get(currentId) ?? root
  const active = activeId === null ? null : (nodes.get(activeId) ?? null)
  const shareOf = (n: SunburstNode) =>
    percentFormat.format(n.parent?.value ? n.value / n.parent.value : 0)

  const zoom = (to: SunburstNode) => {
    if (to.id === current.id) return
    focusAfter.current = to.id ? 'back' : (ancestors(current)[1]?.id ?? null)
    setCurrentId(to.id)
    setActiveId(null)
    const target = { x0: to.x0, x1: to.x1, depth: to.depth }
    cancelAnimationFrame(frame.current)
    if (reduced) {
      setView(target)
      return
    }
    const from = view
    let start = -1
    const step = (now: number) => {
      if (start < 0) start = now
      const t = Math.min(1, (now - start) / DURATION)
      const e = 1 - (1 - t) ** 3
      const mix = (a: number, b: number) => a + (b - a) * e
      setView({
        x0: mix(from.x0, target.x0),
        x1: mix(from.x1, target.x1),
        depth: mix(from.depth, target.depth),
      })
      if (t < 1) frame.current = requestAnimationFrame(step)
    }
    frame.current = requestAnimationFrame(step)
  }

  const ring = (R - HOLE) / RINGS
  const inTarget = (n: SunburstNode) =>
    n.depth - current.depth >= 1 &&
    n.depth - current.depth <= RINGS &&
    (current.id === '' || n.id.startsWith(`${current.id}/`))
  // Every arc of the view the chart is heading to is drawn, and during a zoom so are the ones
  // leaving it, clipped to the rings until they are gone.
  const drawn = [...nodes.values()].flatMap((n) => {
    if (n.depth === 0) return []
    const d = n.depth - view.depth
    const span = view.x1 - view.x0 || 1
    const a0 = Math.max(0, Math.min(1, (n.x0 - view.x0) / span)) * TURN
    const a1 = Math.max(0, Math.min(1, (n.x1 - view.x0) / span)) * TURN
    const r0 = Math.max(HOLE, Math.min(R, HOLE + (d - 1) * ring))
    const r1 = Math.max(HOLE, Math.min(R, HOLE + d * ring))
    const visible = a1 - a0 > 1e-4 && r1 - r0 > 0.25
    const target = inTarget(n)
    if (!visible && !target) return []
    return [{ node: n, path: visible ? arcPath(a0, a1, r0, r1) : '', target }]
  })

  const trail = ancestors(current)
  const shown = active ?? current
  const fill = (n: SunburstNode) =>
    n.depth === 1
      ? n.color
      : `color-mix(in oklab, ${n.color} ${Math.max(40, 100 - (n.depth - 1) * 22)}%, var(--background))`

  return (
    <div
      data-slot="sunburst-chart"
      className={cn('flex w-full min-w-0 flex-col gap-3', className)}
      {...props}
    >
      <div data-slot="sunburst-chart-headline" className="grid gap-0.5">
        <span className="text-muted-foreground text-xs">
          {ancestors(shown)
            .slice(1)
            .map((n) => n.label)
            .join(' / ') || root.label}
        </span>
        <div className="flex flex-wrap items-baseline gap-x-2">
          <span className="font-semibold text-2xl leading-tight tracking-tight tabular-nums">
            {numberFormat.format(shown.value)}
          </span>
          {shown.parent && (
            <span className="text-muted-foreground text-xs">
              {labels.share(shareOf(shown), shown.parent.label)}
            </span>
          )}
        </div>
      </div>
      <Breadcrumb aria-label={labels.path}>
        <BreadcrumbList className="text-xs sm:gap-1.5">
          {trail.map((n, i) => (
            <React.Fragment key={n.id}>
              {i > 0 && <BreadcrumbSeparator />}
              <BreadcrumbItem>
                {n === current ? (
                  <BreadcrumbPage>{n.label}</BreadcrumbPage>
                ) : (
                  <BreadcrumbLink asChild>
                    <button type="button" onClick={() => zoom(n)}>
                      {n.label}
                    </button>
                  </BreadcrumbLink>
                )}
              </BreadcrumbItem>
            </React.Fragment>
          ))}
        </BreadcrumbList>
      </Breadcrumb>
      <figure
        aria-label={
          ariaLabel ?? labels.summary(root.children.map((c) => `${c.label}: ${shareOf(c)}`))
        }
        className="relative mx-auto aspect-square w-full"
        style={{ maxWidth: height }}
      >
        {/* biome-ignore lint/a11y/noSvgWithoutTitle: the figure around it carries the name; each arc inside has its own */}
        <svg
          viewBox={`${-R} ${-R} ${R * 2} ${R * 2}`}
          className="size-full overflow-visible"
          onPointerLeave={() => setActiveId(null)}
        >
          {drawn.map(({ node: n, path, target }) => {
            const opens = n.children.length > 0 && n.value > 0
            const show = () => setActiveId(n.id)
            return (
              <path
                key={n.id}
                ref={(el) => {
                  if (el) arcs.current.set(n.id, el)
                  else arcs.current.delete(n.id)
                }}
                d={path}
                role={opens ? 'button' : 'img'}
                tabIndex={target ? 0 : -1}
                aria-hidden={target ? undefined : true}
                aria-label={labels.arc(
                  n.label,
                  numberFormat.format(n.value),
                  shareOf(n),
                  n.parent?.label ?? '',
                )}
                data-slot="sunburst-chart-arc"
                data-depth={n.depth}
                fill={fill(n)}
                stroke="var(--background)"
                strokeWidth={0.75}
                className={cn(
                  'outline-none transition-opacity hover:opacity-80 focus-visible:stroke-foreground focus-visible:[stroke-width:1.5]',
                  opens && 'cursor-pointer',
                )}
                onPointerEnter={show}
                onFocus={show}
                onBlur={() => setActiveId(null)}
                onClick={opens ? () => zoom(n) : undefined}
                onKeyDown={(e) => {
                  if (opens && (e.key === 'Enter' || e.key === ' ')) {
                    e.preventDefault()
                    zoom(n)
                  } else if (e.key === 'Escape' && current.parent) {
                    e.preventDefault()
                    zoom(current.parent)
                  }
                }}
              />
            )
          })}
        </svg>
        {current.parent && (
          <button
            ref={back}
            type="button"
            data-slot="sunburst-chart-back"
            aria-label={labels.back(current.parent.label)}
            onClick={() => current.parent && zoom(current.parent)}
            onKeyDown={(e) => {
              if (e.key === 'Escape' && current.parent) zoom(current.parent)
            }}
            className="absolute inset-[35%] flex flex-col items-center justify-center gap-0.5 rounded-full text-muted-foreground text-xs outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            <ArrowLeftIcon aria-hidden className="size-4" />
            <span className="max-w-[80%] truncate">{current.label}</span>
          </button>
        )}
      </figure>
    </div>
  )
}

export { SunburstChart }
