'use client'

import { LoaderCircleIcon } from 'lucide-react'
import * as React from 'react'
import { useLabels } from '@/lib/labels'
import { cn } from '@/lib/utils'

/* -------------------------------------------------------------------------------------------------
 * Range math. Plain functions, so the part that decides what to draw is easy to test.
 * -----------------------------------------------------------------------------------------------*/

/** Where `scrollToIndex` puts the row: at the top, the middle, the bottom, or the least scroll that shows it. */
export type ScrollAlign = 'auto' | 'start' | 'center' | 'end'

/**
 * The top of every row, plus the bottom of the last one at the end, so row `i` spans
 * `offsets[i]` to `offsets[i + 1]`. Rows not measured yet count as `itemSize`.
 */
export function getOffsets(
  count: number,
  itemSize: number,
  measured: ReadonlyMap<number, number> = new Map(),
): number[] {
  const offsets = [0]
  let sum = 0
  for (let i = 0; i < count; i++) {
    sum += measured.get(i) ?? itemSize
    offsets.push(sum)
  }
  return offsets
}

/**
 * The rows to draw, as `[first, end)`: the ones inside the viewport plus `overscan` more on
 * each side, so a fast scroll does not show blank space before React catches up.
 */
export function getRange(
  offsets: readonly number[],
  scrollTop: number,
  height: number,
  overscan: number,
): [number, number] {
  const count = offsets.length - 1
  if (count <= 0) return [0, 0]
  // Binary search for the last row that starts at or above the top edge.
  let lo = 0
  let hi = count - 1
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1
    if ((offsets[mid] ?? 0) <= scrollTop) lo = mid
    else hi = mid - 1
  }
  let end = lo + 1
  while (end < count && (offsets[end] ?? 0) < scrollTop + height) end++
  return [Math.max(0, lo - overscan), Math.min(count, end + overscan)]
}

/** The `scrollTop` that shows row `index` with `align`, from the current scroll and viewport height. */
export function getScrollTop(
  offsets: readonly number[],
  index: number,
  align: ScrollAlign,
  scrollTop: number,
  height: number,
): number {
  const start = offsets[index] ?? 0
  const end = offsets[index + 1] ?? start
  if (align === 'start') return start
  if (align === 'end') return end - height
  if (align === 'center') return start - (height - (end - start)) / 2
  if (start < scrollTop) return start
  if (end > scrollTop + height) return end - height
  return scrollTop
}

/* -------------------------------------------------------------------------------------------------
 * useVirtualizer
 * -----------------------------------------------------------------------------------------------*/

export interface VirtualItem {
  index: number
  /** Distance from the top of the list, for `translateY`. */
  start: number
  size: number
}

export interface VirtualizerOptions {
  count: number
  /** Height of a row in pixels, or the first guess for rows you measure with `measureRef`. */
  itemSize: number
  /** Rows drawn past each edge of the viewport. Default 5. */
  overscan?: number
  /** A row to draw even when it is scrolled away, like the focused one, so focus is not lost. */
  keepMounted?: number
}

/**
 * Works out which rows of a long list are on screen. Put `scrollRef` on the element that
 * scrolls, give it a child `totalSize` tall, and draw `items` absolutely positioned at their
 * `start`. Rows with a height of their own take `measureRef` and a `data-index`.
 */
