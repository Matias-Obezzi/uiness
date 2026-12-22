'use client'

import { ArrowUpRightIcon, MailCheckIcon } from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { TiltCard, TiltCardItem } from '@/components/ui/tilt-card'
import { cn } from '@/lib/utils'

export interface MagazineIssue {
  /** The issue number, shown as `No. 42`. */
  number: number
  title: string
  /** Shown in the archive and on the cover, like `Oct 2026`. */
  date?: string
  /** Like `14 min read`. */
  readTime?: string
  /** The cover image. Its text sits on a dark gradient, so any photo reads. */
  cover?: string
}

export interface Newsletter04Labels {
  email: string
  placeholder: string
  submit: string
  pending: string
  /** Shown for an empty field or an address that does not look like one. */
  invalid: string
  /** Shown when `onSubscribe` throws without a message of its own. */
  error: string
  /** `{email}` is replaced with the address. */
  success: string
  latest: string
  archive: string
  issue: string
}

export interface Newsletter04Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** The masthead, set large across the top. */
  name?: React.ReactNode
  /** The line under the masthead, like the season and cadence. `null` hides it. */
  tagline?: React.ReactNode | null
  title?: React.ReactNode
  description?: React.ReactNode | null
  /** Issues, newest first. The first is on the cover; the rest make the archive. */
  issues?: MagazineIssue[]
  /** Called with the address. Return a promise to show the pending state; throw to show an error. */
  onSubscribe?: (email: string) => void | Promise<void>
  /** Called when an issue is picked from the archive, after its cover comes up. */
  onSelectIssue?: (issue: MagazineIssue) => void
  labels?: Partial<Newsletter04Labels>
}

const defaultIssues: MagazineIssue[] = [
  {
    number: 42,
    title: 'The city after dark',
    date: 'Oct 2026',
    readTime: '14 min read',
    cover: '/img/gallery-1.png',
  },
  {
    number: 41,
    title: 'Slow software',
    date: 'Sep 2026',
    readTime: '11 min read',
    cover: '/img/gallery-2.png',
  },
  {
    number: 40,
    title: 'What we kept from the office',
    date: 'Aug 2026',
    readTime: '9 min read',
    cover: '/img/gallery-3.png',
  },
  {
    number: 39,
    title: 'A field guide to good meetings',
    date: 'Jul 2026',
    readTime: '12 min read',
    cover: '/img/gallery-4.png',
  },
  {
    number: 38,
    title: 'Notes from the long weekend',
    date: 'Jun 2026',
    readTime: '8 min read',
    cover: '/img/gallery-5.png',
  },
]

