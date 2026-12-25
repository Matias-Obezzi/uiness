'use client'

import { CheckIcon, InboxIcon, MailIcon, PencilIcon } from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { ChipGroup, ChipGroupItem } from '@/components/ui/chip-group'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { SegmentedControl, SegmentedControlItem } from '@/components/ui/segmented-control'
import { cn } from '@/lib/utils'

export interface NewsletterTopic {
  value: string
  label: string
  /** One line shown under the topic in the digest preview. */
  teaser?: string
}

export interface NewsletterFrequency {
  value: string
  /** Shown on the segment, like `Weekly`. */
  label: string
  /** How many emails a month it means, for the estimate under the preview. */
  perMonth: number
}

export interface NewsletterPreferences {
  email: string
  topics: string[]
  frequency: string
}

export interface Newsletter03Labels {
  email: string
  placeholder: string
  topics: string
  frequency: string
  submit: string
  pending: string
  /** Shown for an empty field or an address that does not look like one. */
  invalid: string
  /** Shown when the form is sent with no topic picked. */
  noTopics: string
  /** Shown when `onSubscribe` throws without a message of its own. */
  error: string
  successTitle: string
  /** Under the title once subscribed. */
  successDescription: (frequency: string, topics: string[]) => string
  /** Goes back to the form with the choices kept. */
  edit: string
  preview: string
  from: string
  to: string
  /** In the preview before an address is typed. */
  you: string
  /** The preview's subject line. */
  subject: (frequency: string) => string
  /** The preview when no topic is picked. */
  empty: string
  estimate: (emails: number, minutes: number) => string
  /** The stamp on the preview once subscribed. */
  stamp: string
}

export interface Newsletter03Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** An optional small line above the heading. Off unless you pass one. */
  eyebrow?: React.ReactNode | null
  title?: React.ReactNode
  description?: React.ReactNode | null
  /** The chips to pick from. */
  topics?: NewsletterTopic[]
  /** The segments of the frequency control. */
  frequencies?: NewsletterFrequency[]
  /** Topics picked at first. */
  defaultTopics?: string[]
  /** The frequency picked at first. Default the second one. */
  defaultFrequency?: string
  /** The sender shown on the preview. */
  sender?: string
  /** Called with the address and choices. Return a promise to show the pending state; throw to show an error. */
  onSubscribe?: (preferences: NewsletterPreferences) => void | Promise<void>
  labels?: Partial<Newsletter03Labels>
}

const defaultTopics: NewsletterTopic[] = [
  { value: 'design', label: 'Design', teaser: 'Interfaces we keep coming back to.' },
  { value: 'engineering', label: 'Engineering', teaser: 'How the fast teams ship.' },
  { value: 'ai', label: 'AI', teaser: 'What changed this week, minus the hype.' },
  { value: 'product', label: 'Product', teaser: 'Decisions, tradeoffs and launches.' },
  { value: 'career', label: 'Career', teaser: 'Growing without burning out.' },
  { value: 'tools', label: 'Tools', teaser: 'Small apps that save an hour.' },
]

const defaultFrequencies: NewsletterFrequency[] = [
  { value: 'daily', label: 'Daily', perMonth: 22 },
  { value: 'weekly', label: 'Weekly', perMonth: 4 },
  { value: 'monthly', label: 'Monthly', perMonth: 1 },
]

