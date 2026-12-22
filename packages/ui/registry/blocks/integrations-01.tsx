'use client'

import * as React from 'react'
import { ChipGroup, ChipGroupItem } from '@/components/ui/chip-group'
import { Orbit, OrbitItem } from '@/components/ui/orbit'
import { SearchField } from '@/components/ui/search-field'
import { cn } from '@/lib/utils'

export interface Integration {
  name: string
  /** One line on what it does together with the product. */
  description: string
  category: string
  /** Letters on the logo. Defaults to the first letter of the name. */
  letter?: string
  /** Any CSS color for the logo. Defaults to the chart colors in turn. */
  color?: string
}

export interface IntegrationsLabels {
  /** Name of the ring of logos. */
  orbit: string
  /** Under the rings while no logo is pointed at or focused. */
  hint: string
  search: string
  categories: string
  all: string
  /** Read by screen readers as the grid changes. */
  results: (count: number) => string
  /** `{query}` is replaced with the search. */
  empty: string
}

export interface Integrations01Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** The small line above the heading. `null` hides it. */
  eyebrow?: React.ReactNode | null
  title?: React.ReactNode
  description?: React.ReactNode | null
  /** The product in the middle of the rings. */
  product?: { name: string; letter?: string }
  /** Every integration, in the grid. The first four circle on the inner ring, the next six on the outer one. */
  integrations?: Integration[]
  labels?: Partial<IntegrationsLabels>
}

const defaultIntegrations: Integration[] = [
  { name: 'Relay', category: 'Communication', description: 'Post updates to any channel.' },
  { name: 'Forge', category: 'Developer tools', description: 'Link commits and pull requests.' },
  { name: 'Tally', category: 'Analytics', description: 'Send every event to your dashboards.' },
  { name: 'Ledgerly', category: 'Payments', description: 'Turn invoices into paid tasks.' },
  { name: 'Pigeon', category: 'Communication', description: 'Reply to threads from your inbox.' },
  { name: 'Vaultbox', category: 'Storage', description: 'Attach files without uploading twice.' },
  { name: 'Tracebit', category: 'Developer tools', description: 'Open issues from new errors.' },
  { name: 'Northstar', category: 'CRM', description: 'Keep deals and accounts in sync.' },
  { name: 'Quill', category: 'Docs', description: 'Embed live docs in any task.' },
  { name: 'Metric', category: 'Analytics', description: 'Chart progress next to the work.' },
  { name: 'Coinly', category: 'Payments', description: 'Collect payments on delivery.' },
  { name: 'Driftwood', category: 'Storage', description: 'Back up projects every night.' },
  { name: 'Beacon', category: 'CRM', description: 'Log calls and emails automatically.' },
  { name: 'Hive', category: 'Docs', description: 'Turn meeting notes into tasks.' },
]

const defaultLabels: IntegrationsLabels = {
  orbit: 'Featured integrations',
  hint: 'Point at a logo to see what it does.',
  search: 'Search integrations…',
  categories: 'Categories',
  all: 'All',
  results: (count) => `${count} ${count === 1 ? 'integration' : 'integrations'}`,
  empty: 'Nothing matches “{query}”.',
}

const palette = [
  'var(--chart-1)',
  'var(--chart-2)',
  'var(--chart-3)',
  'var(--chart-4)',
  'var(--chart-5)',
]

/**
 * A "works with your stack" section: the product sits in the middle with integration logos
 * circling it on two rings, light running from each logo into the hub. Pointing at or focusing
 * a logo stops the rings and says what it does; pressing it finds it in the searchable grid
 * below. With reduced motion the rings stand still.
 */
