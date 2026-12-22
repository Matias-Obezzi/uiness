'use client'

import { FileSignatureIcon, PenLineIcon, TypeIcon } from 'lucide-react'
import * as React from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Odometer } from '@/components/ui/odometer'
import { SegmentedControl, SegmentedControlItem } from '@/components/ui/segmented-control'
import {
  SignaturePad,
  type SignaturePadHandle,
  type SignatureStroke,
} from '@/components/ui/signature-pad'
import { cn } from '@/lib/utils'

export interface QuoteLine {
  id: string
  description: string
  /** A second, quieter line under the description. */
  detail?: string
  quantity: number
  /** Unit price in minor units, so 9500 is $95.00. */
  price: number
  /** The client may add or leave it out. */
  optional?: boolean
  /** Whether an optional line starts added. */
  selected?: boolean
}

export interface Quote {
  number: string
  title: string
  from: string
  to: string
  /** `YYYY-MM-DD`. */
  validUntil: string
  lines: QuoteLine[]
  /** Percent charged on the subtotal. */
  taxRate: number
  terms: string
}

export interface QuoteAcceptance {
  number: string
  /** Every line accepted: the fixed ones and the optional ones the client added. */
  lineIds: string[]
  /** Minor units, tax included. */
  total: number
  name: string
  /** A drawn signature as an SVG document, or the typed name. */
  signature: { kind: 'drawn'; svg: string } | { kind: 'typed'; text: string }
  /** ISO date and time. */
  acceptedAt: string
}

export interface Invoice05Labels {
  quote: string
  /** `{date}` is replaced. */
  validUntil: string
  /** `{count}` is replaced. */
  daysLeft: string
  expired: string
  preparedFor: string
  from: string
  included: string
  optional: string
  /** `{item}` is replaced. */
  add: string
  subtotal: string
  tax: string
  total: string
  terms: string
  accept: string
  name: string
  signWith: string
  draw: string
  type: string
  typedHint: string
  agree: string
  /** `{total}` is replaced. */
  submit: string
  incomplete: string
  expiredMessage: string
  acceptError: string
  accepted: string
  /** `{name}` and `{date}` are replaced. */
  acceptedBy: string
  /** `{name}` is replaced. */
  signatureOf: string
}

export interface Invoice05Props extends Omit<React.ComponentProps<'section'>, 'defaultValue'> {
  quote?: Partial<Quote>
  /** `YYYY-MM-DD` that decides whether the quote has expired. Default today. */
  today?: string
  /** Records the acceptance. A rejected promise shows an error and keeps what was entered. */
  onAccept?: (acceptance: QuoteAcceptance) => unknown
  /** ISO 4217 code. Default USD. */
  currency?: string
  /** For the money and the dates. Default en-US. */
  locale?: string
  labels?: Partial<Invoice05Labels>
}

const defaultLabels: Invoice05Labels = {
  quote: 'Estimate',
  validUntil: 'Valid until {date}',
  daysLeft: '{count} days left',
  expired: 'Expired',
  preparedFor: 'Prepared for',
  from: 'From',
  included: 'Included',
  optional: 'Optional add-ons',
  add: 'Add {item}',
  subtotal: 'Subtotal',
  tax: 'Tax',
  total: 'Total',
  terms: 'Terms',
  accept: 'Accept and sign',
  name: 'Full name',
  signWith: 'Signature method',
  draw: 'Draw',
  type: 'Type',
  typedHint: 'Your name, typed, is your signature.',
  agree: 'I agree to the terms of this estimate.',
  submit: 'Accept {total}',
  incomplete: 'Add your name, sign and agree to the terms to accept.',
  expiredMessage: 'This estimate has expired. Ask for a new one.',
  acceptError: 'The acceptance was not saved. Try again in a moment.',
  accepted: 'Accepted',
  acceptedBy: 'Accepted by {name} on {date}',
  signatureOf: 'Signature of {name}',
}

const defaultQuote: Quote = {
  number: 'EST-0318',
  title: 'Website redesign',
  from: 'Northwind Studio',
  to: 'Acme Corporation',
  validUntil: '2027-01-21',
  lines: [
    {
      id: 'discovery',
      description: 'Discovery and strategy',
      detail: 'Interviews, audit, sitemap',
      quantity: 1,
      price: 320000,
    },
    {
      id: 'design',
      description: 'Design, 12 templates',
      detail: 'Two rounds of revisions',
      quantity: 12,
      price: 65000,
    },
    { id: 'build', description: 'Build and launch', quantity: 1, price: 540000 },
    {
      id: 'copy',
      description: 'Copywriting',
      detail: 'Up to 12 pages',
      quantity: 1,
      price: 180000,
      optional: true,
      selected: true,
    },
    {
      id: 'care',
      description: 'Care plan, 6 months',
      detail: 'Updates, backups, 4 h a month',
      quantity: 6,
      price: 45000,
      optional: true,
    },
  ],
  taxRate: 0,
  terms: '50% on acceptance, 50% on launch. Prices hold until the date above.',
}

