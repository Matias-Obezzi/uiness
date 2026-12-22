'use client'

import * as React from 'react'
import { ChartEmpty } from '@/components/ui/chart'
import { useLabels, useLocale } from '@/lib/labels'
import { cn } from '@/lib/utils'

export interface BulletChartLabels {
  /** Name of the lowest band. */
  poor: string
  /** Name of the middle band. */
  ok: string
  /** Name of the highest band. */
  good: string
  /** Name of the target marker in the legend. */
  target: string
  /** Name of the list of rows. */
  summary: (rows: number) => string
  /** What a row reads out. The value and the target come formatted; the band is its name. */
  row: (label: string, value: string, band: string, target?: string) => string
}

export const defaultBulletChartLabels: BulletChartLabels = {
  poor: 'Poor',
  ok: 'OK',
  good: 'Good',
  target: 'Target',
  summary: (rows) => `Bullet chart of ${rows} ${rows === 1 ? 'measure' : 'measures'}`,
  row: (label, value, band, target) =>
    `${label}: ${value}, ${band}${target === undefined ? '' : `, target ${target}`}`,
}

export interface BulletChartDatum {
  /** Name of the measure, on the left of its bar. */
  label: string
  /** The measured value. */
  value: number
  /** Where the value should be, drawn as a marker across the bar. */
  target?: number
  /** Upper edges of the poor, OK and good bands, in the value's units, from low to high. */
  ranges: [number, number, number]
  /** Extra Intl.NumberFormat options for this row, merged over the chart's `format`. */
  format?: Intl.NumberFormatOptions
  /** Any CSS color for the bar. Default `var(--chart-1)`. */
  color?: string
}

export interface BulletChartProps extends Omit<React.ComponentProps<'div'>, 'children'> {
  /** One row per measure, each on its own scale. */
  data: BulletChartDatum[]
  /** Extra Intl.NumberFormat options for values, for currency or units. */
  format?: Intl.NumberFormatOptions
  /** Locale of the formats. Defaults to the browser's. */
  locale?: string
  /** Shown in place of the chart when there is no row. Default "No data". */
  empty?: React.ReactNode
  /** Words to use instead of the English ones. A `LabelsProvider` sets them for the whole app. */
  labels?: Partial<BulletChartLabels>
}

/** Which band a value falls in: 0 poor, 1 OK, 2 good. Higher is better. */
export function bulletBand(value: number, ranges: readonly number[]) {
  if (value <= (ranges[0] ?? 0)) return 0
  return value <= (ranges[1] ?? 0) ? 1 : 2
}

// Bands are steps of the text color over the muted surface, darkest for poor, so they read in
// light and dark themes without competing with the bar.
const BANDS = [26, 16, 8].map((p) => `color-mix(in oklab, var(--foreground) ${p}%, var(--muted))`)
const pct = (v: number, max: number) => `${Math.max(0, Math.min(100, (v / (max || 1)) * 100))}%`

/**
 * Measures against qualitative bands, one row each: a bar for the value over poor, OK and good
 * bands, with a marker at the target. Every row reads out its value, band and target in words,
 * and the arrow keys move between rows.
 */
function BulletChart({
  data,
  format,
  locale: localeProp,
  empty,
  labels: labelsProp,
  className,
  'aria-label': ariaLabel,
  ...props
}: BulletChartProps) {
  const labels = useLabels('bullet-chart', defaultBulletChartLabels, labelsProp)
  const locale = useLocale(localeProp)
  const rows = React.useRef<(HTMLLIElement | null)[]>([])
  const [focus, setFocus] = React.useState(0)

  if (data.length === 0) {
    return (
      <ChartEmpty height={160} className={className} {...props}>
        {empty}
      </ChartEmpty>
    )
  }

  const bands = [labels.poor, labels.ok, labels.good]
  const moveTo = (index: number) => {
    const next = Math.max(0, Math.min(data.length - 1, index))
    setFocus(next)
    rows.current[next]?.focus()
  }
  const onKeyDown = (e: React.KeyboardEvent, index: number) => {
    const moves: Record<string, number> = {
      ArrowDown: index + 1,
      ArrowUp: index - 1,
      Home: 0,
      End: data.length - 1,
    }
    const next = moves[e.key]
    if (next === undefined) return
    e.preventDefault()
    moveTo(next)
  }

  return (
    <div
      data-slot="bullet-chart"
      className={cn('flex w-full min-w-0 flex-col gap-3', className)}
      {...props}
    >
      <ul aria-label={ariaLabel ?? labels.summary(data.length)} className="grid gap-3">
        {data.map((d, i) => {
          const f = new Intl.NumberFormat(locale, {
            maximumFractionDigits: 2,
            ...format,
            ...d.format,
          })
          // shortcut: each scale starts at zero, so negative values draw no bar; add a baseline if they matter
          const max = Math.max(d.ranges[2], d.value, d.target ?? 0)
          const value = f.format(d.value)
          return (
            <li
              key={d.label}
              ref={(el) => {
                rows.current[i] = el
              }}
              tabIndex={focus === i ? 0 : -1}
              aria-label={labels.row(
                d.label,
                value,
                bands[bulletBand(d.value, d.ranges)] ?? '',
                d.target === undefined ? undefined : f.format(d.target),
              )}
              data-slot="bullet-chart-row"
              className="group grid grid-cols-[minmax(0,8rem)_minmax(0,1fr)_auto] items-center gap-3 rounded-md text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
              onFocus={() => setFocus(i)}
              onKeyDown={(e) => onKeyDown(e, i)}
            >
              <span aria-hidden className="truncate text-muted-foreground">
                {d.label}
              </span>
              <span aria-hidden className="relative h-6 overflow-hidden rounded-sm">
                {[2, 1, 0].map((b) => (
                  <span
                    key={b}
                    className="absolute inset-y-0 left-0"
                    style={{ width: pct(d.ranges[b] ?? 0, max), background: BANDS[b] }}
                  />
                ))}
                <span
                  data-slot="bullet-chart-bar"
                  className="absolute inset-y-[33%] left-0 rounded-r-[2px] transition-[width] duration-(--duration-normal,300ms) group-hover:brightness-110"
                  style={{ width: pct(d.value, max), background: d.color ?? 'var(--chart-1)' }}
                />
                {d.target !== undefined && (
                  <span
                    data-slot="bullet-chart-target"
                    className="absolute inset-y-[12%] w-0.5 -translate-x-1/2 rounded-full bg-foreground"
                    style={{ left: pct(d.target, max) }}
                  />
                )}
              </span>
              <span aria-hidden className="font-medium tabular-nums">
                {value}
              </span>
            </li>
          )
        })}
      </ul>
      <div
        aria-hidden
        data-slot="bullet-chart-legend"
        className="flex flex-wrap items-center justify-end gap-x-4 gap-y-1 text-muted-foreground text-xs"
      >
        {bands.map((name, b) => (
          <span key={name} className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-[3px]" style={{ background: BANDS[b] }} />
            {name}
          </span>
        ))}
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-0.5 rounded-full bg-foreground" />
          {labels.target}
        </span>
      </div>
    </div>
  )
}

export { BulletChart }
