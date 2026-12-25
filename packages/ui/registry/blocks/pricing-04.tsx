'use client'

import { CheckIcon, RotateCcwIcon, RotateCwIcon } from 'lucide-react'
import * as React from 'react'
import { type BillingPeriod, BillingToggle } from '@/components/ui/billing-toggle'
import { Button } from '@/components/ui/button'
import { FlipCard, FlipCardBack, FlipCardFront } from '@/components/ui/flip-card'
import { Odometer } from '@/components/ui/odometer'
import { cn } from '@/lib/utils'

export interface FlipPlan {
  name: string
  /** A short line under the name on the front. */
  tagline?: React.ReactNode
  /** Price per month for each billing period: `yearly` is the monthly price when paid for a year. */
  price: { monthly: number; yearly: number }
  /** Three or four headline facts on the front, like "10 seats". */
  highlights?: string[]
  /** The full list on the back. */
  features: string[]
  cta: { label: string; href: string }
  /** The plan you suggest: a filled front in the brand color. */
  featured?: boolean
}

export interface Pricing04Labels {
  monthly: string
  yearly: string
  /** After the price. */
  period: string
  /** Under a price of 0. */
  free: string
  /** The button that turns a card to its back. */
  details: string
  /** The button that turns it to the front again. */
  back: string
  /** The heading on the back; `{plan}` becomes the plan name. */
  includes: string
  /** The badge on the featured plan. */
  featured: string
}

export interface Pricing04Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** An optional small line above the heading. Off unless you pass one. */
  eyebrow?: React.ReactNode | null
  title?: React.ReactNode
  /** The lead under the heading. `null` hides it. */
  description?: React.ReactNode | null
  plans?: FlipPlan[]
  /** ISO 4217 code for the prices. Default `USD`. */
  currency?: string
  /** Locale for the numbers. Default `en-US`. */
  locale?: string
  /** The billing period shown first. Default `monthly`. */
  defaultBilling?: BillingPeriod
  /** Badge on the yearly option, as a fraction: `0.2` reads "Save 20%". */
  savings?: number
  /** The words around the prices; give only the ones you change. */
  labels?: Partial<Pricing04Labels>
  /** A line under the plans. `null` hides it. */
  note?: React.ReactNode | null
}

const defaultPlans: FlipPlan[] = [
  {
    name: 'Spark',
    tagline: 'Try it on a weekend project.',
    price: { monthly: 0, yearly: 0 },
    highlights: ['1 seat', '3 projects', 'Community help'],
    features: [
      'Three active projects',
      '1 GB of storage',
      'Public share links',
      'Community forum',
      '7-day history',
    ],
    cta: { label: 'Start for free', href: '#' },
  },
  {
    name: 'Flare',
    tagline: 'For small teams shipping every week.',
    price: { monthly: 29, yearly: 24 },
    highlights: ['5 seats', 'Unlimited projects', 'Priority help'],
    features: [
      'Unlimited projects',
      '100 GB of storage',
      'Private links with passwords',
      'Custom domains',
      'Priority email support',
      '1-year history',
    ],
    cta: { label: 'Start a 14-day trial', href: '#' },
    featured: true,
  },
  {
    name: 'Blaze',
    tagline: 'For companies that need control.',
    price: { monthly: 79, yearly: 64 },
    highlights: ['25 seats', 'SSO and audit log', 'Named contact'],
    features: [
      'Everything in Flare',
      '1 TB of storage',
      'Single sign-on',
      'Audit log and data export',
      'Named support contact',
      'Unlimited history',
    ],
    cta: { label: 'Talk to sales', href: '#' },
  },
]

const defaultLabels: Pricing04Labels = {
  monthly: 'Monthly',
  yearly: 'Yearly',
  period: '/ month',
  free: 'Free forever',
  details: "What's included",
  back: 'Back to price',
  includes: '{plan} includes',
  featured: 'Most popular',
}

/**
 * Plan cards that turn over in 3D: the price and a few headline facts on the front, the full
 * feature list on the back. A button on each face turns the card and takes the focus with it,
 * so keyboards never land on the hidden side. A monthly/yearly switch rolls every price. With
 * reduced motion the faces cross-fade instead of turning.
 */
function Pricing04({
  eyebrow,
  title = 'Turn a card to see everything',
  description = 'Three plans, no fine print. The price is on the front and every feature is on the back.',
  plans = defaultPlans,
  currency = 'USD',
  locale = 'en-US',
  defaultBilling = 'monthly',
  savings = 0.2,
  labels: labelsProp,
  note = 'Prices exclude tax. Switch or cancel at any time.',
  className,
  ...props
}: Pricing04Props) {
  const headingId = React.useId()
  const labels = { ...defaultLabels, ...labelsProp }
  const [billing, setBilling] = React.useState<BillingPeriod>(defaultBilling)
  const format = React.useMemo<Intl.NumberFormatOptions>(
    () => ({ style: 'currency', currency, currencyDisplay: 'narrowSymbol' }),
    [currency],
  )

  return (
    <section
      data-slot="block-pricing-04"
      aria-labelledby={headingId}
      className={cn('@container relative isolate w-full overflow-hidden', className)}
      {...props}
    >
      <div className="mx-auto max-w-6xl px-6 py-16 @3xl:py-24">
        <div className="mx-auto flex max-w-2xl flex-col items-center text-center">
          {eyebrow != null && (
            <p className="mb-3 text-eyebrow text-muted-foreground uppercase">{eyebrow}</p>
          )}
          <h2 id={headingId} className="text-balance text-title">
            {title}
          </h2>
          {description != null && (
            <p className="mt-4 text-pretty text-lead text-muted-foreground">{description}</p>
          )}
          <BillingToggle
            value={billing}
            onValueChange={setBilling}
            savings={savings || undefined}
            monthlyLabel={labels.monthly}
            yearlyLabel={labels.yearly}
            locale={locale}
            className="mt-8"
          />
        </div>

        <ul className="mx-auto mt-14 grid max-w-md gap-6 @4xl:max-w-none @4xl:auto-cols-fr @4xl:grid-flow-col">
          {plans.map((plan) => (
            <PlanCard
              key={plan.name}
              plan={plan}
              billing={billing}
              format={format}
              locale={locale}
              labels={labels}
            />
          ))}
        </ul>

        {note != null && (
          <p className="mt-10 text-center text-caption text-muted-foreground">{note}</p>
        )}
      </div>
    </section>
  )
}

