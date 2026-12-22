'use client'

import * as React from 'react'
import {
  Bar,
  type BarShapeProps,
  CartesianGrid,
  ComposedChart,
  Rectangle,
  useActiveTooltipDataPoints,
  usePlotArea,
  useYAxisScale,
  XAxis,
  YAxis,
} from 'recharts'
import {
  CHART_X_AXIS,
  CHART_X_LABEL,
  type ChartConfig,
  ChartContainer,
  ChartEmpty,
  ChartTooltip,
  niceTicks,
  type SeriesChartProps,
  useSeriesChart,
} from '@/components/ui/chart'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { useLabels } from '@/lib/labels'
import { cn } from '@/lib/utils'

export interface WaterfallChartLabels {
  /** Legend entry of the bars that go up. */
  increase: string
  /** Legend entry of the bars that go down. */
  decrease: string
  /** Legend entry of the start, subtotal and total bars. */
  total: string
  /** Caption of the change in the headline. */
  change: string
  /** Caption of the running total in the headline. */
  runningTotal: string
  /** Name of the chart. The start and end totals come formatted. */
  summary: (steps: number, start: string, end: string) => string
  /** Text alternative of a bar. `change` is left out for the start, subtotal and total bars. */
  step: (label: string, total: string, change?: string) => string
}

export const defaultWaterfallChartLabels: WaterfallChartLabels = {
  increase: 'Increase',
  decrease: 'Decrease',
  total: 'Total',
  change: 'Change',
  runningTotal: 'Running total',
  summary: (steps, start, end) =>
    `Waterfall chart of ${steps} ${steps === 1 ? 'step' : 'steps'}, from ${start} to ${end}`,
  step: (label, total, change) =>
    change ? `${label}: ${change}, running total ${total}` : `${label}: ${total}`,
}

export interface WaterfallChartProps
  extends Omit<SeriesChartProps, 'series' | 'showLegend' | 'labels'> {
  /**
   * One row per bar, with a `value`. The first row is the start, drawn from zero; every next
   * `value` is a change up or down. A row with `total: true` shows the running total so far, for
   * subtotals and the final total, and its `value` is ignored.
   */
  data: Record<string, unknown>[]
  /** Legend of increase, decrease and total above the chart. Default true. */
  showLegend?: boolean
  /** Words to use instead of the English ones. A `LabelsProvider` sets them for the whole app. */
  labels?: Partial<WaterfallChartLabels>
}

export type WaterfallStep = {
  /** `start` is the first bar, `total` a subtotal or total, `up` and `down` the changes. */
  kind: 'start' | 'up' | 'down' | 'total'
  /** Running total before the bar; zero for start and total bars, which stand on the axis. */
  from: number
  /** Running total after the bar. */
  to: number
}

/** The running total behind each bar: where it starts, where it ends and which way it goes. */
export function waterfallSteps(rows: { value: number | null; total?: boolean }[]): WaterfallStep[] {
  let running = 0
  return rows.map((row, i) => {
    if (row.total) return { kind: 'total', from: 0, to: running }
    if (i === 0) {
      running = row.value ?? 0
      return { kind: 'start', from: 0, to: running }
    }
    const from = running
    running += row.value ?? 0
    return { kind: running < from ? 'down' : 'up', from, to: running }
  })
}

type Row = Record<string, unknown> & WaterfallStep

// Stable, so the rows keep their identity between renders and the headline can follow them.
const SERIES = [{ key: 'value' }]
// Rises take the theme's green chart color, falls the destructive red, totals stay neutral.
const config: ChartConfig = {
  up: { color: 'var(--chart-2)' },
  down: { color: 'var(--destructive)' },
  total: { color: 'var(--muted-foreground)' },
}
const colorOf = (kind: WaterfallStep['kind']) => `var(--color-${kind === 'start' ? 'total' : kind})`

// Reports the row under the pointer or the arrow keys, so the headline outside the chart follows it.
function ActiveRow({ onChange }: { onChange: (row: Row | null) => void }) {
  const row = useActiveTooltipDataPoints<Row>()?.[0] ?? null
  React.useEffect(() => onChange(row), [row, onChange])
  return null
}

// A dashed line at each bar's end, across to the next bar, which starts there. It runs from
// centre to centre under the bars, so only the gap between them shows.
function Connectors({ rows }: { rows: Row[] }) {
  const plot = usePlotArea()
  const y = useYAxisScale()
  if (!plot || !y || rows.length < 2) return null
  const band = plot.width / rows.length
  return (
    <g aria-hidden>
      {rows.slice(0, -1).map((row, i) => {
        const at = y(row.to)
        return (
          <line
            // biome-ignore lint/suspicious/noArrayIndexKey: connectors are positional
            key={i}
            data-slot="waterfall-chart-connector"
            x1={plot.x + band * (i + 0.5)}
            x2={plot.x + band * (i + 1.5)}
            y1={at}
            y2={at}
            stroke="var(--muted-foreground)"
            strokeOpacity={0.6}
            strokeDasharray="3 3"
          />
        )
      })}
    </g>
  )
}

/**
 * How a start value becomes an end value: each change is a bar that floats from the running
 * total before it, green when it adds and red when it takes away, with subtotals and the total
 * standing on the axis in a neutral color, on recharts through `ChartContainer`. Dashed lines
 * carry each running total across to the next bar. A headline reads out the hovered bar's change
 * and running total, or the last bar's; the chart takes focus and the arrow keys step through.
 */
