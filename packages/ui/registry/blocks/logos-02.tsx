'use client'

import * as React from 'react'
import { useInView } from '@/hooks/use-in-view'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { cn } from '@/lib/utils'

export interface LogoWallItem {
  /** The company name, read out and shown as the wordmark. */
  name: string
  /** One or two letters in a badge before the name, for a lettermark logo. */
  mark?: string
  /** Classes for the wordmark, to give each logo its own type: `font-serif italic`, `font-mono`. */
  className?: string
}

export interface Logos02Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** The caption above the wall. */
  title?: React.ReactNode
  /** More logos than cells (eight) makes the cells swap; eight or fewer stand still. */
  logos?: LogoWallItem[]
}

const defaultLogos: LogoWallItem[] = [
  { name: 'Northwind', mark: 'N', className: 'font-semibold tracking-tight' },
  { name: 'lumen', className: 'font-serif text-2xl italic' },
  { name: 'HEXA', mark: 'Hx', className: 'font-black tracking-[0.2em]' },
  { name: 'orbital', className: 'font-mono font-medium' },
  { name: 'Fieldwork', mark: 'F', className: 'font-medium' },
  { name: 'Quill&Co', className: 'font-serif font-semibold' },
  { name: 'VERTEX', className: 'font-bold tracking-wide' },
  { name: 'Atomica', mark: 'A', className: 'font-light text-2xl tracking-tight' },
  { name: 'Pebble', className: 'font-extrabold lowercase tracking-tighter' },
  { name: 'Brightline', mark: 'B', className: 'font-semibold italic' },
  { name: 'kinetic', className: 'font-mono font-bold' },
  { name: 'Monarch', className: 'font-serif uppercase tracking-[0.15em]' },
  { name: 'Tandem', mark: 'Td', className: 'font-medium tracking-tight' },
  { name: 'Halcyon', className: 'font-light italic tracking-wide' },
  { name: 'GRID/IO', className: 'font-mono font-semibold' },
  { name: 'Solace', mark: 'S', className: 'font-bold' },
]

const CELLS = 8
/** The order the cells swap in, a stride of three, so neighbours never change one after another. */
const order = [0, 3, 6, 1, 4, 7, 2, 5]

interface WallState {
  /** The logo index each cell shows. */
  shown: number[]
  /** The logo each cell showed before, fading out over the new one. */
  previous: (number | undefined)[]
  /** How many swaps so far, to pick the next cell. */
  step: number
  /** Where to look for the next logo not on the wall. */
  next: number
}

const startWall = (cells: number): WallState => ({
  shown: Array.from({ length: cells }, (_, i) => i),
  previous: [],
  step: 0,
  next: cells,
})

/** Swaps one cell, in `order`, to the next logo in line that is not on the wall yet. */
function swapNext({ shown, previous, step, next }: WallState, total: number): WallState {
  const cell = order[step % order.length] ?? 0
  while (shown.includes(next % total)) next++
  return {
    shown: shown.map((index, i) => (i === cell ? next % total : index)),
    previous: Object.assign([...previous], { [cell]: shown[cell] }),
    step: step + 1,
    next: next + 1,
  }
}

/** One logo, its lettermark badge and its wordmark. */
function Logo({ logo }: { logo: LogoWallItem }) {
  return (
    <span className="flex items-center gap-2 whitespace-nowrap">
      {logo.mark && (
        <span className="flex size-7 items-center justify-center rounded-md bg-current/10 font-bold text-xs tracking-tight">
          {logo.mark}
        </span>
      )}
      <span className={cn('text-xl leading-none', logo.className)}>{logo.name}</span>
    </span>
  )
}

/**
 * A wall of customer logos in a hairline grid. Every so often one cell crossfades to a logo
 * that is not on the wall yet, in a scattered order, never all at once. The grid lines glow
 * near the pointer. The swapping pauses off screen and stops with reduced motion. Screen
 * readers get the full list once, without the churn.
 */
function Logos02({
  title = 'Trusted by 4,000+ teams',
  logos = defaultLogos,
  className,
  ...props
}: Logos02Props) {
  const headingId = React.useId()
  const wall = React.useRef<HTMLDivElement>(null)
  const inView = useInView(wall, { once: false })
  const reduced = useReducedMotion()
  const cells = Math.min(CELLS, logos.length)
  const swaps = logos.length > CELLS && inView && !reduced
  const [wallState, setWallState] = React.useState(() => startWall(cells))

  React.useEffect(() => {
    if (!swaps) return
    const timer = setInterval(() => setWallState((now) => swapNext(now, logos.length)), 1400)
    return () => clearInterval(timer)
  }, [swaps, logos.length])

  return (
    <section
      data-slot="block-logos-02"
      aria-labelledby={headingId}
      className={cn('@container relative w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-6xl px-6 py-12 @3xl:py-16">
        <h2 id={headingId} className="text-balance text-center text-caption text-muted-foreground">
          {title}
        </h2>
        <ul className="sr-only">
          {logos.map((logo) => (
            <li key={logo.name}>{logo.name}</li>
          ))}
        </ul>
        {/* The lines are the wall's own color showing through one pixel gaps between the
            cells, so a gradient under the cells lights up only the lines. */}
        <div
          ref={wall}
          aria-hidden
          data-slot="logos-02-wall"
          className="group/wall relative mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-xl bg-border p-px @3xl:mt-10 @3xl:grid-cols-4"
          onPointerMove={(e) => {
            const box = e.currentTarget.getBoundingClientRect()
            e.currentTarget.style.setProperty('--wall-x', `${e.clientX - box.left}px`)
            e.currentTarget.style.setProperty('--wall-y', `${e.clientY - box.top}px`)
          }}
        >
          <span className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-(--duration-slow,300ms) [background:radial-gradient(220px_circle_at_var(--wall-x,50%)_var(--wall-y,50%),var(--primary),transparent_70%)] group-hover/wall:opacity-100" />
          {wallState.shown.map((index, cell) => {
            const logo = logos[index]
            const before = logos[wallState.previous[cell] ?? -1]
            if (!logo) return null
            return (
              <div
                // biome-ignore lint/suspicious/noArrayIndexKey: cells are fixed slots on the wall
                key={cell}
                className="relative grid h-24 place-items-center overflow-hidden bg-background text-muted-foreground transition-colors duration-(--duration-normal,200ms) hover:text-foreground @3xl:h-28"
              >
                {/* Both logos share one grid area. Keyed by name, the old one keeps its node and
                    fades out, while the new one starts from below. */}
                {[before !== logo && before, logo].map(
                  (item) =>
                    item && (
                      <span
                        key={item.name}
                        className={cn(
                          'col-start-1 row-start-1 transition-[opacity,translate,filter] duration-500 ease-out motion-reduce:transition-none',
                          item === logo
                            ? 'starting:translate-y-3 starting:opacity-0 starting:blur-sm'
                            : '-translate-y-3 opacity-0 blur-sm',
                        )}
                      >
                        <Logo logo={item} />
                      </span>
                    ),
                )}
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}

export { Logos02 }
