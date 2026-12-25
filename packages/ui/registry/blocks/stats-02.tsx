'use client'

import * as React from 'react'
import { MetricCard } from '@/components/ui/metric-card'
import { SegmentedControl, SegmentedControlItem } from '@/components/ui/segmented-control'
import { Sparkline } from '@/components/ui/sparkline'
import { cn } from '@/lib/utils'

export interface Stats02Period {
  /** The key every metric uses for this period in its `data`. */
  value: string
  /** The segment text, like `30 days`. */
  label: string
  /** What the deltas compare against, like `vs the previous 30 days`. */
  comparison?: React.ReactNode
}

export interface Stats02Point {
  value: number
  /** The change as a fraction: `0.124` reads +12.4%. */
  delta?: number
  /** The values behind the sparkline, oldest first. */
  trend: number[]
}

export interface Stats02Metric {
  label: string
  /** One entry per period `value`. */
  data: Record<string, Stats02Point>
  /** Intl.NumberFormat options, for currency, percent or compact notation. */
  format?: Intl.NumberFormatOptions
  decimals?: number
  /** Down is the good direction, as for response time or churn. */
  inverse?: boolean
}

export interface Stats02Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** An optional small line above the heading. Off unless you pass one. */
  eyebrow?: React.ReactNode
  title?: React.ReactNode
  description?: React.ReactNode
  /** The ranges a reader can switch between. One period hides the switch. */
  periods?: Stats02Period[]
  /** The period shown first. Defaults to the first one. */
  defaultPeriod?: string
  /** Names the period switch for screen readers. */
  periodLabel?: string
  /** The first metric gets the big card and a tall chart. Five fill the grid: one big, four small. */
  metrics?: Stats02Metric[]
}

/** A steady, slightly noisy climb, the same on the server and the client. */
function climb(n: number, from: number, to: number, seed: number) {
  return Array.from({ length: n }, (_, i) => {
    const t = i / (n - 1)
    const wobble = Math.sin(i * 1.7 + seed) * 0.06 + Math.sin(i * 0.6 + seed * 2) * 0.04
    return Math.round((from + (to - from) * t) * (1 + wobble))
  })
}

const defaultPeriods: Stats02Period[] = [
  { value: '7d', label: '7 days', comparison: 'vs the previous 7 days' },
  { value: '30d', label: '30 days', comparison: 'vs the previous 30 days' },
  { value: '12m', label: '12 months', comparison: 'vs the year before' },
]

const defaultMetrics: Stats02Metric[] = [
  {
    label: 'Revenue',
    format: { style: 'currency', currency: 'USD', notation: 'compact', maximumFractionDigits: 1 },
    data: {
      '7d': { value: 184_000, delta: 0.062, trend: climb(7, 22_000, 29_000, 1) },
      '30d': { value: 742_000, delta: 0.118, trend: climb(30, 19_000, 30_000, 1) },
      '12m': { value: 8_400_000, delta: 0.64, trend: climb(12, 420_000, 960_000, 1) },
    },
  },
  {
    label: 'Active teams',
    data: {
      '7d': { value: 12_480, delta: 0.021, trend: climb(7, 12_100, 12_480, 2) },
      '30d': { value: 12_480, delta: 0.084, trend: climb(30, 11_500, 12_480, 2) },
      '12m': { value: 12_480, delta: 0.91, trend: climb(12, 6_500, 12_480, 2) },
    },
  },
  {
    label: 'Net retention',
    format: { style: 'percent', maximumFractionDigits: 0 },
    data: {
      '7d': { value: 1.24, delta: 0.004, trend: climb(7, 120, 124, 3) },
      '30d': { value: 1.23, delta: 0.012, trend: climb(30, 118, 123, 3) },
      '12m': { value: 1.21, delta: 0.05, trend: climb(12, 112, 121, 3) },
    },
  },
  {
    label: 'Median response',
    format: { style: 'unit', unit: 'millisecond', unitDisplay: 'narrow' },
    inverse: true,
    data: {
      '7d': { value: 38, delta: -0.05, trend: climb(7, 41, 38, 4) },
      '30d': { value: 39, delta: -0.13, trend: climb(30, 46, 39, 4) },
      '12m': { value: 41, delta: -0.38, trend: climb(12, 66, 41, 4) },
    },
  },
  {
    label: 'Deploys a day',
    data: {
      '7d': { value: 1_920, delta: 0.034, trend: climb(7, 1_800, 1_920, 5) },
      '30d': { value: 1_870, delta: 0.097, trend: climb(30, 1_600, 1_870, 5) },
      '12m': { value: 1_650, delta: 1.2, trend: climb(12, 700, 1_650, 5) },
    },
  },
]

