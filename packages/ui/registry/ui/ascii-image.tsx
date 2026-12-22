'use client'

import * as React from 'react'
import { useCanvas } from '@/hooks/use-canvas'
import { useInView } from '@/hooks/use-in-view'
import { cn } from '@/lib/utils'

/** Milliseconds the decode intro takes. */
const DECODE = 1400
const FONT = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace'

/**
 * The character for a cell. `ink` is how much of the cell should be covered, 0 to 1: the ramp
 * runs from the emptiest character to the fullest.
 */
export function asciiGlyph(ink: number, ramp: string) {
  const i = Math.round(Math.min(1, Math.max(0, ink)) * (ramp.length - 1))
  return ramp[i] ?? ' '
}

/** Cheap repeatable noise from 0 to 1, so every cell keeps its own settle time. */
const hash = (n: number) => {
  const s = Math.sin(n * 127.1) * 43758.5453
  return s - Math.floor(s)
}

export interface AsciiImageProps extends Omit<React.ComponentProps<'div'>, 'color'> {
  /** The image, or the video with `video`. Same origin, or CORS, so its pixels can be read. */
  src: string
  /** What the picture shows, for screen readers. */
  alt: string
  /** Treat `src` as a video, played muted and looped. Default false. */
  video?: boolean
  /** Font size, and so row height, in pixels. Default 10. */
  cell?: number
  /** Characters from emptiest to fullest. Default ` .:-=+*#%@`. */
  ramp?: string
  /** Paint every character in the colour of its spot in the source, instead of the text colour. Default false. */
  color?: boolean
  /** Characters scramble before settling when it first comes into view. Default true. */
  decode?: boolean
  /** Radius of the window under the pointer that shows the real picture, in pixels; 0 for none. Default 80. */
  lens?: number
}

/**
 * An image or a video drawn as live ASCII art: each monospace cell takes a character as full
 * as its spot is bright, against the text colour, so it reads in light and dark themes. Under
 * the pointer a lens shows the real picture through the characters.
 */
