'use client'

import { Slot } from 'radix-ui'
import * as React from 'react'
import { cn } from '@/lib/utils'

export interface LiquidGlassProps extends React.ComponentProps<'div'> {
  /** Renders the child element as the glass instead of a div. */
  asChild?: boolean
  /** How much the glass frosts what is behind it, in pixels. Default 8. */
  blur?: number
  /** How far the glass bends what is behind it, in pixels. 0 turns it off. Default 24. */
  refraction?: number
  /** The color of the glass. Default the theme background, mostly see-through. */
  tint?: string
}

const noop = () => () => {}

// Only Chromium draws an SVG filter inside backdrop-filter; Safari and Firefox would drop the
// whole declaration, frost and all. userAgentData exists only in Chromium browsers.
const useSvgBackdrop = () =>
  React.useSyncExternalStore(
    noop,
    () => 'userAgentData' in navigator,
    () => false,
  )

/**
 * A surface of liquid glass: what is behind it is frosted, saturated and, in Chromium, bent by
 * an SVG displacement filter, under a thin tint of the theme and a bright rim. Elsewhere it is
 * frosted glass. It turns opaque when the user asks for less transparency or more contrast.
 */
function LiquidGlass({
  asChild = false,
  blur = 8,
  refraction = 24,
  tint,
  className,
  style,
  children,
  ...props
}: LiquidGlassProps) {
  const id = React.useId()
  const svg = useSvgBackdrop()
  const bend = refraction > 0
  const Comp = asChild ? Slot.Root : 'div'

  return (
    <Comp
      data-slot="liquid-glass"
      className={cn(
        'relative isolate bg-(--glass-tint) text-foreground [-webkit-backdrop-filter:var(--glass-filter)] [backdrop-filter:var(--glass-filter)]',
        'shadow-[inset_0_1px_0_0_rgb(255_255_255/0.5),inset_0_-1px_0_0_rgb(255_255_255/0.12),inset_0_0_0_1px_rgb(255_255_255/0.18),0_8px_32px_-8px_rgb(0_0_0/0.3)]',
        // The sheen: light caught on the top of the glass, painted under the content.
        'before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:rounded-[inherit] before:bg-linear-to-b before:from-white/25 before:via-transparent before:to-white/5',
        'contrast-more:bg-background contrast-more:before:hidden [@media(prefers-reduced-transparency:reduce)]:bg-background [@media(prefers-reduced-transparency:reduce)]:before:hidden',
        className,
      )}
      style={
        {
          '--glass-tint': tint ?? 'color-mix(in oklab, var(--background) 40%, transparent)',
          '--glass-filter': `blur(${blur}px) saturate(180%)${bend && svg ? ` url(#${id})` : ''}`,
          ...style,
        } as React.CSSProperties
      }
      {...props}
    >
      {bend && (
        <svg aria-hidden="true" className="pointer-events-none absolute size-0">
          <filter id={id} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
            <feTurbulence type="fractalNoise" baseFrequency="0.008 0.012" numOctaves={2} seed={3} />
            <feGaussianBlur stdDeviation="3" result="map" />
            <feDisplacementMap
              in="SourceGraphic"
              in2="map"
              scale={refraction}
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </svg>
      )}
      <Slot.Slottable>{children}</Slot.Slottable>
    </Comp>
  )
}

export { LiquidGlass }
