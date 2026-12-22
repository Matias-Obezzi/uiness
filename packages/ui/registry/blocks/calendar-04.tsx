'use client'

import {
  CarIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  FootprintsIcon,
  type LucideIcon,
  MapPinIcon,
  TrainFrontIcon,
  TriangleAlertIcon,
} from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { addDays, dateKey, isSameDay, startOfDay } from '@/components/ui/calendar'
import { cn } from '@/lib/utils'

export type TravelMode = 'walk' | 'drive' | 'transit'

export interface AgendaEvent {
  id: string
  title: string
  start: Date
  end: Date
  location?: string
  /** Any CSS color. Default `var(--chart-1)`. */
  color?: string
  /** The trip to get here from the event before. */
  travel?: { minutes: number; mode?: TravelMode }
}

export interface Calendar04Labels {
  today: string
  previousWeek: string
  nextWeek: string
  /** Names the row of days. */
  week: string
  now: string
  nothing: string
  /** A length of time, like "1 h 30 min". */
  duration: (minutes: number) => string
  free: (duration: string) => string
  travel: (duration: string, mode: TravelMode) => string
  leaveBy: (time: string) => string
  /** The trip takes longer than the gap. */
  short: (duration: string) => string
  endsIn: (duration: string) => string
}

export interface Calendar04Props extends React.ComponentProps<'section'> {
  events?: AgendaEvent[]
  locale?: string
  labels?: Partial<Calendar04Labels>
}

const defaultLabels: Calendar04Labels = {
  today: 'Today',
  previousWeek: 'Previous week',
  nextWeek: 'Next week',
  week: 'Days of the week',
  now: 'Now',
  nothing: 'Nothing planned.',
  duration: (minutes) =>
    minutes >= 60
      ? `${Math.floor(minutes / 60)} h${minutes % 60 ? ` ${minutes % 60} min` : ''}`
      : `${minutes} min`,
  free: (duration) => `Free for ${duration}`,
  travel: (duration, mode) =>
    `${duration} ${mode === 'walk' ? 'walk' : mode === 'drive' ? 'drive' : 'by transit'}`,
  leaveBy: (time) => `leave by ${time}`,
  short: (duration) => `${duration} short`,
  endsIn: (duration) => `Ends in ${duration}`,
}

const modeIcon: Record<TravelMode, LucideIcon> = {
  walk: FootprintsIcon,
  drive: CarIcon,
  transit: TrainFrontIcon,
}

/** Today and the next two days, built around the moment the block is shown. */
function makeDefaults(): AgendaEvent[] {
  const today = startOfDay(new Date())
  const at = (day: number, hour: number, minute = 0) => {
    const d = addDays(today, day)
    d.setHours(hour, minute)
    return d
  }
  return [
    {
      id: 'coffee',
      title: 'Coffee with Mia',
      start: at(0, 8, 30),
      end: at(0, 9),
      location: 'Café Lumen',
      color: 'var(--chart-2)',
    },
    {
      id: 'review',
      title: 'Design review',
      start: at(0, 9, 30),
      end: at(0, 10, 30),
      location: 'Office, room 4B',
      travel: { minutes: 15, mode: 'walk' },
    },
    {
      id: 'workshop',
      title: 'Client workshop',
      start: at(0, 11),
      end: at(0, 12),
      location: 'Northwind HQ',
      color: 'var(--chart-3)',
      travel: { minutes: 35, mode: 'drive' },
    },
    {
      id: 'lunch',
      title: 'Lunch',
      start: at(0, 13),
      end: at(0, 14),
      location: 'Mercado',
      color: 'var(--chart-2)',
      travel: { minutes: 10, mode: 'walk' },
    },
    {
      id: 'dentist',
      title: 'Dentist',
      start: at(0, 16),
      end: at(0, 16, 45),
      location: 'Smile Clinic',
      color: 'var(--chart-4)',
      travel: { minutes: 25, mode: 'transit' },
    },
    {
      id: 'climb',
      title: 'Climbing',
      start: at(0, 19),
      end: at(0, 20, 30),
      location: 'Boulder Hall',
      color: 'var(--chart-5)',
      travel: { minutes: 20, mode: 'drive' },
    },
    {
      id: 'standup',
      title: 'Team standup',
      start: at(1, 9, 30),
      end: at(1, 10),
      location: 'Office',
    },
    {
      id: 'pitch',
      title: 'Investor pitch',
      start: at(1, 14),
      end: at(1, 15),
      location: 'Harbor Tower',
      color: 'var(--chart-3)',
      travel: { minutes: 30, mode: 'transit' },
    },
    {
      id: 'flight',
      title: 'Flight to Lisbon',
      start: at(2, 7, 15),
      end: at(2, 10, 5),
      location: 'Terminal 2',
      color: 'var(--chart-4)',
    },
  ]
}

