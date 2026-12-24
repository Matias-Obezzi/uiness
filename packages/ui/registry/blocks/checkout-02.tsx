'use client'

import {
  CalendarClockIcon,
  CheckIcon,
  CreditCardIcon,
  LandmarkIcon,
  LockIcon,
  MapPinIcon,
  MinusIcon,
  PackageIcon,
  PlusIcon,
  TruckIcon,
  WalletIcon,
} from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import {
  type CardBrand,
  cardBrand,
  cardBrands,
  expiryState,
  formatCardNumber,
  luhn,
} from '@/components/ui/credit-card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Odometer } from '@/components/ui/odometer'
import { Progress } from '@/components/ui/progress'
import { cn } from '@/lib/utils'

export interface ExpressCheckoutItem {
  id: string
  name: string
  variant?: string
  image?: string
  /** In minor units, so 4800 is $48.00. */
  price: number
  quantity: number
}

export interface ExpressAddress {
  line1: string
  line2?: string
  city: string
  postalCode: string
  /** ISO 3166-1 alpha-2 code. */
  country: string
}

/** A one-tap way to pay, such as a wallet in the browser or a pay-later service. */
export interface ExpressWallet {
  id: string
  label: string
  icon?: React.ReactNode
}

export interface ExpressTotals {
  subtotal: number
  shipping: number
  tax: number
  total: number
}

export interface ExpressOrder {
  /** `card`, or the id of the wallet that paid. */
  method: string
  email: string
  address: ExpressAddress | null
  /** Only what is safe to keep. A real charge goes through your payment provider's own fields. */
  card: { brand: CardBrand; last4: string } | null
  items: ExpressCheckoutItem[]
  totals: ExpressTotals
}

export interface Checkout02Labels {
  title: string
  express: string
  or: string
  email: string
  address: string
  addressPlaceholder: string
  searching: string
  noMatch: string
  manual: string
  change: string
  line1: string
  line2: string
  city: string
  postalCode: string
  card: string
  cardNumber: string
  expiry: string
  cvc: string
  summary: string
  /** `{name}` is replaced. */
  decrease: string
  /** `{name}` is replaced. */
  increase: string
  subtotal: string
  shipping: string
  free: string
  tax: string
  total: string
  /** `{amount}` is replaced. */
  freeShippingLeft: string
  freeShippingReached: string
  /** `{total}` is replaced. */
  pay: string
  paid: string
  /** `{email}` is replaced. */
  paidMessage: string
  payError: string
  required: string
  invalidEmail: string
  pickAddress: string
  invalidCard: string
}

export interface Checkout02Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  items?: ExpressCheckoutItem[]
  /** One-tap ways to pay, shown first. An empty list hides the row. */
  wallets?: ExpressWallet[]
  /** ISO 4217 code. Default USD. */
  currency?: string
  /** For the money. Default en-US. */
  locale?: string
  /** Flat shipping in minor units, waived from `freeShippingFrom`. */
  shipping?: number
  /** Subtotal in minor units from which shipping is free. 0 turns the goal off. */
  freeShippingFrom?: number
  /** Percent charged on the subtotal. 0 hides the line. */
  taxRate?: number
  /** Finds addresses for what is typed. May be async. */
  searchAddress?: (query: string) => ExpressAddress[] | Promise<ExpressAddress[]>
  /** A wallet button was pressed. Return a promise to keep it busy; throw to show an error. */
  onExpressPay?: (order: ExpressOrder) => unknown
  /** The card form passed. Return a promise to keep the button busy; throw to show an error. */
  onPay?: (order: ExpressOrder) => unknown
  labels?: Partial<Checkout02Labels>
}

