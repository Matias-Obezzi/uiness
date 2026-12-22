'use client'

import { CheckIcon, SparklesIcon } from 'lucide-react'
import { Slider as SliderPrimitive } from 'radix-ui'
import * as React from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { GradientBorder } from '@/components/ui/gradient-text'
import { Label } from '@/components/ui/label'
import { LiquidGlass } from '@/components/ui/liquid-glass'
import { Odometer } from '@/components/ui/odometer'
import { Switch } from '@/components/ui/switch'
import { cn } from '@/lib/utils'

export type UsageBilling = 'monthly' | 'yearly'

export interface UsagePlanAction {
  label: string
  href: string
}

export interface UsagePlan {
  name: string
  description?: React.ReactNode
  /**
   * The price per month for this much usage. With `yearly` it is the monthly price when paid
   * for a year. Return 0 for free.
   */
  price: (usage: number, billing: UsageBilling) => number
  /** The most usage the plan covers. Leave it out for no limit. */
  limit?: number
  features: string[]
  cta: UsagePlanAction
  /** The plan you suggest: a flowing gradient ring and a badge. */
  recommended?: boolean
}

export interface UsageMeter {
  /** What is measured, like "Monthly active users". Names the slider. */
  label: string
  /** The values the slider stops at, smallest first. */
  steps: number[]
  /** The step shown first. Default the middle one. */
  defaultValue?: number
}

export interface Pricing02Labels {
  monthly: string
  yearly: string
  /** The badge by the switch; `{percent}` becomes the biggest yearly saving. Empty hides it. */
  save: string
  /** After the price. */
  period: string
  billedMonthly: string
  /** `{total}` becomes the yearly total. */
  billedYearly: string
  /** `{amount}` becomes what a year saves against paying monthly. */
  saving: string
  /** Under a price of 0. */
  free: string
  /** Under the plan name; `{limit}` becomes the plan's limit. */
  limit: string
  /** The badge on the recommended plan. */
  recommended: string
  /** The badge on the plan that fits the chosen usage. */
  fit: string
  /** Read out when the usage changes; `{plan}` and `{price}` are filled in. */
  status: string
}

export interface Pricing02Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** The small line above the heading. `null` hides it. */
  eyebrow?: React.ReactNode | null
  title?: React.ReactNode
  /** The lead under the heading. `null` hides it. */
  description?: React.ReactNode | null
  plans?: UsagePlan[]
  /** The slider that sets the usage every price is worked out for. */
  usage?: UsageMeter
  /** ISO 4217 code for the prices. Default `USD`. */
  currency?: string
  /** Locale for the numbers. Default `en-US`. */
  locale?: string
  /** The billing period shown first. Default `monthly`. */
  defaultBilling?: UsageBilling
  /** The words around the prices; give only the ones you change. */
  labels?: Partial<Pricing02Labels>
  /** A line under the plans. `null` hides it. */
  note?: React.ReactNode | null
}

/** 20% off for paying a year up front, rounded to whole units. */
const yearly = (monthly: number, billing: UsageBilling) =>
  billing === 'yearly' ? Math.round(monthly * 0.8) : monthly

/** Whole thousands above what the base price includes. */
const thousandsOver = (usage: number, included: number) =>
  Math.ceil(Math.max(0, usage - included) / 1000)

const defaultPlans: UsagePlan[] = [
  {
    name: 'Hobby',
    description: 'For side projects finding their first users.',
    price: () => 0,
    limit: 1000,
    features: ['All core features', 'Community support', '7-day history'],
    cta: { label: 'Start for free', href: '#' },
  },
  {
    name: 'Pro',
    description: 'For products with real customers.',
    price: (usage, billing) => yearly(29 + thousandsOver(usage, 1000) * 5, billing),
    limit: 50000,
    features: ['Custom domains', 'Priority email support', '1-year history', 'Remove branding'],
    cta: { label: 'Start a 14-day trial', href: '#' },
    recommended: true,
  },
  {
    name: 'Scale',
    description: 'For teams at volume that need control.',
    price: (usage, billing) => yearly(249 + thousandsOver(usage, 50000) * 3, billing),
    features: ['Everything in Pro', 'Roles and SSO', 'Audit log', 'Shared Slack channel'],
    cta: { label: 'Talk to sales', href: '#' },
  },
]

const defaultUsage: UsageMeter = {
  label: 'Monthly active users',
  steps: [500, 1000, 2500, 5000, 10000, 25000, 50000, 100000, 250000],
  defaultValue: 10000,
}

const defaultLabels: Pricing02Labels = {
  monthly: 'Monthly',
  yearly: 'Yearly',
  save: 'Save up to {percent}%',
  period: '/ month',
  billedMonthly: 'Billed monthly',
  billedYearly: '{total} billed yearly',
  saving: 'You save {amount} a year',
  free: 'Free at this usage',
  limit: 'Up to {limit}',
  recommended: 'Recommended',
  fit: 'Fits your usage',
  status: '{plan} fits this usage, at {price} a month',
}