const defaultLabels: Newsletter04Labels = {
  email: 'Email address',
  placeholder: 'you@example.com',
  submit: 'Get the next issue',
  pending: 'Subscribing…',
  invalid: 'Enter an email address like name@example.com.',
  error: 'Something went wrong. Try again in a moment.',
  success: 'Subscribed. The next issue goes to {email}.',
  latest: 'Latest issue',
  archive: 'Archive',
  issue: 'No.',
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

/**
 * A newsletter set like a magazine: a masthead across the top, the current cover tilting
 * towards the pointer, and the archive beside it. Picking a past issue brings its cover up;
 * the signup sits right under the lede.
 */
function Newsletter04({
  name = 'The Long Read',
  tagline = 'A monthly magazine on work, cities and the tools in between',
  title = 'One long story a month, worth the whole coffee',
  description = 'Reported essays, delivered on the first Sunday. Free, ad-free and archived forever.',
  issues = defaultIssues,
  onSubscribe = () => wait(700),
  onSelectIssue,
  labels: labelsProp,
  className,
  ...props
}: Newsletter04Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const headingId = React.useId()
  const emailId = React.useId()
  const errorId = React.useId()
  const [selected, setSelected] = React.useState(issues[0]?.number)
  const [email, setEmail] = React.useState('')
  const [status, setStatus] = React.useState<'idle' | 'pending' | 'done'>('idle')
  const [error, setError] = React.useState<string | null>(null)
  const [subscriber, setSubscriber] = React.useState('')
  const input = React.useRef<HTMLInputElement>(null)

  const cover = issues.find((i) => i.number === selected) ?? issues[0]

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (status === 'pending') return
    const value = email.trim()
    if (!EMAIL.test(value)) {
      setError(labels.invalid)
      input.current?.focus()
      return
    }
    setError(null)
    setStatus('pending')
    try {
      await onSubscribe(value)
      setSubscriber(value)
      setStatus('done')
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : labels.error)
      setStatus('idle')
    }
  }

  return (
    <section
      data-slot="block-newsletter-04"
      aria-labelledby={headingId}
      className={cn('@container w-full overflow-hidden', className)}
      {...props}
    >
      <div className="mx-auto max-w-6xl px-6 py-16 @3xl:py-24">
        <header className="border-foreground border-y-2 py-4 text-center">
          <p className="font-serif font-bold text-5xl uppercase leading-none tracking-tight @xl:text-7xl @5xl:text-8xl">
            {name}
          </p>
          {tagline != null && (
            <p className="mt-3 text-caption text-muted-foreground uppercase tracking-widest">
              {tagline}
            </p>
          )}
        </header>

        <div className="mt-12 grid items-start gap-12 @3xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] @3xl:gap-16">
          {cover && (
            <div className="mx-auto w-full max-w-sm">
              <TiltCard
                max={8}
                className="aspect-[3/4] overflow-hidden border-0 bg-muted shadow-2xl"
              >
                <Cover key={cover.number} issue={cover} labels={labels} name={name} />
              </TiltCard>
            </div>
          )}

          <div className="min-w-0">
            <p className="text-eyebrow text-muted-foreground uppercase">{labels.latest}</p>
            <h2 id={headingId} className="mt-3 text-balance font-serif text-title">
              {title}
            </h2>
            {description != null && (
              <p className="mt-4 text-pretty text-lead text-muted-foreground">{description}</p>
            )}

            <div aria-live="polite" className="mt-8 max-w-lg">
              {status === 'done' ? (
                <p className="flex items-start gap-3 rounded-xl border bg-muted/40 p-4 text-sm duration-(--duration-slow,300ms) animate-in fade-in-0 zoom-in-95 motion-reduce:animate-none">
                  <MailCheckIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />
                  <span className="break-words">
                    {labels.success.replace('{email}', subscriber)}
                  </span>
                </p>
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
                    <Button type="submit" size="lg" loading={status === 'pending'}>
                      {status === 'pending' ? labels.pending : labels.submit}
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

            {issues.length > 1 && (
              <div className="mt-12">
                <h3 className="border-b pb-2 font-medium text-muted-foreground text-sm uppercase tracking-widest">
                  {labels.archive}
                </h3>
                <ul>
                  {issues.map((issue) => {
                    const active = issue.number === cover?.number
                    return (
                      <li key={issue.number} className="border-b">
                        <button
                          type="button"
                          aria-pressed={active}
                          onClick={() => {
                            setSelected(issue.number)
                            onSelectIssue?.(issue)
                          }}
                          className={cn(
                            'group/issue grid w-full grid-cols-[3.5rem_minmax(0,1fr)_auto] items-baseline gap-3 py-3 text-left outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50 pointer-coarse:min-h-11',
                            active
                              ? 'text-foreground'
                              : 'text-muted-foreground hover:text-foreground',
                          )}
                        >
                          <span className="font-mono text-xs">
                            {labels.issue} {issue.number}
                          </span>
                          <span className="min-w-0">
                            <span
                              className={cn(
                                'font-serif text-lg underline-offset-4 group-hover/issue:underline',
                                active && 'font-semibold',
                              )}
                            >
                              {issue.title}
                            </span>
                            {issue.readTime && (
                              <span className="ml-2 text-caption text-muted-foreground">
                                {issue.readTime}
                              </span>
                            )}
                          </span>
                          <span className="flex items-center gap-1 text-caption">
                            {issue.date}
                            <ArrowUpRightIcon
                              aria-hidden
                              className={cn(
                                'size-3.5 transition-[opacity,translate] duration-(--duration-fast,150ms) motion-reduce:transition-none',
                                active
                                  ? 'opacity-100'
                                  : 'opacity-0 group-hover/issue:translate-x-0.5 group-hover/issue:opacity-100',
                              )}
                            />
                          </span>
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

function Cover({
  issue,
  labels,
  name,
}: {
  issue: MagazineIssue
  labels: Newsletter04Labels
  name: React.ReactNode
}) {
  // Keyed by issue where it is used, so a new cover fades in instead of swapping in place.
  return (
    <div
      data-slot="newsletter-cover"
      className="absolute inset-0 rounded-[inherit] bg-linear-to-br from-primary to-primary/60 duration-(--duration-slow,300ms) animate-in fade-in-0 motion-reduce:animate-none [transform-style:preserve-3d]"
    >
      {issue.cover && (
        <img
          src={issue.cover}
          alt=""
          className="absolute inset-0 size-full rounded-[inherit] object-cover"
        />
      )}
      <div
        aria-hidden
        className="absolute inset-0 rounded-[inherit] bg-linear-to-b from-black/60 via-black/10 to-black/80"
      />
      <div className="absolute inset-0 flex flex-col justify-between p-6 text-white [transform-style:preserve-3d]">
        <TiltCardItem depth={30} className="flex items-baseline justify-between gap-3">
          <span className="truncate font-bold font-serif text-xl uppercase tracking-tight">
            {name}
          </span>
          <span className="shrink-0 font-mono text-xs">
            {labels.issue} {issue.number}
          </span>
        </TiltCardItem>
        <TiltCardItem depth={50}>
          {issue.date && (
            <p className="text-xs uppercase tracking-widest opacity-80">{issue.date}</p>
          )}
          <p className="mt-2 text-balance font-bold font-serif text-3xl leading-tight">
            {issue.title}
          </p>
        </TiltCardItem>
      </div>
    </div>
  )
}

export { Newsletter04 }
