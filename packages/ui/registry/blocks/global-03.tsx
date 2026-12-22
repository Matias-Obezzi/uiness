'use client'

import { ShieldCheckIcon } from 'lucide-react'
import * as React from 'react'
import { Badge } from '@/components/ui/badge'
import { DottedMap } from '@/components/ui/dotted-map'
import {
  RadioCards,
  RadioCardsDescription,
  RadioCardsItem,
  RadioCardsPrice,
  RadioCardsTitle,
} from '@/components/ui/radio-cards'
import { TextMorph } from '@/components/ui/text-morph'
import { cn } from '@/lib/utils'

export interface GlobalDataRegion {
  id: string
  /** The region, like `European Union`. */
  name: string
  /** Where the data center is. */
  city: string
  lat: number
  lng: number
  /** Round trip from the visitor, in milliseconds. */
  latency?: number
  /** Laws and certifications the region meets, shown as badges. */
  compliance?: string[]
  /** The `id` of the region that keeps the encrypted backups. */
  backup?: string
}

export interface Global03Props
  extends Omit<React.ComponentProps<'section'>, 'title' | 'defaultValue'> {
  /** The small line above the heading. `null` hides it. */
  eyebrow?: React.ReactNode
  title?: React.ReactNode
  description?: React.ReactNode
  regions?: GlobalDataRegion[]
  /** The `id` picked at first. Default the first region. */
  defaultValue?: string
  /** Called with the `id` of the region the reader picks. */
  onValueChange?: (id: string) => void
  /** Accessible name of the list of regions. */
  groupLabel?: string
  latencyText?: (ms: number) => string
  backupText?: (city: string) => string
  /** Read by screen readers for the map. */
  mapLabel?: string
}

const defaultRegions: GlobalDataRegion[] = [
  {
    id: 'eu',
    name: 'European Union',
    city: 'Frankfurt',
    lat: 50.1,
    lng: 8.7,
    latency: 18,
    compliance: ['GDPR', 'ISO 27001', 'C5'],
    backup: 'eu-north',
  },
  {
    id: 'eu-north',
    name: 'Nordics',
    city: 'Stockholm',
    lat: 59.3,
    lng: 18.1,
    latency: 31,
    compliance: ['GDPR', 'ISO 27001'],
    backup: 'eu',
  },
  {
    id: 'us',
    name: 'United States',
    city: 'Virginia',
    lat: 38.9,
    lng: -77.4,
    latency: 92,
    compliance: ['SOC 2', 'HIPAA', 'CCPA'],
    backup: 'ca',
  },
  {
    id: 'ca',
    name: 'Canada',
    city: 'Montréal',
    lat: 45.5,
    lng: -73.6,
    latency: 88,
    compliance: ['PIPEDA', 'SOC 2'],
    backup: 'us',
  },
  {
    id: 'ap',
    name: 'Asia Pacific',
    city: 'Singapore',
    lat: 1.35,
    lng: 103.8,
    latency: 165,
    compliance: ['PDPA', 'ISO 27001'],
    backup: 'au',
  },
  {
    id: 'au',
    name: 'Australia',
    city: 'Sydney',
    lat: -33.9,
    lng: 151.2,
    latency: 240,
    compliance: ['IRAP', 'SOC 2'],
    backup: 'ap',
  },
]

/** The latitudes DottedMap shows by default; the pins have to use the same crop to line up. */
const TOP = 84
const BOTTOM = -60
const toPercent = (lat: number, lng: number) => ({
  left: `${((lng + 180) / 360) * 100}%`,
  top: `${((TOP - lat) / (TOP - BOTTOM)) * 100}%`,
})

/**
 * A data residency picker: the regions as option cards with their round trip, beside a dotted
 * world map where the chosen one pulses and a line runs to the region holding its backups.
 * The pins on the map pick too, as a shortcut for pointers; the cards are the control for the
 * keyboard and screen readers.
 */
