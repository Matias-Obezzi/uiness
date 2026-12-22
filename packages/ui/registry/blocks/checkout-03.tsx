'use client'

import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CalendarClockIcon,
  CheckIcon,
  CreditCardIcon,
  LandmarkIcon,
  PackageIcon,
  PencilIcon,
  Trash2Icon,
} from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import {
  type CardBrand,
  type CardDetails,
  CreditCardForm,
  cardBrands,
} from '@/components/ui/credit-card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { NumberField } from '@/components/ui/number-field'
import {
  RadioCards,
  RadioCardsDescription,
  RadioCardsIcon,
  RadioCardsItem,
  RadioCardsTitle,
} from '@/components/ui/radio-cards'
import { SegmentedControl, SegmentedControlItem } from '@/components/ui/segmented-control'
import { Stepper } from '@/components/ui/stepper'
import { cn } from '@/lib/utils'

export interface StepCheckoutItem {
  id: string
  name: string
  variant?: string
  image?: string
  /** In minor units, so 4800 is $48.00. */
  price: number
  quantity: number
}

export type StepPaymentMethod = 'card' | 'later' | 'bank'

export interface StepCheckoutOrder {
  contact: { name: string; email: string }
  address: { line1: string; city: string; postalCode: string }
  /** The picked day, as `YYYY-MM-DD` in local time, and the time window's id. */
  delivery: { date: string; window: string; price: number }
  payment: { method: StepPaymentMethod; card: { brand: CardBrand; last4: string } | null }
  items: StepCheckoutItem[]
  totals: { subtotal: number; delivery: number; tax: number; total: number }
}

export interface Checkout03Labels {
  title: string
  steps: [string, string, string, string]
  name: string
  email: string
  line1: string
  city: string
  postalCode: string
  day: string
  window: string
  windows: Record<string, string>
  free: string
  method: string
  card: string
  cardHint: string
  later: string
  laterHint: string
  bank: string
  bankHint: string
  shipTo: string
  deliverOn: string
  payWith: string
  /** `{step}` is replaced. */
  edit: string
  back: string
  next: string
  /** `{total}` is replaced. */
  place: string
  placed: string
  /** `{email}` is replaced. */
  placedMessage: string
  placeError: string
  summary: string
  /** `{name}` is replaced. */
  quantity: string
  /** `{name}` is replaced. */
  remove: string
  empty: string
  subtotal: string
  delivery: string
  tax: string
  total: string
  required: string
  invalidEmail: string
  invalidCard: string
}

export interface Checkout03Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  items?: StepCheckoutItem[]
  /** ISO 4217 code. Default USD. */
  currency?: string
  /** For the money and the dates. Default en-US. */
  locale?: string
  /** Percent charged on the subtotal. 0 hides the line. */
  taxRate?: number
  /** How many delivery days to offer, starting tomorrow. Sundays are skipped. Default 6. */
  days?: number
  /** Delivery price in minor units for a day this many days away. */
  deliveryPrice?: (daysAway: number) => number
  /** Time window ids, named by `labels.windows`. The first is picked. */
  windows?: string[]
  /** Called from the review step. Return a promise to keep the button busy; throw to show an error. */
  onPlaceOrder?: (order: StepCheckoutOrder) => unknown
  labels?: Partial<Checkout03Labels>
}

const defaultLabels: Checkout03Labels = {
  title: 'Checkout',
  steps: ['Shipping', 'Delivery', 'Payment', 'Review'],
  name: 'Full name',
  email: 'Email',
  line1: 'Address',
  city: 'City',
  postalCode: 'Postal code',
  day: 'Delivery day',
  window: 'Time window',
  windows: { morning: '8–12', afternoon: '12–17', evening: '17–21' },
  free: 'Free',
  method: 'Payment method',
  card: 'Card',
  cardHint: 'Charged when it ships',
  later: 'Pay later',
  laterHint: 'Four payments, no interest',
  bank: 'Bank transfer',
  bankHint: 'Ships once it clears',
  shipTo: 'Ship to',
  deliverOn: 'Delivery',
  payWith: 'Payment',
  edit: 'Edit {step}',
  back: 'Back',
  next: 'Continue',
  place: 'Place order · {total}',
  placed: 'Order placed',
  placedMessage: 'Thank you. The confirmation is on its way to {email}.',
  placeError: 'The order did not go through. Try again in a moment.',
  summary: 'Order summary',
  quantity: 'Quantity of {name}',
  remove: 'Remove {name}',
  empty: 'Your bag is empty.',
  subtotal: 'Subtotal',
  delivery: 'Delivery',
  tax: 'Tax',
  total: 'Total',
  required: 'This field is required.',
  invalidEmail: 'Enter an email address like name@example.com.',
  invalidCard: 'Check the card details above.',
}

