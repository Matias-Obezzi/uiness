'use client'

import { CheckIcon, GitBranchIcon, type LucideIcon } from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { GlassCard } from '@/components/ui/glass-card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { MeshGradient } from '@/components/ui/mesh-gradient'
import { defaultPasswordRules, PasswordField } from '@/components/ui/password-field'
import { cn } from '@/lib/utils'

/** Whose product this is. The same shape as the `brand` of the other blocks. */
export interface Auth02Brand {
  name: string
  /** Where the wordmark goes. Default `/`. */
  href?: string
  /** The mark before the name. Without one it shows the first letter. */
  logo?: React.ReactNode
}

export interface Auth02Provider {
  /** Passed to `onProvider` when the button is pressed. */
  id: string
  label: string
  /** A lucide icon. Without one the button shows the first letter. */
  icon?: LucideIcon
}

export interface Auth02Values {
  name: string
  email: string
  password: string
}

export interface Auth02Panel {
  title: React.ReactNode
  /** Short lines with a check before each. */
  benefits?: string[]
  quote?: { text: React.ReactNode; name: string; role?: string }
}

export interface Auth02Labels {
  name: string
  namePlaceholder: string
  email: string
  emailPlaceholder: string
  password: string
  /** `{terms}` and `{privacy}` become links. */
  terms: string
  termsLink: string
  privacyLink: string
  submit: string
  pending: string
  /** The words on the divider under the provider buttons. */
  divider: string
  continueWith: string
  /** Shown when the password misses one of the rules. */
  weakPassword: string
  /** Shown when the terms box is left empty. */
  mustAccept: string
  /** Shown when `onSubmit` throws without a message of its own. */
  error: string
}

export interface Auth02Props extends Omit<React.ComponentProps<'section'>, 'title' | 'onSubmit'> {
  brand?: Auth02Brand
  title?: React.ReactNode
  description?: React.ReactNode
  /** Called once every rule passes and the terms are accepted. Throw to show an error. */
  onSubmit?: (values: Auth02Values) => void | Promise<void>
  /** Buttons above the form. An empty list hides them and the divider. */
  providers?: Auth02Provider[]
  onProvider?: (id: string) => void
  termsHref?: string
  privacyHref?: string
  /** The line under the form. `null` hides it. */
  signIn?: { prompt: string; label: string; href: string } | null
  /** The mesh gradient panel on wide containers. `null` hides it. */
  panel?: Auth02Panel | null
  /** Colors of the mesh gradient. Default the theme chart colors. */
  colors?: string[]
  labels?: Partial<Auth02Labels>
}

const defaultProviders: Auth02Provider[] = [
  { id: 'google', label: 'Google' },
  { id: 'github', label: 'GitHub', icon: GitBranchIcon },
]

const defaultPanel: Auth02Panel = {
  title: 'Plan the quarter in an afternoon.',
  benefits: [
    'Free for teams up to 10 people',
    'Import from spreadsheets in one step',
    'No card needed to start',
  ],
  quote: {
    text: 'We set it up on a Friday and ran our Monday planning in it. Nobody asked to go back.',
    name: 'Imani Okafor',
    role: 'Head of Product, Lumen',
  },
}

const defaultLabels: Auth02Labels = {
  name: 'Full name',
  namePlaceholder: 'Ada Lovelace',
  email: 'Work email',
  emailPlaceholder: 'you@company.com',
  password: 'Password',
  terms: 'I agree to the {terms} and {privacy}.',
  termsLink: 'Terms',
  privacyLink: 'Privacy Policy',
  submit: 'Create account',
  pending: 'Creating account…',
  divider: 'or sign up with email',
  continueWith: 'Continue with',
  weakPassword: 'Your password needs to meet every rule below it.',
  mustAccept: 'Accept the terms to create an account.',
  error: 'We could not create your account. Try again in a moment.',
}

const linkClass =
  'rounded-sm font-medium text-foreground underline underline-offset-4 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50'

