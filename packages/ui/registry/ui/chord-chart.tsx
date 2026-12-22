'use client'

import * as React from 'react'
import { ChartEmpty, seriesColor } from '@/components/ui/chart'
import { useLabels, useLocale } from '@/lib/labels'
import { cn } from '@/lib/utils'

export interface ChordChartLabels {
  /** Caption of the readout when nothing is hovered: it then shows the largest flow. */
  largest: string
  /** Name of the chart, from the names of its groups. */
  summary: (groups: string[]) => string
  /** What a flow reads out. The value comes formatted. */
  flow: (source: string, target: string, value: string) => string
  /** What a group sends and receives, after its name. The values come formatted. */
  totals: (sent: string, received: string) => string
}

export const defaultChordChartLabels: ChordChartLabels = {
  largest: 'Largest flow',
  summary: (groups) => `Chord chart of the flows between ${groups.join(', ')}`,
  flow: (source, target, value) => `${source} to ${target}: ${value}`,
  totals: (sent, received) => `Sends ${sent}, receives ${received}`,
}

export interface ChordChartGroup {
  /** Stable identity of the group. */
  key: string
  /** Name around the circle. Defaults to the key. */
  label?: string
  /** Any CSS color. Defaults to `var(--chart-1)` to `var(--chart-5)`, in order. */
  color?: string
}

export interface ChordChartLink {
  /** Key of the group that sends. */
  source: string
  /** Key of the group that receives. */
  target: string
  /** Size of the flow. */
  value: number
}

export interface ChordChartProps extends Omit<React.ComponentProps<'div'>, 'children'> {
  /** The groups, in order clockwise from the top. A group no flow touches is left out. */
  groups: ChordChartGroup[]
  /** The flows between groups, by key. */
  links: ChordChartLink[]
  /** Size of the chart in pixels, as wide as it is tall. Default 320. */
  height?: number
  /** Extra Intl.NumberFormat options for values, for currency or units. */
  format?: Intl.NumberFormatOptions
  /** Locale of the formats. Defaults to the browser's. */
  locale?: string
  /** Shown in place of the chart when there is no flow. Default "No data". */
  empty?: React.ReactNode
  /** Words to use instead of the English ones. A `LabelsProvider` sets them for the whole app. */
  labels?: Partial<ChordChartLabels>
}

export interface ChordLayout {
  /** Per group, in input order: its span around the circle (radians from twelve) and its totals. */
  groups: { a0: number; a1: number; sent: number; received: number }[]
  /** Per kept flow: group indexes, value, and the spans it takes on the sender and the receiver. */
  ribbons: {
    source: number
    target: number
    value: number
    s0: number
    s1: number
    t0: number
    t1: number
  }[]
}

const TURN = Math.PI * 2
const GAP = 0.04

/**
 * Lays groups around one turn, each as long as what it sends plus what it receives, with a small
 * gap between them. Inside a group, what it sends comes first and what it receives after, so a
 * flow leaves from one section of the sender and lands in the other section of the receiver.
 */
export function chordLayout(keys: string[], links: ChordChartLink[]): ChordLayout {
  const at = new Map(keys.map((k, i) => [k, i]))
  const ribbons = links.flatMap((l) => {
    const source = at.get(l.source)
    const target = at.get(l.target)
    if (source === undefined || target === undefined || source === target) return []
    if (!Number.isFinite(l.value) || l.value <= 0) return []
    return [{ source, target, value: l.value, s0: 0, s1: 0, t0: 0, t1: 0 }]
  })
  const groups = keys.map(() => ({ a0: 0, a1: 0, sent: 0, received: 0 }))
  for (const r of ribbons) {
    const s = groups[r.source]
    const t = groups[r.target]
    if (s) s.sent += r.value
    if (t) t.received += r.value
  }
  const total = groups.reduce((sum, g) => sum + g.sent + g.received, 0)
  const used = groups.filter((g) => g.sent + g.received > 0).length
  const gap = used > 1 ? Math.min(GAP, (TURN * 0.25) / used) : 0
  const k = total ? (TURN - gap * used) / total : 0
  let angle = 0
  for (const g of groups) {
    const span = (g.sent + g.received) * k
    g.a0 = angle
    g.a1 = angle + span
    angle = g.a1 + (span > 0 ? gap : 0)
  }
  const cursor = groups.map((g) => g.a0)
  // Flows leave a group in the order of their receivers clockwise from it, which keeps them from crossing.
  const ahead = (from: number, to: number) => (to - from + keys.length) % keys.length
  for (const r of [...ribbons].sort(
    (a, b) => a.source - b.source || ahead(b.source, b.target) - ahead(a.source, a.target),
  )) {
    r.s0 = cursor[r.source] ?? 0
    r.s1 = r.s0 + r.value * k
    cursor[r.source] = r.s1
  }
  for (const r of [...ribbons].sort(
    (a, b) => a.target - b.target || ahead(b.target, b.source) - ahead(a.target, a.source),
  )) {
    r.t0 = cursor[r.target] ?? 0
    r.t1 = r.t0 + r.value * k
    cursor[r.target] = r.t1
  }
  return { groups, ribbons }
}