const defaultLabels: Newsletter03Labels = {
  email: 'Email address',
  placeholder: 'you@example.com',
  topics: 'What should we send you?',
  frequency: 'How often?',
  submit: 'Subscribe',
  pending: 'Subscribing…',
  invalid: 'Enter an email address like name@example.com.',
  noTopics: 'Pick at least one topic.',
  error: 'Something went wrong. Try again in a moment.',
  successTitle: 'You’re subscribed',
  successDescription: (frequency, topics) =>
    `A ${frequency.toLowerCase()} digest on ${topics.join(', ')}. Check your inbox to confirm.`,
  edit: 'Change preferences',
  preview: 'Your digest',
  from: 'From',
  to: 'To',
  you: 'you',
  subject: (frequency) => `Your ${frequency.toLowerCase()} digest`,
  empty: 'Pick a topic to see your digest take shape.',
  estimate: (emails, minutes) =>
    `About ${emails} ${emails === 1 ? 'email' : 'emails'} a month, ${minutes} min each`,
  stamp: 'Subscribed',
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

/**
 * A signup that lets readers choose what they get: topic chips and a frequency, beside a live
 * preview of the digest those choices make, with an estimate of how much mail it means.
 * Subscribing stamps the preview and keeps the choices one click away.
 */
function Newsletter03({
  eyebrow,
  title = 'Only the parts you care about',
  description = 'Pick your topics and how often. Change it any time from the footer of any email.',
  topics = defaultTopics,
  frequencies = defaultFrequencies,
  defaultTopics: initialTopics = ['design', 'engineering'],
  defaultFrequency,
  sender = 'Acme Digest',
  onSubscribe = () => wait(700),
  labels: labelsProp,
  className,
  ...props
}: Newsletter03Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const headingId = React.useId()
  const emailId = React.useId()
  const emailErrorId = React.useId()
  const topicsId = React.useId()
  const topicsErrorId = React.useId()
  const frequencyId = React.useId()
  const [email, setEmail] = React.useState('')
  const [picked, setPicked] = React.useState(initialTopics)
  const [frequency, setFrequency] = React.useState(
    defaultFrequency ?? frequencies[1]?.value ?? frequencies[0]?.value ?? '',
  )
  const [status, setStatus] = React.useState<'idle' | 'pending' | 'done'>('idle')
  const [emailError, setEmailError] = React.useState<string | null>(null)
  const [topicsError, setTopicsError] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const input = React.useRef<HTMLInputElement>(null)
  const chips = React.useRef<HTMLDivElement>(null)
  const edit = React.useRef<HTMLButtonElement>(null)
  const editing = React.useRef(false)

  // Picked chips in the order they are offered, not the order they were clicked.
  const chosen = topics.filter((t) => picked.includes(t.value))
  const plan = frequencies.find((f) => f.value === frequency) ?? frequencies[0]
  const frequencyLabel = plan?.label ?? ''
  const done = status === 'done'

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (status === 'pending') return
    const value = email.trim()
    const badEmail = !EMAIL.test(value)
    const noTopics = chosen.length === 0
    setEmailError(badEmail ? labels.invalid : null)
    setTopicsError(noTopics)
    setError(null)
    if (badEmail) input.current?.focus()
    else if (noTopics) chips.current?.querySelector<HTMLElement>('button')?.focus()
    if (badEmail || noTopics) return
    setStatus('pending')
    try {
      await onSubscribe({ email: value, topics: chosen.map((t) => t.value), frequency })
      setStatus('done')
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : labels.error)
      setStatus('idle')
    }
  }

  React.useEffect(() => {
    if (done) edit.current?.focus()
    else if (editing.current) {
      editing.current = false
      input.current?.focus()
    }
  }, [done])

  return (
    <section
      data-slot="block-newsletter-03"
      aria-labelledby={headingId}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto grid max-w-6xl items-start gap-10 px-6 py-16 @3xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] @3xl:gap-14 @3xl:py-24">
        <div>
          {eyebrow != null && (
            <p className="mb-3 text-eyebrow text-muted-foreground uppercase">{eyebrow}</p>
          )}
          <h2 id={headingId} className="text-balance text-title">
            {title}
          </h2>
          {description != null && (
            <p className="mt-4 text-pretty text-lead text-muted-foreground">{description}</p>
          )}

          <div aria-live="polite" className="mt-8">
            {done ? (
              <div className="flex items-start gap-3 rounded-2xl border bg-muted/40 p-4 duration-(--duration-slow,300ms) animate-in fade-in-0 zoom-in-95 motion-reduce:animate-none">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                  <CheckIcon aria-hidden className="size-4" />
                </span>
                <div className="min-w-0 text-sm">
                  <p className="font-medium">{labels.successTitle}</p>
                  <p className="mt-0.5 text-muted-foreground">
                    {labels.successDescription(
                      frequencyLabel,
                      chosen.map((t) => t.label),
                    )}
                  </p>
                  <Button
                    ref={edit}
                    type="button"
                    variant="outline"
                    size="sm"
                    className="mt-3"
                    onClick={() => {
                      editing.current = true
                      setStatus('idle')
                    }}
                  >
                    <PencilIcon aria-hidden />
                    {labels.edit}
                  </Button>
                </div>
              </div>
            ) : (
              <form noValidate onSubmit={submit} className="flex flex-col gap-6">
                <fieldset className="flex flex-col gap-3">
                  <legend id={topicsId} className="mb-3 font-medium text-sm">
                    {labels.topics}
                  </legend>
                  <ChipGroup
                    ref={chips}
                    type="multiple"
                    value={picked}
                    onValueChange={(next) => {
                      setPicked(next)
                      if (next.length) setTopicsError(false)
                    }}
                    aria-labelledby={topicsId}
                    aria-describedby={topicsError ? topicsErrorId : undefined}
                  >
                    {topics.map((topic) => (
                      <ChipGroupItem key={topic.value} value={topic.value}>
                        {topic.label}
                      </ChipGroupItem>
                    ))}
                  </ChipGroup>
                  {topicsError && (
                    <p id={topicsErrorId} role="alert" className="text-destructive text-sm">
                      {labels.noTopics}
                    </p>
                  )}
                </fieldset>

                <div className="flex flex-col gap-3">
                  <p id={frequencyId} className="font-medium text-sm">
                    {labels.frequency}
                  </p>
                  <SegmentedControl
                    aria-labelledby={frequencyId}
                    value={frequency}
                    onValueChange={setFrequency}
                  >
                    {frequencies.map((f) => (
                      <SegmentedControlItem key={f.value} value={f.value}>
                        {f.label}
                      </SegmentedControlItem>
                    ))}
                  </SegmentedControl>
                </div>

                <div className="flex flex-col gap-2">
                  <Label htmlFor={emailId}>{labels.email}</Label>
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
                          if (emailError) setEmailError(null)
                        }}
                        placeholder={labels.placeholder}
                        aria-invalid={emailError ? true : undefined}
                        aria-describedby={emailError ? emailErrorId : undefined}
                        className="h-10 bg-background pl-9"
                      />
                    </div>
                    <Button type="submit" size="lg" loading={status === 'pending'}>
                      {status === 'pending' ? labels.pending : labels.submit}
                    </Button>
                  </div>
                  {emailError && (
                    <p id={emailErrorId} role="alert" className="text-destructive text-sm">
                      {emailError}
                    </p>
                  )}
                  {error && (
                    <p role="alert" className="text-destructive text-sm">
                      {error}
                    </p>
                  )}
                </div>
              </form>
            )}
          </div>
        </div>

        <DigestPreview
          sender={sender}
          to={EMAIL.test(email.trim()) ? email.trim() : labels.you}
          frequency={frequencyLabel}
          perMonth={plan?.perMonth ?? 0}
          topics={chosen}
          done={done}
          labels={labels}
        />
      </div>
    </section>
  )
}

