'use client'

import { CalendarPlusIcon, CheckIcon, ClockIcon, MapPinIcon } from 'lucide-react'
import * as React from 'react'
import { AvatarGroup, type AvatarGroupItem } from '@/components/ui/avatar-group'
import { Button } from '@/components/ui/button'
import { confetti } from '@/components/ui/confetti'
import { Label } from '@/components/ui/label'
import { NumberField } from '@/components/ui/number-field'
import { SegmentedControl, SegmentedControlItem } from '@/components/ui/segmented-control'
import { cn } from '@/lib/utils'

type When = Date | string | number

export type RsvpResponse = 'yes' | 'maybe' | 'no'

export interface Rsvp {
  response: RsvpResponse
  /** People the guest brings along, only with `yes`. */
  guests: number
  /** True when the event was full and `yes` put them on the waitlist. */
  waitlist: boolean
}

export interface Event05Labels {
  hostedBy: (name: string) => string
  going: (count: number) => string
  spotsLeft: (count: number) => string
  full: string
  question: string
  yes: string
  maybe: string
  no: string
  waitlist: string
  guests: string
  send: string
  pending: string
  doneYes: string
  doneMaybe: string
  doneNo: string
  doneWaitlist: string
  addToCalendar: string
  change: string
  openMap: string
  /** Shown when `onRsvp` throws without a message of its own. */
  error: string
  you: string
}

export interface Event05Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** Plain text: it also names the calendar entry. */
  title?: string
  /** Plain text: it also goes into the calendar entry. `null` hides it. */
  description?: string | null
  host?: { name: string; image?: string }
  start?: When
  end?: When
  /** The place and its street address, for the map link and the calendar entry. `null` hides it. */
  location?: { name: string; address: string } | null
  /** The event page, linked from the calendar entry. */
  url?: string
  /** Some of the people going, for the faces. */
  attendees?: AvatarGroupItem[]
  /** Everyone going so far, guests included. Default the number of `attendees`. */
  going?: number
  /** Most people the room holds. Past it, going joins the waitlist. */
  capacity?: number
  /** Most guests one person may bring. 0 hides the field. Default 2. */
  maxGuests?: number
  /** Called with the answer. Throw to show an error. */
  onRsvp?: (rsvp: Rsvp) => void | Promise<void>
  locale?: string
  timeZone?: string
  labels?: Partial<Event05Labels>
}

const defaultLabels: Event05Labels = {
  hostedBy: (name) => `Hosted by ${name}`,
  going: (count) => `${count} going`,
  spotsLeft: (count) => (count === 1 ? '1 spot left' : `${count} spots left`),
  full: 'Full, waitlist open',
  question: 'Are you coming?',
  yes: 'Going',
  maybe: 'Maybe',
  no: 'Can’t go',
  waitlist: 'Waitlist',
  guests: 'Guests you’re bringing',
  send: 'Send RSVP',
  pending: 'Sending…',
  doneYes: 'You’re going. See you there!',
  doneMaybe: 'Marked as maybe. We’ll keep a chair warm.',
  doneNo: 'Thanks for letting us know.',
  doneWaitlist: 'You’re on the waitlist. We’ll write if a spot opens.',
  addToCalendar: 'Add to calendar',
  change: 'Change RSVP',
  openMap: 'Open in Maps',
  error: 'Something went wrong. Try again in a moment.',
  you: 'You',
}

const defaultStart = new Date()
defaultStart.setUTCDate(defaultStart.getUTCDate() + 6)
defaultStart.setUTCHours(17, 30, 0, 0)
const defaultEnd = new Date(defaultStart.getTime() + 2.5 * 3_600_000)

const defaultAttendees: AvatarGroupItem[] = [
  { name: 'Ada Okafor' },
  { name: 'Mateo Rossi' },
  { name: 'Priya Natarajan' },
  { name: 'Lena Fischer' },
  { name: 'Kenji Watanabe' },
  { name: 'Noor Haddad' },
  { name: 'Tomás Silva' },
]

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

const icsDate = (when: When) =>
  new Date(when)
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}/, '')
const icsText = (text: string) =>
  text.replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/[,;]/g, '\\$&')

// shortcut: no line folding past 75 octets; most calendars accept long lines, fold if one balks.
/** A one-event iCalendar file (RFC 5545), made and downloaded in the browser. */
function downloadIcs(event: {
  title: string
  description?: string | null
  location?: string
  url?: string
  start: When
  end: When
}) {
  const ics = `${[
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//uiness//event-05//EN',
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
    .filter(Boolean)
    .join('\r\n')}\r\n`
  const href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = href
  link.download = `${event.title.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'event'}.ics`
  link.click()
  // Some browsers start the download after the click returns.
  setTimeout(() => URL.revokeObjectURL(href), 0)
}

