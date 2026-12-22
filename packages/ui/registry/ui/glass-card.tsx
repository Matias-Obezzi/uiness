'use client'

import type * as React from 'react'
import { cn } from '@/lib/utils'

/**
 * Higher layers sit closer: more frost, a thicker tint and a deeper shadow. The tint never goes
 * under 65% of the theme background, the least that keeps `text-foreground` at 4.5:1 over pure
 * black or white behind the glass, in light and dark themes, with the highlight on top.
 */
const DEPTHS = {
  1: { blur: 12, tint: 65, shadow: '0 8px 24px -12px rgb(0 0 0 / 0.3)' },
  2: { blur: 18, tint: 72, shadow: '0 16px 40px -16px rgb(0 0 0 / 0.35)' },
  3: { blur: 24, tint: 80, shadow: '0 28px 64px -20px rgb(0 0 0 / 0.45)' },
} as const

const NOISE = `url("data:image/svg+xml,${encodeURIComponent(
  "<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='3' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>",
)}")`

export interface GlassCardProps extends React.ComponentProps<'div'> {
  /** How high the card floats, 1 to 3, for glass stacked on glass. Default 1. */
  depth?: 1 | 2 | 3
}

/**
 * A frosted glass surface: what is behind it is blurred and saturated under a tint of the
 * theme, with grain so the blur does not band, a hairline gradient rim, an inner shadow, and a
 * highlight that follows the pointer. It turns solid when the user asks for less transparency
 * or more contrast, and where the browser has no backdrop-filter.
 */
function GlassCard({
  depth = 1,
  className,
  style,
  onPointerMove,
  onPointerLeave,
  children,
  ...props
}: GlassCardProps) {
  const { blur, tint, shadow } = DEPTHS[depth]
  return (
    <div
      data-slot="glass-card"
      data-depth={depth}
      onPointerMove={(event) => {
        onPointerMove?.(event)
        const el = event.currentTarget
        const box = el.getBoundingClientRect()
        el.style.setProperty('--glass-x', `${event.clientX - box.left}px`)
        el.style.setProperty('--glass-y', `${event.clientY - box.top}px`)
      }}
      onPointerLeave={(event) => {
        onPointerLeave?.(event)
        event.currentTarget.style.removeProperty('--glass-x')
        event.currentTarget.style.removeProperty('--glass-y')
      }}
      className={cn(
        'relative isolate overflow-hidden rounded-2xl bg-(--glass-bg) text-foreground',
        '[-webkit-backdrop-filter:blur(var(--glass-blur))_saturate(1.6)] [backdrop-filter:blur(var(--glass-blur))_saturate(1.6)]',
        // The rim: a gradient one pixel wide, cut out of a full layer with a mask.
        'before:pointer-events-none before:absolute before:inset-0 before:rounded-[inherit] before:bg-linear-to-br before:from-white/60 before:via-white/10 before:to-white/30 before:p-px before:[mask-clip:content-box,border-box] before:[mask-composite:exclude] before:[mask-image:linear-gradient(#000_0_0),linear-gradient(#000_0_0)]',
        // The specular highlight, under the content; it rests near the top left.
        'after:pointer-events-none after:absolute after:inset-0 after:-z-10 after:bg-[radial-gradient(circle_at_var(--glass-x,25%)_var(--glass-y,0%),rgb(255_255_255/0.1),transparent_50%)]',
        // Solid for reduced transparency, more contrast, and browsers without backdrop-filter.
        'contrast-more:bg-background contrast-more:[backdrop-filter:none] contrast-more:[-webkit-backdrop-filter:none] contrast-more:after:hidden',
        '[@media(prefers-reduced-transparency:reduce)]:bg-background [@media(prefers-reduced-transparency:reduce)]:[backdrop-filter:none] [@media(prefers-reduced-transparency:reduce)]:[-webkit-backdrop-filter:none] [@media(prefers-reduced-transparency:reduce)]:after:hidden',
        '[@supports_not_((backdrop-filter:blur(1px))_or_(-webkit-backdrop-filter:blur(1px)))]:bg-background',
        className,
      )}
      style={
        {
          '--glass-bg': `color-mix(in oklab, var(--background) ${tint}%, transparent)`,
          '--glass-blur': `${blur}px`,
          boxShadow: `inset 0 1px 0 rgb(255 255 255 / 0.3), inset 0 -16px 24px -20px rgb(0 0 0 / 0.15), ${shadow}`,
          ...style,
        } as React.CSSProperties
      }
      {...props}
    >
      <span
        aria-hidden
        data-slot="glass-card-grain"
        className="pointer-events-none absolute inset-0 -z-10 opacity-[0.06] mix-blend-overlay"
        style={{ backgroundImage: NOISE }}
      />
      {children}
    </div>
  )
}

export { GlassCard }
