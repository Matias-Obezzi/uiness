'use client'

import {
  BuildingIcon,
  CheckIcon,
  ChevronDownIcon,
  CreditCardIcon,
  DownloadIcon,
  LockIcon,
} from 'lucide-react'
import * as React from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { CopyButton } from '@/components/ui/copy-button'
import { type CardBrand, type CardDetails, CreditCardForm } from '@/components/ui/credit-card'
import {
  RadioCards,
  RadioCardsDescription,
  RadioCardsIcon,
  RadioCardsItem,
  RadioCardsTitle,
} from '@/components/ui/radio-cards'
import { cn } from '@/lib/utils'

export type InvoicePaymentMethod = 'card' | 'bank'

export interface PayableInvoice {
  number: string
  /** Who sends the bill. */
  from: string
  /** Who pays it. */
  to: string
  /** Where the receipt goes. */
  email: string
  /** `YYYY-MM-DD`. */
  due: string
  /** Each amount in minor units, so 9500 is $95.00. */
  lines: { id: string; description: string; amount: number }[]
  /** Tax in minor units, added to the lines. */
  tax: number
}

export interface BankDetails {
  holder: string
  iban: string
  bic: string
}

export interface InvoicePayment {
  method: InvoicePaymentMethod
  /** Minor units. */
  amount: number
  /** Only with a card, and only what is safe to keep. */
  card?: { brand: CardBrand; last4: string }
}

export interface Invoice03Labels {
  /** `{number}` and `{from}` are replaced. */
  heading: string
  amountDue: string
  /** `{date}` is replaced. */
  dueOn: string
  billedTo: string
  /** `{count}` is replaced. */
  items: string
  tax: string
  total: string
  download: string
  payWith: string
  card: string
  cardHint: string
  bank: string
  bankHint: string
  holder: string
  iban: string
  bic: string
  reference: string
  copy: string
  copied: string
  /** `{total}` is replaced. */
  pay: string
  sentTransfer: string
  invalidCard: string
  payError: string
  paid: string
  /** `{email}` is replaced. */
  paidMessage: string
  pending: string
  pendingMessage: string
  secure: string
}

export interface Invoice03Props extends React.ComponentProps<'section'> {
  invoice?: PayableInvoice
  bank?: BankDetails
  /** ISO 4217 code. Default USD. */
  currency?: string
  /** For the money and the dates. Default en-US. */
  locale?: string
  /** Called by Download PDF. Generate or link the file here. */
  onDownload?: () => void
  /** Takes the payment. A rejected promise shows an error and lets the customer try again. */
  onPay?: (payment: InvoicePayment) => unknown
  labels?: Partial<Invoice03Labels>
}

const defaultLabels: Invoice03Labels = {
  heading: 'Invoice {number} from {from}',
  amountDue: 'Amount due',
  dueOn: 'Due {date}',
  billedTo: 'Billed to',
  items: '{count} items',
  tax: 'Tax',
  total: 'Total',
  download: 'Download PDF',
  payWith: 'Pay with',
  card: 'Card',
  cardHint: 'Visa, Mastercard, Amex',
  bank: 'Bank transfer',
  bankHint: 'No fees, 1–2 days',
  holder: 'Account holder',
  iban: 'IBAN',
  bic: 'BIC',
  reference: 'Reference',
  copy: 'Copy',
  copied: 'Copied',
  pay: 'Pay {total}',
  sentTransfer: 'I have sent the transfer',
  invalidCard: 'Check the card details.',
  payError: 'The payment did not go through. Try again in a moment.',
  paid: 'Paid',
  paidMessage: 'Thank you. A receipt is on its way to {email}.',
  pending: 'Transfer on its way',
  pendingMessage: 'We will mark the invoice paid as soon as the money arrives.',
  secure: 'Payments are encrypted and processed securely.',
}

const defaultInvoice: PayableInvoice = {
  number: 'INV-2041',
  from: 'Northwind Studio',
  to: 'Acme Corporation',
  email: 'dana@acme.com',
  due: '2026-12-31',
  lines: [
    { id: 'workshop', description: 'Brand workshop, two days', amount: 180000 },
    { id: 'system', description: 'Design system, 42.5 hours', amount: 403750 },
    { id: 'icons', description: 'Illustration set', amount: 144000 },
  ],
  tax: 64580,
}

const defaultBank: BankDetails = {
  holder: 'Northwind Studio Lda.',
  iban: 'PT50 0002 0123 1234 5678 9015 4',
  bic: 'BCOMPTPL',
}

