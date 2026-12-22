'use client'

import {
  CheckIcon,
  ChevronDownIcon,
  LockIcon,
  PackageIcon,
  ShoppingBagIcon,
  TagIcon,
  XIcon,
} from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { type CardBrand, type CardDetails, CreditCardForm } from '@/components/ui/credit-card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { NativeSelect } from '@/components/ui/native-select'
import { PhoneInput } from '@/components/ui/phone-input'
import {
  RadioCards,
  RadioCardsDescription,
  RadioCardsItem,
  RadioCardsPrice,
  RadioCardsTitle,
} from '@/components/ui/radio-cards'
import { cn } from '@/lib/utils'

export interface CheckoutItem {
  id: string
  name: string
  /** A line under the name, like the color and size. */
  variant?: string
  image?: string
  /** In minor units, so 4800 is $48.00. */
  price: number
  quantity: number
}

export interface CheckoutDelivery {
  id: string
  name: string
  /** In minor units. 0 shows as free. */
  price: number
  /** Days from today it takes, at the soonest and the latest. */
  days: [number, number]
}

/** What a promo code takes off: a percentage of the subtotal, or a fixed amount in minor units. */
export interface CheckoutPromo {
  code: string
  percentOff?: number
  amountOff?: number
}

export interface CheckoutTotals {
  subtotal: number
  discount: number
  shipping: number
  tax: number
  total: number
}

export interface CheckoutAddress {
  name: string
  line1: string
  line2: string
  city: string
  postalCode: string
  /** ISO 3166-1 alpha-2 code. */
  country: string
}

export interface CheckoutOrder {
  email: string
  /** E.164, or empty. */
  phone: string
  address: CheckoutAddress
  delivery: CheckoutDelivery
  promo: CheckoutPromo | null
  /** Only what is safe to keep. A real charge goes through your payment provider's own fields. */
  card: { brand: CardBrand; last4: string }
  totals: CheckoutTotals
}

export interface Checkout01Labels {
  title: string
  contact: string
  email: string
  phone: string
  optional: string
  shipping: string
  name: string
  line1: string
  line2: string
  city: string
  postalCode: string
  country: string
  delivery: string
  free: string
  /** `{date}` is replaced. */
  arrives: string
  payment: string
  summary: string
  showSummary: string
  hideSummary: string
  /** `{count}` is replaced. */
  quantity: string
  promo: string
  apply: string
  /** `{code}` is replaced. */
  removePromo: string
  invalidPromo: string
  subtotal: string
  discount: string
  shippingCost: string
  tax: string
  total: string
  /** `{total}` is replaced. */
  pay: string
  paid: string
  /** `{email}` is replaced. */
  paidMessage: string
  payError: string
  required: string
  invalidEmail: string
  invalidPhone: string
  invalidCard: string
}

export interface Checkout01Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  items?: CheckoutItem[]
  deliveryOptions?: CheckoutDelivery[]
  /** ISO 4217 code. Default USD. */
  currency?: string
  /** For the money, the dates and the country names. Default en-US. */
  locale?: string
  /** Percent charged on the subtotal after the discount. 0 hides the line. */
  taxRate?: number
  /** Countries the store ships to, by ISO code. The first is picked. */
  countries?: string[]
  /** Checks a code. Return what it takes off, or null when it is not valid. May be async. */
  applyPromo?: (code: string) => CheckoutPromo | null | Promise<CheckoutPromo | null>
  /** Called once everything passes. Return a promise to keep the button busy; throw to show an error. */
  onPay?: (order: CheckoutOrder) => unknown
  labels?: Partial<Checkout01Labels>
}