function WaterfallChart({
  data,
  x,
  height = 280,
  xFormat,
  yFormat,
  locale,
  showGrid = true,
  showLegend = true,
  empty,
  labels: labelsProp,
  className,
  'aria-label': ariaLabel,
  ...props
}: WaterfallChartProps) {
  const reduced = useReducedMotion()
  const labels = useLabels('waterfall-chart', defaultWaterfallChartLabels, labelsProp)
  const chart = useSeriesChart({ data, x, series: SERIES, xFormat, yFormat, locale })
  const [active, setActive] = React.useState<Row | null>(null)

  const rows = React.useMemo(() => {
    const steps = waterfallSteps(
      chart.rows.map((r, i) => ({
        value: r.value as number | null,
        total: data[i]?.total === true,
      })),
    )
    return chart.rows.map((r, i) => ({ ...r, ...steps[i] }) as Row)
  }, [chart.rows, data])

  if (chart.isEmpty) {
    return (
      <ChartEmpty height={height} className={className} {...props}>
        {empty}
      </ChartEmpty>
    )
  }

  const ends = rows.flatMap((r) => [r.from, r.to])
  const ticks = niceTicks(
    Math.min(0, ...ends),
    Math.max(0, ...ends),
    Math.max(2, Math.floor((height - 40) / 50)),
  )
  const signed = (v: number) => `${v > 0 ? '+' : ''}${chart.formatValue(v)}`
  const isChange = (row: Row) => row.kind === 'up' || row.kind === 'down'
  const describe = (row: Row) =>
    labels.step(
      String(row[CHART_X_LABEL]),
      chart.formatValue(row.to),
      isChange(row) ? signed(row.to - row.from) : undefined,
    )

  // The bar spans the running total before it to the one after; y is always the end.
  const bar = (shape: BarShapeProps) => {
    const row = shape.payload as Row
    return (
      // biome-ignore lint/a11y/noInteractiveElementToNoninteractiveRole: an image with a text alternative per bar
      <g role="img" aria-label={describe(row)} data-slot="waterfall-chart-bar" data-kind={row.kind}>
        <Rectangle {...shape} fill={colorOf(row.kind)} radius={2} />
      </g>
    )
  }

  const row = active ?? rows[rows.length - 1]
  const first = rows[0]
  const last = rows[rows.length - 1]
  const legend = [
    { key: 'up', name: labels.increase },
    { key: 'down', name: labels.decrease },
    { key: 'total', name: labels.total },
  ] as const

  return (
    <div
      data-slot="waterfall-chart"
      className={cn('flex w-full min-w-0 flex-col gap-3', className)}
      {...props}
    >
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <div data-slot="waterfall-chart-headline" className="grid gap-0.5">
          <span className="inline-flex items-center gap-1.5 text-muted-foreground text-xs">
            {row && (
              <span
                aria-hidden
                className="size-2.5 shrink-0 rounded-[3px]"
                style={{ background: config[row.kind === 'start' ? 'total' : row.kind]?.color }}
              />
            )}
            {String(row?.[CHART_X_LABEL] ?? '')}
          </span>
          <dl className="flex flex-wrap gap-x-5 gap-y-1">
            {row && isChange(row) && (
              <div className="flex items-baseline gap-1.5">
                <dt className="text-muted-foreground text-xs">{labels.change}</dt>
                <dd className="font-semibold text-2xl leading-tight tracking-tight tabular-nums">
                  {signed(row.to - row.from)}
                </dd>
              </div>
            )}
            <div className="flex items-baseline gap-1.5">
              <dt className="text-muted-foreground text-xs">{labels.runningTotal}</dt>
              <dd className="font-semibold text-2xl leading-tight tracking-tight tabular-nums">
                {row ? chart.formatValue(row.to) : '–'}
              </dd>
            </div>
          </dl>
        </div>
        {showLegend && (
          <ul
            data-slot="chart-legend"
            className="flex flex-wrap items-center gap-x-4 gap-y-1 text-muted-foreground text-xs"
          >
            {legend.map((l) => (
              <li key={l.key} className="inline-flex items-center gap-1.5">
                <span
                  aria-hidden
                  className="size-2.5 shrink-0 rounded-[3px]"
                  style={{ background: config[l.key]?.color }}
                />
                {l.name}
              </li>
            ))}
          </ul>
        )}
      </div>
      <ChartContainer
        config={config}
        role="figure"
        aria-label={
          ariaLabel ??
          (first && last
            ? labels.summary(rows.length, chart.formatValue(first.to), chart.formatValue(last.to))
            : undefined)
        }
        className="aspect-auto w-full"
        style={{ height }}
      >
        <ComposedChart
          data={rows}
          accessibilityLayer
          margin={{ top: 8, right: 8, bottom: 0, left: 0 }}
          barCategoryGap="20%"
        >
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
            tickFormatter={chart.formatAxisY}
          />
          {/* No tooltip body: the headline carries the readout, the cursor still marks the bar. */}
          <ChartTooltip content={() => null} />
          <Connectors rows={rows} />
          <Bar
            dataKey={(r: Row) => [r.from, r.to]}
            maxBarSize={40}
            shape={bar}
            isAnimationActive={!reduced}
            animationDuration={600}
            animationEasing="ease-out"
          />
          <ActiveRow onChange={setActive} />
        </ComposedChart>
      </ChartContainer>
    </div>
  )
}

export { WaterfallChart }