function PlanCard({
  plan,
  billing,
  format,
  locale,
  labels,
}: {
  plan: FlipPlan
  billing: BillingPeriod
  format: Intl.NumberFormatOptions
  locale: string
  labels: Pricing04Labels
}) {
  const [flipped, setFlipped] = React.useState(false)
  const front = React.useRef<HTMLButtonElement>(null)
  const back = React.useRef<HTMLButtonElement>(null)
  const price = plan.price[billing]
  const free = plan.price.monthly === 0 && plan.price.yearly === 0

  // The face being left goes inert, so the focus follows to the button on the other side.
  const turn = (next: boolean) => {
    setFlipped(next)
    requestAnimationFrame(() => (next ? back : front).current?.focus())
  }

  return (
    <li
      data-featured={plan.featured || undefined}
      data-state={flipped ? 'back' : 'front'}
      className="relative"
    >
      {plan.featured && labels.featured && (
        <span className="-translate-x-1/2 -top-3 absolute left-1/2 z-(--z-raised,10) whitespace-nowrap rounded-full border bg-background px-3 py-1 font-medium text-xs shadow-sm">
          {labels.featured}
        </span>
      )}
      <FlipCard trigger="manual" flipped={flipped} className="h-full min-h-[28rem]">
        <FlipCardFront
          className={cn(
            'relative flex flex-col overflow-hidden rounded-3xl p-7',
            plan.featured &&
              'border-transparent bg-primary text-primary-foreground shadow-primary/20 shadow-xl',
          )}
        >
          {/* A soft light in the corner, so the face reads as a lit card. */}
          <div
            aria-hidden
            className={cn(
              '-top-24 -right-24 pointer-events-none absolute size-64 rounded-full blur-3xl',
              plan.featured ? 'bg-white/20' : 'bg-primary/10',
            )}
          />
          <h3 className="text-subheading">{plan.name}</h3>
          {plan.tagline && (
            <p
              className={cn(
                'mt-1.5 text-caption',
                plan.featured ? 'text-primary-foreground/80' : 'text-muted-foreground',
              )}
            >
              {plan.tagline}
            </p>
          )}
          <div className="mt-8 flex items-baseline gap-1.5">
            <Odometer
              value={price}
              locale={locale}
              format={format}
              decimals={Number.isInteger(price) ? 0 : 2}
              duration={700}
              className="font-semibold text-[3.25rem] leading-none tracking-tight"
            />
            <span
              className={cn(
                'text-caption',
                plan.featured ? 'text-primary-foreground/80' : 'text-muted-foreground',
              )}
            >
              {free ? labels.free : labels.period}
            </span>
          </div>
          {plan.highlights && (
            <ul className="mt-8 space-y-2 text-sm">
              {plan.highlights.map((item) => (
                <li key={item} className="flex items-center gap-2.5">
                  <CheckIcon aria-hidden className="size-4 shrink-0" strokeWidth={2.5} />
                  {item}
                </li>
              ))}
            </ul>
          )}
          <div className="mt-auto grid gap-2 pt-8">
            <Button
              asChild
              size="lg"
              variant={plan.featured ? 'secondary' : 'default'}
              className="w-full"
            >
              <a href={plan.cta.href}>{plan.cta.label}</a>
            </Button>
            <Button
              ref={front}
              type="button"
              variant="ghost"
              onClick={() => turn(true)}
              className={cn(
                'w-full',
                plan.featured &&
                  'text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground',
              )}
            >
              {labels.details}
              <RotateCwIcon aria-hidden />
            </Button>
          </div>
        </FlipCardFront>

        <FlipCardBack className="flex flex-col rounded-3xl p-7">
          <h3 className="text-subheading">{labels.includes.replace('{plan}', plan.name)}</h3>
          <ul className="mt-6 space-y-3 text-sm">
            {plan.features.map((feature) => (
              <li key={feature} className="flex items-start gap-3">
                <span
                  aria-hidden
                  className="mt-0.5 flex size-4.5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary"
                >
                  <CheckIcon className="size-3" strokeWidth={3} />
                </span>
                <span className="text-muted-foreground">{feature}</span>
              </li>
            ))}
          </ul>
          <div className="mt-auto grid gap-2 pt-8">
            <Button asChild size="lg" className="w-full">
              <a href={plan.cta.href}>{plan.cta.label}</a>
            </Button>
            <Button
              ref={back}
              type="button"
              variant="ghost"
              onClick={() => turn(false)}
              className="w-full"
            >
              <RotateCcwIcon aria-hidden />
              {labels.back}
            </Button>
          </div>
        </FlipCardBack>
      </FlipCard>
    </li>
  )
}

export { Pricing04 }