const defaultItems: StepCheckoutItem[] = [
  { id: 'lamp', name: 'Arc floor lamp', variant: 'Brass', price: 18900, quantity: 1 },
  { id: 'bulb', name: 'Warm LED bulb', variant: 'E27 · 2700K', price: 900, quantity: 2 },
  { id: 'rug', name: 'Wool rug', variant: '160 × 230 cm', price: 24500, quantity: 1 },
]

// Sooner costs more: tomorrow, the day after, then free.
const defaultDeliveryPrice = (daysAway: number) => (daysAway <= 1 ? 1500 : daysAway === 2 ? 700 : 0)

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const fill = (template: string, values: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ''))
const isoDay = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

type Field = 'name' | 'email' | 'line1' | 'city' | 'postalCode'
const FIELDS: Field[] = ['name', 'email', 'line1', 'city', 'postalCode']
const autoComplete: Record<Field, string> = {
  name: 'shipping name',
  email: 'email',
  line1: 'shipping address-line1',
  city: 'shipping address-level2',
  postalCode: 'shipping postal-code',
}

/**
 * A checkout in four steps: shipping, a delivery day and time window, the payment method, and a
 * review where each part has an edit button that jumps back to it. The stepper on top goes back
 * to any finished step, and each step checks its own fields before moving on. The bag beside it
 * stays editable the whole way, and the delivery price follows the day picked.
 */
