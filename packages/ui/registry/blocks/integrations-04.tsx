'use client'

import { ArrowLeftIcon, CheckIcon, LockIcon } from 'lucide-react'
import * as React from 'react'
import { AnimatedBeam } from '@/components/ui/animated-beam'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { Stepper } from '@/components/ui/stepper'
import { cn } from '@/lib/utils'

export interface ConnectApp {
  name: string
  /** What it will be allowed to do, one line each, shown before authorizing. */
  permissions: string[]
  /** How many records the first sync brings over. Default 1,200. */
  records?: number
  /** Letters on the logo. Defaults to the first letter of the name. */
  letter?: string
  /** Any CSS color for the logo. Defaults to the chart colors in turn. */
  color?: string
}

export interface Integrations04Labels {
  /** The three steps, in the stepper. */
  steps: [string, string, string]
  pick: string
  /** The button on each app. */
  connect: (app: string) => string
  /** Heading of the authorize step. */
  wants: (product: string, app: string) => string
  authorize: string
  back: string
  /** The line under the bar while syncing. */
  syncing: (done: number, total: number) => string
  /** Name of the progress bar. */
  progress: string
  connected: (app: string) => string
  synced: (count: number) => string
  again: string
}

export interface Integrations04Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** An optional small line above the heading. Off unless you pass one. */
  eyebrow?: React.ReactNode | null
  title?: React.ReactNode
  description?: React.ReactNode | null
  /** The product the apps connect to. */
  product?: { name: string; letter?: string }
  /** The apps offered in the first step. */
  apps?: ConnectApp[]
  labels?: Partial<Integrations04Labels>
}

const defaultApps: ConnectApp[] = [
  { name: 'Relay', permissions: ['Read your channel list', 'Post messages as the app'] },
  { name: 'Forge', permissions: ['Read repositories you pick', 'Comment on pull requests'] },
  { name: 'Northstar', permissions: ['Read and edit contacts', 'Read deals'], records: 3400 },
  { name: 'Tally', permissions: ['Read project activity'], records: 860 },
  { name: 'Vaultbox', permissions: ['Read files you share', 'Create links'] },
  { name: 'Quill', permissions: ['Read docs you link'], records: 240 },
]

const defaultLabels: Integrations04Labels = {
  steps: ['Pick an app', 'Authorize', 'Sync'],
  pick: 'Which tool do you want to connect?',
  connect: (app) => `Connect ${app}`,
  wants: (product, app) => `${product} wants to connect to ${app}`,
  authorize: 'Authorize',
  back: 'Back',
  syncing: (done, total) => `${done.toLocaleString()} of ${total.toLocaleString()} records`,
  progress: 'First sync',
  connected: (app) => `${app} is connected`,
  synced: (count) => `${count.toLocaleString()} records synced. New ones follow as they happen.`,
  again: 'Connect another',
}

const palette = [
  'var(--chart-1)',
  'var(--chart-2)',
  'var(--chart-3)',
  'var(--chart-4)',
  'var(--chart-5)',
]

/**
 * "Connected in three steps", shown by doing it: pick an app, read what it will be allowed to
 * do and authorize it, then watch the first sync fill up with light running between the two
 * logos. Each step moves the focus to its heading, so a keyboard or screen reader follows along.
 * Nothing is really connected; it is a demonstration.
 */