function useVirtualizer({ count, itemSize, overscan = 5, keepMounted }: VirtualizerOptions) {
  const [view, setView] = React.useState({ top: 0, height: 0 })
  const [measured, setMeasured] = React.useState<ReadonlyMap<number, number>>(() => new Map())
  const offsets = React.useMemo(
    () => getOffsets(count, itemSize, measured),
    [count, itemSize, measured],
  )

  // What the observers and scrollToIndex need between renders.
  const el = React.useRef<HTMLElement | null>(null)
  const latest = React.useRef({ offsets, itemSize, measured })
  React.useEffect(() => {
    latest.current = { offsets, itemSize, measured }
  })

  const scrollRef = React.useCallback((node: HTMLElement | null) => {
    el.current = node
    if (!node) return
    const read = () => setView({ top: node.scrollTop, height: node.clientHeight })
    read()
    node.addEventListener('scroll', read, { passive: true })
    const ro = new ResizeObserver(read)
    ro.observe(node)
    return () => {
      node.removeEventListener('scroll', read)
      ro.disconnect()
    }
  }, [])

  const rowObserver = React.useRef<ResizeObserver | null>(null)
  const measureRef = React.useCallback((node: HTMLElement | null) => {
    if (!node) return
    rowObserver.current ??= new ResizeObserver((entries) => {
      const { offsets, itemSize, measured } = latest.current
      let next: Map<number, number> | null = null
      let shift = 0
      const top = el.current?.scrollTop ?? 0
      for (const entry of entries) {
        const index = Number((entry.target as HTMLElement).dataset.index)
        const size = entry.target.getBoundingClientRect().height
        const before = next?.get(index) ?? measured.get(index) ?? itemSize
        if (Number.isNaN(index) || size === before) continue
        next ??= new Map(measured)
        next.set(index, size)
        // A row above the viewport that changes height would push what you are looking at.
        if ((offsets[index] ?? 0) < top) shift += size - before
      }
      if (!next) return
      latest.current = { ...latest.current, measured: next }
      setMeasured(next)
      if (shift && el.current) el.current.scrollTop += shift
    })
    const observer = rowObserver.current
    observer.observe(node)
    return () => observer.unobserve(node)
  }, [])

  const scrollToIndex = React.useCallback((index: number, align: ScrollAlign = 'auto') => {
    const go = () => {
      const node = el.current
      const { offsets } = latest.current
      if (!node || offsets.length < 2) return
      const i = Math.min(Math.max(0, Math.round(index)), offsets.length - 2)
      node.scrollTop = getScrollTop(offsets, i, align, node.scrollTop, node.clientHeight)
    }
    go()
    // Measured rows can come out taller or shorter than the guess; aim again once drawn.
    requestAnimationFrame(go)
  }, [])

  const [first, end] = getRange(offsets, view.top, view.height, overscan)
  const items: VirtualItem[] = []
  const item = (index: number) => {
    const start = offsets[index] ?? 0
    return { index, start, size: (offsets[index + 1] ?? start) - start }
  }
  const keep = keepMounted !== undefined && keepMounted >= 0 && keepMounted < count
  if (keep && keepMounted < first) items.push(item(keepMounted))
  for (let i = first; i < end; i++) items.push(item(i))
  if (keep && keepMounted >= end) items.push(item(keepMounted))

  return { scrollRef, measureRef, items, totalSize: offsets[count], scrollToIndex }
}

/* -------------------------------------------------------------------------------------------------
 * VirtualList
 * -----------------------------------------------------------------------------------------------*/

export interface VirtualListLabels {
  /** The row under the list while more rows load. */
  loading: string
}

export const defaultVirtualListLabels: VirtualListLabels = {
  loading: 'Loading more…',
}

/** What `apiRef` gives you. */
export interface VirtualListApi {
  scrollToIndex: (index: number, align?: ScrollAlign) => void
}

export interface VirtualListProps<T>
  extends Omit<React.ComponentProps<'div'>, 'children' | 'onSelect'> {
  /** The rows. Only the ones on screen are drawn. */
  items: readonly T[]
  /** Draws one row. */
  renderItem: (item: T, index: number) => React.ReactNode
  /** Stable key of a row. Default its index. */
  getKey?: (item: T, index: number) => React.Key
  /** Height of a row in pixels, or the first guess with `measure`. Default 36. */
  itemSize?: number
  /** Measure each row's real height, for rows that wrap or vary. Default false. */
  measure?: boolean
  /** Rows drawn past each edge of the viewport. Default 5. */
  overscan?: number
  /** Called once for each length of `items` when the last row comes into view. */
  onEndReached?: () => void
  /** Show a loading row under the last one. */
  loading?: boolean
  /** Makes the list a listbox: Enter, Space or a click on a row calls this. */
  onSelect?: (item: T, index: number) => void
  /** Which rows are selected, with `onSelect`. */
  isSelected?: (item: T, index: number) => boolean
  /** Gets `scrollToIndex`. */
  apiRef?: React.Ref<VirtualListApi>
  /** Words to use instead of the English ones. A `LabelsProvider` sets them for the whole app. */
  labels?: Partial<VirtualListLabels>
}

/**
 * A list that draws only the rows on screen, so ten thousand rows scroll like ten. Give it a
 * height. Arrow keys move between rows; the focused row stays drawn when scrolled away.
 */
