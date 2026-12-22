'use client'

import { ArrowLeftIcon, ArrowRightIcon, CheckIcon, LockIcon, LockOpenIcon } from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { confetti } from '@/components/ui/confetti'
import { Input } from '@/components/ui/input'
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSeparator,
  InputOTPSlot,
  REGEXP_ONLY_DIGITS_AND_CHARS,
} from '@/components/ui/input-otp'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'

export interface Waitlist03Labels {
  code: string
  redeem: string
  checking: string
  /** Shown when `onRedeem` throws without a message of its own. */
  wrongCode: string
  unlocked: string
  unlockedDescription: string
  continue: string
  /** The link from the code to the waitlist. */
  noCode: string
  /** The link back from the waitlist to the code. */
  haveCode: string
  waitlistTitle: string
  waitlistDescription: string
  email: string
  placeholder: string
  join: string
  joining: string
  /** Shown for an empty field or an address that does not look like one. */
  invalid: string
  /** Shown when `onJoin` throws without a message of its own. */
  error: string
  joined: string
  /** `{email}` is replaced with the address. */
  joinedDescription: string
}

export interface Waitlist03Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** The small line above the heading. `null` hides it. */
  eyebrow?: React.ReactNode | null
  title?: React.ReactNode
  description?: React.ReactNode | null
  /** Letters and digits in a code. Even, so it splits in two halves. Default 6. */
  length?: number
  /** Called with the code, in capitals. Resolve to let them in; throw to show an error. */
  onRedeem?: (code: string) => void | Promise<void>
  /** Where the button after unlocking goes. */
  continueHref?: string
  /** Called with the address from the waitlist form. Throw to show an error. */
  onJoin?: (email: string) => void | Promise<void>
  /** A line under the code field, like a hint for the demo. `null` hides it. */
  hint?: React.ReactNode | null
  labels?: Partial<Waitlist03Labels>
}

