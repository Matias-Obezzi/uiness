'use client'

import { MoonIcon, SunIcon } from 'lucide-react'
import { Slider as SliderPrimitive } from 'radix-ui'
import * as React from 'react'
import { useLabels, useLocale } from '@/lib/labels'
import { cn } from '@/lib/utils'

export interface WorldClockZone {
  /** What the clock is called, usually a city. */
  city: string
  /** IANA zone, such as `Asia/Tokyo`. */
  timeZone: string
  /** Working hours in its own time, shaded on the scrubber. Default 9 to 18. */
  workStart?: number
  workEnd?: number
}

export interface WorldClockLabels {
  /** Names the scrubber. */
  scrubber: string
  /** The scrubber at the present moment. */
  now: string
  /** The scrubber moved: the time it shows, in the viewer's zone. */
  at: (time: string) => string
  backToNow: string
  /** A zone with the viewer's own time. */
  same: string
  /** Minutes a zone is ahead of the viewer, negative when behind. */
  offset: (minutes: number) => string
  day: string
  night: string
}

export const defaultWorldClockLabels: WorldClockLabels = {
  scrubber: 'Plan a time',
  now: 'Now',
  at: (time: string) => `${time} your time`,
  backToNow: 'Back to now',
  same: 'Same time',
  offset: (minutes: number) => {
    const h = Math.floor(Math.abs(minutes) / 60)
    const m = Math.abs(minutes) % 60
    return `${minutes < 0 ? '−' : '+'}${h}h${m ? ` ${m}m` : ''}`
  },
  day: 'Day',
  night: 'Night',
}

/** The wall clock in a zone at a moment, and how many minutes that zone is ahead of UTC. */
export function wallClock(timeZone: string, at: number) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
  }).formatToParts(at)
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value)
  const day = Date.UTC(get('year'), get('month') - 1, get('day'))
  const [hour, minute, second] = [get('hour'), get('minute'), get('second')]
  const offset = Math.round(
    (day + (hour * 60 + minute) * 60_000 - Math.floor(at / 60_000) * 60_000) / 60_000,
  )
  return { day, hour, minute, second, offset }
}

// Ticks once a second; the snapshot is rounded so it only changes when the second does.
const subscribe = (onTick: () => void) => {
  const id = setInterval(onTick, 1000)
  return () => clearInterval(id)
}
const currentSecond = () => Math.floor(Date.now() / 1000) * 1000
const onServer = () => null

const QUARTER = 15 * 60_000
const ROW = 8
const GAP = 4

function Face({
  hour,
  minute,
  second,
  night,
}: {
  hour: number
  minute: number
  second?: number
  night: boolean
}) {
  const hand = (angle: number, length: number, className: string, width = 2) => (
    <line
      x1={20}
      y1={20}
      x2={20 + length * Math.sin((angle * Math.PI) / 180)}
      y2={20 - length * Math.cos((angle * Math.PI) / 180)}
      strokeWidth={width}
      strokeLinecap="round"
      className={className}
    />
  )
  // Fixed colors, not theme ones: a night face stays dark and a day face light in either theme.
  const ink = night ? 'stroke-zinc-100' : 'stroke-zinc-900'
  return (
    <svg viewBox="0 0 40 40" className="size-14 shrink-0" aria-hidden="true">
      <circle
        cx={20}
        cy={20}
        r={19}
        className={night ? 'fill-zinc-900 stroke-zinc-700' : 'fill-white stroke-zinc-300'}
      />
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i * Math.PI) / 6
        return (
          <line
            // biome-ignore lint/suspicious/noArrayIndexKey: one tick per hour of the dial
            key={i}
            x1={20 + 15.5 * Math.sin(a)}
            y1={20 - 15.5 * Math.cos(a)}
            x2={20 + 17 * Math.sin(a)}
            y2={20 - 17 * Math.cos(a)}
            strokeWidth={1}
            className={cn(ink, 'opacity-50')}
          />
        )
      })}
      {hand(((hour % 12) + minute / 60) * 30, 9, ink, 2.5)}
      {hand((minute + (second ?? 0) / 60) * 6, 13, ink)}
      {second !== undefined && hand(second * 6, 14, 'stroke-primary', 1)}
      <circle cx={20} cy={20} r={1.5} className={night ? 'fill-zinc-100' : 'fill-zinc-900'} />
    </svg>
  )
}

export interface WorldClockProps extends Omit<React.ComponentProps<'div'>, 'children'> {
  zones: WorldClockZone[]
  /** Faces with hands, or only the digits. Default `analog`. */
  variant?: 'analog' | 'digital'
  /** The viewer's zone, which offsets are measured from. Default the browser's. */
  timeZone?: string
  locale?: string
  labels?: Partial<WorldClockLabels>
}

/**
 * Clocks for several time zones, each with how far it is from yours, whether it is day or night
 * there, and "tomorrow" or "yesterday" when the date differs. Drag the scrubber to move every
 * clock together and plan a meeting; working hours are shaded on it, a row per clock.
 */
