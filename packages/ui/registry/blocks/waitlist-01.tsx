'use client'

import { ArrowRightIcon, MailIcon, SparklesIcon } from 'lucide-react'
import * as React from 'react'
import { AvatarGroup, type AvatarGroupItem } from '@/components/ui/avatar-group'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { CopyButton } from '@/components/ui/copy-button'
import { FlipClock } from '@/components/ui/flip-clock'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Odometer } from '@/components/ui/odometer'
import { Progress } from '@/components/ui/progress'
import { cn } from '@/lib/utils'

export interface WaitlistLabels {
  /** Read by screen readers for the countdown, which updates every second. */
  countdown: (days: number, hours: number, minutes: number, seconds: number) => string
  days: string
  hours: string
  minutes: string
  seconds: string
  email: string
  placeholder: string
  submit: string
  pending: string
  /** Shown for an empty field or an address that does not look like one. */
  invalid: string
  /** Shown when `onJoin` throws without a message of its own. */
  error: string
  /** After the number of people in line. */
  ahead: string
  joined: string
  /** `{position}` is replaced with the spot in line. */
  position: string
  /** `{email}` is replaced with the address. */
  positionDescription: string
  referral: string
  copy: string
  invite: string
  /** `{invited}` and `{goal}` are replaced with the counts. */
  inviteProgress: string
}

export interface Waitlist01Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** The pill above the heading. `null` hides it. */
  badge?: React.ReactNode | null
  title?: React.ReactNode
  description?: React.ReactNode | null
  /** When it launches, for the countdown. `null` hides the countdown. */
  launchAt?: Date | string | number | null
  /** People already in line. */
  count?: number
  /** Nudge the count up every few seconds so the page feels alive. Turn it off when `count` is real and live. Default true. */
  live?: boolean
  /** Faces beside the count. */
  avatars?: AvatarGroupItem[]
  /** Called with the address; return the spot in line. Throw to show an error. */
  onJoin?: (email: string) => number | Promise<number>
  /** The link people share to move up. */
  referralUrl?: (position: number, email: string) => string
  /** Friends who joined through the link so far. Default 0. */
  invited?: number
  /** Friends to invite to move up. Default 3. */
  inviteGoal?: number
  labels?: Partial<WaitlistLabels>
}

const defaultLabels: WaitlistLabels = {
  countdown: (d, h, m, s) => `Launches in ${d}d ${h}h ${m}m ${s}s`,
  days: 'Days',
  hours: 'Hours',
  minutes: 'Minutes',
  seconds: 'Seconds',
  email: 'Email address',
  placeholder: 'you@example.com',
  submit: 'Join the waitlist',
  pending: 'Joining…',
  invalid: 'Enter an email address like name@example.com.',
  error: 'Something went wrong. Try again in a moment.',
  ahead: 'people ahead of you',
  joined: 'You’re on the list',
  position: 'You’re #{position}',
  positionDescription: 'We’ll email {email} the moment your spot opens.',
  referral: 'Your referral link',
  copy: 'Copy link',
  invite: 'Move up by inviting friends',
  inviteProgress: '{invited} of {goal} joined',
}

const defaultAvatars: AvatarGroupItem[] = [
  { name: 'Ada Lovelace' },
  { name: 'Grace Hopper' },
  { name: 'Alan Turing' },
  { name: 'Katherine Johnson' },
  { name: 'Linus Pauling' },
]

// Twelve days and a bit from whenever the page loads, so the demo never runs out.
const defaultLaunch = Date.now() + ((12 * 24 + 7) * 60 + 42) * 60_000

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

/** A clock in whole seconds, shared by every countdown. The server has no clock, so no countdown is rendered there. */
const subscribeClock = (onTick: () => void) => {
  const id = setInterval(onTick, 1000)
  return () => clearInterval(id)
}
const readClock = () => Math.floor(Date.now() / 1000)
const noClock = () => null

/**
 * A pre-launch waitlist: a countdown on split flaps, an email form and a line that grows while
 * you read. Joining turns the form into your spot in line, a referral link to copy and how many
 * friends it takes to move up. The address is checked before anything is sent.
 */
