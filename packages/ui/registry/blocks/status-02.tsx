'use client'

import { CheckIcon, MailIcon, RssIcon, WebhookIcon } from 'lucide-react'
import * as React from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { SegmentedControl, SegmentedControlItem } from '@/components/ui/segmented-control'
import { Timeline, TimelineItem } from '@/components/ui/timeline'
import { cn } from '@/lib/utils'

export type IncidentPhase = 'investigating' | 'identified' | 'monitoring' | 'resolved'
export type IncidentImpact = 'minor' | 'major' | 'critical'
export type IncidentComponentStatus = 'operational' | 'degraded' | 'partial' | 'major'
export type IncidentSubscribeMethod = 'email' | 'rss' | 'webhook'

export interface IncidentUpdate {
  phase: IncidentPhase
  /** When, as shown, like "Dec 22, 14:02 UTC". */
  time: string
  body: React.ReactNode
}

export interface IncidentComponent {
  name: string
  status: IncidentComponentStatus
}

export interface Status02Labels {
  phases: Record<IncidentPhase, string>
  impacts: Record<IncidentImpact, string>
  statuses: Record<IncidentComponentStatus, string>
  progress: string
  updates: string
  impact: string
  affected: string
  subscribe: string
  subscribeDescription: string
  methods: Record<IncidentSubscribeMethod, string>
  email: string
  emailPlaceholder: string
  webhook: string
  webhookPlaceholder: string
  /** Beside the feed link. */
  feed: string
  submit: string
  pending: string
  invalidEmail: string
  invalidUrl: string
  /** Shown when `onSubscribe` throws without a message of its own. */
  error: string
  /** Once subscribed. */
  done: (method: IncidentSubscribeMethod, target: string) => string
}

export interface Status02Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** The incident's name. */
  title?: React.ReactNode
  impact?: IncidentImpact
  /** When it started, as shown. `null` hides it. */
  started?: React.ReactNode | null
  /** Newest first. The first one sets the phase. */
  updates?: IncidentUpdate[]
  affected?: IncidentComponent[]
  /** The RSS feed of this incident. */
  feedUrl?: string
  /** Called with the method and the address or URL. Return a promise to show the pending state; throw to show an error. */
  onSubscribe?: (subscription: {
    method: Exclude<IncidentSubscribeMethod, 'rss'>
    target: string
  }) => void | Promise<void>
  labels?: Partial<Status02Labels>
}

const defaultLabels: Status02Labels = {
  phases: {
    investigating: 'Investigating',
    identified: 'Identified',
    monitoring: 'Monitoring',
    resolved: 'Resolved',
  },
  impacts: { minor: 'Minor impact', major: 'Major impact', critical: 'Critical impact' },
  statuses: {
    operational: 'Operational',
    degraded: 'Degraded',
    partial: 'Partial outage',
    major: 'Major outage',
  },
  progress: 'Progress',
  updates: 'Updates',
  impact: 'Impact',
  affected: 'Affected components',
  subscribe: 'Get updates',
  subscribeDescription: 'Hear about every change to this incident until it is resolved.',
  methods: { email: 'Email', rss: 'RSS', webhook: 'Webhook' },
  email: 'Email address',
  emailPlaceholder: 'you@example.com',
  webhook: 'Webhook URL',
  webhookPlaceholder: 'https://example.com/hooks/status',
  feed: 'Add this feed to your reader:',
  submit: 'Subscribe',
  pending: 'Subscribing…',
  invalidEmail: 'Enter an email address like name@example.com.',
  invalidUrl: 'Enter a URL that starts with https://.',
  error: 'Something went wrong. Try again in a moment.',
  done: (method, target) =>
    method === 'email' ? `We will email ${target} on every update.` : `We will POST to ${target}.`,
}

