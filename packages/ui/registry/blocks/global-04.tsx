'use client'

import * as React from 'react'
import { cn } from '@/lib/utils'
import { landPoints } from '@/lib/world-map'

export interface GlobalHub {
  /** The team or city, like `Lisbon`. */
  name: string
  /** IANA zone, like `Europe/Lisbon`. */
  timeZone: string
  lat: number
  lng: number
  /** Local hours the hub answers, from start up to end, on a 24 hour clock. Default `[9, 17]`. */
  hours?: [number, number]
}

export interface Global04Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** The small line above the heading. `null` hides it. */
  eyebrow?: React.ReactNode
  title?: React.ReactNode
  description?: React.ReactNode
  hubs?: GlobalHub[]
  onDutyText?: string
  offDutyText?: string
  /** Under the hours scale, which runs on UTC. */
  scaleText?: string
  /** Read by screen readers for the map. */
  mapLabel?: string
}

const defaultHubs: GlobalHub[] = [
  { name: 'San Francisco', timeZone: 'America/Los_Angeles', lat: 37.8, lng: -122.4 },
  { name: 'Buenos Aires', timeZone: 'America/Argentina/Buenos_Aires', lat: -34.6, lng: -58.4 },
  { name: 'Lisbon', timeZone: 'Europe/Lisbon', lat: 38.7, lng: -9.1 },
  { name: 'Singapore', timeZone: 'Asia/Singapore', lat: 1.35, lng: 103.8 },
  { name: 'Sydney', timeZone: 'Australia/Sydney', lat: -33.9, lng: 151.2 },
]

const TOP = 84
const BOTTOM = -60
const project = (lat: number, lng: number) =>
  [((lng + 180) / 360) * 1000, ((TOP - lat) / (TOP - BOTTOM)) * 500] as const
const LAND = landPoints(2, { minLat: BOTTOM, maxLat: TOP })
const RAD = Math.PI / 180

/**
 * Where the sun is overhead, as `[lat, lng]`.
 * shortcut: ignores the equation of time, so the line can sit up to 4° off; fine for a picture.
 */
export function subsolarPoint(date: Date): [number, number] {
  const day = (date.getTime() - Date.UTC(date.getUTCFullYear(), 0, 0)) / 86_400_000
  const declination = -23.44 * Math.cos(((2 * Math.PI) / 365) * (day + 10))
  const hours = date.getUTCHours() + date.getUTCMinutes() / 60
  return [declination, (12 - hours) * 15]
}

/** Whether the sun is above the horizon at a place. */
export function isDaylight(lat: number, lng: number, [sunLat, sunLng]: [number, number]) {
  return (
    Math.sin(lat * RAD) * Math.sin(sunLat * RAD) +
      Math.cos(lat * RAD) * Math.cos(sunLat * RAD) * Math.cos((lng - sunLng) * RAD) >
    0
  )
}

/** Minutes past midnight in a time zone. */
function minutesIn(date: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hour: 'numeric',
    minute: 'numeric',
    hourCycle: 'h23',
  }).formatToParts(date)
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0)
  return get('hour') * 60 + get('minute')
}

/** One clock for every copy of the block, read once a minute while anything listens. */
const clock = {
  now: null as number | null,
  listeners: new Set<() => void>(),
  timer: undefined as ReturnType<typeof setInterval> | undefined,
  subscribe(listener: () => void) {
    clock.listeners.add(listener)
    if (clock.listeners.size === 1) {
      const read = () => {
        clock.now = Math.floor(Date.now() / 60_000) * 60_000
      }
      read()
      clock.timer = setInterval(() => {
        const before = clock.now
        read()
        if (clock.now !== before) for (const l of clock.listeners) l()
      }, 5000)
    }
    return () => {
      clock.listeners.delete(listener)
      if (clock.listeners.size > 0) return
      clearInterval(clock.timer)
      clock.now = null
    }
  },
  get: () => clock.now,
}
/** `null` on the server and the first render, so both agree. */
const noTime = () => null

/** A span of the day on the 0 to 1440 minute UTC scale; a shift past midnight comes in two. */
function segments(start: number, end: number): [number, number][] {
  const s = ((start % 1440) + 1440) % 1440
  const length = (((end - start) % 1440) + 1440) % 1440 || 1440
  return s + length <= 1440
    ? [[s, s + length]]
    : [
        [s, 1440],
        [0, s + length - 1440],
      ]
}

/**
 * Support that follows the sun: a dotted world map lit where it is day right now, with a pin
 * per support hub, beside the hubs on a 24 hour UTC scale. Each row shows the hub's shift, its
 * local time and whether it is answering, and a line marks the current minute. It all updates
 * on its own every minute; nothing on it moves faster than that.
 */
