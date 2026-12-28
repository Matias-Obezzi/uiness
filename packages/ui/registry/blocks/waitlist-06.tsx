'use client'

import { ArrowRightIcon, CheckIcon } from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { GradientSurface } from '@/components/ui/gradient-surface'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'

export interface Waitlist06Labels {
  email: string
  placeholder: string
  submit: string
  pending: string
  /** Shown for an empty field or an address that does not look like one. */
  invalid: string
  /** Shown when `onJoin` throws without a message of its own. */
  error: string
  /** Replaces the form once joined. `{email}` is replaced with the address. */
  joined: string
}

export interface Waitlist06Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** The product name, set large. It is the heading. */
  name?: string
  /** One sentence about it. `null` hides it. */
  description?: React.ReactNode | null
  /** Called with the address. Return a promise to show the pending state; throw to show an error. */
  onJoin?: (email: string) => void | Promise<void>
  /** A small line under the field. `null` hides it. */
  note?: React.ReactNode | null
  /**
   * Two to five CSS colors for the background. The text is set in the foreground color right
   * on them, so keep them close to the page background. Default theme chart colors, each mixed
   * well into the background.
   */
  colors?: string[]
  labels?: Partial<Waitlist06Labels>
}

const defaultLabels: Waitlist06Labels = {
  email: 'Email address',
  placeholder: 'you@example.com',
  submit: 'Tell me first',
  pending: 'Joining…',
  invalid: 'Enter an email address like name@example.com.',
  error: 'Something went wrong. Try again in a moment.',
  joined: 'Thanks. We’ll write to {email} once, when it ships.',
}

const defaultColors = [
  'color-mix(in oklab, var(--chart-1) 45%, var(--background))',
  'var(--background)',
  'color-mix(in oklab, var(--chart-2) 50%, var(--background))',
  'color-mix(in oklab, var(--chart-3) 40%, var(--background))',
]

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

/**
 * A teaser for before launch: the whole screen a slow mesh of color under film grain, the
 * product name set large, one sentence and one email field. The colors are the theme's, mixed
 * well into the page background, so the words sit right on them in the foreground color and
 * still read. The mesh drifts slowly and holds still with reduced motion.
 */
function Waitlist06({
  name = 'Quire',
  description = 'A paper notebook that files your handwriting by what it says, not the day you wrote it.',
  onJoin = () => wait(700),
  note = 'One email when it ships. Nothing before, nothing after.',
  colors = defaultColors,
  labels: labelsProp,
  className,
  ...props
}: Waitlist06Props) {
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
      data-slot="block-waitlist-06"
      aria-labelledby={headingId}
      className={cn('@container relative isolate w-full overflow-hidden bg-background', className)}
      {...props}
    >
      <GradientSurface
        shape="mesh"
        surface="grain"
        texture={0.6}
        speed={0.3}
        seed={5}
        colors={colors}
        className="absolute inset-0 -z-10"
      />
      <div className="mx-auto flex min-h-[40rem] max-w-6xl flex-col justify-end px-6 py-16 text-foreground @3xl:min-h-[48rem] @3xl:py-24">
        <h2
          id={headingId}
          className="font-semibold text-[clamp(4rem,22cqw,13rem)] leading-[0.85] tracking-tighter"
        >
          {name}
        </h2>
        <div className="mt-8 grid gap-8 @3xl:grid-cols-2 @3xl:items-end @3xl:gap-16">
          {description != null && (
            <p className="max-w-md text-pretty text-subheading font-normal">{description}</p>
          )}
          <div aria-live="polite" className="w-full max-w-md @3xl:justify-self-end">
            {joined ? (
              <p
                ref={result}
                tabIndex={-1}
                className="flex items-start gap-3 rounded-sm break-words outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                <CheckIcon aria-hidden className="mt-1 size-4 shrink-0" strokeWidth={3} />
                {labels.joined.replace('{email}', joined)}
              </p>
            ) : (
              <form noValidate onSubmit={submit}>
                <Label htmlFor={emailId} className="mb-2">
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
                    className="h-10 w-full min-w-0 bg-background @md:w-0 @md:flex-1 dark:bg-background"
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
                  <p
                    id={errorId}
                    role="alert"
                    className="mt-2 w-fit rounded-md bg-background px-2 py-1 text-destructive text-sm"
                  >
                    {error}
                  </p>
                )}
              </form>
            )}
            {!joined && note != null && <p className="mt-3 text-caption">{note}</p>}
          </div>
        </div>
      </div>
    </section>
  )
}

export { Waitlist06 }