const minutesBetween = (a: Date, b: Date) => Math.round((b.getTime() - a.getTime()) / 60_000)

/**
 * A day agenda for a phone. A strip of the week picks the day; its events run down a timeline
 * with the trip between them, when to leave, a warning when the trip does not fit the gap, and
 * the free time left over. On today a line marks now, and the event under way counts down.
 */
function Calendar04({
  events: eventsProp,
  locale,
  labels: labelsProp,
  className,
  ...props
}: Calendar04Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const [events] = React.useState(() => eventsProp ?? makeDefaults())
  const [now, setNow] = React.useState(() => new Date())
  const [day, setDay] = React.useState(() => startOfDay(new Date()))

  React.useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30_000)
    return () => clearInterval(timer)
  }, [])

  const fmt = {
    time: new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit' }),
    month: new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }),
    weekday: new Intl.DateTimeFormat(locale, { weekday: 'narrow' }),
    full: new Intl.DateTimeFormat(locale, { dateStyle: 'full' }),
  }
  const monday = addDays(day, -((day.getDay() + 6) % 7))
  const week = Array.from({ length: 7 }, (_, i) => addDays(monday, i))
  const busyDays = new Set(events.map((e) => dateKey(e.start)))
  const isToday = isSameDay(day, now)
  const list = events
    .filter((e) => isSameDay(e.start, day))
    .sort((a, b) => a.start.getTime() - b.start.getTime())

  const nowLine = (
    <li key="now" className="flex items-center gap-2 text-destructive text-xs" data-slot="now">
      <span aria-hidden className="size-2.5 rounded-full bg-destructive" />
      <span className="font-semibold tabular-nums">
        {labels.now} · {fmt.time.format(now)}
      </span>
      <span aria-hidden className="h-px flex-1 bg-destructive" />
    </li>
  )
  const live = isToday && list.some((e) => e.start <= now && now < e.end)
  let nowPlaced = !isToday || live
  const rows: React.ReactNode[] = []
  list.forEach((event, i) => {
    const prev = list[i - 1]
    const travel = event.travel?.minutes ?? 0
    const leave = new Date(event.start.getTime() - travel * 60_000)
    if (!nowPlaced && now < (travel ? leave : event.start)) {
      rows.push(nowLine)
      nowPlaced = true
    }
    const gap = prev ? minutesBetween(prev.end, event.start) : Number.POSITIVE_INFINITY
    const free = gap - travel
    if (prev && free >= 30) {
      rows.push(
        <li key={`${event.id}-free`} className="ps-[4.25rem] text-muted-foreground text-xs">
          {labels.free(labels.duration(free))}
        </li>,
      )
    }
    if (travel) {
      const Icon = modeIcon[event.travel?.mode ?? 'drive']
      const short = free < 0
      rows.push(
        <li
          key={`${event.id}-travel`}
          data-short={short || undefined}
          className="flex items-center gap-2 ps-[4.25rem] text-muted-foreground text-xs data-short:text-destructive"
        >
          {short ? (
            <TriangleAlertIcon aria-hidden className="size-3.5" />
          ) : (
            <Icon aria-hidden className="size-3.5" />
          )}
          <span>
            {labels.travel(labels.duration(travel), event.travel?.mode ?? 'drive')}
            {' · '}
            {short ? labels.short(labels.duration(-free)) : labels.leaveBy(fmt.time.format(leave))}
          </span>
        </li>,
      )
    }
    if (!nowPlaced && now < event.start) {
      rows.push(nowLine)
      nowPlaced = true
    }
    const underway = isToday && event.start <= now && now < event.end
    const total = minutesBetween(event.start, event.end)
    rows.push(
      <li key={event.id} className="grid grid-cols-[3.75rem_minmax(0,1fr)] gap-2">
        <time
          dateTime={event.start.toISOString()}
          className="pt-2.5 text-end text-muted-foreground text-xs tabular-nums"
        >
          {fmt.time.format(event.start)}
        </time>
        <article
          aria-current={underway ? 'time' : undefined}
          style={{ '--event-color': event.color ?? 'var(--chart-1)' } as React.CSSProperties}
          className={cn(
            'grid gap-1 rounded-xl border-(--event-color) border-s-4 bg-(--event-color)/10 px-3 py-2.5',
            underway && 'ring-2 ring-(--event-color)/40',
          )}
        >
          <h4 className="font-medium text-sm leading-snug">{event.title}</h4>
          <p className="text-muted-foreground text-xs tabular-nums">
            {fmt.time.formatRange(event.start, event.end)} · {labels.duration(total)}
          </p>
          {event.location && (
            <p className="flex items-center gap-1 text-muted-foreground text-xs">
              <MapPinIcon aria-hidden className="size-3" />
              {event.location}
            </p>
          )}
          {underway && (
            <div className="mt-1 grid gap-1">
              <span aria-hidden className="h-1 overflow-hidden rounded-full bg-(--event-color)/20">
                <span
                  className="block h-full rounded-full bg-(--event-color)"
                  style={{ width: `${(minutesBetween(event.start, now) / total) * 100}%` }}
                />
              </span>
              <span className="font-medium text-xs">
                {labels.endsIn(labels.duration(minutesBetween(now, event.end)))}
              </span>
            </div>
          )}
        </article>
      </li>,
    )
  })
  if (!nowPlaced && list.length) rows.push(nowLine)

  return (
    <section
      data-slot="block-calendar-04"
      aria-labelledby={`${id}-day`}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-sm px-4 py-10">
        <div className="grid gap-4 overflow-clip rounded-[2rem] border bg-card p-4 shadow-sm">
          <div className="flex items-center gap-1">
            <p className="me-auto ps-1 font-semibold">{fmt.month.format(day)}</p>
            <Button variant="outline" size="sm" onClick={() => setDay(startOfDay(new Date()))}>
              {labels.today}
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label={labels.previousWeek}
              onClick={() => setDay(addDays(day, -7))}
            >
              <ChevronLeftIcon />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label={labels.nextWeek}
              onClick={() => setDay(addDays(day, 7))}
            >
              <ChevronRightIcon />
            </Button>
          </div>

          {/* biome-ignore lint/a11y/useSemanticElements: a fieldset would bring its own box model */}
          <div role="group" aria-label={labels.week} className="grid grid-cols-7 gap-1">
            {week.map((d) => {
              const selected = isSameDay(d, day)
              return (
                <button
                  key={dateKey(d)}
                  type="button"
                  aria-label={fmt.full.format(d)}
                  aria-pressed={selected}
                  aria-current={isSameDay(d, now) ? 'date' : undefined}
                  onClick={() => setDay(d)}
                  className={cn(
                    'relative flex h-14 flex-col items-center justify-center gap-0.5 rounded-xl text-sm outline-none transition-colors hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50',
                    'aria-[current=date]:font-semibold aria-[current=date]:text-primary',
                    selected &&
                      'bg-primary text-primary-foreground hover:bg-primary/90 aria-[current=date]:text-primary-foreground',
                  )}
                >
                  <span aria-hidden className="text-[11px] opacity-70">
                    {fmt.weekday.format(d)}
                  </span>
                  <span aria-hidden className="tabular-nums">
                    {d.getDate()}
                  </span>
                  <span
                    aria-hidden
                    className={cn(
                      'size-1 rounded-full bg-current',
                      !busyDays.has(dateKey(d)) && 'invisible',
                    )}
                  />
                </button>
              )
            })}
          </div>

          <h3 id={`${id}-day`} aria-live="polite" className="ps-1 font-medium text-sm">
            {fmt.full.format(day)}
          </h3>
          {list.length ? (
            <ol className="grid gap-2.5">{rows}</ol>
          ) : (
            <p className="py-8 text-center text-muted-foreground text-sm">{labels.nothing}</p>
          )}
        </div>
      </div>
    </section>
  )
}

export { Calendar04 }
