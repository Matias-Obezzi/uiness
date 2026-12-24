'use client'

import * as React from 'react'
import { DottedMap } from '@/components/ui/dotted-map'
import { LineChart } from '@/components/ui/line-chart'
import {
  RadioCards,
  RadioCardsDescription,
  RadioCardsItem,
  RadioCardsTitle,
} from '@/components/ui/radio-cards'
import { cn } from '@/lib/utils'

export type RegionStatus = 'operational' | 'degraded' | 'outage'

export interface RegionResponse {
  /** ISO date and time of the sample. */
  time: string
  /** Median response time, in milliseconds. */
  p50: number
  /** 95th percentile, in milliseconds. */
  p95: number
}

export interface StatusRegion {
  id: string
  name: string
  city: string
  lat: number
  lng: number
  status: RegionStatus
  /** Response time now, in milliseconds. */
  latency: number
  /** Samples for the chart, oldest first. */
  history?: RegionResponse[]
}

export interface Status04Labels {
  states: Record<RegionStatus, string>
  latency: (ms: number) => string
  /** Over the map: how many regions are fine. */
  summary: (up: number, total: number) => string
  regions: string
  map: string
  responseTime: (region: string) => string
  p50: string
  p95: string
  period: string
}

export interface Status04Props
  extends Omit<React.ComponentProps<'section'>, 'title' | 'defaultValue'> {
  title?: React.ReactNode
  description?: React.ReactNode | null
  regions?: StatusRegion[]
  /** The `id` shown at first. Default the first region with a problem, or the first. */
  defaultValue?: string
  /** Locale of the times and numbers. Defaults to the browser's. */
  locale?: string
  labels?: Partial<Status04Labels>
}

const defaultLabels: Status04Labels = {
  states: { operational: 'Operational', degraded: 'Degraded', outage: 'Outage' },
  latency: (ms) => `${ms} ms`,
  summary: (up, total) => `${up} of ${total} regions operational`,
  regions: 'Regions',
  map: 'World map of the regions, colored by status',
  responseTime: (region) => `Response time in ${region}`,
  p50: 'Median',
  p95: '95th percentile',
  period: 'Last 24 hours',
}

/** 24 hourly samples ending Dec 22, 2026, a gentle wave around `base`, with a spike if given. */
const samples = (base: number, phase: number, spike?: number): RegionResponse[] =>
  Array.from({ length: 24 }, (_, i) => {
    const wave = Math.sin(i / 3 + phase) * base * 0.12
    const bump = spike !== undefined && i >= spike ? base * 1.4 : 0
    const p50 = Math.round(base + wave + bump)
    return {
      time: new Date(Date.UTC(2026, 11, 21, 12 + i)).toISOString(),
      p50,
      p95: Math.round(p50 * 1.9 + bump * 0.6),
    }
  })

const defaultRegions: StatusRegion[] = [
  {
    id: 'us-east',
    name: 'US East',
    city: 'Virginia',
    lat: 38.9,
    lng: -77.4,
    status: 'operational',
    latency: 42,
    history: samples(42, 0),
  },
  {
    id: 'us-west',
    name: 'US West',
    city: 'Oregon',
    lat: 45.6,
    lng: -122.7,
    status: 'operational',
    latency: 51,
    history: samples(51, 1),
  },
  {
    id: 'sa-east',
    name: 'South America',
    city: 'São Paulo',
    lat: -23.5,
    lng: -46.6,
    status: 'operational',
    latency: 88,
    history: samples(88, 2),
  },
  {
    id: 'eu-central',
    name: 'Europe',
    city: 'Frankfurt',
    lat: 50.1,
    lng: 8.7,
    status: 'degraded',
    latency: 184,
    history: samples(64, 3, 19),
  },
  {
    id: 'ap-south',
    name: 'Asia Pacific',
    city: 'Singapore',
    lat: 1.35,
    lng: 103.8,
    status: 'operational',
    latency: 97,
    history: samples(97, 4),
  },
  {
    id: 'ap-southeast',
    name: 'Australia',
    city: 'Sydney',
    lat: -33.9,
    lng: 151.2,
    status: 'operational',
    latency: 110,
    history: samples(110, 5),
  },
]

const DOT: Record<RegionStatus, string> = {
  operational: 'bg-emerald-500',
  degraded: 'bg-amber-400',
  outage: 'bg-red-500',
}

/** The latitudes DottedMap shows by default; the pins use the same crop to line up. */
const TOP = 84
const BOTTOM = -60
const toPercent = (lat: number, lng: number) => ({
  left: `${((lng + 180) / 360) * 100}%`,
  top: `${((TOP - lat) / (TOP - BOTTOM)) * 100}%`,
})

