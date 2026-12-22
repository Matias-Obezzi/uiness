'use client'

import * as React from 'react'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { cn } from '@/lib/utils'

export interface MasonryProps extends React.ComponentProps<'div'> {
  /** The narrowest a column gets, in pixels. As many columns fit as the width allows. Default 240. */
  columnWidth?: number
  /** Space between items, in pixels. Default 16. */
  gap?: number
}

const springy = 'cubic-bezier(0.34, 1.3, 0.64, 1)'

/**
 * Lays out any children in columns, each one dropped into the shortest column so the bottoms
 * stay even. It measures the items, so cards of any height fit, and lays out again when the
 * width or an item's size changes. When the number of columns changes, or items come and go,
 * the items glide to their new places and new ones grow in. Before it can measure, on the
 * server and without JavaScript, CSS columns give a close layout.
 */
function Masonry({
  columnWidth = 240,
  gap = 16,
  className,
  style,
  children,
  ...props
}: MasonryProps) {
  const ref = React.useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  const last = React.useRef({ count: 0, keys: '' })
  const items = React.Children.toArray(children)
  const keys = items.map((child) => (React.isValidElement(child) ? child.key : '')).join('|')

  const layout = React.useCallback(
    (changed: boolean) => {
      const el = ref.current
      if (!el) return
      const cells = Array.from(el.children) as HTMLElement[]
      // shortcut: padding on the root is not taken out of the width; put it on a wrapper instead.
      const width = el.clientWidth
      const count = Math.max(1, Math.floor((width + gap) / (columnWidth + gap)))
      const cell = (width - gap * (count - 1)) / count
      const flip =
        !reduced &&
        el.dataset.measured !== undefined &&
        (changed || count !== last.current.count) &&
        typeof el.animate === 'function'
      // Where each placed item is on screen now, mid-glide included, to glide on from there.
      const box = el.getBoundingClientRect()
      const before = new Map<HTMLElement, { x: number; y: number }>()
      if (flip)
        for (const c of cells) {
          if (c.dataset.placed === undefined) continue
          const r = c.getBoundingClientRect()
          before.set(c, { x: r.left - box.left, y: r.top - box.top })
          for (const a of c.getAnimations()) a.cancel()
        }
      el.dataset.measured = ''
      // Set every width first, then read every height, so the browser lays out once.
      for (const c of cells)
        Object.assign(c.style, { position: 'absolute', margin: '0', width: `${cell}px` })
      const heights = cells.map((c) => c.offsetHeight)
      const columns = Array.from({ length: count }, () => 0)
      cells.forEach((c, i) => {
        const col = columns.indexOf(Math.min(...columns))
        const x = col * (cell + gap)
        const y = columns[col] as number
        columns[col] = y + (heights[i] as number) + gap
        c.style.left = `${x}px`
        c.style.top = `${y}px`
        if (flip) {
          const from = before.get(c)
          if (!from)
            c.animate(
              [
                { opacity: 0, scale: '0.9' },
                { opacity: 1, scale: '1' },
              ],
              {
                duration: 400,
                easing: springy,
              },
            )
          else if (from.x !== x || from.y !== y)
            c.animate([{ translate: `${from.x - x}px ${from.y - y}px` }, { translate: '0 0' }], {
              duration: 500,
              easing: springy,
            })
        }
        c.dataset.placed = ''
      })
      el.style.height = `${Math.max(0, Math.max(...columns) - gap)}px`
      last.current.count = count
    },
    [columnWidth, gap, reduced],
  )

  // Before paint, so the CSS columns never show once JavaScript runs.
  React.useLayoutEffect(() => {
    const changed = keys !== last.current.keys
    last.current.keys = keys
    layout(changed)
  }, [keys, layout])

  // Again when the width changes or an item grows, like an image that finished loading.
  // biome-ignore lint/correctness/useExhaustiveDependencies: watches the new items whenever they change
  React.useEffect(() => {
    const el = ref.current
    if (!el || typeof ResizeObserver === 'undefined') return
    let frame = 0
    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => layout(false))
    })
    ro.observe(el)
    for (const c of Array.from(el.children)) ro.observe(c)
    return () => {
      cancelAnimationFrame(frame)
      ro.disconnect()
    }
  }, [keys, layout])

  return (
    <div
      ref={ref}
      data-slot="masonry"
      className={cn(
        'relative columns-(--masonry-width) gap-x-(--masonry-gap) data-measured:columns-auto',
        className,
      )}
      style={
        {
          '--masonry-width': `${columnWidth}px`,
          '--masonry-gap': `${gap}px`,
          ...style,
        } as React.CSSProperties
      }
      {...props}
    >
      {items.map((child, i) => (
        <div
          key={React.isValidElement(child) ? child.key : i}
          data-slot="masonry-item"
          className="mb-(--masonry-gap) break-inside-avoid"
        >
          {child}
        </div>
      ))}
    </div>
  )
}

export { Masonry }