function VirtualList<T>({
  items: data,
  renderItem,
  getKey,
  itemSize = 36,
  measure = false,
  overscan = 5,
  onEndReached,
  loading = false,
  onSelect,
  isSelected,
  apiRef,
  labels: labelsProp,
  className,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledby,
  ...props
}: VirtualListProps<T>) {
  const labels = useLabels('virtual-list', defaultVirtualListLabels, labelsProp)
  const count = data.length
  const listbox = Boolean(onSelect)
  const [active, setActive] = React.useState(0)
  const activeIndex = Math.min(active, Math.max(0, count - 1))
  const { scrollRef, measureRef, items, totalSize, scrollToIndex } = useVirtualizer({
    count,
    itemSize,
    overscan,
    keepMounted: activeIndex,
  })

  React.useImperativeHandle(apiRef, () => ({ scrollToIndex }), [scrollToIndex])

  const lastDrawn = items[items.length - 1]?.index ?? -1
  const endFor = React.useRef(-1)
  React.useEffect(() => {
    if (!onEndReached || loading || count === 0 || lastDrawn < count - 1) return
    if (endFor.current === count) return
    endFor.current = count
    onEndReached()
  }, [onEndReached, loading, count, lastDrawn])

  const listRef = React.useRef<HTMLDivElement>(null)
  const focusPending = React.useRef(false)
  React.useEffect(() => {
    if (!focusPending.current) return
    focusPending.current = false
    listRef.current
      ?.querySelector<HTMLElement>(`[data-index="${activeIndex}"]`)
      ?.focus({ preventScroll: true })
  }, [activeIndex])

  const moveTo = (index: number) => {
    const next = Math.min(Math.max(0, index), count - 1)
    focusPending.current = true
    setActive(next)
    scrollToIndex(next)
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    // Keys typed into a field inside a row stay with that field.
    if ((e.target as HTMLElement).dataset.slot !== 'virtual-list-item' || count === 0) return
    const page = Math.max(
      1,
      Math.floor((e.currentTarget.parentElement?.clientHeight ?? 0) / itemSize),
    )
    const moves: Record<string, number> = {
      ArrowDown: activeIndex + 1,
      ArrowUp: activeIndex - 1,
      Home: 0,
      End: count - 1,
      PageDown: activeIndex + page,
      PageUp: activeIndex - page,
    }
    const next = moves[e.key]
    if (next !== undefined) {
      e.preventDefault()
      moveTo(next)
    } else if (onSelect && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault()
      onSelect(data[activeIndex] as T, activeIndex)
    }
  }

  return (
    <div
      ref={scrollRef}
      data-slot="virtual-list"
      className={cn('relative overflow-auto overscroll-contain', className)}
      {...props}
    >
      {/* biome-ignore lint/a11y/useAriaPropsSupportedByRole: the role is list or listbox, set below */}
      {/* biome-ignore lint/a11y/noStaticElementInteractions: arrow keys between rows are handled here */}
      <div
        ref={listRef}
        role={listbox ? 'listbox' : 'list'}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledby}
        aria-busy={loading || undefined}
        onKeyDown={handleKeyDown}
        className="relative w-full"
        style={{ height: totalSize }}
      >
        {items.map(({ index, start, size }) => {
          // In range: the virtualizer only hands out indexes below the count.
          const item = data[index] as T
          const selected = listbox ? (isSelected?.(item, index) ?? false) : undefined
          return (
            // biome-ignore lint/a11y/useKeyWithClickEvents: keys are handled on the list
            // biome-ignore lint/a11y/useAriaPropsSupportedByRole: the role is listitem or option, set below
            // biome-ignore lint/a11y/noStaticElementInteractions: the role is listitem or option, set below
            <div
              key={getKey ? getKey(item, index) : index}
              ref={measure ? measureRef : undefined}
              data-slot="virtual-list-item"
              data-index={index}
              role={listbox ? 'option' : 'listitem'}
              aria-setsize={count}
              aria-posinset={index + 1}
              aria-selected={selected}
              tabIndex={index === activeIndex ? 0 : -1}
              onFocus={() => setActive(index)}
              onClick={onSelect ? () => onSelect(item, index) : undefined}
              className={cn(
                'absolute inset-x-0 top-0 px-3 text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset',
                // A fixed row centers its content; a measured one is as tall as its content.
                !measure && 'flex items-center',
                listbox &&
                  'cursor-pointer select-none hover:bg-accent/50 aria-selected:bg-accent aria-selected:text-accent-foreground',
              )}
              style={{ transform: `translateY(${start}px)`, height: measure ? undefined : size }}
            >
              {renderItem(item, index)}
            </div>
          )
        })}
      </div>
      {loading && (
        <div
          role="status"
          data-slot="virtual-list-loading"
          className="flex items-center justify-center gap-2 text-muted-foreground text-sm"
          style={{ height: itemSize }}
        >
          <LoaderCircleIcon
            aria-hidden
            className="size-4 animate-spin motion-reduce:animate-none"
          />
          {labels.loading}
        </div>
      )}
    </div>
  )
}

export { useVirtualizer, VirtualList }
