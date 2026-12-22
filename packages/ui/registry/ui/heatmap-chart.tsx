'use client'

import * as React from 'react'
import { ChartEmpty, toChartNumber } from '@/components/ui/chart'
import { useLabels, useLocale } from '@/lib/labels'
import { cn } from '@/lib/utils'

export interface HeatmapChartLabels {
  /** Caption of the headline when no cell is hovered: it then shows the highest cell. */
  highest: string
  /** Value of a cell with no number. */
  none: string
  /** Name of the grid. The lowest and highest values come formatted. */
  summary: (rows: number, columns: number, min: string, max: string) => string
  /** Text alternative of a cell. The value comes formatted. */
  cell: (value: string, row: string, column: string) => string
}

export const defaultHeatmapChartLabels: HeatmapChartLabels = {
  highest: 'Highest',
  none: 'No data',
  summary: (rows, columns, min, max) =>
    `Heatmap of ${rows} ${rows === 1 ? 'row' : 'rows'} by ${columns} ${columns === 1 ? 'column' : 'columns'}, from ${min} to ${max}`,
  cell: (value, row, column) => `${row}, ${column}: ${value}`,
}

export interface HeatmapChartColumn {
  /** Key of the value in each row. */
  key: string
  /** Name over the column and in the readout. Defaults to the key. */
  label?: string
}

export interface HeatmapChartProps extends Omit<React.ComponentProps<'div'>, 'children' | 'color'> {
  /** One row of the matrix per item. */
  data: Record<string, unknown>[]
  /** Key of the row's name in each item. */
  x: string
  /** The columns, in order, and the key of each one's value in a row. */
  columns: HeatmapChartColumn[]
  /**
   * Turns the scale diverging: values below it shade towards `lowColor`, above it towards
   * `color`, and the midpoint itself stays neutral. Leave it out for one sequential hue.
   */
  midpoint?: number
  /** Color of the highest values. Default `var(--chart-2)`. */
  color?: string
  /** Color of the values below `midpoint`. Default `var(--chart-1)`. */
  lowColor?: string
  /** Print each value in its cell, where it fits. Default false. */
  showValues?: boolean
  /** Extra Intl.NumberFormat options for values, for currency or units. */
  format?: Intl.NumberFormatOptions
  /** Locale of the formats. Defaults to the browser's. */
  locale?: string
  /** Shown in place of the chart when no cell has a number. Default "No data". */
  empty?: React.ReactNode
  /** Words to use instead of the English ones. A `LabelsProvider` sets them for the whole app. */
  labels?: Partial<HeatmapChartLabels>
}

/**
 * Where a value sits on the scale: 0 to 1 from `min` to `max`, or -1 to 1 around `midpoint`.
 * Around a midpoint both sides share the larger distance, so equal gaps get equal shades.
 */
export function heatmapPosition(value: number, min: number, max: number, midpoint?: number) {
  if (midpoint === undefined) return max > min ? (value - min) / (max - min) : 1
  const span = Math.max(max - midpoint, midpoint - min)
  return span > 0 ? Math.max(-1, Math.min(1, (value - midpoint) / span)) : 0
}

// The neutral end of the scale: the muted surface a step towards the text, legible on white and black.
const EMPTY = 'color-mix(in oklab, var(--foreground) 7%, var(--muted))'
// Rough width of a character of the cell text, to hide what would not fit.
const CHAR = 7

type Cell = { row: number; col: number }

/**
 * A matrix of rows and columns, each cell shaded by its value on a sequential scale, or a
 * diverging one around a `midpoint`. A headline reads out the hovered or focused cell, or the
 * highest one; the grid takes focus and the arrow keys move across cells.
 */
