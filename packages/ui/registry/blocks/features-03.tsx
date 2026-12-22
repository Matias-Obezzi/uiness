'use client'

import {
  BellIcon,
  FileTextIcon,
  GitPullRequestIcon,
  MessageSquareIcon,
  MoonIcon,
  RocketIcon,
  SearchIcon,
  SunIcon,
  UserPlusIcon,
} from 'lucide-react'
import * as React from 'react'
import { Kbd, useIsMac } from '@/components/ui/kbd'
import { SpotlightCard } from '@/components/ui/spotlight'
import { useInView } from '@/hooks/use-in-view'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { cn } from '@/lib/utils'

/** The built-in live demos a tile can show. */
export type FeatureDemo = 'search' | 'chart' | 'notifications' | 'theme' | 'map' | 'shortcut'

export interface DemoFeature {
  title: string
  description: React.ReactNode
  /** Which live demo fills the top of the tile. */
  demo: FeatureDemo
  /** `wide` takes two columns when there is room, `tall` two rows on the widest layout. */
  size?: 'wide' | 'tall'
}

export interface Features03Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** The small line above the heading. `null` hides it. */
  eyebrow?: React.ReactNode
  title?: React.ReactNode
  description?: React.ReactNode
  features?: DemoFeature[]
}

interface DemoProps {
  /** On screen with motion allowed: the demo runs. Off screen it holds where it was. */
  active: boolean
  /** Reduced motion: show the end state and never move. */
  still: boolean
}

/** A counter that climbs every `ms` while `active`, and holds while not. */
function useTick(active: boolean, ms: number) {
  const [tick, setTick] = React.useState(0)
  React.useEffect(() => {
    if (!active) return
    const timer = setInterval(() => setTick((t) => t + 1), ms)
    return () => clearInterval(timer)
  }, [active, ms])
  return tick
}

const query = 'invoices from march'
const results = ['Invoice #2041, Northwind', 'Invoice #2047, Hexa Labs', 'March billing summary']

/** A cursor types a query into a search box, and the matches slide in under it. */
function SearchDemo({ active, still }: DemoProps) {
  const tick = useTick(active, 110)
  // Type the query, then hold the results for a few seconds before starting over.
  const typed = still ? query.length : Math.min(tick % (query.length + 26), query.length)
  const done = typed === query.length
  return (
    <div className="flex h-full flex-col gap-2 p-4">
      <div className="flex h-9 items-center gap-2 rounded-md border bg-background px-3 text-sm shadow-xs">
        <SearchIcon className="size-4 shrink-0 text-muted-foreground" />
        <span className="truncate">{query.slice(0, typed)}</span>
        {!still && <span className="-ml-1.5 h-4 w-px animate-pulse bg-foreground" />}
      </div>
      <ul className="flex flex-col gap-1">
        {results.map((result, i) => (
          <li
            key={result}
            className={cn(
              'flex items-center gap-2 rounded-md px-2 py-1.5 text-muted-foreground text-xs transition-[opacity,translate] duration-300 ease-out motion-reduce:transition-none',
              i === 0 && 'bg-accent text-accent-foreground',
              !done && '-translate-y-1 opacity-0',
            )}
            style={{ transitionDelay: done ? `${i * 80}ms` : '0ms' }}
          >
            <FileTextIcon className="size-3.5 shrink-0" />
            {result}
          </li>
        ))}
      </ul>
    </div>
  )
}

const series = [
  { value: '$48.2k', points: [52, 48, 56, 44, 50, 34, 38, 22, 26, 12] },
  { value: '$51.9k', points: [60, 54, 50, 52, 40, 42, 30, 32, 18, 14] },
  { value: '$46.7k', points: [44, 50, 40, 46, 36, 40, 28, 34, 24, 18] },
]

const toPath = (points: number[]) =>
  points.map((y, i) => `${i === 0 ? 'M' : 'L'}${(i * 200) / (points.length - 1)} ${y}`).join(' ')

