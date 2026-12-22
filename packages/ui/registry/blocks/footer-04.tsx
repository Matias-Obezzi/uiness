'use client'

import * as React from 'react'
import { DottedMap } from '@/components/ui/dotted-map'
import { cn } from '@/lib/utils'

export interface Footer04Link {
  label: string
  href: string
}

export interface Footer04Office {
  city: string
  /** The street address, shown under the city. */
  address: string
  /** IANA time zone for the local clock, like `Europe/Lisbon`. */
  timeZone: string
  lat: number
  lng: number
  /** Where the city links, like a maps search. */
  href: string
}

export interface Footer04Props extends React.ComponentProps<'footer'> {
  /** The copyright. */
  brand?: { name: string; legalName?: string }
  heading?: React.ReactNode
  description?: React.ReactNode
  /** The first one is headquarters: the arcs on the map start there. */
  offices?: Footer04Office[]
  /** Local opening hours, `[open, close)` in whole hours, Monday to Friday. Default `[9, 18]`. */
  hours?: [number, number]
  /** What the clock says during opening hours. */
  openLabel?: string
  /** What it says outside them. */
  closedLabel?: string
  /** Accessible name of the map. */
  mapLabel?: string
  /** One row of links above the bottom bar. */
  links?: Footer04Link[]
  /** The line in the bottom bar. Default `© <year> <brand.legalName>`. */
  copyright?: React.ReactNode
  /** Links in the bottom bar. */
  legal?: Footer04Link[]
}

const defaultOffices: Footer04Office[] = [
  {
    city: 'Lisbon',
    address: 'Rua do Alecrim 12, 1200-018',
    timeZone: 'Europe/Lisbon',
    lat: 38.72,
    lng: -9.14,
    href: '#',
  },
  {
    city: 'New York',
    address: '85 Broad St, NY 10004',
    timeZone: 'America/New_York',
    lat: 40.71,
    lng: -74.01,
    href: '#',
  },
  {
    city: 'São Paulo',
    address: 'Av. Paulista 1578, 01310-200',
    timeZone: 'America/Sao_Paulo',
    lat: -23.55,
    lng: -46.63,
    href: '#',
  },
  {
    city: 'Singapore',
    address: '1 Raffles Pl, 048616',
    timeZone: 'Asia/Singapore',
    lat: 1.28,
    lng: 103.85,
    href: '#',
  },
]

const links = (...labels: string[]) => labels.map((label) => ({ label, href: '#' }))

const touch =
  'relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))]'
const quiet = `${touch} rounded-sm text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50`

const MINUTE = 60_000

/** Wakes React on the turn of every minute, so all the clocks tick together. */
function subscribeMinute(onChange: () => void) {
  let timer = 0
  const next = () => {
    timer = window.setTimeout(
      () => {
        onChange()
        next()
      },
      MINUTE - (Date.now() % MINUTE),
    )
  }
  next()
  return () => window.clearTimeout(timer)
}
const currentMinute = () => Math.floor(Date.now() / MINUTE)
// The server cannot know the reader's time, so clocks render empty there and fill in on hydration.
const noMinute = () => null

/** The local time in a zone, in the reader's own format, and whether that office is open. */
export function officeTime(date: Date, timeZone: string, [open, close]: [number, number]) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    weekday: 'short',
    hour: 'numeric',
    hourCycle: 'h23',
  }).formatToParts(date)
  const hour = Number(parts.find((p) => p.type === 'hour')?.value)
  const weekday = parts.find((p) => p.type === 'weekday')?.value
  const time = new Intl.DateTimeFormat(undefined, {
    timeZone,
    hour: 'numeric',
    minute: '2-digit',
  }).format(date)
  return { time, open: weekday !== 'Sat' && weekday !== 'Sun' && hour >= open && hour < close }
}

/**
 * A dark footer that shows where the team is: a dotted world map with a pin per office and
 * arcs from headquarters, beside each office's address, its local time and whether it is
 * open right now. Pointing at or focusing an office lights up its pin. The clocks tick on
 * the minute, all from one timer. The footer carries its own `dark` class, so it stays dark
 * on a light page and every token inside it follows.
 */
