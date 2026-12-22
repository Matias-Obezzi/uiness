'use client'

import { ArrowRightIcon, CheckIcon, ShieldCheckIcon } from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { GlassCard } from '@/components/ui/glass-card'
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSeparator,
  InputOTPSlot,
  REGEXP_ONLY_DIGITS,
  REGEXP_ONLY_DIGITS_AND_CHARS,
} from '@/components/ui/input-otp'
import { Label } from '@/components/ui/label'
import { SegmentedControl, SegmentedControlItem } from '@/components/ui/segmented-control'
import { TopoBackground } from '@/components/ui/topo-background'
import { cn } from '@/lib/utils'

export type Auth04Method = 'app' | 'backup'

export interface Auth04Values {
  method: Auth04Method
  code: string
  /** Whether "Trust this device" was ticked. */
  trust: boolean
}

export interface Auth04Labels {
  title: string
  /** `{email}` is replaced with the account address. */
  signedInAs: string
  notYou: string
  method: string
  app: string
  backup: string
  appDescription: string
  backupDescription: string
  appCode: string
  backupCode: string
  /** `{seconds}` is replaced with the time left on the current code. */
  refreshesIn: string
  trust: string
  verify: string
  verifying: string
  /** Shown when `onVerify` throws without a message of its own. */
  invalid: string
  lostAccess: string
  doneTitle: string
  doneDescription: string
  continue: string
}

export interface Auth04Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** The account being verified, shown at the top of the card. */
  email?: string
  /** Where "Not you?" goes. `null` hides it. */
  switchHref?: string | null
  /** Checks the code. Throw to reject it: the field shakes, clears and shows the message. */
  onVerify?: (values: Auth04Values) => void | Promise<void>
  /** Where "Continue" goes once verified. */
  continueHref?: string
  /** Where "Lost access to your device?" goes. `null` hides it. */
  recoveryHref?: string | null
  /** Seconds each authenticator code lives, for the ring. `0` hides it. Default 30. */
  period?: number
  defaultMethod?: Auth04Method
  /** Start on the verified screen, for previews and tests. */
  defaultDone?: boolean
  labels?: Partial<Auth04Labels>
}

const defaultLabels: Auth04Labels = {
  title: 'Two-step verification',
  signedInAs: 'Signing in as {email}',
  notYou: 'Not you?',
  method: 'Verification method',
  app: 'Authenticator',
  backup: 'Backup code',
  appDescription: 'Enter the six digit code from your authenticator app.',
  backupDescription:
    'Enter one of the eight character backup codes you saved when you set this up.',
  appCode: 'Authenticator code',
  backupCode: 'Backup code',
  refreshesIn: 'New code in {seconds}s',
  trust: 'Trust this device for 30 days',
  verify: 'Verify',
  verifying: 'Checking…',
  invalid: 'That code did not work. Try the newest one.',
  lostAccess: 'Lost access to your device?',
  doneTitle: 'Verified',
  doneDescription: 'Your account is unlocked on this device.',
  continue: 'Continue',
}

const LENGTH: Record<Auth04Method, number> = { app: 6, backup: 8 }

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))
const fill = (template: string, values: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ''))

const reducedMotion = () =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

const link =
  'relative rounded-sm font-medium text-foreground underline-offset-4 outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50 pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))]'

