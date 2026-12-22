'use client'

import { ArrowRightIcon } from 'lucide-react'
import * as React from 'react'
import { AnimatedBeam } from '@/components/ui/animated-beam'
import { Button } from '@/components/ui/button'
import { useInView } from '@/hooks/use-in-view'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { cn } from '@/lib/utils'

export interface BeamIntegration {
  name: string
  /** One line on what flows between it and the product. */
  description: string
  /** The integration's page. */
  href: string
  /** Letters on the logo. Defaults to the first letter of the name. */
  letter?: string
  /** Any CSS color for the logo and its beam. Defaults to the chart colors in turn. */
  color?: string
}

export interface Integrations03Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** The small line above the heading. `null` hides it. */
  eyebrow?: React.ReactNode | null
  title?: React.ReactNode
  description?: React.ReactNode | null
  /** The product in the middle. */
  product?: { name: string; letter?: string }
  /** Where data comes from, down the left. Their beams run into the product. */
  sources?: BeamIntegration[]
  /** Where data goes, down the right. Their beams run out of the product. */
  destinations?: BeamIntegration[]
  /** Names of the two columns, read by screen readers. */
  labels?: { sources?: string; destinations?: string }
  /** The link under the diagram. `null` hides it. */
  action?: { label: string; href: string } | null
}

const defaultSources: BeamIntegration[] = [
  { name: 'Forge', description: 'Commits and pull requests come in.', href: '#' },
  { name: 'Northstar', description: 'Deals and accounts come in.', href: '#' },
  { name: 'Pigeon', description: 'Customer emails come in.', href: '#' },
  { name: 'Ledgerly', description: 'Paid invoices come in.', href: '#' },
]

const defaultDestinations: BeamIntegration[] = [
  { name: 'Relay', description: 'Updates go out to your channels.', href: '#' },
  { name: 'Tally', description: 'Every event goes to your dashboards.', href: '#' },
  { name: 'Vaultbox', description: 'Files are backed up every night.', href: '#' },
  { name: 'Quill', description: 'Notes land in your docs.', href: '#' },
]

const palette = [
  'var(--chart-1)',
  'var(--chart-2)',
  'var(--chart-3)',
  'var(--chart-4)',
  'var(--chart-5)',
]

// Milliseconds each logo is lit for while nobody points at one.
const TOUR = 2600

/**
 * Data in, data out: sources down the left, destinations down the right and the product in the
 * middle. Pointing at or focusing a logo draws a beam of light between it and the product and
 * says what flows along it. While nobody does, the beam tours the logos by itself. With reduced
 * motion the tour stays put and the beam is a still line.
 */
