'use client'

import {
  CalendarIcon,
  type LucideIcon,
  MessageCircleIcon,
  PackageIcon,
  WalletIcon,
  XIcon,
} from 'lucide-react'
import * as React from 'react'
import { MeshGradient } from '@/components/ui/mesh-gradient'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { cn } from '@/lib/utils'

export interface LockNotification {
  id: string
  /** The app it came from. Notifications of the same app stack together. */
  app: string
  icon?: LucideIcon
  /** The color of the app's tile, a CSS color. */
  color?: string
  title: string
  body?: string
  /** When it arrived, ISO. */
  time: string
}

export interface Notifications04Labels {
  /** Name of a collapsed stack, which opens it. */
  showAll: (app: string, count: number) => string
  showLess: string
  clear: (app: string) => string
  empty: string
}

export interface Notifications04Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  title?: React.ReactNode
  /** The line under the heading. `null` hides it. */
  description?: React.ReactNode | null
  /** Newest first. */
  notifications?: LockNotification[]
  /** Called with the ids of a stack when it is cleared. */
  onClear?: (ids: string[]) => void
  /** The time on the lock screen and what relative times count from. Defaults to the clock. */
  now?: Date
  locale?: string
  /** Colors of the wallpaper, two to six CSS colors. */
  wallpaper?: string[]
  labels?: Partial<Notifications04Labels>
}

const defaultLabels: Notifications04Labels = {
  showAll: (app, count) => `${app}, ${count} notifications. Show all`,
  showLess: 'Show less',
  clear: (app) => `Clear ${app} notifications`,
  empty: 'No older notifications',
}

const ago = (minutes: number) => new Date(Date.now() - minutes * 60 * 1000).toISOString()

/** Written relative to the moment it is shown, so the demo never looks stale. */
const makeDefaults = (): LockNotification[] => [
  {
    id: 'l1',
    app: 'Messages',
    icon: MessageCircleIcon,
    color: '#22c55e',
    title: 'Ana Ruiz',
    body: 'Running 5 late, order me a flat white?',
    time: ago(1),
  },
  {
    id: 'l2',
    app: 'Messages',
    icon: MessageCircleIcon,
    color: '#22c55e',
    title: 'Ana Ruiz',
    body: 'Table by the window 🌿',
    time: ago(3),
  },
  {
    id: 'l3',
    app: 'Messages',
    icon: MessageCircleIcon,
    color: '#22c55e',
    title: 'Tomás',
    body: 'Did you push the fix?',
    time: ago(12),
  },
  {
    id: 'l4',
    app: 'Calendar',
    icon: CalendarIcon,
    color: '#ef4444',
    title: 'Design review in 15 minutes',
    body: 'Room 4 · with Priya and Kenji',
    time: ago(5),
  },
  {
    id: 'l5',
    app: 'Wallet',
    icon: WalletIcon,
    color: '#0ea5e9',
    title: 'Blue Bottle Coffee',
    body: '€4.60 with Card ending 4412',
    time: ago(20),
  },
  {
    id: 'l6',
    app: 'Wallet',
    icon: WalletIcon,
    color: '#0ea5e9',
    title: 'Refund received',
    body: '€18.00 from Lumen Books',
    time: ago(95),
  },
  {
    id: 'l7',
    app: 'Deliveries',
    icon: PackageIcon,
    color: '#f59e0b',
    title: 'Out for delivery',
    body: 'Arriving between 2 and 4 pm',
    time: ago(40),
  },
]

/** How far each card behind peeks out, and how much smaller it gets. */
const PEEK = 10
const SHRINK = 0.05
const BEHIND = 2

/** A card's place in the collapsed pile. The percent term cancels the shrink, so every peek is the same. */
const piled = (i: number) =>
  i === 0
    ? 'none'
    : `translateY(calc(${Math.min(i, BEHIND)} * (${PEEK}px + ${SHRINK * 100}%))) scale(${1 - Math.min(i, BEHIND) * SHRINK})`

/**
 * A phone lock screen over a moving gradient: the time, then notifications stacked by app the
 * way a phone piles them. Tapping a pile fans it out into a list and its header folds it back
 * or clears it. Cards are frosted glass that turns solid when the system asks for less
 * transparency, and the fanning holds still with reduced motion.
 */
