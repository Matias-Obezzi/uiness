'use client'

import { TriangleAlertIcon } from 'lucide-react'
import * as React from 'react'
import { useLabels, useLocale } from '@/lib/labels'
import { cn } from '@/lib/utils'

export interface ContextSegment {
  /** What takes the room: the system prompt, tools, the conversation, files, memory. */
  label: string
  /** Ignored when it has children: it is then the sum of theirs. */
  tokens?: number
  /** Any CSS color. Top-level segments run through the chart colors; children take their parent's. */
  color?: string
  /** Its parts, drawn inside it, such as each file under Files. */
  children?: ContextSegment[]
}

export interface ContextMapLabels {
  /** Names the map. */
  title: string
  /** The header: used of the limit. */
  usage: (used: string, limit: string) => string
  /** The empty room left in the window. */
  free: string
  tokens: (amount: string) => string
  /** Read out with a segment past `warnAt`. */
  large: string
  /** The headers of the table under the map. */
  columns: { segment: string; tokens: string; share: string }
}

export const defaultContextMapLabels: ContextMapLabels = {
  title: 'Context window',
  usage: (used, limit) => `${used} of ${limit} tokens`,
  free: 'Free',
  tokens: (amount) => `${amount} tokens`,
  large: 'Large share',
  columns: { segment: 'Segment', tokens: 'Tokens', share: 'Share' },
}

export interface ContextMapProps extends Omit<React.ComponentProps<'section'>, 'children'> {
  /** What fills the window, flat or nested. */
  segments: ContextSegment[]
  /** The model's context window, in tokens. */
  limit: number
  /** Share of the limit from which a top-level segment, and everything in it, is flagged. Default 0.25. */
  warnAt?: number
  /** Height of the map in pixels. Default 240. */
  height?: number
  /** Locale of the numbers. Defaults to the browser's. */
  locale?: string
  /** Words to use instead of the English ones. A `LabelsProvider` sets them for the whole app. */
  labels?: Partial<ContextMapLabels>
}

export interface Rect {
  x: number
  y: number
  w: number
  h: number
}

/**
 * Squarified treemap (Bruls, Huizing and van Wijk): fills `rect` with one rectangle per value,
 * each sized by its value and kept as close to square as it can. Returned in the input order.
 */
export function squarify(values: number[], rect: Rect): Rect[] {
  const out: Rect[] = values.map(() => ({ x: rect.x, y: rect.y, w: 0, h: 0 }))
  const total = values.reduce((sum, v) => sum + Math.max(0, v), 0)
  if (total <= 0 || rect.w <= 0 || rect.h <= 0) return out
  const scale = (rect.w * rect.h) / total
  const area = (i: number) => Math.max(0, values[i] ?? 0) * scale
  let { x, y, w, h } = rect

  // How far from square the worst rectangle of a row laid along `side` would be.
  const worst = (row: number[], side: number) => {
    const areas = row.map(area)
    const s = areas.reduce((a, b) => a + b, 0)
    return Math.max(
      (side * side * Math.max(...areas)) / (s * s),
      (s * s) / (side * side * Math.min(...areas)),
    )
  }
  const place = (row: number[]) => {
    const s = row.reduce((sum, i) => sum + area(i), 0)
    if (w >= h) {
      const width = s / h
      let at = y
      for (const i of row) {
        out[i] = { x, y: at, w: width, h: area(i) / width }
        at += area(i) / width
      }
      x += width
      w = Math.max(0, w - width)
    } else {
      const height = s / w
      let at = x
      for (const i of row) {
        out[i] = { x: at, y, w: area(i) / height, h: height }
        at += area(i) / height
      }
      y += height
      h = Math.max(0, h - height)
    }
  }

  const order = values
    .map((_, i) => i)
    .filter((i) => area(i) > 0)
    .sort((a, b) => area(b) - area(a))
  let row: number[] = []
  for (const i of order) {
    const side = Math.min(w, h)
    if (row.length === 0 || worst([...row, i], side) <= worst(row, side)) row.push(i)
    else {
      place(row)
      row = [i]
    }
  }
  if (row.length) place(row)
  return out
}

const palette = [
  'var(--chart-1)',
  'var(--chart-2)',
  'var(--chart-3)',
  'var(--chart-4)',
  'var(--chart-5)',
]

