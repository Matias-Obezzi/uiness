'use client'

import * as React from 'react'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { cn } from '@/lib/utils'

export interface ImageTrailProps extends React.ComponentProps<'div'> {
  /** Image sources, shown one after another round and round. */
  images: string[]
  /** Pixels the pointer travels between two images. Default 80. */
  distance?: number
  /** Milliseconds an image lives, from popping in to gone. Default 1000. */
  duration?: number
  /** Classes for every image, for its size and shape. */
  imageClassName?: string
}

/**
 * An area that leaves a trail of images behind the pointer: each pops in at the cursor, tilted a
 * little, then shrinks and fades away. A new one comes every `distance` pixels travelled, so a
 * slow pointer leaves a sparse trail and a still one none. On touch screens the trail follows a
 * sideways drag; an up and down one still scrolls the page. The images are decorative and never
 * take clicks, so the children under them stay usable. With reduced motion there is no trail, only
 * the first image sitting still in the middle.
 */
function ImageTrail({
  images,
  distance = 80,
  duration = 1000,
  imageClassName,
  className,
  children,
  ...props
}: ImageTrailProps) {
  const ref = React.useRef<HTMLDivElement>(null)
  const layerRef = React.useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  const imageClasses = cn(
    'pointer-events-none absolute w-32 aspect-[3/4] rounded-lg object-cover shadow-lg',
    imageClassName,
  )
  // Read in the handler, so new images or classes do not reset the trail.
  const latest = React.useRef({ images, imageClasses })
  React.useLayoutEffect(() => {
    latest.current = { images, imageClasses }
  })

  React.useEffect(() => {
    const root = ref.current
    const layer = layerRef.current
    if (!root || !layer || reduced) return
    let from: { x: number; y: number } | null = null
    let travelled = 0
    let next = 0

    const move = (e: PointerEvent) => {
      const rect = root.getBoundingClientRect()
      const at = { x: e.clientX - rect.left, y: e.clientY - rect.top }
      if (from) travelled += Math.hypot(at.x - from.x, at.y - from.y)
      from = at
      const { images: list, imageClasses: classes } = latest.current
      if (travelled < distance || list.length === 0) return
      travelled = 0
      const img = document.createElement('img')
      img.src = list[next % list.length] as string
      img.alt = ''
      img.className = classes
      img.style.left = `${at.x}px`
      img.style.top = `${at.y}px`
      next++
      layer.append(img)
      const tilt = `rotate(${(Math.random() * 30 - 15).toFixed(1)}deg)`
      const place = 'translate(-50%, -50%)'
      img
        .animate(
          [
            { opacity: 0, transform: `${place} ${tilt} scale(0.4)` },
            { opacity: 1, transform: `${place} ${tilt} scale(1)`, offset: 0.15 },
            { opacity: 0, transform: `${place} ${tilt} scale(0.6)` },
          ],
          { duration, easing: 'ease-out', fill: 'forwards' },
        )
        .finished.then(
          () => img.remove(),
          () => img.remove(),
        )
    }
    const leave = () => {
      from = null
    }

    root.addEventListener('pointermove', move)
    root.addEventListener('pointerleave', leave)
    root.addEventListener('pointercancel', leave)
    return () => {
      root.removeEventListener('pointermove', move)
      root.removeEventListener('pointerleave', leave)
      root.removeEventListener('pointercancel', leave)
      layer.replaceChildren()
    }
  }, [reduced, distance, duration])

  return (
    <div
      ref={ref}
      data-slot="image-trail"
      className={cn('relative touch-pan-y overflow-hidden', className)}
      {...props}
    >
      {children}
      {reduced && images[0] ? (
        <img
          src={images[0]}
          alt=""
          data-slot="image-trail-image"
          className={cn(imageClasses, 'top-1/2 left-1/2 -translate-1/2 -rotate-3')}
        />
      ) : null}
      {/* Filled by hand, never by React, so clearing it cannot remove anything React owns. */}
      <div
        ref={layerRef}
        aria-hidden
        data-slot="image-trail-layer"
        className="pointer-events-none absolute inset-0"
      />
    </div>
  )
}

export { ImageTrail }
