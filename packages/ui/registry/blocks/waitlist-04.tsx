'use client'

import { ArrowRightIcon, CrownIcon, SparklesIcon } from 'lucide-react'
import * as React from 'react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { CopyButton } from '@/components/ui/copy-button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Odometer } from '@/components/ui/odometer'
import { Progress } from '@/components/ui/progress'
import { cn } from '@/lib/utils'

export interface Waitlist04Entry {
  name: string
  /** Friends who joined through their link. */
  referrals: number
  /** A photo. Initials show without one. */
  src?: string
}

export interface Waitlist04Labels {
  board: string
  /** `{spots}` is replaced with how many get in early. */
  boardDescription: string
  /** Over the dashed line under the last early seat. */
  line: string
  /** Read after the name of each row above the line. */
  early: string
  /** After each count. */
  referrals: string
  /** The reader's own row. */
  you: string
  email: string
  placeholder: string
  submit: string
  pending: string
  /** Shown for an empty field or an address that does not look like one. */
  invalid: string
  /** Shown when `onJoin` throws without a message of its own. */
  error: string
  /** `{rank}` is replaced with the reader's place. */
  rank: string
  /** `{count}` is replaced with the referrals still needed. */
  toGo: string
  inGroup: string
  referral: string
  copy: string
}

export interface Waitlist04Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** The small pill above the heading. `null` hides it. */
  badge?: React.ReactNode | null
  title?: React.ReactNode
  description?: React.ReactNode | null
  /** The top referrers, in any order. */
  entries?: Waitlist04Entry[]
  /** How many of the top referrers get early access. Default 5. */
  spots?: number
  /** Add a referral to someone every few seconds so the board moves. Turn it off when `entries` are real and live. Default true. */
  live?: boolean
  /** Called with the address. Return a promise to show the pending state; throw to show an error. */
  onJoin?: (email: string) => void | Promise<void>
  /** The link the reader shares. */
  referralUrl?: (email: string) => string
  /** Friends who joined through the reader's link so far. Default 0. */
  invited?: number
  labels?: Partial<Waitlist04Labels>
}

const defaultLabels: Waitlist04Labels = {
  board: 'Top referrers',
  boardDescription: 'The top {spots} get in before everyone else.',
  line: 'Early access line',
  early: 'early access',
  referrals: 'referrals',
  you: 'You',
  email: 'Email address',
  placeholder: 'you@example.com',
  submit: 'Join and get your link',
  pending: 'Joining…',
  invalid: 'Enter an email address like name@example.com.',
  error: 'Something went wrong. Try again in a moment.',
  rank: 'You’re #{rank} on the board',
  toGo: '{count} more referrals to cross the line',
  inGroup: 'You’re above the line. Early access is yours.',
  referral: 'Your referral link',
  copy: 'Copy link',
}

const defaultEntries: Waitlist04Entry[] = [
  { name: 'Mara Okafor', referrals: 48 },
  { name: 'Jonas Weber', referrals: 41 },
  { name: 'Priya Raman', referrals: 37 },
  { name: 'Leo Fischer', referrals: 29 },
  { name: 'Sofia Marques', referrals: 26 },
  { name: 'Kenji Sato', referrals: 23 },
  { name: 'Amara Diallo', referrals: 19 },
  { name: 'Tom Brennan', referrals: 14 },
]

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

const reducedMotion = () =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

const medal = [
  'bg-amber-400 text-amber-950',
  'bg-zinc-300 text-zinc-900',
  'bg-orange-300 text-orange-950',
]

interface Row extends Waitlist04Entry {
  you?: boolean
}

/**
 * A referral race for a launch: a leaderboard of the top referrers with a dashed line under
 * the last seat that gets in early. Rows slide past each other as counts change, and the
 * reader's own row joins the board once they sign up, with their place, how many referrals it
 * takes to cross the line and a link to share. Rows jump instead of sliding with reduced motion.
 */
