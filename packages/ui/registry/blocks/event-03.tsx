'use client'

import { CalendarIcon, CheckIcon, MapPinIcon } from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { confetti } from '@/components/ui/confetti'
import { HoloCard } from '@/components/ui/holo-card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { NumberField } from '@/components/ui/number-field'
import { QRCode } from '@/components/ui/qr-code'
import {
  RadioCards,
  RadioCardsDescription,
  RadioCardsItem,
  RadioCardsPrice,
  RadioCardsTitle,
} from '@/components/ui/radio-cards'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { cn } from '@/lib/utils'

type When = Date | string | number

export interface TicketTier {
  id: string
  name: string
  /** In whole units of `currency`. 0 reads as free. */
  price: number
  perks?: string[]
  /** Tickets made for this tier. */
  total: number
  /** Tickets already sold. */
  sold: number
  /** A CSS color for the ticket. Defaults to one of the theme's chart colors. */
  color?: string
}

export interface TicketOrder {
  tier: TicketTier
  quantity: number
  name: string
}

export interface Event03Labels {
  tiers: string
  left: (left: number) => string
  soldOut: string
  quantity: string
  name: string
  namePlaceholder: string
  total: string
  buy: (total: string) => string
  pending: string
  free: string
  admit: (count: number) => string
  ticket: string
  confirmed: string
  success: (count: number, tier: string) => string
  again: string
  invalidName: string
  /** Shown when `onPurchase` throws without a message of its own. */
  error: string
}

export interface Event03Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  eyebrow?: React.ReactNode | null
  /** Plain text: it is printed on the ticket too. */
  title?: string
  description?: React.ReactNode | null
  start?: When
  /** Printed on the ticket. `null` hides it. */
  venue?: string | null
  tiers?: TicketTier[]
  /** The tier picked when the block loads. Default the first one with tickets left. */
  defaultTier?: string
  /** ISO 4217 code for prices. Default `USD`. */
  currency?: string
  /** Most tickets in one order. Default 8. */
  maxQuantity?: number
  /** Called with the order once the name is filled in. Throw to show an error. */
  onPurchase?: (order: TicketOrder) => void | Promise<void>
  /** Locale for prices and the date. Defaults to the browser's. */
  locale?: string
  labels?: Partial<Event03Labels>
}

const defaultLabels: Event03Labels = {
  tiers: 'Choose a ticket',
  left: (left) => `${left} left`,
  soldOut: 'Sold out',
  quantity: 'Tickets',
  name: 'Name on the ticket',
  namePlaceholder: 'Your name',
  total: 'Total',
  buy: (total) => `Get tickets · ${total}`,
  pending: 'Booking…',
  free: 'Free',
  admit: (count) => `Admit ${count}`,
  ticket: 'Ticket preview',
  confirmed: 'Confirmed',
  success: (count, tier) => `${count} × ${tier} booked. Your tickets are on the way by email.`,
  again: 'Book more',
  invalidName: 'Enter the name to print on the ticket.',
  error: 'Something went wrong. Try again in a moment.',
}

const defaultStart = new Date()
defaultStart.setUTCDate(defaultStart.getUTCDate() + 30)
defaultStart.setUTCHours(18, 0, 0, 0)

const defaultTiers: TicketTier[] = [
  {
    id: 'general',
    name: 'General',
    price: 49,
    perks: ['Both days', 'All talks'],
    total: 800,
    sold: 512,
  },
  {
    id: 'plus',
    name: 'Plus',
    price: 129,
    perks: ['Front rows', 'Workshops', 'Recordings'],
    total: 200,
    sold: 181,
  },
  {
    id: 'backstage',
    name: 'Backstage',
    price: 349,
    perks: ['Speaker dinner', 'Signed print', 'Everything in Plus'],
    total: 24,
    sold: 24,
  },
]

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

/** A short, stable code for the order, so the QR on the preview matches what is typed. */
function ticketCode(...parts: (string | number)[]) {
  let hash = 0
  for (const char of parts.join('|')) hash = (hash * 31 + (char.codePointAt(0) ?? 0)) | 0
  return `${String(parts[0]).slice(0, 3).toUpperCase()}-${(hash >>> 0).toString(36).toUpperCase().padStart(6, '0').slice(0, 6)}`
}