function AsciiImage({
  src,
  alt,
  video = false,
  cell = 10,
  ramp = ' .:-=+*#%@',
  color = false,
  decode = true,
  lens = 80,
  className,
  ...props
}: AsciiImageProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const canvas = React.useRef<HTMLCanvasElement>(null)
  const media = React.useRef<HTMLImageElement | HTMLVideoElement | null>(null)
  // The source read down to one sample per cell, cached by size and text colour.
  const grid = React.useRef<{
    key: string
    px: Uint8ClampedArray | null
    /** How full each cell's character is, 0 to 1. */
    fill: Float32Array
  } | null>(null)
  const started = React.useRef<number | null>(null)
  const [loaded, setLoaded] = React.useState(0)
  const [decoding, setDecoding] = React.useState(decode)
  const inView = useInView(root, { amount: 0.3 })

  React.useEffect(() => {
    grid.current = null
    if (video) {
      const v = document.createElement('video')
      v.muted = true
      v.loop = true
      v.playsInline = true
      v.onloadeddata = () => {
        media.current = v
        setLoaded((n) => n + 1)
      }
      v.src = src
      const still =
        typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
      if (!still) v.play().catch(() => {})
      return () => v.pause()
    }
    const img = new Image()
    img.onload = () => {
      media.current = img
      setLoaded((n) => n + 1)
    }
    img.src = src
  }, [src, video])

  useCanvas(
    canvas,
    ({ ctx, width, height, pointer, reduced }) => {
      const m = media.current
      if (!m) return
      const mw = m instanceof HTMLVideoElement ? m.videoWidth : m.naturalWidth
      const mh = m instanceof HTMLVideoElement ? m.videoHeight : m.naturalHeight
      if (!mw || !mh) return
      // Like object-fit: cover, in box pixels.
      const scale = Math.max(width / mw, height / mh)
      const cover = [
        (width - mw * scale) / 2,
        (height - mh * scale) / 2,
        mw * scale,
        mh * scale,
      ] as const

      ctx.font = `${cell}px ${FONT}`
      ctx.textBaseline = 'top'
      const colW = ctx.measureText('M').width || cell * 0.6
      const cols = Math.ceil(width / colW)
      const rows = Math.ceil(height / cell)
      const ink = getComputedStyle(ctx.canvas).color
      const key = `${cols}x${rows}:${ink}`
      if (!grid.current || grid.current.key !== key || m instanceof HTMLVideoElement) {
        const off = document.createElement('canvas')
        off.width = cols
        off.height = rows
        const c = off.getContext('2d', { willReadFrequently: true })
        let px: Uint8ClampedArray | null = null
        let lightInk = false
        const fill = new Float32Array(cols * rows)
        if (c) {
          // One pixel of the ink colour first, to learn whether the characters are light or dark.
          c.fillStyle = ink
          c.fillRect(0, 0, 1, 1)
          c.scale(cols / width, rows / height)
          try {
            lightInk = (c.getImageData(0, 0, 1, 1).data[0] ?? 0) > 127
            c.clearRect(0, 0, width, height)
            c.drawImage(m, ...cover)
            px = c.getImageData(0, 0, cols, rows).data
            let lo = 1
            let hi = 0
            for (let i = 0; i < fill.length; i++) {
              const v =
                (0.299 * (px[i * 4] ?? 0) +
                  0.587 * (px[i * 4 + 1] ?? 0) +
                  0.114 * (px[i * 4 + 2] ?? 0)) /
                255
              fill[i] = v
              lo = Math.min(lo, v)
              hi = Math.max(hi, v)
            }
            // Stretched to the full ramp, so a flat, low-contrast picture still gets every character.
            // Light characters fill where the picture is bright, dark ones where it is dark.
            for (let i = 0; i < fill.length; i++) {
              const v = hi > lo ? ((fill[i] ?? 0) - lo) / (hi - lo) : 0.5
              fill[i] = lightInk ? v : 1 - v
            }
          } catch {
            // A cross-origin source without CORS can't be read: show it as it is.
            px = null
          }
        }
        grid.current = { key, px, fill }
      }

      ctx.clearRect(0, 0, width, height)
      const { px, fill } = grid.current
      if (!px) {
        ctx.drawImage(m, ...cover)
        return
      }
      if (started.current === null && inView) started.current = performance.now()
      const elapsed = started.current === null ? 0 : performance.now() - started.current
      const progress = !decode || reduced ? 1 : Math.min(1, elapsed / DECODE)
      if (progress >= 1 && decoding) setDecoding(false)
      const tick = Math.floor(elapsed / 60)

      ctx.fillStyle = ink
      for (let y = 0; y < rows; y++) {
        let line = ''
        for (let x = 0; x < cols; x++) {
          const i = y * cols + x
          const glyph =
            progress < 1 && hash(i) * 0.8 >= progress
              ? asciiGlyph(hash(i + tick * 7919), ramp.trimStart() || ramp)
              : asciiGlyph(fill[i] ?? 0, ramp)
          if (color) {
            ctx.fillStyle = `rgb(${px[i * 4]} ${px[i * 4 + 1]} ${px[i * 4 + 2]})`
            ctx.fillText(glyph, x * colW, y * cell)
          } else line += glyph
        }
        if (!color) ctx.fillText(line, 0, y * cell)
      }

      if (lens > 0 && pointer && progress >= 1) {
        ctx.save()
        ctx.beginPath()
        ctx.arc(pointer.x, pointer.y, lens, 0, Math.PI * 2)
        ctx.clip()
        ctx.clearRect(0, 0, width, height)
        ctx.drawImage(m, ...cover)
        ctx.restore()
        ctx.strokeStyle = ink
        ctx.globalAlpha = 0.4
        ctx.beginPath()
        ctx.arc(pointer.x, pointer.y, lens, 0, Math.PI * 2)
        ctx.stroke()
        ctx.globalAlpha = 1
      }
    },
    // Every frame only while decoding or playing; otherwise on pointer moves and resizes.
    { animate: decoding || video, version: `${loaded}:${inView}` },
  )

  return (
    <div
      ref={root}
      role="img"
      aria-label={alt}
      data-slot="ascii-image"
      className={cn('relative overflow-hidden text-foreground', className)}
      {...props}
    >
      <canvas ref={canvas} aria-hidden className="absolute inset-0 size-full" />
    </div>
  )
}

export { AsciiImage }
