'use client'

import * as React from 'react'
import {
  CartesianGrid,
  ScatterChart as RechartsScatterChart,
  ReferenceDot,
  ReferenceLine,
  Scatter,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts'
import {
  CHART_X_LABEL,
  ChartContainer,
  ChartEmpty,
  ChartSeriesLegend,
  niceTicks,
  type SeriesChartProps,
  toChartNumber,
  useSeriesChart,
} from '@/components/ui/chart'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { useLabels, useLocale } from '@/lib/labels'
import { cn } from '@/lib/utils'

export interface ScatterChartLabels {
  /** Caption of the headline when no point is hovered, over the number of points. */
  points: string
  /** Name of the chart, from the series and the number of points. */
  summary: (series: string[], points: number) => string
  /** Added to the name per series with `trend`. The slope comes formatted. */
  trend: (series: string, slope: string) => string
}

export const defaultScatterChartLabels: ScatterChartLabels = {
  points: 'Points',
  summary: (series, points) =>
    `Scatter chart of ${series.join(', ')}, ${points} ${points === 1 ? 'point' : 'points'}`,
  trend: (series, slope) => `${series} trend slope ${slope}`,
}

export interface ScatterChartProps extends Omit<SeriesChartProps, 'labels'> {
  /** Key of the bubble size in each row. Without it every point is the same size. */
  z?: string
  /** Name of the x value in the readout. Defaults to the `x` key. */
  xLabel?: string
  /** Name of the size in the readout. Defaults to the `z` key. */
  zLabel?: string
  /** A dashed least squares line per series, over the range of its points. Default false. */
  trend?: boolean
  /** Words to use instead of the English ones. A `LabelsProvider` sets them for the whole app. */
  labels?: Partial<ScatterChartLabels>
}

interface Point {
  x: number
  y: number
  z: number | null
  /** The x value, formatted. */
  label: string
}

/**
 * Least squares line through the points, or `null` with fewer than two distinct x values.
 * Exported for tests.
 */
export function linearFit(points: ReadonlyArray<{ x: number; y: number }>) {
  const n = points.length
  if (n < 2) return null
  const mx = points.reduce((s, p) => s + p.x, 0) / n
  const my = points.reduce((s, p) => s + p.y, 0) / n
  let sxy = 0
  let sxx = 0
  for (const p of points) {
    sxy += (p.x - mx) * (p.y - my)
    sxx += (p.x - mx) ** 2
  }
  if (sxx === 0) return null
  const slope = sxy / sxx
  return { slope, intercept: my - slope * mx }
}

/**
 * Points by x and y, optionally sized by a third value as bubbles, one color per series, on
 * recharts through `ChartContainer`. A headline reads out the hovered point; the chart takes
 * focus and the arrow keys walk the points from left to right. Optional least squares trend lines.
 */
function ScatterChart({
  data,
  x,
  series,
  z,
  xLabel,
  zLabel,
  trend = false,
  height = 280,
  xFormat,
  yFormat,
  locale: localeProp,
  showGrid = true,
  showLegend,
  empty,
  labels: labelsProp,
  className,
  'aria-label': ariaLabel,
  ...props
}: ScatterChartProps) {
  const reduced = useReducedMotion()
  const labels = useLabels('scatter-chart', defaultScatterChartLabels, labelsProp)
  const locale = useLocale(localeProp)
  const chart = useSeriesChart({ data, x, series, xFormat, yFormat, locale })
  const [active, setActive] = React.useState<{ key: string; index: number } | null>(null)

  const compact = new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 2 })
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 })
  const shown = series.filter((s) => !chart.hidden.has(s.key))
  const points = Object.fromEntries(
    series.map((s) => [
      s.key,
      chart.rows.flatMap((row, i): Point[] => {
        const px = toChartNumber(data[i]?.[x])
        const py = row[s.key]
        if (px === null || typeof py !== 'number') return []
        const pz = z ? toChartNumber(data[i]?.[z]) : null
        return [{ x: px, y: py, z: pz, label: String(row[CHART_X_LABEL]) }]
      }),
    ]),
  ) as Record<string, Point[]>
  // Every visible point, left to right, for the arrow keys.
  const order = shown
    .flatMap((s) => (points[s.key] ?? []).map((p, index) => ({ key: s.key, index, p })))
    .sort((a, b) => a.p.x - b.p.x || a.p.y - b.p.y)
  const count = order.length

  if (chart.isEmpty || count === 0) {
    return (
      <ChartEmpty height={height} className={className} {...props}>
        {empty}
      </ChartEmpty>
    )
  }

  const xs = order.map((o) => o.p.x)
  const xTicks = niceTicks(Math.min(...xs), Math.max(...xs), 5)
  const yTicks = chart.yTicks({ includeZero: false, height })
  const point = active && !chart.hidden.has(active.key) ? points[active.key]?.[active.index] : null
  const fits = shown.map((s) => {
    const ps = points[s.key] ?? []
    const fit = trend ? linearFit(ps) : null
    const lo = Math.min(...ps.map((p) => p.x))
    const hi = Math.max(...ps.map((p) => p.x))
    return { key: s.key, fit, lo, hi }
  })

  const onKeyDown = (event: React.KeyboardEvent) => {
    const at = active
      ? order.findIndex((o) => o.key === active.key && o.index === active.index)
      : -1
    const next =
      event.key === 'ArrowRight' || event.key === 'ArrowDown'
        ? Math.min(count - 1, at + 1)
        : event.key === 'ArrowLeft' || event.key === 'ArrowUp'
          ? at < 0
            ? count - 1
            : Math.max(0, at - 1)
          : event.key === 'Home'
            ? 0
            : event.key === 'End'
              ? count - 1
              : null
    if (next === null) {
      if (event.key === 'Escape') setActive(null)
      return
    }
    event.preventDefault()
    const o = order[next]
    if (o) setActive({ key: o.key, index: o.index })
  }

  const readout = (name: React.ReactNode, value: string) => (
    <div className="grid gap-0.5">
      <dt className="text-muted-foreground text-xs">{name}</dt>
      <dd className="font-semibold text-2xl leading-tight tracking-tight tabular-nums">{value}</dd>
    </div>
  )

  return (
    <div
      data-slot="scatter-chart"
      className={cn('flex w-full min-w-0 flex-col gap-3', className)}
      {...props}
    >
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <dl
          data-slot="scatter-chart-headline"
          aria-live="polite"
          className="flex flex-wrap gap-x-6"
        >
          {point && active ? (
            <>
              {readout(xLabel ?? x, point.label)}
              {readout(
                <span className="inline-flex items-center gap-1.5">
                  {shown.length > 1 && (
                    <span
                      aria-hidden
                      className="size-2.5 shrink-0 rounded-full"
                      style={{ background: chart.config[active.key]?.color }}
                    />
                  )}
                  {chart.config[active.key]?.label}
                </span>,
                chart.formatValue(point.y),
              )}
              {z && point.z !== null && readout(zLabel ?? z, number.format(point.z))}
            </>
          ) : (
            readout(labels.points, number.format(count))
          )}
        </dl>
        {(showLegend ?? series.length > 1) && (
          <ChartSeriesLegend
            series={series}
            config={chart.config}
            hidden={chart.hidden}
            onToggle={chart.toggle}
          />
        )}
      </div>
      <ChartContainer
        config={chart.config}
        role="figure"
        tabIndex={0}
        onKeyDown={onKeyDown}
        onBlur={() => setActive(null)}
        aria-label={
          ariaLabel ??
          [
            labels.summary(
              series.map((s) => s.label ?? s.key),
              count,
            ),
            ...fits.flatMap((f) =>
              f.fit
                ? [labels.trend(String(chart.config[f.key]?.label), number.format(f.fit.slope))]
                : [],
            ),
          ].join('. ')
        }
        className="aspect-auto w-full rounded-md outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
        style={{ height }}
      >
        <RechartsScatterChart margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
          {showGrid && <CartesianGrid />}
          <XAxis
            type="number"
            dataKey="x"
            tickLine={false}
            axisLine={false}
            tickMargin={8}
            ticks={xTicks}
            domain={[xTicks[0] ?? 0, xTicks[xTicks.length - 1] ?? 1]}
            interval={0}
            tickFormatter={(v: number) => (xFormat ? xFormat(v) : compact.format(v))}
          />
          <YAxis
            type="number"
            dataKey="y"
            tickLine={false}
            axisLine={false}
            tickMargin={4}
            width="auto"
            ticks={yTicks}
            domain={[yTicks[0] ?? 0, yTicks[yTicks.length - 1] ?? 1]}
            interval={0}
            tickFormatter={chart.formatAxisY}
          />
          <ZAxis type="number" dataKey="z" range={z ? [40, 520] : [56, 56]} />
          {series.map((s) => (
            <Scatter
              key={s.key}
              data={points[s.key]}
              fill={`var(--color-${s.key})`}
              fillOpacity={z ? 0.6 : 0.85}
              hide={chart.hidden.has(s.key)}
              isAnimationActive={!reduced}
              animationDuration={600}
              animationEasing="ease-out"
              onMouseEnter={(_, index) => setActive({ key: s.key, index })}
              onMouseLeave={() => setActive(null)}
            />
          ))}
          {fits.map(({ key, fit, lo, hi }) =>
            fit ? (
              <ReferenceLine
                key={key}
                segment={[
                  { x: lo, y: fit.intercept + fit.slope * lo },
                  { x: hi, y: fit.intercept + fit.slope * hi },
                ]}
                stroke={`var(--color-${key})`}
                strokeWidth={1.5}
                strokeDasharray="4 4"
                ifOverflow="hidden"
              />
            ) : null,
          )}
          {point && active && (
            <ReferenceDot
              x={point.x}
              y={point.y}
              r={6}
              fill={`var(--color-${active.key})`}
              stroke="var(--chart-surface, var(--background))"
              strokeWidth={2}
              className="pointer-events-none"
            />
          )}
        </RechartsScatterChart>
      </ChartContainer>
    </div>
  )
}

export { ScatterChart }
