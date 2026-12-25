'use client'

import { CheckIcon, UserIcon } from 'lucide-react'
import * as React from 'react'
import { type BillingPeriod, BillingToggle } from '@/components/ui/billing-toggle'
import { Button } from '@/components/ui/button'
import { NumberField } from '@/components/ui/number-field'
import { Odometer } from '@/components/ui/odometer'
import { cn } from '@/lib/utils'

export interface IncludedGroup {
  heading: string
  items: string[]
}

export interface SinglePlan {
  name: string
  description?: React.ReactNode
  /** Price per seat per month: `yearly` is the monthly price when paid for a year. */
  price: { monthly: number; yearly: number }
  /** Fewest and most seats, and the count shown first. */
  seats?: { min?: number; max?: number; defaultValue?: number }
  /** Where the form goes. It sends `seats` and `billing` as query parameters. */
  action: string
}

export interface Pricing03Labels {
  monthly: string
  yearly: string
  /** The heading over the checklist. */
  included: string
  /** After the price per seat. */
  perSeat: string
  /** Names the seat stepper. */
  seats: string
  total: string
  /** After the total. */
  period: string
  billedMonthly: string
  /** `{total}` becomes the yearly total. */
  billedYearly: string
  /** The submit button. */
  cta: string
  /** Over the seat dots when there are more seats than dots; `{count}` is how many more. */
  more: string
}

export interface Pricing03Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** An optional small line above the heading. Off unless you pass one. */
  eyebrow?: React.ReactNode | null
  title?: React.ReactNode
  /** The lead under the heading. `null` hides it. */
  description?: React.ReactNode | null
  plan?: SinglePlan
  /** What every seat gets, in groups. */
  included?: IncludedGroup[]
  /** ISO 4217 code for the prices. Default `USD`. */
  currency?: string
  /** Locale for the numbers. Default `en-US`. */
  locale?: string
  /** The billing period shown first. Default `yearly`. */
  defaultBilling?: BillingPeriod
  /** The words around the prices; give only the ones you change. */
  labels?: Partial<Pricing03Labels>
  /** A line under the card. `null` hides it. */
  note?: React.ReactNode | null
}

const defaultPlan: SinglePlan = {
  name: 'Studio',
  description: 'One plan with everything in it. You only choose how many people.',
  price: { monthly: 15, yearly: 12 },
  seats: { min: 1, max: 500, defaultValue: 5 },
  action: '#',
}

const defaultIncluded: IncludedGroup[] = [
  {
    heading: 'Work',
    items: ['Unlimited projects', 'Unlimited guests', 'Real-time editing', 'Version history'],
  },
  {
    heading: 'Control',
    items: ['Single sign-on', 'Roles and permissions', 'Audit log', 'Data export'],
  },
  {
    heading: 'Support',
    items: ['Priority email', 'Onboarding call', '99.9% uptime promise', 'Free migrations'],
  },
]

const defaultLabels: Pricing03Labels = {
  monthly: 'Monthly',
  yearly: 'Yearly',
  included: 'Everything included',
  perSeat: 'per seat / month',
  seats: 'Seats',
  total: 'Total',
  period: '/ month',
  billedMonthly: 'Billed monthly',
  billedYearly: '{total} billed yearly',
  cta: 'Start your team',
  more: '+{count}',
}

/** Dots drawn for the seats; past this the last one shows how many more. */
const DOTS = 10

/**
 * A single plan for teams: no tiers to compare, just how many seats. A stepper sets the seats,
 * a row of dots fills in as people are added, and the total rolls to its new value. The other
 * side lists everything included, in groups. Stacks when narrow, side by side when wide. The
 * card is a plain form, so the seats and billing period reach your signup as query parameters.
 */