function WorldClock({
  zones,
  variant = 'analog',
  timeZone,
  locale: localeProp,
  labels: labelsProp,
  className,
  ...props
}: WorldClockProps) {
  const labels = useLabels('world-clock', defaultWorldClockLabels, labelsProp)
  const locale = useLocale(localeProp)
  const labelId = React.useId()
  const [shift, setShift] = React.useState(0)
  // Null on the server and while hydrating, so the first paint never shows the wrong time.
  const now = React.useSyncExternalStore<number | null>(subscribe, currentSecond, onServer)

  const viewer = timeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone
  // A planned time snaps to the quarter hour, the way meetings are set.
  const base = now === null ? 0 : Math.round(now / QUARTER) * QUARTER
  const at = now === null ? 0 : shift ? base + shift * 60_000 : now
  const here = wallClock(viewer, at)
  const time = (zone: string) =>
    new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit', timeZone: zone }).format(
      at,
    )
  const relative = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' })
  const height = zones.length * (ROW + GAP) - GAP

  return (
    <div
      data-slot="world-clock"
      className={cn('flex w-full max-w-md flex-col gap-5', className)}
      {...props}
    >
      <ul className="flex flex-col divide-y">
        {zones.map((zone) => {
          const wall = wallClock(zone.timeZone, at)
          const ahead = wall.offset - here.offset
          const days = Math.round((wall.day - here.day) / 86_400_000)
          // shortcut: day is 6:00 to 18:00 everywhere; use real sunrise data if a map needs it.
          const night = wall.hour < 6 || wall.hour >= 18
          return (
            <li
              key={`${zone.city}-${zone.timeZone}`}
              data-slot="world-clock-zone"
              data-night={night || undefined}
              className="flex items-center gap-3 py-2.5"
            >
              {variant === 'analog' && now !== null && (
                <Face
                  hour={wall.hour}
                  minute={wall.minute}
                  second={shift ? undefined : wall.second}
                  night={night}
                />
              )}
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="truncate font-medium">{zone.city}</span>
                {now !== null && (
                  <span className="text-muted-foreground text-xs">
                    {days !== 0 && <span>{relative.format(days, 'day')}, </span>}
                    {ahead ? labels.offset(ahead) : labels.same}
                  </span>
                )}
              </div>
              {now !== null && (
                <span className="flex items-center gap-1.5">
                  <span data-slot="world-clock-time" className="font-semibold text-xl tabular-nums">
                    {time(zone.timeZone)}
                  </span>
                  {night ? (
                    <MoonIcon
                      aria-hidden="true"
                      className="size-4 text-indigo-500 dark:text-indigo-300"
                    />
                  ) : (
                    <SunIcon aria-hidden="true" className="size-4 text-amber-500" />
                  )}
                  <span className="sr-only">{night ? labels.night : labels.day}</span>
                </span>
              )}
            </li>
          )
        })}
      </ul>
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2 text-sm">
          <span id={labelId} className="font-medium">
            {labels.scrubber}
          </span>
          {shift ? (
            <button
              type="button"
              onClick={() => setShift(0)}
              className="relative rounded-md px-1.5 text-muted-foreground underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50 pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))]"
            >
              {labels.backToNow}
            </button>
          ) : (
            <span className="text-muted-foreground">{labels.now}</span>
          )}
        </div>
        <SliderPrimitive.Root
          min={-720}
          max={720}
          step={15}
          value={[shift]}
          onValueChange={([value]) => setShift(value ?? 0)}
          className="relative flex touch-none select-none items-center"
          style={{ height: height + 8 }}
        >
          <SliderPrimitive.Track className="relative flex grow flex-col" style={{ gap: GAP }}>
            {zones.map((zone) => {
              // Where the zone's working hours fall in the 24 hours around now.
              // shortcut: one offset per zone for the whole window, so a daylight saving change
              // inside it is off by an hour; split the window at the change if that matters.
              const start = wallClock(zone.timeZone, base)
              const minuteNow = start.hour * 60 + start.minute
              const spans = [-1440, 0, 1440]
                .map((k) => [
                  Math.max(-720, (zone.workStart ?? 9) * 60 - minuteNow + k),
                  Math.min(720, (zone.workEnd ?? 18) * 60 - minuteNow + k),
                ])
                .filter(([from = 0, to = 0]) => to > from)
              return (
                <span
                  key={`${zone.city}-${zone.timeZone}`}
                  data-slot="world-clock-band"
                  className="relative block overflow-hidden rounded-full bg-muted"
                  style={{ height: ROW }}
                >
                  {now !== null &&
                    spans.map(([from = 0, to = 0]) => (
                      <span
                        key={from}
                        data-slot="world-clock-work"
                        className="absolute inset-y-0 bg-emerald-500/70"
                        style={{
                          left: `${((from + 720) / 1440) * 100}%`,
                          width: `${((to - from) / 1440) * 100}%`,
                        }}
                      />
                    ))}
                </span>
              )
            })}
            <span
              aria-hidden="true"
              className="absolute inset-y-0 left-1/2 w-px bg-foreground/30"
            />
          </SliderPrimitive.Track>
          <SliderPrimitive.Thumb
            aria-labelledby={labelId}
            aria-valuetext={shift && now !== null ? labels.at(time(viewer)) : labels.now}
            className="relative block w-1.5 rounded-full bg-foreground shadow-sm outline-none ring-ring/50 transition-shadow hover:ring-4 focus-visible:ring-4 pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))]"
            style={{ height: height + 8 }}
          />
        </SliderPrimitive.Root>
        <div aria-hidden="true" className="flex justify-between text-muted-foreground text-xs">
          <span>{labels.offset(-720)}</span>
          <span>{shift ? labels.offset(shift) : labels.now}</span>
          <span>{labels.offset(720)}</span>
        </div>
      </div>
    </div>
  )
}

export { WorldClock }