// Drawn in a 320 by 320 box around the center: the ring of groups, then room for their names.
const OUTER = 112
const INNER = 100
const LABEL = 120

const point = (a: number, r: number) =>
  `${(r * Math.sin(a)).toFixed(3)} ${(-r * Math.cos(a)).toFixed(3)}`

/** An annular sector from angle `a0` to `a1` (radians, clockwise from twelve), radii `r0` to `r1`. */
function arcPath(a0: number, a1: number, r0: number, r1: number) {
  const end = Math.min(a1, a0 + TURN - 1e-4)
  const large = end - a0 > Math.PI ? 1 : 0
  return `M${point(a0, r1)}A${r1} ${r1} 0 ${large} 1 ${point(end, r1)}L${point(end, r0)}A${r0} ${r0} 0 ${large} 0 ${point(a0, r0)}Z`
}

/** A band from one span of the inner circle to another, bent through the center. */
function ribbonPath(s0: number, s1: number, t0: number, t1: number) {
  const r = INNER - 1
  const arc = (a0: number, a1: number) =>
    `A${r} ${r} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${point(a1, r)}`
  return `M${point(s0, r)}${arc(s0, s1)}Q0 0 ${point(t0, r)}${arc(t0, t1)}Q0 0 ${point(s0, r)}Z`
}

type Active = { type: 'group' | 'ribbon'; index: number }

/**
 * Flows between groups around a circle: each group is an arc as long as what it sends and
 * receives, and each flow a ribbon from the sender to the receiver, in the sender's color.
 * Hovering or focusing a group fades everything it has no part in; a readout above shows the
 * hovered flow or group, or the largest flow.
 */