const defaultLabels: Checkout02Labels = {
  title: 'Express checkout',
  express: 'Pay in one tap',
  or: 'or pay with card',
  email: 'Email',
  address: 'Shipping address',
  addressPlaceholder: 'Start typing your street',
  searching: 'Searching…',
  noMatch: 'No address found.',
  manual: 'Enter it by hand',
  change: 'Change',
  line1: 'Street and number',
  line2: 'Apartment, suite (optional)',
  city: 'City',
  postalCode: 'Postal code',
  card: 'Card',
  cardNumber: 'Card number',
  expiry: 'Expiry date, MM/YY',
  cvc: 'Security code',
  summary: 'Your bag',
  decrease: 'One fewer {name}',
  increase: 'One more {name}',
  subtotal: 'Subtotal',
  shipping: 'Shipping',
  free: 'Free',
  tax: 'Tax',
  total: 'Total',
  freeShippingLeft: '{amount} away from free shipping',
  freeShippingReached: 'Shipping is on us',
  pay: 'Pay {total}',
  paid: 'Paid',
  paidMessage: 'Payment received. A receipt is on its way to {email}.',
  payError: 'The payment did not go through. Try again in a moment.',
  required: 'This field is required.',
  invalidEmail: 'Enter an email address like name@example.com.',
  pickAddress: 'Pick an address from the list, or enter it by hand.',
  invalidCard: 'Check the card number, expiry date and security code.',
}

const defaultItems: ExpressCheckoutItem[] = [
  { id: 'runner', name: 'Trail runner', variant: 'Size 42 · Moss', price: 12900, quantity: 1 },
  { id: 'socks', name: 'Wool socks', variant: '3-pack', price: 1800, quantity: 1 },
]

const defaultWallets: ExpressWallet[] = [
  { id: 'wallet', label: 'Pay', icon: <WalletIcon /> },
  { id: 'later', label: 'Pay later', icon: <CalendarClockIcon /> },
  { id: 'bank', label: 'Bank', icon: <LandmarkIcon /> },
]

const demoAddresses: ExpressAddress[] = [
  { line1: '221 Baker Street', city: 'London', postalCode: 'NW1 6XE', country: 'GB' },
  { line1: '1600 Amphitheatre Parkway', city: 'Mountain View', postalCode: '94043', country: 'US' },
  { line1: '350 Fifth Avenue', city: 'New York', postalCode: '10118', country: 'US' },
  { line1: '10 Downing Street', city: 'London', postalCode: 'SW1A 2AA', country: 'GB' },
  { line1: 'Avenida Corrientes 1234', city: 'Buenos Aires', postalCode: 'C1043', country: 'AR' },
  { line1: '5 Rue de Rivoli', city: 'Paris', postalCode: '75001', country: 'FR' },
]

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))
const demoSearch = async (query: string) => {
  await wait(250)
  const q = query.toLowerCase()
  return demoAddresses.filter((a) => `${a.line1} ${a.city}`.toLowerCase().includes(q))
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const fill = (template: string, values: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ''))
const oneLine = (a: ExpressAddress) =>
  [a.line1, a.city, a.postalCode, a.country].filter(Boolean).join(', ')

/** Everything in minor units, so the sums are exact integers and only the display divides. */
export function expressTotals(
  items: ExpressCheckoutItem[],
  shipping: number,
  freeShippingFrom: number,
  taxRate: number,
): ExpressTotals {
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0)
  const ship = freeShippingFrom > 0 && subtotal >= freeShippingFrom ? 0 : shipping
  const tax = Math.round((subtotal * Math.round(taxRate * 1000)) / 100000)
  return { subtotal, shipping: ship, tax, total: subtotal + ship + tax }
}

type Field = 'email' | 'address' | 'card'

/**
 * An express checkout on one screen: wallet buttons first for a one-tap payment, then an email,
 * an address found as you type, and the whole card on one line with its brand read from the
 * first digits. The bag beside it changes quantities in place, with a bar toward free shipping
 * and a total that rolls to each new figure.
 */
