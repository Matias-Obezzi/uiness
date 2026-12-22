'use client'

import * as React from 'react'
import {
  Bar,
  type BarShapeProps,
  CartesianGrid,
  ComposedChart,
  Rectangle,
  useActiveTooltipDataPoints,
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
  seriesExtent,
  useSeriesChart,
} from '@/components/ui/chart'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { useLabels, useLocale } from '@/lib/labels'
import { cn } from '@/lib/utils'

export interface CandlestickChartLabels {
  open: string
  high: string
  low: string
  close: string
  volume: string
  /** Name of the chart. Dates and prices come formatted. */
  summary: (candles: number, from: string, to: string, first: string, last: string) => string
  /** Text alternative of one candle. Prices come formatted; `volume` only when the row has one. */
  candle: (
    date: string,
    open: string,
    high: string,
    low: string,
    close: string,
    up: boolean,
    volume?: string,
  ) => string
}

export const defaultCandlestickChartLabels: CandlestickChartLabels = {
  open: 'Open',
  high: 'High',
  low: 'Low',
  close: 'Close',
  volume: 'Volume',
  summary: (candles, from, to, first, last) =>
    `Candlestick chart of ${candles} ${candles === 1 ? 'candle' : 'candles'} from ${from} to ${to}, opening at ${first} and closing at ${last}`,
  candle: (date, open, high, low, close, up, volume) =>
    `${date}: ${up ? 'up' : 'down'}, open ${open}, high ${high}, low ${low}, close ${close}${volume ? `, volume ${volume}` : ''}`,
}

export interface CandlestickChartProps
  extends Omit<SeriesChartProps, 'series' | 'showLegend' | 'labels'> {
  /** One row per period, with `open`, `high`, `low`, `close` and, for the bars below, `volume`. */
  data: Record<string, unknown>[]
  /** Volume bars along the bottom, from each row's `volume`. Default true when any row has one. */
  showVolume?: boolean
  /** Words to use instead of the English ones. A `LabelsProvider` sets them for the whole app. */
  labels?: Partial<CandlestickChartLabels>
}

type Row = Record<string, unknown>

const KEYS = ['open', 'high', 'low', 'close', 'volume'] as const
// Stable, so the rows keep their identity between renders and the headline can follow them.
const SERIES = KEYS.map((key) => ({ key }))
// Rising candles take the theme's green chart color, falling ones the destructive red.
const config: ChartConfig = {
  up: { color: 'var(--chart-2)' },
  down: { color: 'var(--destructive)' },
}

const isCandle = (row: Row) => KEYS.slice(0, 4).every((k) => typeof row[k] === 'number')
const isUp = (row: Row) => (row.close as number) >= (row.open as number)
const range = (row: Row) => (isCandle(row) ? [row.low, row.high] : null)

// Reports the row under the pointer or the arrow keys, so the headline outside the chart follows it.
function ActiveRow({ onChange }: { onChange: (row: Row | null) => void }) {
  const row = useActiveTooltipDataPoints<Row>()?.[0] ?? null
  React.useEffect(() => onChange(row), [row, onChange])
  return null
}

/**
 * Open, high, low and close per period as candles, green when the price rose and red when it
 * fell, with optional volume bars underneath, on recharts through `ChartContainer`. Recharts has
 * no candlestick, so each candle is a custom shape on a bar from low to high. A headline reads
 * out the hovered candle, or the last one; the chart takes focus and the arrow keys step through.
 */
