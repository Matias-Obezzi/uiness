'use client'

import {
  AlertTriangleIcon,
  CheckIcon,
  ChevronDownIcon,
  ClockIcon,
  MapPinIcon,
  Undo2Icon,
} from 'lucide-react'
import type * as React from 'react'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { CopyButton } from '@/components/ui/copy-button'
import { type LngLat, MapMarker, Map as MapView, useMap } from '@/components/ui/map'
import { useLabels, useLocale } from '@/lib/labels'
import { cn } from '@/lib/utils'

/** A bare `YYYY-MM-DD` is a local day (Date would read it as UTC midnight, the day before west of UTC). */
const toDate = (value: Date | string | number) => {
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [y, m, d] = value.split('-').map(Number)
    return new Date(y as number, (m as number) - 1, d)
  }
  return new Date(value)
}
export type OrderStage = 'ordered' | 'packed' | 'shipped' | 'outForDelivery' | 'delivered'
export type OrderExceptionType = 'delayed' | 'failedAttempt' | 'returned'

const STAGES: OrderStage[] = ['ordered', 'packed', 'shipped', 'outForDelivery', 'delivered']

export interface OrderEvent {
  /** When it happened. */
  time: Date | string | number
  /** What happened, "Arrived at the sorting center". */
  description: React.ReactNode
  location?: string
  /** The stage this event reached. Its latest event gives a stage its time and place. */
  stage?: OrderStage
  /** Draws the event as a problem in the history. */
  exception?: OrderExceptionType
}

export interface OrderTrackerLabels extends Record<OrderStage | OrderExceptionType, string> {
  /** Name of the list of stages. */
  progress: string
  /** Read after each stage, by its status. */
  complete: string
  current: string
  upcoming: string
  estimate: string
  carrier: string
  trackingNumber: string
  copyTracking: string
  history: string
  /** The legend under the route map. */
  origin: string
  now: string
  destination: string
}

export const defaultOrderTrackerLabels: OrderTrackerLabels = {
  ordered: 'Ordered',
  packed: 'Packed',
  shipped: 'Shipped',
  outForDelivery: 'Out for delivery',
  delivered: 'Delivered',
  delayed: 'Delayed',
  failedAttempt: 'Delivery attempt failed',
  returned: 'Returned to sender',
  progress: 'Shipment progress',
  complete: 'completed',
  current: 'current stage',
  upcoming: 'not started',
  estimate: 'Estimated delivery',
  carrier: 'Carrier',
  trackingNumber: 'Tracking number',
  copyTracking: 'Copy tracking number',
  history: 'Shipment history',
  origin: 'Origin',
  now: 'Now',
  destination: 'Destination',
}

export interface OrderTrackerProps extends Omit<React.ComponentProps<'section'>, 'children'> {
  /** The stage the order has reached. */
  stage: OrderStage
  /** Every tracking event, in any order. The history lists them newest first. */
  events?: OrderEvent[]
  /** A problem with the current stage, drawn in its own color with the reason. */
  exception?: { type: OrderExceptionType; reason?: React.ReactNode }
  /** The delivery window. A change is announced and fades in. A single day shows its hours. */
  estimate?: { from: Date | string | number; to?: Date | string | number }
  carrier?: string
  trackingNumber?: string
  /** Shows a map with the origin, the parcel and the destination, as `[lng, lat]`. */
  route?: { origin: LngLat; current?: LngLat; destination: LngLat }
  /** Locale for the dates. Default the `LabelsProvider`'s, else the browser's. */
  locale?: string
  /** Words to use instead of the English ones. A `LabelsProvider` sets them for the whole app. */
  labels?: Partial<OrderTrackerLabels>
}

const exceptionIcon = {
  delayed: <ClockIcon />,
  failedAttempt: <AlertTriangleIcon />,
  returned: <Undo2Icon />,
}

/** Delays are a warning, a failed attempt or a return needs action. */
const exceptionTone = (type: OrderExceptionType) =>
  type === 'delayed' ? 'text-amber-600 dark:text-amber-400' : 'text-destructive'