const defaultUpdates: IncidentUpdate[] = [
  {
    phase: 'monitoring',
    time: 'Dec 22, 15:10 UTC',
    body: 'A fix is out. Deliveries are catching up and should be on time within the hour.',
  },
  {
    phase: 'identified',
    time: 'Dec 22, 14:31 UTC',
    body: 'A worker pool ran out of connections after a deploy. We are rolling it back.',
  },
  {
    phase: 'investigating',
    time: 'Dec 22, 14:02 UTC',
    body: 'Some webhooks arrive up to 20 minutes late. We are looking into it.',
  },
]

const defaultAffected: IncidentComponent[] = [
  { name: 'Webhooks', status: 'partial' },
  { name: 'Background jobs', status: 'degraded' },
  { name: 'API', status: 'operational' },
]

const PHASES: IncidentPhase[] = ['investigating', 'identified', 'monitoring', 'resolved']
const DOT: Record<IncidentComponentStatus, string> = {
  operational: 'bg-emerald-500',
  degraded: 'bg-amber-400',
  partial: 'bg-orange-500',
  major: 'bg-red-500',
}
const IMPACT: Record<IncidentImpact, string> = {
  minor: 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300',
  major: 'border-orange-500/40 bg-orange-500/10 text-orange-700 dark:text-orange-300',
  critical: 'border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-300',
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const isHttps = (value: string) => {
  try {
    return new URL(value).protocol === 'https:'
  } catch {
    return false
  }
}
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

/**
 * An incident in progress: where it stands on the way from investigating to resolved, every
 * update on a timeline, the impact and the components it touches, and a form to follow it by
 * email, RSS or webhook. The side column drops under the updates when the container is narrow.
 */
function Status02({
  title = 'Webhook deliveries delayed',
  impact = 'minor',
  started = 'Started Dec 22, 2026 at 14:02 UTC',
  updates = defaultUpdates,
  affected = defaultAffected,
  feedUrl = 'https://status.example.com/incidents/w8k2.rss',
  onSubscribe = () => wait(700),
  labels: labelsProp,
  className,
  ...props
}: Status02Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const headingId = React.useId()
  const updatesId = React.useId()
  const fieldId = React.useId()
  const errorId = React.useId()
  const phase = updates[0]?.phase ?? 'investigating'
  const reached = PHASES.indexOf(phase)
  const [method, setMethod] = React.useState<IncidentSubscribeMethod>('email')
  const [target, setTarget] = React.useState('')
  const [status, setStatus] = React.useState<'idle' | 'pending' | 'done'>('idle')
  const [error, setError] = React.useState<string | null>(null)
  const input = React.useRef<HTMLInputElement>(null)

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (status === 'pending' || method === 'rss') return
    const value = target.trim()
    const bad = method === 'email' ? !EMAIL.test(value) : !isHttps(value)
    if (bad) {
      setError(method === 'email' ? labels.invalidEmail : labels.invalidUrl)
      input.current?.focus()
      return
    }
    setError(null)
    setStatus('pending')
    try {
      await onSubscribe({ method, target: value })
      setStatus('done')
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : labels.error)
      setStatus('idle')
    }
  }

  return (
    <section
      data-slot="block-status-02"
      aria-labelledby={headingId}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto grid max-w-6xl gap-10 px-6 py-12 @4xl:grid-cols-[minmax(0,1fr)_20rem] @3xl:py-16">
        <div className="flex min-w-0 flex-col gap-8">
          <header className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline" className={IMPACT[impact]}>
                {labels.impacts[impact]}
              </Badge>
              <Badge variant="secondary">{labels.phases[phase]}</Badge>
            </div>
            <h2 id={headingId} className="text-balance text-title">
              {title}
            </h2>
            {started && <p className="text-muted-foreground">{started}</p>}
          </header>

          <ol aria-label={labels.progress} className="grid grid-cols-4 gap-2">
            {PHASES.map((step, i) => (
              <li
                key={step}
                aria-current={i === reached ? 'step' : undefined}
                className="flex min-w-0 flex-col gap-2"
              >
                <span
                  aria-hidden
                  className={cn(
                    'h-1.5 rounded-full',
                    i <= reached
                      ? phase === 'resolved'
                        ? 'bg-emerald-500'
                        : 'bg-primary'
                      : 'bg-muted',
                  )}
                />
                <span
                  className={cn(
                    'flex items-center gap-1 truncate text-xs @md:text-sm',
                    i === reached ? 'font-medium' : 'text-muted-foreground',
                  )}
                >
                  {i < reached && <CheckIcon aria-hidden className="size-3.5 shrink-0" />}
                  {labels.phases[step]}
                </span>
              </li>
            ))}
          </ol>

          <section aria-labelledby={updatesId}>
            <h3 id={updatesId} className="sr-only">
              {labels.updates}
            </h3>
            <Timeline>
              {updates.map((update) => (
                <TimelineItem
                  key={`${update.time}${update.phase}`}
                  date={update.time}
                  title={labels.phases[update.phase]}
                  className="pb-8"
                >
                  <p className="text-pretty">{update.body}</p>
                </TimelineItem>
              ))}
            </Timeline>
          </section>
        </div>

        <aside className="flex flex-col gap-6">
          <div className="rounded-xl border p-5">
            <h3 className="font-semibold">{labels.affected}</h3>
            <ul className="mt-3 flex flex-col gap-2 text-sm">
              {affected.map((component) => (
                <li key={component.name} className="flex items-center justify-between gap-3">
                  <span>{component.name}</span>
                  <span className="flex items-center gap-2 text-muted-foreground">
                    <span
                      aria-hidden
                      className={cn('size-2 rounded-full', DOT[component.status])}
                    />
                    {labels.statuses[component.status]}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border p-5">
            <h3 className="font-semibold">{labels.subscribe}</h3>
            <p className="mt-1 text-muted-foreground text-sm">{labels.subscribeDescription}</p>
            <SegmentedControl
              aria-label={labels.subscribe}
              value={method}
              onValueChange={(next) => {
                setMethod(next as IncidentSubscribeMethod)
                setTarget('')
                setError(null)
                setStatus('idle')
              }}
              fullWidth
              size="sm"
              className="mt-4"
            >
              <SegmentedControlItem value="email">
                <MailIcon aria-hidden />
                {labels.methods.email}
              </SegmentedControlItem>
              <SegmentedControlItem value="rss">
                <RssIcon aria-hidden />
                {labels.methods.rss}
              </SegmentedControlItem>
              <SegmentedControlItem value="webhook">
                <WebhookIcon aria-hidden />
                {labels.methods.webhook}
              </SegmentedControlItem>
            </SegmentedControl>

            {method === 'rss' ? (
              <p className="mt-4 text-sm">
                {labels.feed}{' '}
                <a href={feedUrl} className="break-all font-medium underline underline-offset-4">
                  {feedUrl}
                </a>
              </p>
            ) : status === 'done' ? null : (
              <form noValidate onSubmit={submit} className="mt-4 flex flex-col gap-2">
                <Label htmlFor={fieldId}>
                  {method === 'email' ? labels.email : labels.webhook}
                </Label>
                <Input
                  ref={input}
                  id={fieldId}
                  type={method === 'email' ? 'email' : 'url'}
                  autoComplete={method === 'email' ? 'email' : 'url'}
                  placeholder={
                    method === 'email' ? labels.emailPlaceholder : labels.webhookPlaceholder
                  }
                  value={target}
                  onChange={(e) => setTarget(e.target.value)}
                  aria-invalid={error ? true : undefined}
                  aria-describedby={error ? errorId : undefined}
                />
                {error && (
                  <p id={errorId} className="text-destructive text-sm">
                    {error}
                  </p>
                )}
                <Button type="submit" disabled={status === 'pending'} className="mt-1">
                  {status === 'pending' ? labels.pending : labels.submit}
                </Button>
              </form>
            )}
            <p role="status" className="text-sm empty:hidden">
              {status === 'done' && method !== 'rss' && (
                <span className="mt-4 flex items-start gap-2">
                  <CheckIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                  {labels.done(method, target.trim())}
                </span>
              )}
            </p>
          </div>
        </aside>
      </div>
    </section>
  )
}

export { Status02 }
