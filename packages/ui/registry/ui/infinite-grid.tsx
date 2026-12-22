'use client'

import * as React from 'react'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { useLabels } from '@/lib/labels'
import { cn } from '@/lib/utils'

export interface InfiniteGridLabels {
  /** Name of the grid for screen readers. */
  region: string
}

export const defaultInfiniteGridLabels: InfiniteGridLabels = {
  region: 'Image grid',
}

export interface InfiniteGridItem {
  src: string
  /** Describes the image. Also the name of its tile. */
  alt: string
}

/** The columns and rows on screen, one extra on every side. */
export interface TileRange {
  c0: number
  c1: number
  r0: number
  r1: number
}

const mod = (n: number, m: number) => ((n % m) + m) % m

/** Which item sits at a column and row. Each row is shifted by three, so repeats do not line up in columns. */
export function itemAt(column: number, row: number, count: number) {
  return mod(column + row * 3, count)
}

/** The tiles a box of `width` by `height` shows when the grid is moved by `x`, `y`. */
export function tileRange(x: number, y: number, width: number, height: number, step: number) {
  return {
    c0: Math.floor(-x / step) - 1,
    c1: Math.ceil((width - x) / step),
    r0: Math.floor(-y / step) - 1,
    r1: Math.ceil((height - y) / step),
  }
}

/** Per millisecond a glide keeps this share of its speed, about 0.95 per frame. */
const FRICTION = 0.95 ** (1 / 16)
const DRAG_THRESHOLD = 5

export interface InfiniteGridProps extends Omit<React.ComponentProps<'div'>, 'children'> {
  /** The images. They repeat in every direction. */
  items: InfiniteGridItem[]
  /** Side of a square tile, in pixels. Default 200. */
  tileSize?: number
  /** Space between tiles, in pixels. Default 16. */
  gap?: number
  /** Called with a tile's item and its index in `items` when it is clicked or pressed. */
  onOpen?: (item: InfiniteGridItem, index: number) => void
  /** Words to use instead of the English ones. A `LabelsProvider` sets them for the whole app. */
  labels?: Partial<InfiniteGridLabels>
}

/**
 * An endless wall of image tiles you drag in any direction. A flick glides on and slows down,
 * the wheel or a trackpad moves it, and the tiles shrink a little while held. Only the tiles on
 * screen are in the page. Focused, the arrow keys move it a tile at a time, and Tab walks the
 * tiles in view; a click or Enter on one calls `onOpen`.
 */