function Integrations04({
  eyebrow,
  title = 'Connected in three steps',
  description = 'No keys to copy and no code to write. Pick a tool, say yes and your data is there in seconds.',
  product = { name: 'Lumen' },
  apps = defaultApps,
  labels: labelsProp,
  className,
  ...props
}: Integrations04Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const headingId = React.useId()
  // 0 pick, 1 authorize, 2 sync, 3 done.
  const [step, setStep] = React.useState(0)
  const [picked, setPicked] = React.useState(0)
  const [progress, setProgress] = React.useState(0)
  const panelHeading = React.useRef<HTMLHeadingElement>(null)
  const moved = React.useRef(false)
  const stage = React.useRef<HTMLDivElement>(null)
  const appLogo = React.useRef<HTMLSpanElement>(null)
  const productLogo = React.useRef<HTMLSpanElement>(null)

  const colored = apps.map((app, i) => ({
    ...app,
    color: app.color ?? palette[i % palette.length],
  }))
  const app = colored[picked]
  const total = app?.records ?? 1200

  const go = (next: number) => {
    moved.current = true
    setStep(next)
  }

  // The panel is replaced at each step, so the focus follows to its heading instead of the page.
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs for every new step
  React.useEffect(() => {
    if (moved.current) panelHeading.current?.focus()
  }, [step])

  React.useEffect(() => {
    if (step !== 2) return
    let done = 0
    const timer = setInterval(() => {
      done = Math.min(100, done + 4)
      setProgress(done)
      if (done === 100) {
        moved.current = true
        setStep(3)
      }
    }, 70)
    return () => clearInterval(timer)
  }, [step])

  const heading = 'text-balance font-semibold text-lg outline-none'
  const pair = (beam: boolean) =>
    app && (
      <div
        ref={stage}
        className="relative isolate mx-auto flex w-full max-w-64 items-center justify-between"
      >
        {beam ? (
          <AnimatedBeam
            containerRef={stage}
            fromRef={appLogo}
            toRef={productLogo}
            duration={1}
            pulse={0.4}
            className="-z-10"
          />
        ) : (
          <span
            aria-hidden
            className="absolute inset-x-14 top-1/2 -z-10 border-t-2 border-dashed"
          />
        )}
        <Logo ref={appLogo} letter={app.letter ?? app.name.charAt(0)} color={app.color} />
        <Logo
          ref={productLogo}
          letter={product.letter ?? product.name.charAt(0)}
          className="border-transparent bg-primary text-primary-foreground"
        />
      </div>
    )

  return (
    <section
      data-slot="block-integrations-04"
      aria-labelledby={headingId}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 @md:px-6 @3xl:grid-cols-[1fr_1.1fr] @3xl:gap-16 @3xl:py-24">
        <div className="max-w-xl">
          {eyebrow != null && (
            <p className="mb-3 text-eyebrow text-muted-foreground uppercase">{eyebrow}</p>
          )}
          <h2 id={headingId} className="text-balance text-title">
            {title}
          </h2>
          {description != null && (
            <p className="mt-4 text-pretty text-lead text-muted-foreground">{description}</p>
          )}
        </div>

        <div className="rounded-3xl border bg-card p-5 text-card-foreground shadow-sm @md:p-8">
          <Stepper
            value={step}
            steps={labels.steps.map((title) => ({ title }))}
            clickable={false}
          />

          <div
            key={step}
            data-slot="integrations-connect-panel"
            data-step={step}
            className="mt-8 flex min-h-72 animate-in flex-col fade-in-0 slide-in-from-bottom-2 duration-300 motion-reduce:animate-none"
          >
            {step === 0 && (
              <>
                <h3 ref={panelHeading} tabIndex={-1} className={heading}>
                  {labels.pick}
                </h3>
                <ul className="mt-5 grid grid-cols-2 gap-3 @lg:grid-cols-3">
                  {colored.map((item, i) => (
                    <li key={item.name}>
                      <button
                        type="button"
                        aria-label={labels.connect(item.name)}
                        onClick={() => {
                          setPicked(i)
                          go(1)
                        }}
                        className="flex w-full flex-col items-center gap-2 rounded-2xl border p-4 text-sm outline-none transition-colors duration-(--duration-fast,150ms) hover:border-primary/50 hover:bg-muted/40 focus-visible:ring-[3px] focus-visible:ring-ring/50 motion-reduce:transition-none"
                      >
                        <Logo letter={item.letter ?? item.name.charAt(0)} color={item.color} />
                        <span className="font-medium">{item.name}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            )}

            {step === 1 && app && (
              <>
                {pair(false)}
                <h3 ref={panelHeading} tabIndex={-1} className={cn(heading, 'mt-6 text-center')}>
                  {labels.wants(product.name, app.name)}
                </h3>
                <ul className="mt-5 divide-y rounded-xl border text-sm">
                  {app.permissions.map((permission) => (
                    <li key={permission} className="flex items-start gap-2.5 px-3 py-2.5">
                      <CheckIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />
                      {permission}
                    </li>
                  ))}
                </ul>
                <div className="mt-auto flex justify-between gap-3 pt-6">
                  <Button variant="ghost" onClick={() => go(0)}>
                    <ArrowLeftIcon aria-hidden />
                    {labels.back}
                  </Button>
                  <Button
                    onClick={() => {
                      setProgress(0)
                      go(2)
                    }}
                  >
                    <LockIcon aria-hidden />
                    {labels.authorize}
                  </Button>
                </div>
              </>
            )}

            {step === 2 && app && (
              <>
                {pair(true)}
                <h3 ref={panelHeading} tabIndex={-1} className={cn(heading, 'mt-6 text-center')}>
                  {labels.steps[2]}
                </h3>
                <Progress value={progress} aria-label={labels.progress} className="mt-5" />
                <p className="mt-3 text-center text-muted-foreground text-sm tabular-nums">
                  {labels.syncing(Math.round((total * progress) / 100), total)}
                </p>
              </>
            )}

            {step === 3 && app && (
              <div className="flex flex-1 flex-col items-center justify-center text-center">
                <span className="flex size-14 items-center justify-center rounded-full bg-primary text-primary-foreground">
                  <CheckIcon aria-hidden className="size-7" />
                </span>
                <h3 ref={panelHeading} tabIndex={-1} className={cn(heading, 'mt-5')}>
                  {labels.connected(app.name)}
                </h3>
                <p className="mt-2 max-w-xs text-muted-foreground text-sm">
                  {labels.synced(total)}
                </p>
                <Button variant="outline" className="mt-6" onClick={() => go(0)}>
                  {labels.again}
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

/** A made-up logo: letters in a color, on a tint of it. */
function Logo({
  letter,
  color,
  className,
  ...props
}: { letter: string; color?: string } & React.ComponentProps<'span'>) {
  return (
    <span
      aria-hidden
      className={cn(
        'flex size-12 shrink-0 items-center justify-center rounded-2xl border border-[color-mix(in_oklab,var(--logo)_35%,transparent)] bg-[color-mix(in_oklab,var(--logo)_14%,var(--background))] font-bold text-[color-mix(in_oklab,var(--logo)_70%,var(--foreground))] text-lg',
        className,
      )}
      style={{ '--logo': color } as React.CSSProperties}
      {...props}
    >
      {letter}
    </span>
  )
}

export { Integrations04 }
