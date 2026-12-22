'use client'

import { StarIcon, TriangleAlertIcon } from 'lucide-react'
import * as React from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { SegmentedControl, SegmentedControlItem } from '@/components/ui/segmented-control'
import { Switch } from '@/components/ui/switch'
import { cn } from '@/lib/utils'

type When = Date | string | number

export interface ScheduleTrack {
  id: string
  /** A room or a stage, shown over its column. */
  name: string
}

export interface ScheduleSpeaker {
  name: string
  role?: string
  bio?: string
  /** Photo URL. Left out, the initials stand in. */
  image?: string
}

export interface ScheduleSession {
  id: string
  title: string
  /** The `id` of the track it runs in. */
  track: string
  start: When
  end: When
  speakers?: ScheduleSpeaker[]
  /** Shown in the session's dialog. */
  description?: string
}

export interface Event02Labels {
  /** Names the day switcher for screen readers. */
  days: string
  mySchedule: string
  /** The star on each session, a toggle button. */
  save: (title: string) => string
  /** The button in the dialog. */
  add: string
  remove: string
  saved: (count: number) => string
  clash: string
  /** Read out for a starred session that overlaps another starred one. */
  clashWith: (title: string) => string
  live: string
  now: string
  empty: string
  timeZone: (zone: string) => string
}

export interface Event02Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** The small line over the heading. `null` hides it. */
  eyebrow?: React.ReactNode | null
  title?: React.ReactNode
  description?: React.ReactNode | null
  /** The columns, in order. */
  tracks?: ScheduleTrack[]
  /** Every session, in any order; they are grouped by day in the shown time zone. */
  sessions?: ScheduleSession[]
  /** Ids starred when the block loads, such as the ones you saved for this visitor. */
  defaultSaved?: string[]
  /** Called with every starred id whenever a star changes, to keep them for next time. */
  onSavedChange?: (ids: string[]) => void
  /** Locale for days and times. Defaults to the browser's. */
  locale?: string
  /** Time zone for days and times. Defaults to the visitor's. */
  timeZone?: string
  labels?: Partial<Event02Labels>
}

const defaultLabels: Event02Labels = {
  days: 'Day',
  mySchedule: 'Only my schedule',
  save: (title) => `Save ${title} to my schedule`,
  add: 'Add to my schedule',
  remove: 'Remove from my schedule',
  saved: (count) => (count === 1 ? '1 session saved' : `${count} sessions saved`),
  clash: 'Clash',
  clashWith: (title) => `Overlaps with ${title}`,
  live: 'Live',
  now: 'Now',
  empty: 'Star a session to build your schedule.',
  timeZone: (zone) => `Times in your time zone, ${zone.replace(/_/g, ' ')}`,
}

// Two hours before the hour the page loads, so the demo always shows a session running now.
const base = new Date()
base.setMinutes(0, 0, 0)
base.setHours(base.getHours() - 2)
const at = (day: number, hours: number) => new Date(base.getTime() + (day * 24 + hours) * 3_600_000)

const defaultTracks: ScheduleTrack[] = [
  { id: 'main', name: 'Main stage' },
  { id: 'atrium', name: 'Atrium' },
  { id: 'lab', name: 'Workshop lab' },
]

const ada = { name: 'Ada Okafor', role: 'CTO, Lumen', bio: 'Ada built Lumen’s sync engine.' }
const mateo = {
  name: 'Mateo Rossi',
  role: 'Design lead, Fieldnote',
  bio: 'Mateo has shipped design systems for banks, newsrooms and one very busy airline.',
}
const priya = {
  name: 'Priya Natarajan',
  role: 'Staff engineer, Northwind',
  bio: 'Priya keeps payments up during the busiest week of the year.',
}
const lena = {
  name: 'Lena Fischer',
  role: 'Founder, Tidewater',
  bio: 'Lena turned a side project into a company used by two thousand schools.',
}