interface Cell {
  key: string
  name: string
  /** The top-level segment it belongs to, for a nested one. */
  group?: string
  tokens: number
  color: string
  warn: boolean
  depth: number
  rect?: Rect
}

const sumOf = (s: ContextSegment): number =>
  s.children?.length
    ? s.children.reduce((sum, c) => sum + sumOf(c), 0)
    : Number.isFinite(s.tokens)
      ? Math.max(0, s.tokens ?? 0)
      : 0

// Rough width of a character of the cell text, to hide names that would not fit.
const CHAR = 7

/**
 * What fills a model's context window, as a treemap: every segment sized by its tokens, the free
 * room left as an empty region, and segments past `warnAt` hatched. Hovering or focusing a cell
 * reads out its tokens and share, and a table under the map lists the same.
 */
function ContextMap({
  segments,
  limit,
  warnAt = 0.25,
  height = 240,
  locale: localeProp,
  labels: labelsProp,
  className,
  ...props
}: ContextMapProps) {
  const labels = useLabels('context-map', defaultContextMapLabels, labelsProp)
  const locale = useLocale(localeProp)
  const ref = React.useRef<HTMLElement>(null)
  // The layout needs the real aspect ratio; until measured it assumes a common width.
  const [width, setWidth] = React.useState(480)
  React.useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const measure = () => {
      const w = el.getBoundingClientRect().width
      if (w > 0) setWidth(w)
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  const [active, setActive] = React.useState<string | null>(null)

  const compact = React.useMemo(
    () => new Intl.NumberFormat(locale, { notation: 'compact' }),
    [locale],
  )
  const percent = React.useMemo(
    () => new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 1 }),
    [locale],
  )

  const used = segments.reduce((sum, s) => sum + sumOf(s), 0)
  const room = Math.max(limit, used, 1)
  const free = Math.max(0, limit - used)

  // Rows in table order; leaves get a rectangle on the map.
  const rows: Cell[] = []
  const leaves: Cell[] = []
  const whole: Rect = { x: 0, y: 0, w: width, h: height }
  // Filled room first and free room after, split along the longer side.
  const wide = width >= height
  const usedRect: Rect = wide
    ? { ...whole, w: (width * used) / room }
    : { ...whole, h: (height * used) / room }
  const freeRect: Rect = wide
    ? { x: usedRect.w, y: 0, w: width - usedRect.w, h: height }
    : { x: 0, y: usedRect.h, w: width, h: height - usedRect.h }

  const walk = (
    items: ContextSegment[],
    rect: Rect,
    depth: number,
    parent?: { name: string; color: string; warn: boolean },
    prefix = '',
  ) => {
    const rects = squarify(items.map(sumOf), rect)
    items.forEach((s, i) => {
      const tokens = sumOf(s)
      const color = s.color ?? parent?.color ?? palette[i % palette.length] ?? palette[0]
      const warn = parent ? parent.warn : limit > 0 && tokens / limit >= warnAt
      const cell: Cell = {
        key: `${prefix}${i}`,
        name: s.label,
        group: parent?.name,
        tokens,
        color: color as string,
        warn,
        depth,
      }
      rows.push(cell)
      if (s.children?.length) {
        walk(
          s.children,
          rects[i] as Rect,
          depth + 1,
          { name: s.label, color: cell.color, warn },
          `${cell.key}-`,
        )
      } else if (tokens > 0) {
        cell.rect = rects[i]
        leaves.push(cell)
      }
    })
  }
  walk(segments, usedRect, 0)
  const freeCell: Cell = {
    key: 'free',
    name: labels.free,
    tokens: free,
    color: 'transparent',
    warn: false,
    depth: 0,
    rect: freeRect,
  }

  const share = (tokens: number) => percent.format(limit > 0 ? tokens / limit : 0)
  const describe = (c: Cell) =>
    `${c.group ? `${c.group}, ` : ''}${c.name}: ${labels.tokens(compact.format(c.tokens))}, ${share(c.tokens)}${c.warn ? `, ${labels.large}` : ''}`
  const shown = [...leaves, freeCell].find((c) => c.key === active)

  return (
    <section
      data-slot="context-map"
      className={cn('flex min-w-0 flex-col gap-2 text-sm', className)}
      {...props}
    >
      <div className="flex items-baseline justify-between gap-2">
        <p className="font-medium tabular-nums">
          {labels.usage(compact.format(used), compact.format(limit))}
        </p>
        <p
          className={cn(
            'text-muted-foreground tabular-nums',
            used > limit && 'font-medium text-destructive',
          )}
        >
          {share(used)}
        </p>
      </div>
      <figure
        ref={ref}
        aria-label={labels.title}
        data-slot="context-map-map"
        className="relative w-full"
        style={{ height }}
      >
        {[...leaves, ...(free > 0 ? [freeCell] : [])].map((c) => {
          const r = c.rect as Rect
          const fits = r.w >= c.name.length * CHAR + 16 && r.h >= 26
          const amount = compact.format(c.tokens)
          const isFree = c.key === 'free'
          return (
            <div
              key={c.key}
              role="img"
              // biome-ignore lint/a11y/noNoninteractiveTabindex: an image with a text alternative, focusable because focus is how a keyboard reads a cell
              tabIndex={0}
              aria-label={describe(c)}
              data-slot="context-map-cell"
              data-warn={c.warn || undefined}
              data-free={isFree || undefined}
              onPointerEnter={() => setActive(c.key)}
              onPointerLeave={() => setActive(null)}
              onFocus={() => setActive(c.key)}
              onBlur={() => setActive(null)}
              className={cn(
                'absolute overflow-hidden rounded-md border-2 border-background p-1 outline-none focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-foreground',
                isFree &&
                  'border-[1.5px] border-muted-foreground/40 border-dashed bg-muted/30 bg-clip-padding',
              )}
              style={{
                left: `${(r.x / width) * 100}%`,
                top: `${(r.y / height) * 100}%`,
                width: `${(r.w / width) * 100}%`,
                height: `${(r.h / height) * 100}%`,
                background: isFree ? undefined : c.color,
              }}
            >
              {c.warn && (
                <span
                  aria-hidden="true"
                  className="absolute inset-0 bg-[repeating-linear-gradient(135deg,color-mix(in_oklab,var(--destructive)_55%,transparent)_0_3px,transparent_3px_8px)]"
                />
              )}
              {fits && (
                <span
                  aria-hidden="true"
                  className={cn(
                    'relative inline-flex max-w-full flex-col rounded px-1 py-0.5 text-xs leading-tight',
                    isFree ? 'text-muted-foreground' : 'bg-background/85 text-foreground',
                  )}
                >
                  <span className="flex items-center gap-1 truncate font-medium">
                    {c.warn && <TriangleAlertIcon className="size-3 shrink-0 text-destructive" />}
                    {c.name}
                  </span>
                  {r.h >= 48 && r.w >= amount.length * CHAR + 16 && (
                    <span className="tabular-nums opacity-80">{amount}</span>
                  )}
                </span>
              )}
            </div>
          )
        })}
      </figure>
      {/* What the hovered or focused cell holds; cells read the same out by their own name. */}
      <p aria-hidden="true" className="min-h-4 truncate text-muted-foreground text-xs tabular-nums">
        {shown && describe(shown)}
      </p>
      <table data-slot="context-map-table" className="w-full text-xs">
        <thead className="sr-only">
          <tr>
            <th scope="col">{labels.columns.segment}</th>
            <th scope="col">{labels.columns.tokens}</th>
            <th scope="col">{labels.columns.share}</th>
          </tr>
        </thead>
        <tbody>
          {[...rows, freeCell].map((c) => (
            <tr key={c.key} className={cn(c.depth > 0 && 'text-muted-foreground')}>
              <th scope="row" className="py-0.5 text-start font-normal">
                <span
                  className="flex min-w-0 items-center gap-2"
                  style={{ paddingInlineStart: c.depth * 16 }}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      'size-2.5 shrink-0 rounded-sm',
                      c.key === 'free' && 'border border-muted-foreground/40 border-dashed',
                    )}
                    style={{ background: c.color }}
                  />
                  <span className="min-w-0 truncate">{c.name}</span>
                  {c.warn && c.depth === 0 && (
                    <>
                      <TriangleAlertIcon
                        aria-hidden="true"
                        className="size-3 shrink-0 text-destructive"
                      />
                      <span className="sr-only">, {labels.large}</span>
                    </>
                  )}
                </span>
              </th>
              <td className="py-0.5 ps-2 text-end tabular-nums">{compact.format(c.tokens)}</td>
              <td className="w-14 py-0.5 ps-2 text-end text-muted-foreground tabular-nums">
                {share(c.tokens)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}

export { ContextMap }