/**
 * Where a parcel is: the five stages from ordered to delivered with the current one pulsing,
 * the time and place each was reached, the delivery window, problems with their reason, the
 * full history to unfold and an optional route map. The stages sit in a row when the tracker
 * is wide and in a column when it is narrow, by container queries.
 */
function OrderTracker({
  stage,
  events = [],
  exception,
  estimate,
  carrier,
  trackingNumber,
  route,
  locale: localeProp,
  labels: labelsProp,
  className,
  ...props
}: OrderTrackerProps) {
  const labels = useLabels('order-tracker', defaultOrderTrackerLabels, labelsProp)
  const locale = useLocale(localeProp)
  const current = STAGES.indexOf(stage)
  const history = [...events].sort((a, b) => +toDate(b.time) - +toDate(a.time))
  const dateTime = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' })
  // Without the year, so a stage's time fits under it in a row of five.
  const shortTime = new Intl.DateTimeFormat(locale, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
  const deliveryWindow = estimate && formatWindow(estimate, locale)

  return (
    <section
      data-slot="order-tracker"
      data-stage={stage}
      className={cn(
        '@container flex flex-col gap-6 rounded-xl border bg-card p-4 @lg:p-6',
        className,
      )}
      {...props}
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        {/* Polite, so a new stage, problem or window is read out without cutting in. */}
        <div role="status" className="flex min-w-0 flex-col gap-1">
          <p
            data-slot="order-tracker-status"
            className={cn(
              'flex items-center gap-2 font-semibold text-xl tracking-tight [&_svg]:size-5',
              exception && exceptionTone(exception.type),
            )}
          >
            {exception && exceptionIcon[exception.type]}
            {exception ? labels[exception.type] : labels[stage]}
          </p>
          {exception?.reason && (
            <p data-slot="order-tracker-reason" className="text-muted-foreground text-sm">
              {exception.reason}
            </p>
          )}
          {deliveryWindow && stage !== 'delivered' && (
            <p className="text-sm">
              <span className="text-muted-foreground">{labels.estimate}: </span>
              {/* A new key restarts the fade, so a changed window catches the eye. */}
              <span
                key={deliveryWindow}
                data-slot="order-tracker-estimate"
                className="font-medium motion-safe:fade-in motion-safe:slide-in-from-bottom-1 motion-safe:animate-in motion-safe:duration-500"
              >
                {deliveryWindow}
              </span>
            </p>
          )}
        </div>
        {(carrier || trackingNumber) && (
          <dl className="grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-1 text-sm">
            {carrier && (
              <>
                <dt className="text-muted-foreground">{labels.carrier}</dt>
                <dd className="font-medium">{carrier}</dd>
              </>
            )}
            {trackingNumber && (
              <>
                <dt className="text-muted-foreground">{labels.trackingNumber}</dt>
                <dd className="flex items-center gap-1 font-medium font-mono">
                  {trackingNumber}
                  <CopyButton
                    value={trackingNumber}
                    label={labels.copyTracking}
                    className="size-7"
                  />
                </dd>
              </>
            )}
          </dl>
        )}
      </div>

      <ol
        data-slot="order-tracker-stages"
        aria-label={labels.progress}
        className="flex flex-col @xl:flex-row"
      >
        {STAGES.map((name, i) => {
          const status = i < current ? 'complete' : i === current ? 'current' : 'upcoming'
          const problem = status === 'current' ? exception?.type : undefined
          const reached = history.find((e) => e.stage === name)
          const last = i === STAGES.length - 1
          return (
            <li
              key={name}
              data-slot="order-tracker-stage"
              data-status={status}
              data-exception={problem}
              aria-current={status === 'current' ? 'step' : undefined}
              className={cn(
                'relative flex min-w-0 gap-3 pb-6 last:pb-0',
                '@xl:flex-1 @xl:flex-col @xl:items-center @xl:pb-0 @xl:text-center',
              )}
            >
              {!last && (
                <span
                  aria-hidden="true"
                  className={cn(
                    'absolute top-9 bottom-1 left-[15px] w-0.5 rounded-full bg-border',
                    '@xl:top-[15px] @xl:right-[calc(-50%+1.5rem)] @xl:bottom-auto @xl:left-[calc(50%+1.5rem)] @xl:h-0.5 @xl:w-auto',
                    i < current && 'bg-primary',
                  )}
                />
              )}
              <span
                aria-hidden="true"
                className={cn(
                  'relative flex size-8 shrink-0 items-center justify-center rounded-full border-2 bg-background [&_svg]:size-4',
                  status === 'complete' && 'border-primary bg-primary text-primary-foreground',
                  status === 'current' && 'border-primary text-primary',
                  status === 'upcoming' && 'border-border',
                  problem === 'delayed' && 'border-amber-500 text-amber-600 dark:text-amber-400',
                  problem && problem !== 'delayed' && 'border-destructive text-destructive',
                )}
              >
                {status === 'complete' || (status === 'current' && name === 'delivered') ? (
                  <CheckIcon strokeWidth={3} />
                ) : problem ? (
                  exceptionIcon[problem]
                ) : status === 'current' ? (
                  <>
                    {/* The pulse says "in progress"; reduced motion keeps the still dot. */}
                    <span className="absolute inset-0 animate-ping rounded-full bg-primary/30 motion-reduce:animate-none" />
                    <span className="size-2.5 rounded-full bg-primary" />
                  </>
                ) : null}
              </span>
              <span className="flex min-w-0 flex-col gap-0.5 pt-1 @xl:px-1 @xl:pt-0">
                <span
                  className={cn(
                    'font-medium text-sm',
                    status === 'upcoming' && 'text-muted-foreground',
                  )}
                >
                  {labels[name]}
                  <span className="sr-only">, {labels[status]}</span>
                </span>
                {reached && status !== 'upcoming' && (
                  <span className="text-muted-foreground text-xs">
                    <time dateTime={toDate(reached.time).toISOString()}>
                      {shortTime.format(toDate(reached.time))}
                    </time>
                    {reached.location && <span className="block">{reached.location}</span>}
                  </span>
                )}
              </span>
            </li>
          )
        })}
      </ol>

      {route && <RouteMap route={route} labels={labels} />}

      {history.length > 0 && (
        <Collapsible className="border-t pt-4">
          <CollapsibleTrigger className="group/history relative flex w-full items-center justify-between gap-2 rounded-md py-1 font-medium text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 pointer-coarse:after:absolute pointer-coarse:after:inset-x-0 pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))]">
            <span>
              {labels.history}{' '}
              <span className="text-muted-foreground tabular-nums">({history.length})</span>
            </span>
            <ChevronDownIcon
              aria-hidden="true"
              className="size-4 transition-transform duration-(--duration-normal,200ms) group-data-[state=open]/history:rotate-180 motion-reduce:transition-none"
            />
          </CollapsibleTrigger>
          <CollapsibleContent>
            <ol data-slot="order-tracker-history" className="flex flex-col gap-4 pt-4">
              {history.map((event, i) => (
                <li
                  // biome-ignore lint/suspicious/noArrayIndexKey: events have no id and do not reorder
                  key={i}
                  data-exception={event.exception}
                  className={cn(
                    'grid gap-0.5 border-s-2 ps-3 text-sm @md:grid-cols-[11rem_1fr] @md:gap-4',
                    event.exception
                      ? cn('border-current', exceptionTone(event.exception))
                      : 'border-border',
                  )}
                >
                  <time
                    dateTime={toDate(event.time).toISOString()}
                    className="text-muted-foreground tabular-nums"
                  >
                    {dateTime.format(toDate(event.time))}
                  </time>
                  <span className="flex flex-col">
                    <span className={cn(!event.exception && 'text-foreground')}>
                      {event.exception && (
                        <span className="font-medium">{labels[event.exception]}: </span>
                      )}
                      {event.description}
                    </span>
                    {event.location && (
                      <span className="text-muted-foreground text-xs">{event.location}</span>
                    )}
                  </span>
                </li>
              ))}
            </ol>
          </CollapsibleContent>
        </Collapsible>
      )}
    </section>
  )
}

/** "Mon, Dec 23 – Wed, Dec 25", or the hours of a single day, "Mon, Dec 23, 2:00 – 6:00 PM". */
function formatWindow(
  { from, to }: NonNullable<OrderTrackerProps['estimate']>,
  locale: string | undefined,
) {
  const start = toDate(from)
  const end = toDate(to ?? from)
  const oneDay = start.toDateString() === end.toDateString()
  const format = new Intl.DateTimeFormat(locale, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    ...(oneDay && to !== undefined && { hour: 'numeric', minute: '2-digit' }),
  })
  return to === undefined ? format.format(start) : format.formatRange(start, end)
}

