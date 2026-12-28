'use client'

import { EyeIcon, EyeOffIcon, LoaderCircleIcon } from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { GradientSurface } from '@/components/ui/gradient-surface'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'

export interface Auth05Labels {
  email: string
  emailPlaceholder: string
  password: string
  forgotPassword: string
  showPassword: string
  hidePassword: string
  submit: string
  pending: string
  /** Shown when `onSubmit` throws without a message of its own. */
  error: string
}

export interface Auth05Props extends Omit<React.ComponentProps<'section'>, 'title' | 'onSubmit'> {
  /** `{ name, href?, logo? }` for the wordmark above the form. Without a logo the mark shows the first letter. */
  brand?: { name: string; href?: string; logo?: React.ReactNode }
  title?: React.ReactNode
  description?: React.ReactNode
  /** Called with the email and password. Return a promise to show the pending state; throw to show an error. */
  onSubmit?: (values: { email: string; password: string }) => void | Promise<void>
  /** Where "Forgot password?" goes. `null` hides it. */
  forgotPasswordHref?: string | null
  /** The line under the form. `{brand}` in `prompt` is replaced with the brand name. `null` hides it. */
  signUp?: { prompt: string; label: string; href: string } | null
  /** One short line on the panel, on wide containers. `null` hides it. */
  tagline?: React.ReactNode | null
  /** Two to five CSS colors for the panel, from its center to its corners. Default theme chart colors. */
  colors?: string[]
  labels?: Partial<Auth05Labels>
}

const defaultLabels: Auth05Labels = {
  email: 'Email',
  emailPlaceholder: 'you@example.com',
  password: 'Password',
  forgotPassword: 'Forgot password?',
  showPassword: 'Show password',
  hidePassword: 'Hide password',
  submit: 'Sign in',
  pending: 'Signing in…',
  error: 'We could not sign you in. Check your details and try again.',
}

const touch =
  'relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))]'

/**
 * A sign in split in two: the form on one side, and on the other a panel of color seen through
 * fluted glass, with one short line on a solid chip. On a narrow container the panel shrinks to
 * a short band above the form and the line is left out. The glass holds still: a form is no
 * place for motion.
 */
function Auth05({
  brand = { name: 'Fathom', href: '#' },
  title = 'Welcome back',
  description = 'Tides, swell and wind for the passages you saved.',
  onSubmit,
  forgotPasswordHref = '#',
  signUp = { prompt: 'New to {brand}?', label: 'Create an account', href: '#' },
  tagline = 'Sunset at 19:42, wind easing to 8 knots by dusk.',
  colors = ['var(--chart-1)', 'var(--chart-3)'],
  labels: labelsProp,
  className,
  ...props
}: Auth05Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const headingId = React.useId()
  const emailId = React.useId()
  const passwordId = React.useId()
  const errorId = React.useId()
  const [pending, setPending] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [reveal, setReveal] = React.useState(false)

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (pending) return
    const data = new FormData(event.currentTarget)
    setError(null)
    setPending(true)
    try {
      await onSubmit?.({
        email: String(data.get('email') ?? '').trim(),
        password: String(data.get('password') ?? ''),
      })
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : labels.error)
    } finally {
      setPending(false)
    }
  }

  return (
    <section
      data-slot="block-auth-05"
      aria-labelledby={headingId}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto grid max-w-6xl gap-3 p-3 @4xl:grid-cols-2 @4xl:gap-6">
        <GradientSurface
          data-slot="auth-05-panel"
          shape="radial"
          surface="ribbed"
          texture={0.7}
          scale={1.5}
          speed={0}
          seed={3}
          colors={colors}
          className="h-28 rounded-2xl @md:h-36 @4xl:flex @4xl:h-auto @4xl:min-h-[36rem] @4xl:items-end @4xl:p-6"
        >
          {tagline && (
            <p className="hidden max-w-sm text-pretty rounded-xl bg-background px-4 py-3 text-foreground shadow-sm @4xl:block">
              {tagline}
            </p>
          )}
        </GradientSurface>

        <div className="flex flex-col px-3 py-8 @md:px-6 @4xl:py-12">
          <a
            href={brand.href ?? '/'}
            className={cn(
              touch,
              'flex w-fit items-center gap-2 rounded-md font-semibold text-subheading outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
            )}
          >
            <span
              aria-hidden
              className="flex size-8 items-center justify-center overflow-hidden rounded-lg bg-primary text-primary-foreground [&_svg]:size-4"
            >
              {brand.logo ?? brand.name.charAt(0)}
            </span>
            {brand.name}
          </a>
          <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center pt-10 @4xl:pt-12">
            <h1 id={headingId} className="text-title">
              {title}
            </h1>
            {description && <p className="mt-2 text-muted-foreground">{description}</p>}

            <form
              onSubmit={submit}
              aria-busy={pending || undefined}
              aria-describedby={error ? errorId : undefined}
              className="mt-8 flex flex-col gap-5"
            >
              <div className="flex flex-col gap-2">
                <Label htmlFor={emailId}>{labels.email}</Label>
                <Input
                  id={emailId}
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder={labels.emailPlaceholder}
                  aria-invalid={error ? true : undefined}
                  className="h-10"
                />
              </div>
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor={passwordId}>{labels.password}</Label>
                  {forgotPasswordHref && (
                    <a
                      href={forgotPasswordHref}
                      className={cn(
                        touch,
                        'rounded-sm text-muted-foreground text-sm underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50',
                      )}
                    >
                      {labels.forgotPassword}
                    </a>
                  )}
                </div>
                <div className="relative">
                  <Input
                    id={passwordId}
                    name="password"
                    type={reveal ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    aria-invalid={error ? true : undefined}
                    className="h-10 pr-10"
                  />
                  <button
                    type="button"
                    aria-label={reveal ? labels.hidePassword : labels.showPassword}
                    aria-controls={passwordId}
                    aria-pressed={reveal}
                    onClick={() => setReveal((r) => !r)}
                    className="pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))] absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-r-lg text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
                  >
                    {reveal ? (
                      <EyeOffIcon aria-hidden className="size-4" />
                    ) : (
                      <EyeIcon aria-hidden className="size-4" />
                    )}
                  </button>
                </div>
              </div>
              {error && (
                <p
                  id={errorId}
                  role="alert"
                  className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-destructive text-sm"
                >
                  {error}
                </p>
              )}
              <Button type="submit" size="lg" disabled={pending} className="mt-1 w-full">
                {pending && (
                  <LoaderCircleIcon
                    aria-hidden
                    className="animate-spin motion-reduce:animate-none"
                  />
                )}
                {pending ? labels.pending : labels.submit}
              </Button>
            </form>

            {signUp && (
              <p className="mt-8 text-center text-muted-foreground text-sm">
                {signUp.prompt.replaceAll('{brand}', brand.name)}{' '}
                <a
                  href={signUp.href}
                  className={cn(
                    touch,
                    'rounded-sm font-medium text-foreground underline-offset-4 outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50',
                  )}
                >
                  {signUp.label}
                </a>
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

export { Auth05 }
