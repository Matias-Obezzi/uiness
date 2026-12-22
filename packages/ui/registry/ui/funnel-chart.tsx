'use client'

import { ArrowDownIcon } from 'lucide-react'
import * as React from 'react'
import { ChartEmpty } from '@/components/ui/chart'
import { useLabels, useLocale } from '@/lib/labels'
import { cn } from '@/lib/utils'

export interface FunnelChartDatum {
  /** Stable identity of the stage. */
  key: string
  /** Name of the stage. Defaults to the key. */
  label?: string
  /** How many reached the stage. */
  value: number
}

export interface FunnelChartLabels {
  /** Name of the chart. */
  summary: (stages: number) => string
  /** Read out with the percent between two stages. The percent comes formatted. */
  conversion: (percent: string) => string
}

export const defaultFunnelChartLabels: FunnelChartLabels = {
  summary: (stages) => `Funnel chart, ${stages} ${stages === 1 ? 'stage' : 'stages'}`,
  conversion: (percent) => `${percent} of the previous stage`,
}

export interface FunnelChartProps extends Omit<React.ComponentProps<'div'>, 'children'> {
  /** The stages, from the widest to the narrowest. */
  data: FunnelChartDatum[]
  /** Any CSS color for the bars. Default `var(--chart-1)`. */
  color?: string
  /** Extra Intl.NumberFormat options for values, for currency or units. */
  format?: Intl.NumberFormatOptions
  /** Locale of the formats. Defaults to the browser's. */
  locale?: string
  /** Shown in place of the chart when every value is zero or missing. Default "No data". */
  empty?: React.ReactNode
  /** Words to use instead of the English ones. A `LabelsProvider` sets them for the whole app. */
  labels?: Partial<FunnelChartLabels>
}

/**
 * Stages of a funnel as centred bars that narrow with each drop, and the percent that made it
 * from one stage to the next between them. Plain HTML, not SVG: a list reads in order to
 * screen readers and its text never clips.
 */
function FunnelChart({
  data,
  color = 'var(--chart-1)',
  format,
  locale: localeProp,
  empty,
  labels: labelsProp,
  className,
  ...props
}: FunnelChartProps) {
  const labels = useLabels('funnel-chart', defaultFunnelChartLabels, labelsProp)
  const locale = useLocale(localeProp)
  const numberFormat = React.useMemo(
    () => new Intl.NumberFormat(locale, { maximumFractionDigits: 2, ...format }),
    [locale, format],
  )
  const percentFormat = React.useMemo(
    () => new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 1 }),
    [locale],
  )

  const stages = data.map((d) => ({
    ...d,
    value: Number.isFinite(d.value) ? Math.max(0, d.value) : 0,
  }))
  const max = Math.max(0, ...stages.map((d) => d.value))

  if (max === 0) {
    return (
      <ChartEmpty height={160} className={className} {...props}>
        {empty}
      </ChartEmpty>
    )
  }

  return (
    // biome-ignore lint/a11y/useSemanticElements: a div like the other charts, so its props stay those of a div
    <div
      data-slot="funnel-chart"
      role="figure"
      aria-label={labels.summary(stages.length)}
      className={cn('w-full min-w-0', className)}
      {...props}
    >
      <ol className="grid grid-cols-[minmax(0,8rem)_minmax(0,1fr)_auto] gap-x-3 gap-y-1">
        {stages.map((d, i) => {
          const prev = stages[i - 1]
          const percent = prev?.value ? percentFormat.format(d.value / prev.value) : '–'
          return (
            <li key={d.key} className="col-span-3 grid grid-cols-subgrid gap-y-1">
              {prev && (
                <div
                  data-slot="funnel-chart-conversion"
                  className="col-start-2 flex items-center justify-center gap-1 text-muted-foreground text-xs tabular-nums"
                >
                  <ArrowDownIcon aria-hidden className="size-3" />
                  <span aria-hidden>{percent}</span>
                  <span className="sr-only">{labels.conversion(percent)}</span>
                </div>
              )}
              <span className="col-start-1 self-center truncate text-muted-foreground text-sm">
                {d.label ?? d.key}
              </span>
              <div className="flex h-9 justify-center">
                <div
                  data-slot="funnel-chart-bar"
                  className="h-full min-w-1 rounded-md transition-[width] duration-500 ease-out motion-reduce:transition-none"
                  style={{ width: `${(d.value / max) * 100}%`, background: color }}
                />
              </div>
              <span className="self-center text-right font-medium text-sm tabular-nums">
                {numberFormat.format(d.value)}
              </span>
            </li>
          )
        })}
      </ol>
    </div>
  )
}

export { FunnelChart }
