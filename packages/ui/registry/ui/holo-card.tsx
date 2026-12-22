'use client'

import * as React from 'react'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { cn } from '@/lib/utils'

// White specks from thresholded noise: the glitter in the foil, with no image file to ship.
const SPARKLE = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 14 0 0 0 -9'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`

const FOIL =
  'repeating-linear-gradient(115deg, hsl(0 100% 72%) 0%, hsl(50 100% 70%) 5%, hsl(140 90% 68%) 10%, hsl(190 100% 70%) 15%, hsl(260 100% 75%) 20%, hsl(320 100% 72%) 25%, hsl(360 100% 72%) 30%)'

/** iOS asks before it shares the device's tilt; other browsers just send it. */
type PermissionedOrientation = typeof DeviceOrientationEvent & {
  requestPermission?: () => Promise<'granted' | 'denied'>
}

export interface HoloCardProps extends React.ComponentProps<'div'> {
  /** Largest rotation in degrees. Default 14. */
  max?: number
  /**
   * Also follow the device's tilt on phones. Off by default; on iOS the first tap on the card
   * asks for permission. Default false.
   */
  orientation?: boolean
}

/**
 * A holographic foil card: a rainbow foil, glitter and a glare that shift with the pointer
 * while the card tilts in 3D. Put anything inside, such as a trading or membership card.
 * Reduced motion keeps it flat, and reduced transparency drops the foil layers.
 */
function HoloCard({
  max = 14,
  orientation = false,
  className,
  style,
  children,
  onPointerMove,
  onPointerLeave,
  ...props
}: HoloCardProps) {
  const ref = React.useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  const [active, setActive] = React.useState(false)

  /** Places the light at `px`, `py`, from 0 to 1 across the card. */
  const aim = React.useCallback(
    (px: number, py: number) => {
      const el = ref.current
      if (!el) return
      const x = Math.min(1, Math.max(0, px))
      const y = Math.min(1, Math.max(0, py))
      el.style.setProperty('--holo-x', `${(x * 100).toFixed(1)}%`)
      el.style.setProperty('--holo-y', `${(y * 100).toFixed(1)}%`)
      el.style.setProperty('--tilt-x', reduced ? '0deg' : `${((y - 0.5) * -2 * max).toFixed(2)}deg`)
      el.style.setProperty('--tilt-y', reduced ? '0deg' : `${((x - 0.5) * 2 * max).toFixed(2)}deg`)
    },
    [max, reduced],
  )

  const [granted, setGranted] = React.useState(false)
  React.useEffect(() => {
    if (!orientation || reduced || typeof DeviceOrientationEvent === 'undefined') return
    const ask = (DeviceOrientationEvent as PermissionedOrientation).requestPermission
    const el = ref.current
    if (ask && !granted) {
      // On a click, not a press: iOS only asks from a gesture that counts as user activation.
      const request = () => {
        ask
          .call(DeviceOrientationEvent)
          .then((answer) => setGranted(answer === 'granted'))
          .catch(() => {})
      }
      el?.addEventListener('click', request, { once: true })
      return () => el?.removeEventListener('click', request)
    }
    // Upright in the hand is about 45 degrees forward; tilting 30 either way spans the card.
    const tilt = (e: DeviceOrientationEvent) => {
      if (e.gamma === null || e.beta === null) return
      aim(0.5 + e.gamma / 60, 0.5 + (e.beta - 45) / 60)
      setActive(true)
    }
    window.addEventListener('deviceorientation', tilt)
    return () => window.removeEventListener('deviceorientation', tilt)
  }, [orientation, reduced, granted, aim])

  return (
    <div data-slot="holo-card-scene" className="[perspective:1000px]">
      <div
        ref={ref}
        data-slot="holo-card"
        data-active={active ? '' : undefined}
        className={cn(
          'group/holo relative isolate overflow-hidden rounded-xl border bg-card text-card-foreground shadow-sm transition-transform ease-out [transform-style:preserve-3d] motion-reduce:transform-none data-active:shadow-xl',
          className,
        )}
        style={{
          transform: 'rotateX(var(--tilt-x, 0deg)) rotateY(var(--tilt-y, 0deg))',
          transitionDuration: active ? '80ms' : '500ms',
          ...style,
        }}
        onPointerMove={(e) => {
          onPointerMove?.(e)
          const rect = e.currentTarget.getBoundingClientRect()
          aim((e.clientX - rect.left) / rect.width, (e.clientY - rect.top) / rect.height)
          if (!active) setActive(true)
        }}
        onPointerLeave={(e) => {
          onPointerLeave?.(e)
          aim(0.5, 0.5)
          setActive(false)
        }}
        {...props}
      >
        {children}
        {/* Decoration over the content, out of the way of the pointer and screen readers. */}
        <div
          aria-hidden
          data-slot="holo-card-foil"
          className="pointer-events-none absolute inset-0 opacity-25 mix-blend-color-dodge transition-opacity duration-300 group-data-active/holo:opacity-60 [@media(prefers-reduced-transparency:reduce)]:hidden"
          style={{
            backgroundImage: `${SPARKLE}, ${FOIL}`,
            backgroundSize: '160px 160px, 300% 300%',
            backgroundPosition:
              'calc(var(--holo-x, 50%) * 0.4) calc(var(--holo-y, 50%) * 0.4), var(--holo-x, 50%) var(--holo-y, 50%)',
            maskImage:
              'radial-gradient(farthest-corner circle at var(--holo-x, 50%) var(--holo-y, 50%), #000 10%, rgb(0 0 0 / 0.35) 90%)',
          }}
        />
        <div
          aria-hidden
          data-slot="holo-card-glare"
          className="pointer-events-none absolute inset-0 opacity-0 mix-blend-overlay transition-opacity duration-300 group-data-active/holo:opacity-100 [@media(prefers-reduced-transparency:reduce)]:hidden"
          style={{
            background:
              'radial-gradient(farthest-corner circle at var(--holo-x, 50%) var(--holo-y, 50%), rgb(255 255 255 / 0.8) 0%, rgb(255 255 255 / 0.15) 35%, rgb(0 0 0 / 0.4) 100%)',
          }}
        />
      </div>
    </div>
  )
}

export { HoloCard }
