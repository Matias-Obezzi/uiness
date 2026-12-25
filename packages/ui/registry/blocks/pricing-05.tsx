'use client'

import { ArrowRightIcon } from 'lucide-react'
import * as React from 'react'
import { type BillingPeriod, BillingToggle } from '@/components/ui/billing-toggle'
import { Button } from '@/components/ui/button'
import { NumberField } from '@/components/ui/number-field'
import { Odometer } from '@/components/ui/odometer'
import {
  RadioCards,
  RadioCardsDescription,
  RadioCardsItem,
  RadioCardsPrice,
  RadioCardsTitle,
} from '@/components/ui/radio-cards'
import { Switch } from '@/components/ui/switch'
import { cn } from '@/lib/utils'

/** Price per month for each billing period: `yearly` is the monthly price when paid for a year. */
export interface PeriodPrice {
  monthly: number
  yearly: number
}

export interface BasePlan {
  id: string
  name: string
  description?: string
  price: PeriodPrice
}

export interface AddOn {
  id: string
  name: string
  description?: string
  /** Price of one unit. */
  price: PeriodPrice
  /** What one unit is, like "per 100 GB". Shown after the price. */
  unit?: string
  /** Let people pick how many units. Leave it out for a plain on or off. */
  quantity?: { min?: number; max?: number; step?: number; defaultValue?: number }
  /** Switched on at the start. */
  defaultOn?: boolean
}

export interface Pricing05Labels {
  monthly: string
  yearly: string
  /** The legend over the base plans. */
  plan: string
  /** The legend over the add-ons. */
  addOns: string
  /** The heading of the summary. */
  summary: string
  total: string
  /** After a price. */
  period: string
  billedMonthly: string
  /** `{total}` becomes the yearly total. */
  billedYearly: string
  /** Names an add-on's amount field; `{name}` becomes the add-on. */
  quantity: string
  /** The submit button. */
  cta: string
}

export interface Pricing05Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** An optional small line above the heading. Off unless you pass one. */
  eyebrow?: React.ReactNode | null
  title?: React.ReactNode
  /** The lead under the heading. `null` hides it. */
  description?: React.ReactNode | null
  plans?: BasePlan[]
  addOns?: AddOn[]
  /** The base plan picked first. Default the first one. */
  defaultPlan?: string
  /** Where the form goes. It sends `plan`, `billing`, one `addon` per add-on switched on and `<id>-quantity` for the amounts. */
  action?: string
  /** ISO 4217 code for the prices. Default `USD`. */
  currency?: string
  /** Locale for the numbers. Default `en-US`. */
  locale?: string
  /** The billing period shown first. Default `monthly`. */
  defaultBilling?: BillingPeriod
  /** Badge on the yearly option, as a fraction: `0.2` reads "Save 20%". */
  savings?: number
  /** The words around the prices; give only the ones you change. */
  labels?: Partial<Pricing05Labels>
  /** A line under the summary. `null` hides it. */
  note?: React.ReactNode | null
}

const defaultPlans: BasePlan[] = [
  {
    id: 'starter',
    name: 'Starter',
    description: 'Three seats and the core app.',
    price: { monthly: 19, yearly: 15 },
  },
  {
    id: 'growth',
    name: 'Growth',
    description: 'Ten seats, automations and API access.',
    price: { monthly: 49, yearly: 39 },
  },
  {
    id: 'scale',
    name: 'Scale',
    description: 'Unlimited seats and roles.',
    price: { monthly: 129, yearly: 103 },
  },
]

const defaultAddOns: AddOn[] = [
  {
    id: 'storage',
    name: 'Extra storage',
    description: 'For teams with heavy files and long history.',
    price: { monthly: 5, yearly: 4 },
    unit: 'per 100 GB',
    quantity: { min: 1, max: 50, defaultValue: 2 },
    defaultOn: true,
  },
  {
    id: 'ai',
    name: 'AI assistant',
    description: 'Drafts, summaries and search across every project.',
    price: { monthly: 12, yearly: 10 },
  },
  {
    id: 'sso',
    name: 'Single sign-on',
    description: 'SAML and SCIM with your identity provider.',
    price: { monthly: 25, yearly: 20 },
  },
  {
    id: 'support',
    name: 'Priority support',
    description: 'Answers within four hours, on a shared channel.',
    price: { monthly: 39, yearly: 31 },
  },
]