/** A revenue line that draws itself, holds, then redraws with the next period's figures. */
function ChartDemo({ active }: DemoProps) {
  const tick = useTick(active, 2600)
  const chart = React.useRef<SVGSVGElement>(null)
  const gradientId = React.useId()
  const current = series[tick % series.length] ?? series[0]
  // biome-ignore lint/correctness/useExhaustiveDependencies: redraw each time the period changes
  React.useEffect(() => {
    if (!active) return
    // A left to right reveal; a dash offset breaks on the stroke that does not stretch.
    chart.current?.animate?.([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], {
      duration: 1400,
      easing: 'cubic-bezier(0.2, 0, 0, 1)',
    })
  }, [active, tick])
  if (!current) return null
  const d = toPath(current.points)
  return (
    <div className="flex h-full flex-col justify-between gap-3 p-4">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-caption text-muted-foreground">Revenue, last 30 days</span>
        <span className="font-semibold tabular-nums">{current.value}</span>
      </div>
      <svg
        ref={chart}
        aria-hidden="true"
        viewBox="0 0 200 64"
        preserveAspectRatio="none"
        className="h-20 w-full text-primary"
      >
        <defs>
          <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="currentColor" stopOpacity="0.25" />
            <stop offset="1" stopColor="currentColor" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={`${d} L200 64 L0 64 Z`} fill={`url(#${gradientId})`} />
        <path
          d={d}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    </div>
  )
}

const notifications = [
  { icon: GitPullRequestIcon, title: 'Ana merged #214', body: 'Faster cold starts' },
  { icon: MessageSquareIcon, title: 'New comment', body: '“Ship it, looks great”' },
  { icon: RocketIcon, title: 'Deploy finished', body: 'Production, 42 seconds' },
  { icon: UserPlusIcon, title: 'Leo joined', body: 'Design team' },
  { icon: BellIcon, title: 'Reminder', body: 'Planning at 3 pm' },
]

/** Notifications land at the top of a feed, pushing the older ones down until they fade out. */
function NotificationsDemo({ active }: DemoProps) {
  const tick = useTick(active, 1800)
  // Keyed by arrival, so each card keeps its node and only its place changes, which animates.
  // -1 waits above, 0 is the newest, 6 has faded out at the bottom.
  const cards = Array.from({ length: 8 }, (_, i) => tick + 1 - i)
  return (
    <div className="relative h-full min-h-40 overflow-hidden p-4">
      {cards.map((n) => {
        // `at` counts negative indexes from the end, which the cards before the first tick have.
        const item = notifications.at(n % notifications.length)
        if (!item) return null
        const age = tick - n
        return (
          <div
            key={n}
            className="absolute inset-x-4 top-4 flex items-center gap-3 rounded-lg border bg-background p-3 shadow-sm transition-[opacity,transform] duration-500 ease-out motion-reduce:transition-none"
            style={{
              transform: `translateY(calc(${Math.max(age, 0)} * (100% + 0.5rem))) scale(${age < 0 ? 0.95 : 1})`,
              opacity: age < 0 ? 0 : Math.max(0, 1 - age * 0.2),
            }}
          >
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
              <item.icon className="size-4" />
            </span>
            <span className="min-w-0">
              <span className="block truncate font-medium text-sm">{item.title}</span>
              <span className="block truncate text-muted-foreground text-xs">{item.body}</span>
            </span>
          </div>
        )
      })}
    </div>
  )
}

/** A switch flips a small app between light and dark. */
function ThemeDemo({ active, still }: DemoProps) {
  const tick = useTick(active, 2200)
  const dark = still || tick % 2 === 1
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 p-4">
      <span
        className={cn(
          'relative inline-flex h-7 w-13 items-center rounded-full border px-0.5 transition-colors duration-300',
          dark ? 'bg-primary' : 'bg-muted',
        )}
      >
        <span
          className={cn(
            'flex size-6 items-center justify-center rounded-full bg-background shadow-sm transition-transform duration-300 ease-out motion-reduce:transition-none',
            dark && 'translate-x-6',
          )}
        >
          {dark ? <MoonIcon className="size-3.5" /> : <SunIcon className="size-3.5" />}
        </span>
      </span>
      <div
        className={cn(
          'w-full max-w-56 overflow-hidden rounded-lg border shadow-sm transition-colors duration-500',
          dark ? 'border-zinc-800 bg-zinc-900' : 'border-zinc-200 bg-white',
        )}
      >
        <div
          className={cn(
            'flex gap-1 border-b px-2 py-1.5 transition-colors duration-500',
            dark ? 'border-zinc-800' : 'border-zinc-200',
          )}
        >
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className={cn('size-1.5 rounded-full', dark ? 'bg-zinc-700' : 'bg-zinc-300')}
            />
          ))}
        </div>
        <div className="flex flex-col gap-1.5 p-2.5">
          {['w-3/4', 'w-1/2', 'w-2/3'].map((w) => (
            <span
              key={w}
              className={cn(
                'h-1.5 rounded-full transition-colors duration-500',
                w,
                dark ? 'bg-zinc-700' : 'bg-zinc-200',
              )}
            />
          ))}
          <span className="mt-1 h-4 w-14 rounded bg-primary" />
        </div>
      </div>
    </div>
  )
}

