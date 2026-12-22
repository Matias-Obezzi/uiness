'use client'

import { CheckIcon, HomeIcon, PackageIcon, TruckIcon, WarehouseIcon } from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { confetti } from '@/components/ui/confetti'
import { CopyButton } from '@/components/ui/copy-button'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { cn } from '@/lib/utils'

export interface ConfirmationItem {
  id: string
  name: string
  variant?: string
  image?: string
  /** In minor units, so 4800 is $48.00. */
  price: number
  quantity: number
}

export interface OrderStage {
  label: string
  /** When it happened, or is expected. */
  date?: Date
}

export interface Checkout05Labels {
  /** `{name}` is replaced. */
  title: string
  /** `{email}` is replaced. */
  description: string
  order: string
  copyOrder: string
  tracking: string
  /** `{date}` is replaced. */
  arrives: string
  /** `{stage}` is replaced. */
  map: string
  track: string
  details: string
  /** `{count}` is replaced. */
  quantity: string
  subtotal: string
  shipping: string
  free: string
  tax: string
  total: string
  shipTo: string
  payment: string
  continue: string
  done: string
  now: string
  next: string
}

export interface Checkout05Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  orderNumber?: string
  /** The buyer's first name, for the thanks. */
  name?: string
  email?: string
  items?: ConfirmationItem[]
  /** In minor units. */
  shipping?: number
  /** In minor units. */
  tax?: number
  /** ISO 4217 code. Default USD. */
  currency?: string
  /** For the money and the dates. Default en-US. */
  locale?: string
  /** Address lines, as they should print. */
  address?: string[]
  /** How it was paid, as it should print, such as "Visa ending in 4242". */
  payment?: string
  /** The order's steps from placed to delivered. The last one's date is the arrival. */
  stages?: OrderStage[]
  /** Index of the step the order has reached. Default 2, shipped. */
  current?: number
  /** Fire a burst of confetti once on mount. Skipped with reduced motion. Default true. */
  celebrate?: boolean
  /** Called by the track button. */
  onTrack?: () => void
  /** Where the continue link goes. Default `#`. */
  continueHref?: string
  labels?: Partial<Checkout05Labels>
}

const defaultLabels: Checkout05Labels = {
  title: 'Thanks for your order, {name}!',
  description: 'We sent the confirmation and receipt to {email}.',
  order: 'Order',
  copyOrder: 'Copy order number',
  tracking: 'Delivery',
  arrives: 'Arrives {date}',
  map: 'Route from our warehouse to your door. The package is at: {stage}.',
  track: 'Track package',
  details: 'Order details',
  quantity: 'Quantity {count}',
  subtotal: 'Subtotal',
  shipping: 'Shipping',
  free: 'Free',
  tax: 'Tax',
  total: 'Total',
  shipTo: 'Ship to',
  payment: 'Payment',
  continue: 'Continue shopping',
  done: 'done',
  now: 'current step',
  next: 'up next',
}

const defaultItems: ConfirmationItem[] = [
  { id: 'kettle', name: 'Gooseneck kettle', variant: 'Matte black', price: 8900, quantity: 1 },
  {
    id: 'beans',
    name: 'Single-origin beans',
    variant: '250 g · Ethiopia',
    price: 1600,
    quantity: 2,
  },
]

const STAGE_NAMES = ['Ordered', 'Packed', 'Shipped', 'Out for delivery', 'Delivered']
const STAGE_DAYS = [0, 0, 1, 3, 3]

/** The route on a 400 × 220 street grid: straight runs, like a real one turning at corners. */
const ROUTE: [number, number][] = [
  [44, 182],
  [44, 140],
  [156, 140],
  [156, 84],
  [276, 84],
  [276, 44],
  [356, 44],
]
const W = 400
const H = 220

const lengths = ROUTE.slice(1).map(([x, y], i) => {
  const [px, py] = ROUTE[i] as [number, number]
  return Math.hypot(x - px, y - py)
})
const TOTAL = lengths.reduce((a, b) => a + b, 0)

/** The point a fraction `t` of the way along the route. */
export function routePoint(t: number): [number, number] {
  let left = Math.min(1, Math.max(0, t)) * TOTAL
  for (let i = 0; i < lengths.length; i++) {
    const len = lengths[i] as number
    const [ax, ay] = ROUTE[i] as [number, number]
    const [bx, by] = ROUTE[i + 1] as [number, number]
    if (left <= len) return [ax + ((bx - ax) * left) / len, ay + ((by - ay) * left) / len]
    left -= len
  }
  return ROUTE[ROUTE.length - 1] as [number, number]
}

