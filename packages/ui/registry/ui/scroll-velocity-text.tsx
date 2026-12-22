'use client'

import { Slot } from 'radix-ui'
import * as React from 'react'
import { useInView } from '@/hooks/use-in-view'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { scrollParent } from '@/hooks/use-scroll-driver'
import { cn } from '@/lib/utils'

export interface ScrollVelocityTextProps extends React.ComponentProps<'div'> {
  /** Render the child element, like a heading, instead of a `<div>`. */
  asChild?: boolean
  /** How strongly it leans and stretches. 0 keeps it still. Default 1. */
  intensity?: number
}

/** Scroll speed, in pixels per second, that gives the full lean. */
const FULL = 3000

/** How far to lean for a scroll speed: −1 to 1, eased so slow scrolls barely move it. */
export function lean(speed: number) {
  const t = Math.min(1, Math.abs(speed) / FULL)
  return Math.sign(speed) * t * (2 - t)
}

/**
 * Text that leans and stretches with the speed of the scroll, the way type smears past a moving
 * camera, and settles upright once the page stops. Scroll up and it leans the other way. It only
 * runs while on screen and while the page moves, and stays still with reduced motion.
 */
function ScrollVelocityText({
  asChild,
  intensity = 1,
  className,
  ...props
}: ScrollVelocityTextProps) {
  const ref = React.useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { once: false, amount: 0 })
  const reduced = useReducedMotion()

  React.useEffect(() => {
    const el = ref.current
    if (!el || !inView || reduced || !intensity) return
    const scroller = scrollParent(el)
    const read = () => (scroller ? scroller.scrollTop : window.scrollY)
    let lastY = read()
    let last = 0
    let speed = 0
    let frame = 0

    const tick = (now: number) => {
      // At least one frame's time, so the first frame after a pause does not read a huge speed.
      const dt = Math.min(Math.max((now - last) / 1000, 1 / 120), 0.1)
      last = now
      const y = read()
      const raw = (y - lastY) / dt
      lastY = y
      // Smooth the speed: it follows the scroll and eases back to zero once it stops.
      speed += (raw - speed) * (1 - Math.exp(-dt * 6))
      if (raw === 0 && Math.abs(speed) < 4) {
        el.style.removeProperty('transform')
        frame = 0
        return
      }
      const v = lean(speed) * intensity
      el.style.transform = `skewY(${(v * -6).toFixed(2)}deg) scaleY(${(1 + Math.abs(v) * 0.15).toFixed(3)})`
      frame = requestAnimationFrame(tick)
    }
    const onScroll = () => {
      if (frame) return
      last = performance.now()
      frame = requestAnimationFrame(tick)
    }
    const target = scroller ?? window
    target.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      target.removeEventListener('scroll', onScroll)
      cancelAnimationFrame(frame)
      el.style.removeProperty('transform')
    }
  }, [inView, reduced, intensity])

  const Comp = asChild ? Slot.Root : 'div'
  return (
    <Comp
      ref={ref}
      data-slot="scroll-velocity-text"
      className={cn('origin-center', className)}
      {...props}
    />
  )
}

export { ScrollVelocityText }