/** Dots on a disc, larger and brighter toward the middle, so it reads as a globe. */
const globeDots = (() => {
  const dots: { x: number; y: number; r: number; o: number }[] = []
  for (let x = 4; x <= 156; x += 7) {
    for (let y = 4; y <= 156; y += 7) {
      const d = Math.hypot(x - 80, y - 80) / 74
      // A fixed wave pattern carves the dots into land-like patches.
      if (d >= 1 || Math.sin(x * 0.09) + Math.cos(y * 0.11 + x * 0.03) < -0.3) continue
      const depth = Math.sqrt(1 - d * d)
      dots.push({ x, y, r: 0.6 + depth * 1.4, o: 0.2 + depth * 0.6 })
    }
  }
  return dots
})()

const cities = [
  { x: 30, y: 34 },
  { x: 62, y: 58 },
  { x: 44, y: 70 },
  { x: 72, y: 30 },
]

/** A dotted globe with regions pulsing one after another. */
function MapDemo({ active, still }: DemoProps) {
  return (
    <div className="flex h-full items-center justify-center gap-6 p-4">
      <div className="relative aspect-square h-full max-h-40 min-h-32">
        <svg aria-hidden="true" viewBox="0 0 160 160" className="size-full text-foreground">
          {globeDots.map((dot) => (
            <circle
              key={`${dot.x}-${dot.y}`}
              cx={dot.x}
              cy={dot.y}
              r={dot.r}
              fill="currentColor"
              opacity={dot.o}
            />
          ))}
        </svg>
        {cities.map((city, i) => (
          <span
            key={`${city.x}-${city.y}`}
            className="-translate-1/2 absolute flex size-2.5"
            style={{ left: `${city.x}%`, top: `${city.y}%` }}
          >
            {!still && (
              <span
                className="absolute inset-0 animate-ping rounded-full bg-primary/70"
                style={{
                  animationDelay: `${i * 0.45}s`,
                  animationPlayState: active ? 'running' : 'paused',
                }}
              />
            )}
            <span className="relative size-2.5 rounded-full border-2 border-background bg-primary" />
          </span>
        ))}
      </div>
      <div className="hidden flex-col gap-1 text-sm @xl:flex">
        <span className="font-semibold text-2xl tabular-nums">38 ms</span>
        <span className="text-caption text-muted-foreground">median, from 4 regions</span>
      </div>
    </div>
  )
}

const commands = ['New project', 'Invite teammate', 'Open settings']

/** The shortcut lights up key by key, and the command menu opens. */
function ShortcutDemo({ active, still }: DemoProps) {
  const mac = useIsMac()
  const tick = useTick(active, 650)
  // 0 idle, 1 modifier down, 2 both down, 3 to 5 menu open, 6 menu closing.
  const phase = still ? 3 : tick % 7
  const lit = (key: number) => phase >= key && phase <= 2
  const open = phase >= 3 && phase <= 5
  const cap = (on: boolean) =>
    cn(
      'h-9 min-w-9 px-2 text-sm transition-[background-color,color,border-color,translate] duration-150 motion-reduce:transition-none',
      on && 'translate-y-px border-primary border-b bg-primary text-primary-foreground',
    )
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 p-4 @xl:flex-row @xl:gap-8">
      <div className="flex shrink-0 items-center gap-1.5">
        <Kbd className={cap(lit(1))}>{mac ? '⌘' : 'Ctrl'}</Kbd>
        <Kbd className={cap(lit(2))}>K</Kbd>
      </div>
      <div
        className={cn(
          'w-56 min-w-0 max-w-full overflow-hidden rounded-lg border bg-popover p-1 text-popover-foreground shadow-md transition-[opacity,scale] duration-200 ease-out motion-reduce:transition-none',
          !open && 'scale-95 opacity-0',
        )}
      >
        <div className="flex items-center gap-2 whitespace-nowrap border-b px-2 pb-1.5 text-muted-foreground text-xs">
          <SearchIcon className="size-3.5" />
          Type a command
        </div>
        {commands.map((command, i) => (
          <div
            key={command}
            className={cn('mt-1 rounded-sm px-2 py-1 text-xs', i === 0 && 'bg-accent')}
          >
            {command}
          </div>
        ))}
      </div>
    </div>
  )
}

