'use client'

import * as React from 'react'
import { Shimmer } from '@/components/ui/shimmer'
import { useLabels } from '@/lib/labels'
import { cn } from '@/lib/utils'

export interface ThinkingLoaderLabels {
  /** The label when no `phrases` are given. */
  working: string
  /** The time since it appeared, after the label. */
  elapsed: (seconds: number) => string
}

export const defaultThinkingLoaderLabels: ThinkingLoaderLabels = {
  working: 'Working…',
  elapsed: (seconds) => `${seconds}s`,
}

export interface ThinkingLoaderProps extends Omit<React.ComponentProps<'div'>, 'children'> {
  /** What the agent is doing. One phrase for a fixed label; several take turns. */
  phrases?: string[]
  /** Milliseconds each phrase stays before the next. Default 3000. */
  interval?: number
  /** Show the seconds since it appeared. */
  elapsed?: boolean
  /** Words to use instead of the English ones. A `LabelsProvider` sets them for the whole app. */
  labels?: Partial<ThinkingLoaderLabels>
}

const RAYS = [0, 1, 2, 3, 4, 5, 6, 7]

/**
 * "The agent is working": an eight-ray spinner next to a shimmering label that can take turns
 * through phrases like "Reading files…" and "Searching…". The spinner is pure CSS, every ray
 * running the same fade a step later than the last, so it moves before JavaScript loads.
 */
function ThinkingLoader({
  phrases: phrasesProp,
  interval = 3000,
  elapsed = false,
  labels: labelsProp,
  className,
  ...props
}: ThinkingLoaderProps) {
  const labels = useLabels('thinking-loader', defaultThinkingLoaderLabels, labelsProp)
  const phrases = phrasesProp?.length ? phrasesProp : [labels.working]
  const [step, setStep] = React.useState(0)
  const [seconds, setSeconds] = React.useState(0)
  const current = step % phrases.length

  React.useEffect(() => {
    if (phrases.length < 2) return
    const timer = window.setInterval(() => setStep((s) => s + 1), interval)
    return () => window.clearInterval(timer)
  }, [phrases.length, interval])

  React.useEffect(() => {
    if (!elapsed) return
    const start = Date.now()
    const timer = window.setInterval(
      () => setSeconds(Math.floor((Date.now() - start) / 1000)),
      1000,
    )
    return () => window.clearInterval(timer)
  }, [elapsed])

  return (
    <div
      role="status"
      data-slot="thinking-loader"
      className={cn('flex min-w-0 items-center gap-2 text-muted-foreground text-sm', className)}
      {...props}
    >
      <span aria-hidden="true" className="relative size-4 shrink-0">
        {/* With reduced motion the rays give way to three still dots: no spin, no fade. */}
        <span className="contents motion-reduce:hidden">
          {RAYS.map((i) => (
            <span
              key={i}
              data-slot="thinking-loader-ray"
              // The ray sits on the top edge and turns around the box's center, half the box
              // below its top: 50% of the box is 166.667% of a ray 30% tall.
              className="absolute top-0 left-1/2 -ml-[0.75px] h-[30%] w-[1.5px] origin-[50%_166.667%] rounded-full bg-current"
              // A negative delay starts each ray partway through, so the sweep runs from frame one.
              style={{
                rotate: `${i * 45}deg`,
                animation: `thinking-loader 0.8s linear ${(i - 8) * 0.1}s infinite`,
              }}
            />
          ))}
        </span>
        <span className="absolute inset-0 hidden items-center justify-center gap-0.5 motion-reduce:flex">
          <span className="size-1 rounded-full bg-current" />
          <span className="size-1 rounded-full bg-current opacity-60" />
          <span className="size-1 rounded-full bg-current opacity-30" />
        </span>
      </span>
      {/* Every phrase shares one grid cell, so the label is as wide as the longest and the
          swap is a crossfade with no jump. */}
      <span aria-hidden="true" className="grid min-w-0">
        {phrases.map((phrase, i) => (
          <Shimmer
            // biome-ignore lint/suspicious/noArrayIndexKey: phrases can repeat; the place is the identity
            key={i}
            duration={2}
            data-current={i === current || undefined}
            className="col-start-1 row-start-1 truncate opacity-0 transition-opacity duration-500 data-current:opacity-100 motion-reduce:transition-none"
          >
            {phrase}
          </Shimmer>
        ))}
      </span>
      {elapsed && (
        <span aria-hidden="true" className="shrink-0 tabular-nums">
          {labels.elapsed(seconds)}
        </span>
      )}
      {/* Only the phrase is read out, once per change; the ticking seconds are not. */}
      <span className="sr-only">{phrases[current]}</span>
    </div>
  )
}

export { ThinkingLoader }