/**
 * A sign up screen: name, email and a password with a live strength meter and a checklist,
 * a terms box, and provider buttons on top. On a wide container a panel of slowly melting
 * color sits beside the form, with the pitch and a customer quote on frosted glass so the
 * words stay readable whatever the colors do.
 */
function Auth02({
  brand = { name: 'Acme', href: '#' },
  title = 'Create your account',
  description = 'Start free. Invite your team when you are ready.',
  onSubmit,
  providers = defaultProviders,
  onProvider,
  termsHref = '#terms',
  privacyHref = '#privacy',
  signIn = { prompt: 'Already have an account?', label: 'Sign in', href: '#' },
  panel = defaultPanel,
  colors,
  labels: labelsProp,
  className,
  ...props
}: Auth02Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const headingId = React.useId()
  const panelId = React.useId()
  const nameId = React.useId()
  const emailId = React.useId()
  const passwordId = React.useId()
  const termsId = React.useId()
  const errorId = React.useId()
  const [password, setPassword] = React.useState('')
  const [accepted, setAccepted] = React.useState(false)
  const [pending, setPending] = React.useState(false)
  // Which field the error belongs to, so only that one is marked invalid.
  const [error, setError] = React.useState<{ field?: 'password' | 'terms'; text: string } | null>(
    null,
  )

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (pending) return
    if (!defaultPasswordRules.every((rule) => rule.test(password))) {
      setError({ field: 'password', text: labels.weakPassword })
      return
    }
    if (!accepted) {
      setError({ field: 'terms', text: labels.mustAccept })
      return
    }
    const data = new FormData(event.currentTarget)
    setError(null)
    setPending(true)
    try {
      await onSubmit?.({
        name: String(data.get('name') ?? '').trim(),
        email: String(data.get('email') ?? '').trim(),
        password,
      })
    } catch (err) {
      setError({ text: err instanceof Error && err.message ? err.message : labels.error })
    } finally {
      setPending(false)
    }
  }

  const [beforeTerms = '', between = '', afterPrivacy = ''] =
    labels.terms.split(/\{terms\}|\{privacy\}/)

  return (
    <section
      data-slot="block-auth-02"
      aria-labelledby={headingId}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div
        className={cn(
          'mx-auto grid max-w-6xl gap-6 p-3',
          panel && '@4xl:grid-cols-[1fr_1.1fr] @4xl:items-stretch',
        )}
      >
        {panel && (
          <aside
            aria-labelledby={panelId}
            className="relative isolate hidden overflow-hidden rounded-2xl @4xl:flex @4xl:min-h-[40rem] @4xl:flex-col @4xl:justify-between @4xl:gap-6 @4xl:p-6"
          >
            <MeshGradient colors={colors} className="-z-10" />
            <GlassCard className="p-8">
              <p id={panelId} className="text-balance font-semibold text-title">
                {panel.title}
              </p>
              {panel.benefits && panel.benefits.length > 0 && (
                <ul className="mt-6 grid gap-3">
                  {panel.benefits.map((benefit) => (
                    <li key={benefit} className="flex items-start gap-3">
                      <span
                        aria-hidden
                        className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-foreground text-background"
                      >
                        <CheckIcon className="size-3" strokeWidth={3} />
                      </span>
                      {benefit}
                    </li>
                  ))}
                </ul>
              )}
            </GlassCard>
            {panel.quote && (
              <GlassCard depth={2} className="p-6">
                <figure>
                  <blockquote className="text-pretty leading-relaxed">
                    {panel.quote.text}
                  </blockquote>
                  <figcaption className="mt-4 text-sm">
                    <span className="font-medium">{panel.quote.name}</span>
                    {panel.quote.role && (
                      <span className="text-muted-foreground"> · {panel.quote.role}</span>
                    )}
                  </figcaption>
                </figure>
              </GlassCard>
            )}
          </aside>
        )}

        <div className="flex flex-col px-3 py-10 @md:px-6 @3xl:py-16">
          <a
            href={brand.href ?? '/'}
            className="relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))] flex w-fit items-center gap-2 rounded-md font-semibold text-subheading outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            <span
              aria-hidden
              className="flex size-8 items-center justify-center overflow-hidden rounded-lg bg-linear-to-br from-primary to-primary/70 text-primary-foreground shadow-sm [&_svg]:size-4"
            >
              {brand.logo ?? brand.name.charAt(0)}
            </span>
            {brand.name}
          </a>

          <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center pt-12">
            <h1 id={headingId} className="text-title">
              {title}
            </h1>
            {description && <p className="mt-2 text-muted-foreground">{description}</p>}

            {providers.length > 0 && (
              <>
                <div className={cn('mt-8 grid gap-3', providers.length > 1 && '@md:grid-cols-2')}>
                  {providers.map(({ id, label, icon: Icon }) => (
                    <Button
                      key={id}
                      type="button"
                      variant="outline"
                      size="lg"
                      disabled={pending}
                      aria-label={`${labels.continueWith} ${label}`}
                      onClick={() => onProvider?.(id)}
                    >
                      {Icon ? (
                        <Icon aria-hidden />
                      ) : (
                        <span
                          aria-hidden
                          data-initial={label.charAt(0)}
                          className="flex size-4 items-center justify-center font-bold text-[0.8rem] leading-none before:content-[attr(data-initial)]"
                        />
                      )}
                      {label}
                    </Button>
                  ))}
                </div>
                <div className="mt-6 flex items-center gap-3 text-caption text-muted-foreground">
                  <span aria-hidden className="h-px flex-1 bg-border" />
                  {labels.divider}
                  <span aria-hidden className="h-px flex-1 bg-border" />
                </div>
              </>
            )}

            <form
              onSubmit={submit}
              aria-busy={pending || undefined}
              className={cn('flex flex-col gap-5', providers.length > 0 ? 'mt-6' : 'mt-8')}
            >
              <div className="flex flex-col gap-2">
                <Label htmlFor={nameId}>{labels.name}</Label>
                <Input
                  id={nameId}
                  name="name"
                  required
                  autoComplete="name"
                  placeholder={labels.namePlaceholder}
                  className="h-10"
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor={emailId}>{labels.email}</Label>
                <Input
                  id={emailId}
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder={labels.emailPlaceholder}
                  className="h-10"
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor={passwordId}>{labels.password}</Label>
                <PasswordField
                  id={passwordId}
                  name="password"
                  required
                  strength
                  rules
                  value={password}
                  onValueChange={(value) => {
                    setPassword(value)
                    if (error?.field === 'password') setError(null)
                  }}
                  aria-invalid={error?.field === 'password' || undefined}
                  aria-describedby={error?.field === 'password' ? errorId : undefined}
                  inputClassName="h-10"
                />
              </div>
              <div className="flex items-start gap-3">
                <Checkbox
                  id={termsId}
                  checked={accepted}
                  onCheckedChange={(checked) => {
                    setAccepted(checked === true)
                    if (error?.field === 'terms') setError(null)
                  }}
                  aria-invalid={error?.field === 'terms' || undefined}
                  aria-describedby={error?.field === 'terms' ? errorId : undefined}
                  className="mt-0.5"
                />
                <Label
                  htmlFor={termsId}
                  className="block font-normal text-muted-foreground leading-snug"
                >
                  {beforeTerms}
                  <a href={termsHref} className={linkClass}>
                    {labels.termsLink}
                  </a>
                  {between}
                  <a href={privacyHref} className={linkClass}>
                    {labels.privacyLink}
                  </a>
                  {afterPrivacy}
                </Label>
              </div>
              {error && (
                <p
                  id={errorId}
                  role="alert"
                  className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-destructive text-sm"
                >
                  {error.text}
                </p>
              )}
              <Button type="submit" size="lg" loading={pending} className="w-full">
                {pending ? labels.pending : labels.submit}
              </Button>
            </form>

            {signIn && (
              <p className="mt-8 text-center text-muted-foreground text-sm">
                {signIn.prompt}{' '}
                <a
                  href={signIn.href}
                  className="rounded-sm font-medium text-foreground underline-offset-4 outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50"
                >
                  {signIn.label}
                </a>
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

export { Auth02 }
