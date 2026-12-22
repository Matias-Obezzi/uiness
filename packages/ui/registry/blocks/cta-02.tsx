'use client'

import {
  ActivityIcon,
  ArrowRightIcon,
  CheckIcon,
  LockIcon,
  type LucideIcon,
  ShieldCheckIcon,
  StarIcon,
} from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { confetti } from '@/components/ui/confetti'
import { GradientText } from '@/components/ui/gradient-text'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Shimmer } from '@/components/ui/shimmer'
import { Sparkles } from '@/components/ui/sparkles'
import { cn } from '@/lib/utils'

export interface CtaBadge {
  icon?: LucideIcon
  label: string
}

export interface Cta02Labels {
  /** Names the email field for screen readers. */
  email: string
  placeholder: string
  submit: string
  pending: string
  /** Shown when the address does not look like one. */
  invalid: string
  /** Shown when `onSubmit` throws without a message of its own. */
  error: string
  /** Replaces the form once it went through; `{email}` becomes the address. */
  success: string
}

export interface Cta02Props extends Omit<React.ComponentProps<'section'>, 'title' | 'onSubmit'> {
  /** The small line above the headline. `null` hides it. */
  eyebrow?: React.ReactNode | null
  title?: React.ReactNode
  /** The line under the headline. `null` hides it. */
  description?: React.ReactNode | null
  /** Called with the address. Return a promise to show the pending state; throw to show an error. */
  onSubmit?: (email: string) => void | Promise<void>
  /** A short line under the form. `null` hides it. */
  note?: React.ReactNode | null
  /** The row of trust marks at the bottom. An empty list hides it. */
  badges?: CtaBadge[]
  /** The words of the form; give only the ones you change. */
  labels?: Partial<Cta02Labels>
}

const defaultBadges: CtaBadge[] = [
  { icon: ShieldCheckIcon, label: 'SOC 2 Type II' },
  { icon: LockIcon, label: 'GDPR ready' },
  { icon: ActivityIcon, label: '99.99% uptime' },
  { icon: StarIcon, label: 'Rated 4.9 by 2,000+ teams' },
]