function Global04({
  eyebrow = 'Around the clock',
  title = 'Someone is always awake to help',
  description = 'Five support hubs hand over to each other as the sun goes round, so you reach a person in office hours wherever you are.',
  hubs = defaultHubs,
  onDutyText = 'Answering',
  offDutyText = 'Off for now',
  scaleText = 'Hours in UTC',
  mapLabel = 'World map lit where it is day now, with the support hubs',
  className,
  ...props
}: Global04Props) {
  const headingId = React.useId()
  const now = React.useSyncExternalStore(clock.subscribe, clock.get, noTime)

  const { day, night } = React.useMemo(() => {
    let day = ''
    let night = ''
    const sun = now == null ? null : subsolarPoint(new Date(now))
    for (const [lat, lng] of LAND) {
      const [x, y] = project(lat, lng)
      const dot = `M${x.toFixed(1)} ${y.toFixed(1)}h0`
      if (sun && isDaylight(lat, lng, sun)) day += dot
      else night += dot
    }
    return { day, night }
  }, [now])

  const rows = hubs.map((hub) => {
    const [start, end] = hub.hours ?? [9, 17]
    if (now == null) return { hub, start, end, local: null, onDuty: false, offset: 0 }
    const date = new Date(now)
    const local = minutesIn(date, hub.timeZone)
    const utc = date.getUTCHours() * 60 + date.getUTCMinutes()
    // The zone's offset from UTC, folded into ±12 hours.
    const offset = ((((local - utc) % 1440) + 2160) % 1440) - 720
    return {
      hub,
      start,
      end,
      local: new Intl.DateTimeFormat(undefined, {
        timeZone: hub.timeZone,
        hour: 'numeric',
        minute: '2-digit',
      }).format(date),
      // shortcut: every day counts as a working day; pass weekends in if a hub closes on them.
      onDuty: local >= start * 60 && local < end * 60,
      offset,
    }
  })
  const nowUtc = now == null ? null : (now / 60_000) % 1440

  return (
    <section
      data-slot="block-global-04"
      aria-labelledby={headingId}
      className={cn('@container relative w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-6xl px-6 py-16 @3xl:py-24">
        <div className="max-w-2xl">
          {eyebrow && <p className="mb-3 text-eyebrow text-primary uppercase">{eyebrow}</p>}
          <h2 id={headingId} className="text-balance text-title">
            {title}
          </h2>
          {description && (
            <p className="mt-4 text-pretty text-lead text-muted-foreground">{description}</p>
          )}
        </div>

        <div className="mt-10 grid gap-6 @4xl:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] @4xl:items-center">
          <div className="rounded-2xl border bg-muted/30 p-4 @3xl:p-6">
            <svg viewBox="0 0 1000 500" role="img" aria-label={mapLabel} className="h-auto w-full">
              <path
                d={night}
                stroke="currentColor"
                strokeWidth={4}
                strokeLinecap="round"
                className="text-muted-foreground/35"
              />
              <path
                d={day}
                stroke="currentColor"
                strokeWidth={4}
                strokeLinecap="round"
                className="text-primary/70 transition-opacity"
              />
              {rows.map(({ hub, onDuty }) => {
                const [x, y] = project(hub.lat, hub.lng)
                return (
                  <g key={hub.name} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
                    {onDuty && (
                      <circle
                        r={9}
                        className="origin-center animate-ping fill-primary/40 [transform-box:fill-box] motion-reduce:hidden"
                      />
                    )}
                    <circle
                      r={7}
                      strokeWidth={3}
                      className={cn(
                        'stroke-background',
                        onDuty ? 'fill-primary' : 'fill-muted-foreground',
                      )}
                    />
                  </g>
                )
              })}
            </svg>
          </div>

          <div>
            <ul className="flex flex-col gap-4">
              {rows.map(({ hub, start, end, local, onDuty, offset }) => (
                <li key={hub.name} className="flex flex-col gap-1.5">
                  <div className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="flex min-w-0 items-center gap-2">
                      <span
                        aria-hidden
                        className={cn(
                          'size-2 shrink-0 rounded-full',
                          onDuty ? 'bg-primary' : 'bg-muted-foreground/40',
                        )}
                      />
                      <span className="truncate font-medium">{hub.name}</span>
                      {local && <span className="text-muted-foreground tabular-nums">{local}</span>}
                    </span>
                    {local && (
                      <span
                        className={cn(
                          'shrink-0 text-xs',
                          onDuty ? 'font-medium text-primary' : 'text-muted-foreground',
                        )}
                      >
                        {onDuty ? onDutyText : offDutyText}
                      </span>
                    )}
                  </div>
                  {/* The shift on the shared scale: the list above already says it in words. */}
                  <div aria-hidden className="relative h-2 overflow-hidden rounded-full bg-muted">
                    {segments(start * 60 - offset, end * 60 - offset).map(([a, b]) => (
                      <span
                        key={a}
                        className={cn(
                          'absolute inset-y-0 rounded-full transition-colors',
                          onDuty ? 'bg-primary' : 'bg-muted-foreground/40',
                        )}
                        style={{
                          left: `${(a / 1440) * 100}%`,
                          width: `${((b - a) / 1440) * 100}%`,
                        }}
                      />
                    ))}
                    {nowUtc != null && (
                      <span
                        className="absolute inset-y-0 w-0.5 -translate-x-1/2 bg-foreground"
                        style={{ left: `${(nowUtc / 1440) * 100}%` }}
                      />
                    )}
                  </div>
                </li>
              ))}
            </ul>
            <div
              aria-hidden
              className="relative mt-2 flex justify-between text-muted-foreground text-xs tabular-nums"
            >
              {[0, 6, 12, 18, 24].map((h) => (
                <span key={h}>{String(h).padStart(2, '0')}</span>
              ))}
            </div>
            <p className="mt-1 text-muted-foreground text-xs">{scaleText}</p>
          </div>
        </div>
      </div>
    </section>
  )
}

export { Global04 }