const noop = () => () => {}

/**
 * An RSVP card for a small event like a meetup: a tear-off calendar page with the date, the
 * host, the place with a map link, the faces of people going and the spots left. Going, maybe or
 * can't go, with guests to bring; past capacity going joins the waitlist. Once sent it offers a
 * calendar file made in the browser and a way to change the answer.
 */
function Event05({
  title = 'Design & Coffee: winter meetup',
  description = 'Short talks, long conversations and very good coffee. Bring a project you’re stuck on.',
  host = { name: 'Lena Fischer' },
  start = defaultStart,
  end = defaultEnd,
  location = { name: 'Fieldnote Studio', address: 'Rua das Flores 28, Lisbon' },
  url,
  attendees = defaultAttendees,
  going: initialGoing,
  capacity = 30,
  maxGuests = 2,
  onRsvp,
  locale,
  timeZone,
  labels: labelsProp,
  className,
  ...props
}: Event05Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const headingId = React.useId()
  const guestsId = React.useId()
  // The server has no visitor, so dates render in UTC until the page runs.
  const client = React.useSyncExternalStore(
    noop,
    () => true,
    () => false,
  )
  const zone = client ? timeZone : 'UTC'
  const [response, setResponse] = React.useState<RsvpResponse>('yes')
  const [guests, setGuests] = React.useState(0)
  const [pending, setPending] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [sent, setSent] = React.useState<Rsvp | null>(null)
  const button = React.useRef<HTMLButtonElement>(null)
  const result = React.useRef<HTMLParagraphElement>(null)

  const counted = sent?.response === 'yes' && !sent.waitlist ? 1 + sent.guests : 0
  const going = (initialGoing ?? attendees.length) + counted
  const left = Math.max(0, capacity - going)
  const full = sent ? left <= 0 && counted === 0 : left <= 0
  const faces = counted ? [{ name: labels.you }, ...attendees] : attendees

  const part = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(locale, { ...options, timeZone: zone }).format(new Date(start))
  const hours = new Intl.DateTimeFormat(locale, {
    hour: 'numeric',
    minute: '2-digit',
    timeZoneName: 'short',
    timeZone: zone,
  }).formatRange(new Date(start), new Date(end))

  React.useEffect(() => {
    if (sent) result.current?.focus()
  }, [sent])

  const submit = async () => {
    if (pending) return
    const rsvp: Rsvp = {
      response,
      guests: response === 'yes' ? Math.min(guests, maxGuests) : 0,
      waitlist: response === 'yes' && full,
    }
    setError(null)
    setPending(true)
    try {
      await (onRsvp ?? (() => wait(600)))(rsvp)
      setSent(rsvp)
      if (rsvp.response === 'yes' && !rsvp.waitlist) {
        confetti({ element: button.current, particleCount: 50, spread: 70 })
      }
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : labels.error)
    } finally {
      setPending(false)
    }
  }

  const done = sent
    ? sent.waitlist
      ? labels.doneWaitlist
      : { yes: labels.doneYes, maybe: labels.doneMaybe, no: labels.doneNo }[sent.response]
    : null

  return (
    <section
      data-slot="block-event-05"
      aria-labelledby={headingId}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-3xl px-4 py-16">
        <article className="grid overflow-hidden rounded-3xl border bg-card shadow-xl @2xl:grid-cols-[11rem_1fr]">
          <div className="flex items-center gap-4 border-b bg-muted/40 p-6 @2xl:flex-col @2xl:justify-center @2xl:border-r @2xl:border-b-0">
            <time
              dateTime={new Date(start).toISOString()}
              data-slot="event-05-date"
              className="relative w-24 shrink-0 overflow-hidden rounded-xl border bg-background text-center shadow-sm @2xl:w-28"
            >
              <span className="block bg-primary py-1 font-semibold text-primary-foreground text-xs uppercase tracking-widest">
                {part({ month: 'short' })}
              </span>
              <span className="block pt-1 font-bold text-5xl tabular-nums leading-none tracking-tighter @2xl:text-6xl">
                {part({ day: 'numeric' })}
              </span>
              <span className="block pb-2 text-muted-foreground text-xs">
                {part({ weekday: 'long' })}
              </span>
              {counted > 0 && (
                <span className="zoom-in-50 absolute top-7 right-1 flex size-6 animate-in items-center justify-center rounded-full bg-emerald-500 text-white shadow duration-300 motion-reduce:animate-none">
                  <CheckIcon aria-hidden className="size-3.5" />
                </span>
              )}
            </time>
            <p className="flex items-center gap-1.5 text-muted-foreground text-xs @2xl:text-center">
              <ClockIcon aria-hidden className="size-3.5 shrink-0" />
              {hours}
            </p>
          </div>

          <div className="flex flex-col gap-5 p-6 @md:p-8">
            <div>
              <p className="flex items-center gap-2 text-muted-foreground text-sm">
                <span className="flex size-6 items-center justify-center overflow-hidden rounded-full bg-primary/15 font-semibold text-[10px] text-primary">
                  {host.image ? (
                    <img src={host.image} alt="" className="size-full object-cover" />
                  ) : (
                    <span aria-hidden>{host.name[0]}</span>
                  )}
                </span>
                {labels.hostedBy(host.name)}
              </p>
              <h2
                id={headingId}
                className="mt-3 text-balance font-semibold text-3xl tracking-tight"
              >
                {title}
              </h2>
              {description != null && (
                <p className="mt-2 text-pretty text-muted-foreground">{description}</p>
              )}
            </div>

            {location != null && (
              <div className="flex items-start gap-3 text-sm">
                <MapPinIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                <div>
                  <p className="font-medium">{location.name}</p>
                  <p className="text-muted-foreground">{location.address}</p>
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(location.address)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-1 inline-block rounded-sm font-medium text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50"
                  >
                    {labels.openMap}
                  </a>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <AvatarGroup items={faces} total={going} max={5} />
              <p className="text-sm" aria-live="polite">
                <span className="font-medium">{labels.going(going)}</span>
                <span className={cn('text-muted-foreground', left <= 3 && 'text-destructive')}>
                  {' · '}
                  {left > 0 ? labels.spotsLeft(left) : labels.full}
                </span>
              </p>
            </div>

            <div className="border-t pt-5">
              {sent ? (
                <div className="flex flex-col items-start gap-3">
                  <p
                    ref={result}
                    tabIndex={-1}
                    className="flex items-start gap-2 rounded-sm font-medium outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
                  >
                    <CheckIcon aria-hidden className="mt-1 size-4 shrink-0 text-emerald-600" />
                    {done}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {sent.response !== 'no' && (
                      <Button
                        variant="outline"
                        onClick={() =>
                          downloadIcs({
                            title,
                            description,
                            location: location
                              ? `${location.name}, ${location.address}`
                              : undefined,
                            url,
                            start,
                            end,
                          })
                        }
                      >
                        <CalendarPlusIcon aria-hidden />
                        {labels.addToCalendar}
                      </Button>
                    )}
                    <Button variant="ghost" onClick={() => setSent(null)}>
                      {labels.change}
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-4">
                  <p id={`${headingId}-q`} className="font-medium">
                    {labels.question}
                  </p>
                  <SegmentedControl
                    value={response}
                    onValueChange={(v) => setResponse(v as RsvpResponse)}
                    aria-labelledby={`${headingId}-q`}
                    fullWidth
                    size="lg"
                  >
                    <SegmentedControlItem value="yes">
                      {full ? labels.waitlist : labels.yes}
                    </SegmentedControlItem>
                    <SegmentedControlItem value="maybe">{labels.maybe}</SegmentedControlItem>
                    <SegmentedControlItem value="no">{labels.no}</SegmentedControlItem>
                  </SegmentedControl>
                  {response === 'yes' && maxGuests > 0 && !full && (
                    <div className="flex items-center justify-between gap-4">
                      <Label htmlFor={guestsId}>{labels.guests}</Label>
                      <NumberField
                        id={guestsId}
                        value={guests}
                        onValueChange={(v) => setGuests(v ?? 0)}
                        min={0}
                        max={Math.min(maxGuests, Math.max(0, left - 1))}
                        className="w-32"
                      />
                    </div>
                  )}
                  {error && (
                    <p role="alert" className="text-destructive text-sm">
                      {error}
                    </p>
                  )}
                  <Button ref={button} size="lg" loading={pending} onClick={submit}>
                    {pending ? labels.pending : labels.send}
                  </Button>
                </div>
              )}
            </div>
          </div>
        </article>
      </div>
    </section>
  )
}

export { Event05 }
