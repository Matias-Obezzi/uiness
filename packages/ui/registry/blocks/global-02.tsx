'use client'

import { PauseIcon, PlayIcon } from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { Globe, type GlobeArc, type GlobeMarker } from '@/components/ui/globe'
import { Odometer } from '@/components/ui/odometer'
import { useInView } from '@/hooks/use-in-view'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { cn } from '@/lib/utils'

export interface GlobalPlace {
  name: string
  lat: number
  lng: number
}

export interface GlobalActivity {
  /** What happened, like `Order shipped`. */
  text: string
  from: GlobalPlace
  to: GlobalPlace
}

export interface Global02Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** An optional small line above the heading. Off unless you pass one. */
  eyebrow?: React.ReactNode
  title?: React.ReactNode
  description?: React.ReactNode
  /** Events the feed plays in turn, starting over after the last one. */
  activity?: GlobalActivity[]
  /** Where the counter starts. It goes up by one with every event. */
  total?: number
  totalLabel?: string
  /** Milliseconds between events. Default 2400. */
  interval?: number
  /** Accessible name of the feed. */
  feedLabel?: string
  /** Read by screen readers for the globe. */
  globeLabel?: string
  liveText?: string
  pauseLabel?: string
  resumeLabel?: string
}

const place = (name: string, lat: number, lng: number): GlobalPlace => ({ name, lat, lng })

const lisbon = place('Lisbon', 38.7, -9.1)
const frankfurt = place('Frankfurt', 50.1, 8.7)
const newYork = place('New York', 40.7, -74)
const saoPaulo = place('São Paulo', -23.5, -46.6)
const lagos = place('Lagos', 6.5, 3.4)
const mumbai = place('Mumbai', 19.1, 72.9)
const singapore = place('Singapore', 1.35, 103.8)
const tokyo = place('Tokyo', 35.7, 139.7)
const sydney = place('Sydney', -33.9, 151.2)
const mexico = place('Mexico City', 19.4, -99.1)

const defaultActivity: GlobalActivity[] = [
  { text: 'Order shipped', from: frankfurt, to: lisbon },
  { text: 'Payment cleared', from: newYork, to: saoPaulo },
  { text: 'Order shipped', from: frankfurt, to: lagos },
  { text: 'New store opened', from: singapore, to: mumbai },
  { text: 'Order delivered', from: tokyo, to: sydney },
  { text: 'Payment cleared', from: newYork, to: mexico },
  { text: 'Order shipped', from: singapore, to: tokyo },
  { text: 'Refund sent', from: frankfurt, to: newYork },
]

/** How many events the feed lists, and how many of them draw an arc. */
const SHOWN = 4
const ARCS = 3

/**
 * A live activity view: a large globe rising from the bottom edge draws an arc for each of the
 * latest events, while a feed beside it lists them as they arrive and a counter rolls up. It
 * runs only while on screen; a button pauses it, and with reduced motion it starts paused.
 */