function CandlestickChart({
  data,
  x,
  showVolume,
  height = 280,
  xFormat,
  yFormat,
  locale,
  showGrid = true,
  empty,
  labels: labelsProp,
  className,
  'aria-label': ariaLabel,
  ...props
}: CandlestickChartProps) {
  const reduced = useReducedMotion()
  const labels = useLabels('candlestick-chart', defaultCandlestickChartLabels, labelsProp)
  // Volume is a count, not a price, so `yFormat` stays off it.
  const lang = useLocale(locale)
  const count = new Intl.NumberFormat(lang, { maximumFractionDigits: 0 })
  const compact = new Intl.NumberFormat(lang, {
    notation: 'compact',
    maximumFractionDigits: 1,
  })
  const chart = useSeriesChart({
    data,
    x,
    series: SERIES,
    xFormat,
    yFormat,
    locale,
  })
  const [active, setActive] = React.useState<Row | null>(null)

  const candles = chart.rows.filter(isCandle)
  if (candles.length === 0) {
    return (
      <ChartEmpty height={height} className={className} {...props}>
        {empty}
      </ChartEmpty>
    )
  }

  const volume = showVolume ?? chart.rows.some((r) => typeof r.volume === 'number')
  const [lo, hi] = seriesExtent(candles, ['low', 'high'])
  const ticks = niceTicks(lo, hi, Math.max(2, Math.floor((height - 40) / 50)))
  const bottom = ticks[0] ?? lo
  const top = ticks[ticks.length - 1] ?? hi
  // With volume, the price range starts higher so the bottom quarter is left for the bars.
  const floor = volume ? bottom - (top - bottom) * 0.5 : bottom
  const maxVolume = Math.max(0, ...chart.rows.map((r) => (r.volume as number | null) ?? 0))

  const format = (row: Row, key: string) =>
    typeof row[key] === 'number' ? chart.formatValue(row[key] as number) : '–'
  const describe = (row: Row) =>
    labels.candle(
      String(row[CHART_X_LABEL]),
      format(row, 'open'),
      format(row, 'high'),
      format(row, 'low'),
      format(row, 'close'),
      isUp(row),
      typeof row.volume === 'number' ? count.format(row.volume) : undefined,
    )

  // The bar spans low to high; open and close are placed along it by the same scale.
  const candle = (shape: BarShapeProps) => {
    const row = shape.payload as Row
    if (!isCandle(row)) return <g />
    const { x: left, y, width, height: span } = shape
    const high = row.high as number
    const low = row.low as number
    const perUnit = high > low ? span / (high - low) : 0
    const at = (v: number) => y + (high - v) * perUnit
    const bodyTop = at(Math.max(row.open as number, row.close as number))
    const bodyHeight = Math.max(1, at(Math.min(row.open as number, row.close as number)) - bodyTop)
    const color = `var(--color-${isUp(row) ? 'up' : 'down'})`
    const mid = left + width / 2
    return (
      // biome-ignore lint/a11y/noInteractiveElementToNoninteractiveRole: an image with a text alternative per candle
      <g role="img" aria-label={describe(row)} data-slot="candlestick-chart-candle">
        <line x1={mid} x2={mid} y1={y} y2={y + span} stroke={color} strokeWidth={1} />
        <rect x={left} y={bodyTop} width={width} height={bodyHeight} rx={1} fill={color} />
      </g>
    )
  }

  const row = active && isCandle(active) ? active : candles[candles.length - 1]
  const stats: { key: string; name: string; value: string }[] = (
    ['open', 'high', 'low', 'close'] as const
  ).map((k) => ({
    key: k,
    name: labels[k],
    value: row ? format(row, k) : '–',
  }))
  if (volume && row && typeof row.volume === 'number') {
    stats.push({ key: 'volume', name: labels.volume, value: compact.format(row.volume) })
  }

  const first = candles[0]
  const last = candles[candles.length - 1]

  return (
    <div
      data-slot="candlestick-chart"
      className={cn('flex w-full min-w-0 flex-col gap-3', className)}
      {...props}
    >
      <div data-slot="candlestick-chart-headline" className="grid gap-0.5">
        <span className="inline-flex items-center gap-1.5 text-muted-foreground text-xs">
          {row && (
            <span
              aria-hidden
              className="size-2.5 shrink-0 rounded-[3px]"
              style={{ background: isUp(row) ? 'var(--chart-2)' : 'var(--destructive)' }}
            />
          )}
          {String(row?.[CHART_X_LABEL] ?? '')}
        </span>
        <dl className="flex flex-wrap gap-x-5 gap-y-1">
          {stats.map((s) => (
            <div key={s.key} className="flex items-baseline gap-1.5">
              <dt className="text-muted-foreground text-xs">{s.name}</dt>
              <dd className="font-semibold text-lg leading-tight tracking-tight tabular-nums">
                {s.value}
              </dd>
            </div>
          ))}
        </dl>
      </div>
      <ChartContainer
        config={config}
        role="figure"
        aria-label={
          ariaLabel ??
          (first && last
            ? labels.summary(
                candles.length,
                String(first[CHART_X_LABEL]),
                String(last[CHART_X_LABEL]),
                format(first, 'open'),
                format(last, 'close'),
              )
            : undefined)
        }
        className="aspect-auto w-full"
        style={{ height }}
      >
        <ComposedChart
          data={chart.rows}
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
            yAxisId="price"
            tickLine={false}
            axisLine={false}
            tickMargin={4}
            width="auto"
            ticks={ticks}
            domain={[floor, top]}
            interval={0}
            tickFormatter={chart.formatAxisY}
          />
          {volume && <YAxis yAxisId="volume" hide domain={[0, Math.max(1, maxVolume) * 4]} />}
          {/* No tooltip body: the headline carries the readout, the cursor still marks the candle. */}
          <ChartTooltip content={() => null} />
          {volume && (
            <Bar
              yAxisId="volume"
              dataKey="volume"
              maxBarSize={16}
              isAnimationActive={!reduced}
              animationDuration={600}
              animationEasing="ease-out"
              shape={(bar: BarShapeProps) => (
                <Rectangle
                  {...bar}
                  fill={`var(--color-${isCandle(bar.payload as Row) && !isUp(bar.payload as Row) ? 'down' : 'up'})`}
                  fillOpacity={0.3}
                />
              )}
            />
          )}
          <Bar
            yAxisId="price"
            dataKey={range}
            maxBarSize={16}
            shape={candle}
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

export { CandlestickChart }