/** Seconds left on the current time based code, ticking once a second. */
function useCodeClock(period: number) {
  const [left, setLeft] = React.useState(period)
  React.useEffect(() => {
    if (!period) return
    const tick = () => setLeft(period - (Math.floor(Date.now() / 1000) % period))
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [period])
  return left
}

/**
 * The second step of a sign in: a frosted card over a slowly drifting contour map. It asks for
 * the code from an authenticator app, with a ring that shows how long the current code lives,
 * or for one of the saved backup codes. Filling the last box checks it; a wrong code shakes
 * the field and clears it. The device can be trusted for later, and a verified screen ends it.
 */
function Auth04({
  email = 'ada@example.com',
  switchHref = '#',
  onVerify = () => wait(700),
  continueHref = '#',
  recoveryHref = '#',
  period = 30,
  defaultMethod = 'app',
  defaultDone = false,
  labels: labelsProp,
  className,
  ...props
}: Auth04Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const headingId = React.useId()
  const descriptionId = React.useId()
  const errorId = React.useId()
  const trustId = React.useId()
  const [method, setMethod] = React.useState<Auth04Method>(defaultMethod)
  const [code, setCode] = React.useState('')
  const [trust, setTrust] = React.useState(false)
  const [pending, setPending] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [done, setDone] = React.useState(defaultDone)
  // A fresh field after a wrong code: the field only reports completion once per fill.
  const [attempt, setAttempt] = React.useState(0)
  const otpRef = React.useRef<HTMLDivElement>(null)
  const doneRef = React.useRef<HTMLHeadingElement>(null)
  const left = useCodeClock(period)
  const length = LENGTH[method]

  React.useEffect(() => {
    if (attempt > 0) otpRef.current?.querySelector('input')?.focus()
  }, [attempt])

  React.useEffect(() => {
    if (done && !defaultDone) doneRef.current?.focus()
  }, [done, defaultDone])

  const shake = () => {
    const el = otpRef.current
    if (!el || typeof el.animate !== 'function' || reducedMotion()) return
    el.animate(
      [
        { transform: 'translateX(0)' },
        { transform: 'translateX(-8px)' },
        { transform: 'translateX(7px)' },
        { transform: 'translateX(-5px)' },
        { transform: 'translateX(3px)' },
        { transform: 'translateX(0)' },
      ],
      { duration: 400, easing: 'ease-out' },
    )
  }

  const verify = async (value: string) => {
    if (pending || value.length < length) return
    setError(null)
    setPending(true)
    try {
      await onVerify({ method, code: value, trust })
      setDone(true)
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : labels.invalid)
      setCode('')
      setAttempt((n) => n + 1)
      shake()
    } finally {
      setPending(false)
    }
  }

  const slot = (index: number) => (
    <InputOTPSlot
      key={index}
      index={index}
      className={cn(
        method === 'app' ? 'size-11 text-lg' : 'h-11 w-8 font-mono text-base',
        error && 'border-destructive/60',
      )}
    />
  )
  const half = length / 2

  return (
    <section
      data-slot="block-auth-04"
      data-state={done ? 'done' : method}
      aria-labelledby={headingId}
      className={cn('@container w-full', className)}
      {...props}
    >
      <TopoBackground className="flex min-h-[40rem] items-center justify-center bg-muted/30 px-4 py-16">
        <GlassCard depth={2} className="w-full max-w-sm p-6 text-left @md:p-8">
          {done ? (
            <div className="flex flex-col items-center text-center">
              <span
                aria-hidden
                className="mb-5 flex size-14 items-center justify-center rounded-full bg-emerald-500 text-white zoom-in-50 animate-in duration-(--duration-slow,300ms) ease-(--easing-spring,ease-out) motion-reduce:animate-none"
              >
                <CheckIcon className="size-7" strokeWidth={3} />
              </span>
              <h1 id={headingId} ref={doneRef} tabIndex={-1} className="text-heading outline-none">
                {labels.doneTitle}
              </h1>
              <p className="mt-2 text-muted-foreground text-sm">{labels.doneDescription}</p>
              <Button asChild size="lg" className="mt-6 w-full">
                <a href={continueHref}>
                  {labels.continue}
                  <ArrowRightIcon aria-hidden />
                </a>
              </Button>
            </div>
          ) : (
            <>
              <span
                aria-hidden
                className="flex size-11 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm"
              >
                <ShieldCheckIcon className="size-5" />
              </span>
              <h1 id={headingId} className="mt-5 text-heading">
                {labels.title}
              </h1>
              <p className="mt-1 flex flex-wrap gap-x-1.5 text-muted-foreground text-sm">
                <span className="min-w-0 truncate">{fill(labels.signedInAs, { email })}</span>
                {switchHref && (
                  <a href={switchHref} className={link}>
                    {labels.notYou}
                  </a>
                )}
              </p>

              <SegmentedControl
                aria-label={labels.method}
                fullWidth
                value={method}
                onValueChange={(next) => {
                  setMethod(next as Auth04Method)
                  setCode('')
                  setError(null)
                }}
                className="mt-6"
              >
                <SegmentedControlItem value="app">{labels.app}</SegmentedControlItem>
                <SegmentedControlItem value="backup">{labels.backup}</SegmentedControlItem>
              </SegmentedControl>

              <form
                noValidate
                onSubmit={(e) => {
                  e.preventDefault()
                  void verify(code)
                }}
                className="mt-5 flex flex-col gap-4"
              >
                <p id={descriptionId} className="text-pretty text-muted-foreground text-sm">
                  {method === 'app' ? labels.appDescription : labels.backupDescription}
                </p>
                <div ref={otpRef} className="flex justify-center">
                  <InputOTP
                    key={`${method}-${attempt}`}
                    maxLength={length}
                    pattern={method === 'app' ? REGEXP_ONLY_DIGITS : REGEXP_ONLY_DIGITS_AND_CHARS}
                    uppercase={method === 'backup'}
                    autoComplete={method === 'app' ? 'one-time-code' : 'off'}
                    value={code}
                    onValueChange={(value) => {
                      setCode(value)
                      if (error) setError(null)
                    }}
                    onComplete={(value) => void verify(value)}
                    disabled={pending}
                    aria-label={method === 'app' ? labels.appCode : labels.backupCode}
                    aria-invalid={error ? true : undefined}
                    aria-describedby={error ? `${descriptionId} ${errorId}` : descriptionId}
                  >
                    <InputOTPGroup>{Array.from({ length: half }, (_, i) => slot(i))}</InputOTPGroup>
                    <InputOTPSeparator />
                    <InputOTPGroup>
                      {Array.from({ length: half }, (_, i) => slot(half + i))}
                    </InputOTPGroup>
                  </InputOTP>
                </div>

                <div className="flex min-h-5 items-center justify-between gap-3 text-sm">
                  {error ? (
                    <p id={errorId} role="alert" className="text-destructive">
                      {error}
                    </p>
                  ) : method === 'app' && period > 0 ? (
                    <p className="flex items-center gap-2 text-muted-foreground tabular-nums">
                      <svg aria-hidden viewBox="0 0 20 20" className="size-4 -rotate-90">
                        <circle
                          cx="10"
                          cy="10"
                          r="8"
                          fill="none"
                          strokeWidth="2.5"
                          className="stroke-muted"
                        />
                        <circle
                          cx="10"
                          cy="10"
                          r="8"
                          fill="none"
                          strokeWidth="2.5"
                          pathLength={period}
                          strokeDasharray={period}
                          strokeDashoffset={period - left}
                          strokeLinecap="round"
                          className={cn(
                            'transition-[stroke-dashoffset] duration-1000 ease-linear motion-reduce:transition-none',
                            left <= 5 ? 'stroke-amber-500' : 'stroke-primary',
                          )}
                        />
                      </svg>
                      {fill(labels.refreshesIn, { seconds: left })}
                    </p>
                  ) : null}
                </div>

                <div className="flex items-center gap-3">
                  <Checkbox
                    id={trustId}
                    checked={trust}
                    onCheckedChange={(checked) => setTrust(checked === true)}
                  />
                  <Label htmlFor={trustId} className="font-normal">
                    {labels.trust}
                  </Label>
                </div>

                <Button
                  type="submit"
                  size="lg"
                  loading={pending}
                  disabled={code.length < length}
                  className="w-full"
                >
                  {pending ? labels.verifying : labels.verify}
                </Button>
              </form>

              {recoveryHref && (
                <p className="mt-6 text-center text-sm">
                  <a
                    href={recoveryHref}
                    className={cn(link, 'font-normal text-muted-foreground hover:text-foreground')}
                  >
                    {labels.lostAccess}
                  </a>
                </p>
              )}
            </>
          )}
        </GlassCard>
      </TopoBackground>
    </section>
  )
}

export { Auth04 }
