'use client'

import * as React from 'react'
import { Image } from '@/components/ui/image'
import { noise2, useCanvas } from '@/hooks/use-canvas'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { useLabels } from '@/lib/labels'
import { cn } from '@/lib/utils'

export interface GenerationPlaceholderLabels {
  /** Shown while the image is being made, and the name of the progress bar. */
  generating: string
}

export const defaultGenerationPlaceholderLabels: GenerationPlaceholderLabels = {
  generating: 'Generating…',
}

export interface GenerationPlaceholderProps extends Omit<React.ComponentProps<'div'>, 'children'> {
  /** The finished image. Until it has loaded, the noise stays. */
  src?: string
  /** Describes the image once it is there. */
  alt: string
  /** The image is being made: the noise moves and the caption shows. Default false. */
  loading?: boolean
  /** How far along, from 0 to 1. Without it the caption has no percentage. */
  progress?: number
  /** Width over height, like `16 / 9` or `'4 / 3'`. Default 1. */
  ratio?: number | string
  /** Words to use instead of the English ones. A `LabelsProvider` sets them for the whole app. */
  labels?: Partial<GenerationPlaceholderLabels>
}

/**
 * The slot for an image a model is making. While it works, a soft field of noise drifts with a
 * light sweeping over it, its grain getting finer as `progress` rises. When `src` arrives the
 * image does not pop in: it loads behind the noise, then the noise fades as the image refines
 * from coarse blocks to sharp, the `pixelate` reveal of `Image`. With reduced motion the noise
 * holds still and the image simply appears.
 */
function GenerationPlaceholder({
  src,
  alt,
  loading = false,
  progress,
  ratio = 1,
  labels: labelsProp,
  className,
  style,
  ...props
}: GenerationPlaceholderProps) {
  const labels = useLabels('generation-placeholder', defaultGenerationPlaceholderLabels, labelsProp)
  const reduced = useReducedMotion()
  const canvas = React.useRef<HTMLCanvasElement>(null)
  const [loadedSrc, setLoadedSrc] = React.useState<string | null>(null)
  const revealed = !!src && loadedSrc === src
  const noisy = !revealed && (loading || !!src)
  const busy = loading && !revealed
  const value = progress === undefined ? undefined : Math.min(1, Math.max(0, progress))

  useCanvas(
    canvas,
    ({ ctx, width, height, time }) => {
      // Coarse grain at the start, finer as it gets closer, like an image coming into focus.
      const cell = 26 - 18 * (value ?? 0.3)
      const t = time / 1600
      // A band of light crossing from corner to corner every couple of seconds.
      const sweep = ((time / 2200) % 1.6) - 0.3
      ctx.clearRect(0, 0, width, height)
      ctx.fillStyle = getComputedStyle(ctx.canvas).color
      for (let y = 0; y < height; y += cell) {
        for (let x = 0; x < width; x += cell) {
          const n = noise2(x / cell / 3 + t, y / cell / 3 - t * 0.6)
          const along = (x / width + y / height) / 2
          const light = Math.max(0, 1 - Math.abs(along - sweep) * 6)
          ctx.globalAlpha = 0.04 + ((n + 1) / 2) * 0.4 + light * 0.25
          ctx.fillRect(x, y, cell + 0.5, cell + 0.5)
        }
      }
      ctx.globalAlpha = 1
    },
    // Still, it is drawn again only when the progress changes.
    { animate: noisy, version: reduced ? value : undefined },
  )

  return (
    <div
      data-slot="generation-placeholder"
      data-state={revealed ? 'done' : busy ? 'loading' : 'idle'}
      aria-busy={busy || undefined}
      className={cn('relative isolate overflow-hidden rounded-lg bg-muted', className)}
      style={{ aspectRatio: String(ratio), ...style }}
      {...props}
    >
      {src && (
        <Image
          src={src}
          alt={alt}
          ratio={ratio}
          variant="pixelate"
          wrapperProps={{ style: { position: 'absolute', inset: 0 } }}
          onStatusChange={(status) => {
            if (status === 'loaded') setLoadedSrc(src)
          }}
        />
      )}
      {/* Blurred and a little larger than the box, so the cells read as a soft field. */}
      <canvas
        ref={canvas}
        className={cn(
          'pointer-events-none absolute -inset-3 size-[calc(100%+1.5rem)] text-foreground blur-[4px] transition-opacity duration-(--duration-slow,300ms)',
          !noisy && 'opacity-0',
        )}
      />
      {busy && (
        <div
          data-slot="generation-placeholder-caption"
          className="absolute inset-x-0 bottom-0 flex flex-col gap-2 p-3"
        >
          <span className="w-fit rounded-full bg-background/80 px-2.5 py-1 font-medium text-foreground text-xs tabular-nums backdrop-blur">
            {labels.generating}
            {value !== undefined && ` ${Math.round(value * 100)}%`}
          </span>
          {value !== undefined && (
            <div
              role="progressbar"
              aria-label={labels.generating}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(value * 100)}
              className="h-1 overflow-hidden rounded-full bg-background/50"
            >
              <div
                className="h-full origin-left bg-foreground/70 transition-transform duration-(--duration-normal,200ms)"
                style={{ transform: `scaleX(${value})` }}
              />
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export { GenerationPlaceholder }
