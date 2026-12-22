'use client'

import * as React from 'react'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import {
  observeScrollProgress,
  type ScrollDriver,
  useScrollDriver,
} from '@/hooks/use-scroll-driver'
import { cn } from '@/lib/utils'

/**
 * Where each image sits, as percentages of the sticky view, and how much it grows. The first is
 * the center one: a quarter of the view, so growing four times fills it. The others grow more,
 * and since every layer scales from the middle, the further out an image sits the faster it flies
 * off the edge.
 */
const slots = [
  { w: 25, h: 25, x: 0, y: 0, scale: 4 },
  { w: 35, h: 30, x: 5, y: -30, scale: 5 },
  { w: 20, h: 45, x: -25, y: -10, scale: 6 },
  { w: 25, h: 25, x: 27.5, y: 0, scale: 5 },
  { w: 20, h: 25, x: 5, y: 27.5, scale: 6 },
  { w: 30, h: 25, x: -22.5, y: 27.5, scale: 8 },
  { w: 15, h: 15, x: 25, y: 22.5, scale: 9 },
]

export interface ZoomParallaxProps extends React.ComponentProps<'div'> {
  /** Up to seven image sources. The first is the one in the middle that grows to fill the view. */
  images: string[]
  /**
   * What drives it. `css` runs on CSS scroll-driven animations, without JavaScript; `js` measures
   * the scroll in JavaScript. `auto` uses CSS where it can and JavaScript elsewhere. Default `auto`.
   */
  driver?: ScrollDriver
  /** Classes for every image. */
  imageClassName?: string
}

/**
 * A collage that zooms as you scroll through it. The section sticks to the top of the viewport
 * while the middle image grows to fill it and the ones around it grow faster and fly out past the
 * edges. Its height sets how long the zoom lasts: three viewports by default, set your own with
 * a height class. The images are decorative. With reduced motion the collage sits still and the
 * section is one viewport tall.
 */
function ZoomParallax({
  images,
  driver = 'auto',
  imageClassName,
  className,
  style,
  ...props
}: ZoomParallaxProps) {
  const ref = React.useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  const mode = useScrollDriver(ref, driver)
  const css = mode === 'css'

  React.useEffect(() => {
    const el = ref.current
    if (!el || css || reduced) return
    const stop = observeScrollProgress(el, { offset: ['start start', 'end end'] }, (progress) => {
      el.style.setProperty('--zoom-parallax-progress', progress.toFixed(4))
    })
    return () => {
      stop()
      el.style.removeProperty('--zoom-parallax-progress')
    }
  }, [css, reduced])

  return (
    <div
      ref={ref}
      data-slot="zoom-parallax"
      data-driver={mode}
      className={cn('relative h-[300vh] motion-reduce:h-auto', className)}
      style={{
        // Inset 0: `auto` would take the page's scroll-padding and start early, unlike the JS driver.
        ...(css && { viewTimeline: '--zoom-parallax block', viewTimelineInset: '0px' }),
        ...style,
      }}
      {...props}
    >
      <div data-slot="zoom-parallax-view" className="sticky top-0 h-svh overflow-hidden">
        {images.slice(0, slots.length).map((src, i) => {
          const slot = slots[i] as (typeof slots)[number]
          return (
            <div
              // biome-ignore lint/suspicious/noArrayIndexKey: layers are positional
              key={i}
              data-slot="zoom-parallax-layer"
              className={cn(
                'absolute inset-0 flex items-center justify-center will-change-transform',
                css &&
                  'motion-safe:supports-[animation-timeline:view()]:[animation-name:zoom-parallax]',
              )}
              style={
                {
                  '--zoom-parallax-scale': slot.scale,
                  // Before any scroll is measured, and with reduced motion, the progress reads 0.
                  scale: `calc(1 + ${slot.scale - 1} * var(--zoom-parallax-progress, 0))`,
                  ...(css && {
                    animationTimeline: '--zoom-parallax',
                    animationRange: 'contain',
                    animationDuration: 'auto',
                    animationFillMode: 'both',
                    animationTimingFunction: 'linear',
                  }),
                } as React.CSSProperties
              }
            >
              <img
                src={src}
                alt=""
                className={cn('relative object-cover', imageClassName)}
                style={{
                  width: `${slot.w}%`,
                  height: `${slot.h}%`,
                  left: `${slot.x}%`,
                  top: `${slot.y}%`,
                }}
              />
            </div>
          )
        })}
      </div>
    </div>
  )
}

export { ZoomParallax }
