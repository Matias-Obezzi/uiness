'use client'

import * as React from 'react'
import { useInView } from '@/hooks/use-in-view'
import { useMotionReady } from '@/hooks/use-motion-ready'
import { observeScrollProgress } from '@/hooks/use-scroll-driver'
import { cn } from '@/lib/utils'

const useIsoLayoutEffect = typeof window === 'undefined' ? React.useEffect : React.useLayoutEffect

const SHAPES = 'path, line, polyline, polygon, circle, rect, ellipse'
/** Shapes in here are templates or clips, never painted where they sit. */
const UNPAINTED = 'defs, clipPath, mask, marker, pattern, symbol'
/** Milliseconds a shape's fill takes to fade in once its stroke is drawn. */
const FILL_MS = 400

export interface SvgDrawProps extends React.ComponentProps<'div'> {
  /**
   * `mount` draws as soon as it renders, `view` when it scrolls into view, and `scroll` ties the
   * drawing to the scroll: it starts as the top enters the screen and is done when the middle
   * reaches the middle. Default `'view'`.
   */
  trigger?: 'mount' | 'view' | 'scroll'
  /** Seconds each shape takes to draw. Default 1.5. */
  duration?: number
  /** Seconds between one shape starting and the next. Default 0.15. */
  stagger?: number
  /** Any CSS easing. Default `'ease-in-out'`. */
  easing?: string
  /** Draw each shape from its end back to its start. */
  reverse?: boolean
  /** With `trigger="view"`, draw again every time it comes back into view. */
  replay?: boolean
}

/**
 * Draws the strokes of the SVG inside it, like a pen tracing them: icons, signatures,
 * illustrations, logos. Every path, line, polyline, polygon, circle, rect and ellipse is measured
 * and drawn in document order, one after another, and a shape with a fill fades it in once its
 * stroke is done. The SVG renders finished on the server and with reduced motion, so the drawing
 * is never missing; it only hides it to draw it after mount.
 */
function SvgDraw({
  trigger = 'view',
  duration = 1.5,
  stagger = 0.15,
  easing = 'ease-in-out',
  reverse = false,
  replay = false,
  className,
  ...props
}: SvgDrawProps) {
  const ref = React.useRef<HTMLDivElement>(null)
  const ready = useMotionReady(ref)
  // Only `view` waits for it, so the other triggers never restart when it changes.
  const waiting = !useInView(ref, { once: !replay }) && trigger === 'view'

  useIsoLayoutEffect(() => {
    const root = ref.current
    // A page that hydrated on screen already shows the drawing: do not wipe it to draw it again.
    if (!root || ready === 'idle' || (ready === 'shown' && trigger !== 'scroll')) return
    const shapes = Array.from(root.querySelectorAll<SVGGeometryElement>(SHAPES)).filter(
      (el) =>
        !el.closest(UNPAINTED) &&
        typeof el.getTotalLength === 'function' &&
        typeof el.animate === 'function',
    )
    const ms = duration * 1000
    const runs = shapes.flatMap((el, i) => {
      // A `pathLength` of the author's own sets the units the dashes are measured in.
      const length = Number(el.getAttribute('pathLength')) || el.getTotalLength()
      const css = getComputedStyle(el)
      // Starting a stroke width short of the path, so a round cap leaves no dot before it draws.
      const pad = Number.parseFloat(css.strokeWidth) || 1
      const dash = `${length} ${length + pad * 2}`
      const from = reverse ? -(length + pad) : length + pad
      const delay = i * stagger * 1000
      const stroke = el.animate(
        [
          { strokeDasharray: dash, strokeDashoffset: from },
          { strokeDasharray: dash, strokeDashoffset: 0 },
        ],
        { duration: ms, delay, easing, fill: 'both' },
      )
      // No fill, or a transparent one: nothing to fade in.
      if (/^(|none|transparent|rgba\(0, 0, 0, 0\))$/.test(css.fill)) return [stroke]
      const opacity = Number(css.fillOpacity || 1)
      const fill = el.animate([{ fillOpacity: 0 }, { fillOpacity: opacity }], {
        duration: FILL_MS,
        delay: delay + ms,
        fill: 'both',
      })
      return [stroke, fill]
    })
    const cancel = () => {
      for (const run of runs) run.cancel()
    }
    if (trigger === 'scroll') {
      const total = Math.max(0, shapes.length - 1) * stagger * 1000 + ms + FILL_MS
      for (const run of runs) run.pause()
      const stop = observeScrollProgress(
        root,
        { offset: ['start end', 'center center'] },
        (progress) => {
          for (const run of runs) run.currentTime = progress * total
        },
      )
      return () => {
        stop()
        cancel()
      }
    }
    // Out of view the shapes wait, hidden, at the start.
    if (waiting) for (const run of runs) run.pause()
    return cancel
  }, [ready, trigger, waiting, duration, stagger, easing, reverse])

  return <div ref={ref} data-slot="svg-draw" className={cn(className)} {...props} />
}

export { SvgDraw }
