'use client'

import { ArrowRightIcon, CheckIcon } from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { LightRays } from '@/components/ui/light-rays'
import { MeshGradient } from '@/components/ui/mesh-gradient'
import { Reveal } from '@/components/ui/reveal'
import { SplitText } from '@/components/ui/split-text'
import { cn } from '@/lib/utils'

export interface Waitlist02Labels {
  email: string
  placeholder: string
  submit: string
  pending: string
  /** Shown for an empty field or an address that does not look like one. */
  invalid: string
  /** Shown when `onJoin` throws without a message of its own. */
  error: string
  /** Replaces the form once joined. */
  joined: string
  /** Under it. `{email}` is replaced with the address. */
  joinedDescription: string
}

export interface Waitlist02Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** The mark that fades in first. Default a ring of light. */
  logo?: React.ReactNode
  /** The product name, flown together letter by letter beside the mark. */
  name?: string
  /** The small line above the heading. `null` hides it. */
  eyebrow?: React.ReactNode | null
  title?: React.ReactNode
  description?: React.ReactNode | null
  /** Two to six CSS colors for the moving background. Default the theme chart colors. */
  colors?: string[]
  /** Called with the address. Return a promise to show the pending state; throw to show an error. */
  onJoin?: (email: string) => void | Promise<void>
  /** A line under the form, like how many are waiting. `null` hides it. */
  note?: React.ReactNode | null
  labels?: Partial<Waitlist02Labels>
}

const defaultLabels: Waitlist02Labels = {
  email: 'Email address',
  placeholder: 'you@example.com',
  submit: 'Notify me',
  pending: 'Joining…',
  invalid: 'Enter an email address like name@example.com.',
  error: 'Something went wrong. Try again in a moment.',
  joined: 'You’re on the list',
  joinedDescription: 'We’ll write to {email} once, on launch day.',
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

function HaloMark() {
  return (
    <svg aria-hidden viewBox="0 0 32 32" fill="none" className="size-full">
      <circle cx="16" cy="16" r="11" stroke="currentColor" strokeWidth="3" />
      <circle cx="16" cy="16" r="4" fill="currentColor" />
    </svg>
  )
}

/**
 * A teaser for before there is anything to show: a moving mesh of color under soft beams of
 * light, the logo fading in with the name flying together beside it, one line of promise and a
 * single email field on glass. Joining swaps the field for a quiet confirmation. Everything
 * holds still with reduced motion, and the words sit on a scrim so they stay readable.
 */
function Waitlist02({
  logo = <HaloMark />,
  name = 'Halo',
  eyebrow = 'Arriving spring 2027',
  title = 'Light for the work you do after dark',
  description = 'A focus app that dims everything but the task in front of you. Leave your email and hear about it first.',
  colors,
  onJoin = () => wait(700),
  note = 'One email on launch day. Nothing else.',
  labels: labelsProp,
  className,
  ...props
}: Waitlist02Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const headingId = React.useId()
  const emailId = React.useId()
  const errorId = React.useId()
  const [email, setEmail] = React.useState('')
  const [pending, setPending] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [joined, setJoined] = React.useState<string | null>(null)
  const input = React.useRef<HTMLInputElement>(null)
  const result = React.useRef<HTMLParagraphElement>(null)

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
      data-slot="block-waitlist-02"
      aria-labelledby={headingId}
      className={cn(
        '@container relative isolate flex min-h-[40rem] w-full items-center justify-center overflow-hidden bg-background @3xl:min-h-[48rem]',
        className,
      )}
      {...props}
    >
      <MeshGradient colors={colors} className="-z-30" />
      {/* The scrim keeps the text at full contrast whatever the colors do. */}
      <div
        aria-hidden
        className="absolute inset-0 -z-20 bg-[radial-gradient(ellipse_60%_55%_at_50%_50%,color-mix(in_oklch,var(--background)_88%,transparent),color-mix(in_oklch,var(--background)_45%,transparent))]"
      />
      <LightRays color="#fff" dust={18} className="-z-10 opacity-60" />

      <div className="flex w-full max-w-2xl flex-col items-center px-4 py-16 text-center @md:px-6">
        <div className="flex items-center gap-3">
          <Reveal variant="scale" duration={900} className="size-10 text-primary @md:size-12">
            {logo}
          </Reveal>
          <SplitText
            text={name}
            trigger="mount"
            spread={40}
            className="font-semibold text-3xl tracking-tight @md:text-4xl"
          />
        </div>

        <Reveal variant="up" stagger={120} delay={500} className="mt-10 flex flex-col items-center">
          {eyebrow != null ? (
            <p className="mb-4 text-caption text-muted-foreground uppercase tracking-widest">
              {eyebrow}
            </p>
          ) : (
            <span />
          )}
          <h2 id={headingId} className="text-balance text-display">
            {title}
          </h2>
          {description != null ? (
            <p className="mt-5 max-w-lg text-pretty text-lead text-muted-foreground">
              {description}
            </p>
          ) : (
            <span />
          )}
        </Reveal>

        <Reveal variant="blur" delay={900} className="mt-10 w-full max-w-md">
          <div aria-live="polite">
            {joined ? (
              <div
                data-slot="waitlist-joined"
                className="flex items-center gap-3 rounded-2xl border bg-background/70 p-4 text-left shadow-lg backdrop-blur-xl duration-(--duration-slow,300ms) animate-in fade-in-0 zoom-in-95 motion-reduce:animate-none"
              >
                <span
                  aria-hidden
                  className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground"
                >
                  <CheckIcon className="size-5" strokeWidth={3} />
                </span>
                <div className="min-w-0">
                  <p
                    ref={result}
                    tabIndex={-1}
                    className="rounded-sm font-medium outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
                  >
                    {labels.joined}
                  </p>
                  <p className="break-words text-muted-foreground text-sm">
                    {labels.joinedDescription.replace('{email}', joined)}
                  </p>
                </div>
              </div>
            ) : (
              <form noValidate onSubmit={submit}>
                <Label htmlFor={emailId} className="sr-only">
                  {labels.email}
                </Label>
                <div
                  className={cn(
                    'flex flex-col gap-1 rounded-2xl border bg-background/70 p-1.5 shadow-lg backdrop-blur-xl @md:flex-row @md:rounded-full',
                    'has-[input:focus-visible]:ring-[3px] has-[input:focus-visible]:ring-ring/50',
                    error && 'border-destructive',
                  )}
                >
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
                    className="h-11 min-w-0 flex-1 bg-transparent px-4 text-base outline-none placeholder:text-muted-foreground"
                  />
                  <Button
                    type="submit"
                    size="lg"
                    loading={pending}
                    className="group/submit h-11 rounded-xl @md:rounded-full"
                  >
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
                  <p id={errorId} role="alert" className="mt-2 text-destructive text-sm">
                    {error}
                  </p>
                )}
              </form>
            )}
          </div>
          {!joined && note != null && (
            <p className="mt-4 text-caption text-muted-foreground">{note}</p>
          )}
        </Reveal>
      </div>
    </section>
  )
}

export { Waitlist02 }