function Checkout02({
  items: itemsProp = defaultItems,
  wallets = defaultWallets,
  currency = 'USD',
  locale = 'en-US',
  shipping = 900,
  freeShippingFrom = 15000,
  taxRate = 0,
  searchAddress = demoSearch,
  onExpressPay = () => wait(1200),
  onPay = () => wait(1200),
  labels: labelsProp,
  className,
  ...props
}: Checkout02Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()

  const [items, setItems] = React.useState(itemsProp)
  const [email, setEmail] = React.useState('')
  const [address, setAddress] = React.useState<ExpressAddress | null>(null)
  const [line2, setLine2] = React.useState('')
  const [manual, setManual] = React.useState(false)
  const [manualAddress, setManualAddress] = React.useState({ line1: '', city: '', postalCode: '' })
  const [card, setCard] = React.useState({ number: '', expiry: '', cvc: '' })
  const [errors, setErrors] = React.useState<Partial<Record<Field, string>>>({})
  const [busy, setBusy] = React.useState<string | null>(null)
  const [paid, setPaid] = React.useState(false)
  const [failure, setFailure] = React.useState(false)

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

  const totals = expressTotals(items, shipping, freeShippingFrom, taxRate)
  const brand = cardBrand(card.number)
  const info = cardBrands[brand]

  const shippingTo = (): ExpressAddress | null =>
    manual
      ? manualAddress.line1.trim() && manualAddress.city.trim() && manualAddress.postalCode.trim()
        ? { ...manualAddress, line2: line2.trim(), country: '' }
        : null
      : address && { ...address, line2: line2.trim() }

  const order = (method: string): ExpressOrder => ({
    method,
    email: email.trim(),
    address: shippingTo(),
    card: method === 'card' ? { brand, last4: card.number.slice(-4) } : null,
    items,
    totals,
  })

  const run = async (method: string, pay: (order: ExpressOrder) => unknown) => {
    setFailure(false)
    setBusy(method)
    try {
      await pay(order(method))
      setPaid(true)
    } catch {
      setFailure(true)
    }
    setBusy(null)
  }

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (busy || paid) return
    const found: Partial<Record<Field, string>> = {}
    if (!email.trim()) found.email = labels.required
    else if (!EMAIL.test(email.trim())) found.email = labels.invalidEmail
    if (!shippingTo()) found.address = manual ? labels.required : labels.pickAddress
    const cardOk =
      info.lengths.includes(card.number.length) &&
      luhn(card.number) &&
      expiryState(card.expiry) === 'valid' &&
      card.cvc.length === info.cvc
    if (!cardOk) found.card = labels.invalidCard
    setErrors(found)
    const first = (['email', 'address', 'card'] as const).find((f) => found[f])
    if (first) {
      document.getElementById(`${id}-${first}`)?.focus()
      return
    }
    run('card', onPay)
  }

  const setQuantity = (itemId: string, quantity: number) =>
    setItems((list) => list.map((item) => (item.id === itemId ? { ...item, quantity } : item)))

  const errorFor = (field: Field) =>
    errors[field] ? (
      <p id={`${id}-${field}-error`} className="text-destructive text-xs">
        {errors[field]}
      </p>
    ) : null
  const invalid = (field: Field) => ({
    'aria-invalid': errors[field] ? true : undefined,
    'aria-describedby': errors[field] ? `${id}-${field}-error` : undefined,
  })
  const row = 'flex items-center justify-between gap-4'
  const left = freeShippingFrom - totals.subtotal

  return (
    <section
      data-slot="block-checkout-02"
      aria-labelledby={`${id}-title`}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto grid max-w-5xl grid-cols-[minmax(0,1fr)] gap-10 px-6 py-10 @3xl:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] @3xl:items-start @3xl:py-16">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-8">
          <h2 id={`${id}-title`} className="text-title">
            {labels.title}
          </h2>

          {wallets.length > 0 && (
            <div className="grid gap-3">
              <p className="font-medium text-muted-foreground text-sm">{labels.express}</p>
              <div className="grid grid-cols-1 gap-2 @sm:grid-cols-3">
                {wallets.map((wallet) => (
                  <Button
                    key={wallet.id}
                    type="button"
                    size="lg"
                    loading={busy === wallet.id}
                    disabled={paid || (busy !== null && busy !== wallet.id)}
                    onClick={() => run(wallet.id, onExpressPay)}
                    className="bg-foreground text-background hover:bg-foreground/85"
                  >
                    {wallet.icon}
                    {wallet.label}
                  </Button>
                ))}
              </div>
              <div className="flex items-center gap-3 text-muted-foreground text-xs">
                <span aria-hidden="true" className="h-px flex-1 bg-border" />
                {labels.or}
                <span aria-hidden="true" className="h-px flex-1 bg-border" />
              </div>
            </div>
          )}

          <form onSubmit={submit} noValidate className="grid gap-6">
            <div className="grid gap-1.5">
              <Label htmlFor={`${id}-email`}>{labels.email}</Label>
              <Input
                id={`${id}-email`}
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.currentTarget.value)
                  if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }))
                }}
                {...invalid('email')}
              />
              {errorFor('email')}
            </div>

            <div className="grid gap-1.5">
              {manual ? (
                <fieldset className="grid gap-4 @xl:grid-cols-6">
                  <legend className="mb-1.5 font-medium text-sm">{labels.address}</legend>
                  {(['line1', 'city', 'postalCode'] as const).map((field, i) => (
                    <div
                      key={field}
                      className={cn(
                        'grid content-start gap-1.5',
                        i === 0 ? '@xl:col-span-6' : '@xl:col-span-3',
                      )}
                    >
                      <Label htmlFor={i === 0 ? `${id}-address` : `${id}-${field}`}>
                        {labels[field]}
                      </Label>
                      <Input
                        id={i === 0 ? `${id}-address` : `${id}-${field}`}
                        autoComplete={
                          field === 'line1'
                            ? 'shipping address-line1'
                            : field === 'city'
                              ? 'shipping address-level2'
                              : 'shipping postal-code'
                        }
                        value={manualAddress[field]}
                        onChange={(e) => {
                          const value = e.currentTarget.value
                          setManualAddress((prev) => ({ ...prev, [field]: value }))
                        }}
                        {...(i === 0 ? invalid('address') : {})}
                      />
                    </div>
                  ))}
                </fieldset>
              ) : address ? (
                <>
                  <span className="font-medium text-sm">{labels.address}</span>
                  <div className="flex items-center gap-3 rounded-lg border bg-muted/40 p-3 text-sm">
                    <MapPinIcon aria-hidden="true" className="size-4 shrink-0 text-primary" />
                    <span className="min-w-0 flex-1">{oneLine(address)}</span>
                    <Button
                      id={`${id}-address`}
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setAddress(null)
                        requestAnimationFrame(() =>
                          document.getElementById(`${id}-address`)?.focus(),
                        )
                      }}
                    >
                      {labels.change}
                    </Button>
                  </div>
                </>
              ) : (
                <AddressSearch
                  id={`${id}-address`}
                  label={labels.address}
                  labels={labels}
                  search={searchAddress}
                  invalid={invalid('address')}
                  onPick={(picked) => {
                    setAddress(picked)
                    setErrors((prev) => ({ ...prev, address: undefined }))
                  }}
                  onManual={() => {
                    setManual(true)
                    requestAnimationFrame(() => document.getElementById(`${id}-address`)?.focus())
                  }}
                />
              )}
              {errorFor('address')}
              {(address || manual) && (
                <div className="mt-2 grid gap-1.5">
                  <Label htmlFor={`${id}-line2`}>{labels.line2}</Label>
                  <Input
                    id={`${id}-line2`}
                    autoComplete="shipping address-line2"
                    value={line2}
                    onChange={(e) => setLine2(e.currentTarget.value)}
                  />
                </div>
              )}
            </div>

            <fieldset className="grid gap-1.5">
              <legend className="mb-1.5 font-medium text-sm">{labels.card}</legend>
              {/* The whole card on one line: number, expiry and code share a single border. */}
              <div
                className={cn(
                  'flex h-11 items-center rounded-lg border border-input bg-transparent shadow-xs transition-[color,box-shadow] focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50 dark:bg-input/30',
                  errors.card && 'border-destructive ring-destructive/20',
                )}
              >
                <span className="flex w-12 shrink-0 justify-center text-muted-foreground">
                  {brand === 'unknown' ? (
                    <CreditCardIcon aria-hidden="true" className="size-5" />
                  ) : (
                    <span
                      data-slot="card-brand"
                      className="rounded border bg-background px-1 font-bold text-[10px] text-foreground uppercase leading-4"
                    >
                      {info.name}
                    </span>
                  )}
                </span>
                <label htmlFor={`${id}-card`} className="sr-only">
                  {labels.cardNumber}
                </label>
                <input
                  id={`${id}-card`}
                  inputMode="numeric"
                  autoComplete="cc-number"
                  placeholder="1234 1234 1234 1234"
                  value={formatCardNumber(card.number)}
                  onChange={(e) => {
                    const digits = e.currentTarget.value
                      .replace(/\D/g, '')
                      .slice(0, Math.max(...cardBrands[cardBrand(e.currentTarget.value)].lengths))
                    setCard((prev) => ({ ...prev, number: digits }))
                  }}
                  {...invalid('card')}
                  className="h-full w-0 min-w-0 flex-1 bg-transparent font-mono text-sm tabular-nums outline-none placeholder:text-muted-foreground"
                />
                <label htmlFor={`${id}-expiry`} className="sr-only">
                  {labels.expiry}
                </label>
                <input
                  id={`${id}-expiry`}
                  inputMode="numeric"
                  autoComplete="cc-exp"
                  placeholder="MM/YY"
                  value={card.expiry}
                  onChange={(e) => {
                    const raw = e.currentTarget.value
                    let digits = raw.replace(/\D/g, '').slice(0, 4)
                    if (digits.length === 1 && Number(digits) > 1) digits = `0${digits}`
                    const deleting = raw.length < card.expiry.length
                    const expiry =
                      digits.length > 2 || (digits.length === 2 && !deleting)
                        ? `${digits.slice(0, 2)}/${digits.slice(2)}`
                        : digits
                    setCard((prev) => ({ ...prev, expiry }))
                  }}
                  {...invalid('card')}
                  className="h-full w-16 shrink-0 bg-transparent text-center font-mono text-sm tabular-nums outline-none placeholder:text-muted-foreground"
                />
                <label htmlFor={`${id}-cvc`} className="sr-only">
                  {labels.cvc}
                </label>
                <input
                  id={`${id}-cvc`}
                  inputMode="numeric"
                  autoComplete="cc-csc"
                  placeholder={'•'.repeat(info.cvc)}
                  value={card.cvc}
                  onChange={(e) => {
                    const cvc = e.currentTarget.value.replace(/\D/g, '').slice(0, info.cvc)
                    setCard((prev) => ({ ...prev, cvc }))
                  }}
                  {...invalid('card')}
                  className="h-full w-14 shrink-0 bg-transparent pr-3 text-center font-mono text-sm tabular-nums outline-none placeholder:text-muted-foreground"
                />
              </div>
              {errorFor('card')}
            </fieldset>

            <div className="grid gap-3">
              <Button
                type="submit"
                size="lg"
                loading={busy === 'card'}
                disabled={paid || (busy !== null && busy !== 'card')}
                className="w-full"
              >
                {paid ? <CheckIcon /> : <LockIcon />}
                {paid ? labels.paid : fill(labels.pay, { total: money(totals.total) })}
              </Button>
              <p role="status" className="text-center text-sm">
                {paid && fill(labels.paidMessage, { email: email.trim() || '—' })}
              </p>
              {failure && (
                <p role="alert" className="text-center text-destructive text-sm">
                  {labels.payError}
                </p>
              )}
            </div>
          </form>
        </div>

        <aside
          aria-labelledby={`${id}-summary`}
          className="grid gap-5 rounded-2xl border bg-card p-5 text-card-foreground @3xl:sticky @3xl:top-6"
        >
          <h3 id={`${id}-summary`} className="font-semibold text-lg">
            {labels.summary}
          </h3>
          <ul className="grid gap-4">
            {items.map((item) => (
              <li key={item.id} className="flex items-center gap-3">
                <span className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-muted">
                  {item.image ? (
                    <img src={item.image} alt="" className="size-full object-cover" />
                  ) : (
                    <PackageIcon aria-hidden="true" className="size-5 text-muted-foreground" />
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium text-sm">{item.name}</span>
                  {item.variant && (
                    <span className="block truncate text-muted-foreground text-xs">
                      {item.variant}
                    </span>
                  )}
                  <span className="mt-1 inline-flex items-center rounded-md border">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={fill(labels.decrease, { name: item.name })}
                      disabled={item.quantity <= 1 || paid}
                      onClick={() => setQuantity(item.id, item.quantity - 1)}
                      className="size-7"
                    >
                      <MinusIcon />
                    </Button>
                    <span aria-live="polite" className="w-6 text-center text-xs tabular-nums">
                      {item.quantity}
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={fill(labels.increase, { name: item.name })}
                      disabled={item.quantity >= 99 || paid}
                      onClick={() => setQuantity(item.id, item.quantity + 1)}
                      className="size-7"
                    >
                      <PlusIcon />
                    </Button>
                  </span>
                </span>
                <span className="self-start text-sm tabular-nums">
                  {money(item.price * item.quantity)}
                </span>
              </li>
            ))}
          </ul>

          {freeShippingFrom > 0 && (
            <div className="grid gap-2 rounded-lg bg-muted/50 p-3">
              <p className="flex items-center gap-2 text-sm">
                <TruckIcon aria-hidden="true" className="size-4 text-primary" />
                {left > 0
                  ? fill(labels.freeShippingLeft, { amount: money(left) })
                  : labels.freeShippingReached}
              </p>
              <Progress
                value={Math.min(100, (totals.subtotal / freeShippingFrom) * 100)}
                aria-label={labels.shipping}
                className="h-1.5"
              />
            </div>
          )}

          <dl className="grid gap-2 border-t pt-4 text-sm">
            <div className={row}>
              <dt className="text-muted-foreground">{labels.subtotal}</dt>
              <dd className="tabular-nums">{money(totals.subtotal)}</dd>
            </div>
            <div className={row}>
              <dt className="text-muted-foreground">{labels.shipping}</dt>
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
            <div className={cn(row, 'mt-2 border-t pt-3')}>
              <dt className="font-semibold text-base">{labels.total}</dt>
              <dd className="font-semibold text-2xl">
                <Odometer
                  value={totals.total / 10 ** fraction}
                  decimals={fraction}
                  locale={locale}
                  format={{ style: 'currency', currency }}
                  duration={500}
                />
              </dd>
            </div>
          </dl>
        </aside>
      </div>
    </section>
  )
}