function Waitlist04({
  badge = 'Referral race',
  title = 'Invite friends, skip the line',
  description = 'Every friend who joins with your link moves you up. When Relay opens, the top of the board gets in first.',
  entries = defaultEntries,
  spots = 5,
  live = true,
  onJoin = () => wait(700),
  referralUrl = (email) =>
    `https://example.com/?ref=${encodeURIComponent(email.split('@')[0] ?? email)}`,
  invited = 0,
  labels: labelsProp,
  className,
  ...props
}: Waitlist04Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const headingId = React.useId()
  const boardId = React.useId()
  const emailId = React.useId()
  const errorId = React.useId()
  const linkId = React.useId()
  const [email, setEmail] = React.useState('')
  const [pending, setPending] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [joined, setJoined] = React.useState<string | null>(null)
  // Referrals added by `live`, by name, on top of the counts passed in.
  const [bonus, setBonus] = React.useState<Record<string, number>>({})
  const input = React.useRef<HTMLInputElement>(null)
  const result = React.useRef<HTMLParagraphElement>(null)
  const items = React.useRef(new Map<string, HTMLLIElement>())
  const tops = React.useRef(new Map<string, number>())

  const rows = (
    [
      ...entries.map((e) => ({ ...e, referrals: e.referrals + (bonus[e.name] ?? 0) })),
      ...(joined ? [{ name: labels.you, referrals: invited, you: true }] : []),
    ] as Row[]
  ).sort((a, b) => b.referrals - a.referrals || Number(!!a.you) - Number(!!b.you))
  const max = Math.max(1, ...rows.map((r) => r.referrals))
  const rank = rows.findIndex((r) => r.you) + 1
  const lineScore = rows.filter((r) => !r.you)[spots - 1]?.referrals ?? 0
  const toGo = Math.max(0, lineScore + 1 - invited)
  const order = rows.map((r) => r.name).join('|')

  // Someone gains a referral or three every few seconds; the middle of the board moves most.
  React.useEffect(() => {
    if (!live || entries.length === 0) return
    let timer: ReturnType<typeof setTimeout>
    const next = () => {
      timer = setTimeout(
        () => {
          const pick = entries[Math.floor(Math.random() * entries.length)]
          if (pick) {
            const add = 1 + Math.floor(Math.random() * 3)
            setBonus((b) => ({ ...b, [pick.name]: (b[pick.name] ?? 0) + add }))
          }
          next()
        },
        2500 + Math.random() * 2500,
      )
    }
    next()
    return () => clearTimeout(timer)
  }, [live, entries])

  // Rows that changed place slide from where they were to where they are now.
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs when the order changes
  React.useLayoutEffect(() => {
    const animate = !reducedMotion()
    for (const [name, el] of items.current) {
      const top = el.offsetTop
      const before = tops.current.get(name)
      if (animate && before !== undefined && before !== top && typeof el.animate === 'function') {
        el.animate([{ transform: `translateY(${before - top}px)` }, { transform: 'none' }], {
          duration: 500,
          easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
        })
      }
      tops.current.set(name, top)
    }
  }, [order])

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
      await onJoin(value)
      setJoined(value)
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : labels.error)
    } finally {
      setPending(false)
    }
  }

  return (
    <section
      data-slot="block-waitlist-04"
      aria-labelledby={headingId}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 @md:px-6 @4xl:grid-cols-[1fr_1.1fr] @4xl:items-center @4xl:gap-16 @3xl:py-24">
        <div>
          {badge != null && (
            <Badge variant="outline" className="mb-5 gap-1.5 px-3 py-1">
              <CrownIcon aria-hidden className="text-amber-500" />
              {badge}
            </Badge>
          )}
          <h2 id={headingId} className="text-balance text-title">
            {title}
          </h2>
          {description != null && (
            <p className="mt-4 max-w-lg text-pretty text-lead text-muted-foreground">
              {description}
            </p>
          )}

          <div aria-live="polite" className="mt-8 max-w-md">
            {joined ? (
              <div
                data-slot="waitlist-you"
                className="rounded-2xl border bg-card p-5 shadow-sm duration-(--duration-slow,300ms) animate-in fade-in-0 slide-in-from-bottom-2 motion-reduce:animate-none"
              >
                <p
                  ref={result}
                  tabIndex={-1}
                  className="rounded-sm font-semibold text-2xl tracking-tight outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
                >
                  {labels.rank.replace('{rank}', String(rank))}
                </p>
                <p className="mt-1 text-muted-foreground text-sm">
                  {toGo > 0 ? labels.toGo.replace('{count}', String(toGo)) : labels.inGroup}
                </p>
                <Progress
                  aria-label={labels.line}
                  value={Math.min(invited, lineScore + 1)}
                  max={lineScore + 1}
                  className="mt-3"
                />
                <Label htmlFor={linkId} className="mt-5 mb-2">
                  {labels.referral}
                </Label>
                <div className="flex gap-2">
                  <Input
                    id={linkId}
                    readOnly
                    value={referralUrl(joined)}
                    onFocus={(e) => e.currentTarget.select()}
                    className="bg-background font-mono text-sm"
                  />
                  <CopyButton value={referralUrl(joined)} variant="outline" label={labels.copy} />
                </div>
              </div>
            ) : (
              <form noValidate onSubmit={submit} className="flex flex-col gap-2">
                <Label htmlFor={emailId} className="sr-only">
                  {labels.email}
                </Label>
                <div className="flex flex-col gap-2 @md:flex-row">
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
                    className="h-10 flex-1 bg-background"
                  />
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
        </div>

        <div className="rounded-3xl border bg-card p-4 shadow-xl ring-1 ring-foreground/5 @md:p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 px-2">
            <h3 id={boardId} className="font-semibold">
              {labels.board}
            </h3>
            <p className="text-muted-foreground text-xs">
              {labels.boardDescription.replace('{spots}', String(spots))}
            </p>
          </div>
          <ol aria-labelledby={boardId} className="relative mt-4 flex flex-col gap-1">
            {rows.map((row, i) => {
              const early = i < spots
              return (
                <li
                  key={row.you ? '\0you' : row.name}
                  ref={(el) => {
                    const key = row.you ? '\0you' : row.name
                    if (el) items.current.set(key, el)
                    else items.current.delete(key)
                  }}
                  data-you={row.you || undefined}
                  className={cn(
                    'relative flex items-center gap-3 rounded-xl px-2 py-2',
                    row.you && 'bg-primary/10 ring-1 ring-primary/40',
                    i === spots &&
                      'mt-6 before:absolute before:inset-x-2 before:-top-3.5 before:border-t-2 before:border-primary/50 before:border-dashed',
                  )}
                >
                  {i === spots && (
                    <span
                      aria-hidden
                      className="absolute -top-6 right-2 bg-card px-2 font-medium text-primary text-xs"
                    >
                      {labels.line}
                    </span>
                  )}
                  <span
                    className={cn(
                      'flex size-7 shrink-0 items-center justify-center rounded-full font-semibold text-xs tabular-nums',
                      medal[i] ?? 'bg-muted text-muted-foreground',
                    )}
                  >
                    {i + 1}
                  </span>
                  <Avatar className="size-8">
                    {row.src && <AvatarImage src={row.src} alt="" />}
                    <AvatarFallback className="text-xs">
                      {initials(row.you && joined ? joined : row.name)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-1.5 truncate font-medium text-sm">
                      {row.name}
                      {early && (
                        <>
                          <SparklesIcon aria-hidden className="size-3.5 shrink-0 text-primary" />
                          <span className="sr-only">, {labels.early}</span>
                        </>
                      )}
                    </p>
                    <div aria-hidden className="mt-1 h-1 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-primary transition-[width] duration-(--duration-slower,500ms) motion-reduce:transition-none"
                        style={{ width: `${(row.referrals / max) * 100}%` }}
                      />
                    </div>
                  </div>
                  <p className="shrink-0 text-right text-sm">
                    <Odometer value={row.referrals} duration={500} className="font-semibold" />
                    <span className="sr-only"> {labels.referrals}</span>
                  </p>
                </li>
              )
            })}
          </ol>
        </div>
      </div>
    </section>
  )
}

export { Waitlist04 }