const fill = (template: string, values: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ''))

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/**
 * The page a customer lands on from "View invoice": who it is from, the amount due in large type,
 * the lines folded under it and a Download PDF button. They pay by card, or by bank transfer
 * with every detail one click from the clipboard. Paying keeps the button busy, then the page
 * turns into a receipt, or a pending note for a transfer that has yet to arrive.
 */
function Invoice03({
  invoice = defaultInvoice,
  bank = defaultBank,
  currency = 'USD',
  locale = 'en-US',
  onDownload = () => window.print(),
  onPay = () => wait(1200),
  labels: labelsProp,
  className,
  ...props
}: Invoice03Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const [method, setMethod] = React.useState<InvoicePaymentMethod>('card')
  const [card, setCard] = React.useState<{ last4: string; details: CardDetails | null }>({
    last4: '',
    details: null,
  })
  const [status, setStatus] = React.useState<'idle' | 'paying' | 'paid' | 'pending'>('idle')
  const [error, setError] = React.useState<string | null>(null)
  const resultRef = React.useRef<HTMLDivElement>(null)

  const money = React.useMemo(() => {
    const format = new Intl.NumberFormat(locale, { style: 'currency', currency })
    const scale = 10 ** (format.resolvedOptions().maximumFractionDigits ?? 2)
    return (minor: number) => format.format(minor / scale)
  }, [locale, currency])
  const date = React.useMemo(
    () => new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeZone: 'UTC' }),
    [locale],
  )

  const total = invoice.lines.reduce((sum, line) => sum + line.amount, invoice.tax)
  const done = status === 'paid' || status === 'pending'

  // The form leaves the page once it is done, so focus goes to the message that replaces it.
  React.useEffect(() => {
    if (done) resultRef.current?.focus()
  }, [done])

  const pay = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (status !== 'idle') return
    if (method === 'card' && !card.details?.valid) {
      setError(labels.invalidCard)
      event.currentTarget.querySelector<HTMLInputElement>('[autocomplete=cc-number]')?.focus()
      return
    }
    setError(null)
    setStatus('paying')
    try {
      await onPay({
        method,
        amount: total,
        card:
          method === 'card' && card.details
            ? { brand: card.details.brand, last4: card.last4 }
            : undefined,
      })
      setStatus(method === 'card' ? 'paid' : 'pending')
    } catch {
      setError(labels.payError)
      setStatus('idle')
    }
  }

  const bankRow = (label: string, value: string, mono = false) => (
    <div className="flex items-center gap-3 py-2">
      <dt className="w-28 shrink-0 text-muted-foreground text-sm">{label}</dt>
      <dd className={cn('min-w-0 flex-1 break-words text-sm', mono && 'font-mono')}>{value}</dd>
      <CopyButton
        variant="ghost"
        size="icon"
        value={value}
        label={`${labels.copy} ${label}`}
        copiedLabel={labels.copied}
      />
    </div>
  )

  return (
    <section
      data-slot="block-invoice-03"
      aria-labelledby={`${id}-title`}
      className={cn('@container w-full px-4 py-10', className)}
      {...props}
    >
      <div className="mx-auto grid max-w-5xl overflow-hidden rounded-2xl border bg-card text-card-foreground shadow-sm @3xl:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <div className="flex flex-col gap-6 bg-muted/50 p-6 @xl:p-10">
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="grid size-10 place-items-center rounded-full bg-primary font-semibold text-primary-foreground"
            >
              {invoice.from.charAt(0)}
            </span>
            <h2 id={`${id}-title`} className="font-medium text-sm">
              {fill(labels.heading, { number: invoice.number, from: invoice.from })}
            </h2>
          </div>

          <div>
            <p className="text-muted-foreground text-sm">{labels.amountDue}</p>
            <p className="mt-1 flex flex-wrap items-center gap-3">
              <span className="font-semibold text-4xl tabular-nums tracking-tight @xl:text-5xl">
                {money(total)}
              </span>
              {status === 'paid' && (
                <Badge
                  variant="outline"
                  className="animate-in border-chart-2/30 bg-chart-2/10 text-chart-2 zoom-in-50 motion-reduce:animate-none"
                >
                  <CheckIcon aria-hidden="true" />
                  {labels.paid}
                </Badge>
              )}
            </p>
            <p className="mt-2 text-muted-foreground text-sm">
              {fill(labels.dueOn, { date: date.format(new Date(invoice.due)) })}
            </p>
          </div>

          <dl className="text-sm">
            <dt className="text-muted-foreground">{labels.billedTo}</dt>
            <dd className="font-medium">{invoice.to}</dd>
          </dl>

          <details className="group rounded-xl border bg-background">
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-xl px-4 py-2.5 font-medium text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
              {fill(labels.items, { count: invoice.lines.length })}
              <ChevronDownIcon
                aria-hidden="true"
                className="size-4 text-muted-foreground transition-transform group-open:rotate-180 motion-reduce:transition-none"
              />
            </summary>
            <dl className="border-t px-4 py-3 text-sm">
              {invoice.lines.map((line) => (
                <div key={line.id} className="flex justify-between gap-4 py-1">
                  <dt className="text-muted-foreground">{line.description}</dt>
                  <dd className="tabular-nums">{money(line.amount)}</dd>
                </div>
              ))}
              {invoice.tax > 0 && (
                <div className="flex justify-between gap-4 py-1">
                  <dt className="text-muted-foreground">{labels.tax}</dt>
                  <dd className="tabular-nums">{money(invoice.tax)}</dd>
                </div>
              )}
              <div className="mt-2 flex justify-between gap-4 border-t pt-2 font-semibold">
                <dt>{labels.total}</dt>
                <dd className="tabular-nums">{money(total)}</dd>
              </div>
            </dl>
          </details>

          <Button variant="outline" className="self-start" onClick={onDownload}>
            <DownloadIcon />
            {labels.download}
          </Button>
        </div>

        <div className="p-6 @xl:p-10">
          {done ? (
            <div
              ref={resultRef}
              tabIndex={-1}
              role="status"
              className="flex h-full flex-col items-center justify-center gap-4 py-10 text-center outline-none"
            >
              <span
                aria-hidden="true"
                className={cn(
                  'grid size-16 animate-in place-items-center rounded-full zoom-in-50 duration-(--duration-slow,300ms) motion-reduce:animate-none',
                  status === 'paid' ? 'bg-chart-2/15 text-chart-2' : 'bg-chart-1/15 text-chart-1',
                )}
              >
                {status === 'paid' ? (
                  <CheckIcon className="size-8" />
                ) : (
                  <BuildingIcon className="size-8" />
                )}
              </span>
              <p className="font-semibold text-xl">
                {status === 'paid' ? `${labels.paid} ${money(total)}` : labels.pending}
              </p>
              <p className="max-w-xs text-muted-foreground text-sm">
                {status === 'paid'
                  ? fill(labels.paidMessage, { email: invoice.email })
                  : labels.pendingMessage}
              </p>
            </div>
          ) : (
            <form onSubmit={pay} noValidate className="grid gap-6">
              <fieldset className="grid gap-3">
                <legend className="mb-3 font-medium">{labels.payWith}</legend>
                <RadioCards
                  value={method}
                  onValueChange={(value) => {
                    setMethod(value as InvoicePaymentMethod)
                    setError(null)
                  }}
                  aria-label={labels.payWith}
                >
                  <RadioCardsItem value="card">
                    <RadioCardsIcon>
                      <CreditCardIcon />
                    </RadioCardsIcon>
                    <RadioCardsTitle>{labels.card}</RadioCardsTitle>
                    <RadioCardsDescription>{labels.cardHint}</RadioCardsDescription>
                  </RadioCardsItem>
                  <RadioCardsItem value="bank">
                    <RadioCardsIcon>
                      <BuildingIcon />
                    </RadioCardsIcon>
                    <RadioCardsTitle>{labels.bank}</RadioCardsTitle>
                    <RadioCardsDescription>{labels.bankHint}</RadioCardsDescription>
                  </RadioCardsItem>
                </RadioCards>
              </fieldset>

              {method === 'card' ? (
                <CreditCardForm
                  onChange={(value, details) => {
                    setCard({ last4: value.number.slice(-4), details })
                    if (details.valid) setError(null)
                  }}
                />
              ) : (
                <dl className="divide-y rounded-xl border px-4">
                  {bankRow(labels.holder, bank.holder)}
                  {bankRow(labels.iban, bank.iban, true)}
                  {bankRow(labels.bic, bank.bic, true)}
                  {bankRow(labels.reference, invoice.number, true)}
                </dl>
              )}

              <div className="grid gap-3">
                {error && (
                  <p role="alert" className="text-destructive text-sm">
                    {error}
                  </p>
                )}
                <Button type="submit" size="lg" loading={status === 'paying'} className="w-full">
                  {method === 'card' ? <LockIcon /> : <CheckIcon />}
                  {method === 'card'
                    ? fill(labels.pay, { total: money(total) })
                    : labels.sentTransfer}
                </Button>
                <p className="flex items-center justify-center gap-1.5 text-muted-foreground text-xs">
                  <LockIcon aria-hidden="true" className="size-3" />
                  {labels.secure}
                </p>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  )
}

export { Invoice03 }
