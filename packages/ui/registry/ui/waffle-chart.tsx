'use client'

import * as React from 'react'
import { ChartEmpty, seriesColor } from '@/components/ui/chart'
import { useLabels, useLocale } from '@/lib/labels'
import { cn } from '@/lib/utils'

export interface WaffleChartLabels {
  /** Name of the grid. Each part comes as "Name: 40%". */
  summary: (parts: string[]) => string
}

export const defaultWaffleChartLabels: WaffleChartLabels = {
  summary: (parts) => `Waffle chart of 100 squares, ${parts.join(', ')}`,
}

export interface WaffleChartDatum {
  /** Stable identity of the part. */
  key: string
  /** Name in the legend. Defaults to the key. */
  label?: string
  /** Size of the part. */
  value: number
  /** Any CSS color. Defaults to `var(--chart-1)` to `var(--chart-5)`, in order. */
  color?: string
}

export interface WaffleChartProps extends Omit<React.ComponentProps<'div'>, 'children'> {
  /** The parts, in the order their squares fill the grid. */
  data: WaffleChartDatum[]
  /** Width and height of the grid in pixels. Default 200. */
  size?: number
  /** Extra Intl.NumberFormat options for values, for currency or units. */
  format?: Intl.NumberFormatOptions
  /** Locale of the formats. Defaults to the browser's. */
  locale?: string
  /** Shown in place of the chart when every value is zero or missing. Default "No data". */
  empty?: React.ReactNode
  /** Words to use instead of the English ones. A `LabelsProvider` sets them for the whole app. */
  labels?: Partial<WaffleChartLabels>
}

/**
 * Squares per part out of `cells`, by largest remainder: each part gets the whole squares of its
 * share, and the squares left go to the biggest fractions, so the counts always add up.
 */
export function waffleCounts(values: number[], cells = 100) {
  const clean = values.map((v) => (Number.isFinite(v) ? Math.max(0, v) : 0))
  const total = clean.reduce((sum, v) => sum + v, 0)
  if (total === 0) return clean.map(() => 0)
  const exact = clean.map((v) => (v / total) * cells)
  const counts = exact.map(Math.floor)
  let left = cells - counts.reduce((sum, c) => sum + c, 0)
  const order = exact.map((e, i) => [e - Math.floor(e), i] as const).sort((a, b) => b[0] - a[0])
  for (const [, i] of order) {
    if (left-- <= 0) break
    counts[i] = (counts[i] ?? 0) + 1
  }
  return counts
}

/**
 * Parts of a whole as a 10 by 10 grid of squares, each square one percent. Squares fill in
 * order, a part at a time, and the legend lists every part's value and share. Hovering or
 * focusing a legend entry, or hovering a square, highlights that part; a click keeps it lit.
 */
function WaffleChart({
  data,
  size = 200,
  format,
  locale: localeProp,
  empty,
  labels: labelsProp,
  className,
  'aria-label': ariaLabel,
  ...props
}: WaffleChartProps) {
  const labels = useLabels('waffle-chart', defaultWaffleChartLabels, labelsProp)
  const locale = useLocale(localeProp)
  const [hover, setHover] = React.useState<string | null>(null)
  const [pinned, setPinned] = React.useState<string | null>(null)

  const numberFormat = React.useMemo(
    () => new Intl.NumberFormat(locale, { maximumFractionDigits: 2, ...format }),
    [locale, format],
  )
  const percentFormat = React.useMemo(
    () => new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 1 }),
    [locale],
  )

  const parts = data.map((d, i) => ({
    key: d.key,
    label: d.label ?? d.key,
    value: Number.isFinite(d.value) ? Math.max(0, d.value) : 0,
    color: d.color ?? seriesColor(i),
  }))
  const total = parts.reduce((sum, p) => sum + p.value, 0)

  if (total === 0) {
    return (
      <ChartEmpty height={size} className={className} {...props}>
        {empty}
      </ChartEmpty>
    )
  }

  // shortcut: a part under half a square can get none; it still shows in the legend
  const counts = waffleCounts(parts.map((p) => p.value))
  const cells = parts.flatMap((p, i) => Array.from({ length: counts[i] ?? 0 }, () => p))
  const active = hover ?? pinned
  const share = (v: number) => percentFormat.format(v / total)

  return (
    <div
      data-slot="waffle-chart"
      className={cn('flex flex-wrap items-center justify-center gap-x-8 gap-y-5', className)}
      {...props}
    >
      <div
        role="img"
        aria-label={ariaLabel ?? labels.summary(parts.map((p) => `${p.label}: ${share(p.value)}`))}
        className="grid shrink-0 grid-cols-10 gap-[2px]"
        style={{ width: size, height: size }}
        onPointerLeave={() => setHover(null)}
      >
        {cells.map((p, i) => (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: squares are positional
            key={i}
            data-slot="waffle-chart-cell"
            data-key={p.key}
            className="rounded-[2px] transition-opacity duration-(--duration-fast,150ms)"
            style={{ background: p.color, opacity: active && active !== p.key ? 0.2 : 1 }}
            onPointerEnter={() => setHover(p.key)}
          />
        ))}
      </div>

      <ul data-slot="waffle-chart-legend" className="grid min-w-40 gap-0.5 text-sm">
        {parts.map((p) => (
          <li key={p.key}>
            <button
              type="button"
              aria-pressed={pinned === p.key}
              onClick={() => setPinned((k) => (k === p.key ? null : p.key))}
              onPointerEnter={() => setHover(p.key)}
              onPointerLeave={() => setHover(null)}
              onFocus={() => setHover(p.key)}
              onBlur={() => setHover(null)}
              className={cn(
                'relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))] flex w-full items-center gap-2 rounded-md px-2 py-1 text-left outline-none transition-[opacity,background-color] duration-(--duration-fast,150ms) hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-pressed:bg-muted',
                active && active !== p.key && 'opacity-50',
              )}
            >
              <span
                aria-hidden
                className="size-2.5 shrink-0 rounded-[3px]"
                style={{ background: p.color }}
              />
              <span className="flex-1 truncate text-muted-foreground">{p.label}</span>
              <span className="font-medium tabular-nums">{numberFormat.format(p.value)}</span>
              <span className="w-12 text-right text-muted-foreground text-xs tabular-nums">
                {share(p.value)}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

export { WaffleChart }
