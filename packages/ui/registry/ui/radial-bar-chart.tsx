'use client'

import * as React from 'react'
import {
  PolarAngleAxis,
  RadialBar,
  type RadialBarSectorProps,
  RadialBarChart as RechartsRadialBarChart,
  Sector,
} from 'recharts'
import {
  type ChartConfig,
  ChartContainer,
  ChartEmpty,
  ChartTooltip,
  ChartTooltipContent,
  seriesColor,
} from '@/components/ui/chart'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { useLabels, useLocale } from '@/lib/labels'
import { cn } from '@/lib/utils'

export interface RadialBarChartDatum {
  /** Stable identity of the ring. Becomes `--color-<key>`, so keep it to letters, digits, `-` and `_`. */
  key: string
  /** Name along the ring and in the legend. Defaults to the key. Keep it short: it fits in a quarter turn. */
  label?: string
  /** Length of the ring, out of `max`. */
  value: number
  /** Any CSS color. Defaults to `var(--chart-1)` to `var(--chart-5)`, in order. */
  color?: string
}

export interface RadialBarChartLabels {
  /** Name of the chart. Each ring comes as "Name: 40", with its value formatted. */
  summary: (rings: string[]) => string
}

export const defaultRadialBarChartLabels: RadialBarChartLabels = {
  summary: (rings) => `Radial bar chart, ${rings.join(', ')}`,
}

export interface RadialBarChartProps extends Omit<React.ComponentProps<'div'>, 'children'> {
  /** The rings, from the outside in. */
  data: RadialBarChartDatum[]
  /** Value of a full ring, three quarters of a turn. Defaults to the largest value. */
  max?: number
  /** Diameter of the chart in pixels. Default 240. */
  size?: number
  /** Extra Intl.NumberFormat options for values, for currency or units. */
  format?: Intl.NumberFormatOptions
  /** Locale of the formats. Defaults to the browser's. */
  locale?: string
  /** Legend next to the rings, where a click hides or shows a ring. Default true. */
  showLegend?: boolean
  /** Shown in place of the chart when every value is zero or missing. Default "No data". */
  empty?: React.ReactNode
  /** Words to use instead of the English ones. A `LabelsProvider` sets them for the whole app. */
  labels?: Partial<RadialBarChartLabels>
}

/**
 * Values as concentric rings that sweep clockwise from the top, on recharts through
 * `ChartContainer`. Each name runs along its ring in the open quarter, ending where the ring
 * starts. Hovering a ring or its legend entry dims the others; the legend hides and shows rings.
 */