function HeatmapChart({
  data,
  x,
  columns,
  midpoint,
  color = 'var(--chart-2)',
  lowColor = 'var(--chart-1)',
  showValues = false,
  format,
  locale: localeProp,
  empty,
  labels: labelsProp,
  className,
  'aria-label': ariaLabel,
  ...props
}: HeatmapChartProps) {
  const labels = useLabels('heatmap-chart', defaultHeatmapChartLabels, labelsProp)
  const locale = useLocale(localeProp)
  const cells = React.useRef(new Map<string, HTMLTableCellElement>())
  const firstCell = React.useRef<HTMLTableCellElement>(null)
  const [cellWidth, setCellWidth] = React.useState(0)
  const [focus, setFocus] = React.useState<Cell>({ row: 0, col: 0 })
  const [active, setActive] = React.useState<Cell | null>(null)

  const numberFormat = React.useMemo(
    () => new Intl.NumberFormat(locale, { maximumFractionDigits: 2, ...format }),
    [locale, format],
  )
  const matrix = React.useMemo(
    () => data.map((row) => columns.map((c) => toChartNumber(row[c.key]))),
    [data, columns],
  )
  const numbers = matrix.flat().filter((v) => v !== null)
  const isEmpty = numbers.length === 0

  // Cell width decides which values and column names fit; it follows the container.
  // biome-ignore lint/correctness/useExhaustiveDependencies: the first cell only exists once there is data
  React.useLayoutEffect(() => {
    const el = firstCell.current
    if (!el) return
    const measure = () => setCellWidth(el.getBoundingClientRect().width)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [isEmpty])

  if (isEmpty) {
    return (
      <ChartEmpty height={240} className={className} {...props}>
        {empty}
      </ChartEmpty>
    )
  }

  const min = Math.min(...numbers)
  const max = Math.max(...numbers)
  const rowName = (r: number) => String(data[r]?.[x] ?? '')
  const colName = (c: number) => columns[c]?.label ?? columns[c]?.key ?? ''
  const fill = (t: number) =>
    midpoint === undefined
      ? // A sliver of color at the low end keeps the lowest value apart from an empty cell.
        `color-mix(in oklab, ${color} ${Math.round(10 + t * 90)}%, ${EMPTY})`
      : `color-mix(in oklab, ${t < 0 ? lowColor : color} ${Math.round(Math.abs(t) * 100)}%, ${EMPTY})`
  const at = (v: number) => heatmapPosition(v, min, max, midpoint)
  const describe = (r: number, c: number) => {
    const v = matrix[r]?.[c]
    return labels.cell(v == null ? labels.none : numberFormat.format(v), rowName(r), colName(c))
  }

  const topRow = matrix.findIndex((row) => row.includes(max))
  const shown = active ?? { row: topRow, col: matrix[topRow]?.indexOf(max) ?? 0 }
  const shownValue = matrix[shown.row]?.[shown.col]

  const rows = matrix.length
  const cols = columns.length
  const moveTo = (row: number, col: number) => {
    const next = {
      row: Math.max(0, Math.min(rows - 1, row)),
      col: Math.max(0, Math.min(cols - 1, col)),
    }
    setFocus(next)
    cells.current.get(`${next.row}-${next.col}`)?.focus()
  }
  const onKeyDown = (e: React.KeyboardEvent, row: number, col: number) => {
    const ctrl = e.ctrlKey || e.metaKey
    const moves: Record<string, () => [number, number]> = {
      ArrowRight: () => [row, col + 1],
      ArrowLeft: () => [row, col - 1],
      ArrowDown: () => [row + 1, col],
      ArrowUp: () => [row - 1, col],
      Home: () => [ctrl ? 0 : row, 0],
      End: () => [ctrl ? rows - 1 : row, cols - 1],
    }
    const move = moves[e.key]
    if (!move) return
    e.preventDefault()
    moveTo(...move())
  }

  // Crowded column names show every few columns; screen readers still get all of them.
  const longest = Math.max(...columns.map((_, c) => colName(c).length))
  const every = cellWidth ? Math.max(1, Math.ceil((longest * CHAR + 4) / cellWidth)) : 1
  // Row names get the room of the longest one, up to 14 characters, plus the gap before the cells.
  const rowLabelWidth = `calc(${Math.min(14, Math.max(...data.map((_, r) => rowName(r).length)))}ch + 1rem)`
  const span = midpoint === undefined ? 0 : Math.max(max - midpoint, midpoint - min)
  const [legendLow, legendHigh]: [number, number] =
    midpoint === undefined ? [min, max] : [midpoint - span, midpoint + span]

  return (
    <div
      data-slot="heatmap-chart"
      className={cn('flex w-full min-w-0 flex-col gap-3', className)}
      {...props}
    >
      <div data-slot="heatmap-chart-headline" className="grid gap-0.5">
        <span className="text-muted-foreground text-xs">
          {active ? '' : `${labels.highest} · `}
          {rowName(shown.row)} · {colName(shown.col)}
        </span>
        <span className="font-semibold text-2xl leading-tight tracking-tight tabular-nums">
          {shownValue == null ? '–' : numberFormat.format(shownValue)}
        </span>
      </div>
      <div className="overflow-x-auto" onPointerLeave={() => setActive(null)}>
        <table
          // biome-ignore lint/a11y/noNoninteractiveElementToInteractiveRole: the ARIA grid pattern on a table, like the activity heatmap
          role="grid"
          aria-label={
            ariaLabel ??
            labels.summary(rows, cols, numberFormat.format(min), numberFormat.format(max))
          }
          className="w-full table-fixed border-separate text-xs"
          style={{ borderSpacing: 2, minWidth: `calc(${rowLabelWidth} + ${cols * 18}px)` }}
        >
          <colgroup>
            <col style={{ width: rowLabelWidth }} />
            <col span={cols} />
          </colgroup>
          <thead>
            <tr>
              <td />
              {columns.map((column, c) => (
                <th
                  key={column.key}
                  scope="col"
                  className="truncate px-0.5 pb-1 text-center font-normal text-muted-foreground"
                >
                  <span aria-hidden>{c % every === 0 ? colName(c) : ''}</span>
                  <span className="sr-only">{colName(c)}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {matrix.map((row, r) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: rows are positional, names may repeat
              <tr key={r}>
                <th
                  scope="row"
                  className="truncate pr-2 text-right font-normal text-muted-foreground"
                >
                  {rowName(r)}
                </th>
                {row.map((v, c) => {
                  const t = v === null ? null : at(v)
                  const text = v === null ? '' : numberFormat.format(v)
                  return (
                    <td
                      key={columns[c]?.key}
                      ref={(el) => {
                        if (r === 0 && c === 0) firstCell.current = el
                        if (el) cells.current.set(`${r}-${c}`, el)
                        else cells.current.delete(`${r}-${c}`)
                      }}
                      aria-label={describe(r, c)}
                      tabIndex={focus.row === r && focus.col === c ? 0 : -1}
                      data-slot="heatmap-chart-cell"
                      className="group p-0 outline-none"
                      onPointerEnter={() => setActive({ row: r, col: c })}
                      onFocus={() => {
                        setFocus({ row: r, col: c })
                        setActive({ row: r, col: c })
                      }}
                      onBlur={() => setActive(null)}
                      onKeyDown={(e) => onKeyDown(e, r, c)}
                    >
                      <div
                        aria-hidden
                        className={cn(
                          'flex h-8 items-center justify-center overflow-hidden rounded-[3px] tabular-nums transition-shadow group-hover:ring-1 group-hover:ring-foreground/40 group-focus-visible:ring-2 group-focus-visible:ring-ring',
                          t !== null && Math.abs(t) > 0.55 ? 'text-background' : 'text-foreground',
                          t === null && 'border border-dashed',
                        )}
                        style={
                          t === null
                            ? undefined
                            : {
                                background: fill(t),
                                // White or black by the cell's own lightness; browsers without relative colors keep the class.
                                color: `oklch(from ${fill(t)} clamp(0, (0.65 - l) * 1000, 1) 0 0)`,
                              }
                        }
                      >
                        {showValues && (!cellWidth || text.length * CHAR + 8 <= cellWidth)
                          ? text
                          : null}
                      </div>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div
        aria-hidden
        data-slot="heatmap-chart-legend"
        className="flex items-center justify-end gap-2 text-muted-foreground text-xs tabular-nums"
      >
        <span>{numberFormat.format(legendLow)}</span>
        <span className="relative flex w-40 flex-col items-center">
          <span
            className="h-2.5 w-full rounded-full"
            style={{
              background: `linear-gradient(to right, ${(midpoint === undefined ? [0, 1] : [-1, 0, 1]).map(fill).join(', ')})`,
            }}
          />
          {midpoint !== undefined && (
            <span className="absolute top-full mt-0.5">{numberFormat.format(midpoint)}</span>
          )}
        </span>
        <span>{numberFormat.format(legendHigh)}</span>
      </div>
    </div>
  )
}

export { HeatmapChart }
