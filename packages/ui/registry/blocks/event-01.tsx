'use client'

import { CalendarIcon, CalendarPlusIcon, CheckIcon, MapPinIcon, UsersIcon } from 'lucide-react'
import * as React from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { FlipClock } from '@/components/ui/flip-clock'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { cn } from '@/lib/utils'

type When = Date | string | number

export interface EventSpeaker {
  name: string
  role?: string
  /** Shown over the card on hover, or when the card is pressed. */
  bio?: React.ReactNode
  /** Photo URL. Left out, the initials stand in. */
  image?: string
}

export interface EventSession {
  title: string
  start: When
  end: When
  /** Who leads it, shown under the title. */
  speaker?: string
}

export interface EventRegistration {
  name: string
  email: string
}

export interface Event01Labels {
  /** Read by screen readers for the countdown, which updates every second. */
  countdown: (days: number, hours: number, minutes: number, seconds: number) => string
  days: string
  hours: string
  minutes: string
  seconds: string
  live: string
  ended: string
  /** Under the date, with the visitor's time zone. */
  timeZone: (zone: string) => string
  addToCalendar: string
  speakers: string
  agenda: string
  now: string
  register: string
  name: string
  email: string
  submit: string
  pending: string
  invalidName: string
  invalidEmail: string
  /** Shown when `onRegister` throws without a message of its own. */
  error: string
  seatsLeft: (left: number, total: number) => string
  soldOut: string
  success: (name: string) => string
  successDescription: (email: string) => string
}

export interface Event01Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** The pill above the heading. `null` hides it. */
  badge?: React.ReactNode | null
  /** Plain text: it also names the calendar entry. */
  title?: string
  /** Plain text: it also goes into the calendar entry. */
  description?: string | null
  start?: When
  end?: When
  /** A place or "Online". Goes into the calendar entry too. `null` hides it. */
  location?: string | null
  /** The event page, linked from the calendar entry. */
  url?: string
  speakers?: EventSpeaker[]
  /** Every session; the tabs group them by day in the visitor's time zone. */
  agenda?: EventSession[]
  /** Seats in all. */
  seats?: number
  /** Seats already taken. */
  taken?: number
  /** Called with the checked name and address. Throw to show an error. */
  onRegister?: (registration: EventRegistration) => void | Promise<void>
  /** Locale for dates and times. Defaults to the browser's. */
  locale?: string
  /** Time zone for dates and times. Defaults to the visitor's. */
  timeZone?: string
  labels?: Partial<Event01Labels>
}

const defaultLabels: Event01Labels = {
  countdown: (d, h, m, s) => `Starts in ${d}d ${h}h ${m}m ${s}s`,
  days: 'Days',
  hours: 'Hours',
  minutes: 'Minutes',
  seconds: 'Seconds',
  live: 'Live now',
  ended: 'This event has ended. Recordings are on the way.',
  timeZone: (zone) => `Times shown in your time zone, ${zone.replace(/_/g, ' ')}`,
  addToCalendar: 'Add to calendar',
  speakers: 'Speakers',
  agenda: 'Agenda',
  now: 'Now',
  register: 'Save your seat',
  name: 'Full name',
  email: 'Work email',
  submit: 'Register for free',
  pending: 'Registering…',
  invalidName: 'Enter your name.',
  invalidEmail: 'Enter an email address like name@example.com.',
  error: 'Something went wrong. Try again in a moment.',
  seatsLeft: (left, total) => `${left} of ${total} seats left`,
  soldOut: 'All seats are taken.',
  success: (name) => `You’re in, ${name}`,
  successDescription: (email) => `The link to join is on its way to ${email}.`,
}

// Nine days from whenever the page loads, at 14:00 UTC, so the demo never runs out.
const day0 = new Date()
day0.setUTCDate(day0.getUTCDate() + 9)
day0.setUTCHours(14, 0, 0, 0)
const at = (day: number, hours: number) => new Date(day0.getTime() + (day * 24 + hours) * 3_600_000)

const defaultSpeakers: EventSpeaker[] = [
  {
    name: 'Ada Okafor',
    role: 'CTO, Lumen',
    bio: 'Ada built Lumen’s sync engine and now runs a team of forty across three continents.',
  },
  {
    name: 'Mateo Rossi',
    role: 'Design lead, Fieldnote',
    bio: 'Mateo has shipped design systems for banks, newsrooms and one very busy airline.',
  },
  {
    name: 'Priya Natarajan',
    role: 'Staff engineer, Northwind',
    bio: 'Priya works on the boring parts that keep payments up during the busiest week of the year.',
  },
  {
    name: 'Lena Fischer',
    role: 'Founder, Tidewater',
    bio: 'Lena turned a weekend side project into a company used by two thousand schools.',
  },
]

