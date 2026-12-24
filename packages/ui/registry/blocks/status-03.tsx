'use client'

import { WrenchIcon } from 'lucide-react'
import * as React from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Calendar, isSameDay } from '@/components/ui/calendar'
import { ChipGroup, ChipGroupItem } from '@/components/ui/chip-group'
import { FlipClock } from '@/components/ui/flip-clock'
import { cn } from '@/lib/utils'

export interface MaintenanceWindow {
  id: string
  title: string
  /** ISO date and time, like "2026-12-24T02:00:00Z". */
  start: string
  end: string
  regions: string[]
  /** What goes down or slows while it runs. */
  components?: string[]
  description?: string
}

export type MaintenanceState = 'upcoming' | 'active' | 'completed'

export interface Status03Labels {
  next: string
  startsIn: string
  endsIn: string
  none: string
  /** Days before the clock, like "3d". */
  days: (days: number) => string
  regions: string
  calendar: string
  schedule: string
  /** Over the list when a day is picked. */
  showAll: string
  empty: string
  states: Record<MaintenanceState, string>
  affects: (components: string[]) => string
}

export interface Status03Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  title?: React.ReactNode
  description?: React.ReactNode | null
  /** Defaults to a few windows around today. */
  windows?: MaintenanceWindow[]
  /** The time to start the clock from. Defaults to now; the clock ticks from there. */
  now?: Date | number
  /** Locale of the dates and times. Defaults to the browser's. */
  locale?: string
  labels?: Partial<Status03Labels>
}

const defaultLabels: Status03Labels = {
  next: 'Next maintenance',
  startsIn: 'Starts in',
  endsIn: 'In progress, ends in',
  none: 'No maintenance scheduled.',
  days: (days) => `${days}d`,
  regions: 'Regions',
  calendar: 'Days with maintenance',
  schedule: 'Schedule',
  showAll: 'Show every day',
  empty: 'No maintenance matches these filters.',
  states: { upcoming: 'Upcoming', active: 'In progress', completed: 'Completed' },
  affects: (components) => `Affects ${components.join(', ')}`,
}

/** A few windows around the day of `now`, at local hours, so the demo never goes stale. */
function windowsAround(now: number): MaintenanceWindow[] {
  const day = new Date(now)
  const at = (days: number, hours: number) =>
    new Date(day.getFullYear(), day.getMonth(), day.getDate() + days, hours).toISOString()
  return [
    {
      id: 'network',
      title: 'Network upgrade',
      start: at(-3, 3),
      end: at(-3, 4),
      regions: ['South America'],
      components: ['API'],
      description: 'New routers in São Paulo. Requests were rerouted with no downtime.',
    },
    {
      id: 'failover',
      title: 'Database failover drill',
      start: at(2, 2),
      end: at(2, 4),
      regions: ['US East', 'US West'],
      components: ['Database', 'API'],
      description: 'Writes pause for up to five minutes while we switch to the replica.',
    },
    {
      id: 'certificates',
      title: 'CDN certificate rotation',
      start: at(5, 22),
      end: at(6, 0),
      regions: ['Europe'],
      components: ['CDN'],
    },
    {
      id: 'search',
      title: 'Search index rebuild',
      start: at(9, 1),
      end: at(9, 5),
      regions: ['Europe', 'Asia Pacific'],
      components: ['Search'],
      description: 'Search results may be a few minutes behind while the index rebuilds.',
    },
  ]
}

export function maintenanceState(window: MaintenanceWindow, now: number): MaintenanceState {
  if (now < Date.parse(window.start)) return 'upcoming'
  return now < Date.parse(window.end) ? 'active' : 'completed'
}

const pad = (n: number) => String(n).padStart(2, '0')

const STATE: Record<MaintenanceState, string> = {
  upcoming: 'border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-300',
  active: 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300',
  completed: 'text-muted-foreground',
}

/**
 * Scheduled maintenance: a split-flap countdown to the next window (or to the end of the one
 * running), the windows filtered by region, and a calendar where only days with maintenance can
 * be picked to narrow the list. The clock ticks every second from `now`.
 */