const fill = (template: string, values: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ''))
const at = ([x, y]: [number, number]) => ({ left: `${(x / W) * 100}%`, top: `${(y / H) * 100}%` })

/**
 * The page after paying. A check draws itself in, the order number can be copied, and a small
 * map shows the route from the warehouse to the door with the package driven to where it is now.
 * Under it the order's steps run from placed to delivered with their dates, and beside it the
 * items, totals, address and payment, to keep or print. Everything lands in its final place
 * with reduced motion.
 */
function Checkout05({
  orderNumber = 'UI-48213',
  name = 'Alex',
  email = 'alex@example.com',
  items = defaultItems,
  shipping = 0,
  tax = 0,
  currency = 'USD',
  locale = 'en-US',
  address = ['Alex Rivera', '350 Fifth Avenue, Apt 12', 'New York, NY 10118'],
  payment = 'Visa ending in 4242',
  stages: stagesProp,
  current = 2,
  celebrate = true,
  onTrack,
  continueHref = '#',
  labels: labelsProp,
  className,
  ...props
}: Checkout05Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const reduced = useReducedMotion()
  const checkRef = React.useRef<SVGSVGElement>(null)
  const truckRef = React.useRef<HTMLSpanElement>(null)
  const trailRef = React.useRef<SVGPolylineElement>(null)
  const [today] = React.useState(() => new Date())

  const stages = React.useMemo(
    () =>
      stagesProp ??
      STAGE_NAMES.map((label, i) => {
        const date = new Date(today)
        date.setDate(date.getDate() + (STAGE_DAYS[i] ?? 0))
        return { label, date }
      }),
    [stagesProp, today],
  )
  const reached = Math.min(Math.max(current, 0), stages.length - 1)
  const progress = stages.length > 1 ? reached / (stages.length - 1) : 1
  const truck = routePoint(progress)

  const money = React.useMemo(() => {
    const format = new Intl.NumberFormat(locale, { style: 'currency', currency })
    const scale = 10 ** (format.resolvedOptions().maximumFractionDigits ?? 2)
    return (minor: number) => format.format(minor / scale)
  }, [locale, currency])
  const dates = React.useMemo(
    () => ({
      short: new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric' }),
      long: new Intl.DateTimeFormat(locale, { weekday: 'long', month: 'long', day: 'numeric' }),
    }),
    [locale],
  )
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0)
  const arrival = stages[stages.length - 1]?.date

  // The page renders finished; with motion allowed the check draws in, the trail grows and the
  // truck drives to where the package is. Each animation fills backwards, so nothing jumps.
  React.useEffect(() => {
    if (reduced) return
    const ease = 'cubic-bezier(0.16, 1, 0.3, 1)'
    const running: Animation[] = []
    for (const [i, path] of Array.from(checkRef.current?.children ?? []).entries()) {
      running.push(
        path.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], {
          duration: 500,
          delay: i * 350,
          easing: ease,
          fill: 'backwards',
        }),
      )
    }
    const steps = Array.from({ length: 24 }, (_, i) => routePoint((progress * i) / 23))
    truckRef.current &&
      running.push(
        truckRef.current.animate(
          steps.map((p) => at(p)),
          { duration: 1400, delay: 500, easing: ease, fill: 'backwards' },
        ),
      )
    trailRef.current &&
      running.push(
        trailRef.current.animate(
          [{ strokeDasharray: '0 1' }, { strokeDasharray: `${progress} 1` }],
          { duration: 1400, delay: 500, easing: ease, fill: 'backwards' },
        ),
      )
    if (celebrate) {
      const timer = setTimeout(
        () => confetti({ element: checkRef.current, particleCount: 80, spread: 90 }),
        500,
      )
      return () => {
        clearTimeout(timer)
        for (const a of running) a.cancel()
      }
    }
    return () => {
      for (const a of running) a.cancel()
    }
  }, [reduced, progress, celebrate])

  const row = 'flex items-center justify-between gap-4'
  const points = ROUTE.map((p) => p.join(',')).join(' ')

  return (
    <section
      data-slot="block-checkout-05"
      aria-labelledby={`${id}-title`}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-5xl px-6 py-10 @3xl:py-16">
        <header className="flex flex-col items-center text-center">
          <span className="flex size-16 items-center justify-center rounded-full bg-primary/10 text-primary">
            <svg
              ref={checkRef}
              aria-hidden="true"
              viewBox="0 0 48 48"
              fill="none"
              stroke="currentColor"
              strokeWidth={3}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="size-12"
            >
              <circle cx="24" cy="24" r="20" pathLength={1} strokeDasharray="1" />
              <path d="m15 24.5 6 6 12-13" pathLength={1} strokeDasharray="1" />
            </svg>
          </span>
          <h2 id={`${id}-title`} className="mt-6 text-balance text-title">
            {fill(labels.title, { name })}
          </h2>
          <p className="mt-2 text-muted-foreground">{fill(labels.description, { email })}</p>
          <p className="mt-4 inline-flex items-center gap-1 rounded-full border bg-muted/50 py-0.5 pr-0.5 pl-3 text-sm">
            <span className="text-muted-foreground">{labels.order}</span>
            <span className="font-medium font-mono">#{orderNumber}</span>
            <CopyButton
              value={orderNumber}
              label={labels.copyOrder}
              className="size-7 rounded-full"
            />
          </p>
        </header>

        <div className="mt-10 grid gap-6 @3xl:grid-cols-[minmax(0,1fr)_minmax(0,20rem)] @3xl:items-start">
          <div className="rounded-2xl border bg-card p-5 text-card-foreground">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-semibold text-lg">{labels.tracking}</h3>
              {arrival && (
                <p className="text-muted-foreground text-sm">
                  {fill(labels.arrives, { date: dates.long.format(arrival) })}
                </p>
              )}
            </div>

            <div
              role="img"
              aria-label={fill(labels.map, { stage: stages[reached]?.label ?? '' })}
              className="relative mt-4 aspect-[400/220] overflow-hidden rounded-xl border bg-muted/60"
            >
              <svg
                aria-hidden="true"
                viewBox={`0 0 ${W} ${H}`}
                className="absolute inset-0 size-full"
              >
                {/* A park, a river and the blocks between streets, drawn in theme colors. */}
                <rect x="190" y="120" width="120" height="70" rx="10" className="fill-chart-2/20" />
                <path
                  d="M0 30 C 80 10, 140 60, 220 20 S 340 0, 400 16"
                  fill="none"
                  strokeWidth="14"
                  className="stroke-chart-1/20"
                />
                {[44, 84, 140, 182].map((y) => (
                  <line
                    key={`h${y}`}
                    x1="0"
                    x2={W}
                    y1={y}
                    y2={y}
                    strokeWidth="6"
                    className="stroke-background"
                  />
                ))}
                {[44, 156, 276, 356].map((x) => (
                  <line
                    key={`v${x}`}
                    y1="0"
                    y2={H}
                    x1={x}
                    x2={x}
                    strokeWidth="6"
                    className="stroke-background"
                  />
                ))}
                <polyline
                  points={points}
                  fill="none"
                  strokeWidth="3"
                  strokeDasharray="4 5"
                  strokeLinecap="round"
                  className="stroke-muted-foreground/50"
                />
                <polyline
                  ref={trailRef}
                  points={points}
                  fill="none"
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  pathLength={1}
                  strokeDasharray={`${progress} 1`}
                  className="stroke-primary"
                />
              </svg>
              <Pin point={ROUTE[0] as [number, number]} className="bg-background text-foreground">
                <WarehouseIcon className="size-3.5" />
              </Pin>
              <Pin
                point={ROUTE[ROUTE.length - 1] as [number, number]}
                className="bg-foreground text-background"
              >
                <HomeIcon className="size-3.5" />
              </Pin>
              <span
                ref={truckRef}
                aria-hidden="true"
                data-slot="truck"
                style={at(truck)}
                className="absolute flex size-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center"
              >
                <span className="absolute inset-0 animate-ping rounded-full bg-primary/40 motion-reduce:hidden" />
                <span className="relative flex size-9 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg ring-4 ring-background">
                  <TruckIcon className="size-4" />
                </span>
              </span>
            </div>

            <ol className="mt-6 grid gap-4 @xl:grid-cols-[repeat(auto-fit,minmax(0,1fr))] @xl:gap-2">
              {stages.map((stage, i) => {
                const state = i < reached ? 'done' : i === reached ? 'now' : 'next'
                return (
                  <li
                    key={stage.label}
                    aria-current={state === 'now' ? 'step' : undefined}
                    className="relative flex items-center gap-3 @xl:flex-col @xl:items-start @xl:gap-2"
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        'relative z-(--z-raised,10) flex size-6 shrink-0 items-center justify-center rounded-full border-2',
                        state === 'done' && 'border-primary bg-primary text-primary-foreground',
                        state === 'now' && 'border-primary bg-background',
                        state === 'next' && 'border-border bg-background',
                      )}
                    >
                      {state === 'done' && <CheckIcon strokeWidth={3} className="size-3.5" />}
                      {state === 'now' && <span className="size-2 rounded-full bg-primary" />}
                    </span>
                    {/* The line to the next step, filled once the next step is reached. */}
                    {i < stages.length - 1 && (
                      <span
                        aria-hidden="true"
                        className={cn(
                          'absolute top-6 left-[11px] h-[calc(100%-0.5rem)] w-0.5 @xl:top-[11px] @xl:left-6 @xl:h-0.5 @xl:w-[calc(100%-1rem)]',
                          i < reached ? 'bg-primary' : 'bg-border',
                        )}
                      />
                    )}
                    <span className="min-w-0">
                      <span
                        className={cn(
                          'block font-medium text-sm',
                          state === 'next' && 'text-muted-foreground',
                        )}
                      >
                        {stage.label}
                        <span className="sr-only">, {labels[state]}</span>
                      </span>
                      {stage.date && (
                        <span className="block text-muted-foreground text-xs">
                          {dates.short.format(stage.date)}
                        </span>
                      )}
                    </span>
                  </li>
                )
              })}
            </ol>

            <div className="mt-6 flex flex-wrap gap-3">
              <Button type="button" onClick={onTrack}>
                <TruckIcon />
                {labels.track}
              </Button>
              <Button asChild variant="outline">
                <a href={continueHref}>{labels.continue}</a>
              </Button>
            </div>
          </div>

          <aside aria-labelledby={`${id}-details`} className="grid gap-5 rounded-2xl border p-5">
            <h3 id={`${id}-details`} className="font-semibold text-lg">
              {labels.details}
            </h3>
            <ul className="grid gap-3">
              {items.map((item) => (
                <li key={item.id} className="flex items-center gap-3">
                  <span className="relative flex size-12 shrink-0 items-center justify-center rounded-lg border bg-muted">
                    {item.image ? (
                      <img src={item.image} alt="" className="size-full rounded-lg object-cover" />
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
                  <span className="text-sm tabular-nums">{money(item.price * item.quantity)}</span>
                </li>
              ))}
            </ul>
            <dl className="grid gap-2 border-t pt-4 text-sm">
              <div className={row}>
                <dt className="text-muted-foreground">{labels.subtotal}</dt>
                <dd className="tabular-nums">{money(subtotal)}</dd>
              </div>
              <div className={row}>
                <dt className="text-muted-foreground">{labels.shipping}</dt>
                <dd className="tabular-nums">{shipping ? money(shipping) : labels.free}</dd>
              </div>
              {tax > 0 && (
                <div className={row}>
                  <dt className="text-muted-foreground">{labels.tax}</dt>
                  <dd className="tabular-nums">{money(tax)}</dd>
                </div>
              )}
              <div className={cn(row, 'mt-1 border-t pt-3 font-semibold text-base')}>
                <dt>{labels.total}</dt>
                <dd className="tabular-nums">{money(subtotal + shipping + tax)}</dd>
              </div>
            </dl>
            <dl className="grid gap-4 border-t pt-4 text-sm">
              <div>
                <dt className="font-medium text-muted-foreground text-xs uppercase tracking-wide">
                  {labels.shipTo}
                </dt>
                <dd className="mt-1">
                  {address.map((line) => (
                    <span key={line} className="block">
                      {line}
                    </span>
                  ))}
                </dd>
              </div>
              <div>
                <dt className="font-medium text-muted-foreground text-xs uppercase tracking-wide">
                  {labels.payment}
                </dt>
                <dd className="mt-1">{payment}</dd>
              </div>
            </dl>
          </aside>
        </div>
      </div>
    </section>
  )
}

/** A round marker at a point of the route. */
function Pin({
  point,
  className,
  children,
}: {
  point: [number, number]
  className?: string
  children: React.ReactNode
}) {
  return (
    <span
      aria-hidden="true"
      style={at(point)}
      className={cn(
        'absolute flex size-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border shadow-sm',
        className,
      )}
    >
      {children}
    </span>
  )
}

export { Checkout05 }