const defaultAgenda: EventSession[] = [
  {
    title: 'Opening keynote: the calm product',
    start: at(0, 0),
    end: at(0, 1),
    speaker: 'Ada Okafor',
  },
  {
    title: 'Design systems that survive a reorg',
    start: at(0, 1),
    end: at(0, 2),
    speaker: 'Mateo Rossi',
  },
  { title: 'Break and hallway track', start: at(0, 2), end: at(0, 2.5) },
  { title: 'Panel: shipping weekly without fear', start: at(0, 2.5), end: at(0, 3.5) },
  { title: 'Payments at peak load', start: at(1, 0), end: at(1, 1), speaker: 'Priya Natarajan' },
  {
    title: 'From side project to company',
    start: at(1, 1),
    end: at(1, 2),
    speaker: 'Lena Fischer',
  },
  { title: 'Closing Q&A', start: at(1, 2), end: at(1, 3) },
]

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

/**
 * A clock in whole seconds. The server has no clock and no visitor, so it renders times in UTC
 * with no countdown; the first client render after hydration switches to the visitor's zone.
 */
const subscribeClock = (onTick: () => void) => {
  const id = setInterval(onTick, 1000)
  return () => clearInterval(id)
}
const readClock = () => Math.floor(Date.now() / 1000) * 1000
const noClock = () => null

const ms = (when: When) => new Date(when).getTime()

/** 20270309T140000Z, the UTC form calendars read. */
const icsDate = (when: When) =>
  new Date(when)
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}/, '')

const icsText = (text: string) =>
  text.replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/[,;]/g, '\\$&')

// shortcut: folds by UTF-16 units, not octets; long lines of non-Latin text may still pass 75 bytes.
const fold = (line: string) => line.match(/.{1,73}/gsu)?.join('\r\n ') ?? line

