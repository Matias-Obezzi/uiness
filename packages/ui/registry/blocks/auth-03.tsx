'use client'

import {
  ArrowLeftIcon,
  ExternalLinkIcon,
  FingerprintIcon,
  MailIcon,
  MailOpenIcon,
} from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Pattern } from '@/components/ui/pattern'
import { Sonar } from '@/components/ui/sonar'
import { cn } from '@/lib/utils'

export type Auth03Step = 'passkey' | 'email' | 'sent'

/** Whose product this is. The same shape as the `brand` of the other blocks. */
export interface Auth03Brand {
  name: string
  href?: string
  /** The mark above the title. Without one it shows the first letter. */
  logo?: React.ReactNode
}

export interface Auth03Labels {
  /** `{brand}` is replaced with the brand name. */
  title: string
  description: string
  passkey: string
  /** Shown while the device asks for a fingerprint, face or PIN. */
  waiting: string
  waitingHint: string
  /** Shown when `onPasskey` throws without a message of its own. */
  passkeyError: string
  useEmail: string
  emailTitle: string
  emailDescription: string
  email: string
  emailPlaceholder: string
  sendLink: string
  sending: string
  invalidEmail: string
  usePasskey: string
  sentTitle: string
  /** `{email}` is replaced with the address. */
  sentDescription: string
  /** Put before each mail app's name. */
  open: string
  resend: string
  /** `{seconds}` is replaced with the time left. */
  resendIn: string
  resent: string
  differentEmail: string
  /** Shown when `onSendLink` throws without a message of its own. */
  sendError: string
}

export interface Auth03Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  brand?: Auth03Brand
  /** Runs the passkey ceremony, e.g. `navigator.credentials.get`. Throw when it fails or is cancelled. */
  onPasskey?: () => void | Promise<void>
  /** Sends the sign in link, and again for a resend. Throw to show an error. */
  onSendLink?: (email: string) => void | Promise<void>
  /** Shortcuts to webmail on the sent step. An empty list hides them. */
  mailApps?: { label: string; href: string }[]
  /** Seconds before the link can be sent again. Default 30. */
  resendAfter?: number
  /** Start on a given step, for previews, tests, or devices without passkeys. */
  defaultStep?: Auth03Step
  defaultEmail?: string
  /** The line at the bottom. `null` hides it. */
  footer?: React.ReactNode | null
  labels?: Partial<Auth03Labels>
}

const defaultLabels: Auth03Labels = {
  title: 'Sign in to {brand}',
  description: 'Use the fingerprint, face or screen lock you already use to unlock this device.',
  passkey: 'Sign in with a passkey',
  waiting: 'Waiting for your device…',
  waitingHint: 'Follow the prompt from your browser or phone.',
  passkeyError: 'That did not work. Try again, or get a link by email.',
  useEmail: 'Email me a sign in link instead',
  emailTitle: 'Get a sign in link',
  emailDescription: 'We will email you a link that signs you in. No password needed.',
  email: 'Email',
  emailPlaceholder: 'you@company.com',
  sendLink: 'Send link',
  sending: 'Sending…',
  invalidEmail: 'Enter an email address like name@company.com.',
  usePasskey: 'Use a passkey',
  sentTitle: 'Check your inbox',
  sentDescription: 'We sent a sign in link to {email}. It works once and expires in 15 minutes.',
  open: 'Open',
  resend: 'Send it again',
  resendIn: 'Send again in {seconds}s',
  resent: 'A new link is on its way.',
  differentEmail: 'Use a different email',
  sendError: 'We could not send the link. Try again in a moment.',
}

const defaultMailApps = [
  { label: 'Gmail', href: 'https://mail.google.com/mail/u/0/#inbox' },
  { label: 'Outlook', href: 'https://outlook.live.com/mail/0/inbox' },
]

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))
const fill = (template: string, values: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ''))

const quiet =
  'mx-auto inline-flex items-center gap-1.5 rounded-md px-1 text-muted-foreground text-sm outline-none transition-colors hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))]'

/**
 * A passkey first sign in, with no card around it. One large button starts the passkey; while
 * the device asks for a fingerprint or face, rings pulse out from it. When that fails, or the
 * person has no passkey yet, the fallback is a sign in link by email, ending on a "check your
 * inbox" screen with shortcuts to webmail and a resend that waits a moment.
 */