const defaultLabels: Waitlist03Labels = {
  code: 'Invite code',
  redeem: 'Unlock',
  checking: 'Checking…',
  wrongCode: 'That code doesn’t open anything. Check it and try again.',
  unlocked: 'You’re in',
  unlockedDescription: 'Your invite is good. Set up your account to claim your seat.',
  continue: 'Create your account',
  noCode: 'No code? Join the waitlist instead',
  haveCode: 'I have a code',
  waitlistTitle: 'Get in line for a code',
  waitlistDescription: 'We send out a new batch of invites every Friday.',
  email: 'Email address',
  placeholder: 'you@example.com',
  join: 'Join the waitlist',
  joining: 'Joining…',
  invalid: 'Enter an email address like name@example.com.',
  error: 'Something went wrong. Try again in a moment.',
  joined: 'You’re on the list',
  joinedDescription: 'Your code goes to {email} as soon as a seat opens.',
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

const reducedMotion = () =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * A door for an invite-only beta: a lock inside a slowly turning ring and a code field. A
 * wrong code shakes the field and clears it for another try; the right one opens the lock in a
 * burst of confetti and leads on to sign up. Without a code, one link swaps the door for a
 * waitlist form and another swaps it back. The ring and the burst stay still with reduced motion.
 */
function Waitlist03({
  eyebrow = 'Private beta',
  title = 'Enter your invite code',
  description = 'Vault is opening to a few teams at a time. Your code is in the email that invited you.',
  length = 6,
  onRedeem = async (code) => {
    await wait(700)
    // No message of its own, so `labels.wrongCode` shows.
    if (code !== 'BETA42') throw new Error()
  },
  continueHref = '#',
  onJoin = () => wait(700),
  hint = 'Try BETA42 in this demo.',
  labels: labelsProp,
  className,
  ...props
}: Waitlist03Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const headingId = React.useId()
  const descriptionId = React.useId()
  const codeErrorId = React.useId()
  const emailId = React.useId()
  const emailErrorId = React.useId()
  const [view, setView] = React.useState<'code' | 'waitlist'>('code')
  const [code, setCode] = React.useState('')
  const [email, setEmail] = React.useState('')
  const [pending, setPending] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [unlocked, setUnlocked] = React.useState(false)
  const [joined, setJoined] = React.useState<string | null>(null)
  // A fresh field after a wrong code: the field only reports completion once per fill.
  const [attempt, setAttempt] = React.useState(0)
  const otp = React.useRef<HTMLDivElement>(null)
  const lock = React.useRef<HTMLSpanElement>(null)
  const emailInput = React.useRef<HTMLInputElement>(null)
  const result = React.useRef<HTMLHeadingElement>(null)
  const switched = React.useRef(false)
  const half = Math.floor(length / 2)

  React.useEffect(() => {
    if (attempt > 0) otp.current?.querySelector('input')?.focus()
  }, [attempt])

  React.useEffect(() => {
    if (unlocked || joined) result.current?.focus()
  }, [unlocked, joined])

  // Focus follows the swap, but not on the first render.
  React.useEffect(() => {
    if (!switched.current) return
    if (view === 'waitlist') emailInput.current?.focus()
    else otp.current?.querySelector('input')?.focus()
  }, [view])

  const swap = (next: 'code' | 'waitlist') => {
    switched.current = true
    setError(null)
    setView(next)
  }

  const shake = () => {
    const el = otp.current
    if (!el || typeof el.animate !== 'function' || reducedMotion()) return
    el.animate(
      [0, -8, 7, -5, 3, 0].map((x) => ({ transform: `translateX(${x}px)` })),
      { duration: 400, easing: 'ease-out' },
    )
  }

  const redeem = async (value: string) => {
    if (pending || value.length < length) return
    setError(null)
    setPending(true)
    try {
      await onRedeem(value)
      setUnlocked(true)
      confetti({ element: lock.current, particleCount: 80, spread: 360, velocity: 28 })
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : labels.wrongCode)
      setCode('')
      setAttempt((n) => n + 1)
      shake()
    } finally {
      setPending(false)
    }
  }

  const join = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (pending) return
    const value = email.trim()
    if (!EMAIL.test(value)) {
      setError(labels.invalid)
      emailInput.current?.focus()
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

  const link =
    'relative inline-flex items-center gap-1.5 rounded-sm font-medium text-sm underline-offset-4 outline-none after:absolute after:-inset-x-2 after:-inset-y-3 hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50'
  const done = unlocked || joined !== null

  return (
    <section
      data-slot="block-waitlist-03"
      data-state={unlocked ? 'unlocked' : joined ? 'joined' : view}
      aria-labelledby={headingId}
      className={cn('@container relative isolate w-full overflow-hidden', className)}
      {...props}
    >
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-[linear-gradient(to_right,var(--color-border)_1px,transparent_1px),linear-gradient(to_bottom,var(--color-border)_1px,transparent_1px)] bg-size-[40px_40px] [mask-image:radial-gradient(ellipse_55%_50%_at_50%_40%,black,transparent)]"
      />

      <div className="mx-auto flex max-w-md flex-col items-center px-4 py-16 text-center @3xl:py-24">
        <span ref={lock} className="relative flex size-28 items-center justify-center">
          <svg
            aria-hidden
            viewBox="0 0 100 100"
            className={cn(
              'absolute inset-0 size-full animate-spin [animation-duration:24s] motion-reduce:animate-none',
              unlocked ? 'text-emerald-500' : 'text-border',
            )}
          >
            <circle
              cx="50"
              cy="50"
              r="47"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeDasharray="2 6"
              strokeLinecap="round"
            />
          </svg>
          <span
            aria-hidden
            className={cn(
              'flex size-18 items-center justify-center rounded-full border shadow-lg transition-colors duration-(--duration-slow,300ms) motion-reduce:transition-none',
              unlocked
                ? 'border-emerald-500/40 bg-emerald-500 text-white'
                : 'bg-background text-foreground',
            )}
          >
            {unlocked ? (
              <LockOpenIcon className="size-7 duration-(--duration-slow,300ms) animate-in zoom-in-75 spin-in-12 motion-reduce:animate-none" />
            ) : (
              <LockIcon className="size-7" />
            )}
          </span>
        </span>

        <div aria-live="polite" className="mt-8 w-full">
          {unlocked ? (
            <div className="flex flex-col items-center duration-(--duration-slow,300ms) animate-in fade-in-0 slide-in-from-bottom-2 motion-reduce:animate-none">
              <h2
                id={headingId}
                ref={result}
                tabIndex={-1}
                className="rounded-sm text-title outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                {labels.unlocked}
              </h2>
              <p className="mt-3 text-pretty text-muted-foreground">{labels.unlockedDescription}</p>
              <Button asChild size="lg" className="mt-8">
                <a href={continueHref}>
                  {labels.continue}
                  <ArrowRightIcon aria-hidden />
                </a>
              </Button>
            </div>
          ) : joined ? (
            <div className="flex flex-col items-center duration-(--duration-slow,300ms) animate-in fade-in-0 slide-in-from-bottom-2 motion-reduce:animate-none">
              <span
                aria-hidden
                className="mb-4 flex size-9 items-center justify-center rounded-full bg-primary text-primary-foreground"
              >
                <CheckIcon className="size-5" strokeWidth={3} />
              </span>
              <h2
                id={headingId}
                ref={result}
                tabIndex={-1}
                className="rounded-sm text-heading outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                {labels.joined}
              </h2>
              <p className="mt-2 break-words text-muted-foreground">
                {labels.joinedDescription.replace('{email}', joined)}
              </p>
            </div>
          ) : view === 'code' ? (
            <>
              {eyebrow != null && (
                <p className="mb-3 text-caption text-muted-foreground uppercase tracking-widest">
                  {eyebrow}
                </p>
              )}
              <h2 id={headingId} className="text-balance text-title">
                {title}
              </h2>
              {description != null && (
                <p id={descriptionId} className="mt-3 text-pretty text-muted-foreground">
                  {description}
                </p>
              )}
              <form
                noValidate
                onSubmit={(e) => {
                  e.preventDefault()
                  void redeem(code)
                }}
                className="mt-8 flex flex-col items-center gap-4"
              >
                <div ref={otp} className="flex justify-center">
                  <InputOTP
                    key={attempt}
                    maxLength={length}
                    pattern={REGEXP_ONLY_DIGITS_AND_CHARS}
                    uppercase
                    autoComplete="off"
                    value={code}
                    onValueChange={(value) => {
                      setCode(value)
                      if (error) setError(null)
                    }}
                    onComplete={(value) => void redeem(value)}
                    disabled={pending}
                    aria-label={labels.code}
                    aria-invalid={error ? true : undefined}
                    aria-describedby={
                      cn(description != null && descriptionId, error && codeErrorId) || undefined
                    }
                  >
                    {[0, half].map((start) => (
                      <React.Fragment key={start}>
                        {start > 0 && <InputOTPSeparator />}
                        <InputOTPGroup>
                          {Array.from({ length: start ? length - half : half }, (_, i) => (
                            <InputOTPSlot
                              // biome-ignore lint/suspicious/noArrayIndexKey: slots are positions in the code
                              key={start + i}
                              index={start + i}
                              className={cn(
                                'h-12 w-10 font-mono font-semibold text-lg @md:h-14 @md:w-12 @md:text-xl',
                                error && 'border-destructive/60',
                              )}
                            />
                          ))}
                        </InputOTPGroup>
                      </React.Fragment>
                    ))}
                  </InputOTP>
                </div>
                {error ? (
                  <p id={codeErrorId} role="alert" className="text-destructive text-sm">
                    {error}
                  </p>
                ) : (
                  hint != null && <p className="text-caption text-muted-foreground">{hint}</p>
                )}
                <Button type="submit" size="lg" loading={pending} className="w-full @md:w-auto">
                  {pending ? labels.checking : labels.redeem}
                </Button>
              </form>
            </>
          ) : (
            <>
              <h2 id={headingId} className="text-balance text-title">
                {labels.waitlistTitle}
              </h2>
              <p className="mt-3 text-pretty text-muted-foreground">{labels.waitlistDescription}</p>
              <form noValidate onSubmit={join} className="mt-8 flex flex-col gap-2 text-left">
                <Label htmlFor={emailId} className="sr-only">
                  {labels.email}
                </Label>
                <div className="flex flex-col gap-2 @md:flex-row">
                  <Input
                    ref={emailInput}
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
                    aria-describedby={error ? emailErrorId : undefined}
                    className="h-10 flex-1 bg-background"
                  />
                  <Button type="submit" size="lg" loading={pending}>
                    {pending ? labels.joining : labels.join}
                  </Button>
                </div>
                {error && (
                  <p id={emailErrorId} role="alert" className="text-destructive text-sm">
                    {error}
                  </p>
                )}
              </form>
            </>
          )}
        </div>

        {!done && (
          <p className="mt-8">
            {view === 'code' ? (
              <button type="button" onClick={() => swap('waitlist')} className={link}>
                {labels.noCode}
                <ArrowRightIcon aria-hidden className="size-4" />
              </button>
            ) : (
              <button type="button" onClick={() => swap('code')} className={link}>
                <ArrowLeftIcon aria-hidden className="size-4" />
                {labels.haveCode}
              </button>
            )}
          </p>
        )}
      </div>
    </section>
  )
}

export { Waitlist03 }