/** A one-event iCalendar file (RFC 5545) that Google, Apple and Outlook all import. */
export function eventToIcs(event: {
  title: string
  description?: string | null
  location?: string | null
  url?: string
  start: When
  end: When
}): string {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//uiness//event-01//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${icsDate(event.start)}-${event.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}@uiness`,
    `DTSTAMP:${icsDate(Date.now())}`,
    `DTSTART:${icsDate(event.start)}`,
    `DTEND:${icsDate(event.end)}`,
    `SUMMARY:${icsText(event.title)}`,
    event.description && `DESCRIPTION:${icsText(event.description)}`,
    event.location && `LOCATION:${icsText(event.location)}`,
    event.url && `URL:${event.url}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ]
  return `${lines
    .filter(Boolean)
    .map((line) => fold(line as string))
    .join('\r\n')}\r\n`
}

function downloadIcs(ics: string, title: string) {
  const href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = href
  link.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'event'}.ics`
  link.click()
  // Some browsers start the download after the click returns.
  setTimeout(() => URL.revokeObjectURL(href), 0)
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()

/**
 * A webinar or conference section: the date in the visitor's own time zone with a button that
 * downloads a calendar file, a split-flap countdown, speakers whose bios show on hover or press,
 * an agenda with a tab per day that marks the session running now, and a registration form with
 * a seats-left bar that turns into a confirmation. Everything comes through props.
 */
function Event01({
  badge = 'Free online conference',
  title = 'Calm Product Summit 2027',
  description = 'Two afternoons of talks on building software people enjoy using, from teams who ship every week.',
  start = at(0, 0),
  end = at(1, 3),
  location = 'Online',
  url,
  speakers = defaultSpeakers,
  agenda = defaultAgenda,
  seats = 500,
  taken = 412,
  onRegister,
  locale,
  timeZone,
  labels: labelsProp,
  className,
  ...props
}: Event01Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const headingId = React.useId()
  const now = React.useSyncExternalStore(subscribeClock, readClock, noClock)
  const zone = now === null ? 'UTC' : timeZone
  const startMs = ms(start)
  const endMs = ms(end)
  const phase = now === null ? null : now < startMs ? 'soon' : now < endMs ? 'live' : 'ended'

  const when = new Intl.DateTimeFormat(locale, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZoneName: 'short',
    timeZone: zone,
  }).formatRange(new Date(startMs), new Date(endMs))
  const zoneName = new Intl.DateTimeFormat(locale, { timeZone: zone }).resolvedOptions().timeZone

  return (
    <section
      data-slot="block-event-01"
      aria-labelledby={headingId}
      className={cn('@container relative isolate w-full overflow-hidden', className)}
      {...props}
    >
      <div
        aria-hidden
        className="-translate-x-1/2 absolute top-0 left-1/2 -z-10 aspect-square w-[48rem] max-w-[160%] rounded-full bg-[radial-gradient(closest-side,color-mix(in_oklch,var(--primary)_12%,transparent),transparent)]"
      />
      <div className="mx-auto max-w-6xl px-4 py-16 @md:px-6 @3xl:py-24">
        <div className="grid gap-10 @3xl:grid-cols-[1fr_22rem] @3xl:items-start">
          <div>
            {badge != null && (
              <Badge variant="outline" className="mb-5 bg-background/60 px-3 py-1">
                {phase === 'live' ? (
                  <span className="relative mr-1 flex size-2">
                    <span className="absolute inset-0 animate-ping rounded-full bg-red-500/70 motion-reduce:animate-none" />
                    <span className="relative size-2 rounded-full bg-red-500" />
                  </span>
                ) : null}
                {phase === 'live' ? labels.live : badge}
              </Badge>
            )}
            <h2 id={headingId} className="text-balance text-title">
              {title}
            </h2>
            {description != null && (
              <p className="mt-4 max-w-2xl text-pretty text-lead text-muted-foreground">
                {description}
              </p>
            )}

            <div className="mt-6 flex flex-col gap-2 text-sm">
              <p className="flex items-start gap-2">
                <CalendarIcon
                  aria-hidden
                  className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                />
                <span>
                  <time dateTime={new Date(startMs).toISOString()} className="font-medium">
                    {when}
                  </time>
                  {now !== null && (
                    <span className="block text-muted-foreground">{labels.timeZone(zoneName)}</span>
                  )}
                </span>
              </p>
              {location != null && (
                <p className="flex items-center gap-2">
                  <MapPinIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
                  {location}
                </p>
              )}
            </div>

            <Button
              variant="outline"
              className="mt-5"
              onClick={() =>
                downloadIcs(eventToIcs({ title, description, location, url, start, end }), title)
              }
            >
              <CalendarPlusIcon aria-hidden />
              {labels.addToCalendar}
            </Button>

            {phase === 'soon' && now !== null && (
              <Countdown left={Math.floor((startMs - now) / 1000)} labels={labels} />
            )}
            {phase === 'ended' && (
              <p className="mt-8 rounded-xl border bg-muted/40 px-4 py-3 text-muted-foreground text-sm">
                {labels.ended}
              </p>
            )}
          </div>

          <Registration seats={seats} taken={taken} onRegister={onRegister} labels={labels} />
        </div>

        {speakers.length > 0 && (
          <div className="mt-16">
            <h3 className="font-semibold text-2xl tracking-tight">{labels.speakers}</h3>
            <ul className="mt-6 grid grid-cols-2 gap-4 @3xl:grid-cols-4">
              {speakers.map((speaker) => (
                <Speaker key={speaker.name} speaker={speaker} />
              ))}
            </ul>
          </div>
        )}

        {agenda.length > 0 && (
          <Agenda agenda={agenda} now={now} zone={zone} locale={locale} labels={labels} />
        )}
      </div>
    </section>
  )
}

function Countdown({ left, labels }: { left: number; labels: Event01Labels }) {
  const parts = [
    Math.floor(left / 86400),
    Math.floor(left / 3600) % 24,
    Math.floor(left / 60) % 60,
    left % 60,
  ] as const
  const units = [labels.days, labels.hours, labels.minutes, labels.seconds]
  return (
    <div role="timer" aria-label={labels.countdown(...parts)} className="mt-8 flex gap-2 @md:gap-4">
      {units.map((unit, i) => (
        <div key={unit} aria-hidden className="flex flex-col items-center gap-2">
          <FlipClock value={String(parts[i]).padStart(2, '0')} className="text-3xl @md:text-5xl" />
          <span className="text-caption text-muted-foreground uppercase">{unit}</span>
        </div>
      ))}
    </div>
  )
}

/**
 * A card that shows the bio over the photo on hover. Touch and keyboard have no hover, so the
 * card is also a button that pins the bio open.
 */
