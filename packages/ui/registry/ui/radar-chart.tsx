'use client'

import * as React from 'react'
import {
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart as RechartsRadarChart,
  useActiveTooltipDataPoints,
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

export interface RadarChartLabels {
  /** Caption of the headline when no axis is hovered: each series' average over the axes. */
  average: string
  /** Name of the chart, from the series and the axes. The axes come formatted. */
  summary: (series: string[], axes: string[]) => string
}

export const defaultRadarChartLabels: RadarChartLabels = {
  average: 'Average',
  summary: (series, axes) => `Radar chart of ${series.join(', ')} across ${axes.join(', ')}`,
}

export interface RadarChartProps extends Omit<SeriesChartProps, 'labels'> {
  /** Words to use instead of the English ones. A `LabelsProvider` sets them for the whole app. */
  labels?: Partial<RadarChartLabels>
}

type Row = Record<string, unknown>

// Reports the row under the pointer or the arrow keys, so the headline outside the chart follows it.
function ActiveRow({ onChange }: { onChange: (row: Row | null) => void }) {
  const row = useActiveTooltipDataPoints<Row>()?.[0] ?? null
  React.useEffect(() => onChange(row), [row, onChange])
  return null
}

/**
 * One or more series over the same axes, as filled shapes on recharts through `ChartContainer`.
 * A headline shows each series' value on the hovered axis, or its average over all of them.
 * Hover or use the arrow keys for each axis; the legend hides and shows series.
 */
function RadarChart({
  data,
  x,
  series,
  height = 280,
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
}: RadarChartProps) {
  const reduced = useReducedMotion()
  const labels = useLabels('radar-chart', defaultRadarChartLabels, labelsProp)
  const chart = useSeriesChart({ data, x, series, xFormat, yFormat, locale })
  const [active, setActive] = React.useState<Row | null>(null)

  if (chart.isEmpty) {
    return (
      <ChartEmpty height={height} className={className} {...props}>
        {empty}
      </ChartEmpty>
    )
  }

  const shown = series.filter((s) => !chart.hidden.has(s.key))
  const headline = shown.map((s) => {
    if (active) return { key: s.key, value: active[s.key] as number | null }
    const values = chart.rows.map((r) => r[s.key]).filter((v) => typeof v === 'number')
    return {
      key: s.key,
      value: values.length ? values.reduce((sum, v) => sum + v, 0) / values.length : null,
    }
  })

  return (
    <div
      data-slot="radar-chart"
      className={cn('flex w-full min-w-0 flex-col gap-3', className)}
      {...props}
    >
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <div data-slot="radar-chart-headline" className="grid gap-0.5">
          <span className="text-muted-foreground text-xs">
            {active ? String(active[CHART_X_LABEL]) : labels.average}
          </span>
          <div className="flex flex-wrap items-baseline gap-x-4">
            {headline.map((h) => (
              <span key={h.key} className="inline-flex items-baseline gap-1.5">
                {shown.length > 1 && (
                  <span
                    aria-hidden
                    className="size-2.5 shrink-0 self-center rounded-[3px]"
                    style={{ background: chart.config[h.key]?.color }}
                  />
                )}
                <span className="font-semibold text-2xl leading-tight tracking-tight tabular-nums">
                  {h.value == null ? '–' : chart.formatValue(h.value)}
                </span>
              </span>
            ))}
          </div>
        </div>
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
        aria-label={
          ariaLabel ??
          labels.summary(
            series.map((s) => s.label ?? s.key),
            chart.rows.map((r) => String(r[CHART_X_LABEL])),
          )
        }
        className="aspect-auto w-full [&_.recharts-polar-angle-axis-tick_text]:fill-muted-foreground"
        style={{ height }}
      >
        <RechartsRadarChart
          data={chart.rows}
          accessibilityLayer
          margin={{ top: 8, right: 24, bottom: 8, left: 24 }}
        >
          {showGrid && <PolarGrid />}
          <PolarAngleAxis dataKey={CHART_X_AXIS} />
          <ChartTooltip
            content={
              <ChartTooltipContent
                labelFormatter={chart.formatLabel}
                valueFormatter={chart.formatValue}
              />
            }
          />
          {series.map((s) => (
            <Radar
              key={s.key}
              dataKey={s.key}
              hide={chart.hidden.has(s.key)}
              stroke={`var(--color-${s.key})`}
              strokeWidth={2}
              fill={`var(--color-${s.key})`}
              fillOpacity={0.2}
              isAnimationActive={!reduced}
              animationDuration={600}
              animationEasing="ease-out"
            />
          ))}
          <ActiveRow onChange={setActive} />
        </RechartsRadarChart>
      </ChartContainer>
    </div>
  )
}

export { RadarChart }