const defaultLabels: Checkout01Labels = {
  title: 'Checkout',
  contact: 'Contact',
  email: 'Email',
  phone: 'Phone',
  optional: 'optional',
  shipping: 'Shipping address',
  name: 'Full name',
  line1: 'Address',
  line2: 'Apartment, suite, etc.',
  city: 'City',
  postalCode: 'Postal code',
  country: 'Country',
  delivery: 'Delivery',
  free: 'Free',
  arrives: 'Arrives {date}',
  payment: 'Payment',
  summary: 'Order summary',
  showSummary: 'Show order summary',
  hideSummary: 'Hide order summary',
  quantity: 'Quantity {count}',
  promo: 'Promo code',
  apply: 'Apply',
  removePromo: 'Remove code {code}',
  invalidPromo: 'That code is not valid.',
  subtotal: 'Subtotal',
  discount: 'Discount',
  shippingCost: 'Shipping',
  tax: 'Tax',
  total: 'Total',
  pay: 'Pay {total}',
  paid: 'Paid',
  paidMessage: 'Payment received. A receipt is on its way to {email}.',
  payError: 'The payment did not go through. Try again in a moment.',
  required: 'This field is required.',
  invalidEmail: 'Enter an email address like name@example.com.',
  invalidPhone: 'Enter the full phone number, or leave it empty.',
  invalidCard: 'Check the card details above.',
}

const defaultItems: CheckoutItem[] = [
  { id: 'tote', name: 'Everyday tote', variant: 'Canvas · Olive', price: 4800, quantity: 1 },
  { id: 'beanie', name: 'Merino beanie', variant: 'Charcoal', price: 2900, quantity: 2 },
  { id: 'bottle', name: 'Ceramic bottle', variant: '500 ml · Chalk', price: 3450, quantity: 1 },
]

const defaultDelivery: CheckoutDelivery[] = [
  { id: 'standard', name: 'Standard', price: 0, days: [5, 7] },
  { id: 'express', name: 'Express', price: 1200, days: [2, 3] },
  { id: 'next-day', name: 'Next day', price: 2900, days: [1, 1] },
]

const defaultCountries = ['US', 'CA', 'GB', 'IE', 'DE', 'FR', 'ES', 'AR', 'MX', 'BR', 'AU']

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))
const demoPromo = async (code: string): Promise<CheckoutPromo | null> => {
  await wait(500)
  return code.toUpperCase() === 'WELCOME10' ? { code: 'WELCOME10', percentOff: 10 } : null
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const fill = (template: string, values: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ''))

/**
 * `rate` percent of an integer amount, rounded half up to a whole minor unit. The rate is scaled
 * to an integer first, so 5.8% of 250 is 14.5, then 15, and never 14.4999…, then 14, the way a float product is.
 */
export function percentOf(amount: number, rate: number) {
  return Math.round((amount * Math.round(rate * 1000)) / 100000)
}

/** Everything in minor units, so the sums are exact integers and only the display divides. */
export function checkoutTotals(
  items: CheckoutItem[],
  shipping: number,
  promo: CheckoutPromo | null,
  taxRate = 0,
): CheckoutTotals {
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0)
  const off = promo ? (promo.amountOff ?? percentOf(subtotal, promo.percentOff ?? 0)) : 0
  const discount = Math.min(subtotal, off)
  const tax = percentOf(subtotal - discount, taxRate)
  return { subtotal, discount, shipping, tax, total: subtotal - discount + shipping + tax }
}

/** Formats minor units in the currency, with the currency's own number of decimals. */
function useMoney(locale: string, currency: string) {
  return React.useMemo(() => {
    const format = new Intl.NumberFormat(locale, { style: 'currency', currency })
    const scale = 10 ** (format.resolvedOptions().maximumFractionDigits ?? 2)
    return (minor: number) => format.format(minor / scale)
  }, [locale, currency])
}

type Field = 'email' | 'phone' | 'name' | 'line1' | 'city' | 'postalCode'
type Errors = Partial<Record<Field | 'card', string>>

const cardInput: Record<keyof CardDetails['errors'], string> = {
  number: 'cc-number',
  name: 'cc-name',
  expiry: 'cc-exp',
  cvc: 'cc-csc',
}

/**
 * A one-page checkout: contact, shipping address, delivery options with their arrival dates,
 * the card with its brand read from the number, a promo code, and an order summary that stays
 * in view on wide screens and folds into a bar with the total on narrow ones. Every field says
 * what is wrong under it; paying keeps the button busy, then marks it paid.
 */
