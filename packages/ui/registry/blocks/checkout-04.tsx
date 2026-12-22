'use client'

import { CheckIcon, PlusIcon, TagIcon, UsersIcon, XIcon } from 'lucide-react'
import * as React from 'react'
import { type BillingPeriod, BillingToggle, Price } from '@/components/ui/billing-toggle'
import { Button } from '@/components/ui/button'
import {
  type CardBrand,
  type CardDetails,
  CreditCardForm,
  cardBrands,
} from '@/components/ui/credit-card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { NativeSelect } from '@/components/ui/native-select'
import { NumberField } from '@/components/ui/number-field'
import {
  RadioCards,
  RadioCardsDescription,
  RadioCardsItem,
  RadioCardsPrice,
  RadioCardsTitle,
} from '@/components/ui/radio-cards'
import { cn } from '@/lib/utils'

export interface SubscriptionPlan {
  id: string
  name: string
  description?: string
  /** Per seat per month, in minor units, so 1500 is $15.00. */
  price: number
  /** The fewest seats the plan sells. Default 1. */
  minSeats?: number
}

/** What a coupon takes off the first payment: a percentage, or a fixed amount in minor units. */
export interface SubscriptionCoupon {
  code: string
  percentOff?: number
  amountOff?: number
}

export interface SavedCard {
  id: string
  brand: CardBrand
  last4: string
  /** `MM/YY`. */
  expiry: string
}

export interface SubscriptionTotals {
  /** Seats times the monthly price times the months in the period. */
  list: number
  /** What paying yearly takes off. */
  periodDiscount: number
  coupon: number
  tax: number
  /** Due today. */
  total: number
  /** Every later payment, without the coupon. */
  renewal: number
}

export interface SubscriptionOrder {
  plan: SubscriptionPlan
  period: BillingPeriod
  seats: number
  coupon: SubscriptionCoupon | null
  country: string
  /** A saved card's id, or the new card's brand and last four digits. */
  payment: { saved: string } | { brand: CardBrand; last4: string }
  totals: SubscriptionTotals
}

export interface Checkout04Labels {
  title: string
  description: string
  plan: string
  /** `{price}` is replaced. */
  perSeat: string
  seats: string
  /** `{count}` is replaced. */
  minSeats: string
  payment: string
  /** `{brand}`, `{last4}` and `{expiry}` are replaced. */
  savedCard: string
  newCard: string
  summary: string
  /** `{plan}`, `{seats}` and `{months}` are replaced. */
  line: string
  yearlyDiscount: string
  coupon: string
  apply: string
  /** `{code}` is replaced. */
  removeCoupon: string
  invalidCoupon: string
  country: string
  /** `{rate}` is replaced. */
  tax: string
  dueToday: string
  /** `{amount}` and `{date}` are replaced. */
  renews: string
  monthly: string
  yearly: string
  subscribe: string
  subscribed: string
  subscribeError: string
  invalidCard: string
}

export interface Checkout04Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  plans?: SubscriptionPlan[]
  /** The plan picked first. Default the second, or the first when there is one. */
  defaultPlan?: string
  defaultPeriod?: BillingPeriod
  defaultSeats?: number
  /** Fraction taken off for paying yearly: 0.2 is 20%. 0 hides the badge and the line. */
  yearlyDiscount?: number
  /** Tax rates in percent by ISO country code. The first is picked. */
  taxRates?: Record<string, number>
  /** Cards on file, offered first. */
  savedCards?: SavedCard[]
  /** ISO 4217 code. Default USD. */
  currency?: string
  /** For money, dates and country names. Default en-US. */
  locale?: string
  /** Checks a coupon. Return what it takes off, or null when it is not valid. May be async. */
  applyCoupon?: (code: string) => SubscriptionCoupon | null | Promise<SubscriptionCoupon | null>
  /** Return a promise to keep the button busy; throw to show an error. */
  onSubscribe?: (order: SubscriptionOrder) => unknown
  labels?: Partial<Checkout04Labels>
}