function Pricing03({
  eyebrow,
  title = 'One plan. Everything in it.',
  description = 'No feature gates and no upsells. Every seat gets the whole product, and you can add or remove people at any time.',
  plan = defaultPlan,
  included = defaultIncluded,
  currency = 'USD',
  locale = 'en-US',
  defaultBilling = 'yearly',
  labels: labelsProp,
  note = 'Prices exclude tax. Seats are prorated to the day.',
  className,
  ...props
}: Pricing03Props) {
  const id = React.useId()
  const labels = { ...defaultLabels, ...labelsProp }
  const min = plan.seats?.min ?? 1
  const max = plan.seats?.max
  const [billing, setBilling] = React.useState<BillingPeriod>(defaultBilling)
  const [seats, setSeats] = React.useState(plan.seats?.defaultValue ?? min)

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
  const perSeat = plan.price[billing]
  const total = perSeat * seats
  const decimals = Number.isInteger(total) ? 0 : 2
  const savings =
    plan.price.monthly > 0
      ? Math.round((1 - plan.price.yearly / plan.price.monthly) * 100) / 100
      : 0
  const extra = seats > DOTS ? seats - (DOTS - 1) : 0

  return (
    <section
      data-slot="block-pricing-03"
      aria-labelledby={`${id}-heading`}
      className={cn('@container relative isolate w-full overflow-hidden', className)}
      {...props}
    >
      <div className="mx-auto grid max-w-6xl gap-12 px-6 py-16 @3xl:py-24 @4xl:grid-cols-[1fr_minmax(0,26rem)] @4xl:items-start @4xl:gap-16">
        <div>
          {eyebrow != null && (
            <p className="mb-3 text-eyebrow text-muted-foreground uppercase">{eyebrow}</p>
          )}
          <h2 id={`${id}-heading`} className="max-w-xl text-balance text-title">
            {title}
          </h2>
          {description != null && (
            <p className="mt-4 max-w-xl text-pretty text-lead text-muted-foreground">
              {description}
            </p>
          )}
          <h3 className="mt-12 border-t pt-6 text-subheading">{labels.included}</h3>
          <div className="mt-6 grid gap-8 @xl:grid-cols-2 @6xl:grid-cols-3">
            {included.map((group) => (
              <div key={group.heading}>
                <h4 className="text-eyebrow text-muted-foreground uppercase">{group.heading}</h4>
                <ul className="mt-3 space-y-2.5 text-sm">
                  {group.items.map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <CheckIcon
                        aria-hidden
                        className="mt-0.5 size-4 shrink-0 text-primary"
                        strokeWidth={2.5}
                      />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <form
          action={plan.action}
          method="get"
          aria-labelledby={`${id}-plan`}
          className="relative isolate rounded-3xl border bg-card p-6 text-card-foreground shadow-xl shadow-primary/5 @4xl:sticky @4xl:top-6 @4xl:p-8"
        >
          {/* A wash of the brand color at the top of the card, behind the plan name. */}
          <div
            aria-hidden
            className="-z-10 pointer-events-none absolute inset-x-0 top-0 h-40 rounded-t-[inherit] bg-linear-to-b from-primary/10 to-transparent"
          />
          <h3 id={`${id}-plan`} className="text-subheading">
            {plan.name}
          </h3>
          {plan.description && (
            <p className="mt-1.5 text-caption text-muted-foreground">{plan.description}</p>
          )}
          <div className="mt-6 flex items-baseline gap-1.5">
            <Odometer
              value={perSeat}
              locale={locale}
              format={format}
              decimals={Number.isInteger(perSeat) ? 0 : 2}
              duration={600}
              className="font-semibold text-[2.75rem] leading-none tracking-tight"
            />
            <span className="text-caption text-muted-foreground">{labels.perSeat}</span>
          </div>
          <BillingToggle
            value={billing}
            onValueChange={setBilling}
            savings={savings > 0 ? savings : undefined}
            monthlyLabel={labels.monthly}
            yearlyLabel={labels.yearly}
            locale={locale}
            className="mt-5"
          />
          <input type="hidden" name="billing" value={billing} />

          <div className="mt-8 grid gap-3 border-t pt-6">
            <div className="flex items-center justify-between gap-4">
              <label htmlFor={`${id}-seats`} className="font-medium text-sm">
                {labels.seats}
              </label>
              <NumberField
                id={`${id}-seats`}
                name="seats"
                value={seats}
                min={min}
                max={max}
                locale={locale}
                onValueChange={(next) => setSeats(next ?? min)}
                className="w-36"
              />
            </div>
            {/* One dot per seat, popping in as people are added. */}
            <div aria-hidden className="flex flex-wrap gap-1.5">
              {Array.from({ length: Math.min(seats, DOTS) }, (_, i) =>
                extra && i === DOTS - 1 ? (
                  <span
                    // biome-ignore lint/suspicious/noArrayIndexKey: a dot is only its position
                    key={i}
                    className="flex h-7 min-w-7 items-center justify-center rounded-full bg-primary px-1.5 font-medium text-[11px] text-primary-foreground tabular-nums"
                  >
                    {labels.more.replace('{count}', String(extra))}
                  </span>
                ) : (
                  <span
                    // biome-ignore lint/suspicious/noArrayIndexKey: a dot is only its position
                    key={i}
                    className="flex size-7 animate-in items-center justify-center rounded-full bg-primary/15 text-primary duration-300 zoom-in-50 fade-in motion-reduce:animate-none"
                  >
                    <UserIcon className="size-3.5" />
                  </span>
                ),
              )}
            </div>
          </div>

          <div className="mt-6 flex items-end justify-between gap-4 border-t pt-6">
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
                data-slot="pricing-total"
                value={total}
                locale={locale}
                format={format}
                decimals={decimals}
                duration={600}
                className="font-semibold text-3xl tracking-tight"
              />
              <span className="text-caption text-muted-foreground">{labels.period}</span>
            </p>
          </div>
          <Button type="submit" size="lg" className="mt-6 w-full">
            {labels.cta}
          </Button>
          {note != null && (
            <p className="mt-4 text-center text-caption text-muted-foreground">{note}</p>
          )}
        </form>
      </div>
    </section>
  )
}

export { Pricing03 }
