'use client'

import * as React from 'react'
import { useInView } from '@/hooks/use-in-view'
import { useMotionReady } from '@/hooks/use-motion-ready'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { cn } from '@/lib/utils'

export type StaggerOrigin = 'center' | 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'

export interface StaggerGridProps extends React.ComponentProps<'div'> {
  /** Where the stagger starts and spreads out from. Default `'top-left'`. */
  origin?: StaggerOrigin
  /** Milliseconds between one ring of cells and the next. Default 60. */
  stagger?: number
  /** Milliseconds each cell takes to appear. Default 500. */
  duration?: number
  /**
   * Plays the entrance whenever this value changes, instead of once when the grid scrolls into
   * view. The cells show normally until then.
   */
  trigger?: React.Key
  /** A click on a cell sends a ripple out across the grid from it. Default false. */
  ripple?: boolean
}

const enter: Keyframe[] = [
  { opacity: 0, transform: 'scale(0.85)' },
  { opacity: 1, transform: 'none' },
]
const pulse: Keyframe[] = [
  { opacity: 1, transform: 'none' },
  { opacity: 0.4, transform: 'scale(0.88)', offset: 0.4 },
  { opacity: 1, transform: 'none' },
]

/**
 * A grid whose children appear one ring at a time, spreading out from a corner or the center,
 * once it scrolls into view or each time `trigger` changes. With `ripple` a click on a cell sends
 * a wave out from it. The children are the grid's cells: set the columns with `className`.
 *
 * The server renders every cell in place; the cells are hidden only after mount and only while
 * the grid is still off screen, so nothing blinks out. Reduced motion shows them without moving.
 */
function StaggerGrid({
  origin = 'top-left',
  stagger = 60,
  duration = 500,
  trigger,
  ripple = false,
  className,
  onClick,
  ...props
}: StaggerGridProps) {
  const ref = React.useRef<HTMLDivElement>(null)
  const ready = useMotionReady(ref)
  const reduced = useReducedMotion()
  const inView = useInView(ref)
  const running = React.useRef<Animation[]>([])
  const last = React.useRef(trigger)

  /** Start the cells off from `from`, a point on screen, or the named origin. */
  const play = React.useCallback(
    (keyframes: Keyframe[], from?: { x: number; y: number }) => {
      const el = ref.current
      if (!el) return []
      for (const a of running.current) a.cancel()
      const cells = Array.from(el.children) as HTMLElement[]
      if (!cells[0] || typeof cells[0].animate !== 'function') return []
      const box = el.getBoundingClientRect()
      const point = from ?? {
        x: origin.endsWith('left')
          ? box.left
          : origin.endsWith('right')
            ? box.right
            : box.left + box.width / 2,
        y: origin.startsWith('top')
          ? box.top
          : origin.startsWith('bottom')
            ? box.bottom
            : box.top + box.height / 2,
      }
      const centers = cells.map((c) => {
        const r = c.getBoundingClientRect()
        return { d: Math.hypot(r.left + r.width / 2 - point.x, r.top + r.height / 2 - point.y), r }
      })
      const first = centers[0]?.r
      // One cell's size is one ring, so the delay counts rings, whatever the gap or cell size.
      const ring = Math.max(1, first ? (first.width + first.height) / 2 : 1)
      const nearest = Math.min(...centers.map((c) => c.d))
      running.current = cells.map((cell, i) =>
        cell.animate(keyframes, {
          duration,
          delay: (((centers[i]?.d ?? 0) - nearest) / ring) * stagger,
          easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
          // Hold the first frame through the delay, so a cell waiting its turn stays hidden.
          fill: 'backwards',
        }),
      )
      return running.current
    },
    [origin, duration, stagger],
  )

  // Hide the cells before the first paint, paused on their first frame, until the grid is seen.
  React.useLayoutEffect(() => {
    if (ready !== 'armed' || trigger !== undefined) return
    for (const a of play(enter)) a.pause()
  }, [ready, trigger, play])

  // `ready` too: without an observer the grid is in view from the start, before the cells hide.
  React.useEffect(() => {
    if (inView && ready === 'armed')
      for (const a of running.current) if (a.playState === 'paused') a.play()
  }, [inView, ready])

  React.useEffect(() => {
    if (trigger === last.current) return
    last.current = trigger
    if (!reduced) play(enter)
  }, [trigger, reduced, play])

  React.useEffect(() => {
    const anims = running
    return () => {
      for (const a of anims.current) a.cancel()
    }
  }, [])

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: the ripple is decoration; the cells keep their own controls
    // biome-ignore lint/a11y/useKeyWithClickEvents: the ripple is decoration; the cells keep their own controls
    <div
      ref={ref}
      data-slot="stagger-grid"
      className={cn('grid', className)}
      onClick={(e) => {
        onClick?.(e)
        if (!ripple || reduced) return
        let cell = e.target as Element | null
        while (cell && cell.parentElement !== e.currentTarget) cell = cell.parentElement
        if (!cell) return
        const r = cell.getBoundingClientRect()
        play(pulse, { x: r.left + r.width / 2, y: r.top + r.height / 2 })
      }}
      {...props}
    />
  )
}

export { StaggerGrid }