const defaultLabels: Checkout04Labels = {
  title: 'Upgrade your workspace',
  description: 'Pick a plan and the seats you need. Change either at any time.',
  plan: 'Plan',
  perSeat: '{price} per seat / month',
  seats: 'Seats',
  minSeats: 'At least {count} seats on this plan',
  payment: 'Pay with',
  savedCard: '{brand} ending in {last4}, expires {expiry}',
  newCard: 'A new card',
  summary: 'Summary',
  line: '{plan} · {seats} seats × {months} mo',
  yearlyDiscount: 'Yearly discount',
  coupon: 'Coupon',
  apply: 'Apply',
  removeCoupon: 'Remove coupon {code}',
  invalidCoupon: 'That coupon is not valid.',
  country: 'Billing country',
  tax: 'Tax ({rate})',
  dueToday: 'Due today',
  renews: 'Then {amount} on {date}, and every period after. Cancel anytime.',
  monthly: 'Monthly',
  yearly: 'Yearly',
  subscribe: 'Subscribe',
  subscribed: 'Subscribed',
  subscribeError: 'The payment did not go through. Try again in a moment.',
  invalidCard: 'Check the card details above.',
}

const defaultPlans: SubscriptionPlan[] = [
  { id: 'starter', name: 'Starter', description: 'Core tools for a small team', price: 800 },
  { id: 'pro', name: 'Pro', description: 'Automations and guest access', price: 1500, minSeats: 3 },
  {
    id: 'business',
    name: 'Business',
    description: 'SSO, audit log and SLA',
    price: 2400,
    minSeats: 10,
  },
]

const defaultTaxRates: Record<string, number> = { US: 0, GB: 20, DE: 19, FR: 20, ES: 21, AR: 21 }

const defaultSavedCards: SavedCard[] = [
  { id: 'card_visa', brand: 'visa', last4: '4242', expiry: '08/29' },
  { id: 'card_mc', brand: 'mastercard', last4: '4444', expiry: '02/28' },
]

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))
const demoCoupon = async (code: string): Promise<SubscriptionCoupon | null> => {
  await wait(500)
  return code.toUpperCase() === 'LAUNCH25' ? { code: 'LAUNCH25', percentOff: 25 } : null
}

const fill = (template: string, values: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ''))

/** `rate` percent of an integer amount, rounded half up to a whole minor unit. */
const percentOf = (amount: number, rate: number) =>
  Math.round((amount * Math.round(rate * 1000)) / 100000)

/**
 * Everything in minor units. The coupon only takes off the first payment, so `renewal` is the
 * period's price and its tax without it.
 */
export function subscriptionTotals(
  plan: SubscriptionPlan,
  period: BillingPeriod,
  seats: number,
  yearlyDiscount: number,
  coupon: SubscriptionCoupon | null,
  taxRate: number,
): SubscriptionTotals {
  const list = plan.price * seats * (period === 'yearly' ? 12 : 1)
  const periodDiscount = period === 'yearly' ? percentOf(list, yearlyDiscount * 100) : 0
  const price = list - periodDiscount
  const off = coupon ? (coupon.amountOff ?? percentOf(price, coupon.percentOff ?? 0)) : 0
  const couponOff = Math.min(price, off)
  const tax = percentOf(price - couponOff, taxRate)
  return {
    list,
    periodDiscount,
    coupon: couponOff,
    tax,
    total: price - couponOff + tax,
    renewal: price + percentOf(price, taxRate),
  }
}

/**
 * A subscription checkout: plans as cards with their price per seat, a monthly or yearly switch
 * with its savings, the seat count, then a card on file or a new one. The summary breaks the
 * price down line by line, from seats and months through the yearly discount, a coupon and the
 * tax of the billing country, to what is due today, rolling each figure as it changes, and says
 * what the next payment will be and when.
 */
