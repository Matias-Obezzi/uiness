'use client'

import * as React from 'react'
import { Treemap, type TreemapNode } from 'recharts'
import { ChartContainer, ChartEmpty, ChartTooltipContent, seriesColor } from '@/components/ui/chart'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { useLabels, useLocale } from '@/lib/labels'
import { cn } from '@/lib/utils'

export interface TreemapChartDatum {
  /** Name in the cell and the tooltip. */
  label: string
  /** Size of the cell. Ignored when the item has children: it is then the sum of theirs. */
  value?: number
  /** Any CSS color. Top-level items default to `var(--chart-1)` to `var(--chart-5)`; children take their parent's. */
  color?: string
  /** Nested items, drawn inside this one. */
  children?: TreemapChartDatum[]
}

export interface TreemapChartLabels {
  /** Name of the chart. Each top-level item comes as "Name: 40%". */
  summary: (items: string[]) => string
}

export const defaultTreemapChartLabels: TreemapChartLabels = {
  summary: (items) => `Treemap of ${items.join(', ')}`,
}

export interface TreemapChartProps extends Omit<React.ComponentProps<'div'>, 'children'> {
  /** The items, flat or nested. */
  data: TreemapChartDatum[]
  /** Height of the chart in pixels. Default 280. */
  height?: number
  /** Extra Intl.NumberFormat options for values, for currency or units. */
  format?: Intl.NumberFormatOptions
  /** Locale of the formats. Defaults to the browser's. */
  locale?: string
  /** Shown in place of the chart when every value is zero or missing. Default "No data". */
  empty?: React.ReactNode
  /** Words to use instead of the English ones. A `LabelsProvider` sets them for the whole app. */
  labels?: Partial<TreemapChartLabels>
}

type Cell = { label: string; value: number; color: string; group?: string; children?: Cell[] }
type Active = { x: number; y: number; name: string; value: string; color: string; group?: string }

// Resolves every color and sums every parent, so cells and the total agree with what recharts draws.
function toCells(items: TreemapChartDatum[], color?: string, group?: string): Cell[] {
  return items.map((d, i) => {
    const fill = d.color ?? color ?? seriesColor(i)
    const children = d.children?.length ? toCells(d.children, fill, group ?? d.label) : undefined
    const own = Number.isFinite(d.value) ? Math.max(0, d.value ?? 0) : 0
    return {
      label: d.label,
      value: children ? children.reduce((sum, c) => sum + c.value, 0) : own,
      color: fill,
      group,
      children,
    }
  })
}

// Rough width of a character of the cell text, to hide names that would not fit.
const CHAR = 7

/**
 * Parts of a whole as nested rectangles sized by value, on recharts through `ChartContainer`.
 * Names show in the cells big enough to hold them; hovering or focusing a cell shows its value
 * and its share of the total.
 */
function TreemapChart({
  data,
  height = 280,
  format,
  locale: localeProp,
  empty,
  labels: labelsProp,
  className,
  'aria-label': ariaLabel,
  ...props
}: TreemapChartProps) {
  const labels = useLabels('treemap-chart', defaultTreemapChartLabels, labelsProp)
  const locale = useLocale(localeProp)
  const reduced = useReducedMotion()
  const [active, setActive] = React.useState<Active | null>(null)

  const numberFormat = React.useMemo(
    () => new Intl.NumberFormat(locale, { maximumFractionDigits: 2, ...format }),
    [locale, format],
  )
  const percentFormat = React.useMemo(
    () => new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 1 }),
    [locale],
  )
  const cells = React.useMemo(() => toCells(data), [data])
  const total = cells.reduce((sum, c) => sum + c.value, 0)

  if (total === 0) {
    return (
      <ChartEmpty height={height} className={className} {...props}>
        {empty}
      </ChartEmpty>
    )
  }

  const hide = () => setActive(null)

  const content = (node: TreemapNode) => {
    // Only leaves are drawn; nesting shows as cells that share their parent's color.
    if (node.depth === 0 || node.children?.length) return <g />
    const { x, y, width, height: h, name, value } = node
    const cell = node as unknown as Cell
    const amount = numberFormat.format(value)
    const share = percentFormat.format(value / total)
    const show = () =>
      setActive({
        x: x + width / 2,
        y,
        name,
        value: `${amount} · ${share}`,
        color: cell.color,
        group: cell.group,
      })
    const fits = width >= name.length * CHAR + 16
    return (
      // biome-ignore lint/a11y/noInteractiveElementToNoninteractiveRole: an image with a text alternative, focusable because focus is how a keyboard reads a cell
      <g
        tabIndex={0}
        role="img"
        aria-label={`${cell.group ? `${cell.group}, ` : ''}${name}: ${amount}, ${share}`}
        data-slot="treemap-chart-cell"
        onPointerEnter={show}
        onPointerLeave={hide}
        onFocus={show}
        onBlur={hide}
        className="outline-none [&:focus-visible>rect]:stroke-foreground"
      >
        <rect
          x={x}
          y={y}
          width={width}
          height={h}
          rx={4}
          fill={cell.color}
          stroke="var(--background)"
          strokeWidth={2}
        />
        {fits && h >= 32 && (
          <text x={x + 8} y={y + 18} className="fill-background font-medium text-xs">
            {name}
          </text>
        )}
        {fits && h >= 52 && width >= amount.length * CHAR + 16 && (
          <text x={x + 8} y={y + 34} className="fill-background text-xs tabular-nums opacity-80">
            {amount}
          </text>
        )}
      </g>
    )
  }

  return (
    <div data-slot="treemap-chart" className={cn('w-full min-w-0', className)} {...props}>
      <ChartContainer
        config={{}}
        role="figure"
        aria-label={
          ariaLabel ??
          labels.summary(cells.map((c) => `${c.label}: ${percentFormat.format(c.value / total)}`))
        }
        className="relative aspect-auto w-full"
        style={{ height }}
      >
        <Treemap
          data={cells}
          dataKey="value"
          nameKey="label"
          content={content}
          aspectRatio={4 / 3}
          isAnimationActive={!reduced}
          animationDuration={600}
          animationEasing="ease-out"
        />
        {active && (
          // shortcut: the tooltip sits above the cell and is not kept inside the chart; add flipping if it clips.
          <div
            className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full pb-1.5"
            style={{ left: active.x, top: active.y }}
          >
            <ChartTooltipContent
              active
              label={active.group}
              hideLabel={!active.group}
              color={active.color}
              payload={[
                { name: active.name, value: active.value, dataKey: 'value', graphicalItemId: '' },
              ]}
            />
          </div>
        )}
      </ChartContainer>
    </div>
  )
}

export { TreemapChart }
