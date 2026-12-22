'use client'

import { ChevronLeftIcon, ChevronRightIcon, SendIcon, SparklesIcon } from 'lucide-react'
import * as React from 'react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { AvatarGroup } from '@/components/ui/avatar-group'
import { Button } from '@/components/ui/button'
import { addDays, isSameDay, startOfDay } from '@/components/ui/calendar'
import { Checkbox } from '@/components/ui/checkbox'
import { DatePicker } from '@/components/ui/date-picker'
import { SegmentedControl, SegmentedControlItem } from '@/components/ui/segmented-control'
import { nearestFree, type Slot, SlotPicker } from '@/components/ui/slot-picker'
import { cn } from '@/lib/utils'

export interface TeamMember {
  id: string
  name: string
  avatar?: string
  role?: string
  /** Times taken, on any day. */
  busy: { start: Date; end: Date }[]
}

export interface TeamMeeting {
  start: Date
  end: Date
  /** The ids of the people invited. */
  attendees: string[]
}

export interface Calendar03Labels {
  title: string
  date: string
  previousDay: string
  nextDay: string
  duration: string
  minutes: (count: number) => string
  people: string
  /** The checkbox that keeps a person in the search. */
  include: (name: string) => string
  /** Read for each person's row, with their taken times. */
  busyAt: (name: string, times: string) => string
  free: string
  firstFree: string
  everyoneFree: (from: string, to: string) => string
  noneFree: string
  invite: string
  invited: (when: string) => string
}

export interface Calendar03Props extends React.ComponentProps<'section'> {
  people?: TeamMember[]
  /** Meeting lengths, in minutes. The first is picked at first. */
  durations?: number[]
  /** First and last hour shown. Default 8 and 18. */
  startHour?: number
  endHour?: number
  /** Called with the meeting when the invite is sent. */
  onSchedule?: (meeting: TeamMeeting) => void
  locale?: string
  labels?: Partial<Calendar03Labels>
}

const defaultLabels: Calendar03Labels = {
  title: 'Find a time',
  date: 'Day',
  previousDay: 'Previous day',
  nextDay: 'Next day',
  duration: 'Duration',
  minutes: (count) => `${count} min`,
  people: 'People',
  include: (name) => `Invite ${name}`,
  busyAt: (name, times) => `${name} is busy ${times}`,
  free: 'free all day',
  firstFree: 'First free time',
  everyoneFree: (from, to) => `Everyone is free ${from} – ${to}`,
  noneFree: 'No time works for everyone on this day.',
  invite: 'Send invite',
  invited: (when) => `Invite sent for ${when}.`,
}

const STEP = 15
const SEARCH_DAYS = 14

/** Two weeks of meetings from the day the block is shown, so the default never looks stale. */
function makePeople(): TeamMember[] {
  const today = startOfDay(new Date())
  // Each person repeats one of their days, as [start, end] in hours, shifted by the date.
  const patterns: [number, number][][][] = [
    [
      [
        [9, 10.5],
        [13, 14],
      ],
      [[10, 12]],
      [
        [9, 9.5],
        [15, 17],
      ],
    ],
    [
      [
        [8.5, 9.5],
        [11, 12.5],
      ],
      [[13, 15]],
      [
        [9, 11],
        [16, 17],
      ],
    ],
    [
      [
        [10, 11],
        [14, 16],
      ],
      [
        [8, 9],
        [12, 13],
      ],
      [
        [11, 12],
        [13.5, 14.5],
      ],
    ],
    [
      [
        [9.5, 10.5],
        [15, 16],
      ],
      [
        [10, 11.5],
        [14, 15],
      ],
      [[12, 13]],
    ],
    [
      [[8, 10]],
      [
        [11, 11.5],
        [16, 18],
      ],
      [
        [9, 10],
        [14, 15.5],
      ],
    ],
  ]
  const people = [
    { id: 'camille', name: 'Camille Laurent', role: 'Design' },
    { id: 'oskar', name: 'Oskar Lind', role: 'Engineering' },
    { id: 'wei', name: 'Wei Zhang', role: 'Product' },
    { id: 'amara', name: 'Amara Okafor', role: 'Research' },
    { id: 'diego', name: 'Diego Ruiz', role: 'Sales' },
  ]
  return people.map((person, p) => ({
    ...person,
    busy: Array.from({ length: SEARCH_DAYS }, (_, day) => {
      const days = patterns[p] ?? []
      return (days[(day + p) % days.length] ?? []).map(([from, to]) => {
        const at = (h: number) => {
          const d = addDays(today, day)
          d.setMinutes(h * 60)
          return d
        }
        return { start: at(from), end: at(to) }
      })
    }).flat(),
  }))
}

const minuteOf = (d: Date) => d.getHours() * 60 + d.getMinutes()