function Checkout04({
  plans = defaultPlans,
  defaultPlan,
  defaultPeriod = 'yearly',
  defaultSeats = 5,
  yearlyDiscount = 0.2,
  taxRates = defaultTaxRates,
  savedCards = defaultSavedCards,
  currency = 'USD',
  locale = 'en-US',
  applyCoupon = demoCoupon,
  onSubscribe = () => wait(1200),
  labels: labelsProp,
  className,
  ...props
}: Checkout04Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const formRef = React.useRef<HTMLFormElement>(null)
  const countries = Object.keys(taxRates)

  const [planId, setPlanId] = React.useState(defaultPlan ?? (plans[1] ?? plans[0])?.id ?? '')
  const [period, setPeriod] = React.useState<BillingPeriod>(defaultPeriod)
  const [seats, setSeats] = React.useState(defaultSeats)
  const [country, setCountry] = React.useState(countries[0] ?? 'US')
  const [payWith, setPayWith] = React.useState(savedCards[0]?.id ?? 'new')
  const [card, setCard] = React.useState<{ last4: string; details: CardDetails | null }>({
    last4: '',
    details: null,
  })
  const [cardError, setCardError] = React.useState(false)
  const [couponText, setCouponText] = React.useState('')
  const [coupon, setCoupon] = React.useState<SubscriptionCoupon | null>(null)
  const [couponState, setCouponState] = React.useState<'idle' | 'checking' | 'invalid'>('idle')
  const [status, setStatus] = React.useState<'idle' | 'paying' | 'done'>('idle')
  const [failure, setFailure] = React.useState(false)
  const [today] = React.useState(() => new Date())

  const plan = plans.find((p) => p.id === planId) ?? plans[0]
  const min = plan?.minSeats ?? 1
  // Switching to a plan with a higher floor lifts the seats with it.
  const seatCount = Math.max(seats, min)
  const rate = taxRates[country] ?? 0
  const totals = plan
    ? subscriptionTotals(plan, period, seatCount, yearlyDiscount, coupon, rate)
    : null

  const fraction = React.useMemo(
    () =>
      new Intl.NumberFormat(locale, { style: 'currency', currency }).resolvedOptions()
        .maximumFractionDigits ?? 2,
    [locale, currency],
  )
  const money = React.useMemo(() => {
    const format = new Intl.NumberFormat(locale, { style: 'currency', currency })
    return (minor: number) => format.format(minor / 10 ** fraction)
  }, [locale, currency, fraction])
  const percent = React.useMemo(
    () => new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 2 }),
    [locale],
  )
  const countryName = React.useMemo(() => {
    let display: Intl.DisplayNames | undefined
    try {
      display = new Intl.DisplayNames([locale], { type: 'region' })
    } catch {}
    return (code: string) => display?.of(code) ?? code
  }, [locale])
  const renewsOn = React.useMemo(() => {
    const date = new Date(today)
    if (period === 'yearly') date.setFullYear(date.getFullYear() + 1)
    else date.setMonth(date.getMonth() + 1)
    return new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(date)
  }, [today, period, locale])

  const submitCoupon = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const code = couponText.trim()
    if (!code || couponState === 'checking') return
    setCouponState('checking')
    const found = await Promise.resolve(applyCoupon(code)).catch(() => null)
    setCoupon(found)
    setCouponState(found ? 'idle' : 'invalid')
    if (found) setCouponText('')
  }

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (status !== 'idle' || !plan || !totals) return
    if (payWith === 'new' && !card.details?.valid) {
      setCardError(true)
      formRef.current?.querySelector<HTMLInputElement>('[autocomplete=cc-number]')?.focus()
      return
    }
    setFailure(false)
    setStatus('paying')
    try {
      await onSubscribe({
        plan,
        period,
        seats: seatCount,
        coupon,
        country,
        payment:
          payWith === 'new' && card.details
            ? { brand: card.details.brand, last4: card.last4 }
            : { saved: payWith },
        totals,
      })
      setStatus('done')
    } catch {
      setFailure(true)
      setStatus('idle')
    }
  }

  const row = 'flex items-center justify-between gap-4'
  const done = status === 'done'

  return (
    <section
      data-slot="block-checkout-04"
      aria-labelledby={`${id}-title`}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-6xl px-6 py-10 @3xl:py-16">
        <h2 id={`${id}-title`} className="text-title">
          {labels.title}
        </h2>
        <p className="mt-2 text-muted-foreground">{labels.description}</p>

        <div className="mt-8 grid gap-10 @3xl:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] @3xl:items-start">
          <form ref={formRef} id={`${id}-form`} onSubmit={submit} noValidate className="grid gap-8">
            <div className="grid gap-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 id={`${id}-plan`} className="font-semibold text-lg">
                  {labels.plan}
                </h3>
                <BillingToggle
                  value={period}
                  onValueChange={setPeriod}
                  savings={yearlyDiscount > 0 ? yearlyDiscount : undefined}
                  monthlyLabel={labels.monthly}
                  yearlyLabel={labels.yearly}
                  locale={locale}
                />
              </div>
              <RadioCards
                value={planId}
                onValueChange={setPlanId}
                aria-labelledby={`${id}-plan`}
                disabled={done}
              >
                {plans.map((p) => (
                  <RadioCardsItem key={p.id} value={p.id}>
                    <RadioCardsTitle>{p.name}</RadioCardsTitle>
                    {p.description && (
                      <RadioCardsDescription>{p.description}</RadioCardsDescription>
                    )}
                    <RadioCardsPrice>
                      {fill(labels.perSeat, {
                        price: money(
                          period === 'yearly'
                            ? p.price - percentOf(p.price, yearlyDiscount * 100)
                            : p.price,
                        ),
                      })}
                    </RadioCardsPrice>
                  </RadioCardsItem>
                ))}
              </RadioCards>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border p-4">
              <div className="flex items-center gap-3">
                <span className="flex size-10 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <UsersIcon aria-hidden="true" className="size-5" />
                </span>
                <div>
                  <Label htmlFor={`${id}-seats`} className="font-semibold">
                    {labels.seats}
                  </Label>
                  {min > 1 && (
                    <p id={`${id}-seats-hint`} className="text-muted-foreground text-xs">
                      {fill(labels.minSeats, { count: min })}
                    </p>
                  )}
                </div>
              </div>
              <NumberField
                id={`${id}-seats`}
                value={seatCount}
                min={min}
                max={500}
                locale={locale}
                disabled={done}
                aria-describedby={min > 1 ? `${id}-seats-hint` : undefined}
                onValueChange={(next) => setSeats(next ?? min)}
                className="w-36"
              />
            </div>

            <fieldset className="grid gap-4">
              <legend className="mb-4 font-semibold text-lg">{labels.payment}</legend>
              <RadioCards
                value={payWith}
                onValueChange={(value) => {
                  setPayWith(value)
                  setCardError(false)
                }}
                aria-label={labels.payment}
                disabled={done}
                className="grid-cols-1"
              >
                {savedCards.map((saved) => (
                  <RadioCardsItem
                    key={saved.id}
                    value={saved.id}
                    aria-label={fill(labels.savedCard, {
                      brand: cardBrands[saved.brand].name,
                      last4: saved.last4,
                      expiry: saved.expiry,
                    })}
                    className="flex-row items-center gap-3"
                  >
                    <CardChip brand={saved.brand} />
                    <span aria-hidden="true" className="font-medium text-sm">
                      {cardBrands[saved.brand].name}{' '}
                      <span className="font-mono tabular-nums">•••• {saved.last4}</span>
                    </span>
                    <span
                      aria-hidden="true"
                      className="ml-auto font-mono text-muted-foreground text-xs"
                    >
                      {saved.expiry}
                    </span>
                  </RadioCardsItem>
                ))}
                <RadioCardsItem value="new" className="flex-row items-center gap-3">
                  <span className="flex h-7 w-10 items-center justify-center rounded-md border border-dashed">
                    <PlusIcon aria-hidden="true" className="size-4 text-muted-foreground" />
                  </span>
                  <RadioCardsTitle>{labels.newCard}</RadioCardsTitle>
                </RadioCardsItem>
              </RadioCards>
              {payWith === 'new' && (
                <div className="grid gap-3">
                  <CreditCardForm
                    onChange={(value, details) => {
                      setCard({ last4: value.number.slice(-4), details })
                      if (details.valid) setCardError(false)
                    }}
                  />
                  {cardError && <p className="text-destructive text-xs">{labels.invalidCard}</p>}
                </div>
              )}
            </fieldset>
          </form>

          <aside
            aria-labelledby={`${id}-summary`}
            className="grid gap-5 rounded-2xl border bg-card p-6 text-card-foreground shadow-sm @3xl:sticky @3xl:top-6"
          >
            <h3 id={`${id}-summary`} className="font-semibold text-lg">
              {labels.summary}
            </h3>

            {plan && totals && (
              <dl className="grid gap-2 text-sm">
                <div className={row}>
                  <dt className="text-muted-foreground">
                    {fill(labels.line, {
                      plan: plan.name,
                      seats: seatCount,
                      months: period === 'yearly' ? 12 : 1,
                    })}
                  </dt>
                  <dd className="tabular-nums">{money(totals.list)}</dd>
                </div>
                {totals.periodDiscount > 0 && (
                  <div className={row}>
                    <dt className="text-muted-foreground">{labels.yearlyDiscount}</dt>
                    <dd className="text-primary tabular-nums">−{money(totals.periodDiscount)}</dd>
                  </div>
                )}
                {coupon && (
                  <div className={row}>
                    <dt className="text-muted-foreground">{coupon.code}</dt>
                    <dd className="text-primary tabular-nums">−{money(totals.coupon)}</dd>
                  </div>
                )}
                <div className={row}>
                  <dt className="text-muted-foreground">
                    {fill(labels.tax, { rate: percent.format(rate / 100) })}
                  </dt>
                  <dd className="tabular-nums">{money(totals.tax)}</dd>
                </div>
              </dl>
            )}

            <form onSubmit={submitCoupon} noValidate className="grid gap-1.5">
              <Label htmlFor={`${id}-coupon`}>{labels.coupon}</Label>
              <div className="flex gap-2">
                <Input
                  id={`${id}-coupon`}
                  value={couponText}
                  autoComplete="off"
                  disabled={done}
                  aria-invalid={couponState === 'invalid' || undefined}
                  aria-describedby={couponState === 'invalid' ? `${id}-coupon-error` : undefined}
                  onChange={(e) => {
                    setCouponText(e.currentTarget.value)
                    if (couponState === 'invalid') setCouponState('idle')
                  }}
                  className="uppercase"
                />
                <Button
                  type="submit"
                  variant="outline"
                  loading={couponState === 'checking'}
                  disabled={!couponText.trim() || done}
                >
                  {labels.apply}
                </Button>
              </div>
              {couponState === 'invalid' && (
                <p id={`${id}-coupon-error`} className="text-destructive text-xs">
                  {labels.invalidCoupon}
                </p>
              )}
              {coupon && (
                <p
                  role="status"
                  className="mt-1 inline-flex w-fit items-center gap-1.5 rounded-full border bg-muted py-0.5 pr-0.5 pl-2.5 font-medium font-mono text-xs"
                >
                  <TagIcon aria-hidden="true" className="size-3.5" />
                  {coupon.code}
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    disabled={done}
                    aria-label={fill(labels.removeCoupon, { code: coupon.code })}
                    onClick={() => {
                      setCoupon(null)
                      document.getElementById(`${id}-coupon`)?.focus()
                    }}
                    className="size-6 rounded-full"
                  >
                    <XIcon />
                  </Button>
                </p>
              )}
            </form>

            <div className="grid gap-1.5 [&_[data-slot=native-select-wrapper]]:w-full">
              <Label htmlFor={`${id}-country`}>{labels.country}</Label>
              <NativeSelect
                id={`${id}-country`}
                form={`${id}-form`}
                autoComplete="billing country"
                value={country}
                disabled={done}
                onChange={(e) => setCountry(e.currentTarget.value)}
                className="w-full"
              >
                {countries.map((code) => (
                  <option key={code} value={code}>
                    {countryName(code)}
                  </option>
                ))}
              </NativeSelect>
            </div>

            {totals && (
              <div className="grid gap-1 border-t pt-4">
                <span className="text-muted-foreground text-sm">{labels.dueToday}</span>
                <Price
                  amount={totals.total / 10 ** fraction}
                  currency={currency}
                  locale={locale}
                  decimals={fraction}
                  duration={500}
                />
                <p className="text-muted-foreground text-xs">
                  {fill(labels.renews, { amount: money(totals.renewal), date: renewsOn })}
                </p>
              </div>
            )}

            <Button
              type="submit"
              form={`${id}-form`}
              size="lg"
              loading={status === 'paying'}
              disabled={done}
              className="w-full"
            >
              {done && <CheckIcon />}
              {done ? labels.subscribed : labels.subscribe}
            </Button>
            <p role="status" className="sr-only">
              {done ? labels.subscribed : ''}
            </p>
            {failure && (
              <p role="alert" className="text-center text-destructive text-sm">
                {labels.subscribeError}
              </p>
            )}
          </aside>
        </div>
      </div>
    </section>
  )
}

/** A small card face in the brand's colors, for a saved card in a list. */
function CardChip({ brand }: { brand: CardBrand }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'flex h-7 w-10 shrink-0 items-end justify-end rounded-md bg-linear-to-br p-1 font-bold text-[7px] text-white uppercase leading-none',
        brand === 'visa' && 'from-chart-1 to-chart-4',
        brand === 'mastercard' && 'from-neutral-700 to-neutral-900',
        brand !== 'visa' && brand !== 'mastercard' && 'from-chart-2 to-chart-5',
      )}
    >
      {cardBrands[brand].name.slice(0, 4)}
    </span>
  )
}

export { Checkout04 }