function Footer04({
  brand = { name: 'Northwind', legalName: 'Northwind Labs, Ltd.' },
  heading = 'Four offices, one team',
  description = 'Somebody is always awake. Drop by for coffee in any of them.',
  offices = defaultOffices,
  hours = [9, 18],
  openLabel = 'Open',
  closedLabel = 'Closed',
  mapLabel = 'Map of our offices',
  links: navLinks = links('Product', 'Pricing', 'Customers', 'Careers', 'Blog', 'Contact'),
  copyright = `© ${new Date().getFullYear()} ${brand.legalName ?? brand.name}`,
  legal = links('Privacy', 'Terms'),
  className,
  ...props
}: Footer04Props) {
  const minute = React.useSyncExternalStore(subscribeMinute, currentMinute, noMinute)
  const [active, setActive] = React.useState<number | null>(null)
  const hq = offices[0]

  const markers = offices.map((office, i) => ({
    lat: office.lat,
    lng: office.lng,
    label: office.city,
    size: active === i ? 6 : 3.5,
    color:
      active === null || active === i
        ? 'var(--primary)'
        : 'color-mix(in oklab, var(--primary) 35%, transparent)',
  }))
  const arcs = hq
    ? offices.slice(1).map((office) => ({
        from: [hq.lat, hq.lng] as [number, number],
        to: [office.lat, office.lng] as [number, number],
        color: 'color-mix(in oklab, var(--primary) 55%, transparent)',
      }))
    : []

  return (
    <footer
      data-slot="block-footer-04"
      className={cn(
        'dark @container w-full bg-background text-foreground [color-scheme:dark]',
        className,
      )}
      {...props}
    >
      <div className="mx-auto max-w-6xl px-6 pt-16 @3xl:pt-20">
        <div className="grid items-center gap-10 @4xl:grid-cols-2 @4xl:gap-14">
          <div>
            <h2 className="text-balance text-heading">{heading}</h2>
            {description && (
              <p className="mt-3 max-w-md text-pretty text-muted-foreground">{description}</p>
            )}
          </div>
          <DottedMap
            aria-label={mapLabel}
            markers={markers}
            arcs={arcs}
            dotSize={2.4}
            className="text-muted-foreground/70 @4xl:row-span-2"
          />
          <ul className="grid gap-3 @md:grid-cols-2">
            {offices.map((office, i) => {
              const now =
                minute === null
                  ? null
                  : officeTime(new Date(minute * MINUTE), office.timeZone, hours)
              return (
                <li
                  key={office.city}
                  data-active={active === i || undefined}
                  onPointerEnter={() => setActive(i)}
                  onPointerLeave={() => setActive(null)}
                  onFocus={() => setActive(i)}
                  onBlur={() => setActive(null)}
                  className="rounded-xl border bg-card/40 p-4 transition-colors data-active:border-primary/60 data-active:bg-card"
                >
                  <div className="flex items-baseline justify-between gap-3">
                    <a
                      href={office.href}
                      className={cn(
                        touch,
                        'rounded-sm font-medium outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50',
                      )}
                    >
                      {office.city}
                    </a>
                    <span data-slot="footer-04-clock" className="font-mono text-sm tabular-nums">
                      {now?.time ?? '–'}
                    </span>
                  </div>
                  <address className="mt-1 text-muted-foreground text-sm not-italic">
                    {office.address}
                  </address>
                  {now && (
                    <p className="mt-3 flex items-center gap-1.5 text-xs">
                      <span
                        aria-hidden
                        className={cn(
                          'size-1.5 rounded-full',
                          now.open ? 'bg-emerald-400' : 'bg-muted-foreground/60',
                        )}
                      />
                      <span className={now.open ? undefined : 'text-muted-foreground'}>
                        {now.open ? openLabel : closedLabel}
                      </span>
                    </p>
                  )}
                </li>
              )
            })}
          </ul>
        </div>

        {navLinks.length > 0 && (
          <nav aria-label="Footer" className="mt-14 border-t pt-8">
            <ul className="flex flex-wrap gap-x-8 gap-y-3">
              {navLinks.map((item) => (
                <li key={item.label}>
                  <a href={item.href} className={`${quiet} text-sm`}>
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        )}

        <div className="mt-8 flex flex-col gap-3 border-t py-6 @2xl:flex-row @2xl:items-center @2xl:justify-between">
          {copyright && <p className="text-caption text-muted-foreground">{copyright}</p>}
          {legal.length > 0 && (
            <nav aria-label="Legal">
              <ul className="flex flex-wrap gap-x-6 gap-y-2">
                {legal.map((item) => (
                  <li key={item.label}>
                    <a href={item.href} className={`${quiet} text-caption`}>
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          )}
        </div>
      </div>
    </footer>
  )
}

export { Footer04 }