function Status03({
  title = 'Scheduled maintenance',
  description = 'Planned work on our infrastructure. Times are in your time zone.',
  windows: windowsProp,
  now,
  locale,
  labels: labelsProp,
  className,
  ...props
}: Status03Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const headingId = React.useId()
  const regionsId = React.useId()
  // The clock starts at `now` and moves with the real one, so a throttled tab does not drift.
  const [start] = React.useState(() => ({
    at: now === undefined ? Date.now() : new Date(now).getTime(),
    real: Date.now(),
  }))
  const [clock, setClock] = React.useState(start.at)
  React.useEffect(() => {
    const id = setInterval(() => setClock(start.at + Date.now() - start.real), 1000)
    return () => clearInterval(id)
  }, [start])

  const [defaults] = React.useState(() => windowsAround(start.at))
  const windows = [...(windowsProp ?? defaults)].sort(
    (a, b) => Date.parse(a.start) - Date.parse(b.start),
  )
  const allRegions = [...new Set(windows.flatMap((w) => w.regions))]
  const [regions, setRegions] = React.useState<string[]>([])
  const [day, setDay] = React.useState<Date | null>(null)

  const inRegions = windows.filter(
    (w) => !regions.length || w.regions.some((r) => regions.includes(r)),
  )
  const shown = day ? inRegions.filter((w) => isSameDay(new Date(w.start), day)) : inRegions
  const active = windows.find((w) => maintenanceState(w, clock) === 'active')
  const target = active ?? windows.find((w) => maintenanceState(w, clock) === 'upcoming')
  const left = target ? Math.max(0, Date.parse(active ? target.end : target.start) - clock) : 0
  const seconds = Math.floor(left / 1000)
  const days = Math.floor(seconds / 86_400)

  const dateTime = new Intl.DateTimeFormat(locale, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
  const time = new Intl.DateTimeFormat(locale, {
    hour: 'numeric',
    minute: '2-digit',
    timeZoneName: 'short',
  })

  return (
    <section
      data-slot="block-status-03"
      aria-labelledby={headingId}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-6 py-12 @3xl:py-16">
        <header>
          <h2 id={headingId} className="text-balance text-title">
            {title}
          </h2>
          {description && <p className="mt-2 text-muted-foreground">{description}</p>}
        </header>

        <div className="flex flex-col gap-4 rounded-xl border bg-muted/30 p-5 @2xl:flex-row @2xl:items-center @2xl:justify-between">
          <div className="min-w-0">
            <p className="text-muted-foreground text-sm">{labels.next}</p>
            <p className="mt-1 font-semibold text-lg">{target ? target.title : labels.none}</p>
            {target && (
              <p className="text-muted-foreground text-sm">
                {dateTime.format(new Date(target.start))} – {time.format(new Date(target.end))}
              </p>
            )}
          </div>
          {target && (
            <p data-slot="status-countdown" className="flex flex-col gap-2 @2xl:items-end">
              <span className="text-muted-foreground text-sm">
                {active ? labels.endsIn : labels.startsIn}
              </span>
              <span className="flex items-center gap-2">
                {days > 0 && (
                  <span className="font-bold font-mono text-3xl tabular-nums">
                    {labels.days(days)}
                  </span>
                )}
                <FlipClock
                  value={`${pad(Math.floor(seconds / 3600) % 24)}:${pad(Math.floor(seconds / 60) % 60)}:${pad(seconds % 60)}`}
                  className="text-3xl"
                />
              </span>
            </p>
          )}
        </div>

        <div className="grid grid-cols-[minmax(0,1fr)] gap-8 @3xl:grid-cols-[auto_minmax(0,1fr)]">
          <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-2">
              <p id={regionsId} className="font-medium text-sm">
                {labels.regions}
              </p>
              <ChipGroup
                type="multiple"
                aria-labelledby={regionsId}
                value={regions}
                onValueChange={(next) => {
                  setRegions(next)
                  setDay(null)
                }}
                size="sm"
                className="flex flex-wrap gap-1.5 @3xl:max-w-64"
              >
                {allRegions.map((region) => (
                  <ChipGroupItem key={region} value={region}>
                    {region}
                  </ChipGroupItem>
                ))}
              </ChipGroup>
            </div>
            <div className="flex min-w-0 flex-col gap-2 [&>[data-slot=calendar]]:max-w-full [&>[data-slot=calendar]]:overflow-x-auto">
              <p className="font-medium text-sm">{labels.calendar}</p>
              <Calendar
                mode="single"
                selected={day}
                onSelect={setDay}
                defaultMonth={target ? new Date(target.start) : new Date(start.at)}
                today={new Date(clock)}
                disabled={(d) => !inRegions.some((w) => isSameDay(new Date(w.start), d))}
                locale={locale}
                className="w-fit rounded-xl border p-3"
              />
            </div>
          </div>

          <div className="flex min-w-0 flex-col gap-3">
            <div className="flex min-h-9 items-center justify-between gap-3">
              <h3 className="font-semibold text-xl tracking-tight">{labels.schedule}</h3>
              {day && (
                <Button variant="ghost" size="sm" onClick={() => setDay(null)}>
                  {labels.showAll}
                </Button>
              )}
            </div>
            {shown.length ? (
              <ul className="flex flex-col gap-3">
                {shown.map((w) => {
                  const state = maintenanceState(w, clock)
                  return (
                    <li
                      key={w.id}
                      data-state={state}
                      className={cn(
                        'flex gap-4 rounded-xl border p-4',
                        state === 'completed' && 'opacity-70',
                      )}
                    >
                      <span
                        aria-hidden
                        className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted"
                      >
                        <WrenchIcon className="size-4 text-muted-foreground" />
                      </span>
                      <div className="flex min-w-0 flex-1 flex-col gap-1">
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                          <h4 className="font-medium">{w.title}</h4>
                          <Badge variant="outline" className={STATE[state]}>
                            {labels.states[state]}
                          </Badge>
                        </div>
                        <p className="text-muted-foreground text-sm tabular-nums">
                          {dateTime.format(new Date(w.start))} – {time.format(new Date(w.end))}
                        </p>
                        {w.description && <p className="text-sm">{w.description}</p>}
                        {w.components?.length ? (
                          <p className="text-muted-foreground text-sm">
                            {labels.affects(w.components)}
                          </p>
                        ) : null}
                        <ul aria-label={labels.regions} className="mt-1 flex flex-wrap gap-1.5">
                          {w.regions.map((region) => (
                            <li key={region}>
                              <Badge variant="secondary">{region}</Badge>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </li>
                  )
                })}
              </ul>
            ) : (
              <p className="rounded-xl border border-dashed p-6 text-center text-muted-foreground text-sm">
                {labels.empty}
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

export { Status03 }
