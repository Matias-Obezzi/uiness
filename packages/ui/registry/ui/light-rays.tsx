'use client'

import * as React from 'react'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { cn } from '@/lib/utils'

/** How wide the fan of beams opens, in degrees. */
const SPREAD = 80

/** Where the source sits in the box, and which way the fan points (0 is up, clockwise). */
const ORIGINS = {
  top: { left: '50%', top: '-8%', aim: 180 },
  'top-left': { left: '-4%', top: '-6%', aim: 135 },
  'top-right': { left: '104%', top: '-6%', aim: 225 },
  pointer: { left: '50%', top: '-8%', aim: 180 },
} as const

// Seeded, so the server and the browser draw the same beams and motes.
const rand = (n: number) => {
  const s = Math.sin(n * 12.9898) * 43758.5453
  return s - Math.floor(s)
}

/** A fan of soft beams of uneven width and strength, pointing up from the center of its box. */
function beams(color: string, seed: number) {
  const parts: [number, number, number][] = []
  let at = 0
  for (let i = 0; i < 7; i++) {
    const width = 6 + rand(seed + i) * 10
    parts.push([at, width, 12 + rand(seed + i + 40) * 22])
    at += width + 1 + rand(seed + i + 80) * 5
  }
  const k = SPREAD / at
  const stops = parts.flatMap(([a, w, alpha]) => [
    `transparent ${(a * k).toFixed(2)}deg`,
    `color-mix(in oklab, ${color} ${alpha.toFixed(0)}%, transparent) ${((a + w / 2) * k).toFixed(2)}deg`,
    `transparent ${((a + w) * k).toFixed(2)}deg`,
  ])
  return `conic-gradient(from ${-SPREAD / 2}deg at 50% 50%, ${stops.join(', ')}, transparent ${SPREAD}deg)`
}

export interface LightRaysProps extends React.ComponentProps<'div'> {
  /**
   * Where the light comes from: above the top edge, a top corner, or above the top edge sliding
   * softly toward the pointer. Default 'top'.
   */
  origin?: keyof typeof ORIGINS
  /** Any CSS color for the beams and the dust. Default the primary color. */
  color?: string
  /** How many motes of dust float in the beams. 0 for none. Default 24. */
  dust?: number
}

/**
 * Volumetric light: soft beams fan out from a source, sway slowly and fade with distance, with
 * motes of dust drifting through them. Two CSS conic gradients and a few dots, moved only by
 * transforms and opacity, so it stays cheap on slow devices. It pauses off screen and holds
 * still with reduced motion. Absolutely positioned: give the parent `relative`.
 */
function LightRays({
  origin = 'top',
  color = 'var(--primary)',
  dust = 24,
  className,
  ...props
}: LightRaysProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const source = React.useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  const { left, top, aim } = ORIGINS[origin]

  // `dust` changes which motes there are to animate.
  // biome-ignore lint/correctness/useExhaustiveDependencies: see above
  React.useEffect(() => {
    const box = root.current
    const light = source.current
    if (!box || !light) return
    const animations: Animation[] = []
    if (!reduced && typeof light.animate === 'function') {
      light.querySelectorAll<HTMLElement>('[data-beam]').forEach((beam, i) => {
        animations.push(
          beam.animate([{ transform: 'rotate(-2.5deg)' }, { transform: 'rotate(2.5deg)' }], {
            duration: i ? 13000 : 9000,
            direction: i ? 'alternate-reverse' : 'alternate',
            easing: 'ease-in-out',
            iterations: Number.POSITIVE_INFINITY,
          }),
        )
      })
      light.querySelectorAll<HTMLElement>('[data-mote]').forEach((mote, i) => {
        const duration = 7000 + rand(i + 300) * 8000
        animations.push(
          mote.animate(
            [
              { transform: 'translate(0, 0)', opacity: 0 },
              { opacity: 1, offset: 0.3 },
              { opacity: 1, offset: 0.7 },
              {
                transform: `translate(${(rand(i + 400) - 0.5) * 60}px, ${(rand(i + 500) - 0.5) * 60}px)`,
                opacity: 0,
              },
            ],
            {
              duration,
              delay: -rand(i + 600) * duration,
              easing: 'ease-in-out',
              iterations: Number.POSITIVE_INFINITY,
            },
          ),
        )
      })
    }
    const seen =
      typeof IntersectionObserver === 'undefined'
        ? null
        : new IntersectionObserver(([entry]) => {
            for (const a of animations) {
              if (entry?.isIntersecting) a.play()
              else a.pause()
            }
          })
    seen?.observe(box)

    const area = box.parentElement
    const follow = (event: PointerEvent) => {
      const rect = box.getBoundingClientRect()
      light.style.translate = `${event.clientX - rect.left - rect.width / 2}px 0`
    }
    const reset = () => {
      light.style.translate = ''
    }
    if (origin === 'pointer' && area) {
      area.addEventListener('pointermove', follow)
      area.addEventListener('pointerleave', reset)
    }
    return () => {
      for (const a of animations) a.cancel()
      seen?.disconnect()
      area?.removeEventListener('pointermove', follow)
      area?.removeEventListener('pointerleave', reset)
      reset()
    }
  }, [origin, dust, reduced])

  return (
    <div
      ref={root}
      aria-hidden
      data-slot="light-rays"
      className={cn(
        'pointer-events-none absolute inset-0 @container-[size] overflow-hidden',
        className,
      )}
      {...props}
    >
      {/* A square twice the box's longer side, centered on the source, so beams reach every corner. */}
      <div
        ref={source}
        data-slot="light-rays-source"
        className="absolute -mt-[100cqmax] -ml-[100cqmax] size-[200cqmax] transition-[translate] duration-1000 ease-out motion-reduce:transition-none"
        style={{
          left,
          top,
          rotate: `${aim}deg`,
          maskImage: 'radial-gradient(closest-side, #000, transparent)',
          // A glow at the source over a faint haze filling the whole fan.
          background: `radial-gradient(closest-side, color-mix(in oklab, ${color} 35%, transparent), transparent 14%), conic-gradient(from ${-SPREAD / 2}deg at 50% 50%, transparent, color-mix(in oklab, ${color} 14%, transparent) ${SPREAD / 2}deg, transparent ${SPREAD}deg)`,
        }}
      >
        <div data-beam className="absolute inset-0" style={{ background: beams(color, 1) }} />
        <div
          data-beam
          className="absolute inset-0 opacity-60"
          style={{ background: beams(color, 7) }}
        />
        {Array.from({ length: dust }, (_, i) => {
          // Inside the fan, between near the source and two thirds of the way out.
          const angle = ((rand(i + 100) - 0.5) * SPREAD * Math.PI) / 180
          const r = 4 + rand(i + 200) * 30
          const size = 1.5 + rand(i + 700) * 2.5
          return (
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: motes are identical and never reorder
              key={i}
              data-mote
              className="absolute rounded-full"
              style={{
                left: `${(50 + r * Math.sin(angle)).toFixed(2)}%`,
                top: `${(50 - r * Math.cos(angle)).toFixed(2)}%`,
                width: size,
                height: size,
                background: color,
                opacity: 0.4 + rand(i + 800) * 0.5,
                boxShadow: `0 0 ${size * 2}px ${color}`,
              }}
            />
          )
        })}
      </div>
    </div>
  )
}

export { LightRays }