const demos: Record<FeatureDemo, React.ComponentType<DemoProps>> = {
  search: SearchDemo,
  chart: ChartDemo,
  notifications: NotificationsDemo,
  theme: ThemeDemo,
  map: MapDemo,
  shortcut: ShortcutDemo,
}

/** One tile. Its demo runs only while on screen, and stands at its end state with reduced motion. */
function DemoTile({ feature }: { feature: DemoFeature }) {
  const ref = React.useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { once: false, amount: 0.3 })
  const still = useReducedMotion()
  const Demo = demos[feature.demo]
  return (
    <SpotlightCard
      className={cn(
        'transition-[translate,box-shadow] duration-300 ease-out hover:-translate-y-1 hover:shadow-lg motion-reduce:transition-none motion-reduce:hover:translate-y-0',
        feature.size === 'wide' && '@xl:col-span-2',
        feature.size === 'tall' && '@3xl:row-span-2',
      )}
    >
      <div className="flex h-full flex-col p-3">
        {/* The demo shows what the words say; it is decoration for assistive technology. */}
        <div
          ref={ref}
          aria-hidden
          data-slot="features-03-demo"
          className="pointer-events-none min-h-40 flex-1 select-none overflow-hidden rounded-lg border bg-muted/40"
        >
          <Demo active={inView && !still} still={still} />
        </div>
        <div className="px-2 pt-4 pb-2">
          <h3 className="font-semibold">{feature.title}</h3>
          <p className="mt-1 text-pretty text-muted-foreground text-sm">{feature.description}</p>
        </div>
      </div>
    </SpotlightCard>
  )
}

const defaultFeatures: DemoFeature[] = [
  {
    title: 'Find anything as you type',
    description: 'Every invoice, doc and comment, searchable in one box.',
    demo: 'search',
    size: 'wide',
  },
  {
    title: 'Never miss what matters',
    description: 'Merges, deploys and mentions, as they happen.',
    demo: 'notifications',
    size: 'tall',
  },
  {
    title: 'Numbers that keep up',
    description: 'Charts redraw the moment the data changes.',
    demo: 'chart',
  },
  {
    title: 'Light or dark',
    description: 'Follows the system, or your choice.',
    demo: 'theme',
  },
  {
    title: 'Close to every user',
    description: 'Served from the region nearest each request.',
    demo: 'map',
    size: 'wide',
  },
  {
    title: 'Keyboard first',
    description: 'One shortcut opens every command.',
    demo: 'shortcut',
  },
]

/**
 * A bento of features where every tile is a tiny live demo instead of an icon: search typing
 * itself, a chart drawing, notifications stacking, a theme flipping, a globe pulsing and a
 * shortcut lighting up. Tiles play only while on screen, stand still at their end state with
 * reduced motion, and lift with a lit border under the pointer.
 */
function Features03({
  eyebrow = 'Built to be felt',
  title = 'See it working, not described',
  description = 'Every tile is the real interaction in miniature. Hover one, or just watch.',
  features = defaultFeatures,
  className,
  ...props
}: Features03Props) {
  const headingId = React.useId()
  return (
    <section
      data-slot="block-features-03"
      aria-labelledby={headingId}
      className={cn('@container relative w-full', className)}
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
        {/* Dense flow lets the short tiles fill the holes the wide and tall ones leave. */}
        <div className="mt-12 grid grid-flow-dense gap-4 @xl:grid-cols-2 @3xl:grid-cols-3">
          {features.map((feature) => (
            <DemoTile key={feature.title} feature={feature} />
          ))}
        </div>
      </div>
    </section>
  )
}

export { Features03 }