// Two round bites out of the sides where the stub tears off, at the line of the perforation.
const notches: React.CSSProperties = {
  maskImage:
    'radial-gradient(circle at 0 var(--tear), transparent 0.8rem, #000 calc(0.8rem + 0.5px)), radial-gradient(circle at 100% var(--tear), transparent 0.8rem, #000 calc(0.8rem + 0.5px))',
  maskComposite: 'intersect',
  WebkitMaskComposite: 'source-in',
}

/**
 * A ticket sale: tiers as cards with how many are left on a bar, a quantity and the name to
 * print, and a live preview of the ticket itself, a holographic stub with a perforation and a QR
 * code that tilts under the pointer. Booking stamps it confirmed.
 */
function Event03({
  eyebrow = 'Tickets',
  title = 'Calm Product Summit',
  description = 'Two days of talks and workshops in Lisbon. Every ticket includes lunch and coffee.',
  start = defaultStart,
  venue = 'LX Factory, Lisbon',
  tiers = defaultTiers,
  defaultTier,
  currency = 'USD',
  maxQuantity = 8,
  onPurchase,
  locale,
  labels: labelsProp,
  className,
  ...props
}: Event03Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const headingId = React.useId()
  const nameId = React.useId()
  const quantityId = React.useId()
  const errorId = React.useId()
  const reduced = useReducedMotion()
  const [tierId, setTierId] = React.useState(
    () => defaultTier ?? tiers.find((t) => t.sold < t.total)?.id ?? tiers[0]?.id ?? '',
  )
  const [quantity, setQuantity] = React.useState(1)
  const [name, setName] = React.useState('')
  const [error, setError] = React.useState<string | null>(null)
  const [pending, setPending] = React.useState(false)
  const [bought, setBought] = React.useState<Record<string, number>>({})
  const [done, setDone] = React.useState<{ code: string; quantity: number } | null>(null)
  const nameRef = React.useRef<HTMLInputElement>(null)
  const ticketRef = React.useRef<HTMLDivElement>(null)
  const stampRef = React.useRef<HTMLSpanElement>(null)

  const tier = tiers.find((t) => t.id === tierId) ?? tiers[0]
  const leftOf = (t: TicketTier) => Math.max(0, t.total - t.sold - (bought[t.id] ?? 0))
  const left = tier ? leftOf(tier) : 0
  const max = Math.max(1, Math.min(maxQuantity, left))
  const count = Math.min(quantity, max)
  const money = new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  })
  const price = (n: number) => (n === 0 ? labels.free : money.format(n))
  const color = (t: TicketTier) => t.color ?? `var(--chart-${(tiers.indexOf(t) % 5) + 1})`
  const code = done?.code ?? ticketCode(tier?.id ?? '', name.trim(), count)
  const date = new Intl.DateTimeFormat(locale, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(start))

  // The ticket drops in again for each new tier, as if printed fresh.
  React.useEffect(() => {
    if (reduced || !tierId) return
    ticketRef.current?.animate?.(
      [
        { transform: 'translateY(-12px) rotate(-2deg)', opacity: 0.4 },
        { transform: 'none', opacity: 1 },
      ],
      { duration: 450, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' },
    )
  }, [tierId, reduced])

  React.useEffect(() => {
    if (!done || reduced) return
    stampRef.current?.animate?.(
      [
        { transform: 'rotate(-8deg) scale(1.8)', opacity: 0 },
        { transform: 'rotate(-8deg) scale(1)', opacity: 1 },
      ],
      { duration: 350, easing: 'cubic-bezier(0.3, 1.6, 0.5, 1)' },
    )
  }, [done, reduced])

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (pending || !tier || left <= 0) return
    const order = { tier, quantity: count, name: name.trim() }
    if (!order.name) {
      setError(labels.invalidName)
      nameRef.current?.focus()
      return
    }
    setError(null)
    setPending(true)
    try {
      await (onPurchase ?? (() => wait(700)))(order)
      setBought((b) => ({ ...b, [tier.id]: (b[tier.id] ?? 0) + order.quantity }))
      setDone({ code: ticketCode(tier.id, order.name, order.quantity), quantity: order.quantity })
      confetti({ element: ticketRef.current, particleCount: 60, spread: 80 })
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : labels.error)
    } finally {
      setPending(false)
    }
  }

  return (
    <section
      data-slot="block-event-03"
      aria-labelledby={headingId}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 @md:px-6 @3xl:grid-cols-[1fr_20rem] @3xl:items-start @5xl:gap-16">
        <div>
          {eyebrow != null && (
            <p className="font-medium text-primary text-sm uppercase tracking-wider">{eyebrow}</p>
          )}
          <h2 id={headingId} className="mt-2 text-balance text-title">
            {title}
          </h2>
          {description != null && (
            <p className="mt-3 max-w-xl text-pretty text-muted-foreground">{description}</p>
          )}

          <form noValidate onSubmit={submit} className="mt-8 flex flex-col gap-6">
            <fieldset disabled={!!done}>
              <legend className="mb-3 font-medium text-sm">{labels.tiers}</legend>
              <RadioCards
                value={tierId}
                onValueChange={setTierId}
                className="@xl:grid-cols-3"
                aria-label={labels.tiers}
              >
                {tiers.map((t) => {
                  const remaining = leftOf(t)
                  const low = remaining > 0 && remaining / t.total <= 0.15
                  return (
                    <RadioCardsItem
                      key={t.id}
                      value={t.id}
                      disabled={remaining <= 0}
                      style={{ '--tier': color(t) } as React.CSSProperties}
                    >
                      <RadioCardsTitle className="flex items-center gap-2 text-base">
                        <span aria-hidden className="size-2.5 rounded-full bg-(--tier)" />
                        {t.name}
                      </RadioCardsTitle>
                      {t.perks?.length ? (
                        <ul className="mt-1 flex flex-col gap-0.5 text-muted-foreground text-xs">
                          {t.perks.map((perk) => (
                            <li key={perk}>{perk}</li>
                          ))}
                        </ul>
                      ) : null}
                      <RadioCardsPrice className="text-xl">{price(t.price)}</RadioCardsPrice>
                      <span
                        aria-hidden
                        className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted"
                      >
                        <span
                          className={cn(
                            'block h-full rounded-full bg-(--tier) transition-[width] duration-500 motion-reduce:transition-none',
                            low && 'bg-destructive',
                          )}
                          style={{ width: `${(remaining / t.total) * 100}%` }}
                        />
                      </span>
                      <RadioCardsDescription
                        className={cn('text-xs', low && 'font-medium text-destructive')}
                      >
                        {remaining > 0 ? labels.left(remaining) : labels.soldOut}
                      </RadioCardsDescription>
                    </RadioCardsItem>
                  )
                })}
              </RadioCards>
            </fieldset>

            {done ? (
              <div
                role="status"
                className="flex flex-col items-start gap-3 rounded-xl border bg-muted/40 p-4 text-sm"
              >
                <p className="flex items-start gap-2">
                  <CheckIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                  {labels.success(done.quantity, tier?.name ?? '')}
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setDone(null)
                    setQuantity(1)
                  }}
                >
                  {labels.again}
                </Button>
              </div>
            ) : (
              <>
                <div className="grid gap-4 @md:grid-cols-[9rem_1fr]">
                  <div className="flex flex-col gap-2">
                    <Label htmlFor={quantityId}>{labels.quantity}</Label>
                    <NumberField
                      id={quantityId}
                      value={count}
                      onValueChange={(v) => setQuantity(v ?? 1)}
                      min={1}
                      max={max}
                      disabled={left <= 0}
                    />
                  </div>
                  <div className="flex flex-col gap-2">
                    <Label htmlFor={nameId}>{labels.name}</Label>
                    <Input
                      ref={nameRef}
                      id={nameId}
                      autoComplete="name"
                      value={name}
                      placeholder={labels.namePlaceholder}
                      onChange={(e) => {
                        setName(e.target.value)
                        if (error) setError(null)
                      }}
                      aria-invalid={error === labels.invalidName || undefined}
                      aria-describedby={error ? errorId : undefined}
                    />
                  </div>
                </div>
                {error && (
                  <p id={errorId} role="alert" className="text-destructive text-sm">
                    {error}
                  </p>
                )}
                <div className="flex flex-wrap items-center justify-between gap-4 border-t pt-5">
                  <p className="text-sm">
                    <span className="text-muted-foreground">{labels.total}</span>{' '}
                    <span className="font-semibold text-2xl tabular-nums">
                      {price((tier?.price ?? 0) * count)}
                    </span>
                  </p>
                  <Button type="submit" size="lg" loading={pending} disabled={left <= 0}>
                    {pending
                      ? labels.pending
                      : left <= 0
                        ? labels.soldOut
                        : labels.buy(price((tier?.price ?? 0) * count))}
                  </Button>
                </div>
              </>
            )}
          </form>
        </div>

        {tier && (
          <figure
            ref={ticketRef}
            className="mx-auto w-full max-w-xs drop-shadow-[0_12px_28px_rgb(0_0_0/0.18)] @3xl:sticky @3xl:top-8"
            style={{ '--tier': color(tier), '--tear': '68%' } as React.CSSProperties}
          >
            <figcaption className="sr-only">{labels.ticket}</figcaption>
            <HoloCard
              max={10}
              className="rounded-3xl border-0 bg-transparent shadow-none"
              style={notches}
            >
              <div className="flex aspect-[5/8] flex-col bg-card">
                <div className="flex h-[68%] flex-col bg-[linear-gradient(160deg,color-mix(in_oklch,var(--tier)_45%,transparent),transparent_70%)] p-6">
                  <span className="self-start rounded-full border border-(--tier) px-2.5 py-0.5 font-mono font-semibold text-[10px] uppercase tracking-[0.2em]">
                    {labels.admit(done?.quantity ?? count)}
                  </span>
                  <p className="mt-4 text-balance font-bold text-2xl leading-tight tracking-tight">
                    {title}
                  </p>
                  <p className="mt-3 flex items-center gap-1.5 text-muted-foreground text-xs">
                    <CalendarIcon aria-hidden className="size-3.5" />
                    {date}
                  </p>
                  {venue != null && (
                    <p className="mt-1 flex items-center gap-1.5 text-muted-foreground text-xs">
                      <MapPinIcon aria-hidden className="size-3.5" />
                      {venue}
                    </p>
                  )}
                  <div className="mt-auto">
                    <p className="font-black font-mono text-(--tier) text-3xl uppercase tracking-tight brightness-90 dark:brightness-125">
                      {tier.name}
                    </p>
                    <p
                      className={cn(
                        'truncate font-medium text-sm',
                        !name.trim() && 'text-muted-foreground',
                      )}
                    >
                      {name.trim() || labels.namePlaceholder}
                    </p>
                  </div>
                </div>
                <div aria-hidden className="mx-5 border-t-2 border-dashed" />
                <div className="flex flex-1 items-center gap-4 bg-muted/50 px-6">
                  <span className="rounded-lg bg-white p-1.5 text-black">
                    <QRCode value={code} size={72} label={code} animate={false} />
                  </span>
                  <span className="flex min-w-0 flex-col items-start gap-2">
                    <span className="font-mono text-muted-foreground text-xs tracking-widest">
                      {code}
                    </span>
                    {done && (
                      <span
                        ref={stampRef}
                        className="rotate-[-8deg] rounded-md border-2 border-emerald-600 px-2 py-0.5 font-black font-mono text-emerald-600 text-xs uppercase tracking-widest dark:border-emerald-400 dark:text-emerald-400"
                      >
                        {labels.confirmed}
                      </span>
                    )}
                  </span>
                </div>
              </div>
            </HoloCard>
          </figure>
        )}
      </div>
    </section>
  )
}

export { Event03 }