function Speaker({ speaker }: { speaker: EventSpeaker }) {
  const [open, setOpen] = React.useState(false)
  const bioId = React.useId()
  const face = (
    <>
      <span className="flex aspect-square w-full items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-primary/20 to-muted font-semibold text-3xl text-primary">
        {speaker.image ? (
          <img src={speaker.image} alt="" className="size-full object-cover" />
        ) : (
          <span aria-hidden>{initials(speaker.name)}</span>
        )}
      </span>
      <span className="mt-3 block font-semibold">{speaker.name}</span>
      {speaker.role && <span className="block text-muted-foreground text-sm">{speaker.role}</span>}
    </>
  )
  return (
    <li data-slot="event-01-speaker" className="group/speaker relative">
      {speaker.bio ? (
        <>
          <button
            type="button"
            aria-expanded={open}
            aria-controls={bioId}
            onClick={() => setOpen((o) => !o)}
            className="w-full rounded-xl text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            {face}
          </button>
          <div
            id={bioId}
            aria-hidden={!open}
            data-state={open ? 'open' : 'closed'}
            className="pointer-events-none absolute inset-x-0 top-0 flex aspect-square items-end overflow-hidden rounded-xl bg-background/90 p-3 text-pretty text-xs opacity-0 @md:p-4 @md:text-sm backdrop-blur-sm transition-opacity duration-(--duration-slow,300ms) group-hover/speaker:opacity-100 data-[state=open]:opacity-100 motion-reduce:transition-none"
          >
            {speaker.bio}
          </div>
        </>
      ) : (
        <div>{face}</div>
      )}
    </li>
  )
}

function Agenda({
  agenda,
  now,
  zone,
  locale,
  labels,
}: {
  agenda: EventSession[]
  now: number | null
  zone: string | undefined
  locale: string | undefined
  labels: Event01Labels
}) {
  // YYYY-MM-DD in the shown zone groups the sessions, so a session past midnight lands on the next day.
  const dayKey = new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: zone,
  })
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

  const days = new Map<string, EventSession[]>()
  for (const session of [...agenda].sort((a, b) => ms(a.start) - ms(b.start))) {
    const key = dayKey.format(new Date(ms(session.start)))
    days.set(key, [...(days.get(key) ?? []), session])
  }
  const keys = [...days.keys()]
  const today = now === null ? undefined : dayKey.format(new Date(now))
  const [picked, setPicked] = React.useState<string | null>(null)
  const value = picked && days.has(picked) ? picked : today && days.has(today) ? today : keys[0]

  return (
    <div className="mt-16">
      <h3 className="font-semibold text-2xl tracking-tight">{labels.agenda}</h3>
      <Tabs value={value} onValueChange={setPicked} className="mt-6">
        <TabsList>
          {keys.map((key) => (
            <TabsTrigger key={key} value={key}>
              {dayName.format(new Date(ms(days.get(key)?.[0]?.start ?? 0)))}
            </TabsTrigger>
          ))}
        </TabsList>
        {keys.map((key) => {
          const sessions = days.get(key) ?? []
          const live =
            now === null ? -1 : sessions.findIndex((s) => now >= ms(s.start) && now < ms(s.end))
          // Between two sessions of today, a line marks where now falls.
          const gap =
            now === null || live !== -1 || key !== today
              ? -1
              : sessions.findIndex(
                  (s, i) => i > 0 && now < ms(s.start) && now >= ms(sessions[i - 1]?.end ?? 0),
                )
          return (
            <TabsContent key={key} value={key} className="mt-4">
              <ol className="divide-y rounded-xl border">
                {sessions.map((session, i) => (
                  <React.Fragment key={`${session.title}-${ms(session.start)}`}>
                    {i === gap && now !== null && (
                      <li
                        data-slot="event-01-now"
                        className="flex items-center gap-3 px-4 py-1.5 font-medium text-red-600 text-xs dark:text-red-400"
                      >
                        <span className="size-2 rounded-full bg-red-500" />
                        {labels.now} · {time.format(new Date(now))}
                        <span aria-hidden className="h-px flex-1 bg-red-500/40" />
                      </li>
                    )}
                    <li
                      data-slot="event-01-session"
                      data-state={i === live ? 'live' : undefined}
                      aria-current={i === live ? 'time' : undefined}
                      className="grid gap-1 px-4 py-3 @md:grid-cols-[10rem_1fr] @md:gap-4 data-[state=live]:bg-red-500/5"
                    >
                      <span className="text-muted-foreground text-sm tabular-nums">
                        {time.formatRange(new Date(ms(session.start)), new Date(ms(session.end)))}
                      </span>
                      <span>
                        <span className="flex flex-wrap items-center gap-2 font-medium">
                          {session.title}
                          {i === live && (
                            <Badge className="gap-1.5 bg-red-500 text-white">
                              <span className="size-1.5 animate-pulse rounded-full bg-white motion-reduce:animate-none" />
                              {labels.now}
                            </Badge>
                          )}
                        </span>
                        {session.speaker && (
                          <span className="block text-muted-foreground text-sm">
                            {session.speaker}
                          </span>
                        )}
                      </span>
                    </li>
                  </React.Fragment>
                ))}
              </ol>
            </TabsContent>
          )
        })}
      </Tabs>
    </div>
  )
}