const defaultSessions: ScheduleSession[] = [
  {
    id: 's1',
    title: 'Opening keynote',
    track: 'main',
    start: at(0, 0),
    end: at(0, 1),
    speakers: [ada],
    description: 'Why the calmest products win, and what that means for the way teams ship.',
  },
  {
    id: 's2',
    title: 'Design systems that survive a reorg',
    track: 'main',
    start: at(0, 1.5),
    end: at(0, 2.5),
    speakers: [mateo],
    description: 'Ownership, versioning and the three decisions that keep a system alive.',
  },
  {
    id: 's3',
    title: 'Payments at peak load',
    track: 'atrium',
    start: at(0, 1.5),
    end: at(0, 2.25),
    speakers: [priya],
    description: 'A tour of the dashboards and runbooks behind a zero-downtime holiday week.',
  },
  {
    id: 's4',
    title: 'Hands-on: accessible forms',
    track: 'lab',
    start: at(0, 0.5),
    end: at(0, 2),
    speakers: [mateo, priya],
    description: 'Bring a laptop. We rebuild a checkout form that works with every input method.',
  },
  {
    id: 's5',
    title: 'Lunch',
    track: 'atrium',
    start: at(0, 2.5),
    end: at(0, 3.25),
  },
  {
    id: 's6',
    title: 'From side project to company',
    track: 'main',
    start: at(0, 3.25),
    end: at(0, 4),
    speakers: [lena],
    description: 'The first hire, the first price and the first customer who said no.',
  },
  {
    id: 's7',
    title: 'Hands-on: profiling React',
    track: 'lab',
    start: at(0, 2.5),
    end: at(0, 4),
    speakers: [ada],
  },
  {
    id: 's8',
    title: 'Panel: shipping weekly without fear',
    track: 'main',
    start: at(1, 0),
    end: at(1, 1),
    speakers: [ada, lena],
  },
  {
    id: 's9',
    title: 'Office hours',
    track: 'atrium',
    start: at(1, 0.5),
    end: at(1, 1.5),
  },
]

/** A clock in whole minutes. The server has none, so the first client render brings it in. */
const subscribeClock = (onTick: () => void) => {
  const id = setInterval(onTick, 15_000)
  return () => clearInterval(id)
}
const readClock = () => Math.floor(Date.now() / 60_000) * 60_000
const noClock = () => null

const ms = (when: When) => new Date(when).getTime()
const SLOT = 5 * 60_000
const HOUR = 3_600_000

const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()

/**
 * A multi-track conference schedule: rooms as columns and time running down, so parallel
 * sessions sit side by side. Visitors star sessions into their own schedule, starred sessions
 * that overlap are flagged, a red line marks the time now, and each session opens a dialog with
 * its speakers. Below the container's `3xl` width it becomes one list in time order.
 */