const DAY = 86_400_000
const isoDay = (date: Date) => date.toISOString().slice(0, 10)

/** Lines rounded once each, then tax rounded half up on the subtotal, all in minor units. */
export function quoteTotals(lines: QuoteLine[], chosen: ReadonlySet<string>, taxRate: number) {
  const subtotal = lines
    .filter((line) => !line.optional || chosen.has(line.id))
    .reduce((sum, line) => sum + Math.round(line.quantity * line.price), 0)
  const tax = Math.round((subtotal * Math.round(taxRate * 1000)) / 100000)
  return { subtotal, tax, total: subtotal + tax }
}

const fill = (template: string, values: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ''))

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/**
 * An estimate the client can accept on the spot. Optional add-ons tick in and out and the total
 * rolls to match; the days left count down to the expiry date. To accept they give their name,
 * sign by drawing or by typing it, and agree to the terms. The signed estimate then shows the
 * signature, who accepted and when, under an Accepted stamp.
 */
function Invoice05({
  quote: quoteProp,
  today: todayProp,
  onAccept = () => wait(1000),
  currency = 'USD',
  locale = 'en-US',
  labels: labelsProp,
  className,
  ...props
}: Invoice05Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const quote = { ...defaultQuote, ...quoteProp }
  const id = React.useId()
  const [today] = React.useState(() => todayProp ?? isoDay(new Date()))
  const [chosen, setChosen] = React.useState<ReadonlySet<string>>(
    () => new Set(quote.lines.filter((l) => l.optional && l.selected).map((l) => l.id)),
  )
  const [name, setName] = React.useState('')
  const [mode, setMode] = React.useState<'draw' | 'type'>('draw')
  const [strokes, setStrokes] = React.useState<SignatureStroke[]>([])
  const [agreed, setAgreed] = React.useState(false)
  const [status, setStatus] = React.useState<'idle' | 'saving' | 'accepted'>('idle')
  const [error, setError] = React.useState<string | null>(null)
  const [acceptance, setAcceptance] = React.useState<QuoteAcceptance | null>(null)
  const padRef = React.useRef<SignaturePadHandle>(null)
  const resultRef = React.useRef<HTMLDivElement>(null)

  const format = React.useMemo(
    () => new Intl.NumberFormat(locale, { style: 'currency', currency }),
    [locale, currency],
  )
  const digits = format.resolvedOptions().maximumFractionDigits ?? 2
  const money = (minor: number) => format.format(minor / 10 ** digits)
  const odometerFormat = React.useMemo(
    () => ({ style: 'currency', currency }) as Intl.NumberFormatOptions,
    [currency],
  )
  const date = React.useMemo(
    () => new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' }),
    [locale],
  )

  const totals = quoteTotals(quote.lines, chosen, quote.taxRate)
  const daysLeft = Math.round((Date.parse(quote.validUntil) - Date.parse(today)) / DAY)
  const expired = daysLeft < 0
  const accepted = status === 'accepted'

  React.useEffect(() => {
    if (accepted) resultRef.current?.focus()
  }, [accepted])

  const accept = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (status !== 'idle' || expired) return
    const signed = mode === 'type' || strokes.length > 0
    if (!name.trim() || !signed || !agreed) {
      setError(labels.incomplete)
      const first = !name.trim() ? `${id}-name` : !signed ? `${id}-sign` : `${id}-agree`
      document.getElementById(first)?.focus()
      return
    }
    const next: QuoteAcceptance = {
      number: quote.number,
      lineIds: quote.lines.filter((l) => !l.optional || chosen.has(l.id)).map((l) => l.id),
      total: totals.total,
      name: name.trim(),
      signature:
        mode === 'draw'
          ? { kind: 'drawn', svg: padRef.current?.toSVG({ color: '#000' }) ?? '' }
          : { kind: 'typed', text: name.trim() },
      acceptedAt: new Date().toISOString(),
    }
    setError(null)
    setStatus('saving')
    try {
      await onAccept(next)
      setAcceptance(next)
      setStatus('accepted')
    } catch {
      setError(labels.acceptError)
      setStatus('idle')
    }
  }

  const lineRow = (line: QuoteLine) => {
    const on = !line.optional || chosen.has(line.id)
    return (
      <li
        key={line.id}
        className={cn('flex items-start gap-3 py-3', !on && 'text-muted-foreground')}
      >
        {line.optional && (
          <Checkbox
            id={`${id}-${line.id}`}
            aria-label={fill(labels.add, { item: line.description })}
            checked={on}
            disabled={accepted}
            onCheckedChange={(value) =>
              setChosen((prev) => {
                const next = new Set(prev)
                if (value === true) next.add(line.id)
                else next.delete(line.id)
                return next
              })
            }
            className="mt-0.5"
          />
        )}
        <div className="min-w-0 flex-1">
          {/* The whole name ticks an optional line, not just the small box. */}
          {line.optional ? (
            <label
              htmlFor={`${id}-${line.id}`}
              className={cn(
                'block font-medium',
                on && 'text-foreground',
                !accepted && 'cursor-pointer',
              )}
            >
              {line.description}
            </label>
          ) : (
            <p className="font-medium text-foreground">{line.description}</p>
          )}
          {line.detail && <p className="text-muted-foreground text-sm">{line.detail}</p>}
        </div>
        <div className="text-right text-sm tabular-nums">
          <p className={cn('font-medium', !on && 'line-through')}>
            {money(Math.round(line.quantity * line.price))}
          </p>
          {line.quantity !== 1 && (
            <p className="text-muted-foreground text-xs">
              {line.quantity} × {money(line.price)}
            </p>
          )}
        </div>
      </li>
    )
  }

  const fixed = quote.lines.filter((l) => !l.optional)
  const extras = quote.lines.filter((l) => l.optional)
  const heading = 'mb-1 text-muted-foreground text-xs uppercase tracking-wider'

  return (
    <section
      data-slot="block-invoice-05"
      aria-labelledby={`${id}-title`}
      className={cn('@container w-full px-4 py-10', className)}
      {...props}
    >
      <div className="mx-auto grid max-w-6xl items-start gap-6 @4xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <article className="relative rounded-2xl border bg-card p-6 text-card-foreground shadow-sm @xl:p-10">
          {accepted && (
            <span
              aria-hidden="true"
              className="absolute top-6 right-6 -rotate-12 animate-in rounded-md border-2 border-chart-2 px-3 py-1 font-bold text-chart-2 text-sm uppercase tracking-[0.2em] fade-in zoom-in-150 duration-(--duration-slow,300ms) motion-reduce:animate-none"
            >
              {labels.accepted}
            </span>
          )}
          <header>
            <p className="font-mono text-muted-foreground text-sm">
              {labels.quote} {quote.number}
            </p>
            <h2 id={`${id}-title`} className="mt-1 font-semibold text-3xl tracking-tight">
              {quote.title}
            </h2>
            <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
              <span className="text-muted-foreground">
                {fill(labels.validUntil, { date: date.format(new Date(quote.validUntil)) })}
              </span>
              {!accepted && (
                <Badge
                  variant="outline"
                  className={cn(
                    expired
                      ? 'border-destructive/30 bg-destructive/10 text-destructive'
                      : daysLeft <= 7
                        ? 'border-chart-4/30 bg-chart-4/10 text-chart-4'
                        : 'text-muted-foreground',
                  )}
                >
                  {expired ? labels.expired : fill(labels.daysLeft, { count: daysLeft })}
                </Badge>
              )}
            </div>
          </header>

          <dl className="mt-8 grid gap-6 text-sm @md:grid-cols-2">
            <div>
              <dt className={heading}>{labels.preparedFor}</dt>
              <dd className="font-medium">{quote.to}</dd>
            </div>
            <div>
              <dt className={heading}>{labels.from}</dt>
              <dd className="font-medium">{quote.from}</dd>
            </div>
          </dl>

          <h3 className={cn(heading, 'mt-8')}>{labels.included}</h3>
          <ul className="divide-y border-b">{fixed.map(lineRow)}</ul>
          {extras.length > 0 && (
            <>
              <h3 className={cn(heading, 'mt-8')}>{labels.optional}</h3>
              <ul className="divide-y border-b">{extras.map(lineRow)}</ul>
            </>
          )}

          <dl className="mt-6 ms-auto w-full max-w-xs text-sm">
            {quote.taxRate > 0 && (
              <>
                <div className="flex justify-between py-1">
                  <dt className="text-muted-foreground">{labels.subtotal}</dt>
                  <dd className="tabular-nums">{money(totals.subtotal)}</dd>
                </div>
                <div className="flex justify-between py-1">
                  <dt className="text-muted-foreground">
                    {labels.tax} ({quote.taxRate}%)
                  </dt>
                  <dd className="tabular-nums">{money(totals.tax)}</dd>
                </div>
              </>
            )}
            <div className="mt-1 flex items-baseline justify-between border-t pt-3">
              <dt className="font-semibold">{labels.total}</dt>
              <dd className="font-semibold text-2xl tracking-tight">
                <Odometer
                  value={totals.total / 10 ** digits}
                  decimals={digits}
                  locale={locale}
                  format={odometerFormat}
                />
              </dd>
            </div>
          </dl>

          {quote.terms && (
            <div className="mt-8 text-sm">
              <h3 className={heading}>{labels.terms}</h3>
              <p className="text-muted-foreground">{quote.terms}</p>
            </div>
          )}
        </article>

        <aside
          aria-labelledby={`${id}-accept`}
          className="rounded-2xl border bg-card p-6 text-card-foreground shadow-sm @4xl:sticky @4xl:top-6"
        >
          <h3 id={`${id}-accept`} className="flex items-center gap-2 font-semibold text-lg">
            <FileSignatureIcon aria-hidden="true" className="size-5 text-muted-foreground" />
            {labels.accept}
          </h3>
          {accepted && acceptance ? (
            <div ref={resultRef} tabIndex={-1} role="status" className="mt-5 outline-none">
              <div className="grid h-32 place-items-center rounded-lg border border-dashed bg-muted/40 p-3">
                {acceptance.signature.kind === 'drawn' ? (
                  <img
                    src={`data:image/svg+xml;utf8,${encodeURIComponent(acceptance.signature.svg)}`}
                    alt={fill(labels.signatureOf, { name: acceptance.name })}
                    className="max-h-full max-w-full dark:invert"
                  />
                ) : (
                  <span className="font-[cursive] text-4xl italic">
                    <span className="sr-only">
                      {fill(labels.signatureOf, { name: acceptance.name })}:{' '}
                    </span>
                    {acceptance.signature.text}
                  </span>
                )}
              </div>
              <p className="mt-3 text-muted-foreground text-sm">
                {fill(labels.acceptedBy, {
                  name: acceptance.name,
                  date: new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(
                    new Date(acceptance.acceptedAt),
                  ),
                })}
              </p>
              <p className="mt-1 font-semibold tabular-nums">{money(acceptance.total)}</p>
            </div>
          ) : expired ? (
            <p className="mt-4 text-muted-foreground text-sm">{labels.expiredMessage}</p>
          ) : (
            <form onSubmit={accept} noValidate className="mt-5 grid gap-5">
              <div className="grid gap-1.5">
                <Label htmlFor={`${id}-name`}>{labels.name}</Label>
                <Input
                  id={`${id}-name`}
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.currentTarget.value)}
                />
              </div>
              <SegmentedControl
                aria-label={labels.signWith}
                value={mode}
                onValueChange={(value) => setMode(value as 'draw' | 'type')}
                fullWidth
              >
                <SegmentedControlItem value="draw">
                  <PenLineIcon />
                  {labels.draw}
                </SegmentedControlItem>
                <SegmentedControlItem value="type">
                  <TypeIcon />
                  {labels.type}
                </SegmentedControlItem>
              </SegmentedControl>
              {mode === 'draw' ? (
                <SignaturePad
                  id={`${id}-sign`}
                  ref={padRef}
                  value={strokes}
                  onChange={setStrokes}
                  tabIndex={-1}
                />
              ) : (
                <div className="grid gap-1.5">
                  <div
                    id={`${id}-sign`}
                    tabIndex={-1}
                    className="grid h-40 place-items-center overflow-hidden rounded-lg border border-input px-4 text-center font-[cursive] text-4xl italic outline-none dark:bg-input/30"
                  >
                    {name.trim() || <span className="text-muted-foreground/50">{labels.name}</span>}
                  </div>
                  <p className="text-muted-foreground text-xs">{labels.typedHint}</p>
                </div>
              )}
              <div className="flex items-start gap-3">
                <Checkbox
                  id={`${id}-agree`}
                  checked={agreed}
                  onCheckedChange={(value) => setAgreed(value === true)}
                  className="mt-0.5"
                />
                <Label htmlFor={`${id}-agree`} className="font-normal leading-snug">
                  {labels.agree}
                </Label>
              </div>
              {error && (
                <p role="alert" className="text-destructive text-sm">
                  {error}
                </p>
              )}
              <Button type="submit" size="lg" loading={status === 'saving'} className="w-full">
                {fill(labels.submit, { total: money(totals.total) })}
              </Button>
            </form>
          )}
        </aside>
      </div>
    </section>
  )
}

export { Invoice05 }