const defaultLabels: Cta02Labels = {
  email: 'Email address',
  placeholder: 'you@company.com',
  submit: 'Get started',
  pending: 'Sending',
  invalid: 'Enter an email address like name@example.com.',
  error: 'Something went wrong. Try again in a moment.',
  success: 'You’re in. We sent a link to {email}.',
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

/**
 * The last ask on a page: an oversized gradient headline whose letters catch a beam of light
 * sweeping across, sparkles drifting behind, an email field and button on one line that turn
 * into a check with a small burst of confetti, and a row of trust marks. The beam, the drift
 * and the confetti all stay still with reduced motion.
 */
function Cta02({
  eyebrow = 'Ready when you are',
  title = 'Ship your best work yet',
  description = 'Join thousands of teams who plan, build and launch in one place. Set up takes two minutes.',
  onSubmit = () => wait(700),
  note = 'Free for 14 days. No card needed.',
  badges = defaultBadges,
  labels: labelsProp,
  className,
  ...props
}: Cta02Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const headingId = React.useId()
  const emailId = React.useId()
  const errorId = React.useId()
  const [email, setEmail] = React.useState('')
  const [status, setStatus] = React.useState<'idle' | 'pending' | 'done'>('idle')
  const [error, setError] = React.useState<string | null>(null)
  const input = React.useRef<HTMLInputElement>(null)
  const button = React.useRef<HTMLButtonElement>(null)
  const done = React.useRef<HTMLParagraphElement>(null)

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
      await onSubmit(value)
      // Burst while the button is still there to burst from.
      confetti({ element: button.current, particleCount: 50, spread: 70, velocity: 32 })
      setEmail(value)
      setStatus('done')
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : labels.error)
      setStatus('idle')
    }
  }

  // The button that had focus is gone: hand focus to the message that replaced it.
  React.useEffect(() => {
    if (status === 'done') done.current?.focus()
  }, [status])

  return (
    <section
      data-slot="block-cta-02"
      aria-labelledby={headingId}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-6xl px-6 py-16 @3xl:py-24">
        <div className="relative isolate overflow-hidden rounded-3xl border bg-card px-5 py-16 text-center shadow-sm @3xl:px-16 @3xl:py-24">
          <div
            aria-hidden
            className="-z-10 pointer-events-none absolute inset-0 bg-[radial-gradient(60%_50%_at_50%_0%,color-mix(in_oklch,var(--primary)_14%,transparent),transparent)]"
          />
          <Sparkles density={1.6} color="var(--primary)" size={[0.6, 2]} className="-z-10" />

          {eyebrow != null && (
            <p className="mb-4 text-eyebrow text-muted-foreground uppercase">{eyebrow}</p>
          )}
          <h2
            id={headingId}
            className="mx-auto grid max-w-4xl text-balance font-semibold text-[clamp(2.75rem,9cqi,6.5rem)] leading-[0.95] tracking-[-0.04em]"
          >
            <GradientText speed={0.5} className="[grid-area:1/1]">
              {title}
            </GradientText>
            {/* The same words on top, clear but for the beam, so the light lands on the letters. */}
            <Shimmer
              aria-hidden
              duration={5}
              width={16}
              color="transparent"
              highlight="rgb(255 255 255 / 0.85)"
              className="-my-[0.1em] pointer-events-none py-[0.1em] [grid-area:1/1] motion-reduce:hidden"
            >
              {title}
            </Shimmer>
          </h2>
          {description != null && (
            <p className="mx-auto mt-6 max-w-xl text-pretty text-lead text-muted-foreground">
              {description}
            </p>
          )}

          <div aria-live="polite" className="mx-auto mt-9 max-w-md">
            {status === 'done' ? (
              <p
                ref={done}
                tabIndex={-1}
                className="flex min-h-11 items-center justify-center gap-3 rounded-full border bg-background/70 px-4 py-2 text-sm outline-none backdrop-blur focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white duration-(--duration-slow,300ms) animate-in zoom-in-50 motion-reduce:animate-none">
                  <CheckIcon aria-hidden className="size-4" strokeWidth={3} />
                </span>
                <span className="min-w-0 break-words">
                  {labels.success.replace('{email}', email)}
                </span>
              </p>
            ) : (
              <form noValidate onSubmit={submit} className="flex flex-col gap-2 text-left">
                <Label htmlFor={emailId} className="sr-only">
                  {labels.email}
                </Label>
                <div className="flex flex-col gap-2 @md:flex-row @md:rounded-full @md:border @md:bg-background/70 @md:p-1 @md:shadow-sm @md:backdrop-blur">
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
                    className="h-10 flex-1 rounded-full bg-background px-4 @md:border-transparent @md:bg-transparent @md:shadow-none dark:@md:bg-transparent"
                  />
                  <Button
                    ref={button}
                    type="submit"
                    size="lg"
                    loading={status === 'pending'}
                    className="group/submit rounded-full"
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
                {error && (
                  <p id={errorId} role="alert" className="px-4 text-destructive text-sm">
                    {error}
                  </p>
                )}
              </form>
            )}
          </div>
          {note != null && status !== 'done' && (
            <p className="mt-4 text-caption text-muted-foreground">{note}</p>
          )}

          {badges.length > 0 && (
            <ul className="mt-12 flex flex-wrap items-center justify-center gap-x-6 gap-y-3 text-muted-foreground text-sm">
              {badges.map(({ icon: Icon, label }) => (
                <li key={label} className="flex items-center gap-2">
                  {Icon && <Icon aria-hidden className="size-4 text-foreground/70" />}
                  {label}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  )
}

export { Cta02 }