/** The first plan whose limit covers the usage, or -1 when none does. */
function fittingPlan(plans: UsagePlan[], usage: number) {
  return plans.findIndex((plan) => plan.limit === undefined || plan.limit >= usage)
}

/**
 * Usage-based pricing: glass plan cards over a soft gradient, a slider for how much you use and
 * a monthly/yearly switch. Every price is worked out live by the plan's own `price` function and
 * rolls to its new value; the plan that fits the usage lights up by itself, and the recommended
 * one wears a flowing gradient ring.
 */
function Pricing02({
  eyebrow = 'Pricing',
  title = 'Pay for what you use',
  description = 'Slide to your monthly active users and see what each plan costs. No seats, no surprises, and you only move up when you grow.',
  plans = defaultPlans,
  usage: meter = defaultUsage,
  currency = 'USD',
  locale = 'en-US',
  defaultBilling = 'monthly',
  labels: labelsProp,
  note = 'Prices exclude tax. Usage is counted per calendar month.',
  className,
  ...props
}: Pricing02Props) {
  const headingId = React.useId()
  const switchId = React.useId()
  const sliderLabelId = React.useId()
  const labels = { ...defaultLabels, ...labelsProp }
  const [billing, setBilling] = React.useState<UsageBilling>(defaultBilling)
  const [step, setStep] = React.useState(() => {
    const at = meter.steps.indexOf(meter.defaultValue ?? Number.NaN)
    return at === -1 ? Math.floor((meter.steps.length - 1) / 2) : at
  })
  const usage = meter.steps[step] ?? 0

  const format = React.useMemo<Intl.NumberFormatOptions>(
    () => ({
      style: 'currency',
      currency,
      currencyDisplay: 'narrowSymbol',
      maximumFractionDigits: 0,
    }),
    [currency],
  )
  const money = React.useMemo(() => new Intl.NumberFormat(locale, format), [locale, format])
  const count = React.useMemo(() => new Intl.NumberFormat(locale), [locale])
  const compact = React.useMemo(
    () => new Intl.NumberFormat(locale, { notation: 'compact' }),
    [locale],
  )

  const priced = plans.map((plan) => {
    const monthly = Math.max(0, plan.price(usage, 'monthly'))
    const year = Math.max(0, plan.price(usage, 'yearly'))
    return { plan, monthly, year, price: billing === 'yearly' ? year : monthly }
  })
  const fit = fittingPlan(plans, usage)
  const percent = Math.max(
    0,
    ...priced.map(({ monthly, year }) =>
      monthly > 0 ? Math.round((1 - year / monthly) * 100) : 0,
    ),
  )
  const fitting = priced[fit]

  return (
    <section
      data-slot="block-pricing-02"
      aria-labelledby={headingId}
      className={cn('@container relative isolate w-full overflow-hidden', className)}
      {...props}
    >
      {/* Soft color behind the glass, so the cards have something to frost. */}
      <div aria-hidden className="-z-10 pointer-events-none absolute inset-0">
        <div className="absolute top-1/3 left-[10%] size-[28rem] rounded-full bg-violet-500/20 blur-3xl" />
        <div className="absolute top-1/2 right-[8%] size-[24rem] rounded-full bg-cyan-500/20 blur-3xl" />
        <div className="-translate-x-1/2 absolute bottom-0 left-1/2 size-[22rem] rounded-full bg-pink-500/15 blur-3xl" />
      </div>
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
        </div>

        <LiquidGlass
          refraction={0}
          blur={16}
          className="mx-auto mt-10 flex max-w-2xl flex-col gap-5 rounded-2xl p-5 @3xl:p-6"
        >
          <div className="flex items-baseline justify-between gap-4">
            <span id={sliderLabelId} className="font-medium text-sm">
              {meter.label}
            </span>
            <span className="font-semibold text-2xl tabular-nums tracking-tight">
              {count.format(usage)}
            </span>
          </div>
          <SliderPrimitive.Root
            data-slot="pricing-usage"
            value={[step]}
            min={0}
            max={Math.max(meter.steps.length - 1, 0)}
            step={1}
            onValueChange={([next]) => next !== undefined && setStep(next)}
            className="relative flex w-full touch-none select-none items-center"
          >
            <SliderPrimitive.Track className="relative h-2 grow overflow-hidden rounded-full bg-muted">
              <SliderPrimitive.Range className="absolute h-full bg-linear-to-r from-violet-500 via-pink-500 to-cyan-500" />
            </SliderPrimitive.Track>
            <SliderPrimitive.Thumb
              aria-labelledby={sliderLabelId}
              aria-valuetext={count.format(usage)}
              className="relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))] block size-5 rounded-full border-2 border-primary bg-background shadow-md outline-none ring-ring/50 transition-[box-shadow] hover:ring-4 focus-visible:ring-4"
            />
          </SliderPrimitive.Root>
          <div
            aria-hidden
            className="-mt-2 flex justify-between text-caption text-muted-foreground"
          >
            <span>{compact.format(meter.steps[0] ?? 0)}</span>
            <span>{compact.format(meter.steps.at(-1) ?? 0)}</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 border-t pt-5">
            <span aria-hidden className="text-muted-foreground text-sm">
              {labels.monthly}
            </span>
            <Switch
              id={switchId}
              checked={billing === 'yearly'}
              onCheckedChange={(on) => setBilling(on ? 'yearly' : 'monthly')}
            />
            <Label htmlFor={switchId}>{labels.yearly}</Label>
            {labels.save && percent > 0 && (
              <Badge
                variant="outline"
                className={cn(
                  'bg-background/60 transition-colors duration-(--duration-normal,200ms)',
                  billing === 'yearly' && 'border-transparent bg-primary/15 text-foreground',
                )}
              >
                <SparklesIcon />
                {labels.save.replace('{percent}', String(percent))}
              </Badge>
            )}
          </div>
        </LiquidGlass>

        <p aria-live="polite" className="sr-only">
          {fitting
            ? labels.status
                .replace('{plan}', fitting.plan.name)
                .replace('{price}', money.format(fitting.price))
            : ''}
        </p>

        <ul className="mx-auto mt-12 grid max-w-md gap-6 @4xl:max-w-none @4xl:auto-cols-fr @4xl:grid-flow-col @4xl:items-stretch">
          {priced.map(({ plan, monthly, year, price }, index) => {
            const isFit = index === fit
            const over = plan.limit !== undefined && plan.limit < usage
            const saving = (monthly - year) * 12
            const caption =
              price === 0
                ? labels.free
                : billing === 'yearly'
                  ? labels.billedYearly.replace('{total}', money.format(price * 12))
                  : labels.billedMonthly
            const body = (
              <LiquidGlass
                refraction={0}
                blur={16}
                data-slot="card-body"
                className="flex h-full flex-col rounded-2xl p-6 @4xl:p-8"
              >
                <h3 className="text-subheading">{plan.name}</h3>
                {plan.description && (
                  <p className="mt-1.5 text-caption text-muted-foreground">{plan.description}</p>
                )}
                {plan.limit !== undefined && (
                  <p className="mt-1 text-caption text-muted-foreground">
                    {labels.limit.replace('{limit}', count.format(plan.limit))}
                  </p>
                )}
                <div className="mt-6 flex items-baseline gap-1.5">
                  <Odometer
                    value={price}
                    locale={locale}
                    format={format}
                    duration={600}
                    className="font-semibold text-[2.75rem] leading-none tracking-tight"
                  />
                  <span className="text-caption text-muted-foreground">{labels.period}</span>
                </div>
                <p className="mt-2 min-h-[1lh] text-caption text-muted-foreground">{caption}</p>
                <p
                  className={cn(
                    'min-h-[1lh] font-medium text-caption text-emerald-600 dark:text-emerald-400',
                    (billing !== 'yearly' || saving <= 0) && 'invisible',
                  )}
                >
                  {labels.saving.replace('{amount}', money.format(saving))}
                </p>
                <Button
                  asChild
                  size="lg"
                  variant={isFit || plan.recommended ? 'default' : 'outline'}
                  className="mt-6 w-full"
                >
                  <a href={plan.cta.href}>{plan.cta.label}</a>
                </Button>
                <ul className="mt-8 space-y-3 border-t pt-6 text-sm">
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
              </LiquidGlass>
            )
            return (
              <li
                key={plan.name}
                data-fit={isFit || undefined}
                data-recommended={plan.recommended || undefined}
                data-over={over || undefined}
                className={cn(
                  'relative rounded-2xl outline-2 outline-transparent outline-offset-4 transition-[outline-color,opacity,scale] duration-(--duration-slow,300ms) motion-reduce:transition-none',
                  isFit && 'outline-primary @4xl:scale-[1.02]',
                  over && 'opacity-60',
                )}
              >
                {(isFit || plan.recommended) && (
                  <div className="-translate-x-1/2 -top-3 absolute left-1/2 z-(--z-raised,10) flex gap-1.5 whitespace-nowrap">
                    {isFit && labels.fit && (
                      <Badge className="px-3 py-1 shadow-sm">
                        <CheckIcon />
                        {labels.fit}
                      </Badge>
                    )}
                    {plan.recommended && labels.recommended && (
                      <Badge variant="secondary" className="px-3 py-1 shadow-sm">
                        {labels.recommended}
                      </Badge>
                    )}
                  </div>
                )}
                {plan.recommended ? (
                  <GradientBorder
                    width="1.5px"
                    speed={0.6}
                    // The ring is drawn in the padding, so the card sits inside it.
                    className="h-full rounded-2xl p-[1.5px] [&>[data-slot=card-body]]:rounded-[calc(1rem-1.5px)]"
                  >
                    {body}
                  </GradientBorder>
                ) : (
                  body
                )}
              </li>
            )
          })}
        </ul>

        {note != null && (
          <p className="mt-10 text-center text-caption text-muted-foreground">{note}</p>
        )}
      </div>
    </section>
  )
}

export { fittingPlan, Pricing02 }
