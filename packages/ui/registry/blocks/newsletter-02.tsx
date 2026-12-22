'use client'

import { ArrowRightIcon, MailIcon } from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'

export interface Newsletter02Labels {
  email: string
  placeholder: string
  submit: string
  pending: string
  /** Shown for an empty field or an address that does not look like one. */
  invalid: string
  /** Shown when `onSubscribe` throws without a message of its own. */
  error: string
  /** Inside the pill once subscribed. */
  success: string
  /** Under the pill once subscribed. `{email}` is replaced with the address. */
  sentTo: string
  /** Resets the form after subscribing. */
  again: string
}

export interface Newsletter02Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** The small line above the heading, with a live dot. `null` hides it. */
  eyebrow?: React.ReactNode | null
  title?: React.ReactNode
  description?: React.ReactNode | null
  /** Called with the address. Return a promise to show the pending state; throw to show an error. */
  onSubscribe?: (email: string) => void | Promise<void>
  /** A line under the form, like a reader count. `null` hides it. */
  note?: React.ReactNode | null
  labels?: Partial<Newsletter02Labels>
}

const defaultLabels: Newsletter02Labels = {
  email: 'Email address',
  placeholder: 'you@example.com',
  submit: 'Subscribe',
  pending: 'Sending',
  invalid: 'Enter an email address like name@example.com.',
  error: 'Something went wrong. Try again in a moment.',
  success: 'You’re in. See you Sunday.',
  sentTo: 'We sent a confirmation link to {email}.',
  again: 'Use another address',
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

const reducedMotion = () =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * The smallest signup there is: one pill with a field and a button. Subscribing morphs the
 * pill into a filled confirmation that shrinks to fit its words while a check draws itself;
 * a bad address shakes it. Centered, for the end of a post or a quiet landing page.
 */
function Newsletter02({
  eyebrow = 'Issue 87 is out',
  title = 'A short letter on building calm software',
  description = 'One idea, one tool and one link worth your time. Every Sunday, in three minutes.',
  onSubscribe = () => wait(700),
  note = '12,400 readers. No spam, unsubscribe in one click.',
  labels: labelsProp,
  className,
  ...props
}: Newsletter02Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const headingId = React.useId()
  const emailId = React.useId()
  const errorId = React.useId()
  const [email, setEmail] = React.useState('')
  const [status, setStatus] = React.useState<'idle' | 'pending' | 'done'>('idle')
  const [error, setError] = React.useState<string | null>(null)
  const [subscriber, setSubscriber] = React.useState('')
  const pill = React.useRef<HTMLDivElement>(null)
  const content = React.useRef<HTMLDivElement>(null)
  const check = React.useRef<SVGPathElement>(null)
  const input = React.useRef<HTMLInputElement>(null)
  const again = React.useRef<HTMLButtonElement>(null)
  const done = status === 'done'

  // The pill holds an explicit width, so the change from full width to the width of the
  // thank you is one the browser can transition. Percent to pixels interpolates fine. The
  // thank you can still change width after it mounts (a late font), so the pill follows it.
  React.useLayoutEffect(() => {
    const box = pill.current
    const inner = content.current
    if (!box || !inner) return
    if (!done) {
      box.style.width = '100%'
      return
    }
    const follow = () => {
      box.style.width = `${inner.offsetWidth + box.offsetWidth - box.clientWidth}px`
    }
    follow()
    again.current?.focus()
    const path = check.current
    if (path && typeof path.animate === 'function' && !reducedMotion()) {
      path.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], {
        duration: 450,
        delay: 200,
        easing: 'cubic-bezier(0.65, 0, 0.35, 1)',
        fill: 'backwards',
      })
    }
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(follow)
    observer.observe(inner)
    return () => observer.disconnect()
  }, [done])

  const shake = () => {
    const box = pill.current
    if (!box || typeof box.animate !== 'function' || reducedMotion()) return
    box.animate(
      [0, -6, 6, -4, 4, 0].map((x) => ({ translate: `${x}px 0` })),
      { duration: 360, easing: 'ease-out' },
    )
  }

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (status === 'pending') return
    const value = email.trim()
    if (!EMAIL.test(value)) {
      setError(labels.invalid)
      shake()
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
      shake()
    }
  }

  return (
    <section
      data-slot="block-newsletter-02"
      aria-labelledby={headingId}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto flex max-w-2xl flex-col items-center px-6 py-16 text-center @3xl:py-24">
        {eyebrow != null && (
          <p className="mb-5 inline-flex items-center gap-2 rounded-full border bg-muted/40 px-3 py-1 text-caption text-muted-foreground">
            <span aria-hidden className="relative flex size-2">
              <span className="absolute inset-0 animate-ping rounded-full bg-primary/60 motion-reduce:animate-none" />
              <span className="relative size-2 rounded-full bg-primary" />
            </span>
            {eyebrow}
          </p>
        )}
        <h2 id={headingId} className="text-balance text-title">
          {title}
        </h2>
        {description != null && (
          <p className="mt-4 text-pretty text-lead text-muted-foreground">{description}</p>
        )}

        <form noValidate onSubmit={submit} className="mt-8 flex w-full max-w-md flex-col">
          {/* The thank you is capped at the width of the form, not of the pill, so it can measure
              its own width while the pill follows it. */}
          <div aria-live="polite" className="flex justify-center">
            <div
              ref={pill}
              data-slot="newsletter-pill"
              data-state={status}
              className={cn(
                'flex min-h-12 w-full max-w-full overflow-hidden rounded-full border bg-background shadow-xs transition-[width,background-color,border-color,color] duration-(--duration-slower,500ms) ease-(--easing-emphasized,cubic-bezier(0.16,1,0.3,1)) motion-reduce:transition-none',
                'has-[input:focus-visible]:ring-[3px] has-[input:focus-visible]:ring-ring/50',
                error && 'border-destructive',
                done && 'border-transparent bg-primary text-primary-foreground',
              )}
            >
              {done ? (
                <div
                  ref={content}
                  className="flex w-max max-w-[min(calc(28rem-2px),calc(100cqw-3rem-2px))] items-center gap-2.5 py-2 pr-6 pl-2 text-left font-medium text-sm duration-(--duration-slow,300ms) animate-in fade-in-0 motion-reduce:animate-none"
                >
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary-foreground/15">
                    <svg
                      aria-hidden
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={2.5}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="size-4"
                    >
                      <path
                        ref={check}
                        d="M5 12.5l4.5 4.5L19 7.5"
                        pathLength={1}
                        strokeDasharray={1}
                      />
                    </svg>
                  </span>
                  {labels.success}
                </div>
              ) : (
                <div ref={content} className="flex w-full min-w-0 items-center gap-1 p-1">
                  <Label htmlFor={emailId} className="sr-only">
                    {labels.email}
                  </Label>
                  <MailIcon aria-hidden className="ml-3 size-4 shrink-0 text-muted-foreground" />
                  <input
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
                    className="h-10 min-w-0 flex-1 bg-transparent px-2 text-base outline-none placeholder:text-muted-foreground md:text-sm"
                  />
                  <Button
                    type="submit"
                    loading={status === 'pending'}
                    className="group/submit h-10 rounded-full pointer-coarse:h-10"
                  >
                    {status === 'pending' ? labels.pending : labels.submit}
                    {status !== 'pending' && (
                      <ArrowRightIcon
                        aria-hidden
                        className="transition-transform duration-(--duration-fast,150ms) group-hover/submit:translate-x-0.5"
                      />
                    )}
                  </Button>
                </div>
              )}
            </div>
          </div>
          {error && (
            <p id={errorId} role="alert" className="mt-2 text-destructive text-sm">
              {error}
            </p>
          )}
          {done ? (
            <p className="mt-3 text-caption text-muted-foreground">
              <span className="break-words">{labels.sentTo.replace('{email}', subscriber)}</span>{' '}
              <button
                ref={again}
                type="button"
                onClick={() => {
                  setStatus('idle')
                  setEmail('')
                }}
                className="relative rounded-sm font-medium text-foreground underline-offset-4 outline-none after:absolute after:-inset-x-1 after:-inset-y-3 hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                {labels.again}
              </button>
            </p>
          ) : (
            note != null && <p className="mt-3 text-caption text-muted-foreground">{note}</p>
          )}
        </form>
      </div>
    </section>
  )
}

export { Newsletter02 }
