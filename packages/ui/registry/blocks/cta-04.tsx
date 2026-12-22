'use client'

import { CalendarCheckIcon, CheckIcon } from 'lucide-react'
import * as React from 'react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { SegmentedControl, SegmentedControlItem } from '@/components/ui/segmented-control'
import { type Booking, nearestFree, type Slot, SlotPicker } from '@/components/ui/slot-picker'
import { cn } from '@/lib/utils'

export interface Cta04Labels {
  /** Names the row of days. */
  day: string
  /** The hint over the day rail. */
  time: string
  /** The button, with the chosen day and time. */
  book: (when: string) => string
  pending: string
  /** Shown when `onBook` throws without a message of its own. */
  error: string
  /** Replaces the picker once it went through. */
  success: (when: string) => string
}

export interface Cta04Booking {
  start: Date
  end: Date
}

export interface Cta04Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** The small line above the headline. `null` hides it. */
  eyebrow?: React.ReactNode | null
  title?: React.ReactNode
  /** The line under the headline. `null` hides it. */
  description?: React.ReactNode | null
  /** What the call covers, one check each. An empty list hides them. */
  points?: React.ReactNode[]
  /** Who the reader meets. `null` hides it. */
  host?: { name: string; role?: string; avatar?: string } | null
  /** The first day offered. Default today. Weekends are skipped. */
  date?: Date
  /** How many weekdays to offer. Default 5. */
  days?: number
  /** Minutes of the meeting. Default 30. */
  length?: number
  /** The host's busy times on a day, in minutes from midnight. Defaults to a sample calendar. */
  getBookings?: (date: Date) => Booking[]
  /** First and last hour on the rail. Default 9 and 17. */
  startHour?: number
  endHour?: number
  /** The host's time zone, such as `Europe/Madrid`, to show the meeting in their time too. */
  hostTimeZone?: string
  locale?: string
  /** Called with the chosen meeting. Return a promise to show the pending state; throw to show an error. */
  onBook?: (booking: Cta04Booking) => void | Promise<void>
  /** The words of the picker; give only the ones you change. */
  labels?: Partial<Cta04Labels>
}

const defaultLabels: Cta04Labels = {
  day: 'Pick a day',
  time: 'Drag the meeting to a free time',
  book: (when) => `Book ${when}`,
  pending: 'Booking',
  error: 'That did not go through. Try again in a moment.',
  success: (when) => `You’re booked for ${when}. The invite is on its way.`,
}

