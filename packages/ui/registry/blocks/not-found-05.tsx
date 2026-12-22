'use client'

import {
  ArrowLeftIcon,
  ArrowUpRightIcon,
  PauseIcon,
  PlayIcon,
  RotateCwIcon,
  SearchIcon,
} from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

export type NotFound05Status = 'up' | 'degraded' | 'down'

export interface NotFound05Service {
  name: string
  status: NotFound05Status
}

export interface NotFound05Labels {
  systems: string
  retryNow: string
  retrying: string
  pause: string
  resume: string
  countdown: (seconds: number) => string
  paused: string
  states: Record<NotFound05Status, string>
  search: string
  searchPlaceholder: string
  submit: string
}

export interface NotFound05Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** The big figure. Default `500`; `503` reads as maintenance. */
  code?: string
  title?: React.ReactNode
  description?: React.ReactNode
  /** Each part of the product and how it is doing right now. */
  services?: NotFound05Service[]
  /** The latest word on the incident, under the services. */
  note?: React.ReactNode
  /** Link to the full status page. `null` hides it. */
  statusPage?: { label: string; href: string } | null
  /** Seconds before it tries again on its own. `0` waits for the button. Default 30. */
  retryIn?: number
  /** How to try again. A promise keeps the button busy until it settles. Default: reload the page. */
  onRetry?: () => unknown
  /** Where search goes: the query is sent as `q`. `null` hides the search. */
  searchAction?: string | null
  /** Called with the query instead of navigating, for a search in the page. */
  onSearch?: (query: string) => void
  home?: { label: string; href: string } | null
  labels?: Partial<NotFound05Labels>
}

const defaultLabels: NotFound05Labels = {
  systems: 'System status',
  retryNow: 'Try again now',
  retrying: 'Trying again…',
  pause: 'Pause',
  resume: 'Resume',
  countdown: (seconds: number) => `Trying again in ${seconds}s`,
  paused: 'Paused',
  states: { up: 'Operational', degraded: 'Degraded', down: 'Down' },
  search: 'Search the site',
  searchPlaceholder: 'Search while we fix it',
  submit: 'Search',
}

const defaultServices: NotFound05Service[] = [
  { name: 'Website', status: 'up' },
  { name: 'API', status: 'down' },
  { name: 'Dashboard', status: 'degraded' },
  { name: 'Payments', status: 'up' },
]

const dot: Record<NotFound05Status, string> = {
  up: 'bg-emerald-500',
  degraded: 'bg-amber-500',
  down: 'bg-destructive',
}

const RING = 2 * Math.PI * 22

/**
 * When the fault is ours: what broke, how each part of the product is doing, and a countdown
 * that tries again on its own. The countdown can be paused (an automatic reload is a time
 * limit) or skipped with the button, and a search and the way home stay one click away.
 */