function Checkout03({
  items: itemsProp = defaultItems,
  currency = 'USD',
  locale = 'en-US',
  taxRate = 0,
  days = 6,
  deliveryPrice = defaultDeliveryPrice,
  windows = ['morning', 'afternoon', 'evening'],
  onPlaceOrder = () => wait(1200),
  labels: labelsProp,
  className,
  ...props
}: Checkout03Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const headingRef = React.useRef<HTMLHeadingElement>(null)
  const moved = React.useRef(false)

  const [step, setStep] = React.useState(0)
  const [reached, setReached] = React.useState(0)
  const [items, setItems] = React.useState(itemsProp)
  const [values, setValues] = React.useState<Record<Field, string>>({
    name: '',
    email: '',
    line1: '',
    city: '',
    postalCode: '',
  })
  const [errors, setErrors] = React.useState<Partial<Record<Field | 'card', string>>>({})
  const [today] = React.useState(() => new Date())
  const dates = React.useMemo(() => {
    const list: { date: Date; away: number }[] = []
    for (let away = 1; list.length < days; away++) {
      const date = new Date(today)
      date.setDate(date.getDate() + away)
      if (date.getDay() !== 0) list.push({ date, away })
    }
    return list
  }, [today, days])
  const [day, setDay] = React.useState(() => isoDay(dates[0]?.date ?? today))
  const [windowId, setWindowId] = React.useState(windows[0] ?? '')
  const [method, setMethod] = React.useState<StepPaymentMethod>('card')
  const [card, setCard] = React.useState<{ last4: string; details: CardDetails | null }>({
    last4: '',
    details: null,
  })
  const [status, setStatus] = React.useState<'idle' | 'placing' | 'placed'>('idle')
  const [failure, setFailure] = React.useState(false)

  const money = React.useMemo(() => {
    const format = new Intl.NumberFormat(locale, { style: 'currency', currency })
    const scale = 10 ** (format.resolvedOptions().maximumFractionDigits ?? 2)
    return (minor: number) => format.format(minor / scale)
  }, [locale, currency])
  const dayFormat = React.useMemo(
    () => ({
      weekday: new Intl.DateTimeFormat(locale, { weekday: 'short' }),
      day: new Intl.DateTimeFormat(locale, { day: 'numeric' }),
      month: new Intl.DateTimeFormat(locale, { month: 'short' }),
      long: new Intl.DateTimeFormat(locale, { weekday: 'long', month: 'long', day: 'numeric' }),
    }),
    [locale],
  )

  const picked = dates.find((d) => isoDay(d.date) === day) ?? dates[0]
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0)
  const delivery = picked ? deliveryPrice(picked.away) : 0
  const tax = Math.round((subtotal * Math.round(taxRate * 1000)) / 100000)
  const total = subtotal + delivery + tax

  // A new step moves focus to its heading, so a screen reader hears where it landed.
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs on every step change
  React.useEffect(() => {
    if (moved.current) headingRef.current?.focus()
  }, [step])

  const go = (next: number) => {
    moved.current = true
    setStep(next)
    setReached((r) => Math.max(r, next))
  }

  const checkShipping = (next: Record<Field, string>) => {
    const found: Partial<Record<Field, string>> = {}
    for (const field of FIELDS) if (!next[field].trim()) found[field] = labels.required
    if (!found.email && !EMAIL.test(next.email.trim())) found.email = labels.invalidEmail
    return found
  }

  const advance = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (step === 0) {
      const found = checkShipping(values)
      setErrors(found)
      const first = FIELDS.find((f) => found[f])
      if (first) return document.getElementById(`${id}-${first}`)?.focus()
    }
    if (step === 2 && method === 'card' && !card.details?.valid) {
      setErrors({ card: labels.invalidCard })
      return event.currentTarget
        .querySelector<HTMLInputElement>('[autocomplete=cc-number]')
        ?.focus()
    }
    // Back from an edit on the review, a step that passes returns straight to the review.
    if (step < 3) return go(reached === 3 ? 3 : step + 1)
    place()
  }

  const place = async () => {
    if (status !== 'idle' || !items.length) return
    setFailure(false)
    setStatus('placing')
    try {
      await onPlaceOrder({
        contact: { name: values.name.trim(), email: values.email.trim() },
        address: {
          line1: values.line1.trim(),
          city: values.city.trim(),
          postalCode: values.postalCode.trim(),
        },
        delivery: { date: day, window: windowId, price: delivery },
        payment: {
          method,
          card:
            method === 'card' && card.details
              ? { brand: card.details.brand, last4: card.last4 }
              : null,
        },
        items,
        totals: { subtotal, delivery, tax, total },
      })
      setStatus('placed')
    } catch {
      setFailure(true)
      setStatus('idle')
    }
  }

  const update = (field: Field, value: string) => {
    const next = { ...values, [field]: value }
    setValues(next)
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: checkShipping(next)[field] }))
  }

  const methods = [
    { id: 'card', title: labels.card, hint: labels.cardHint, icon: CreditCardIcon },
    { id: 'later', title: labels.later, hint: labels.laterHint, icon: CalendarClockIcon },
    { id: 'bank', title: labels.bank, hint: labels.bankHint, icon: LandmarkIcon },
  ] as const
  const methodInfo = methods.find((m) => m.id === method) ?? methods[0]
  const done = status === 'placed'
  const row = 'flex items-center justify-between gap-4'

  const review = (index: number, title: string, body: React.ReactNode) => (
    <div className="flex items-start gap-4 border-b py-4 last:border-b-0">
      <div className="min-w-0 flex-1">
        <h4 className="font-medium text-muted-foreground text-xs uppercase tracking-wide">
          {title}
        </h4>
        <div className="mt-1 text-sm">{body}</div>
      </div>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        disabled={done}
        aria-label={fill(labels.edit, { step: labels.steps[index] ?? '' })}
        onClick={() => go(index)}
      >
        <PencilIcon />
        <span aria-hidden="true">{fill(labels.edit, { step: '' }).trim()}</span>
      </Button>
    </div>
  )

  return (
    <section
      data-slot="block-checkout-03"
      aria-labelledby={`${id}-title`}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-6xl px-6 py-10 @3xl:py-16">
        <h2 id={`${id}-title`} className="text-title">
          {labels.title}
        </h2>

        <div className="mt-8 grid gap-10 @3xl:grid-cols-[minmax(0,1fr)_minmax(0,21rem)] @3xl:items-start">
          <div className="min-w-0">
            <Stepper
              value={done ? 4 : step}
              onValueChange={done ? undefined : go}
              clickable={done ? false : 'complete'}
              steps={labels.steps.map((title) => ({ title }))}
            />

            <form onSubmit={advance} noValidate className="mt-8">
              <h3
                ref={headingRef}
                tabIndex={-1}
                className="mb-5 font-semibold text-lg outline-none"
              >
                {labels.steps[step]}
              </h3>

              {step === 0 && (
                <div className="grid gap-4 @xl:grid-cols-6">
                  {FIELDS.map((field) => (
                    <div
                      key={field}
                      className={cn(
                        'grid content-start gap-1.5',
                        field === 'name' || field === 'email' ? '@xl:col-span-3' : '@xl:col-span-2',
                        field === 'line1' && '@xl:col-span-6',
                      )}
                    >
                      <Label htmlFor={`${id}-${field}`}>{labels[field]}</Label>
                      <Input
                        id={`${id}-${field}`}
                        type={field === 'email' ? 'email' : 'text'}
                        autoComplete={autoComplete[field]}
                        value={values[field]}
                        onChange={(e) => update(field, e.currentTarget.value)}
                        aria-invalid={errors[field] ? true : undefined}
                        aria-describedby={errors[field] ? `${id}-${field}-error` : undefined}
                      />
                      {errors[field] && (
                        <p id={`${id}-${field}-error`} className="text-destructive text-xs">
                          {errors[field]}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {step === 1 && (
                <div className="grid gap-6">
                  <fieldset className="grid gap-3">
                    <legend className="mb-3 font-medium text-sm">{labels.day}</legend>
                    <RadioCards
                      value={day}
                      onValueChange={setDay}
                      aria-label={labels.day}
                      className="grid-cols-3 @xl:grid-cols-6"
                    >
                      {dates.map(({ date, away }) => {
                        const price = deliveryPrice(away)
                        return (
                          <RadioCardsItem
                            key={isoDay(date)}
                            value={isoDay(date)}
                            indicator={false}
                            aria-label={`${dayFormat.long.format(date)}, ${price ? money(price) : labels.free}`}
                            className="items-center gap-0 px-2 py-3 text-center"
                          >
                            <span
                              aria-hidden="true"
                              className="text-muted-foreground text-xs uppercase"
                            >
                              {dayFormat.weekday.format(date)}
                            </span>
                            <span
                              aria-hidden="true"
                              className="font-semibold text-2xl tabular-nums"
                            >
                              {dayFormat.day.format(date)}
                            </span>
                            <span aria-hidden="true" className="text-muted-foreground text-xs">
                              {dayFormat.month.format(date)}
                            </span>
                            <span
                              aria-hidden="true"
                              className={cn(
                                'mt-2 rounded-full px-2 py-0.5 font-medium text-[11px] tabular-nums',
                                price ? 'bg-muted' : 'bg-primary/10 text-primary',
                              )}
                            >
                              {price ? money(price) : labels.free}
                            </span>
                          </RadioCardsItem>
                        )
                      })}
                    </RadioCards>
                  </fieldset>
                  <div className="grid gap-3">
                    <span id={`${id}-window`} className="font-medium text-sm">
                      {labels.window}
                    </span>
                    <SegmentedControl
                      value={windowId}
                      onValueChange={setWindowId}
                      aria-labelledby={`${id}-window`}
                      fullWidth
                      className="@xl:max-w-md"
                    >
                      {windows.map((w) => (
                        <SegmentedControlItem key={w} value={w} className="tabular-nums">
                          {labels.windows[w] ?? w}
                        </SegmentedControlItem>
                      ))}
                    </SegmentedControl>
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="grid gap-6">
                  <RadioCards
                    value={method}
                    onValueChange={(value) => {
                      setMethod(value as StepPaymentMethod)
                      setErrors({})
                    }}
                    aria-label={labels.method}
                  >
                    {methods.map((m) => (
                      <RadioCardsItem key={m.id} value={m.id}>
                        <RadioCardsIcon>
                          <m.icon />
                        </RadioCardsIcon>
                        <RadioCardsTitle>{m.title}</RadioCardsTitle>
                        <RadioCardsDescription>{m.hint}</RadioCardsDescription>
                      </RadioCardsItem>
                    ))}
                  </RadioCards>
                  {method === 'card' && (
                    <div className="grid gap-3">
                      <CreditCardForm
                        onChange={(value, details) => {
                          setCard({ last4: value.number.slice(-4), details })
                          if (details.valid) setErrors({})
                        }}
                      />
                      {errors.card && <p className="text-destructive text-xs">{errors.card}</p>}
                    </div>
                  )}
                </div>
              )}

              {step === 3 && (
                <div className="rounded-xl border px-4">
                  {review(
                    0,
                    labels.shipTo,
                    <>
                      <p className="font-medium">{values.name}</p>
                      <p className="text-muted-foreground">
                        {[values.line1, values.city, values.postalCode].join(', ')}
                      </p>
                      <p className="text-muted-foreground">{values.email}</p>
                    </>,
                  )}
                  {review(
                    1,
                    labels.deliverOn,
                    <p>
                      {picked && dayFormat.long.format(picked.date)} ·{' '}
                      <span className="tabular-nums">{labels.windows[windowId] ?? windowId}</span>
                    </p>,
                  )}
                  {review(
                    2,
                    labels.payWith,
                    <p className="flex items-center gap-2">
                      <methodInfo.icon
                        aria-hidden="true"
                        className="size-4 text-muted-foreground"
                      />
                      {method === 'card' && card.details
                        ? `${cardBrands[card.details.brand].name} •••• ${card.last4}`
                        : methodInfo.title}
                    </p>,
                  )}
                </div>
              )}

              <div className="mt-8 flex flex-wrap items-center gap-3">
                {step > 0 && !done && (
                  <Button type="button" variant="outline" size="lg" onClick={() => go(step - 1)}>
                    <ArrowLeftIcon />
                    {labels.back}
                  </Button>
                )}
                <Button
                  type="submit"
                  size="lg"
                  loading={status === 'placing'}
                  disabled={done || (step === 3 && !items.length)}
                  className="ml-auto min-w-40"
                >
                  {step < 3 ? (
                    <>
                      {labels.next}
                      <ArrowRightIcon />
                    </>
                  ) : done ? (
                    <>
                      <CheckIcon />
                      {labels.placed}
                    </>
                  ) : (
                    fill(labels.place, { total: money(total) })
                  )}
                </Button>
              </div>
              <p role="status" className="mt-3 text-right text-sm empty:hidden">
                {done ? fill(labels.placedMessage, { email: values.email.trim() }) : ''}
              </p>
              {failure && (
                <p role="alert" className="mt-3 text-right text-destructive text-sm">
                  {labels.placeError}
                </p>
              )}
            </form>
          </div>

          <aside
            aria-labelledby={`${id}-summary`}
            className="rounded-2xl border bg-muted/30 p-5 @3xl:sticky @3xl:top-6"
          >
            <h3 id={`${id}-summary`} className="font-semibold text-lg">
              {labels.summary}
            </h3>
            {items.length ? (
              <ul className="mt-4 grid gap-4">
                {items.map((item) => (
                  <li key={item.id} className="grid grid-cols-[auto_1fr_auto] items-center gap-3">
                    <span className="flex size-12 items-center justify-center overflow-hidden rounded-lg border bg-background">
                      {item.image ? (
                        <img src={item.image} alt="" className="size-full object-cover" />
                      ) : (
                        <PackageIcon aria-hidden="true" className="size-5 text-muted-foreground" />
                      )}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate font-medium text-sm">{item.name}</span>
                      {item.variant && (
                        <span className="block truncate text-muted-foreground text-xs">
                          {item.variant}
                        </span>
                      )}
                    </span>
                    <span className="text-right text-sm tabular-nums">
                      {money(item.price * item.quantity)}
                    </span>
                    <span className="col-start-2 col-end-4 flex items-center justify-between gap-2">
                      <NumberField
                        aria-label={fill(labels.quantity, { name: item.name })}
                        value={item.quantity}
                        min={1}
                        max={99}
                        disabled={done}
                        onValueChange={(next) =>
                          setItems((list) =>
                            list.map((it) =>
                              it.id === item.id ? { ...it, quantity: next ?? 1 } : it,
                            ),
                          )
                        }
                        className="w-28"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        disabled={done}
                        aria-label={fill(labels.remove, { name: item.name })}
                        onClick={() => setItems((list) => list.filter((it) => it.id !== item.id))}
                        className="size-8 text-muted-foreground"
                      >
                        <Trash2Icon />
                      </Button>
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 text-muted-foreground text-sm">{labels.empty}</p>
            )}
            <dl className="mt-6 grid gap-2 border-t pt-4 text-sm">
              <div className={row}>
                <dt className="text-muted-foreground">{labels.subtotal}</dt>
                <dd className="tabular-nums">{money(subtotal)}</dd>
              </div>
              <div className={row}>
                <dt className="text-muted-foreground">{labels.delivery}</dt>
                <dd className="tabular-nums">{delivery ? money(delivery) : labels.free}</dd>
              </div>
              {taxRate > 0 && (
                <div className={row}>
                  <dt className="text-muted-foreground">{labels.tax}</dt>
                  <dd className="tabular-nums">{money(tax)}</dd>
                </div>
              )}
              <div className={cn(row, 'mt-2 border-t pt-3 font-semibold text-base')}>
                <dt>{labels.total}</dt>
                <dd className="tabular-nums" aria-live="polite">
                  {money(total)}
                </dd>
              </div>
            </dl>
          </aside>
        </div>
      </div>
    </section>
  )
}

export { Checkout03 }