function Global03({
  eyebrow = 'Data residency',
  title = 'Your data stays where you put it',
  description = 'Pick a region when you create a workspace. Files, backups and logs never leave it without you asking.',
  regions = defaultRegions,
  defaultValue,
  onValueChange,
  groupLabel = 'Region for your data',
  latencyText = (ms) => `${ms} ms`,
  backupText = (city) => `Encrypted backups in ${city}`,
  mapLabel = 'World map of the data regions',
  className,
  ...props
}: Global03Props) {
  const headingId = React.useId()
  const [value, setValue] = React.useState(defaultValue ?? regions[0]?.id ?? '')
  const current = regions.find((r) => r.id === value) ?? regions[0]
  const backup = regions.find((r) => r.id === current?.backup)

  const pick = (id: string) => {
    setValue(id)
    onValueChange?.(id)
  }

  return (
    <section
      data-slot="block-global-03"
      aria-labelledby={headingId}
      className={cn('@container relative w-full', className)}
      {...props}
    >
      <div className="mx-auto grid max-w-6xl gap-10 px-6 py-16 @4xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] @4xl:items-center @3xl:py-24">
        <div>
          {eyebrow && <p className="mb-3 text-eyebrow text-primary uppercase">{eyebrow}</p>}
          <h2 id={headingId} className="text-balance text-title">
            {title}
          </h2>
          {description && (
            <p className="mt-4 text-pretty text-lead text-muted-foreground">{description}</p>
          )}
          <RadioCards
            aria-label={groupLabel}
            value={current?.id ?? ''}
            onValueChange={pick}
            className="mt-8 grid-cols-[repeat(auto-fill,minmax(min(100%,9rem),1fr))]"
          >
            {regions.map((region) => (
              <RadioCardsItem key={region.id} value={region.id} className="p-3">
                <RadioCardsTitle>{region.name}</RadioCardsTitle>
                <RadioCardsDescription>{region.city}</RadioCardsDescription>
                {region.latency != null && (
                  <RadioCardsPrice className="text-sm tabular-nums">
                    {latencyText(region.latency)}
                  </RadioCardsPrice>
                )}
              </RadioCardsItem>
            ))}
          </RadioCards>
        </div>

        <div className="overflow-hidden rounded-2xl border bg-muted/30">
          <div role="img" aria-label={mapLabel} className="relative p-4 @3xl:p-6">
            <div className="relative">
              <DottedMap
                aria-hidden
                arcs={
                  current && backup
                    ? [
                        {
                          from: [current.lat, current.lng],
                          to: [backup.lat, backup.lng],
                          color: 'var(--primary)',
                        },
                      ]
                    : []
                }
                className="text-muted-foreground"
              />
              {regions.map((region) => {
                const on = region.id === current?.id
                return (
                  // A pointer shortcut for the cards: out of the tab order and hidden from screen readers.
                  <button
                    key={region.id}
                    type="button"
                    tabIndex={-1}
                    aria-hidden
                    onClick={() => pick(region.id)}
                    style={toPercent(region.lat, region.lng)}
                    className={cn(
                      'group/pin absolute flex size-6 -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full',
                      on && 'z-10',
                    )}
                  >
                    {on && (
                      <span className="absolute bottom-full mb-0.5 whitespace-nowrap rounded-md bg-foreground px-1.5 py-0.5 font-medium text-background text-xs shadow-sm">
                        {region.city}
                      </span>
                    )}
                    {on && (
                      <span className="absolute inset-0.5 animate-ping rounded-full bg-primary/50 motion-reduce:hidden" />
                    )}
                    <span
                      className={cn(
                        'relative rounded-full border-2 border-background transition-[width,height,background-color] duration-(--duration-normal,200ms) motion-reduce:transition-none',
                        on
                          ? 'size-3.5 bg-primary'
                          : 'size-2.5 bg-muted-foreground group-hover/pin:bg-foreground',
                      )}
                    />
                  </button>
                )
              })}
            </div>
          </div>

          {current && (
            <div className="flex flex-col gap-3 border-t bg-background/70 p-4 backdrop-blur-sm @3xl:px-6">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <p className="font-semibold text-lg">
                  <TextMorph>{`${current.name} · ${current.city}`}</TextMorph>
                </p>
                {backup && (
                  <p className="text-muted-foreground text-sm">
                    <TextMorph>{backupText(backup.city)}</TextMorph>
                  </p>
                )}
              </div>
              {current.compliance && current.compliance.length > 0 && (
                <ul className="flex flex-wrap gap-1.5">
                  {current.compliance.map((item) => (
                    <li key={`${current.id}-${item}`}>
                      <Badge
                        variant="outline"
                        className="animate-in fade-in-0 zoom-in-95 duration-(--duration-normal,200ms) motion-reduce:animate-none"
                      >
                        <ShieldCheckIcon aria-hidden className="text-primary" />
                        {item}
                      </Badge>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

export { Global03 }
