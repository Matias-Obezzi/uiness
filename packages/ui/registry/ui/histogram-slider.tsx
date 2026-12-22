'use client'

import { Slider as SliderPrimitive } from 'radix-ui'
import * as React from 'react'
import { useLabels, useLocale } from '@/lib/labels'
import { cn } from '@/lib/utils'

export interface HistogramSliderLabels {
  /** The name of the lower thumb. */
  minimum: string
  /** The name of the upper thumb. */
  maximum: string
  /** The readout of how many values fall in the range. */
  count: (count: number) => string
}

export const defaultHistogramSliderLabels: HistogramSliderLabels = {
  minimum: 'Minimum',
  maximum: 'Maximum',
  count: (count) => `${count} ${count === 1 ? 'result' : 'results'}`,
}

export interface HistogramSliderProps
  extends Omit<React.ComponentProps<'div'>, 'defaultValue' | 'onChange'> {
  /** The raw values, like every product's price. Binned into `bins` bars. */
  data?: ReadonlyArray<number>
  /** How many bars to bin `data` into (default 24), or the count of each bar when already binned. */
  bins?: number | ReadonlyArray<number>
  /** Lowest value. Defaults to the lowest of `data`, else 0. */
  min?: number
  /** Highest value. Defaults to the highest of `data`, else 100. */
  max?: number
  /** Default 1. */
  step?: number
  value?: [number, number]
  /** Default the whole span. */
  defaultValue?: [number, number]
  onValueChange?: (value: [number, number]) => void
  /** Called when a thumb is let go, the moment to fetch results. */
  onValueCommit?: (value: [number, number]) => void
  /** Show how many values fall in the range, like "128 results". Default false. */
  showCount?: boolean
  /** How to write the values, like `{ style: 'currency', currency: 'USD' }`. */
  formatOptions?: Intl.NumberFormatOptions
  /** Locale of the format. Defaults to the provider's, else the browser's. */
  locale?: string
  /** Height of the bars in pixels. Default 48. */
  height?: number
  labels?: Partial<HistogramSliderLabels>
}

/**
 * A range slider over a histogram of the data, the price filter of a shop: the bars show where the
 * values cluster, the ones inside the range light up, and an optional count says how many match.
 */
function HistogramSlider({
  data,
  bins = 24,
  min: minProp,
  max: maxProp,
  step = 1,
  value: valueProp,
  defaultValue,
  onValueChange,
  onValueCommit,
  showCount = false,
  formatOptions,
  locale: localeProp,
  height = 48,
  labels: labelsProp,
  className,
  ...props
}: HistogramSliderProps) {
  const labels = useLabels('histogram-slider', defaultHistogramSliderLabels, labelsProp)
  const locale = useLocale(localeProp)
  const min = minProp ?? (data?.length ? Math.floor(Math.min(...data)) : 0)
  const max = maxProp ?? (data?.length ? Math.ceil(Math.max(...data)) : 100)
  const [own, setOwn] = React.useState<[number, number]>(defaultValue ?? [min, max])
  const [lo, hi] = valueProp ?? own

  const counts = React.useMemo(() => {
    if (typeof bins !== 'number') return [...bins]
    const out = new Array<number>(Math.max(1, bins)).fill(0)
    const width = (max - min) / out.length || 1
    for (const v of data ?? []) {
      if (v < min || v > max) continue
      const i = Math.min(out.length - 1, Math.floor((v - min) / width))
      out[i] = (out[i] as number) + 1
    }
    return out
  }, [data, bins, min, max])
  const tallest = Math.max(1, ...counts)
  const binWidth = (max - min) / Math.max(1, counts.length)
  // A bar counts as inside when its middle is.
  const inside = (i: number) => {
    const mid = min + binWidth * (i + 0.5)
    return mid >= lo && mid <= hi
  }
  const count = data
    ? data.filter((v) => v >= lo && v <= hi).length
    : counts.reduce((sum, c, i) => (inside(i) ? sum + c : sum), 0)

  const format = React.useMemo(
    () => new Intl.NumberFormat(locale, formatOptions),
    [locale, formatOptions],
  )

  const change = (next: number[]) => {
    const pair: [number, number] = [next[0] ?? min, next[1] ?? max]
    setOwn(pair)
    onValueChange?.(pair)
  }

  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset would bring its own box model
    <div
      data-slot="histogram-slider"
      role="group"
      className={cn('grid w-full gap-2', className)}
      {...props}
    >
      <div aria-hidden className="flex items-end gap-px px-2" style={{ height }}>
        {counts.map((c, i) => (
          <div
            // biome-ignore lint/suspicious/noArrayIndexKey: bars are positional
            key={i}
            data-slot="histogram-slider-bar"
            data-inside={inside(i) || undefined}
            className="flex-1 rounded-t-[2px] bg-muted transition-colors data-inside:bg-primary/70"
            style={{ height: `${c ? Math.max(4, (c / tallest) * 100) : 0}%` }}
          />
        ))}
      </div>
      <SliderPrimitive.Root
        data-slot="slider"
        value={[lo, hi]}
        min={min}
        max={max}
        step={step}
        onValueChange={change}
        onValueCommit={(next) => onValueCommit?.([next[0] ?? min, next[1] ?? max])}
        className="relative flex w-full touch-none select-none items-center data-[disabled]:opacity-50"
      >
        <SliderPrimitive.Track
          data-slot="slider-track"
          className="relative h-1.5 w-full grow overflow-hidden rounded-full bg-muted"
        >
          <SliderPrimitive.Range data-slot="slider-range" className="absolute h-full bg-primary" />
        </SliderPrimitive.Track>
        {[lo, hi].map((v, i) => (
          <SliderPrimitive.Thumb
            key={i === 0 ? 'min' : 'max'}
            aria-label={i === 0 ? labels.minimum : labels.maximum}
            aria-valuetext={format.format(v)}
            data-slot="slider-thumb"
            className="relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))] block size-4 shrink-0 rounded-full border border-primary bg-background shadow-sm outline-none ring-ring/50 transition-[color,box-shadow] hover:ring-4 focus-visible:ring-4 focus-visible:outline-hidden"
          />
        ))}
      </SliderPrimitive.Root>
      <div className="flex items-center justify-between gap-4 text-muted-foreground text-sm tabular-nums">
        <span>
          {format.format(lo)} – {format.format(hi)}
        </span>
        {showCount ? (
          <span role="status" data-slot="histogram-slider-count">
            {labels.count(count)}
          </span>
        ) : null}
      </div>
    </div>
  )
}

export { HistogramSlider }