function InfiniteGrid({
  items,
  tileSize = 200,
  gap = 16,
  onOpen,
  labels: labelsProp,
  className,
  ...props
}: InfiniteGridProps) {
  const labels = useLabels('infinite-grid', defaultInfiniteGridLabels, labelsProp)
  const reduced = useReducedMotion()
  const step = tileSize + gap
  const rootRef = React.useRef<HTMLDivElement>(null)
  const layerRef = React.useRef<HTMLDivElement>(null)
  // Moving the grid only writes a transform; React renders again only when tiles come or go.
  const motion = React.useRef({ x: 0, y: 0, vx: 0, vy: 0, frame: 0, time: 0 })
  const drag = React.useRef<{ id: number; x: number; y: number; time: number; moved: boolean }>(
    null,
  )
  const dragged = React.useRef(false)
  // A guess at the box until it is measured, so the server sends a screenful of tiles.
  const [range, setRange] = React.useState<TileRange>(() => tileRange(0, 0, 1280, 800, step))
  const [dragging, setDragging] = React.useState(false)

  const place = React.useCallback(() => {
    const root = rootRef.current
    const m = motion.current
    if (layerRef.current) layerRef.current.style.transform = `translate(${m.x}px, ${m.y}px)`
    if (!root) return
    const next = tileRange(m.x, m.y, root.clientWidth, root.clientHeight, step)
    setRange((r) =>
      r.c0 === next.c0 && r.c1 === next.c1 && r.r0 === next.r0 && r.r1 === next.r1 ? r : next,
    )
    // A focused tile about to leave the page hands focus to the grid, so the keys keep working.
    const focused = document.activeElement
    if (focused instanceof HTMLElement && focused.dataset.tile && root.contains(focused)) {
      const [c = 0, r = 0] = focused.dataset.tile.split(':').map(Number)
      if (c < next.c0 || c > next.c1 || r < next.r0 || r > next.r1)
        root.focus({ preventScroll: true })
    }
  }, [step])

  const stop = React.useCallback(() => {
    cancelAnimationFrame(motion.current.frame)
    motion.current.frame = 0
  }, [])

  /** Glides on at the current speed, slowing by `FRICTION`, until it is all but still. */
  const glide = React.useCallback(() => {
    stop()
    const m = motion.current
    m.time = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(64, now - m.time)
      m.time = now
      m.x += m.vx * dt
      m.y += m.vy * dt
      const keep = FRICTION ** dt
      m.vx *= keep
      m.vy *= keep
      place()
      m.frame = Math.hypot(m.vx, m.vy) > 0.01 ? requestAnimationFrame(tick) : 0
    }
    m.frame = requestAnimationFrame(tick)
  }, [place, stop])

  const panBy = React.useCallback(
    (dx: number, dy: number, smooth: boolean) => {
      const m = motion.current
      if (smooth && !reduced) {
        // The speed whose glide covers exactly this distance: the sum of a decaying speed.
        const k = -Math.log(FRICTION)
        m.vx = dx * k
        m.vy = dy * k
        glide()
      } else {
        stop()
        m.x += dx
        m.y += dy
        place()
      }
    },
    [reduced, glide, place, stop],
  )

  React.useLayoutEffect(() => {
    place()
    const root = rootRef.current
    if (!root || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(() => place())
    observer.observe(root)
    return () => observer.disconnect()
  }, [place])

  React.useEffect(() => stop, [stop])

  // React's wheel listener is passive, and the page must not scroll under the grid.
  React.useEffect(() => {
    const root = rootRef.current
    if (!root) return
    const wheel = (event: WheelEvent) => {
      event.preventDefault()
      const scale = event.deltaMode === 1 ? 16 : 1
      // A mouse wheel with Shift scrolls sideways.
      const sideways = event.shiftKey && !event.deltaX
      panBy(
        -(sideways ? event.deltaY : event.deltaX) * scale,
        sideways ? 0 : -event.deltaY * scale,
        false,
      )
    }
    root.addEventListener('wheel', wheel, { passive: false })
    return () => root.removeEventListener('wheel', wheel)
  }, [panBy])

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || drag.current) return
    dragged.current = false
    stop()
    const m = motion.current
    m.vx = 0
    m.vy = 0
    drag.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      time: event.timeStamp,
      moved: false,
    }
  }

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d || d.id !== event.pointerId) return
    const dx = event.clientX - d.x
    const dy = event.clientY - d.y
    if (!d.moved) {
      // Below the threshold it is still a click on a tile.
      if (Math.hypot(dx, dy) < DRAG_THRESHOLD) return
      d.moved = true
      event.currentTarget.setPointerCapture(event.pointerId)
      setDragging(true)
    }
    const m = motion.current
    const dt = Math.max(1, event.timeStamp - d.time)
    // The speed of the last few moves, smoothed, is what a flick carries on with.
    m.vx = m.vx * 0.2 + (dx / dt) * 0.8
    m.vy = m.vy * 0.2 + (dy / dt) * 0.8
    m.x += dx
    m.y += dy
    d.x = event.clientX
    d.y = event.clientY
    d.time = event.timeStamp
    place()
  }

  const handlePointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d || d.id !== event.pointerId) return
    drag.current = null
    if (!d.moved) return
    dragged.current = true
    setDragging(false)
    // A pause before letting go is no flick.
    if (!reduced && event.timeStamp - d.time < 80) glide()
  }

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [step, 0],
      ArrowRight: [-step, 0],
      ArrowUp: [0, step],
      ArrowDown: [0, -step],
    }
    const move = moves[event.key]
    if (!move || event.altKey || event.ctrlKey || event.metaKey) return
    event.preventDefault()
    panBy(move[0], move[1], true)
  }

  const tiles: React.ReactNode[] = []
  if (items.length) {
    for (let r = range.r0; r <= range.r1; r++) {
      for (let c = range.c0; c <= range.c1; c++) {
        const index = itemAt(c, r, items.length)
        const item = items[index] as InfiniteGridItem
        tiles.push(
          <button
            key={`${c}:${r}`}
            type="button"
            data-slot="infinite-grid-tile"
            data-tile={`${c}:${r}`}
            className="absolute overflow-hidden rounded-xl bg-muted outline-none transition-transform duration-(--duration-slow,300ms) ease-(--easing-standard,cubic-bezier(0.2,0,0,1)) focus-visible:ring-[3px] focus-visible:ring-ring/50 group-data-[dragging]/grid:scale-95 motion-reduce:transition-none motion-reduce:group-data-[dragging]/grid:scale-100"
            style={{ left: c * step, top: r * step, width: tileSize, height: tileSize }}
            onFocus={(event) => {
              // Bring a tile tabbed to partly off screen fully into view.
              const root = rootRef.current
              // Pressing a tile focuses it too; only focus from the keyboard moves the grid.
              if (!root || drag.current) return
              const box = root.getBoundingClientRect()
              const tile = event.currentTarget.getBoundingClientRect()
              const dx =
                tile.left < box.left
                  ? box.left - tile.left + gap
                  : tile.right > box.right
                    ? box.right - tile.right - gap
                    : 0
              const dy =
                tile.top < box.top
                  ? box.top - tile.top + gap
                  : tile.bottom > box.bottom
                    ? box.bottom - tile.bottom - gap
                    : 0
              if (dx || dy) panBy(dx, dy, true)
            }}
            onClick={() => onOpen?.(item, index)}
          >
            <img
              src={item.src}
              alt={item.alt}
              draggable={false}
              className="size-full object-cover"
            />
          </button>,
        )
      }
    }
  }

  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset would bring its own box model
    <div
      ref={rootRef}
      role="group"
      aria-label={labels.region}
      aria-keyshortcuts="ArrowUp ArrowDown ArrowLeft ArrowRight"
      // biome-ignore lint/a11y/noNoninteractiveTabindex: the grid takes focus so its keys can move it
      tabIndex={0}
      data-slot="infinite-grid"
      data-dragging={dragging ? '' : undefined}
      {...props}
      className={cn(
        'group/grid relative h-96 cursor-grab touch-none select-none overflow-hidden rounded-lg border bg-background outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 data-[dragging]:cursor-grabbing',
        className,
      )}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onKeyDown={handleKeyDown}
      // Focusing a tile can scroll the box itself; the grid moves by transform only.
      onScroll={(event) => {
        event.currentTarget.scrollLeft = 0
        event.currentTarget.scrollTop = 0
      }}
      // The click that ends a drag is not a click on a tile.
      onClickCapture={(event) => {
        if (!dragged.current) return
        dragged.current = false
        event.stopPropagation()
      }}
    >
      <div ref={layerRef} data-slot="infinite-grid-content" className="absolute top-0 left-0">
        {tiles}
      </div>
    </div>
  )
}

export { InfiniteGrid }
