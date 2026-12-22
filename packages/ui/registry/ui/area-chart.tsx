'use client'

import * as React from 'react'
import {
  Area,
  CartesianGrid,
  AreaChart as RechartsAreaChart,
  useActiveTooltipDataPoints,
  XAxis,
  YAxis,
} from 'recharts'
import {
  CHART_X_AXIS,
  CHART_X_LABEL,
  ChartContainer,
  ChartEmpty,
  ChartSeriesLegend,
  ChartTooltip,
  ChartTooltipContent,
  type SeriesChartProps,
  useSeriesChart,
} from '@/components/ui/chart'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { useLabels } from '@/lib/labels'
import { cn } from '@/lib/utils'

export interface AreaChartLabels {
  /** Name of the chart, around the summary of series, points and range from the chart labels. */
  areaChart: (summary: string) => string
}

export const defaultAreaChartLabels: AreaChartLabels = {
  areaChart: (summary) => `Area chart of ${summary}`,
}

export interface AreaChartProps extends Omit<SeriesChartProps, 'labels'> {
  /** `linear` joins points with straight lines; `monotone` with a smooth curve that never overshoots. Default `monotone`. */
  curve?: 'linear' | 'monotone'
  /** Pile the series on top of each other, so the top edge is their total. Default false. */
  stacked?: boolean
  /** Stack the series as shares of each row's total, from 0 to 100%. Implies `stacked`. Default false. */
  percent?: boolean
  /** Words to use instead of the English ones. A `LabelsProvider` sets them for the whole app. */
  labels?: Partial<AreaChartLabels>
}

type Row = Record<string, unknown>

// The ring takes the page color so the dot stays legible where areas meet.
const activeDot = { r: 4, strokeWidth: 2, stroke: 'var(--chart-surface, var(--background))' }
const PERCENT_TICKS = [0, 0.25, 0.5, 0.75, 1]

// Reports the row under the pointer or the arrow keys, so the headline outside the chart follows it.
function ActiveRow({ onChange }: { onChange: (row: Row | null) => void }) {
  const row = useActiveTooltipDataPoints<Row>()?.[0] ?? null
  React.useEffect(() => onChange(row), [row, onChange])
  return null
}

/**
 * One or more series as filled areas over dates or categories, overlapping, stacked or as shares
 * of 100%, on recharts through `ChartContainer`. A headline shows each series' value at the
 * hovered point, or at the last one. Hover or use the arrow keys; the legend hides and shows series.
 */
function AreaChart({
  data,
  x,
  series,
  curve = 'monotone',
  stacked = false,
  percent = false,
  height = 240,
  xFormat,
  yFormat,
  locale,
  showGrid = true,
  showLegend,
  empty,
  labels: labelsProp,
  className,
  'aria-label': ariaLabel,
  ...props
}: AreaChartProps) {
  const reduced = useReducedMotion()
  const id = `area-chart${React.useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const labels = useLabels('area-chart', defaultAreaChartLabels, labelsProp)
  const chart = useSeriesChart({ data, x, series, xFormat, yFormat, locale })
  const [active, setActive] = React.useState<Row | null>(null)

  if (chart.isEmpty) {
    return (
      <ChartEmpty height={height} className={className} {...props}>
        {empty}
      </ChartEmpty>
    )
  }

  const stack = stacked || percent
  const ticks = percent ? PERCENT_TICKS : chart.yTicks({ stacked: stack, height })
  const shown = series.filter((s) => !chart.hidden.has(s.key))
  const row = active ?? chart.rows[chart.rows.length - 1]

  return (
    <div
      data-slot="area-chart"
      className={cn('flex w-full min-w-0 flex-col gap-3', className)}
      {...props}
    >
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <div data-slot="area-chart-headline" className="grid gap-0.5">
          <span className="text-muted-foreground text-xs">
            {String(row?.[CHART_X_LABEL] ?? '')}
          </span>
          <div className="flex flex-wrap items-baseline gap-x-4">
            {shown.map((s) => {
              const value = row?.[s.key]
              return (
                <span key={s.key} className="inline-flex items-baseline gap-1.5">
                  {shown.length > 1 && (
                    <span
                      aria-hidden
                      className="size-2.5 shrink-0 self-center rounded-[3px]"
                      style={{ background: chart.config[s.key]?.color }}
                    />
                  )}
                  <span className="font-semibold text-2xl leading-tight tracking-tight tabular-nums">
                    {typeof value === 'number' ? chart.formatValue(value) : '–'}
                  </span>
                </span>
              )
            })}
          </div>
        </div>
        {(showLegend ?? series.length > 1) && (
          <ChartSeriesLegend
            series={series}
            config={chart.config}
            hidden={chart.hidden}
            onToggle={chart.toggle}
            shape="line"
          />
        )}
      </div>
      <ChartContainer
        config={chart.config}
        role="figure"
        aria-label={ariaLabel ?? labels.areaChart(chart.summary)}
        className="aspect-auto w-full"
        style={{ height }}
      >
        <RechartsAreaChart
          data={chart.rows}
          accessibilityLayer
          stackOffset={percent ? 'expand' : 'none'}
          margin={{ top: 8, right: 12, bottom: 0, left: 0 }}
        >
          <defs>
            {series.map((s) => (
              <linearGradient key={s.key} id={`${id}-${s.key}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={`var(--color-${s.key})`} stopOpacity={0.4} />
                <stop offset="100%" stopColor={`var(--color-${s.key})`} stopOpacity={0.05} />
              </linearGradient>
            ))}
          </defs>
          {showGrid && <CartesianGrid vertical={false} />}
          <XAxis
            dataKey={CHART_X_AXIS}
            tickLine={false}
            axisLine={false}
            tickMargin={8}
            minTickGap={16}
            interval="preserveEnd"
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            tickMargin={4}
            width="auto"
            ticks={ticks}
            domain={[ticks[0] ?? 0, ticks[ticks.length - 1] ?? 1]}
            interval={0}
            tickFormatter={percent ? (v: number) => `${Math.round(v * 100)}%` : chart.formatAxisY}
          />
          <ChartTooltip
            content={
              <ChartTooltipContent
                indicator="line"
                labelFormatter={chart.formatLabel}
                valueFormatter={chart.formatValue}
              />
            }
          />
          {series.map((s) => (
            <Area
              key={s.key}
              dataKey={s.key}
              type={curve}
              stackId={stack ? 'stack' : undefined}
              stroke={`var(--color-${s.key})`}
              strokeWidth={2}
              fill={`url(#${id}-${s.key})`}
              hide={chart.hidden.has(s.key)}
              connectNulls={false}
              activeDot={activeDot}
              isAnimationActive={!reduced}
              animationDuration={800}
              animationEasing="ease-out"
            />
          ))}
          <ActiveRow onChange={setActive} />
        </RechartsAreaChart>
      </ChartContainer>
    </div>
  )
}

export { AreaChart }