const dot = (className: string) => (
  <span
    aria-hidden="true"
    className={cn('block size-3.5 rounded-full border-2 border-background shadow', className)}
  />
)

/** The map fits the three points, roughly: zoomed so their spread covers about 200px. */
function RouteMap({
  route,
  labels,
}: {
  route: NonNullable<OrderTrackerProps['route']>
  labels: OrderTrackerLabels
}) {
  const points = [route.origin, route.current, route.destination].filter(
    (p): p is LngLat => p !== undefined,
  )
  const lngs = points.map((p) => p[0])
  const lats = points.map((p) => p[1])
  const center: LngLat = [
    (Math.min(...lngs) + Math.max(...lngs)) / 2,
    (Math.min(...lats) + Math.max(...lats)) / 2,
  ]
  const spread = Math.max(
    Math.max(...lngs) - Math.min(...lngs),
    (Math.max(...lats) - Math.min(...lats)) * 1.5,
    0.01,
  )
  const zoom = Math.min(14, Math.max(1, Math.floor(Math.log2(280 / spread))))

  return (
    <figure className="flex flex-col gap-2">
      <MapView defaultCenter={center} defaultZoom={zoom} className="h-56">
        <RouteLine points={points} />
        <MapMarker lngLat={route.origin} className="translate-y-[7px]">
          {dot('bg-muted-foreground')}
        </MapMarker>
        <MapMarker lngLat={route.destination} />
        {route.current && (
          <MapMarker lngLat={route.current} className="translate-y-[7px]">
            <span className="relative block">
              <span className="absolute inset-0 animate-ping rounded-full bg-primary/40 motion-reduce:animate-none" />
              {dot('relative bg-primary')}
            </span>
          </MapMarker>
        )}
      </MapView>
      <figcaption className="flex flex-wrap gap-x-4 gap-y-1 text-muted-foreground text-xs">
        <span className="flex items-center gap-1.5">
          {dot('size-2.5 bg-muted-foreground')}
          {labels.origin}
        </span>
        {route.current && (
          <span className="flex items-center gap-1.5">
            {dot('size-2.5 bg-primary')}
            {labels.now}
          </span>
        )}
        <span className="flex items-center gap-1.5">
          <MapPinIcon aria-hidden="true" className="size-3.5 text-primary" />
          {labels.destination}
        </span>
      </figcaption>
    </figure>
  )
}

/** A dashed line through the points, redrawn as the map pans and zooms. */
function RouteLine({ points }: { points: LngLat[] }) {
  const map = useMap()
  const projected = points.map((p) => map.project(p))
  if (projected.some(([x]) => Number.isNaN(x))) return null
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 size-full overflow-visible"
    >
      <polyline
        points={projected.map(([x, y]) => `${x},${y}`).join(' ')}
        fill="none"
        strokeWidth="2.5"
        strokeDasharray="6 5"
        strokeLinecap="round"
        className="stroke-primary"
      />
    </svg>
  )
}

export { OrderTracker }
