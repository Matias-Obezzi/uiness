'use client'

import type * as React from 'react'
import { useLabels } from '@/lib/labels'
import { cn } from '@/lib/utils'

export interface DotMatrixLoaderLabels {
  /** What it is announced as when no `aria-label` is given. */
  loading: string
}

export const defaultDotMatrixLoaderLabels: DotMatrixLoaderLabels = {
  loading: 'Loading',
}

export type DotMatrixPattern = 'wave' | 'spiral' | 'rain' | 'random'

/** A number from 0 to 1 that is the same on the server and the client, unlike Math.random. */
function hash(i: number) {
  return (Math.imul(i + 1, 2654435761) >>> 0) / 2 ** 32
}

/** The step at which each cell is reached walking the grid inwards, clockwise from the top left. */
function spiral(size: number) {
  const steps: number[] = []
  let top = 0
  let left = 0
  let bottom = size - 1
  let right = size - 1
  let step = 0
  while (top <= bottom && left <= right) {
    for (let c = left; c <= right; c++) steps[top * size + c] = step++
    for (let r = top + 1; r <= bottom; r++) steps[r * size + right] = step++
    if (top < bottom) for (let c = right - 1; c >= left; c--) steps[bottom * size + c] = step++
    if (left < right) for (let r = bottom - 1; r > top; r--) steps[r * size + left] = step++
    top++
    left++
    bottom--
    right--
  }
  return steps
}

/** When in the cycle each dot lights up, from 0 to 1. */
function phases(size: number, pattern: DotMatrixPattern) {
  const order = pattern === 'spiral' ? spiral(size) : []
  return Array.from({ length: size * size }, (_, i) => {
    const row = Math.floor(i / size)
    const col = i % size
    if (pattern === 'spiral') return (order[i] ?? 0) / (size * size)
    if (pattern === 'rain') return (hash(col) + row * 0.08) % 1
    if (pattern === 'random') return hash(i)
    // A diagonal front, kept under a full cycle so the last corner does not meet the first.
    return ((row + col) / Math.max(1, 2 * (size - 1))) * 0.7
  })
}

export interface DotMatrixLoaderProps extends React.ComponentProps<'div'> {
  /** Dots per side. Default 4, a 4 by 4 grid. */
  size?: number
  /** How the pulse moves through the grid. Default `wave`. */
  pattern?: DotMatrixPattern
  /** Words to use instead of the English ones. A `LabelsProvider` sets them for the whole app. */
  labels?: Partial<DotMatrixLoaderLabels>
}

/**
 * A grid of dots that pulse in a pattern while something loads: a diagonal wave, a spiral, rain
 * down the columns or random twinkles. Pure CSS: every dot runs the same keyframes with its own
 * delay, so it moves before JavaScript loads and costs nothing to run.
 */
function DotMatrixLoader({
  size = 4,
  pattern = 'wave',
  labels: labelsProp,
  className,
  style,
  ...props
}: DotMatrixLoaderProps) {
  const labels = useLabels('dot-matrix-loader', defaultDotMatrixLoaderLabels, labelsProp)
  return (
    <div
      role="status"
      aria-label={labels.loading}
      data-slot="dot-matrix-loader"
      data-pattern={pattern}
      // One pulse takes `--dot-matrix-period` to cross the grid. With reduced motion the dots keep
      // their size and only brighten, at half speed: a still loader reads as a stuck one.
      className={cn(
        'inline-grid shrink-0 gap-1 [--dot-matrix-period:1.4s] [--dot-matrix-rest:0.6] motion-reduce:[--dot-matrix-period:2.8s] motion-reduce:[--dot-matrix-rest:1]',
        className,
      )}
      style={{ gridTemplateColumns: `repeat(${size}, max-content)`, ...style }}
      {...props}
    >
      {phases(size, pattern).map((phase, i) => (
        <span
          // The dots never reorder; their place in the grid is their identity.
          // biome-ignore lint/suspicious/noArrayIndexKey: see above
          key={i}
          aria-hidden="true"
          data-slot="dot-matrix-loader-dot"
          className="size-1.5 rounded-full bg-current"
          // A negative delay starts each dot partway through its cycle, so the pattern is already
          // running on the first frame.
          style={{
            animation: `dot-matrix-loader var(--dot-matrix-period) ease-in-out calc(${(phase - 1).toFixed(3)} * var(--dot-matrix-period)) infinite`,
          }}
        />
      ))}
    </div>
  )
}

export { DotMatrixLoader }