function Checkout01({
  items = defaultItems,
  deliveryOptions = defaultDelivery,
  currency = 'USD',
  locale = 'en-US',
  taxRate = 0,
  countries = defaultCountries,
  applyPromo = demoPromo,
  onPay = () => wait(1200),
  labels: labelsProp,
  className,
  ...props
}: Checkout01Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const formRef = React.useRef<HTMLFormElement>(null)
  const money = useMoney(locale, currency)
  const [today] = React.useState(() => new Date())

  const [values, setValues] = React.useState<Record<Field, string>>({
    email: '',
    phone: '',
    name: '',
    line1: '',
    city: '',
    postalCode: '',
  })
  const [phoneComplete, setPhoneComplete] = React.useState(true)
  const [line2, setLine2] = React.useState('')
  const [country, setCountry] = React.useState(countries[0] ?? 'US')
  const [deliveryId, setDeliveryId] = React.useState(deliveryOptions[0]?.id ?? '')
  const [card, setCard] = React.useState<{ last4: string; details: CardDetails }>({
    last4: '',
    details: { brand: 'unknown', valid: false, errors: { number: '' } },
  })
  const [errors, setErrors] = React.useState<Errors>({})
  const [submitted, setSubmitted] = React.useState(false)
  const [status, setStatus] = React.useState<'idle' | 'paying' | 'paid'>('idle')
  const [failure, setFailure] = React.useState(false)
  const [summaryOpen, setSummaryOpen] = React.useState(false)

  const [promoText, setPromoText] = React.useState('')
  const [promo, setPromo] = React.useState<CheckoutPromo | null>(null)
  const [promoState, setPromoState] = React.useState<'idle' | 'checking' | 'invalid'>('idle')

  const delivery = deliveryOptions.find((d) => d.id === deliveryId) ?? deliveryOptions[0]
  const totals = checkoutTotals(items, delivery?.price ?? 0, promo, taxRate)

  const countryNames = React.useMemo(() => {
    let display: Intl.DisplayNames | undefined
    try {
      display = new Intl.DisplayNames([locale], { type: 'region' })
    } catch {}
    return (code: string) => display?.of(code) ?? code
  }, [locale])

  const dates = React.useMemo(() => {
    const format = new Intl.DateTimeFormat(locale, {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    })
    const after = (days: number) => {
      const date = new Date(today)
      date.setDate(date.getDate() + days)
      return date
    }
    return ([min, max]: [number, number]) =>
      min === max ? format.format(after(min)) : format.formatRange(after(min), after(max))
  }, [locale, today])

  const check = (next: Record<Field, string>, complete: boolean, details: CardDetails): Errors => {
    const found: Errors = {}
    for (const field of ['email', 'name', 'line1', 'city', 'postalCode'] as const) {
      if (!next[field].trim()) found[field] = labels.required
    }
    if (!found.email && !EMAIL.test(next.email.trim())) found.email = labels.invalidEmail
    if (next.phone && !complete) found.phone = labels.invalidPhone
    if (!details.valid) found.card = labels.invalidCard
    return found
  }

  // After the first try, every edit checks again so a message leaves as soon as it is fixed.
  const update = (patch: Partial<Record<Field, string>>, complete = phoneComplete) => {
    const next = { ...values, ...patch }
    setValues(next)
    if (submitted) setErrors(check(next, complete, card.details))
  }
  const blur = (field: Field) => () => {
    if (!values[field]) return
    const message = check(values, phoneComplete, card.details)[field]
    setErrors((prev) => ({ ...prev, [field]: message }))
  }

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (status !== 'idle' || !delivery) return
    setSubmitted(true)
    const found = check(values, phoneComplete, card.details)
    setErrors(found)
    const first = (['email', 'phone', 'name', 'line1', 'city', 'postalCode'] as const).find(
      (f) => found[f],
    )
    if (first) {
      document.getElementById(`${id}-${first}`)?.focus()
      return
    }
    if (found.card) {
      const field = (Object.keys(card.details.errors)[0] ?? 'number') as keyof typeof cardInput
      formRef.current
        ?.querySelector<HTMLInputElement>(`[autocomplete=${cardInput[field]}]`)
        ?.focus()
      return
    }
    setFailure(false)
    setStatus('paying')
    try {
      await onPay({
        email: values.email.trim(),
        phone: values.phone,
        address: {
          name: values.name.trim(),
          line1: values.line1.trim(),
          line2: line2.trim(),
          city: values.city.trim(),
          postalCode: values.postalCode.trim(),
          country,
        },
        delivery,
        promo,
        card: { brand: card.details.brand, last4: card.last4 },
        totals,
      })
      setStatus('paid')
    } catch {
      setFailure(true)
      setStatus('idle')
    }
  }

  const submitPromo = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const code = promoText.trim()
    if (!code || promoState === 'checking') return
    setPromoState('checking')
    const found = await Promise.resolve(applyPromo(code)).catch(() => null)
    setPromo(found)
    setPromoState(found ? 'idle' : 'invalid')
    if (found) setPromoText('')
  }

  const fieldProps = (field: Field) => ({
    id: `${id}-${field}`,
    'aria-invalid': errors[field] ? true : undefined,
    'aria-describedby': errors[field] ? `${id}-${field}-error` : undefined,
    onBlur: blur(field),
  })
  const errorFor = (field: Field | 'card') =>
    errors[field] ? (
      <p id={`${id}-${field}-error`} className="text-destructive text-xs">
        {errors[field]}
      </p>
    ) : null
  const textField = (field: Field, label: string, autoComplete: string, className?: string) => (
    <div className={cn('grid content-start gap-1.5', className)}>
      <Label htmlFor={`${id}-${field}`}>{label}</Label>
      <Input
        {...fieldProps(field)}
        autoComplete={autoComplete}
        value={values[field]}
        onChange={(e) => update({ [field]: e.currentTarget.value })}
      />
      {errorFor(field)}
    </div>
  )
  const legend = 'mb-4 font-semibold text-lg'
  const row = 'flex items-center justify-between gap-4'

  return (
    <section
      data-slot="block-checkout-01"
      aria-labelledby={`${id}-title`}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-6xl px-6 py-10 @3xl:py-16">
        <h2 id={`${id}-title`} className="text-title">
          {labels.title}
        </h2>

        <div className="mt-8 grid gap-10 @3xl:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] @3xl:items-start @5xl:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
          <aside
            aria-labelledby={`${id}-summary`}
            className="rounded-xl border bg-card text-card-foreground @3xl:sticky @3xl:top-6 @3xl:order-last"
          >
            {/* Narrow screens fold the summary into this bar; wide ones hide the bar and keep it open. */}
            <button
              type="button"
              aria-expanded={summaryOpen}
              aria-controls={`${id}-summary-panel`}
              onClick={() => setSummaryOpen((open) => !open)}
              className="flex w-full items-center gap-2 rounded-xl p-4 text-left text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 @3xl:hidden"
            >
              <ShoppingBagIcon aria-hidden="true" className="size-4 text-muted-foreground" />
              <span className="font-medium">
                {summaryOpen ? labels.hideSummary : labels.showSummary}
              </span>
              <ChevronDownIcon
                aria-hidden="true"
                className={cn(
                  'size-4 text-muted-foreground transition-transform motion-reduce:transition-none',
                  summaryOpen && 'rotate-180',
                )}
              />
              <span className="ml-auto font-semibold tabular-nums">{money(totals.total)}</span>
            </button>

            <div
              id={`${id}-summary-panel`}
              className={cn(
                'border-t p-4 @3xl:block @3xl:border-t-0 @3xl:p-6',
                !summaryOpen && 'hidden',
              )}
            >
              <h3 id={`${id}-summary`} className="sr-only font-semibold text-lg @3xl:not-sr-only">
                {labels.summary}
              </h3>
              <ul className="grid gap-4 @3xl:mt-4">
                {items.map((item) => (
                  <li key={item.id} className="flex items-center gap-3">
                    <span className="relative flex size-14 shrink-0 items-center justify-center rounded-lg border bg-muted">
                      {item.image ? (
                        <img
                          src={item.image}
                          alt=""
                          className="size-full rounded-lg object-cover"
                        />
                      ) : (
                        <PackageIcon aria-hidden="true" className="size-5 text-muted-foreground" />
                      )}
                      <span className="absolute -top-2 -right-2 flex size-5 items-center justify-center rounded-full bg-foreground font-medium text-[11px] text-background tabular-nums">
                        <span aria-hidden="true">{item.quantity}</span>
                        <span className="sr-only">
                          {fill(labels.quantity, { count: item.quantity })}
                        </span>
                      </span>
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium text-sm">{item.name}</span>
                      {item.variant && (
                        <span className="block truncate text-muted-foreground text-xs">
                          {item.variant}
                        </span>
                      )}
                    </span>
                    <span className="text-sm tabular-nums">
                      {money(item.price * item.quantity)}
                    </span>
                  </li>
                ))}
              </ul>

              <form onSubmit={submitPromo} className="mt-6 grid gap-1.5" noValidate>
                <Label htmlFor={`${id}-promo`}>{labels.promo}</Label>
                <div className="flex gap-2">
                  <Input
                    id={`${id}-promo`}
                    value={promoText}
                    autoComplete="off"
                    aria-invalid={promoState === 'invalid' || undefined}
                    aria-describedby={promoState === 'invalid' ? `${id}-promo-error` : undefined}
                    onChange={(e) => {
                      setPromoText(e.currentTarget.value)
                      if (promoState === 'invalid') setPromoState('idle')
                    }}
                    className="uppercase placeholder:normal-case"
                  />
                  <Button
                    type="submit"
                    variant="outline"
                    loading={promoState === 'checking'}
                    disabled={!promoText.trim()}
                  >
                    {labels.apply}
                  </Button>
                </div>
                {promoState === 'invalid' && (
                  <p id={`${id}-promo-error`} className="text-destructive text-xs">
                    {labels.invalidPromo}
                  </p>
                )}
                {promo && (
                  <p
                    role="status"
                    className="mt-1 inline-flex w-fit items-center gap-1.5 rounded-full border bg-muted py-0.5 pr-0.5 pl-2.5 font-medium font-mono text-xs"
                  >
                    <TagIcon aria-hidden="true" className="size-3.5" />
                    {promo.code}
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={fill(labels.removePromo, { code: promo.code })}
                      onClick={() => {
                        setPromo(null)
                        document.getElementById(`${id}-promo`)?.focus()
                      }}
                      className="size-6 rounded-full"
                    >
                      <XIcon />
                    </Button>
                  </p>
                )}
              </form>

              <dl className="mt-6 grid gap-2 border-t pt-4 text-sm">
                <div className={row}>
                  <dt className="text-muted-foreground">{labels.subtotal}</dt>
                  <dd className="tabular-nums">{money(totals.subtotal)}</dd>
                </div>
                {totals.discount > 0 && (
                  <div className={row}>
                    <dt className="text-muted-foreground">{labels.discount}</dt>
                    <dd className="tabular-nums">−{money(totals.discount)}</dd>
                  </div>
                )}
                <div className={row}>
                  <dt className="text-muted-foreground">{labels.shippingCost}</dt>
                  <dd className="tabular-nums">
                    {totals.shipping ? money(totals.shipping) : labels.free}
                  </dd>
                </div>
                {taxRate > 0 && (
                  <div className={row}>
                    <dt className="text-muted-foreground">{labels.tax}</dt>
                    <dd className="tabular-nums">{money(totals.tax)}</dd>
                  </div>
                )}
                <div className={cn(row, 'mt-2 border-t pt-3 font-semibold text-base')}>
                  <dt>{labels.total}</dt>
                  <dd className="tabular-nums" aria-live="polite">
                    {money(totals.total)}
                  </dd>
                </div>
              </dl>
            </div>
          </aside>

          <form ref={formRef} onSubmit={submit} noValidate className="grid gap-10">
            <fieldset>
              <legend className={legend}>{labels.contact}</legend>
              <div className="grid gap-4 @xl:grid-cols-2">
                {textField('email', labels.email, 'email')}
                <div className="grid content-start gap-1.5">
                  <Label htmlFor={`${id}-phone`}>
                    {labels.phone}{' '}
                    <span className="font-normal text-muted-foreground">({labels.optional})</span>
                  </Label>
                  <PhoneInput
                    {...fieldProps('phone')}
                    defaultCountry={country}
                    value={values.phone}
                    onValueChange={(value, details) => {
                      setPhoneComplete(details.complete)
                      update({ phone: value }, details.complete)
                    }}
                  />
                  {errorFor('phone')}
                </div>
              </div>
            </fieldset>

            <fieldset>
              <legend className={legend}>{labels.shipping}</legend>
              <div className="grid gap-4 @xl:grid-cols-6">
                {textField('name', labels.name, 'shipping name', '@xl:col-span-6')}
                {textField('line1', labels.line1, 'shipping address-line1', '@xl:col-span-4')}
                <div className="grid content-start gap-1.5 @xl:col-span-2">
                  <Label htmlFor={`${id}-line2`}>
                    {labels.line2} <span className="sr-only">({labels.optional})</span>
                  </Label>
                  <Input
                    id={`${id}-line2`}
                    autoComplete="shipping address-line2"
                    value={line2}
                    onChange={(e) => setLine2(e.currentTarget.value)}
                  />
                </div>
                {textField('city', labels.city, 'shipping address-level2', '@xl:col-span-2')}
                {textField(
                  'postalCode',
                  labels.postalCode,
                  'shipping postal-code',
                  '@xl:col-span-2',
                )}
                <div className="grid content-start gap-1.5 @xl:col-span-2 [&_[data-slot=native-select-wrapper]]:w-full">
                  <Label htmlFor={`${id}-country`}>{labels.country}</Label>
                  <NativeSelect
                    id={`${id}-country`}
                    autoComplete="shipping country"
                    value={country}
                    onChange={(e) => setCountry(e.currentTarget.value)}
                    className="w-full"
                  >
                    {countries.map((code) => (
                      <option key={code} value={code}>
                        {countryNames(code)}
                      </option>
                    ))}
                  </NativeSelect>
                </div>
              </div>
            </fieldset>

            {deliveryOptions.length > 0 && (
              <fieldset>
                <legend className={legend}>{labels.delivery}</legend>
                <RadioCards
                  value={deliveryId}
                  onValueChange={setDeliveryId}
                  aria-label={labels.delivery}
                >
                  {deliveryOptions.map((option) => (
                    <RadioCardsItem key={option.id} value={option.id}>
                      <RadioCardsTitle>{option.name}</RadioCardsTitle>
                      <RadioCardsDescription>
                        {fill(labels.arrives, { date: dates(option.days) })}
                      </RadioCardsDescription>
                      <RadioCardsPrice>
                        {option.price ? money(option.price) : labels.free}
                      </RadioCardsPrice>
                    </RadioCardsItem>
                  ))}
                </RadioCards>
              </fieldset>
            )}

            <fieldset>
              <legend className={legend}>{labels.payment}</legend>
              <CreditCardForm
                onChange={(value, details) => {
                  const next = { last4: value.number.slice(-4), details }
                  setCard(next)
                  if (submitted) setErrors(check(values, phoneComplete, details))
                }}
              />
              {errors.card && <div className="mt-3">{errorFor('card')}</div>}
            </fieldset>

            <div className="grid gap-3">
              <Button
                type="submit"
                size="lg"
                loading={status === 'paying'}
                disabled={status === 'paid'}
                className="w-full"
              >
                {status === 'paid' ? <CheckIcon /> : <LockIcon />}
                {status === 'paid' ? labels.paid : fill(labels.pay, { total: money(totals.total) })}
              </Button>
              <p role="status" className="text-center text-sm">
                {status === 'paid' && fill(labels.paidMessage, { email: values.email.trim() })}
              </p>
              {failure && (
                <p role="alert" className="text-center text-destructive text-sm">
                  {labels.payError}
                </p>
              )}
            </div>
          </form>
        </div>
      </div>
    </section>
  )
}

export { Checkout01 }
