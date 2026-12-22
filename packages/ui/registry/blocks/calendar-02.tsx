'use client'

import { ArrowLeftIcon, CalendarCheckIcon, ClockIcon, GlobeIcon } from 'lucide-react'
import * as React from 'react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { addDays, Calendar, dateKey, startOfDay } from '@/components/ui/calendar'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { NativeSelect } from '@/components/ui/native-select'
import { SegmentedControl, SegmentedControlItem } from '@/components/ui/segmented-control'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'

export interface BookingHost {
  name: string
  /** Picture URL. Initials stand in without one. */
  avatar?: string
  /** A line under the name, like a role or a company. */
  role?: string
}

export interface BookingRequest {
  start: Date
  end: Date
  /** The zone the visitor picked the time in, like `Europe/Paris`. */
  timeZone: string
  name: string
  email: string
  notes: string
}

export interface Calendar02Labels {
  duration: string
  minutes: (count: number) => string
  timeZone: string
  /** Names the list of times for a day. */
  times: (day: string) => string
  noTimes: string
  back: string
  details: string
  name: string
  email: string
  notes: string
  confirm: string
  booked: string
  bookedDescription: (email: string) => string
  another: string
  error: string
}

export interface Calendar02Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  host?: BookingHost
  /** The meeting, like "Intro call". */
  title?: React.ReactNode
  description?: React.ReactNode
  /** Meeting lengths to choose from, in minutes. The first is picked at first. */
  durations?: number[]
  /** The host's zone. Their hours are read in it; the visitor sees every time in their own. */
  hostTimeZone?: string
  /** The host's working hours, as whole hours in their zone. Default 9 to 17. */
  hours?: { start: number; end: number }
  /** Days the host takes meetings, 0 Sunday to 6 Saturday. Default Monday to Friday. */
  workdays?: number[]
  /** Times already taken. */
  busy?: { start: Date; end: Date }[]
  /** How far ahead a visitor may book. Default 30 days. */
  daysAhead?: number
  /** Books the time. While its promise is pending the button spins; a rejection keeps the form. */
  onBook?: (request: BookingRequest) => unknown
  locale?: string
  labels?: Partial<Calendar02Labels>
}

const defaultLabels: Calendar02Labels = {
  duration: 'Duration',
  minutes: (count) => `${count} min`,
  timeZone: 'Time zone',
  times: (day) => `Times on ${day}`,
  noTimes: 'No times left on this day.',
  back: 'Back',
  details: 'Your details',
  name: 'Name',
  email: 'Email',
  notes: 'Anything to share before the call?',
  confirm: 'Schedule',
  booked: 'You are booked',
  bookedDescription: (email) => `An invitation is on its way to ${email}.`,
  another: 'Book another time',
  error: 'That did not go through. Try again.',
}

const weekdays = [1, 2, 3, 4, 5]

const defaultHost: BookingHost = { name: 'Camille Laurent', role: 'Head of Design, Acme' }

/** Taken times near the day the block is shown, so the default never looks stale. */
function makeBusy() {
  const today = startOfDay(new Date())
  return [1, 2, 4, 5, 8].map((day, i) => {
    const start = addDays(today, day)
    start.setHours(14 + (i % 3))
    return { start, end: new Date(start.getTime() + 90 * 60_000) }
  })
}

const pad = (n: number) => String(n).padStart(2, '0')
const formatters = new Map<string, Intl.DateTimeFormat>()

/** Minutes a zone is ahead of UTC at an instant. */
function offsetOf(timeZone: string, at: number) {
  let f = formatters.get(timeZone)
  if (!f) {
    f = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hourCycle: 'h23',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
    })
    formatters.set(timeZone, f)
  }
  const p = Object.fromEntries(f.formatToParts(at).map((x) => [x.type, Number(x.value)]))
  const wall = Date.UTC(p.year ?? 0, (p.month ?? 1) - 1, p.day, p.hour, p.minute)
  return Math.round((wall - Math.floor(at / 60_000) * 60_000) / 60_000)
}

