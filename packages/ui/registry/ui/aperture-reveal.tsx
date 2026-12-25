'use client'

import * as React from 'react'
import { useInView } from '@/hooks/use-in-view'
import { useMotionReady } from '@/hooks/use-motion-ready'

export type ApertureShape = 'iris' | 'window' | 'blinds'

const SLATS = 6

/** One polygon tracing every slat, each `fill` of its height tall around its middle line. */
function blinds(fill: number) {
  const half = (fill * 50) / SLATS
  const points: string[] = []
  for (let i = 0; i < SLATS; i++) {
    const mid = ((i + 0.5) * 100) / SLATS
    const top = `${mid - half}%`
    const bottom = `${mid + half}%`
    points.push(`0% ${top}`, `100% ${top}`, `100% ${bottom}`, `0% ${bottom}`)
  }
  return `polygon(${points.join(', ')})`
}

function clip(shape: ApertureShape, open: boolean, origin: string) {
  if (shape === 'iris') return `circle(${open ? 150 : 0}% at ${origin})`
  if (shape === 'window') return open ? 'inset(0% round 0px)' : 'inset(50% round 24px)'
  // Open slats overlap a little, so no hairline shows where two of them meet.
  return blinds(open ? 1.1 : 0)
}

export interface ApertureRevealProps extends React.ComponentProps<'div'> {
  /** `iris` grows a circle, `window` a rounded rectangle, `blinds` opens horizontal slats. Default `iris`. */
  shape?: ApertureShape
  /** Where the iris opens from, as a CSS position. Default `'50% 50%'`. */
  origin?: string
  /** Open or close it yourself. Leave it out to open when it scrolls into view. */
  open?: boolean
  /** Milliseconds the opening takes. Default 1000. */
  duration?: number
}

/**
 * Shows its content through an opening that grows, like a camera iris, a window catching light or
 * blinds turning open. Only `clip-path` changes, so the content never moves or reflows and stays in
 * the accessibility tree the whole time: an image keeps its alt text.
 *
 * Left uncontrolled it behaves like Reveal: the server renders it open, and it closes only after
 * mount, with motion allowed, while it is still off screen. With reduced motion it is simply shown.
 */
function ApertureReveal({
  shape = 'iris',
  origin = '50% 50%',
  open,
  duration = 1000,
  className,
  style,
  children,
  ...props
}: ApertureRevealProps) {
  const ref = React.useRef<HTMLDivElement>(null)
  const inView = useInView(ref)
  const ready = useMotionReady(ref)
  const controlled = open !== undefined
  const isOpen = controlled ? open : ready !== 'armed' || inView
  // Uncontrolled, only the way in is animated: closing after mount has to be instant.
  const animate = controlled ? ready !== 'idle' : ready === 'armed' && inView

  return (
    <div
      ref={ref}
      data-slot="aperture-reveal"
      data-shape={shape}
      data-state={isOpen ? 'open' : 'closed'}
      className={className}
      style={style}
      {...props}
    >
      {/* The clip sits on an inner box: a fully clipped element never counts as in view. */}
      <div
        data-slot="aperture-reveal-content"
        className="h-full"
        style={{
          // Nothing to clip when it is open and still: no shape edge can show.
          clipPath: ready === 'idle' && isOpen ? undefined : clip(shape, isOpen, origin),
          transition: animate
            ? `clip-path ${duration}ms cubic-bezier(0.65, 0, 0.35, 1)`
            : undefined,
        }}
      >
        {children}
      </div>
    </div>
  )
}

export { ApertureReveal }