function ChordChart({
  groups,
  links,
  height = 320,
  format,
  locale: localeProp,
  empty,
  labels: labelsProp,
  className,
  'aria-label': ariaLabel,
  ...props
}: ChordChartProps) {
  const labels = useLabels('chord-chart', defaultChordChartLabels, labelsProp)
  const locale = useLocale(localeProp)
  const [active, setActive] = React.useState<Active | null>(null)

  const layout = React.useMemo(
    () =>
      chordLayout(
        groups.map((g) => g.key),
        links,
      ),
    [groups, links],
  )
  const numberFormat = React.useMemo(
    () => new Intl.NumberFormat(locale, { maximumFractionDigits: 2, ...format }),
    [locale, format],
  )

  if (layout.ribbons.length === 0) {
    return (
      <ChartEmpty height={height} className={className} {...props}>
        {empty}
      </ChartEmpty>
    )
  }

  const name = (i: number) => groups[i]?.label ?? groups[i]?.key ?? ''
  const color = (i: number) => groups[i]?.color ?? seriesColor(i)
  const shown = layout.groups.flatMap((g, i) => (g.a1 > g.a0 ? [i] : []))
  const largest = layout.ribbons.reduce((a, b) => (b.value > a.value ? b : a))
  const lit = (r: ChordLayout['ribbons'][number], i: number) =>
    !active ||
    (active.type === 'ribbon'
      ? active.index === i
      : r.source === active.index || r.target === active.index)
  const groupLit = (g: number) => {
    if (!active) return true
    if (active.type === 'group') return active.index === g
    const r = layout.ribbons[active.index]
    return r?.source === g || r?.target === g
  }
  const totals = (i: number) => {
    const g = layout.groups[i]
    return labels.totals(numberFormat.format(g?.sent ?? 0), numberFormat.format(g?.received ?? 0))
  }

  let caption: string
  let readout: React.ReactNode
  if (active?.type === 'group') {
    caption = name(active.index)
    readout = <span className="font-medium text-sm">{totals(active.index)}</span>
  } else {
    const r = (active && layout.ribbons[active.index]) || largest
    caption = `${active ? '' : `${labels.largest} · `}${name(r.source)} → ${name(r.target)}`
    readout = (
      <span className="font-semibold text-2xl leading-tight tracking-tight tabular-nums">
        {numberFormat.format(r.value)}
      </span>
    )
  }

  const hover = (next: Active) => ({
    onPointerEnter: () => setActive(next),
    onFocus: () => setActive(next),
    onBlur: () => setActive(null),
  })

  return (
    <div
      data-slot="chord-chart"
      className={cn('flex w-full min-w-0 flex-col gap-3', className)}
      {...props}
    >
      <div data-slot="chord-chart-headline" className="grid gap-0.5">
        <span className="text-muted-foreground text-xs">{caption}</span>
        <div className="flex h-8 items-center">{readout}</div>
      </div>
      <figure
        aria-label={ariaLabel ?? labels.summary(shown.map(name))}
        className="relative mx-auto aspect-square w-full"
        style={{ maxWidth: height }}
      >
        {/* biome-ignore lint/a11y/noSvgWithoutTitle: the figure around it carries the name; each group and flow inside has its own */}
        <svg
          viewBox="-160 -160 320 320"
          className="size-full overflow-visible"
          onPointerLeave={() => setActive(null)}
        >
          {shown.map((i) => {
            const g = layout.groups[i]
            if (!g) return null
            const mid = (g.a0 + g.a1) / 2
            const x = Math.sin(mid)
            return (
              // biome-ignore lint/a11y/noInteractiveElementToNoninteractiveRole: an image with a text alternative, focusable because focus is how a keyboard reads a group
              <g
                key={groups[i]?.key}
                tabIndex={0}
                role="img"
                aria-label={`${name(i)}: ${totals(i)}`}
                data-slot="chord-chart-group"
                opacity={groupLit(i) ? 1 : 0.35}
                className="outline-none transition-opacity duration-(--duration-fast,150ms) [&:focus-visible>path]:stroke-foreground"
                {...hover({ type: 'group', index: i })}
              >
                <path
                  d={arcPath(g.a0, g.a1, INNER, OUTER)}
                  fill={color(i)}
                  stroke="transparent"
                  strokeWidth={1.5}
                />
                <text
                  x={x * LABEL}
                  y={-Math.cos(mid) * LABEL}
                  textAnchor={x > 0.15 ? 'start' : x < -0.15 ? 'end' : 'middle'}
                  dominantBaseline="central"
                  fontSize={10}
                  className="fill-foreground"
                >
                  {name(i)}
                </text>
              </g>
            )
          })}
          {layout.ribbons.map((r, i) => (
            // biome-ignore lint/a11y/noInteractiveElementToNoninteractiveRole: an image with a text alternative, focusable because focus is how a keyboard reads a flow
            <path
              // biome-ignore lint/suspicious/noArrayIndexKey: flows are positional, the same pair may repeat
              key={i}
              tabIndex={0}
              role="img"
              aria-label={labels.flow(name(r.source), name(r.target), numberFormat.format(r.value))}
              data-slot="chord-chart-ribbon"
              d={ribbonPath(r.s0, r.s1, r.t0, r.t1)}
              fill={color(r.source)}
              fillOpacity={lit(r, i) ? (active ? 0.8 : 0.6) : 0.08}
              stroke="transparent"
              strokeWidth={1.5}
              className="outline-none transition-[fill-opacity] duration-(--duration-fast,150ms) focus-visible:stroke-foreground"
              {...hover({ type: 'ribbon', index: i })}
            />
          ))}
        </svg>
      </figure>
    </div>
  )
}

export { ChordChart }