function RadialBarChart({
  data,
  max: maxProp,
  size = 240,
  format,
  locale: localeProp,
  showLegend = true,
  empty,
  labels: labelsProp,
  className,
  'aria-label': ariaLabel,
  ...props
}: RadialBarChartProps) {
  const labels = useLabels('radial-bar-chart', defaultRadialBarChartLabels, labelsProp)
  const locale = useLocale(localeProp)
  const reduced = useReducedMotion()
  const id = React.useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const [hidden, setHidden] = React.useState<ReadonlySet<string>>(() => new Set())
  const [active, setActive] = React.useState<string | null>(null)

  const config = React.useMemo<ChartConfig>(
    () =>
      Object.fromEntries(
        data.map((d, i) => [d.key, { label: d.label ?? d.key, color: d.color ?? seriesColor(i) }]),
      ),
    [data],
  )
  const numberFormat = React.useMemo(
    () => new Intl.NumberFormat(locale, { maximumFractionDigits: 2, ...format }),
    [locale, format],
  )
  const valid = React.useMemo(
    () => data.map((d) => ({ ...d, value: Number.isFinite(d.value) ? Math.max(0, d.value) : 0 })),
    [data],
  )
  // Recharts draws the first row innermost; reversed, the first ring given is the outer one.
  const rows = React.useMemo(
    () =>
      valid
        .filter((d) => !hidden.has(d.key))
        .map((d) => ({ key: d.key, value: d.value, fill: `var(--color-${d.key})` }))
        .reverse(),
    [valid, hidden],
  )
  const max = maxProp ?? Math.max(0, ...valid.map((d) => d.value))

  const toggle = (key: string) =>
    setHidden((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      // Hiding the last visible ring would leave an empty chart.
      else if (valid.filter((d) => !prev.has(d.key)).length > 1) next.add(key)
      return next
    })

  if (max <= 0 || valid.every((d) => d.value === 0)) {
    return (
      <ChartEmpty height={size} className={className} {...props}>
        {empty}
      </ChartEmpty>
    )
  }

  const shape = (props: RadialBarSectorProps) => {
    // Recharts hands the React key in with the props; it cannot be spread into JSX.
    const { key: _, ...sector } = props as RadialBarSectorProps & { key?: React.Key }
    const key = (sector.payload as { key?: string } | undefined)?.key ?? ''
    const { cx = 0, cy = 0, innerRadius = 0, outerRadius = 0 } = sector
    const r = (innerRadius + outerRadius) / 2
    // The name's path runs over the open quarter, from nine o'clock to just before twelve.
    const end = Math.PI / 2 + 6 / Math.max(r, 1)
    const path = `M${cx - r},${cy} A${r},${r} 0 0 1 ${cx + r * Math.cos(end)},${cy - r * Math.sin(end)}`
    return (
      <g
        opacity={active && active !== key ? 0.35 : 1}
        className="transition-opacity duration-(--duration-fast,150ms)"
      >
        <Sector {...sector} fill={`var(--color-${key})`} />
        <path id={`${id}-${key}`} d={path} fill="none" />
        <text
          dominantBaseline="central"
          className="fill-muted-foreground text-xs"
          data-slot="radial-bar-chart-label"
        >
          <textPath href={`#${id}-${key}`} startOffset="100%" textAnchor="end">
            {config[key]?.label}
          </textPath>
        </text>
      </g>
    )
  }

  return (
    <div
      data-slot="radial-bar-chart"
      className={cn('flex flex-wrap items-center justify-center gap-x-8 gap-y-5', className)}
      {...props}
    >
      <div className="shrink-0" style={{ width: size, height: size }}>
        <ChartContainer
          config={config}
          role="figure"
          aria-label={
            ariaLabel ??
            labels.summary(
              valid
                .filter((d) => !hidden.has(d.key))
                .map((d) => `${config[d.key]?.label}: ${numberFormat.format(d.value)}`),
            )
          }
          className="aspect-square size-full"
          initialDimension={{ width: size, height: size }}
        >
          <RechartsRadialBarChart
            data={rows}
            accessibilityLayer
            innerRadius="30%"
            outerRadius="100%"
            startAngle={90}
            endAngle={-180}
            barCategoryGap="15%"
            margin={{ top: 0, right: 0, bottom: 0, left: 0 }}
          >
            <PolarAngleAxis type="number" domain={[0, max]} tick={false} axisLine={false} />
            <ChartTooltip
              cursor={false}
              content={
                <ChartTooltipContent
                  hideLabel
                  nameKey="key"
                  valueFormatter={(v) =>
                    typeof v === 'number' ? numberFormat.format(v) : String(v)
                  }
                />
              }
            />
            <RadialBar
              dataKey="value"
              background
              cornerRadius={999}
              shape={shape}
              isAnimationActive={!reduced}
              animationDuration={700}
              animationEasing="ease-out"
              onMouseEnter={(_, index) => setActive(rows[index]?.key ?? null)}
              onMouseLeave={() => setActive(null)}
            />
          </RechartsRadialBarChart>
        </ChartContainer>
      </div>

      {showLegend && (
        <ul data-slot="radial-bar-chart-legend" className="grid min-w-40 gap-0.5 text-sm">
          {valid.map((d) => {
            const off = hidden.has(d.key)
            return (
              <li key={d.key}>
                <button
                  type="button"
                  aria-pressed={!off}
                  onClick={() => toggle(d.key)}
                  onPointerEnter={() => !off && setActive(d.key)}
                  onPointerLeave={() => setActive(null)}
                  onFocus={() => !off && setActive(d.key)}
                  onBlur={() => setActive(null)}
                  className={cn(
                    'relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))] flex w-full items-center gap-2 rounded-md px-2 py-1 text-left outline-none transition-[opacity,background-color] duration-(--duration-fast,150ms) hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50',
                    off && 'opacity-50',
                  )}
                >
                  <span
                    aria-hidden
                    className="size-2.5 shrink-0 rounded-full"
                    style={{ background: off ? 'var(--muted-foreground)' : config[d.key]?.color }}
                  />
                  <span className="flex-1 truncate text-muted-foreground">
                    {config[d.key]?.label}
                  </span>
                  <span className="font-medium tabular-nums">{numberFormat.format(d.value)}</span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

export { RadialBarChart }
