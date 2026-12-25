'use client'

import { CalendarCheckIcon, CheckIcon, ClockIcon, GlobeIcon, VideoIcon } from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { NativeSelect } from '@/components/ui/native-select'
import { cn } from '@/lib/utils'

export interface CallHost {
  name: string
  role?: string
  avatar?: string
}

export interface CallBooking {
  start: Date
  end: Date
  /** The zone the visitor picked to see the times in. */
  timeZone: string
  name: string
  email: string
}

export interface Contact03Labels {
  /** Above the list of days. */
  day: string
  zone: string
  /** Above the times. */
  time: string
  /** Shown when every slot of the day is taken. */
  full: string
  /** Next to a time that falls on another date in the picked zone. */
  nextDay: string
  previousDay: string
  name: string
  email: string
  confirm: string
  pending: string
  required: string
  invalidEmail: string
  /** Shown when `onBook` throws without a message of its own. */
  error: string
  successTitle: string
  /** `{email}` is replaced. */
  successDescription: string
  /** `{zone}` is replaced with the host's city. */
  hostTime: string
  again: string
  /** `{n}` is replaced with the length of the call. */
  minutes: string
  /** How the call happens. */
  medium: string
}

export interface Contact03Props
  extends Omit<React.ComponentProps<'section'>, 'title' | 'onSubmit'> {
  /** An optional small line above the heading. Off unless you pass one. */
  eyebrow?: React.ReactNode | null
  title?: React.ReactNode
  description?: React.ReactNode | null
  host?: CallHost
  /** What the call covers, as a short list under the host. An empty list hides it. */
  agenda?: string[]
  /** The host's IANA time zone. Their working hours are in it. Default `America/New_York`. */
  hostTimeZone?: string
  /** Working hours in the host's zone, as `[start, end]`. Default 9 to 17. */
  hours?: [number, number]
  /** Length of a call in minutes. Default 30. */
  duration?: number
  /** How many working days to offer, from `from`. Default 10. */
  days?: number
  /** The first day offered. Defaults to today, once in the browser. */
  from?: Date
  /** Zones to pick from. The browser's own is added when missing. */
  timeZones?: string[]
  /** Whether a start time is taken. The default marks a steady few as taken. */
  isBusy?: (start: Date) => boolean
  /** Called once the visitor confirms. Return a promise to wait; throw to show an error. */
  onBook?: (booking: CallBooking) => void | Promise<void>
  locale?: string
  labels?: Partial<Contact03Labels>
}

const defaultHost: CallHost = { name: 'Maya Chen', role: 'Solutions engineer' }

const defaultAgenda = [
  'A tour shaped around your team',
  'Answers on pricing and security',
  'A plan for your first month',
]

const defaultZones = [
  'America/Los_Angeles',
  'America/New_York',
  'America/Sao_Paulo',
  'Europe/London',
  'Europe/Madrid',
  'Asia/Kolkata',
  'Asia/Tokyo',
  'Australia/Sydney',
]

const defaultLabels: Contact03Labels = {
  day: 'Pick a day',
  zone: 'Time zone',
  time: 'Pick a time',
  full: 'Fully booked. Try another day.',
  nextDay: 'next day',
  previousDay: 'day before',
  name: 'Name',
  email: 'Work email',
  confirm: 'Confirm call',
  pending: 'Booking…',
  required: 'This field is required.',
  invalidEmail: 'Enter an email address like name@company.com.',
  error: 'That slot did not go through. Pick another or try again.',
  successTitle: 'You’re booked',
  successDescription: 'The invite with a video link is on its way to {email}.',
  hostTime: '{zone} time',
  again: 'Book another time',
  minutes: '{n} min',
  medium: 'Video call',
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))
// A steady pattern of taken half hours, so the default looks lived in and renders the same everywhere.
const defaultBusy = (start: Date) => [0, 3].includes(Math.floor(start.getTime() / 1_800_000) % 7)
const city = (zone: string) => zone.split('/').at(-1)?.replace(/_/g, ' ') ?? zone