interface AddressSearchProps {
  id: string
  label: string
  labels: Checkout02Labels
  search: NonNullable<Checkout02Props['searchAddress']>
  invalid: Record<string, unknown>
  onPick: (address: ExpressAddress) => void
  onManual: () => void
}

/**
 * The address as a combobox: typing asks `search` after a short pause, the arrow keys move
 * through the matches, Enter takes one and Escape closes the list. Answers that come back after a
 * newer query are dropped.
 */
function AddressSearch({
  id,
  label,
  labels,
  search,
  invalid,
  onPick,
  onManual,
}: AddressSearchProps) {
  const [query, setQuery] = React.useState('')
  const [results, setResults] = React.useState<ExpressAddress[]>([])
  const [state, setState] = React.useState<'idle' | 'searching' | 'done'>('idle')
  const [open, setOpen] = React.useState(false)
  const [active, setActive] = React.useState(-1)
  const latest = React.useRef(0)

  React.useEffect(() => {
    const q = query.trim()
    if (q.length < 2) return
    const ticket = ++latest.current
    const timer = setTimeout(async () => {
      setState('searching')
      const found = await Promise.resolve(search(q)).catch(() => [])
      if (ticket !== latest.current) return
      setResults(found)
      setActive(found.length ? 0 : -1)
      setState('done')
    }, 150)
    return () => clearTimeout(timer)
  }, [query, search])

  const shown = open && query.trim().length >= 2
  const pick = (address: ExpressAddress | undefined) => {
    if (!address) return
    setOpen(false)
    onPick(address)
  }

  return (
    <div className="relative grid gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        <MapPinIcon
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          id={id}
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={shown}
          aria-controls={`${id}-list`}
          aria-activedescendant={shown && active >= 0 ? `${id}-option-${active}` : undefined}
          autoComplete="off"
          placeholder={labels.addressPlaceholder}
          value={query}
          onChange={(e) => {
            setQuery(e.currentTarget.value)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
              e.preventDefault()
              setOpen(true)
              if (!results.length) return
              const step = e.key === 'ArrowDown' ? 1 : -1
              setActive((i) => (i + step + results.length) % results.length)
            } else if (e.key === 'Enter' && shown && results[active]) {
              e.preventDefault()
              pick(results[active])
            } else if (e.key === 'Escape') {
              setOpen(false)
            }
          }}
          className="pl-9"
          {...invalid}
        />
      </div>
      <div
        className={cn(
          'absolute inset-x-0 top-full z-(--z-dropdown,50) mt-1 overflow-hidden rounded-lg border bg-popover text-popover-foreground shadow-md',
          !shown && 'hidden',
        )}
      >
        <div id={`${id}-list`} role="listbox" aria-label={label} className="max-h-60 overflow-auto">
          {results.map((address, i) => (
            // biome-ignore lint/a11y/useKeyWithClickEvents: the combobox input handles the keys
            <div
              key={oneLine(address)}
              id={`${id}-option-${i}`}
              role="option"
              tabIndex={-1}
              aria-selected={i === active}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => pick(address)}
              onMouseMove={() => setActive(i)}
              className={cn(
                'flex cursor-default items-start gap-2 px-3 py-2.5 text-sm',
                i === active && 'bg-accent text-accent-foreground',
              )}
            >
              <MapPinIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0 opacity-60" />
              <span>
                <span className="block font-medium">{address.line1}</span>
                <span className="block text-muted-foreground text-xs">
                  {[address.city, address.postalCode, address.country].join(', ')}
                </span>
              </span>
            </div>
          ))}
        </div>
        <p role="status" className="px-3 py-2 text-muted-foreground text-xs empty:hidden">
          {state === 'searching'
            ? labels.searching
            : state === 'done' && !results.length
              ? labels.noMatch
              : ''}
        </p>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={onManual}
          className="w-full border-t px-3 py-2.5 text-left font-medium text-primary text-sm hover:bg-accent focus-visible:bg-accent focus-visible:outline-none"
        >
          {labels.manual}
        </button>
      </div>
      {!shown && (
        <button
          type="button"
          onClick={onManual}
          className="w-fit text-muted-foreground text-xs underline-offset-4 hover:text-foreground hover:underline focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          {labels.manual}
        </button>
      )}
    </div>
  )
}

export { Checkout02 }
