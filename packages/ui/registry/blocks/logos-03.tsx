'use client'

import * as React from 'react'
import { NumberTicker } from '@/components/ui/number-ticker'
import { Orbit, OrbitItem } from '@/components/ui/orbit'
import { cn } from '@/lib/utils'

export interface OrbitLogo {
  /** The company name, read out and shown when the pointer rests on the badge. */
  name: string
  /** One or two letters on the badge. Default the first letter of the name. */
  mark?: string
  /** Classes for the letters, to give each badge its own type: `font-serif italic`, `font-mono`. */
  className?: string
}

export interface Logos03Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  title?: React.ReactNode
  description?: React.ReactNode
  /** The figure in the middle of the rings. It counts up when it scrolls into view. */
  stat?: { value: number; suffix?: string; label: React.ReactNode }
  /** About two in five ride the inner ring, the rest the outer one. */
  logos?: OrbitLogo[]
}

const defaultLogos: OrbitLogo[] = [
  { name: 'Northwind', className: 'font-semibold' },
  { name: 'Lumen', className: 'font-serif italic' },
  { name: 'HEXA', mark: 'Hx', className: 'font-black' },
  { name: 'orbital', mark: 'o', className: 'font-mono' },
  { name: 'Fieldwork', className: 'font-medium' },
  { name: 'Quill&Co', mark: 'Q&', className: 'font-serif font-semibold' },
  { name: 'Vertex', mark: 'V', className: 'font-bold' },
  { name: 'Atomica', className: 'font-light' },
  { name: 'Pebble', mark: 'p', className: 'font-extrabold' },
  { name: 'Tandem', mark: 'Td', className: 'font-medium' },
]

/** One round lettermark badge on a ring. */
function Badge({ logo }: { logo: OrbitLogo }) {
  return (
    <OrbitItem>
      <span
        title={logo.name}
        className="flex size-11 items-center justify-center rounded-full border bg-background text-foreground/80 text-sm shadow-sm transition-[scale,color] duration-(--duration-normal,200ms) hover:scale-110 hover:text-foreground"
      >
        <span className={cn('leading-none tracking-tight', logo.className)}>
          {logo.mark ?? logo.name.charAt(0)}
        </span>
      </span>
    </OrbitItem>
  )
}

/**
 * Customer lettermarks circling one big figure on two rings that turn opposite ways. The
 * figure counts up as it scrolls in, the rings stop while the pointer rests on a badge, and
 * everything stands still with reduced motion. Screen readers get the names as a plain list,
 * not the rings.
 */
function Logos03({
  title = 'The default for teams that ship every day',
  description = 'From two-person studios to public companies, teams move their work here and stay.',
  stat = { value: 4000, suffix: '+', label: 'teams on board' },
  logos = defaultLogos,
  className,
  ...props
}: Logos03Props) {
  const headingId = React.useId()
  const split = Math.ceil(logos.length * 0.4)
  return (
    <section
      data-slot="block-logos-03"
      aria-labelledby={headingId}
      className={cn('@container relative w-full', className)}
      {...props}
    >
      <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 overflow-hidden px-6 py-12 @3xl:grid-cols-2 @3xl:py-16">
        <div className="text-center @3xl:text-left">
          <h2 id={headingId} className="text-balance font-semibold text-3xl tracking-tight">
            {title}
          </h2>
          {description && (
            <p className="mt-4 text-pretty text-muted-foreground @3xl:max-w-md">{description}</p>
          )}
          <ul className="sr-only">
            {logos.map((logo) => (
              <li key={logo.name}>{logo.name}</li>
            ))}
          </ul>
        </div>
        {/* A fixed stage, scaled down on narrow containers so both rings keep their shape. Flex
            centering keeps it centered even while its box is wider than the column. */}
        <div className="flex min-w-0 justify-center">
          <div className="relative size-88 shrink-0 @max-md:scale-[0.85]">
            <div
              aria-hidden
              className="absolute inset-0 m-auto size-40 rounded-full bg-primary/15 blur-3xl"
            />
            <Orbit aria-hidden radius={96} duration={28} pauseOnHover>
              {logos.slice(0, split).map((logo) => (
                <Badge key={logo.name} logo={logo} />
              ))}
            </Orbit>
            <Orbit aria-hidden radius={150} duration={44} reverse pauseOnHover>
              {logos.slice(split).map((logo) => (
                <Badge key={logo.name} logo={logo} />
              ))}
            </Orbit>
            <div className="absolute inset-0 m-auto flex size-36 flex-col items-center justify-center text-center">
              <span className="font-semibold text-4xl tracking-tight">
                <NumberTicker value={stat.value} />
                {stat.suffix}
              </span>
              <span className="mt-1 text-muted-foreground text-sm">{stat.label}</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export { Logos03 }