/** The wall-clock fields of an instant in a zone. */
function wall(instant: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    weekday: 'short',
  }).formatToParts(instant)
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? ''
  return {
    y: Number(get('year')),
    m: Number(get('month')),
    d: Number(get('day')),
    h: Number(get('hour')) % 24,
    min: Number(get('minute')),
    weekday: get('weekday'),
  }
}

/** The instant a wall-clock time in a zone stands for, corrected once for a daylight-saving jump. */
export function zonedTime(y: number, m: number, d: number, minutes: number, timeZone: string) {
  const guess = Date.UTC(y, m - 1, d, 0, minutes)
  const offset = (t: number) => {
    const w = wall(new Date(t), timeZone)
    return Date.UTC(w.y, w.m - 1, w.d, w.h, w.min) - Math.floor(t / 60_000) * 60_000
  }
  const first = guess - offset(guess)
  return new Date(guess - offset(first))
}

const subscribeNever = () => () => {}
const browserZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone
// To the minute, so React sees the same snapshot on every read within a render.
const thisMinute = () => Math.floor(Date.now() / 60_000) * 60_000
const nothing = () => null

/**
 * A "book a call" section: the host and what the call covers on one side, and on the other a
 * strip of working days, the free times of the picked day in the visitor's time zone, and a
 * short form to confirm. Times are worked out in the host's zone, so daylight saving and odd
 * offsets come out right, and a time that lands on another date says so.
 */