function Registration({
  seats,
  taken: takenProp,
  onRegister,
  labels,
}: {
  seats: number
  taken: number
  onRegister: Event01Props['onRegister']
  labels: Event01Labels
}) {
  const nameId = React.useId()
  const emailId = React.useId()
  const errorId = React.useId()
  const [name, setName] = React.useState('')
  const [email, setEmail] = React.useState('')
  const [error, setError] = React.useState<{ field: 'name' | 'email' | null; text: string } | null>(
    null,
  )
  const [pending, setPending] = React.useState(false)
  const [done, setDone] = React.useState<EventRegistration | null>(null)
  const nameRef = React.useRef<HTMLInputElement>(null)
  const emailRef = React.useRef<HTMLInputElement>(null)
  const result = React.useRef<HTMLParagraphElement>(null)
  const taken = Math.min(seats, takenProp + (done ? 1 : 0))
  const left = seats - taken
  const full = left <= 0 && !done

  React.useEffect(() => {
    if (done) result.current?.focus()
  }, [done])

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (pending || full) return
    const registration = { name: name.trim(), email: email.trim() }
    if (!registration.name) {
      setError({ field: 'name', text: labels.invalidName })
      nameRef.current?.focus()
      return
    }
    if (!EMAIL.test(registration.email)) {
      setError({ field: 'email', text: labels.invalidEmail })
      emailRef.current?.focus()
      return
    }
    setError(null)
    setPending(true)
    try {
      await (onRegister ?? (() => wait(700)))(registration)
      setDone(registration)
    } catch (err) {
      setError({
        field: null,
        text: err instanceof Error && err.message ? err.message : labels.error,
      })
    } finally {
      setPending(false)
    }
  }

  const invalid = (field: 'name' | 'email') =>
    error?.field === field ? { 'aria-invalid': true, 'aria-describedby': errorId } : {}

  return (
    <div
      data-slot="event-01-registration"
      className="rounded-2xl border bg-background/70 p-6 shadow-xl ring-1 ring-foreground/5 backdrop-blur-xl"
    >
      <div className="flex items-center justify-between gap-3 text-sm">
        <span className="flex items-center gap-2 font-medium">
          <UsersIcon aria-hidden className="size-4 text-muted-foreground" />
          {labels.seatsLeft(left, seats)}
        </span>
      </div>
      <Progress
        aria-label={labels.seatsLeft(left, seats)}
        getValueLabel={() => labels.seatsLeft(left, seats)}
        value={seats > 0 ? (taken / seats) * 100 : 100}
        className="mt-2"
      />

      <div aria-live="polite" className="mt-6">
        {done ? (
          <div className="duration-(--duration-slow,300ms) animate-in fade-in-0 zoom-in-95 motion-reduce:animate-none">
            <span className="flex size-10 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
              <CheckIcon aria-hidden className="size-5" />
            </span>
            <p
              ref={result}
              tabIndex={-1}
              className="mt-3 rounded-sm font-semibold text-xl tracking-tight outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              {labels.success(done.name)}
            </p>
            <p className="mt-1 break-words text-muted-foreground text-sm">
              {labels.successDescription(done.email)}
            </p>
          </div>
        ) : (
          <form noValidate onSubmit={submit} className="flex flex-col gap-4">
            <h3 className="font-semibold text-lg">{labels.register}</h3>
            <div className="flex flex-col gap-2">
              <Label htmlFor={nameId}>{labels.name}</Label>
              <Input
                ref={nameRef}
                id={nameId}
                name="name"
                autoComplete="name"
                value={name}
                disabled={full}
                onChange={(e) => {
                  setName(e.target.value)
                  if (error) setError(null)
                }}
                {...invalid('name')}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor={emailId}>{labels.email}</Label>
              <Input
                ref={emailRef}
                id={emailId}
                name="email"
                type="email"
                autoComplete="email"
                value={email}
                disabled={full}
                onChange={(e) => {
                  setEmail(e.target.value)
                  if (error) setError(null)
                }}
                {...invalid('email')}
              />
            </div>
            {error && (
              <p id={errorId} role="alert" className="text-destructive text-sm">
                {error.text}
              </p>
            )}
            {full && <p className="text-muted-foreground text-sm">{labels.soldOut}</p>}
            <Button type="submit" size="lg" loading={pending} disabled={full}>
              {pending ? labels.pending : labels.submit}
            </Button>
          </form>
        )}
      </div>
    </div>
  )
}

export { Event01 }
