'use client'

import * as React from 'react'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { cn } from '@/lib/utils'

const useIsoLayoutEffect = typeof window === 'undefined' ? React.useEffect : React.useLayoutEffect

export interface MotionPathProps extends React.ComponentProps<'div'> {
  /** Path data. Without `viewBox` its units are CSS pixels from the top left of the box. */
  path?: string
  /** The coordinate space of `path`, fitted into the box the way an SVG fits its view box. */
  viewBox?: string
  /** A path already on the page to follow instead of `path`, wherever it sits and however its SVG is scaled. */
  pathRef?: React.RefObject<SVGPathElement | null>
  /** Seconds for one trip along the path. Default 6. */
  duration?: number
  /** Go round for ever. With `false` the items make one trip and stop. Default true. */
  loop?: boolean
  /** Go there and back rather than jumping to the start after each trip. */
  alternate?: boolean
  /** Turn with the path, facing along it; content pointing right faces forward. `false` keeps it upright. Default true. */
  rotate?: boolean
  /** Where the first item starts, as a share of the path, 0 to 1. Default 0. */
  start?: number
  /** Share of the path between one item and the next. By default they spread evenly. */
  spacing?: number
  /** Draw the path the items travel along. */
  guide?: boolean
  /** Where the first item is, 0 to 1, instead of moving by itself: follow a scroll or a slider with it. */
  progress?: number
  /** Any CSS easing for each trip. Default `'linear'`. */
  easing?: string
}

const round = (n: number) => Number(n.toFixed(4))

/**
 * Moves anything along an SVG path with CSS `offset-path`: a dot down a wave, a plane along its
 * route, a train of items round a loop. Each child is one item, centered on the path, the first in
 * front and the rest following. It moves on a timer, or with `progress` it sits wherever you put
 * it. With reduced motion the timed items stop halfway along the path.
 */
function MotionPath({
  path,
  viewBox,
  pathRef,
  duration = 6,
  loop = true,
  alternate = false,
  rotate = true,
  start = 0,
  spacing,
  guide = false,
  progress,
  easing = 'linear',
  className,
  children,
  style,
  ...props
}: MotionPathProps) {
  const reduced = useReducedMotion()
  const ref = React.useRef<HTMLDivElement>(null)
  const ownPath = React.useRef<SVGPathElement>(null)
  const layer = React.useRef<HTMLDivElement>(null)
  // Where the path's units land in the box, and the same scale undone for the items.
  const [geo, setGeo] = React.useState({ d: '', layer: '', item: '' })
  const items = React.Children.toArray(children).filter(React.isValidElement)
  const gap = spacing ?? 1 / Math.max(1, items.length)
  const timed = progress === undefined && !reduced

  useIsoLayoutEffect(() => {
    const root = ref.current
    const target = pathRef ? pathRef.current : ownPath.current
    if (!root || !target) return
    const measure = () => {
      const d = target.getAttribute('d') ?? ''
      const ctm = typeof target.getScreenCTM === 'function' ? target.getScreenCTM() : null
      let next = { d, layer: '', item: '' }
      if (ctm) {
        const box = root.getBoundingClientRect()
        const { a, b, c, d: e } = ctm
        const det = a * e - b * c || 1
        const x = ctm.e - box.left - root.clientLeft
        const y = ctm.f - box.top - root.clientTop
        next = {
          d,
          layer: `matrix(${[a, b, c, e, x, y].map(round)})`,
          item: `matrix(${[e / det, -b / det, -c / det, a / det, 0, 0].map(round)})`,
        }
      }
      setGeo((prev) =>
        prev.d === next.d && prev.layer === next.layer && prev.item === next.item ? prev : next,
      )
    }
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(measure)
    ro.observe(root)
    if (target.ownerSVGElement) ro.observe(target.ownerSVGElement)
    return () => ro.disconnect()
  }, [pathRef, path, viewBox])

  useIsoLayoutEffect(() => {
    const el = layer.current
    if (!timed || !el) return
    const ms = duration * 1000
    const period = alternate ? 2 : 1
    const runs = Array.from(el.children, (item, i) => {
      if (typeof item.animate !== 'function') return null
      const phase = start - i * gap
      return item.animate([{ offsetDistance: '0%' }, { offsetDistance: '100%' }], {
        duration: ms,
        easing,
        direction: alternate ? 'alternate' : 'normal',
        iterations: loop ? Number.POSITIVE_INFINITY : period,
        fill: 'both',
        // A loop starts each item part way round, so they are spread out from the first frame;
        // a single trip holds the followers back until it is their turn.
        delay: -(loop ? ((phase % period) + period) % period : phase) * ms,
      })
    })
    return () => {
      for (const run of runs) run?.cancel()
    }
  }, [timed, duration, easing, alternate, loop, start, gap, items.length])

  const d = pathRef ? geo.d : (path ?? '')
  // Without a timer the items sit here: at `progress`, halfway with reduced motion, or at the start.
  const at = progress !== undefined ? start + progress : timed ? start : 0.5

  return (
    <div
      ref={ref}
      data-slot="motion-path"
      className={cn('relative', className)}
      style={
        {
          '--motion-path': d ? `path(${JSON.stringify(d)})` : undefined,
          ...style,
        } as React.CSSProperties
      }
      {...props}
    >
      {path !== undefined && !pathRef ? (
        <svg
          aria-hidden="true"
          viewBox={viewBox}
          fill="none"
          className="pointer-events-none absolute inset-0 size-full overflow-visible"
        >
          <path
            ref={ownPath}
            d={path}
            data-slot="motion-path-guide"
            stroke={guide ? 'currentColor' : 'none'}
            strokeWidth={2}
            strokeDasharray="4 6"
            vectorEffect="non-scaling-stroke"
            className="text-border"
          />
        </svg>
      ) : null}
      <div
        ref={layer}
        className="absolute top-0 left-0 origin-top-left"
        style={{ transform: geo.layer || undefined }}
      >
        {items.map((child, i) => (
          <div
            key={child.key ?? i}
            data-slot="motion-path-item"
            className={cn(
              'absolute top-0 left-0 [offset-anchor:center] [offset-distance:var(--motion-distance)] [offset-path:var(--motion-path)]',
              rotate ? '[offset-rotate:auto]' : '[offset-rotate:0deg]',
            )}
            style={
              {
                '--motion-distance': `${round((at - i * gap) * 100)}%`,
                transform: geo.item || undefined,
              } as React.CSSProperties
            }
          >
            {child}
          </div>
        ))}
      </div>
    </div>
  )
}

export { MotionPath }