function Global02({
  eyebrow,
  title = 'Every second, somewhere in the world',
  description = 'Orders, payments and deliveries move across 120 countries. This is the last few seconds of it.',
  activity = defaultActivity,
  total = 48_210,
  totalLabel = 'Orders moved today',
  interval = 2400,
  feedLabel = 'Latest activity',
  globeLabel = 'A globe drawing a line for each of the latest orders',
  liveText = 'Live',
  pauseLabel = 'Pause the live feed',
  resumeLabel = 'Resume the live feed',
  className,
  ...props
}: Global02Props) {
  const headingId = React.useId()
  const ref = React.useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { once: false })
  const reduced = useReducedMotion()
  // Until the reader picks, reduced motion decides.
  const [paused, setPaused] = React.useState<boolean | null>(null)
  const stopped = paused ?? reduced
  // Events played so far; the feed starts full.
  const [played, setPlayed] = React.useState(SHOWN)
  const count = activity.length

  React.useEffect(() => {
    if (stopped || !inView || count === 0) return
    const id = setInterval(() => setPlayed((n) => n + 1), interval)
    return () => clearInterval(id)
  }, [stopped, inView, count, interval])

  // Newest first. Each event keeps its sequence number as key, so only the new row animates.
  const feed = React.useMemo(() => {
    const rows: { seq: number; event: GlobalActivity }[] = []
    for (let seq = played - 1; seq >= Math.max(0, played - SHOWN) && count > 0; seq--) {
      rows.push({ seq, event: activity[seq % count] as GlobalActivity })
    }
    return rows
  }, [played, activity, count])

  const { arcs, markers } = React.useMemo(() => {
    const latest = feed.slice(0, ARCS)
    return {
      arcs: latest.map<GlobeArc>(({ event }) => ({
        from: [event.from.lat, event.from.lng],
        to: [event.to.lat, event.to.lng],
      })),
      markers: latest.flatMap<GlobeMarker>(({ event }, i) => [
        { lat: event.from.lat, lng: event.from.lng, size: 2.5 },
        // Only the newest arrival gets its name drawn, so the globe stays readable.
        { lat: event.to.lat, lng: event.to.lng, label: i === 0 ? event.to.name : undefined },
      ]),
    }
  }, [feed])

  return (
    <section
      data-slot="block-global-02"
      aria-labelledby={headingId}
      className={cn('@container relative w-full overflow-hidden', className)}
      {...props}
    >
      <div className="mx-auto max-w-2xl px-6 pt-16 text-center @3xl:pt-24">
        {eyebrow && <p className="mb-3 text-eyebrow text-primary uppercase">{eyebrow}</p>}
        <h2 id={headingId} className="text-balance text-title">
          {title}
        </h2>
        {description && (
          <p className="mt-4 text-pretty text-lead text-muted-foreground">{description}</p>
        )}
      </div>

      <div ref={ref} className="relative mx-auto max-w-6xl px-6 pb-16 @3xl:pb-0">
        {/* The globe's lower part is cut off and faded, so it reads as a horizon. */}
        <div className="relative mx-auto mt-8 aspect-[6/5] w-full max-w-3xl overflow-hidden [mask-image:linear-gradient(to_bottom,black_55%,transparent)] @3xl:mt-4 @3xl:aspect-[4/3]">
          <div
            aria-hidden
            className="absolute inset-x-[20%] top-[16%] aspect-square rounded-full bg-primary/10 blur-2xl"
          />
          <Globe
            markers={markers}
            arcs={arcs}
            initialRotation={[0.6, 0.25]}
            aria-label={globeLabel}
            className="absolute inset-x-0 top-0 text-primary"
          />
        </div>

        <div className="relative z-10 -mt-[14%] grid gap-4 @3xl:absolute @3xl:inset-x-6 @3xl:bottom-10 @3xl:mt-0 @3xl:grid-cols-[minmax(0,20rem)_1fr_minmax(0,16rem)] @3xl:items-end">
          <ol
            aria-label={feedLabel}
            className="flex flex-col gap-2 rounded-2xl border bg-background/75 p-3 shadow-lg backdrop-blur-md"
          >
            {feed.map(({ seq, event }, i) => (
              <li
                key={seq}
                className={cn(
                  'flex items-center gap-3 rounded-xl px-2 py-1.5 transition-opacity',
                  i === 0 &&
                    played > SHOWN &&
                    'animate-in fade-in-0 slide-in-from-top-2 duration-(--duration-slow,300ms) motion-reduce:animate-none',
                  i > 0 && 'opacity-70',
                )}
              >
                <span
                  aria-hidden
                  className={cn(
                    'size-2 shrink-0 rounded-full',
                    i === 0 ? 'bg-primary' : 'bg-muted-foreground/50',
                  )}
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium text-sm">{event.text}</span>
                  <span className="block truncate text-muted-foreground text-xs">
                    {event.from.name} → {event.to.name}
                  </span>
                </span>
              </li>
            ))}
          </ol>

          <div className="flex flex-col gap-2 rounded-2xl border bg-background/75 p-4 shadow-lg backdrop-blur-md @3xl:col-start-3">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-medium text-primary text-xs uppercase">
                <span className="relative flex size-2">
                  {!stopped && (
                    <span className="absolute inset-0 animate-ping rounded-full bg-primary opacity-60 motion-reduce:hidden" />
                  )}
                  <span className="relative size-2 rounded-full bg-primary" />
                </span>
                {liveText}
              </span>
              <Button
                variant="ghost"
                size="icon"
                className="-my-2 -mr-2 size-8"
                aria-label={stopped ? resumeLabel : pauseLabel}
                onClick={() => setPaused(!stopped)}
              >
                {stopped ? <PlayIcon /> : <PauseIcon />}
              </Button>
            </div>
            <Odometer
              value={total + played - SHOWN}
              className="font-semibold text-3xl tracking-tight"
            />
            <p className="text-muted-foreground text-sm">{totalLabel}</p>
          </div>
        </div>
      </div>
    </section>
  )
}

export { Global02 }