/**
 * Status by region: a dotted world map with a pin per region in the color of its status, the
 * regions as cards with their response time now, and a chart of the median and 95th percentile
 * over the last day for the one picked. The pins pick too, as a pointer shortcut; the cards are
 * the control for the keyboard and screen readers.
 */
function Status04({
  title = 'Status by region',
  description = 'Response times measured every minute from probes in each region.',
  regions = defaultRegions,
  defaultValue,
  locale,
  labels: labelsProp,
  className,
  ...props
}: Status04Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const headingId = React.useId()
  const chartId = React.useId()
  const [value, setValue] = React.useState(
    defaultValue ?? regions.find((r) => r.status !== 'operational')?.id ?? regions[0]?.id ?? '',
  )
  const current = regions.find((r) => r.id === value) ?? regions[0]
  const up = regions.filter((r) => r.status === 'operational').length
  const hour = new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit' })

  return (
    <section
      data-slot="block-status-04"
      aria-labelledby={headingId}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-6 py-12 @3xl:py-16">
        <header className="flex flex-col gap-2 @3xl:flex-row @3xl:items-end @3xl:justify-between">
          <div>
            <h2 id={headingId} className="text-balance text-title">
              {title}
            </h2>
            {description && <p className="mt-2 text-muted-foreground">{description}</p>}
          </div>
          <p className="flex items-center gap-2 font-medium text-sm">
            <span
              aria-hidden
              className={cn(
                'size-2 rounded-full',
                up === regions.length ? 'bg-emerald-500' : 'bg-amber-400',
              )}
            />
            {labels.summary(up, regions.length)}
          </p>
        </header>

        <div className="overflow-hidden rounded-2xl border bg-muted/30">
          <div role="img" aria-label={labels.map} className="relative p-4 @3xl:p-6">
            <div className="relative">
              <DottedMap aria-hidden className="text-muted-foreground" />
              {regions.map((region) => {
                const on = region.id === current?.id
                return (
                  // A pointer shortcut for the cards: out of the tab order and hidden from screen readers.
                  <button
                    key={region.id}
                    type="button"
                    tabIndex={-1}
                    aria-hidden
                    onClick={() => setValue(region.id)}
                    style={toPercent(region.lat, region.lng)}
                    className={cn(
                      'group/pin absolute flex size-6 -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full',
                      on && 'z-10',
                    )}
                  >
                    <span className="absolute bottom-full mb-0.5 hidden whitespace-nowrap rounded-md bg-foreground px-1.5 py-0.5 font-medium text-background text-xs tabular-nums shadow-sm group-hover/pin:block @xl:block">
                      {labels.latency(region.latency)}
                    </span>
                    {region.status !== 'operational' && (
                      <span
                        className={cn(
                          'absolute inset-0.5 animate-ping rounded-full opacity-60 motion-reduce:hidden',
                          DOT[region.status],
                        )}
                      />
                    )}
                    <span
                      className={cn(
                        'relative rounded-full border-2 border-background transition-[width,height] duration-(--duration-normal,200ms) motion-reduce:transition-none',
                        on ? 'size-4 ring-2 ring-foreground' : 'size-3',
                        DOT[region.status],
                      )}
                    />
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        <div className="grid gap-6 @4xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <RadioCards
            aria-label={labels.regions}
            value={current?.id ?? ''}
            onValueChange={setValue}
            className="grid-cols-[repeat(auto-fill,minmax(min(100%,10rem),1fr))] content-start"
          >
            {regions.map((region) => (
              <RadioCardsItem key={region.id} value={region.id} className="p-3">
                <RadioCardsTitle>{region.name}</RadioCardsTitle>
                <RadioCardsDescription className="flex items-center gap-1.5">
                  <span aria-hidden className={cn('size-2 rounded-full', DOT[region.status])} />
                  {labels.states[region.status]} · {labels.latency(region.latency)}
                </RadioCardsDescription>
              </RadioCardsItem>
            ))}
          </RadioCards>

          {current && (
            <section aria-labelledby={chartId} className="min-w-0 rounded-xl border p-4">
              <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
                <h3 id={chartId} className="font-semibold">
                  {labels.responseTime(`${current.name} · ${current.city}`)}
                </h3>
                <span className="text-muted-foreground text-sm">{labels.period}</span>
              </div>
              <LineChart
                curve="monotone"
                data={(current.history ?? []) as unknown as Record<string, unknown>[]}
                x="time"
                series={[
                  { key: 'p50', label: labels.p50, color: 'var(--chart-1)' },
                  { key: 'p95', label: labels.p95, color: 'var(--chart-3)' },
                ]}
                xFormat={(v) => hour.format(new Date(v))}
                yFormat={labels.latency}
                locale={locale}
                height={220}
              />
            </section>
          )}
        </div>
      </div>
    </section>
  )
}

export { Status04 }