function Waitlist01({
  badge = 'Lumen · Private beta',
  title = 'The calm inbox is almost here',
  description = 'Lumen sorts, summarizes and schedules your email so you can get back to real work. Join the waitlist to get in first.',
  launchAt = defaultLaunch,
  count = 1284,
  live = true,
  avatars = defaultAvatars,
  onJoin: onJoinProp,
  referralUrl = (position) => `https://example.com/waitlist?ref=${position.toString(36)}`,
  invited = 0,
  inviteGoal = 3,
  labels: labelsProp,
  className,
  ...props
}: Waitlist01Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const headingId = React.useId()
  const emailId = React.useId()
  const errorId = React.useId()
  const linkId = React.useId()
  const [email, setEmail] = React.useState('')
  const [pending, setPending] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [joined, setJoined] = React.useState<{ email: string; position: number } | null>(null)
  const [extra, setExtra] = React.useState(0)
  const input = React.useRef<HTMLInputElement>(null)
  const result = React.useRef<HTMLParagraphElement>(null)
  const ahead = count + extra

  // One or two more people every few seconds, until the reader joins.
  React.useEffect(() => {
    if (!live || joined) return
    let timer: ReturnType<typeof setTimeout>
    const next = () => {
      timer = setTimeout(
        () => {
          setExtra((n) => n + 1 + Math.floor(Math.random() * 2))
          next()
        },
        2000 + Math.random() * 4000,
      )
    }
    next()
    return () => clearTimeout(timer)
  }, [live, joined])

  React.useEffect(() => {
    if (joined) result.current?.focus()
  }, [joined])

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (pending) return
    const value = email.trim()
    if (!EMAIL.test(value)) {
      setError(labels.invalid)
      input.current?.focus()
      return
    }
    setError(null)
    setPending(true)
    try {
      const position = await (onJoinProp ?? (() => wait(700).then(() => ahead + 1)))(value)
      setJoined({ email: value, position })
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : labels.error)
    } finally {
      setPending(false)
    }
  }

  return (
    <section
      data-slot="block-waitlist-01"
      aria-labelledby={headingId}
      className={cn('@container relative isolate w-full overflow-hidden', className)}
      {...props}
    >
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-[radial-gradient(var(--color-border)_1px,transparent_1px)] bg-size-[22px_22px] [mask-image:radial-gradient(ellipse_70%_60%_at_50%_45%,black,transparent)]"
      />
      <div
        aria-hidden
        className="-translate-x-1/2 absolute top-0 left-1/2 -z-10 aspect-square w-[44rem] max-w-[140%] rounded-full bg-[radial-gradient(closest-side,color-mix(in_oklch,var(--primary)_14%,transparent),transparent)]"
      />

      <div className="mx-auto max-w-2xl px-4 py-16 @md:px-6 @3xl:py-24">
        <div className="rounded-3xl border bg-background/60 p-6 text-center shadow-2xl ring-1 ring-foreground/5 backdrop-blur-xl @md:p-10">
          {badge != null && (
            <Badge variant="outline" className="mb-5 gap-1.5 bg-background/60 px-3 py-1">
              <SparklesIcon aria-hidden className="text-primary" />
              {badge}
            </Badge>
          )}
          <h2 id={headingId} className="text-balance text-title">
            {title}
          </h2>
          {description != null && (
            <p className="mx-auto mt-4 max-w-lg text-pretty text-lead text-muted-foreground">
              {description}
            </p>
          )}

          {launchAt != null && <Countdown launchAt={launchAt} labels={labels} />}

          <div aria-live="polite" className="mx-auto mt-8 max-w-md text-left">
            {joined ? (
              <div
                data-slot="waitlist-result"
                className="rounded-2xl border bg-background/70 p-5 duration-(--duration-slow,300ms) animate-in fade-in-0 zoom-in-95 motion-reduce:animate-none"
              >
                <p className="text-caption text-muted-foreground">{labels.joined}</p>
                <p
                  ref={result}
                  tabIndex={-1}
                  className="mt-1 rounded-sm font-semibold text-4xl tracking-tight outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
                >
                  {labels.position.replace('{position}', joined.position.toLocaleString())}
                </p>
                <p className="mt-1 break-words text-muted-foreground text-sm">
                  {labels.positionDescription.replace('{email}', joined.email)}
                </p>

                <Label htmlFor={linkId} className="mt-5 mb-2">
                  {labels.referral}
                </Label>
                <div className="flex gap-2">
                  <Input
                    id={linkId}
                    readOnly
                    value={referralUrl(joined.position, joined.email)}
                    onFocus={(e) => e.currentTarget.select()}
                    className="bg-background font-mono text-sm"
                  />
                  <CopyButton
                    value={referralUrl(joined.position, joined.email)}
                    variant="outline"
                    label={labels.copy}
                  />
                </div>

                <div className="mt-5 flex items-center justify-between gap-3 text-sm">
                  <span className="font-medium">{labels.invite}</span>
                  <span className="shrink-0 text-muted-foreground tabular-nums">
                    {labels.inviteProgress
                      .replace('{invited}', String(invited))
                      .replace('{goal}', String(inviteGoal))}
                  </span>
                </div>
                <Progress
                  aria-label={labels.invite}
                  value={Math.min(invited, inviteGoal)}
                  max={inviteGoal}
                  className="mt-2"
                />
              </div>
            ) : (
              <form noValidate onSubmit={submit} className="flex flex-col gap-2">
                <Label htmlFor={emailId} className="sr-only">
                  {labels.email}
                </Label>
                <div className="flex flex-col gap-2 @md:flex-row">
                  <div className="relative flex-1">
                    <MailIcon
                      aria-hidden
                      className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                    />
                    <Input
                      ref={input}
                      id={emailId}
                      name="email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value)
                        if (error) setError(null)
                      }}
                      placeholder={labels.placeholder}
                      aria-invalid={error ? true : undefined}
                      aria-describedby={error ? errorId : undefined}
                      className="h-10 bg-background pl-9"
                    />
                  </div>
                  <Button type="submit" size="lg" loading={pending} className="group/submit">
                    {pending ? labels.pending : labels.submit}
                    {!pending && (
                      <ArrowRightIcon
                        aria-hidden
                        className="transition-transform duration-(--duration-fast,150ms) group-hover/submit:translate-x-0.5"
                      />
                    )}
                  </Button>
                </div>
                {error && (
                  <p id={errorId} role="alert" className="text-destructive text-sm">
                    {error}
                  </p>
                )}
              </form>
            )}
          </div>

          {!joined && (
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <AvatarGroup items={avatars} max={5} tooltips={false} />
              <p className="text-muted-foreground text-sm">
                <Odometer value={ahead} duration={600} className="font-semibold text-foreground" />{' '}
                {labels.ahead}
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

function Countdown({
  launchAt,
  labels,
}: {
  launchAt: Date | string | number
  labels: WaitlistLabels
}) {
  const now = React.useSyncExternalStore(subscribeClock, readClock, noClock)
  const left =
    now === null ? null : Math.max(0, Math.floor(new Date(launchAt).getTime() / 1000) - now)
  const parts =
    left === null
      ? null
      : [
          Math.floor(left / 86400),
          Math.floor(left / 3600) % 24,
          Math.floor(left / 60) % 60,
          left % 60,
        ]
  const units = [labels.days, labels.hours, labels.minutes, labels.seconds]
  return (
    <div
      role="timer"
      aria-label={
        parts ? labels.countdown(...(parts as [number, number, number, number])) : undefined
      }
      className="mt-8 flex justify-center gap-2 @md:gap-4"
    >
      {units.map((unit, i) => (
        <div key={unit} aria-hidden className="flex flex-col items-center gap-2">
          <FlipClock
            value={parts ? String(parts[i]).padStart(2, '0') : '--'}
            className="text-3xl @md:text-5xl"
          />
          <span className="text-caption text-muted-foreground uppercase">{unit}</span>
        </div>
      ))}
    </div>
  )
}

export { Waitlist01 }