function Integrations01({
  eyebrow = 'Integrations',
  title = 'Works with your stack',
  description = 'Connect the tools your team already uses. Two clicks, no code, and everything stays in sync.',
  product = { name: 'Lumen' },
  integrations = defaultIntegrations,
  labels: labelsProp,
  className,
  ...props
}: Integrations01Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const headingId = React.useId()
  const [active, setActive] = React.useState<Integration | null>(null)
  const [query, setQuery] = React.useState('')
  const [category, setCategory] = React.useState('')
  const grid = React.useRef<HTMLDivElement>(null)

  const colored = integrations.map((item, i) => ({
    ...item,
    color: item.color ?? palette[i % palette.length],
  }))
  const categories = [...new Set(integrations.map((item) => item.category))]
  const q = query.trim().toLowerCase()
  const shown = colored.filter(
    (item) =>
      (!category || item.category === category) &&
      (!q || `${item.name} ${item.description} ${item.category}`.toLowerCase().includes(q)),
  )

  const ring = {
    active,
    onActive: setActive,
    onPick: (item: Integration) => {
      setQuery(item.name)
      setCategory('')
      grid.current?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' })
    },
  }

  return (
    <section
      data-slot="block-integrations-01"
      aria-labelledby={headingId}
      className={cn('@container w-full overflow-hidden', className)}
      {...props}
    >
      <div className="mx-auto max-w-6xl px-4 py-16 @md:px-6 @3xl:py-24">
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

        {/* biome-ignore lint/a11y/useSemanticElements: a fieldset would bring a border and a legend to undo */}
        <div
          role="group"
          aria-label={labels.orbit}
          data-slot="integrations-orbit"
          data-paused={active ? '' : undefined}
          className="group/stage relative mx-auto mt-12 h-[calc(var(--ring-out)*2_+_3.5rem)] [--ring-in:76px] [--ring-out:128px] @lg:[--ring-in:116px] @lg:[--ring-out:196px]"
        >
          <Ring
            items={colored.slice(4, 10)}
            radius="var(--ring-out)"
            duration={70}
            reverse
            {...ring}
          />
          <Ring items={colored.slice(0, 4)} radius="var(--ring-in)" duration={45} {...ring} />
          <div
            role="img"
            aria-label={product.name}
            className="absolute inset-0 m-auto flex size-16 items-center justify-center rounded-2xl bg-primary font-bold text-2xl text-primary-foreground shadow-[0_0_60px_-8px_var(--primary)] @lg:size-20 @lg:rounded-3xl @lg:text-3xl"
          >
            <span aria-hidden>{product.letter ?? product.name.charAt(0)}</span>
          </div>
        </div>

        <p aria-hidden className="mx-auto mt-4 min-h-12 max-w-sm text-center text-sm">
          {active ? (
            <>
              <span className="block font-medium">{active.name}</span>
              <span className="text-muted-foreground">{active.description}</span>
            </>
          ) : (
            <span className="text-muted-foreground">{labels.hint}</span>
          )}
        </p>

        <div ref={grid} className="mt-12 scroll-mt-6">
          <div className="flex flex-col gap-4 @3xl:flex-row @3xl:items-center @3xl:justify-between">
            <ChipGroup
              type="single"
              size="sm"
              aria-label={labels.categories}
              value={category || 'all'}
              // Turning the picked chip off goes back to all of them.
              onValueChange={(value) => setCategory(value === 'all' ? '' : value)}
            >
              <ChipGroupItem value="all">{labels.all}</ChipGroupItem>
              {categories.map((name) => (
                <ChipGroupItem key={name} value={name}>
                  {name}
                </ChipGroupItem>
              ))}
            </ChipGroup>
            <SearchField
              aria-label={labels.search}
              placeholder={labels.search}
              value={query}
              onValueChange={setQuery}
              className="@3xl:w-64"
            />
          </div>

          <p aria-live="polite" className="sr-only">
            {labels.results(shown.length)}
          </p>
          {shown.length > 0 ? (
            <ul className="mt-6 grid gap-3 @md:grid-cols-2 @4xl:grid-cols-3">
              {shown.map((item) => (
                <li
                  key={item.name}
                  className="flex items-start gap-3 rounded-2xl border bg-card p-4 text-card-foreground transition-colors duration-(--duration-fast,150ms) hover:bg-muted/40 motion-reduce:transition-none"
                >
                  <Lettermark item={item} className="size-10 shrink-0 text-base" />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-baseline gap-x-2">
                      <h3 className="font-medium">{item.name}</h3>
                      <span className="text-caption text-muted-foreground">{item.category}</span>
                    </div>
                    <p className="mt-0.5 text-muted-foreground text-sm">{item.description}</p>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-6 rounded-2xl border border-dashed p-8 text-center text-muted-foreground text-sm">
              {labels.empty.replace('{query}', query.trim())}
            </p>
          )}
        </div>
      </div>
    </section>
  )
}

/**
 * One ring: the logos on an `Orbit`, and behind them the spokes that carry light into the hub.
 * A beam measured between two elements cannot follow a moving logo, so the spokes are drawn
 * once and the whole layer turns at the orbit's pace, in step with the logos.
 */
function Ring({
  items,
  radius,
  duration,
  reverse = false,
  active,
  onActive,
  onPick,
}: {
  items: Integration[]
  radius: string
  duration: number
  reverse?: boolean
  active: Integration | null
  onActive: (item: Integration | null) => void
  onPick: (item: Integration) => void
}) {
  // The orbit takes a radius in pixels; these CSS sizes win over it so the rings follow the container.
  const id = React.useId()
  const size = { '--orbit-size': `calc(${radius} * 2)`, '--orbit-radius': radius }
  const paused = 'group-data-paused/stage:[animation-play-state:paused]'
  const angle = (i: number) => (360 / items.length) * i + (reverse ? 45 : 0)
  return (
    <>
      <svg
        aria-hidden
        viewBox="-100 -100 200 200"
        className={cn(
          'pointer-events-none absolute inset-0 m-auto size-(--orbit-size) overflow-visible text-primary',
          'animate-[spin_var(--ring-duration)_linear_infinite] motion-reduce:animate-none',
          paused,
        )}
        style={
          {
            ...size,
            '--ring-duration': `${duration}s`,
            animationDirection: reverse ? 'reverse' : undefined,
          } as React.CSSProperties
        }
      >
        {items.map((item, i) => {
          const a = (angle(i) * Math.PI) / 180
          const x = (100 * Math.cos(a)).toFixed(2)
          const y = (100 * Math.sin(a)).toFixed(2)
          return (
            <g key={item.name}>
              <line x1={x} y1={y} x2="0" y2="0" stroke="currentColor" strokeOpacity={0.15} />
              <line
                x1={x}
                y1={y}
                x2="0"
                y2="0"
                pathLength={1}
                stroke="currentColor"
                strokeWidth={1.5}
                strokeLinecap="round"
                strokeDasharray="0.25 1.25"
                className="animate-[animated-beam_3s_linear_var(--beam-delay)_infinite_both] drop-shadow-[0_0_4px_currentColor] motion-reduce:hidden"
                style={
                  {
                    '--beam-delay': `${(i * 0.7).toFixed(1)}s`,
                    '--beam-from': '0.25',
                    '--beam-to': '-1',
                  } as React.CSSProperties
                }
              />
            </g>
          )
        })}
      </svg>
      <Orbit duration={duration} reverse={reverse} style={size as React.CSSProperties}>
        {items.map((item, i) => {
          const on = active?.name === item.name
          return (
            <OrbitItem key={item.name} angle={angle(i)} className={paused}>
              <button
                type="button"
                aria-label={item.name}
                aria-describedby={`${id}-${i}`}
                data-active={on ? '' : undefined}
                onPointerEnter={() => onActive(item)}
                onPointerLeave={() => onActive(null)}
                onFocus={() => onActive(item)}
                onBlur={() => onActive(null)}
                onClick={() => onPick(item)}
                className="rounded-xl outline-none transition-transform duration-(--duration-fast,150ms) hover:scale-110 focus-visible:ring-[3px] focus-visible:ring-ring/50 data-active:scale-110 motion-reduce:transition-none"
              >
                <Lettermark item={item} className="size-11 text-lg shadow-md @lg:size-12" />
                <span id={`${id}-${i}`} className="sr-only">
                  {item.description}
                </span>
              </button>
            </OrbitItem>
          )
        })}
      </Orbit>
    </>
  )
}

/** A made-up logo: the integration's letters in its color, on a tint of it. */
function Lettermark({ item, className }: { item: Integration; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        'flex items-center justify-center rounded-xl border border-[color-mix(in_oklab,var(--logo)_35%,transparent)] bg-[color-mix(in_oklab,var(--logo)_14%,var(--background))] font-bold text-[color-mix(in_oklab,var(--logo)_70%,var(--foreground))]',
        className,
      )}
      style={{ '--logo': item.color } as React.CSSProperties}
    >
      {item.letter ?? item.name.charAt(0)}
    </span>
  )
}

export { Integrations01 }