/** The calendar date of an instant in a zone, as `YYYY-MM-DD`. */
function dayIn(timeZone: string, at: number) {
  const d = new Date(at + offsetOf(timeZone, at) * 60_000)
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`
}

const browserZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone

/**
 * A booking page for one host. The visitor picks a length, a day with free times and a time,
 * all shown in their own time zone, then leaves a name and an email. The host's hours, read in
 * the host's zone, and the times already taken decide what is free.
 */
function Calendar02({
  host = defaultHost,
  title = 'Intro call',
  description = 'A first conversation about your project, what you need and how we could help.',
  durations = [15, 30, 60],
  hostTimeZone = 'America/New_York',
  hours = { start: 9, end: 17 },
  workdays = weekdays,
  busy: busyProp,
  daysAhead = 30,
  onBook,
  locale,
  labels: labelsProp,
  className,
  ...props
}: Calendar02Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const [busy, setBusy] = React.useState(() => busyProp ?? makeBusy())
  const [duration, setDuration] = React.useState(durations[0] ?? 30)
  const [zone, setZone] = React.useState(browserZone)
  const [picked, setPicked] = React.useState<Date | null>(null)
  const [slot, setSlot] = React.useState<Date | null>(null)
  const [step, setStep] = React.useState<'pick' | 'details' | 'done'>('pick')
  const [pending, setPending] = React.useState(false)
  const [failed, setFailed] = React.useState(false)
  const [sentTo, setSentTo] = React.useState('')
  // shortcut: read once, so a page left open for hours still offers times that have passed.
  const [now] = React.useState(() => Date.now())
  const heading = React.useRef<HTMLHeadingElement>(null)
  const moved = React.useRef(false)

  const zones = React.useMemo(
    () => [...new Set([zone, ...Intl.supportedValuesOf('timeZone')])].sort(),
    [zone],
  )

  // Every free start for the next `daysAhead` days, keyed by the visitor's calendar date.
  const slots = React.useMemo(() => {
    const map = new Map<string, Date[]>()
    const [y = 0, m = 1, d = 1] = dayIn(hostTimeZone, now).split('-').map(Number)
    const every = Math.min(duration, 30)
    for (let i = -1; i <= daysAhead + 1; i++) {
      const noon = Date.UTC(y, m - 1, d + i, 12)
      if (!workdays.includes(new Date(noon).getUTCDay())) continue
      // shortcut: one offset per day, so a DST change inside working hours is off by an hour.
      const midnight = Date.UTC(y, m - 1, d + i) - offsetOf(hostTimeZone, noon) * 60_000
      for (let min = hours.start * 60; min + duration <= hours.end * 60; min += every) {
        const start = midnight + min * 60_000
        const end = start + duration * 60_000
        if (start <= now || start > now + daysAhead * 86_400_000) continue
        if (busy.some((b) => start < +b.end && +b.start < end)) continue
        const key = dayIn(zone, start)
        map.set(key, [...(map.get(key) ?? []), new Date(start)])
      }
    }
    return map
  }, [duration, zone, hostTimeZone, hours.start, hours.end, workdays, busy, daysAhead, now])

  const firstKey = slots.keys().next().value
  const firstDay = firstKey ? new Date(`${firstKey}T00:00`) : null
  const day = picked ?? firstDay
  const times = day ? (slots.get(dateKey(day)) ?? []) : []

  const fmt = {
    time: new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit', timeZone: zone }),
    day: new Intl.DateTimeFormat(locale, { dateStyle: 'full' }),
    full: new Intl.DateTimeFormat(locale, {
      dateStyle: 'full',
      timeStyle: 'short',
      timeZone: zone,
    }),
  }
  const zoneName = zone.split('/').at(-1)?.replace(/_/g, ' ') ?? zone

  // Each step starts at its heading, so a screen reader hears where it landed.
  React.useEffect(() => {
    if (!moved.current) return
    moved.current = false
    heading.current?.focus()
  })
  const go = (next: typeof step) => {
    moved.current = true
    setStep(next)
  }

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!slot) return
    const form = new FormData(event.currentTarget)
    const request: BookingRequest = {
      start: slot,
      end: new Date(slot.getTime() + duration * 60_000),
      timeZone: zone,
      name: String(form.get('name') ?? ''),
      email: String(form.get('email') ?? ''),
      notes: String(form.get('notes') ?? ''),
    }
    setPending(true)
    setFailed(false)
    try {
      await onBook?.(request)
      setBusy((list) => [...list, { start: request.start, end: request.end }])
      setSentTo(request.email)
      go('done')
    } catch {
      setFailed(true)
    } finally {
      setPending(false)
    }
  }

  const summary = slot && (
    <p className="grid gap-1 text-sm">
      <span className="flex items-center gap-2">
        <CalendarCheckIcon aria-hidden className="size-4 text-muted-foreground" />
        {fmt.full.formatRange(slot, new Date(slot.getTime() + duration * 60_000))}
      </span>
      <span className="flex items-center gap-2 text-muted-foreground">
        <GlobeIcon aria-hidden className="size-4" />
        {zoneName}
      </span>
    </p>
  )

  return (
    <section
      data-slot="block-calendar-02"
      aria-labelledby={`${id}-title`}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-5xl px-4 py-10 @xl:px-6">
        <div className="grid overflow-clip rounded-2xl border bg-card shadow-sm @3xl:grid-cols-[17rem_minmax(0,1fr)]">
          <div className="grid content-start gap-4 border-b p-6 @3xl:border-e @3xl:border-b-0">
            <div className="flex items-center gap-3">
              <Avatar className="size-11">
                {host.avatar && <AvatarImage src={host.avatar} alt="" />}
                <AvatarFallback>
                  {host.name
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((w) => w[0])
                    .join('')}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 text-sm">
                <p className="font-medium">{host.name}</p>
                {host.role && <p className="text-muted-foreground">{host.role}</p>}
              </div>
            </div>
            <h2 id={`${id}-title`} className="text-subheading">
              {title}
            </h2>
            {step === 'pick' ? (
              <SegmentedControl
                aria-label={labels.duration}
                size="sm"
                value={String(duration)}
                onValueChange={(v) => setDuration(Number(v))}
                className="justify-self-start"
              >
                {durations.map((d) => (
                  <SegmentedControlItem key={d} value={String(d)}>
                    {labels.minutes(d)}
                  </SegmentedControlItem>
                ))}
              </SegmentedControl>
            ) : (
              <p className="flex items-center gap-2 text-muted-foreground text-sm">
                <ClockIcon aria-hidden className="size-4" />
                {labels.minutes(duration)}
              </p>
            )}
            {description && <p className="text-muted-foreground text-sm">{description}</p>}
            {step === 'pick' && (
              <div className="grid gap-2">
                <Label htmlFor={`${id}-zone`}>{labels.timeZone}</Label>
                <NativeSelect
                  id={`${id}-zone`}
                  value={zone}
                  onChange={(e) => setZone(e.target.value)}
                  className="w-full"
                >
                  {zones.map((z) => (
                    <option key={z} value={z}>
                      {z.replace(/_/g, ' ')}
                    </option>
                  ))}
                </NativeSelect>
              </div>
            )}
          </div>

          <div className="min-w-0 p-6">
            {step === 'pick' && (
              <div className="grid gap-6 @2xl:grid-cols-[auto_minmax(0,1fr)]">
                <Calendar
                  mode="single"
                  selected={day}
                  onSelect={(d) => d && setPicked(d)}
                  disabled={(d) => !slots.has(dateKey(d))}
                  min={startOfDay(new Date())}
                  locale={locale}
                  className="justify-self-center p-0"
                />
                <div className="grid min-w-0 content-start gap-3">
                  <h3 ref={heading} tabIndex={-1} className="font-medium text-sm outline-none">
                    {day ? fmt.day.format(day) : labels.noTimes}
                  </h3>
                  {times.length ? (
                    <ul
                      aria-label={labels.times(day ? fmt.day.format(day) : '')}
                      className="grid max-h-80 grid-cols-2 gap-2 overflow-y-auto p-0.5 @2xl:grid-cols-1"
                    >
                      {times.map((t) => (
                        <li key={t.getTime()}>
                          <Button
                            variant="outline"
                            className="w-full tabular-nums"
                            onClick={() => {
                              setSlot(t)
                              go('details')
                            }}
                          >
                            {fmt.time.format(t)}
                          </Button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    day && <p className="text-muted-foreground text-sm">{labels.noTimes}</p>
                  )}
                </div>
              </div>
            )}

            {step === 'details' && (
              <form onSubmit={submit} className="grid max-w-md gap-4">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="justify-self-start"
                  onClick={() => go('pick')}
                >
                  <ArrowLeftIcon />
                  {labels.back}
                </Button>
                <h3 ref={heading} tabIndex={-1} className="font-semibold outline-none">
                  {labels.details}
                </h3>
                {summary}
                <div className="grid gap-2">
                  <Label htmlFor={`${id}-name`}>{labels.name}</Label>
                  <Input id={`${id}-name`} name="name" autoComplete="name" required />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor={`${id}-email`}>{labels.email}</Label>
                  <Input
                    id={`${id}-email`}
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor={`${id}-notes`}>{labels.notes}</Label>
                  <Textarea id={`${id}-notes`} name="notes" rows={3} />
                </div>
                {failed && (
                  <p role="alert" className="text-destructive text-sm">
                    {labels.error}
                  </p>
                )}
                <Button type="submit" loading={pending} className="justify-self-start">
                  {labels.confirm}
                </Button>
              </form>
            )}

            {step === 'done' && (
              <div className="grid max-w-md justify-items-start gap-4 py-6 duration-(--duration-normal,200ms) animate-in fade-in-0 zoom-in-95 motion-reduce:animate-none">
                <span className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <CalendarCheckIcon aria-hidden className="size-6" />
                </span>
                <h3
                  ref={heading}
                  tabIndex={-1}
                  className="font-semibold text-subheading outline-none"
                >
                  {labels.booked}
                </h3>
                {summary}
                <p className="text-muted-foreground text-sm">{labels.bookedDescription(sentTo)}</p>
                <Button
                  variant="outline"
                  onClick={() => {
                    setSlot(null)
                    go('pick')
                  }}
                >
                  {labels.another}
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

export { Calendar02 }