function Integrations03({
  eyebrow = 'Connections',
  title = 'Everything flows through one place',
  description = 'Bring in work from the tools that start it and send results to the tools that need them.',
  product = { name: 'Lumen' },
  sources = defaultSources,
  destinations = defaultDestinations,
  labels: labelsProp,
  action = { label: 'See all integrations', href: '#' },
  className,
  ...props
}: Integrations03Props) {
  const labels = { sources: 'Sources', destinations: 'Destinations', ...labelsProp }
  const headingId = React.useId()
  const stage = React.useRef<HTMLDivElement>(null)
  const hub = React.useRef<HTMLDivElement>(null)
  const inView = useInView(stage, { once: false })
  const reduced = useReducedMotion()
  const items = [...sources, ...destinations].map((item, i) => ({
    ...item,
    color: item.color ?? palette[i % palette.length],
    out: i >= sources.length,
  }))
  // One ref per logo, so the beam can measure whichever one is lit.
  const refs = React.useMemo(
    () => Array.from({ length: items.length }, () => React.createRef<HTMLAnchorElement>()),
    [items.length],
  )
  const [tour, setTour] = React.useState(0)
  const [pointed, setPointed] = React.useState<number | null>(null)
  const lit = pointed ?? tour % Math.max(1, items.length)
  const active = items[lit]

  React.useEffect(() => {
    if (!inView || reduced || pointed !== null || items.length < 2) return
    const timer = setInterval(() => setTour((n) => n + 1), TOUR)
    return () => clearInterval(timer)
  }, [inView, reduced, pointed, items.length])

  const column = (side: 'in' | 'out') => {
    const list = side === 'in' ? sources : destinations
    const offset = side === 'in' ? 0 : sources.length
    return (
      <ul
        aria-label={side === 'in' ? labels.sources : labels.destinations}
        className="flex flex-col justify-center gap-4 @lg:gap-6"
      >
        {list.map((_, j) => {
          const i = offset + j
          const item = items[i] as (typeof items)[number]
          return (
            <li key={item.name}>
              <a
                ref={refs[i]}
                href={item.href}
                aria-label={item.name}
                aria-describedby={`${headingId}-${i}`}
                data-active={lit === i ? '' : undefined}
                onPointerEnter={() => setPointed(i)}
                onPointerLeave={() => setPointed(null)}
                onFocus={() => setPointed(i)}
                onBlur={() => setPointed(null)}
                className="group/logo relative flex size-12 items-center justify-center rounded-2xl border border-[color-mix(in_oklab,var(--logo)_35%,transparent)] bg-[color-mix(in_oklab,var(--logo)_14%,var(--background))] font-bold text-[color-mix(in_oklab,var(--logo)_70%,var(--foreground))] text-lg outline-none transition-[scale,box-shadow] duration-(--duration-fast,150ms) focus-visible:ring-[3px] focus-visible:ring-ring/50 data-active:scale-110 data-active:shadow-[0_0_28px_-4px_var(--logo)] motion-reduce:transition-none @lg:size-14 @lg:text-xl"
                style={{ '--logo': item.color } as React.CSSProperties}
              >
                <span aria-hidden>{item.letter ?? item.name.charAt(0)}</span>
                <span id={`${headingId}-${i}`} className="sr-only">
                  {item.description}
                </span>
              </a>
            </li>
          )
        })}
      </ul>
    )
  }

  const litRef = refs[lit]
  // Logos above the middle bow their beam one way, logos below it the other.
  const half = (active?.out ? destinations.length : sources.length) / 2
  const row = active ? lit - (active.out ? sources.length : 0) : 0
  const curvature = (row + 0.5 - half) * (active?.out ? 18 : -18)

  return (
    <section
      data-slot="block-integrations-03"
      aria-labelledby={headingId}
      className={cn('@container w-full overflow-hidden', className)}
      {...props}
    >
      <div className="mx-auto max-w-5xl px-4 py-16 @md:px-6 @3xl:py-24">
        <div className="mx-auto max-w-2xl text-center">
          {eyebrow != null && (
            <p className="mb-3 text-eyebrow text-muted-foreground uppercase">{eyebrow}</p>
          )}
          <h2 id={headingId} className="text-balance text-title">
            {title}
          </h2>
          {description != null && (
            <p className="mt-4 text-pretty text-lead text-muted-foreground">{description}</p>
          )}
        </div>

        <div
          ref={stage}
          data-slot="integrations-beams"
          className="relative isolate mx-auto mt-12 grid max-w-3xl grid-cols-[auto_1fr_auto] items-center gap-4"
        >
          {active && litRef && (
            <AnimatedBeam
              // A new beam for every logo, so it measures the new end and starts its pulse afresh.
              key={lit}
              containerRef={stage}
              fromRef={active.out ? hub : litRef}
              toRef={active.out ? litRef : hub}
              curvature={curvature}
              duration={1.6}
              pulse={0.35}
              color={active.color}
              className="-z-10"
            />
          )}
          {column('in')}
          <div
            ref={hub}
            role="img"
            aria-label={product.name}
            className="mx-auto flex size-20 items-center justify-center rounded-3xl bg-primary font-bold text-3xl text-primary-foreground shadow-[0_0_60px_-8px_var(--primary)] @lg:size-24 @lg:text-4xl"
          >
            <span aria-hidden>{product.letter ?? product.name.charAt(0)}</span>
          </div>
          {column('out')}
        </div>

        <p aria-hidden className="mx-auto mt-8 min-h-12 max-w-sm text-center text-sm">
          {active && (
            <>
              <span className="block font-medium">{active.name}</span>
              <span className="text-muted-foreground">{active.description}</span>
            </>
          )}
        </p>

        {action != null && (
          <div className="mt-6 flex justify-center">
            <Button asChild variant="outline">
              <a href={action.href}>
                {action.label}
                <ArrowRightIcon aria-hidden />
              </a>
            </Button>
          </div>
        )}
      </div>
    </section>
  )
}

export { Integrations03 }