function DigestPreview({
  sender,
  to,
  frequency,
  perMonth,
  topics,
  done,
  labels,
}: {
  sender: string
  to: string
  frequency: string
  perMonth: number
  topics: NewsletterTopic[]
  done: boolean
  labels: Newsletter03Labels
}) {
  return (
    <figure
      data-slot="newsletter-digest-preview"
      aria-label={labels.preview}
      className="relative rounded-2xl border bg-card p-1 shadow-lg"
    >
      <div className="flex items-center gap-1.5 px-3 py-2" aria-hidden>
        <span className="size-2.5 rounded-full bg-muted-foreground/25" />
        <span className="size-2.5 rounded-full bg-muted-foreground/25" />
        <span className="size-2.5 rounded-full bg-muted-foreground/25" />
        <span className="ml-2 text-caption text-muted-foreground">{labels.preview}</span>
      </div>
      <div className="rounded-xl border bg-background p-5">
        <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 text-sm">
          <dt className="text-muted-foreground">{labels.from}</dt>
          <dd className="truncate font-medium">{sender}</dd>
          <dt className="text-muted-foreground">{labels.to}</dt>
          <dd className="truncate">{to}</dd>
        </dl>
        <p className="mt-4 border-t pt-4 font-semibold text-lg tracking-tight">
          {labels.subject(frequency)}
        </p>
        {topics.length === 0 ? (
          <p className="mt-4 flex items-center gap-2 rounded-lg border border-dashed p-4 text-muted-foreground text-sm">
            <InboxIcon aria-hidden className="size-4 shrink-0" />
            {labels.empty}
          </p>
        ) : (
          <ul className="mt-4 flex flex-col gap-3">
            {topics.map((topic) => (
              <li
                key={topic.value}
                className="rounded-lg bg-muted/50 p-3 duration-(--duration-slow,300ms) ease-(--easing-emphasized,ease-out) animate-in fade-in-0 slide-in-from-bottom-2 motion-reduce:animate-none"
              >
                <p className="font-medium text-sm">{topic.label}</p>
                {topic.teaser && (
                  <p className="mt-0.5 text-muted-foreground text-sm">{topic.teaser}</p>
                )}
                <div aria-hidden className="mt-2 flex flex-col gap-1.5">
                  <span className="h-1.5 w-full rounded-full bg-muted" />
                  <span className="h-1.5 w-3/5 rounded-full bg-muted" />
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
      <figcaption className="px-3 py-2.5 text-caption text-muted-foreground">
        {labels.estimate(perMonth, 2 + topics.length * 2)}
      </figcaption>
      {done && (
        <span
          data-slot="newsletter-stamp"
          className="absolute top-14 right-4 -rotate-12 rounded-md border-2 border-primary bg-background px-2.5 py-1 font-bold text-primary text-sm uppercase tracking-widest duration-(--duration-slow,300ms) ease-(--easing-emphasized,ease-out) animate-in fade-in-0 zoom-in-150 motion-reduce:animate-none"
        >
          {labels.stamp}
        </span>
      )}
    </figure>
  )
}

export { Newsletter03 }
