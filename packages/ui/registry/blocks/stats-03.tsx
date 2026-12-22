'use client'

import { PauseIcon, PlayIcon } from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { DottedMap, type DottedMapMarker } from '@/components/ui/dotted-map'
import { NumberTicker } from '@/components/ui/number-ticker'
import { Odometer } from '@/components/ui/odometer'
import { useInView } from '@/hooks/use-in-view'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { cn } from '@/lib/utils'

export interface Stats03Stat {
  value: number
  /** Text before the number, like `$`. */
  prefix?: string
  /** Text after the number, like `%` or `ms`. */
  suffix?: string
  /** Digits after the decimal point. Default 0. */
  decimals?: number
  label: string
}

export interface Stats03Live {
  /** Where the count starts. */
  value: number
  label: string
  /** The most the count grows by on each tick. Default 40. */
  step?: number
}

export interface Stats03Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** The small line above the heading. `null` hides it. */
  eyebrow?: React.ReactNode
  title?: React.ReactNode
  description?: React.ReactNode
  /** The counter that keeps climbing while it is on screen. `null` hides it. */
  live?: Stats03Live | null
  /** The figures beside the live counter. */
  stats?: Stats03Stat[]
  /** Pulsing points on the map. A `label` becomes the point's tooltip. */
  markers?: DottedMapMarker[]
  /** The badge next to the live counter. */
  liveText?: string
  pauseLabel?: string
  resumeLabel?: string
}

const defaultMarkers: DottedMapMarker[] = [
  { lat: 37.77, lng: -122.42, label: 'San Francisco' },
  { lat: 40.71, lng: -74.0, label: 'New York' },
  { lat: -23.55, lng: -46.63, label: 'São Paulo' },
  { lat: 51.51, lng: -0.13, label: 'London' },
  { lat: 50.11, lng: 8.68, label: 'Frankfurt' },
  { lat: 6.52, lng: 3.38, label: 'Lagos' },
  { lat: 19.08, lng: 72.88, label: 'Mumbai' },
  { lat: 1.35, lng: 103.82, label: 'Singapore' },
  { lat: 35.68, lng: 139.69, label: 'Tokyo' },
  { lat: -33.87, lng: 151.21, label: 'Sydney' },
]

const defaultStats: Stats03Stat[] = [
  { value: 34, label: 'Regions' },
  { value: 120, suffix: '+', label: 'Countries served' },
  { value: 99.99, suffix: '%', decimals: 2, label: 'Uptime this year' },
]

/**
 * A stats band on frosted glass over a dotted world map with pulsing locations. The first figure
 * is live: it keeps climbing while the block is on screen, rolling its digits, and a button
 * pauses it. With reduced motion it starts paused and the pulses stand still.
 */
function Stats03({
  eyebrow = 'Global network',
  title = 'Running close to every one of your users',
  description = 'Requests are served from the nearest region, so pages load fast wherever people are.',
  live = { value: 1_284_903, label: 'Requests served today' },
  stats = defaultStats,
  markers = defaultMarkers,
  liveText = 'Live',
  pauseLabel = 'Pause the live count',
  resumeLabel = 'Resume the live count',
  className,
  ...props
}: Stats03Props) {
  const headingId = React.useId()
  const bandRef = React.useRef<HTMLDivElement>(null)
  const inView = useInView(bandRef, { once: false })
  const reduced = useReducedMotion()
  // Until the reader picks, reduced motion decides.
  const [paused, setPaused] = React.useState<boolean | null>(null)
  const stopped = paused ?? reduced
  const [count, setCount] = React.useState(live?.value ?? 0)
  const step = live?.step ?? 40
  // An odd count leaves the last figure alone on its row when narrow: it takes the whole row.
  const lone = stats.length % 2 === 1

  React.useEffect(() => {
    if (!live || stopped || !inView) return
    const id = setInterval(() => setCount((c) => c + 1 + Math.floor(Math.random() * step)), 1600)
    return () => clearInterval(id)
  }, [live, stopped, inView, step])

  return (
    <section
      data-slot="block-stats-03"
      aria-labelledby={headingId}
      className={cn('@container relative w-full overflow-hidden', className)}
      {...props}
    >
      <div className="mx-auto max-w-6xl px-6 py-16 @3xl:py-24">
        <div className="mx-auto max-w-2xl text-center">
          {eyebrow && <p className="mb-3 text-eyebrow text-primary uppercase">{eyebrow}</p>}
          <h2 id={headingId} className="text-balance text-title">
            {title}
          </h2>
          {description && (
            <p className="mt-4 text-pretty text-lead text-muted-foreground">{description}</p>
          )}
        </div>

        {/* Decoration: the band below carries the facts, so screen readers skip the map. */}
        <DottedMap
          aria-hidden
          markers={markers.map((m) => ({ color: 'var(--primary)', ...m }))}
          className="mx-auto mt-10 max-w-5xl text-muted-foreground [mask-image:radial-gradient(ellipse_at_center,black_55%,transparent_85%)]"
        />

        <div
          ref={bandRef}
          className="relative mx-auto -mt-8 grid max-w-5xl grid-cols-2 gap-px overflow-hidden rounded-2xl border bg-border shadow-lg @3xl:-mt-24 @3xl:grid-cols-4"
        >
          {live && (
            <div className="col-span-2 flex flex-col gap-2 bg-background/80 p-5 backdrop-blur-md @3xl:col-span-1 @3xl:p-6">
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
                value={count}
                className="font-semibold text-3xl tracking-tight @5xl:text-4xl"
              />
              <p className="text-muted-foreground text-sm">{live.label}</p>
            </div>
          )}
          {stats.map((stat, i) => (
            <div
              key={stat.label}
              className={cn(
                'flex flex-col justify-end gap-2 bg-background/80 p-5 backdrop-blur-md @3xl:p-6',
                lone && i === stats.length - 1 && 'col-span-2 @3xl:col-span-1',
              )}
            >
              <p className="whitespace-nowrap font-semibold text-3xl tabular-nums tracking-tight @5xl:text-4xl">
                {stat.prefix && <span className="text-muted-foreground">{stat.prefix}</span>}
                <NumberTicker value={stat.value} decimals={stat.decimals ?? 0} delay={i * 120} />
                {stat.suffix && <span className="text-muted-foreground">{stat.suffix}</span>}
              </p>
              <p className="text-muted-foreground text-sm">{stat.label}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

export { Stats03 }