const defaultLabels: Pricing05Labels = {
  monthly: 'Monthly',
  yearly: 'Yearly',
  plan: 'Base plan',
  addOns: 'Add-ons',
  summary: 'Your plan',
  total: 'Total',
  period: '/ month',
  billedMonthly: 'Billed monthly',
  billedYearly: '{total} billed yearly',
  quantity: '{name} amount',
  cta: 'Continue to checkout',
}

/**
 * Build your own plan: pick a base plan, switch on the add-ons you want and set how many units
 * of the ones that come in amounts. A summary beside it lists every line and rolls the total to
 * its new value, and a screen reader hears the total as it changes. It is all one plain form,
 * so your checkout gets the choices as query parameters. Stacks when narrow; the summary
 * stays in view beside the choices when wide.
 */
function Pricing05({
  eyebrow,
  title = 'Build the plan you need',
  description = 'Start from a base plan and add only what you use. The total updates as you go.',
  plans = defaultPlans,
  addOns = defaultAddOns,
  defaultPlan,
  action = '#',
  currency = 'USD',
  locale = 'en-US',
  defaultBilling = 'monthly',
  savings = 0.2,
  labels: labelsProp,
  note = 'Prices exclude tax. Add or remove add-ons at any time.',
  className,
  ...props
}: Pricing05Props) {
  const id = React.useId()
  const labels = { ...defaultLabels, ...labelsProp }
  const [billing, setBilling] = React.useState<BillingPeriod>(defaultBilling)
  const [planId, setPlanId] = React.useState(defaultPlan ?? plans[0]?.id ?? '')
  // Amounts live apart from the switches, so switching an add-on back on keeps its amount.
  const [amounts, setAmounts] = React.useState<Record<string, number>>(() =>
    Object.fromEntries(addOns.map((a) => [a.id, a.quantity?.defaultValue ?? a.quantity?.min ?? 1])),
  )
  const [on, setOn] = React.useState<Record<string, boolean>>(() =>
    Object.fromEntries(addOns.map((a) => [a.id, Boolean(a.defaultOn)])),
  )

  const format = React.useMemo<Intl.NumberFormatOptions>(
    () => ({ style: 'currency', currency, currencyDisplay: 'narrowSymbol' }),
    [currency],
  )
  const money = React.useMemo(
    () =>
      new Intl.NumberFormat(locale, {
        ...format,
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
      }),
    [locale, format],
  )

  const plan = plans.find((p) => p.id === planId)
  const lines = [
    ...(plan ? [{ id: plan.id, name: plan.name, count: 1, amount: plan.price[billing] }] : []),
    ...addOns
      .filter((a) => on[a.id])
      .map((a) => {
        const count = a.quantity ? (amounts[a.id] ?? 1) : 1
        return { id: a.id, name: a.name, count, amount: a.price[billing] * count }
      }),
  ]
  const total = lines.reduce((sum, line) => sum + line.amount, 0)

  return (
    <section
      data-slot="block-pricing-05"
      aria-labelledby={`${id}-heading`}
      className={cn('@container relative isolate w-full overflow-hidden', className)}
      {...props}
    >
      <div className="mx-auto max-w-6xl px-6 py-16 @3xl:py-24">
        <div className="max-w-2xl">
          {eyebrow != null && (
            <p className="mb-3 text-eyebrow text-muted-foreground uppercase">{eyebrow}</p>
          )}
          <h2 id={`${id}-heading`} className="text-balance text-title">
            {title}
          </h2>
          {description != null && (
            <p className="mt-4 text-pretty text-lead text-muted-foreground">{description}</p>
          )}
        </div>

        <form
          action={action}
          method="get"
          className="mt-12 grid gap-10 @4xl:grid-cols-[1fr_22rem] @4xl:items-start"
        >
          <div className="grid gap-10">
            <div className="grid gap-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span id={`${id}-plan`} className="font-medium text-sm">
                  {labels.plan}
                </span>
                <BillingToggle
                  value={billing}
                  onValueChange={setBilling}
                  savings={savings || undefined}
                  monthlyLabel={labels.monthly}
                  yearlyLabel={labels.yearly}
                  locale={locale}
                />
              </div>
              <input type="hidden" name="billing" value={billing} />
              <RadioCards
                name="plan"
                value={planId}
                onValueChange={setPlanId}
                aria-labelledby={`${id}-plan`}
                className="grid gap-3 @xl:grid-cols-3"
              >
                {plans.map((p) => (
                  <RadioCardsItem key={p.id} value={p.id}>
                    <RadioCardsTitle>{p.name}</RadioCardsTitle>
                    {p.description && (
                      <RadioCardsDescription>{p.description}</RadioCardsDescription>
                    )}
                    <RadioCardsPrice>
                      {money.format(p.price[billing])}
                      <span className="font-normal text-muted-foreground text-xs">
                        {' '}
                        {labels.period}
                      </span>
                    </RadioCardsPrice>
                  </RadioCardsItem>
                ))}
              </RadioCards>
            </div>

            <fieldset>
              <legend className="mb-4 font-medium text-sm">{labels.addOns}</legend>
              <ul className="divide-y rounded-2xl border bg-card text-card-foreground">
                {addOns.map((addOn) => {
                  const switchId = `${id}-${addOn.id}`
                  const active = Boolean(on[addOn.id])
                  return (
                    <li
                      key={addOn.id}
                      data-state={active ? 'on' : 'off'}
                      className="flex flex-wrap items-center gap-x-4 gap-y-3 p-4 @xl:p-5"
                    >
                      <Switch
                        id={switchId}
                        name="addon"
                        value={addOn.id}
                        checked={active}
                        onCheckedChange={(next) => setOn((prev) => ({ ...prev, [addOn.id]: next }))}
                        aria-describedby={addOn.description ? `${switchId}-desc` : undefined}
                      />
                      <div className="min-w-0 flex-1 basis-48">
                        <label htmlFor={switchId} className="font-medium text-sm">
                          {addOn.name}
                        </label>
                        {addOn.description && (
                          <p
                            id={`${switchId}-desc`}
                            className="mt-0.5 text-caption text-muted-foreground"
                          >
                            {addOn.description}
                          </p>
                        )}
                      </div>
                      <div className="ml-auto flex items-center gap-4">
                        {addOn.quantity && active && (
                          <NumberField
                            name={`${addOn.id}-quantity`}
                            aria-label={labels.quantity.replace('{name}', addOn.name)}
                            value={amounts[addOn.id] ?? 1}
                            min={addOn.quantity.min ?? 1}
                            max={addOn.quantity.max}
                            step={addOn.quantity.step}
                            locale={locale}
                            onValueChange={(next) =>
                              setAmounts((prev) => ({
                                ...prev,
                                [addOn.id]: next ?? addOn.quantity?.min ?? 1,
                              }))
                            }
                            className="w-32 animate-in fade-in motion-reduce:animate-none"
                          />
                        )}
                        <p className="whitespace-nowrap text-right text-sm tabular-nums">
                          <span className="font-medium">{money.format(addOn.price[billing])}</span>
                          <span className="block text-caption text-muted-foreground">
                            {addOn.unit ?? labels.period}
                          </span>
                        </p>
                      </div>
                    </li>
                  )
                })}
              </ul>
            </fieldset>
          </div>

          <aside
            aria-labelledby={`${id}-summary`}
            className="rounded-3xl border bg-card p-6 text-card-foreground shadow-xl shadow-primary/5 @4xl:sticky @4xl:top-6"
          >
            <h3 id={`${id}-summary`} className="text-subheading">
              {labels.summary}
            </h3>
            <ul data-slot="pricing-lines" className="mt-5 space-y-3 text-sm">
              {lines.map((line) => (
                <li
                  key={line.id}
                  className="flex animate-in items-baseline justify-between gap-3 fade-in slide-in-from-top-1 motion-reduce:animate-none"
                >
                  <span className="text-muted-foreground">
                    {line.name}
                    {line.count > 1 && <span className="tabular-nums"> × {line.count}</span>}
                  </span>
                  <span className="tabular-nums">{money.format(line.amount)}</span>
                </li>
              ))}
            </ul>
            <div className="mt-6 flex items-end justify-between gap-4 border-t pt-5">
              <div>
                <p className="font-medium text-sm">{labels.total}</p>
                <p className="mt-1 text-caption text-muted-foreground">
                  {billing === 'yearly'
                    ? labels.billedYearly.replace('{total}', money.format(total * 12))
                    : labels.billedMonthly}
                </p>
              </div>
              <p aria-live="polite" className="flex items-baseline gap-1">
                <Odometer
                  value={total}
                  locale={locale}
                  format={format}
                  decimals={Number.isInteger(total) ? 0 : 2}
                  duration={600}
                  className="font-semibold text-3xl tracking-tight"
                />
                <span className="text-caption text-muted-foreground">{labels.period}</span>
              </p>
            </div>
            <Button type="submit" size="lg" className="mt-6 w-full">
              {labels.cta}
              <ArrowRightIcon aria-hidden />
            </Button>
            {note != null && (
              <p className="mt-4 text-center text-caption text-muted-foreground">{note}</p>
            )}
          </aside>
        </form>
      </div>
    </section>
  )
}

export { Pricing05 }