function Contact03({
  eyebrow,
  title = 'Talk to a real person',
  description = 'Thirty minutes, no slides unless you want them. Pick a time that suits you.',
  host = defaultHost,
  agenda = defaultAgenda,
  hostTimeZone = 'America/New_York',
  hours = [9, 17],
  duration = 30,
  days: dayCount = 10,
  from,
  timeZones = defaultZones,
  isBusy = defaultBusy,
  onBook = () => wait(900),
  locale,
  labels: labelsProp,
  className,
  ...props
}: Contact03Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const headingId = React.useId()
  const zoneId = React.useId()
  const nameId = React.useId()
  const emailId = React.useId()
  // Null on the server, so the first render in the browser matches and only then fills in.
  const local = React.useSyncExternalStore(subscribeNever, browserZone, nothing)
  const clientNow = React.useSyncExternalStore(subscribeNever, thisMinute, nothing)
  const [pickedZone, setPickedZone] = React.useState<string | null>(null)
  const zone = pickedZone ?? local ?? hostTimeZone
  const zones = local && !timeZones.includes(local) ? [local, ...timeZones] : timeZones
  const [dayIndex, setDayIndex] = React.useState(0)
  const [slot, setSlot] = React.useState<number | null>(null)
  const [values, setValues] = React.useState({ name: '', email: '' })
  const [errors, setErrors] = React.useState<{ name?: string; email?: string }>({})
  const [status, setStatus] = React.useState<'idle' | 'pending' | 'done'>('idle')
  const [failure, setFailure] = React.useState<string | null>(null)
  const doneRef = React.useRef<HTMLDivElement>(null)
  const nameRef = React.useRef<HTMLInputElement>(null)

  const now = from?.getTime() ?? clientNow
  const [open, close] = hours
  const days = React.useMemo(() => {
    if (now == null) return []
    const first = wall(new Date(now), hostTimeZone)
    const list: { y: number; m: number; d: number; noon: Date }[] = []
    for (let i = 0; list.length < dayCount && i < dayCount * 2 + 7; i++) {
      // Noon of each day in the host's zone, far from any daylight-saving edge.
      const noon = zonedTime(first.y, first.m, first.d + i, 12 * 60, hostTimeZone)
      const w = wall(noon, hostTimeZone)
      if (w.weekday !== 'Sat' && w.weekday !== 'Sun') list.push({ y: w.y, m: w.m, d: w.d, noon })
    }
    return list
  }, [now, hostTimeZone, dayCount])
  const day = days[dayIndex]
  const slots = React.useMemo(() => {
    if (!day) return []
    const list: Date[] = []
    for (let m = open * 60; m + duration <= close * 60; m += duration) {
      const at = zonedTime(day.y, day.m, day.d, m, hostTimeZone)
      if (at.getTime() > (now ?? 0) && !isBusy(at)) list.push(at)
    }
    return list
  }, [day, open, close, duration, hostTimeZone, isBusy, now])
  const picked = slot != null ? slots[slot] : undefined

  const fmt = (date: Date, options: Intl.DateTimeFormatOptions, timeZone = zone) =>
    new Intl.DateTimeFormat(locale, { timeZone, ...options }).format(date)
  const time = (date: Date, timeZone = zone) =>
    fmt(date, { hour: 'numeric', minute: '2-digit' }, timeZone)
  const dateKey = (date: Date, timeZone: string) => {
    const w = wall(date, timeZone)
    return Date.UTC(w.y, w.m - 1, w.d)
  }
  const shift = (date: Date) => Math.sign(dateKey(date, zone) - dateKey(date, hostTimeZone))

  const check = (field: 'name' | 'email', value: string) => {
    const v = value.trim()
    if (!v) return labels.required
    if (field === 'email' && !EMAIL.test(v)) return labels.invalidEmail
    return undefined
  }

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!picked || status === 'pending') return
    const next = { name: check('name', values.name), email: check('email', values.email) }
    setErrors(next)
    if (next.name || next.email) {
      document.getElementById(next.name ? nameId : emailId)?.focus()
      return
    }
    setFailure(null)
    setStatus('pending')
    try {
      await onBook({
        start: picked,
        end: new Date(picked.getTime() + duration * 60_000),
        timeZone: zone,
        name: values.name.trim(),
        email: values.email.trim(),
      })
      setStatus('done')
    } catch (err) {
      setFailure(err instanceof Error && err.message ? err.message : labels.error)
      setStatus('idle')
    }
  }

  React.useEffect(() => {
    if (status === 'done') doneRef.current?.focus()
  }, [status])

  const fieldProps = (field: 'name' | 'email', id: string) => ({
    id,
    value: values[field],
    onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
      const value = event.target.value
      setValues((prev) => ({ ...prev, [field]: value }))
      if (errors[field]) setErrors((prev) => ({ ...prev, [field]: check(field, value) }))
    },
    'aria-invalid': errors[field] ? true : undefined,
    'aria-describedby': errors[field] ? `${id}-error` : undefined,
    className: 'h-10',
  })

  return (
    <section
      data-slot="block-contact-03"
      aria-labelledby={headingId}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-6xl px-6 py-16 @3xl:py-24">
        <div className="grid overflow-hidden rounded-3xl border bg-card shadow-sm @4xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <div className="border-b bg-muted/30 p-6 @md:p-8 @4xl:border-r @4xl:border-b-0">
            {eyebrow != null && (
              <p className="mb-3 text-eyebrow text-muted-foreground uppercase">{eyebrow}</p>
            )}
            <h2 id={headingId} className="text-balance text-title">
              {title}
            </h2>
            {description != null && (
              <p className="mt-3 text-pretty text-muted-foreground">{description}</p>
            )}
            <div className="mt-8 flex items-center gap-3">
              <span
                aria-hidden
                className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary font-semibold text-primary-foreground ring-4 ring-background"
              >
                {host.avatar ? (
                  <img src={host.avatar} alt="" className="size-full object-cover" />
                ) : (
                  host.name.charAt(0)
                )}
              </span>
              <div className="min-w-0">
                <p className="font-medium">{host.name}</p>
                {host.role && <p className="text-muted-foreground text-sm">{host.role}</p>}
              </div>
            </div>
            <ul className="mt-6 grid gap-2 text-muted-foreground text-sm">
              <li className="flex items-center gap-2">
                <ClockIcon aria-hidden className="size-4 shrink-0" />
                {labels.minutes.replace('{n}', String(duration))}
              </li>
              <li className="flex items-center gap-2">
                <VideoIcon aria-hidden className="size-4 shrink-0" />
                {labels.medium}
              </li>
              <li className="flex items-center gap-2">
                <GlobeIcon aria-hidden className="size-4 shrink-0" />
                {city(zone)}
              </li>
            </ul>
            {agenda.length > 0 && (
              <ul className="mt-6 grid gap-2 border-t pt-6 text-sm">
                {agenda.map((item) => (
                  <li key={item} className="flex gap-2">
                    <CheckIcon
                      aria-hidden
                      className="mt-0.5 size-4 shrink-0 text-emerald-600 dark:text-emerald-400"
                    />
                    {item}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="min-w-0 p-6 @md:p-8">
            {status === 'done' && picked ? (
              <div
                ref={doneRef}
                tabIndex={-1}
                role="status"
                className="flex h-full flex-col items-center justify-center py-10 text-center outline-none duration-(--duration-slow,300ms) animate-in fade-in-0 zoom-in-95 motion-reduce:animate-none"
              >
                <span className="flex size-14 items-center justify-center rounded-full bg-primary text-primary-foreground">
                  <CalendarCheckIcon aria-hidden className="size-7" />
                </span>
                <h3 className="mt-6 text-heading">{labels.successTitle}</h3>
                <p className="mt-3 font-medium text-lg">
                  {fmt(picked, { weekday: 'long', month: 'long', day: 'numeric' })}, {time(picked)}
                </p>
                <p className="text-muted-foreground text-sm">
                  {time(picked, hostTimeZone)}{' '}
                  {labels.hostTime.replace('{zone}', city(hostTimeZone))}
                </p>
                <p className="mt-4 max-w-sm text-pretty text-muted-foreground">
                  {labels.successDescription.replace('{email}', values.email.trim())}
                </p>
                <Button
                  variant="outline"
                  className="mt-8"
                  onClick={() => {
                    setSlot(null)
                    setStatus('idle')
                  }}
                >
                  {labels.again}
                </Button>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <h3 id={`${headingId}-day`} className="font-medium">
                    {labels.day}
                  </h3>
                  <div className="flex items-center gap-2">
                    <Label htmlFor={zoneId} className="text-muted-foreground">
                      <GlobeIcon aria-hidden className="size-4" />
                      <span className="sr-only">{labels.zone}</span>
                    </Label>
                    <NativeSelect
                      id={zoneId}
                      size="sm"
                      value={zone}
                      onChange={(event) => setPickedZone(event.target.value)}
                    >
                      {zones.map((z) => (
                        <option key={z} value={z}>
                          {city(z)}
                        </option>
                      ))}
                    </NativeSelect>
                  </div>
                </div>
                {/* biome-ignore lint/a11y/useSemanticElements: a row of toggle buttons, not form fields */}
                <div
                  role="group"
                  aria-labelledby={`${headingId}-day`}
                  className="-mx-1 mt-3 flex snap-x gap-2 overflow-x-auto px-1 pt-1 pb-2"
                >
                  {days.length === 0
                    ? Array.from({ length: 5 }, (_, i) => (
                        <span
                          // biome-ignore lint/suspicious/noArrayIndexKey: placeholders
                          key={i}
                          aria-hidden
                          className="h-16 w-14 shrink-0 animate-pulse rounded-xl bg-muted motion-reduce:animate-none"
                        />
                      ))
                    : days.map((d, i) => (
                        <button
                          key={`${d.y}-${d.m}-${d.d}`}
                          type="button"
                          aria-pressed={i === dayIndex}
                          aria-label={fmt(
                            d.noon,
                            { weekday: 'long', month: 'long', day: 'numeric' },
                            hostTimeZone,
                          )}
                          onClick={() => {
                            setDayIndex(i)
                            setSlot(null)
                          }}
                          className="flex h-16 w-14 shrink-0 snap-start flex-col items-center justify-center rounded-xl border bg-background text-sm outline-none transition-colors hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground"
                        >
                          <span className="text-xs uppercase opacity-70">
                            {fmt(d.noon, { weekday: 'short' }, hostTimeZone)}
                          </span>
                          <span className="font-semibold text-lg tabular-nums">{d.d}</span>
                        </button>
                      ))}
                </div>

                <h3 id={`${headingId}-time`} className="mt-6 font-medium">
                  {labels.time}
                </h3>
                {day && slots.length === 0 ? (
                  <p className="mt-3 rounded-xl border border-dashed p-6 text-center text-muted-foreground text-sm">
                    {labels.full}
                  </p>
                ) : (
                  // biome-ignore lint/a11y/useSemanticElements: a grid of toggle buttons
                  <div
                    key={dayIndex}
                    role="group"
                    aria-labelledby={`${headingId}-time`}
                    className="mt-3 grid grid-cols-2 gap-2 @md:grid-cols-3 @6xl:grid-cols-4"
                  >
                    {slots.map((at, i) => {
                      const s = shift(at)
                      return (
                        <button
                          key={at.getTime()}
                          type="button"
                          aria-pressed={i === slot}
                          onClick={() => {
                            setSlot(i)
                            requestAnimationFrame(() =>
                              nameRef.current?.focus({ preventScroll: true }),
                            )
                          }}
                          className="flex h-11 flex-col items-center justify-center rounded-lg border bg-background font-medium text-sm tabular-nums outline-none transition-[background-color,border-color,color] duration-(--duration-fast,150ms) animate-in fade-in-0 slide-in-from-bottom-1 fill-mode-backwards hover:border-primary focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground motion-reduce:animate-none"
                          style={{ animationDelay: `${Math.min(i, 12) * 25}ms` }}
                        >
                          {time(at)}
                          {s !== 0 && (
                            <span className="font-normal text-[10px] leading-none opacity-70">
                              {s > 0 ? labels.nextDay : labels.previousDay}
                            </span>
                          )}
                        </button>
                      )
                    })}
                  </div>
                )}

                <div
                  className={cn(
                    'grid transition-[grid-template-rows,opacity] duration-(--duration-slow,300ms) ease-(--easing-emphasized,ease-out) motion-reduce:transition-none',
                    picked ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
                  )}
                  inert={!picked}
                >
                  <div className="overflow-hidden">
                    <form
                      noValidate
                      onSubmit={submit}
                      className="mt-6 grid gap-4 border-t pt-6 @md:grid-cols-2"
                    >
                      <div className="flex flex-col gap-2">
                        <Label htmlFor={nameId}>{labels.name}</Label>
                        <Input ref={nameRef} {...fieldProps('name', nameId)} autoComplete="name" />
                        {errors.name && (
                          <p id={`${nameId}-error`} className="text-destructive text-xs">
                            {errors.name}
                          </p>
                        )}
                      </div>
                      <div className="flex flex-col gap-2">
                        <Label htmlFor={emailId}>{labels.email}</Label>
                        <Input
                          {...fieldProps('email', emailId)}
                          type="email"
                          autoComplete="email"
                        />
                        {errors.email && (
                          <p id={`${emailId}-error`} className="text-destructive text-xs">
                            {errors.email}
                          </p>
                        )}
                      </div>
                      {failure && (
                        <p
                          role="alert"
                          className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-destructive text-sm @md:col-span-2"
                        >
                          {failure}
                        </p>
                      )}
                      <Button
                        type="submit"
                        size="lg"
                        loading={status === 'pending'}
                        className="@md:col-span-2"
                      >
                        {status === 'pending'
                          ? labels.pending
                          : picked
                            ? `${labels.confirm} · ${fmt(picked, { weekday: 'short' })} ${time(picked)}`
                            : labels.confirm}
                      </Button>
                    </form>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

export { Contact03 }