function Event02({
  eyebrow = 'Schedule',
  title = 'Plan your two days',
  description = 'Three rooms run at once. Star the sessions you want and we’ll flag any clashes.',
  tracks = defaultTracks,
  sessions = defaultSessions,
  defaultSaved = ['s1', 's3'],
  onSavedChange,
  locale,
  timeZone,
  labels: labelsProp,
  className,
  ...props
}: Event02Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const headingId = React.useId()
  const mineId = React.useId()
  const now = React.useSyncExternalStore(subscribeClock, readClock, noClock)
  const zone = now === null ? 'UTC' : timeZone
  const [saved, setSaved] = React.useState(() => new Set(defaultSaved))
  const [mineOnly, setMineOnly] = React.useState(false)
  const [picked, setPicked] = React.useState<string | null>(null)
  const [openId, setOpenId] = React.useState<string | null>(null)

  const dayKey = new Intl.DateTimeFormat('en-CA', { dateStyle: 'short', timeZone: zone })
  const dayName = new Intl.DateTimeFormat(locale, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    timeZone: zone,
  })
  const time = new Intl.DateTimeFormat(locale, {
    hour: 'numeric',
    minute: '2-digit',
    timeZone: zone,
  })
  const zoneName = new Intl.DateTimeFormat(locale, { timeZone: zone }).resolvedOptions().timeZone

  const sorted = [...sessions].sort((a, b) => ms(a.start) - ms(b.start))
  const days = new Map<string, ScheduleSession[]>()
  for (const session of sorted) {
    const key = dayKey.format(ms(session.start))
    days.set(key, [...(days.get(key) ?? []), session])
  }
  const keys = [...days.keys()]
  const today = now === null ? undefined : dayKey.format(now)
  const day = picked && days.has(picked) ? picked : today && days.has(today) ? today : keys[0]
  const daySessions = (day && days.get(day)) || []

  // Whole hours around the day's sessions, cut into five-minute rows.
  const from = Math.floor(Math.min(...daySessions.map((s) => ms(s.start))) / HOUR) * HOUR
  const to = Math.ceil(Math.max(...daySessions.map((s) => ms(s.end))) / HOUR) * HOUR
  const rows = Math.max(1, Math.round((to - from) / SLOT))
  const row = (t: number) => Math.round((t - from) / SLOT) + 1
  const hours = Array.from({ length: Math.round((to - from) / HOUR) }, (_, i) => from + i * HOUR)

  const trackIndex = new Map(tracks.map((t, i) => [t.id, i]))
  const trackName = new Map(tracks.map((t) => [t.id, t.name]))

  /** For each starred session of the day, the first other starred one it overlaps. */
  const clashes = new Map<string, ScheduleSession>()
  const starred = daySessions.filter((s) => saved.has(s.id))
  for (const a of starred) {
    const other = starred.find(
      (b) => b.id !== a.id && ms(a.start) < ms(b.end) && ms(b.start) < ms(a.end),
    )
    if (other) clashes.set(a.id, other)
  }

  const shown = mineOnly ? daySessions.filter((s) => saved.has(s.id)) : daySessions
  const nowRow = now !== null && now >= from && now < to ? row(now) : null

  const toggle = (id: string) => {
    const next = new Set(saved)
    if (!next.delete(id)) next.add(id)
    setSaved(next)
    onSavedChange?.([...next])
  }

  const open = sessions.find((s) => s.id === openId)

  return (
    <section
      data-slot="block-event-02"
      aria-labelledby={headingId}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-6xl px-4 py-16 @md:px-6">
        {eyebrow != null && (
          <p className="font-medium text-primary text-sm uppercase tracking-wider">{eyebrow}</p>
        )}
        <h2 id={headingId} className="mt-2 text-balance text-title">
          {title}
        </h2>
        {description != null && (
          <p className="mt-3 max-w-2xl text-pretty text-muted-foreground">{description}</p>
        )}

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
          {keys.length > 1 && day ? (
            <SegmentedControl value={day} onValueChange={setPicked} aria-label={labels.days}>
              {keys.map((key) => (
                <SegmentedControlItem key={key} value={key}>
                  {dayName.format(ms(days.get(key)?.[0]?.start ?? 0))}
                </SegmentedControlItem>
              ))}
            </SegmentedControl>
          ) : (
            <span />
          )}
          <div className="flex items-center gap-4">
            <span className="text-muted-foreground text-sm tabular-nums" aria-live="polite">
              {labels.saved(saved.size)}
            </span>
            <div className="flex items-center gap-2">
              <Switch id={mineId} checked={mineOnly} onCheckedChange={setMineOnly} />
              <Label htmlFor={mineId}>{labels.mySchedule}</Label>
            </div>
          </div>
        </div>
        {now !== null && (
          <p className="mt-3 text-muted-foreground text-xs">{labels.timeZone(zoneName)}</p>
        )}

        <div className="mt-6 overflow-x-auto">
          <div
            className="@3xl:min-w-max"
            style={{ '--tracks': tracks.length, '--rows': rows } as React.CSSProperties}
          >
            <div
              aria-hidden
              className="hidden @3xl:grid grid-cols-[4rem_repeat(var(--tracks),minmax(11rem,1fr))] gap-x-2 pb-2"
            >
              <span />
              {tracks.map((track, i) => (
                <span
                  key={track.id}
                  className="flex items-center gap-2 font-medium text-sm"
                  style={{ '--track': `var(--chart-${(i % 5) + 1})` } as React.CSSProperties}
                >
                  <span className="size-2 rounded-full bg-(--track)" />
                  {track.name}
                </span>
              ))}
            </div>

            {shown.length === 0 ? (
              <p className="rounded-xl border border-dashed px-4 py-10 text-center text-muted-foreground text-sm">
                {labels.empty}
              </p>
            ) : (
              <ol className="relative flex flex-col gap-2 @3xl:grid @3xl:grid-cols-[4rem_repeat(var(--tracks),minmax(11rem,1fr))] @3xl:grid-rows-[repeat(var(--rows),0.5rem)] @3xl:gap-x-2 @3xl:gap-y-0 @3xl:pt-2">
                {hours.map((hour) => (
                  <li
                    key={hour}
                    aria-hidden
                    className="hidden @3xl:block border-t pt-1 text-muted-foreground text-xs tabular-nums [grid-column:1/-1]"
                    style={{ gridRow: `${row(hour)} / span ${HOUR / SLOT}` }}
                  >
                    {time.format(hour)}
                  </li>
                ))}
                {nowRow !== null && now !== null && (
                  <li
                    data-slot="event-02-now"
                    aria-hidden
                    className="pointer-events-none z-10 hidden @3xl:flex items-center [grid-column:1/-1]"
                    style={{ gridRow: `${nowRow} / span 1` }}
                  >
                    <span className="rounded-full bg-red-500 px-1.5 py-0.5 font-medium text-[10px] text-white tabular-nums">
                      {time.format(now)}
                    </span>
                    <span className="h-0.5 flex-1 bg-red-500" />
                  </li>
                )}
                {shown.map((session) => {
                  const start = ms(session.start)
                  const end = ms(session.end)
                  const live = now !== null && now >= start && now < end
                  const isSaved = saved.has(session.id)
                  const clash = clashes.get(session.id)
                  const index = trackIndex.get(session.track) ?? 0
                  return (
                    <li
                      key={session.id}
                      data-slot="event-02-session"
                      data-state={live ? 'live' : undefined}
                      aria-current={live ? 'time' : undefined}
                      className="group/session relative z-20 flex min-h-0 gap-1 overflow-hidden rounded-lg border border-l-4 border-l-(--track) bg-card p-2 shadow-xs transition-shadow hover:shadow-md @3xl:my-0.5 @3xl:[grid-column:var(--col)] @3xl:[grid-row:var(--row)] data-[state=live]:ring-2 data-[state=live]:ring-red-500/60"
                      style={
                        {
                          '--track': `var(--chart-${(index % 5) + 1})`,
                          '--col': index + 2,
                          '--row': `${row(start)} / ${row(end)}`,
                        } as React.CSSProperties
                      }
                    >
                      <button
                        type="button"
                        onClick={() => setOpenId(session.id)}
                        className="min-w-0 flex-1 self-start rounded-sm text-left outline-none after:absolute after:inset-0 focus-visible:ring-[3px] focus-visible:ring-ring/50"
                      >
                        <span className="flex flex-wrap items-center gap-1.5 text-muted-foreground text-xs tabular-nums">
                          {time.formatRange(start, end)}
                          <span className="@3xl:hidden">· {trackName.get(session.track)}</span>
                          {live && (
                            <Badge className="h-4 gap-1 bg-red-500 px-1.5 text-[10px] text-white">
                              <span className="size-1.5 animate-pulse rounded-full bg-white motion-reduce:animate-none" />
                              {labels.live}
                            </Badge>
                          )}
                        </span>
                        <span className="mt-0.5 block font-medium text-sm leading-snug">
                          {session.title}
                        </span>
                        {session.speakers?.length ? (
                          <span className="block truncate text-muted-foreground text-xs">
                            {session.speakers.map((s) => s.name).join(', ')}
                          </span>
                        ) : null}
                      </button>
                      <div className="relative z-10 flex flex-col items-end gap-1">
                        <button
                          type="button"
                          aria-pressed={isSaved}
                          aria-label={labels.save(session.title)}
                          onClick={() => toggle(session.id)}
                          className="relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))] flex size-7 items-center justify-center rounded-md text-muted-foreground outline-none transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-pressed:text-amber-500"
                        >
                          <StarIcon
                            aria-hidden
                            className={cn(
                              'size-4 transition-transform duration-200 motion-reduce:transition-none',
                              isSaved && 'scale-110 fill-current',
                            )}
                          />
                        </button>
                        {clash && (
                          <span
                            title={labels.clashWith(clash.title)}
                            className="flex items-center gap-0.5 rounded bg-amber-500/15 px-1 font-medium text-[10px] text-amber-700 dark:text-amber-400"
                          >
                            <TriangleAlertIcon aria-hidden className="size-3" />
                            {labels.clash}
                            <span className="sr-only">: {labels.clashWith(clash.title)}</span>
                          </span>
                        )}
                      </div>
                    </li>
                  )
                })}
              </ol>
            )}
          </div>
        </div>
      </div>

      <Dialog open={open !== undefined} onOpenChange={(o) => !o && setOpenId(null)}>
        {open && (
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="leading-snug">{open.title}</DialogTitle>
              <DialogDescription>
                {dayName.format(ms(open.start))} · {time.formatRange(ms(open.start), ms(open.end))}{' '}
                · {trackName.get(open.track)}
              </DialogDescription>
            </DialogHeader>
            <DialogBody className="flex flex-col gap-4">
              {open.description && <p className="text-pretty text-sm">{open.description}</p>}
              {open.speakers?.map((speaker) => (
                <div key={speaker.name} className="flex gap-3">
                  <span className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-primary/20 to-muted font-semibold text-primary text-sm">
                    {speaker.image ? (
                      <img src={speaker.image} alt="" className="size-full object-cover" />
                    ) : (
                      <span aria-hidden>{initials(speaker.name)}</span>
                    )}
                  </span>
                  <div className="min-w-0 text-sm">
                    <p className="font-medium">{speaker.name}</p>
                    {speaker.role && <p className="text-muted-foreground">{speaker.role}</p>}
                    {speaker.bio && <p className="mt-1 text-pretty">{speaker.bio}</p>}
                  </div>
                </div>
              ))}
            </DialogBody>
            <DialogFooter>
              <Button
                variant={saved.has(open.id) ? 'outline' : 'default'}
                onClick={() => toggle(open.id)}
              >
                <StarIcon aria-hidden className={cn(saved.has(open.id) && 'fill-current')} />
                {saved.has(open.id) ? labels.remove : labels.add}
              </Button>
            </DialogFooter>
          </DialogContent>
        )}
      </Dialog>
    </section>
  )
}

export { Event02 }