/**
 * Proof that moves: a bento of KPI cards, each with its trend and the change against the period
 * before, and a switch between ranges. Switching counts every figure from the old value to the
 * new one and redraws the sparklines in place, so the page feels like a live dashboard.
 */
function Stats02({
  eyebrow,
  title = 'Every number is going the right way',
  description = 'Real figures from our own dashboard, updated every night.',
  periods = defaultPeriods,
  defaultPeriod,
  periodLabel = 'Period',
  metrics = defaultMetrics,
  className,
  ...props
}: Stats02Props) {
  const headingId = React.useId()
  const [period, setPeriod] = React.useState(defaultPeriod ?? periods[0]?.value ?? '')
  const comparison = periods.find((p) => p.value === period)?.comparison

  return (
    <section
      data-slot="block-stats-02"
      aria-labelledby={headingId}
      className={cn('@container relative w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-6xl px-6 py-16 @3xl:py-24">
        <div className="flex flex-col gap-6 @3xl:flex-row @3xl:items-end @3xl:justify-between">
          <div className="max-w-2xl">
            {eyebrow && <p className="mb-3 text-eyebrow text-primary uppercase">{eyebrow}</p>}
            <h2 id={headingId} className="text-balance text-title">
              {title}
            </h2>
            {description && (
              <p className="mt-4 text-pretty text-lead text-muted-foreground">{description}</p>
            )}
          </div>
          {periods.length > 1 && (
            <SegmentedControl
              aria-label={periodLabel}
              value={period}
              onValueChange={setPeriod}
              className="self-start @3xl:self-auto"
            >
              {periods.map((p) => (
                <SegmentedControlItem key={p.value} value={p.value}>
                  {p.label}
                </SegmentedControlItem>
              ))}
            </SegmentedControl>
          )}
        </div>

        <div className="mt-10 grid gap-4 @xl:grid-cols-2 @4xl:grid-cols-4 @4xl:grid-rows-2">
          {metrics.map((metric, i) => {
            const point = metric.data[period]
            if (!point) return null
            const hero = i === 0
            // An odd number of small cards leaves the last alone on its row in two columns.
            const lone = metrics.length % 2 === 0 && i === metrics.length - 1
            return (
              <MetricCard
                key={metric.label}
                label={metric.label}
                value={point.value}
                format={metric.format}
                decimals={metric.decimals}
                delta={point.delta}
                inverse={metric.inverse}
                comparison={comparison}
                className={cn(
                  lone && '@xl:col-span-2 @4xl:col-span-1',
                  hero &&
                    '@xl:col-span-2 @4xl:row-span-2 [&_[data-slot=metric-card-value]]:text-5xl',
                  // The big card's chart takes the leftover height.
                  hero && '[&_[data-slot=metric-card-sparkline]]:mt-auto',
                )}
                sparkline={
                  <Sparkline
                    data={point.trend}
                    variant={hero ? 'area' : 'line'}
                    height={hero ? 140 : 36}
                    color={`var(--chart-${(i % 5) + 1})`}
                    markers={hero ? ['min', 'max', 'last'] : ['last']}
                    tooltip={hero}
                  />
                }
              />
            )
          })}
        </div>
      </div>
    </section>
  )
}

export { Stats02 }