/** A person's taken times on one day, in minutes from midnight. */
function busyOn(person: TeamMember, day: Date): Slot[] {
  const next = addDays(day, 1)
  return person.busy
    .filter((b) => b.start < next && b.end > day)
    .map((b) => ({
      start: b.start < day ? 0 : minuteOf(b.start),
      end: b.end >= next ? 1440 : minuteOf(b.end),
    }))
}

/** Overlapping times joined into one, earliest first. */
function merge(slots: Slot[]): Slot[] {
  const out: Slot[] = []
  for (const s of [...slots].sort((a, b) => a.start - b.start)) {
    const last = out.at(-1)
    if (last && s.start <= last.end) last.end = Math.max(last.end, s.end)
    else out.push({ ...s })
  }
  return out
}

/**
 * A team availability finder. Each person is a row of their taken times across the working
 * day; the block finds the first time everyone invited is free, on this day or the next ones,
 * and a rail of the shared busy times lets you drag the meeting to another free gap.
 */
function Calendar03({
  people: initialPeople,
  durations = [30, 45, 60],
  startHour = 8,
  endHour = 18,
  onSchedule,
  locale,
  labels: labelsProp,
  className,
  ...props
}: Calendar03Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const [people] = React.useState(() => initialPeople ?? makePeople())
  const [date, setDate] = React.useState(() => startOfDay(new Date()))
  const [included, setIncluded] = React.useState(() => people.map((p) => p.id))
  const [duration, setDuration] = React.useState(durations[0] ?? 30)
  // What the person dragged to; null follows the first free time.
  const [chosen, setChosen] = React.useState<Slot | null>(null)
  const [invited, setInvited] = React.useState<string | null>(null)

  const min = startHour * 60
  const max = endHour * 60
  const sharedOn = (day: Date) =>
    merge(people.filter((p) => included.includes(p.id)).flatMap((p) => busyOn(p, day)))
  // Today starts at the next quarter hour, not at a time already gone.
  const startFor = (day: Date) => {
    const now = new Date()
    if (!isSameDay(day, now)) return min
    return Math.max(min, Math.ceil(minuteOf(now) / STEP) * STEP)
  }
  const firstOn = (day: Date) => {
    const from = startFor(day)
    return nearestFree(from, duration, sharedOn(day), from, max, STEP)
  }
  const shared = sharedOn(date)
  const first = firstOn(date)
  const slot = chosen ?? (first === null ? null : { start: first, end: first + duration })

  const at = (minutes: number) => {
    const d = new Date(date)
    d.setMinutes(minutes)
    return d
  }
  const time = new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit' })
  const hour = new Intl.DateTimeFormat(locale, { hour: 'numeric' })
  const when = new Intl.DateTimeFormat(locale, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
  const share = (minutes: number) => `${((minutes - min) / (max - min)) * 100}%`
  const hours = Array.from({ length: endHour - startHour + 1 }, (_, i) => startHour + i)

  // Anything that changes who is free starts over from the first free time.
  const reset =
    <T,>(set: (value: T) => void) =>
    (value: T) => {
      set(value)
      setChosen(null)
      setInvited(null)
    }
  const changeDate = reset(setDate)

  const findFirst = () => {
    for (let i = 0; i < SEARCH_DAYS; i++) {
      const day = addDays(date, i)
      if (firstOn(day) !== null) {
        changeDate(day)
        return
      }
    }
  }

  return (
    <section
      data-slot="block-calendar-03"
      aria-labelledby={`${id}-title`}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-6xl px-4 py-10 @xl:px-6">
        <div className="grid gap-5 overflow-clip rounded-2xl border bg-card p-5 shadow-sm @xl:p-6">
          <div className="flex flex-wrap items-center gap-2">
            <h2 id={`${id}-title`} className="me-auto text-subheading">
              {labels.title}
            </h2>
            <Button
              variant="ghost"
              size="icon"
              aria-label={labels.previousDay}
              onClick={() => changeDate(addDays(date, -1))}
            >
              <ChevronLeftIcon />
            </Button>
            <DatePicker
              aria-label={`${labels.date}, ${new Intl.DateTimeFormat(locale, { dateStyle: 'full' }).format(date)}`}
              value={date}
              onValueChange={(d) => d && changeDate(startOfDay(d))}
              locale={locale}
              format={{ weekday: 'short', month: 'short', day: 'numeric' }}
              className="w-auto"
            />
            <Button
              variant="ghost"
              size="icon"
              aria-label={labels.nextDay}
              onClick={() => changeDate(addDays(date, 1))}
            >
              <ChevronRightIcon />
            </Button>
            <SegmentedControl
              aria-label={labels.duration}
              size="sm"
              value={String(duration)}
              onValueChange={(v) => reset(setDuration)(Number(v))}
            >
              {durations.map((d) => (
                <SegmentedControlItem key={d} value={String(d)}>
                  {labels.minutes(d)}
                </SegmentedControlItem>
              ))}
            </SegmentedControl>
          </div>

          <div className="grid gap-2">
            <div aria-hidden className="relative ms-0 h-4 @2xl:ms-48">
              {hours.map((h, i) =>
                i < hours.length - 1 ? (
                  <span
                    key={h}
                    className={cn(
                      'absolute -translate-x-1/2 text-[10px] text-muted-foreground tabular-nums',
                      i % 2 === 1 && 'hidden @2xl:inline',
                    )}
                    style={{ left: share(h * 60) }}
                  >
                    {hour.format(at(h * 60))}
                  </span>
                ) : null,
              )}
            </div>
            <ul aria-label={labels.people} className="grid gap-2">
              {people.map((person) => {
                const on = included.includes(person.id)
                const busy = merge(busyOn(person, date)).filter((b) => b.end > min && b.start < max)
                return (
                  <li
                    key={person.id}
                    data-off={on ? undefined : ''}
                    className="grid items-center gap-x-3 gap-y-1.5 transition-opacity data-off:opacity-50 @2xl:grid-cols-[11.25rem_minmax(0,1fr)] motion-reduce:transition-none"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <Checkbox
                        id={`${id}-${person.id}`}
                        checked={on}
                        aria-label={labels.include(person.name)}
                        onCheckedChange={() =>
                          reset(setIncluded)(
                            on ? included.filter((i) => i !== person.id) : [...included, person.id],
                          )
                        }
                      />
                      <Avatar className="size-7 text-[10px]">
                        {person.avatar && <AvatarImage src={person.avatar} alt="" />}
                        <AvatarFallback>
                          {person.name
                            .split(/\s+/)
                            .slice(0, 2)
                            .map((w) => w[0])
                            .join('')}
                        </AvatarFallback>
                      </Avatar>
                      <label
                        htmlFor={`${id}-${person.id}`}
                        className="min-w-0 text-sm leading-tight"
                      >
                        <span className="block truncate font-medium">{person.name}</span>
                        {person.role && (
                          <span className="block truncate text-muted-foreground text-xs">
                            {person.role}
                          </span>
                        )}
                      </label>
                    </div>
                    <div className="relative h-8 overflow-hidden rounded-md border bg-muted/30">
                      <span className="sr-only">
                        {busy.length
                          ? labels.busyAt(
                              person.name,
                              busy
                                .map(
                                  (b) => `${time.format(at(b.start))} – ${time.format(at(b.end))}`,
                                )
                                .join(', '),
                            )
                          : `${person.name}, ${labels.free}`}
                      </span>
                      {hours.map((h) => (
                        <span
                          key={h}
                          aria-hidden
                          className="absolute inset-y-0 w-px bg-border"
                          style={{ left: share(h * 60) }}
                        />
                      ))}
                      {busy.map((b) => (
                        <span
                          key={b.start}
                          aria-hidden
                          className="absolute inset-y-1 rounded-sm bg-muted-foreground/25"
                          style={{
                            left: share(Math.max(min, b.start)),
                            width: `calc(${share(Math.min(max, b.end))} - ${share(Math.max(min, b.start))})`,
                          }}
                        />
                      ))}
                      {slot && on && (
                        <span
                          aria-hidden
                          className="absolute inset-y-0 border-primary border-x-2 bg-primary/15 transition-[left,width] duration-(--duration-fast,150ms) motion-reduce:transition-none"
                          style={{
                            left: share(slot.start),
                            width: `calc(${share(slot.end)} - ${share(slot.start)})`,
                          }}
                        />
                      )}
                    </div>
                  </li>
                )
              })}
            </ul>
          </div>

          <div className="grid gap-3 border-t pt-5">
            <div className="flex flex-wrap items-center gap-3">
              <p aria-live="polite" className="me-auto font-medium text-sm">
                {slot
                  ? labels.everyoneFree(time.format(at(slot.start)), time.format(at(slot.end)))
                  : labels.noneFree}
              </p>
              <Button variant="outline" size="sm" onClick={findFirst}>
                <SparklesIcon />
                {labels.firstFree}
              </Button>
            </div>
            {slot && (
              <SlotPicker
                key={`${date.getTime()}-${duration}-${included.join()}`}
                date={date}
                bookings={shared}
                value={slot}
                onValueChange={(next) => {
                  setChosen(next)
                  setInvited(null)
                }}
                startHour={startHour}
                endHour={endHour}
                step={STEP}
                locale={locale}
              />
            )}
            <div className="flex flex-wrap items-center gap-3">
              <AvatarGroup
                items={people
                  .filter((p) => included.includes(p.id))
                  .map((p) => ({ name: p.name, src: p.avatar }))}
                size="sm"
                max={5}
              />
              <Button
                className="ms-auto"
                disabled={!slot || !included.length}
                onClick={() => {
                  if (!slot) return
                  const meeting = { start: at(slot.start), end: at(slot.end), attendees: included }
                  setInvited(when.format(meeting.start))
                  onSchedule?.(meeting)
                }}
              >
                <SendIcon />
                {labels.invite}
              </Button>
            </div>
            {invited && (
              <p role="status" className="text-muted-foreground text-sm">
                {labels.invited(invited)}
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

export { Calendar03 }
