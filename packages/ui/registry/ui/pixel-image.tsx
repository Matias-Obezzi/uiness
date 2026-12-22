'use client'

import * as React from 'react'
import { useInView } from '@/hooks/use-in-view'
import { useMotionReady } from '@/hooks/use-motion-ready'
import { cn } from '@/lib/utils'

export interface PixelImageProps extends Omit<React.ComponentProps<'div'>, 'children'> {
  src: string
  /** What the picture shows, for screen readers. */
  alt: string
  /** Sharpen once it scrolls into view, or while the pointer is over it. Default 'view'. */
  trigger?: 'view' | 'hover'
  /** With the 'view' trigger, the pointer turns it back into big pixels. Default false. */
  pixelateOnHover?: boolean
  /** Steps from the biggest pixels to sharp; each halves the pixel size. Default 6. */
  steps?: number
  /** Milliseconds from the biggest pixels to sharp. Default 1000. */
  duration?: number
}

/**
 * An image that sharpens from big pixels in steps, each halving the pixel size, when it comes
 * into view or on hover. A real `img` sits underneath, so the picture, its alt text and the
 * page without JavaScript are as usual; the pixels are a canvas laid over it.
 */
function PixelImage({
  src,
  alt,
  trigger = 'view',
  pixelateOnHover = false,
  steps = 6,
  duration = 1000,
  className,
  onPointerEnter,
  onPointerLeave,
  ...props
}: PixelImageProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const img = React.useRef<HTMLImageElement>(null)
  const canvas = React.useRef<HTMLCanvasElement>(null)
  const inView = useInView(root, { amount: 0.4 })
  const ready = useMotionReady(root)
  const [hover, setHover] = React.useState(false)
  const [loaded, setLoaded] = React.useState(0)

  // Pixels at rest: with reduced motion never, and never over a picture the reader already saw.
  const pixelated =
    ready !== 'idle' &&
    (trigger === 'hover' ? !hover : (ready === 'armed' && !inView) || (pixelateOnHover && hover))
  const target = pixelated ? steps : 0
  // From 0, sharp, to `steps`, the biggest pixels.
  const [level, setLevel] = React.useState(target)
  // Arming lands before the first paint, so a client-rendered page never flashes the sharp image.
  const [armedAt, setArmedAt] = React.useState(ready)
  if (armedAt !== ready) {
    setArmedAt(ready)
    setLevel(target)
  }

  React.useEffect(() => {
    if (level === target) return
    const id = setTimeout(
      () => setLevel((l) => l + Math.sign(target - l)),
      duration / Math.max(1, steps),
    )
    return () => clearTimeout(id)
  }, [level, target, duration, steps])

  // `loaded` only asks for a fresh paint once the image is in.
  // biome-ignore lint/correctness/useExhaustiveDependencies: see above
  React.useEffect(() => {
    const c = canvas.current
    const ctx = c?.getContext('2d')
    const image = img.current
    if (!c || !ctx || !image || level === 0) return
    const paint = () => {
      const w = c.clientWidth
      const h = c.clientHeight
      const iw = image.naturalWidth
      const ih = image.naturalHeight
      if (!w || !h || !iw || !ih) return
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      c.width = Math.round(w * dpr)
      c.height = Math.round(h * dpr)
      // The long side is 4 pixels across at the top step, doubling with every step down.
      const across = 4 * 2 ** (steps - level)
      const cols = Math.max(1, Math.round((across * w) / Math.max(w, h)))
      const rows = Math.max(1, Math.round((across * h) / Math.max(w, h)))
      const off = document.createElement('canvas')
      off.width = cols
      off.height = rows
      const o = off.getContext('2d')
      if (!o) return
      // Like object-fit: cover.
      const scale = Math.max(cols / iw, rows / ih)
      o.drawImage(image, (cols - iw * scale) / 2, (rows - ih * scale) / 2, iw * scale, ih * scale)
      ctx.imageSmoothingEnabled = false
      ctx.drawImage(off, 0, 0, c.width, c.height)
    }
    paint()
    const resize = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(paint)
    resize?.observe(c)
    return () => resize?.disconnect()
  }, [level, steps, loaded])

  return (
    <div
      ref={root}
      data-slot="pixel-image"
      data-level={level}
      className={cn('relative overflow-hidden', className)}
      onPointerEnter={(e) => {
        onPointerEnter?.(e)
        setHover(true)
      }}
      onPointerLeave={(e) => {
        onPointerLeave?.(e)
        setHover(false)
      }}
      {...props}
    >
      <img
        ref={img}
        src={src}
        alt={alt}
        onLoad={() => setLoaded((n) => n + 1)}
        className="size-full object-cover"
      />
      <canvas
        ref={canvas}
        aria-hidden
        className={cn('pointer-events-none absolute inset-0 size-full', level === 0 && 'invisible')}
      />
    </div>
  )
}

export { PixelImage }