/** A believable week: a morning call that moves around, lunch, and an afternoon block. */
const sampleBookings = (date: Date): Booking[] => {
  const shift = (date.getDate() % 3) * 30
  return [
    { start: 9 * 60 + shift, end: 10 * 60 + shift },
    { start: 12 * 60 + 30, end: 13 * 60 + 30 },
    { start: 14 * 60 + 30 + shift, end: 15 * 60 + 30 + shift },
  ]
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

/** The next `count` weekdays from `from`, at midnight. */
function weekdays(from: Date, count: number) {
  const out: Date[] = []
  const d = new Date(from)
  d.setHours(0, 0, 0, 0)
  while (out.length < count) {
    if (d.getDay() !== 0 && d.getDay() !== 6) out.push(new Date(d))
    d.setDate(d.getDate() + 1)
  }
  return out
}

/**
 * Book a demo without leaving the page: the pitch and the person you will meet on one side, and
 * on the other the next few weekdays, a day rail to drag the meeting into a free gap, and one
 * button that names the time it books. The picker turns into a confirmation once it went through.
 */
function Cta04({
  eyebrow = 'See it live',
  title = 'Book a 30 minute demo',
  description = 'A product expert walks you through the parts that matter to your team, then answers everything else.',
  points = [
    'A tour shaped around your workflow',
    'Pricing and rollout for your team size',
    'Answers from someone who builds it',
  ],
  host = { name: 'Ana Ruiz', role: 'Solutions engineer' },
  date,
  days = 5,
  length = 30,
  getBookings = sampleBookings,
  startHour = 9,
  endHour = 17,
  hostTimeZone,
  locale,
  onBook = () => wait(700),
  labels: labelsProp,
  className,
  ...props
}: Cta04Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const headingId = React.useId()
  // Today, read once: a new Date on every render would be impure.
  const [now] = React.useState(() => new Date())
  const options = weekdays(date ?? now, days)
  const min = startHour * 60
  const max = endHour * 60
  const firstFree = (day: Date) => {
    const start = nearestFree(min + 60, length, getBookings(day), min, max, 15) ?? min
    return { start, end: start + length }
  }
  const [dayIndex, setDayIndex] = React.useState(0)
  const day = options[Math.min(dayIndex, options.length - 1)] ?? now
  const bookings = getBookings(day)
  const [slot, setSlot] = React.useState<Slot>(() => firstFree(day))
  const [status, setStatus] = React.useState<'idle' | 'pending' | 'done'>('idle')
  const [error, setError] = React.useState<string | null>(null)
  const done = React.useRef<HTMLParagraphElement>(null)

  const at = (minutes: number) => {
    const d = new Date(day)
    d.setMinutes(minutes)
    return d
  }
  const when = `${new Intl.DateTimeFormat(locale, { weekday: 'short', month: 'short', day: 'numeric' }).format(day)}, ${new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit' }).format(at(slot.start))}`

  const book = async () => {
    if (status === 'pending') return
    setError(null)
    setStatus('pending')
    try {
      await onBook({ start: at(slot.start), end: at(slot.end) })
      setStatus('done')
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : labels.error)
      setStatus('idle')
    }
  }

  // The button that had focus is gone: hand focus to the message that replaced it.
  React.useEffect(() => {
    if (status === 'done') done.current?.focus()
  }, [status])

  return (
    <section
      data-slot="block-cta-04"
      aria-labelledby={headingId}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-6xl px-6 py-16 @3xl:py-24">
        <div className="grid gap-10 rounded-3xl border bg-card p-6 shadow-sm @3xl:grid-cols-[1fr_1.3fr] @3xl:items-center @3xl:gap-14 @3xl:p-12">
          <div>
            {eyebrow != null && (
              <p className="mb-4 text-eyebrow text-muted-foreground uppercase">{eyebrow}</p>
            )}
            <h2 id={headingId} className="text-balance text-title">
              {title}
            </h2>
            {description != null && (
              <p className="mt-4 text-pretty text-muted-foreground">{description}</p>
            )}
            {points.length > 0 && (
              <ul className="mt-6 flex flex-col gap-3 text-sm">
                {points.map((point, i) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: points are static content
                  <li key={i} className="flex gap-3">
                    <CheckIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />
                    {point}
                  </li>
                ))}
              </ul>
            )}
            {host && (
              <div className="mt-8 flex items-center gap-3 border-t pt-6">
                <Avatar className="size-10">
                  {host.avatar && <AvatarImage src={host.avatar} alt="" />}
                  <AvatarFallback className="bg-primary text-primary-foreground">
                    {host.name
                      .split(' ')
                      .map((part) => part[0])
                      .join('')
                      .slice(0, 2)}
                  </AvatarFallback>
                </Avatar>
                <p className="flex flex-col text-sm">
                  <span className="font-medium">{host.name}</span>
                  {host.role && <span className="text-muted-foreground">{host.role}</span>}
                </p>
              </div>
            )}
          </div>

          <div className="min-w-0 rounded-2xl border bg-muted/40 p-4 @md:p-6">
            {status === 'done' ? (
              <p
                ref={done}
                tabIndex={-1}
                className="flex min-h-48 flex-col items-center justify-center gap-4 text-balance text-center outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                <span className="flex size-12 items-center justify-center rounded-full bg-primary text-primary-foreground duration-(--duration-slow,300ms) animate-in zoom-in-50 motion-reduce:animate-none">
                  <CalendarCheckIcon aria-hidden className="size-6" />
                </span>
                {labels.success(when)}
              </p>
            ) : (
              <div className="flex flex-col gap-5">
                <div className="flex flex-col gap-2">
                  <p className="font-medium text-sm" aria-hidden>
                    {labels.day}
                  </p>
                  <SegmentedControl
                    aria-label={labels.day}
                    fullWidth
                    className="h-auto"
                    value={String(dayIndex)}
                    onValueChange={(value) => {
                      const index = Number(value)
                      setDayIndex(index)
                      const next = options[index]
                      if (next) setSlot(firstFree(next))
                    }}
                  >
                    {options.map((d, i) => (
                      <SegmentedControlItem
                        key={d.toDateString()}
                        value={String(i)}
                        // Two lines, so five days fit a phone.
                        className="flex-col gap-0 px-1 py-1.5 leading-tight"
                      >
                        <span className="font-normal text-xs">
                          {new Intl.DateTimeFormat(locale, { weekday: 'short' }).format(d)}
                        </span>{' '}
                        <span className="font-semibold text-base tabular-nums">{d.getDate()}</span>
                      </SegmentedControlItem>
                    ))}
                  </SegmentedControl>
                </div>
                <div className="flex flex-col gap-2">
                  <p className="font-medium text-sm">{labels.time}</p>
                  <SlotPicker
                    date={day}
                    bookings={bookings}
                    value={slot}
                    onValueChange={setSlot}
                    startHour={startHour}
                    endHour={endHour}
                    hostTimeZone={hostTimeZone}
                    locale={locale}
                  />
                </div>
                <Button
                  size="lg"
                  loading={status === 'pending'}
                  onClick={book}
                  className="w-full rounded-full"
                >
                  {status === 'pending' ? labels.pending : labels.book(when)}
                </Button>
                {error && (
                  <p role="alert" className="text-destructive text-sm">
                    {error}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

export { Cta04 }