function NotFound05({
  code = '500',
  title = 'Something broke on our side',
  description = 'It is not you. We are on it, and this page will try again on its own.',
  services = defaultServices,
  note = 'Investigating raised error rates on the API. Next update in 15 minutes.',
  statusPage = { label: 'Status page', href: '#' },
  retryIn = 30,
  onRetry = () => window.location.reload(),
  searchAction = '/search',
  onSearch,
  home = { label: 'Back to home', href: '/' },
  labels: labelsProp,
  className,
  ...props
}: NotFound05Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const [left, setLeft] = React.useState(retryIn)
  const [paused, setPaused] = React.useState(false)
  const [busy, setBusy] = React.useState(false)
  const leftRef = React.useRef(retryIn)
  const retryRef = React.useRef(onRetry)
  React.useLayoutEffect(() => {
    retryRef.current = onRetry
  })

  const retry = React.useCallback(() => {
    setBusy(true)
    Promise.resolve()
      .then(() => retryRef.current())
      .catch(() => {})
      .finally(() => {
        leftRef.current = retryIn
        setLeft(retryIn)
        setBusy(false)
      })
  }, [retryIn])

  React.useEffect(() => {
    if (!retryIn || paused || busy) return
    const timer = window.setInterval(() => {
      leftRef.current -= 1
      if (leftRef.current <= 0) retry()
      else setLeft(leftRef.current)
    }, 1000)
    return () => window.clearInterval(timer)
  }, [retryIn, paused, busy, retry])

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    if (!onSearch) return
    e.preventDefault()
    const query = new FormData(e.currentTarget).get('q')
    onSearch(typeof query === 'string' ? query.trim() : '')
  }

  return (
    <section
      data-slot="block-not-found-05"
      aria-labelledby={`${id}-title`}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto grid max-w-5xl gap-10 px-6 py-16 @3xl:grid-cols-[1.2fr_1fr] @3xl:items-center @3xl:gap-16 @3xl:py-24">
        <div className="flex flex-col items-start">
          <p
            aria-hidden="true"
            className="font-bold font-mono text-[clamp(3.5rem,14cqi,6rem)] text-destructive leading-none tracking-tighter"
          >
            {code}
          </p>
          <h1 id={`${id}-title`} className="mt-4 text-balance text-title">
            <span className="sr-only">{code}. </span>
            {title}
          </h1>
          {description && (
            <p className="mt-4 text-pretty text-lead text-muted-foreground">{description}</p>
          )}

          <div className="mt-8 flex flex-wrap items-center gap-4">
            {retryIn > 0 && (
              <div className="flex items-center gap-3">
                <span aria-hidden="true" className="relative grid size-12 place-items-center">
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 48 48"
                    className="absolute inset-0 size-full -rotate-90"
                  >
                    <circle
                      cx="24"
                      cy="24"
                      r="22"
                      fill="none"
                      strokeWidth="3"
                      className="stroke-muted"
                    />
                    <circle
                      cx="24"
                      cy="24"
                      r="22"
                      fill="none"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeDasharray={RING}
                      strokeDashoffset={RING * (1 - left / retryIn)}
                      className="stroke-primary transition-[stroke-dashoffset] duration-1000 ease-linear motion-reduce:transition-none"
                    />
                  </svg>
                  <span className="font-medium font-mono text-sm tabular-nums">{left}</span>
                </span>
                <p className="text-muted-foreground text-sm">
                  {busy ? labels.retrying : paused ? labels.paused : labels.countdown(left)}
                </p>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={paused ? labels.resume : labels.pause}
                  disabled={busy}
                  onClick={() => setPaused((p) => !p)}
                >
                  {paused ? <PlayIcon /> : <PauseIcon />}
                </Button>
              </div>
            )}
            <Button onClick={retry} disabled={busy}>
              <RotateCwIcon className={cn(busy && 'animate-spin motion-reduce:animate-none')} />
              {busy ? labels.retrying : labels.retryNow}
            </Button>
          </div>
          {/* Said once when a retry starts, not every second. */}
          <p aria-live="polite" className="sr-only">
            {busy ? labels.retrying : ''}
          </p>

          {searchAction !== null && (
            <search className="mt-8 w-full max-w-md">
              <form action={searchAction} method="get" onSubmit={submit} className="flex gap-2">
                <label htmlFor={`${id}-q`} className="sr-only">
                  {labels.search}
                </label>
                <div className="relative flex-1">
                  <SearchIcon
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                  />
                  <Input
                    id={`${id}-q`}
                    name="q"
                    type="search"
                    placeholder={labels.searchPlaceholder}
                    className="pl-9"
                  />
                </div>
                <Button type="submit" variant="outline">
                  {labels.submit}
                </Button>
              </form>
            </search>
          )}

          {home && (
            <Button asChild variant="ghost" className="mt-6 -ml-3">
              <a href={home.href}>
                <ArrowLeftIcon />
                {home.label}
              </a>
            </Button>
          )}
        </div>

        <div className="rounded-2xl border bg-card p-5 shadow-sm">
          <h2 id={`${id}-systems`} className="text-eyebrow text-muted-foreground uppercase">
            {labels.systems}
          </h2>
          <ul aria-labelledby={`${id}-systems`} className="mt-3 divide-y">
            {services.map((service) => (
              <li key={service.name} className="flex items-center justify-between gap-4 py-3">
                <span className="font-medium">{service.name}</span>
                <span className="flex items-center gap-2 text-muted-foreground text-sm">
                  <span className="relative flex size-2.5" aria-hidden="true">
                    {service.status !== 'up' && (
                      <span
                        className={cn(
                          'absolute inset-0 animate-ping rounded-full opacity-60 motion-reduce:animate-none',
                          dot[service.status],
                        )}
                      />
                    )}
                    <span className={cn('relative size-2.5 rounded-full', dot[service.status])} />
                  </span>
                  {labels.states[service.status]}
                </span>
              </li>
            ))}
          </ul>
          {note && (
            <p className="mt-3 rounded-lg bg-muted px-4 py-3 text-pretty text-muted-foreground text-sm">
              {note}
            </p>
          )}
          {statusPage && (
            <a
              href={statusPage.href}
              className="mt-4 inline-flex items-center gap-1 rounded-sm font-medium text-sm underline-offset-4 outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              {statusPage.label}
              <ArrowUpRightIcon aria-hidden="true" className="size-4" />
            </a>
          )}
        </div>
      </div>
    </section>
  )
}

export { NotFound05 }