function Auth03({
  brand = { name: 'Acme', href: '#' },
  onPasskey = () => wait(1200),
  onSendLink = () => wait(700),
  mailApps = defaultMailApps,
  resendAfter = 30,
  defaultStep = 'passkey',
  defaultEmail = '',
  footer = 'Passkeys are stored by your device and never leave it.',
  labels: labelsProp,
  className,
  ...props
}: Auth03Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const headingId = React.useId()
  const emailId = React.useId()
  const errorId = React.useId()
  const [step, setStep] = React.useState<Auth03Step>(defaultStep)
  const [email, setEmail] = React.useState(defaultEmail)
  const [pending, setPending] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [notice, setNotice] = React.useState<string | null>(null)
  const [left, setLeft] = React.useState(defaultStep === 'sent' ? resendAfter : 0)
  const stepRef = React.useRef<HTMLDivElement>(null)
  // The first step neither animates in nor takes focus; later ones do both.
  const [moved, setMoved] = React.useState(false)

  React.useEffect(() => {
    if (left <= 0) return
    const id = setTimeout(() => setLeft((s) => s - 1), 1000)
    return () => clearTimeout(id)
  }, [left])

  // biome-ignore lint/correctness/useExhaustiveDependencies: runs when the step changes
  React.useEffect(() => {
    // The field when the step has one, else its heading, so focus never falls back to the page.
    const el = stepRef.current
    if (moved) (el?.querySelector('input') ?? el?.querySelector('h1'))?.focus()
  }, [step, moved])

  const go = (next: Auth03Step) => {
    setMoved(true)
    setError(null)
    setNotice(null)
    setStep(next)
  }

  const passkey = async () => {
    if (pending) return
    setError(null)
    setPending(true)
    try {
      await onPasskey()
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : labels.passkeyError)
    } finally {
      setPending(false)
    }
  }

  const send = async (event?: React.FormEvent<HTMLFormElement>) => {
    event?.preventDefault()
    if (pending) return
    const value = email.trim()
    if (!EMAIL.test(value)) {
      setError(labels.invalidEmail)
      return
    }
    setError(null)
    setPending(true)
    try {
      await onSendLink(value)
      setEmail(value)
      setLeft(resendAfter)
      if (step === 'sent') setNotice(labels.resent)
      else go('sent')
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : labels.sendError)
    } finally {
      setPending(false)
    }
  }

  const title =
    step === 'passkey'
      ? fill(labels.title, { brand: brand.name })
      : step === 'email'
        ? labels.emailTitle
        : labels.sentTitle

  const errorText = error && (
    <p id={errorId} role="alert" className="text-destructive text-sm">
      {error}
    </p>
  )

  return (
    <section
      data-slot="block-auth-03"
      data-step={step}
      aria-labelledby={headingId}
      aria-busy={pending || undefined}
      className={cn('@container relative isolate w-full overflow-hidden', className)}
      {...props}
    >
      <Pattern variant="dots" size={22} fadeAt="50% 35%" className="-z-10 text-foreground/15" />
      <div className="mx-auto flex min-h-[36rem] max-w-sm flex-col items-center justify-center px-4 py-16 text-center @3xl:py-24">
        <div
          key={step}
          ref={stepRef}
          className={cn(
            'flex w-full flex-col items-center',
            moved &&
              'fade-in-0 zoom-in-95 animate-in duration-(--duration-slow,300ms) ease-(--easing-emphasized,ease-out) motion-reduce:animate-none',
          )}
        >
          {step === 'passkey' && (
            <>
              <Sonar
                rings={3}
                duration={2.4}
                scale={1.9}
                className={cn(
                  'mb-10 text-primary/50 [&>[data-slot=sonar-rings]]:transition-opacity [&>[data-slot=sonar-rings]]:duration-(--duration-normal,200ms)',
                  // The rings only show while the device is asking.
                  !pending && '[&>[data-slot=sonar-rings]]:opacity-0',
                )}
              >
                <span
                  aria-hidden
                  className={cn(
                    'flex size-24 items-center justify-center rounded-full border bg-card text-primary shadow-sm transition-[scale,box-shadow] duration-(--duration-normal,200ms) motion-reduce:transition-none',
                    pending && 'scale-105 shadow-lg shadow-primary/20',
                  )}
                >
                  {brand.logo ? (
                    <span className="[&_svg]:size-10">{brand.logo}</span>
                  ) : (
                    <FingerprintIcon className="size-11" strokeWidth={1.5} />
                  )}
                </span>
              </Sonar>
              <h1 id={headingId} tabIndex={-1} className="text-title outline-none">
                {title}
              </h1>
              <p aria-live="polite" className="mt-3 min-h-12 text-pretty text-muted-foreground">
                {pending ? labels.waitingHint : labels.description}
              </p>
              <Button
                type="button"
                size="lg"
                loading={pending}
                onClick={() => void passkey()}
                aria-describedby={error ? errorId : undefined}
                className="mt-8 h-12 w-full text-base"
              >
                {!pending && <FingerprintIcon aria-hidden />}
                {pending ? labels.waiting : labels.passkey}
              </Button>
              <div className="mt-4 min-h-5">{errorText}</div>
              <button type="button" onClick={() => go('email')} className={cn(quiet, 'mt-4')}>
                <MailIcon aria-hidden className="size-4" />
                {labels.useEmail}
              </button>
            </>
          )}

          {step === 'email' && (
            <>
              <span
                aria-hidden
                className="mb-8 flex size-16 items-center justify-center rounded-2xl border bg-card text-primary shadow-sm"
              >
                <MailIcon className="size-7" strokeWidth={1.5} />
              </span>
              <h1 id={headingId} tabIndex={-1} className="text-title outline-none">
                {title}
              </h1>
              <p className="mt-3 text-pretty text-muted-foreground">{labels.emailDescription}</p>
              <form
                noValidate
                onSubmit={send}
                className="mt-8 flex w-full flex-col gap-4 text-left"
              >
                <div className="flex flex-col gap-2">
                  <Label htmlFor={emailId}>{labels.email}</Label>
                  <Input
                    id={emailId}
                    name="email"
                    type="email"
                    // `webauthn` lets the browser offer saved passkeys right in the field.
                    autoComplete="username webauthn"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value)
                      if (error) setError(null)
                    }}
                    placeholder={labels.emailPlaceholder}
                    aria-invalid={error ? true : undefined}
                    aria-describedby={error ? errorId : undefined}
                    className="h-11"
                  />
                </div>
                {errorText}
                <Button type="submit" size="lg" loading={pending} className="h-11 w-full">
                  {pending ? labels.sending : labels.sendLink}
                </Button>
              </form>
              <button type="button" onClick={() => go('passkey')} className={cn(quiet, 'mt-6')}>
                <FingerprintIcon aria-hidden className="size-4" />
                {labels.usePasskey}
              </button>
            </>
          )}

          {step === 'sent' && (
            <>
              <span
                aria-hidden
                className="relative mb-8 flex size-20 items-center justify-center rounded-3xl bg-primary text-primary-foreground shadow-lg shadow-primary/25"
              >
                <MailOpenIcon className="size-9" strokeWidth={1.5} />
                <span className="absolute -top-1 -right-1 size-4 rounded-full border-2 border-background bg-emerald-500" />
              </span>
              <h1 id={headingId} tabIndex={-1} className="text-title outline-none">
                {title}
              </h1>
              <p className="mt-3 text-pretty text-muted-foreground">
                {fill(labels.sentDescription, { email })}
              </p>
              {mailApps.length > 0 && (
                <div
                  className={cn('mt-8 grid w-full gap-3', mailApps.length > 1 && '@xs:grid-cols-2')}
                >
                  {mailApps.map((app) => (
                    <Button key={app.href} asChild variant="outline" size="lg">
                      <a href={app.href} target="_blank" rel="noopener noreferrer">
                        {labels.open} {app.label}
                        <ExternalLinkIcon aria-hidden />
                      </a>
                    </Button>
                  ))}
                </div>
              )}
              <div aria-live="polite" className="mt-6 min-h-5 text-sm">
                {errorText ?? (notice && <p className="text-muted-foreground">{notice}</p>)}
              </div>
              <button
                type="button"
                onClick={() => void send()}
                disabled={left > 0 || pending}
                className="mx-auto mt-2 rounded-md px-1 text-sm tabular-nums outline-none transition-colors enabled:font-medium enabled:underline-offset-4 enabled:hover:underline disabled:text-muted-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                {left > 0 ? fill(labels.resendIn, { seconds: left }) : labels.resend}
              </button>
              <button type="button" onClick={() => go('email')} className={cn(quiet, 'mt-4')}>
                <ArrowLeftIcon aria-hidden className="size-4" />
                {labels.differentEmail}
              </button>
            </>
          )}
        </div>

        {footer != null && (
          <p className="mt-12 max-w-xs text-balance text-caption text-muted-foreground">{footer}</p>
        )}
      </div>
    </section>
  )
}

export { Auth03 }