function Notifications04({
  title = 'Never miss a beat',
  description = 'Notifications that stack by app and open with a tap, the way phones do.',
  notifications: notificationsProp,
  onClear,
  now: nowProp,
  locale,
  wallpaper,
  labels: labelsProp,
  className,
  ...props
}: Notifications04Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const headingId = React.useId()
  const [defaults] = React.useState(makeDefaults)
  const notifications = notificationsProp ?? defaults
  const [cleared, setCleared] = React.useState<Set<string>>(new Set())
  const [clock, setClock] = React.useState(() => new Date())
  React.useEffect(() => {
    if (nowProp) return
    const timer = setInterval(() => setClock(new Date()), 30_000)
    return () => clearInterval(timer)
  }, [nowProp])
  const now = nowProp ?? clock

  const apps: { app: string; items: LockNotification[] }[] = []
  for (const n of notifications) {
    if (cleared.has(n.app)) continue
    const group = apps.find((g) => g.app === n.app)
    if (group) group.items.push(n)
    else apps.push({ app: n.app, items: [n] })
  }

  const relative = new Intl.RelativeTimeFormat(locale, { numeric: 'auto', style: 'narrow' })
  const when = (iso: string) => {
    const minutes = Math.round((new Date(iso).getTime() - now.getTime()) / 60000)
    return Math.abs(minutes) < 60
      ? relative.format(minutes, 'minute')
      : relative.format(Math.round(minutes / 60), 'hour')
  }

  return (
    <section
      data-slot="block-notifications-04"
      aria-labelledby={headingId}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto grid max-w-5xl items-center gap-10 px-4 py-12 @md:px-6 @3xl:grid-cols-2 @3xl:py-16">
        <div className="text-center @3xl:text-left">
          <h2 id={headingId} className="text-display">
            {title}
          </h2>
          {description != null && (
            <p className="mt-4 text-pretty text-lg text-muted-foreground">{description}</p>
          )}
        </div>

        <div className="relative mx-auto aspect-[9/18.5] w-full max-w-[22rem] overflow-hidden rounded-[2.75rem] border-[10px] border-zinc-900 bg-zinc-900 shadow-2xl dark:border-zinc-700">
          <MeshGradient colors={wallpaper} className="absolute inset-0" />
          <div aria-hidden className="absolute inset-0 bg-black/30" />
          <div className="relative flex h-full flex-col">
            <div className="shrink-0 pt-10 pb-6 text-center text-white [text-shadow:0_1px_12px_rgb(0_0_0/0.35)]">
              <p className="font-medium text-sm">
                {new Intl.DateTimeFormat(locale, {
                  weekday: 'long',
                  month: 'long',
                  day: 'numeric',
                }).format(now)}
              </p>
              <p className="font-semibold text-7xl tabular-nums tracking-tight">
                <time dateTime={now.toISOString()}>
                  {new Intl.DateTimeFormat(locale, {
                    hour: 'numeric',
                    minute: '2-digit',
                    hour12: false,
                  }).format(now)}
                </time>
              </p>
            </div>
            <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overscroll-contain px-3 pb-6 [scrollbar-width:none]">
              {apps.length === 0 ? (
                <p className="mt-auto pb-4 text-center text-sm text-white/90">{labels.empty}</p>
              ) : (
                apps.map((group) => (
                  <Pile
                    key={group.app}
                    app={group.app}
                    items={group.items}
                    when={when}
                    labels={labels}
                    onClear={() => {
                      setCleared((prev) => new Set(prev).add(group.app))
                      onClear?.(group.items.map((n) => n.id))
                    }}
                  />
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

const glass =
  'rounded-2xl bg-background/70 text-foreground shadow-lg ring-1 ring-white/20 backdrop-blur-xl contrast-more:bg-background [@media(prefers-reduced-transparency:reduce)]:bg-background [@media(prefers-reduced-transparency:reduce)]:[backdrop-filter:none]'

function Pile({
  app,
  items,
  when,
  labels,
  onClear,
}: {
  app: string
  items: LockNotification[]
  when: (iso: string) => string
  labels: Notifications04Labels
  onClear: () => void
}) {
  const [open, setOpen] = React.useState(false)
  const reduced = useReducedMotion()
  const cards = React.useRef<(HTMLElement | null)[]>([])
  /** Where each card sat in the list, kept as the pile folds so they can glide back from there. */
  const from = React.useRef<number[]>([])
  const first = React.useRef(true)
  const stackable = items.length > 1
  const pad = Math.min(items.length - 1, BEHIND) * PEEK
  const less = React.useRef<HTMLButtonElement>(null)
  const front = React.useRef<HTMLButtonElement>(null)

  const toggle = (next: boolean) => {
    from.current = cards.current.map((el) => el?.offsetTop ?? 0)
    setOpen(next)
  }

  // FLIP: the layout jumps at once, then each card is animated from where it was to where it is.
  React.useLayoutEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    // The control pressed goes away, so focus moves to the one that undoes it.
    ;(open ? less : front).current?.focus()
    if (reduced) return
    cards.current.forEach((el, i) => {
      if (!el) return
      const keyframes = open
        ? [
            {
              transform: `translateY(${-el.offsetTop}px) ${piled(i)}`,
              opacity: i > BEHIND ? 0 : 1,
            },
            { transform: 'none', opacity: 1 },
          ]
        : [
            { transform: `translateY(${from.current[i] ?? 0}px)`, opacity: 1 },
            { transform: piled(i), opacity: i > BEHIND ? 0 : 1 },
          ]
      el.animate?.(keyframes, {
        duration: 420,
        delay: i * 25,
        easing: 'cubic-bezier(0.32, 0.72, 0, 1)',
        fill: 'backwards',
      })
    })
  }, [open, reduced])

  return (
    <div>
      <div className="mb-1.5 flex h-7 items-center justify-between px-1 text-white [text-shadow:0_1px_8px_rgb(0_0_0/0.4)]">
        <h3 className="font-semibold text-sm">
          {app}
          {stackable && <span className="ml-1.5 font-normal text-white/80">{items.length}</span>}
        </h3>
        <div className="flex items-center gap-1.5">
          {open && stackable && (
            <button
              ref={less}
              type="button"
              onClick={() => toggle(false)}
              className="relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))] h-7 rounded-full bg-white/25 px-3 font-medium text-xs outline-none backdrop-blur-md hover:bg-white/35 focus-visible:ring-2 focus-visible:ring-white"
            >
              {labels.showLess}
            </button>
          )}
          <button
            type="button"
            onClick={onClear}
            aria-label={labels.clear(app)}
            title={labels.clear(app)}
            className="relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))] flex size-7 items-center justify-center rounded-full bg-white/25 outline-none backdrop-blur-md hover:bg-white/35 focus-visible:ring-2 focus-visible:ring-white"
          >
            <XIcon aria-hidden className="size-3.5" />
          </button>
        </div>
      </div>

      <ul
        className={cn('relative flex flex-col', open ? 'gap-2' : '')}
        style={open ? undefined : { paddingBottom: pad }}
      >
        {items.map((n, i) => {
          const behind = !open && i > 0
          const Icon = n.icon
          const body = (
            <div
              className={cn(
                'flex gap-3 p-3 text-left transition-opacity duration-(--duration-normal,200ms)',
                behind && 'opacity-0',
              )}
            >
              <span
                className="flex size-9 shrink-0 items-center justify-center rounded-[0.625rem] text-white"
                style={{ backgroundColor: n.color ?? 'var(--primary)' }}
              >
                {Icon ? (
                  <Icon aria-hidden className="size-5" />
                ) : (
                  <span aria-hidden className="font-semibold text-sm">
                    {n.app.charAt(0)}
                  </span>
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-2">
                  <span className="truncate font-semibold text-sm">{n.title}</span>
                  <time dateTime={n.time} className="shrink-0 text-muted-foreground text-xs">
                    {when(n.time)}
                  </time>
                </span>
                {n.body && (
                  <span className="line-clamp-2 block text-sm leading-snug">{n.body}</span>
                )}
              </span>
            </div>
          )
          return (
            <li
              key={n.id}
              ref={(el) => {
                cards.current[i] = el
              }}
              aria-hidden={behind || undefined}
              inert={behind || undefined}
              className={cn(glass, 'origin-top', behind ? 'absolute inset-x-0 top-0' : 'relative')}
              style={{
                zIndex: items.length - i,
                transform: open ? undefined : piled(i),
                opacity: behind && i > BEHIND ? 0 : undefined,
                // Cards behind take the front card's height, so the pile's edges line up.
                bottom: behind ? pad : undefined,
              }}
            >
              {i === 0 && stackable && !open ? (
                <button
                  ref={front}
                  type="button"
                  aria-expanded={false}
                  aria-label={labels.showAll(n.app, items.length)}
                  onClick={() => toggle(true)}
                  className="block w-full rounded-2xl outline-none transition-[translate] duration-(--duration-normal,200ms) hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-white"
                >
                  {body}
                </button>
              ) : (
                body
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}

export { Notifications04 }
