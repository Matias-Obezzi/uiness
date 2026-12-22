'use client'

import * as React from 'react'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { cn } from '@/lib/utils'

const ANGLE = '--glow-border-angle'

/**
 * Registers the angle as a real `<angle>`, so the browser can tween it: an unregistered custom
 * property only jumps from one value to the next. Done from JavaScript, so the item needs no CSS
 * in your globals. It throws if already registered, which is fine.
 */
function registerAngle() {
  try {
    CSS.registerProperty({ name: ANGLE, syntax: '<angle>', inherits: false, initialValue: '0deg' })
  } catch {}
}

// A band of light fading in through pink, violet, cyan and gold, behind a long dark gap.
const BAND = `conic-gradient(from var(${ANGLE}, 0deg), transparent 0 45%, oklch(0.72 0.2 350) 62%, oklch(0.68 0.2 290) 75%, oklch(0.8 0.14 210) 88%, oklch(0.88 0.15 90) 97%, transparent)`
// Shows only the padding, so the gradient is a ring as thick as the padding.
const RING_MASK = 'linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0)'

export interface GlowBorderProps extends React.ComponentProps<'div'> {
  /** Light on. Turn it on while an agent works; it fades in and out. Default true. */
  active?: boolean
  /** Width of the band in pixels. Default 2. */
  thickness?: number
  /** Seconds for one lap. Default 3. */
  duration?: number
}

/**
 * An iridescent band of light orbiting the border of its child, with a soft glow spilling outside,
 * to show that something is working on it: the composer while an agent replies. It takes the
 * corner radius of its child. Unlike Moving Border, it adds nothing around the child, and its
 * light fades in and out with `active`.
 */
function GlowBorder({
  active = true,
  thickness = 2,
  duration = 3,
  className,
  style,
  children,
  ...props
}: GlowBorderProps) {
  const reduced = useReducedMotion()
  const self = React.useRef<HTMLDivElement>(null)

  // Follow the child's corners. Read once it is on the page; corners rarely change after that.
  React.useLayoutEffect(() => {
    const el = self.current
    const child = el?.firstElementChild
    if (el && child)
      el.style.setProperty('--glow-border-radius', getComputedStyle(child).borderRadius)
  }, [])

  // The band orbits while on, and through the fade out after; then it rests where it was.
  const runs = React.useRef<Animation[]>([])
  React.useEffect(() => {
    const el = self.current
    if (!el || reduced) return
    registerAngle()
    const layers = [...el.querySelectorAll<HTMLElement>('[data-glow-border-layer]')]
    runs.current = layers.flatMap((layer) =>
      typeof layer.animate === 'function'
        ? [
            layer.animate([{ [ANGLE]: '0deg' }, { [ANGLE]: '360deg' }], {
              duration: duration * 1000,
              iterations: Number.POSITIVE_INFINITY,
            }),
          ]
        : [],
    )
    return () => {
      for (const run of runs.current) run.cancel()
      runs.current = []
    }
  }, [reduced, duration])
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs again when the runs are remade
  React.useEffect(() => {
    if (active) {
      for (const run of runs.current) run.play()
      return
    }
    const stop = window.setTimeout(() => {
      for (const run of runs.current) run.pause()
    }, 700)
    return () => window.clearTimeout(stop)
  }, [active, reduced, duration])

  const layer = cn(
    'pointer-events-none absolute rounded-[inherit] transition-opacity duration-700 ease-out',
    !active && 'opacity-0',
  )
  return (
    <div
      ref={self}
      data-slot="glow-border"
      data-active={active || undefined}
      className={cn('relative isolate inline-grid rounded-(--glow-border-radius)', className)}
      style={{ '--glow-border-width': `${thickness}px`, ...style } as React.CSSProperties}
      {...props}
    >
      {children}
      {/* The glow sits behind the child, so only the part outside it shows. */}
      <span
        aria-hidden="true"
        className={cn(layer, '-inset-1 -z-10 blur-md', active && 'opacity-70')}
      >
        <span
          data-glow-border-layer
          className="absolute inset-0 rounded-[inherit] p-1.5"
          style={{ background: BAND, mask: RING_MASK }}
        />
      </span>
      {/* The band sits over the child's own border. */}
      <span
        aria-hidden="true"
        data-glow-border-layer
        className={cn(layer, 'inset-0 p-(--glow-border-width)')}
        style={{ background: BAND, mask: RING_MASK }}
      />
    </div>
  )
}

export { GlowBorder }
