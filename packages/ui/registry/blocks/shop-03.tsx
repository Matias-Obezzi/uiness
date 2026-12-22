'use client'

import { CoinsIcon, SwordsIcon, TicketIcon } from 'lucide-react'
import * as React from 'react'
import { confetti } from '@/components/ui/confetti'
import { FlipClock } from '@/components/ui/flip-clock'
import { HoldToConfirm } from '@/components/ui/hold-to-confirm'
import { HoloCard } from '@/components/ui/holo-card'
import { cn } from '@/lib/utils'

export type DropRarity = 'common' | 'rare' | 'epic' | 'legendary'

export interface DropItem {
  id: string
  name: string
  /** What it is: an outfit, a bundle, a wrap. */
  type: string
  rarity: DropRarity
  price: number
  image?: string
  /** Drawn on the card when there is no image. */
  icon?: React.ReactNode
}

export interface Shop03Labels {
  live: string
  endsIn: string
  includes: string
  left: (left: number, total: number) => string
  hold: string
  claimed: string
  edition: (edition: number, total: number) => string
  soldOut: string
  ended: string
  notEnough: string
  onePerPlayer: string
  rarity: Record<DropRarity, string>
}

export interface Shop03Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  item?: DropItem
  description?: React.ReactNode
  /** What the drop includes, as short names. */
  includes?: string[]
  /** When the drop closes: a date, a timestamp or an ISO string. Default two hours from now. */
  endsAt?: Date | number | string
  /** How many were made. */
  total?: number
  /** How many are left when the block loads. */
  remaining?: number
  /** Credits the player has to spend. */
  balance?: number
  /** The currency's name, for screen readers. */
  currency?: string
  /**
   * Called once the player has held the button through. Return a promise to keep the button
   * pending until the claim goes through; a rejection lets them hold again.
   */
  onClaim?: (item: DropItem) => unknown
  labels?: Partial<Shop03Labels>
}

const defaultLabels: Shop03Labels = {
  live: 'Limited drop',
  endsIn: 'Ends in',
  includes: 'Includes',
  left: (left, total) => `${left.toLocaleString('en')} of ${total.toLocaleString('en')} left`,
  hold: 'Hold to claim',
  claimed: 'Claimed',
  edition: (edition, total) =>
    `Edition #${edition.toLocaleString('en')} of ${total.toLocaleString('en')}`,
  soldOut: 'Sold out',
  ended: 'Drop ended',
  notEnough: 'Not enough credits',
  onePerPlayer: 'One per player. Never coming back.',
  rarity: { common: 'Common', rare: 'Rare', epic: 'Epic', legendary: 'Legendary' },
}

const defaultItem: DropItem = {
  id: 'eclipse',
  name: 'Eclipse Ronin',
  type: 'Outfit bundle',
  rarity: 'legendary',
  price: 2400,
  icon: <SwordsIcon />,
}

/** The theme's chart colors stand in for the rarities, so they follow any theme. */
const rarityColor: Record<DropRarity, string> = {
  common: 'var(--muted-foreground)',
  rare: 'var(--chart-1)',
  epic: 'var(--chart-4)',
  legendary: 'var(--chart-3)',
}

/** Corners cut at 45°: the shape of a game's menu rather than a web app's. */
const cut =
  '[clip-path:polygon(8px_0,100%_0,100%_calc(100%_-_8px),calc(100%_-_8px)_100%,0_100%,0_8px)]'

const SEGMENTS = 24

/** Milliseconds left until `to`, ticking every second. */
function useCountdown(to: number) {
  const [now, setNow] = React.useState(() => Date.now())
  React.useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])
  return Math.max(0, to - now)
}

const two = (n: number) => String(n).padStart(2, '0')
const clock = (ms: number) => {
  const s = Math.floor(ms / 1000)
  return `${two(Math.floor(s / 3600))}:${two(Math.floor((s % 3600) / 60))}:${two(s % 60)}`
}

/**
 * A limited release page: the item on a holographic card that tilts and shimmers, a split-flap
 * clock to when the drop closes, a stock bar that turns red as it runs out, and a button held
 * down to claim so a stray tap never spends. Claiming numbers the player's edition.
 */
function Shop03({
  item = defaultItem,
  description = 'A masked duelist from the edge of the map, with a blade that leaves a trail of dusk.',
  includes = ['Outfit', 'Back bling', 'Blade', 'Emote', 'Banner'],
  endsAt,
  total = 5000,
  remaining: initialRemaining = 1412,
  balance: initialBalance = 3200,
  currency = 'credits',
  onClaim,
  labels: labelsProp,
  className,
  ...props
}: Shop03Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const [end] = React.useState(() =>
    endsAt === undefined ? Date.now() + 2 * 3600000 + 14 * 60000 : new Date(endsAt).getTime(),
  )
  const left = useCountdown(endsAt === undefined ? end : new Date(endsAt).getTime())
  const [remaining, setRemaining] = React.useState(initialRemaining)
  const [balance, setBalance] = React.useState(initialBalance)
  const [edition, setEdition] = React.useState<number | null>(null)
  const card = React.useRef<HTMLDivElement>(null)

  const ratio = total > 0 ? remaining / total : 0
  const low = ratio <= 0.2
  const blocked =
    edition === null &&
    (remaining <= 0
      ? labels.soldOut
      : left <= 0
        ? labels.ended
        : item.price > balance
          ? labels.notEnough
          : null)

  const claim = async () => {
    await onClaim?.(item)
    setEdition(total - remaining + 1)
    setRemaining((r) => r - 1)
    setBalance((b) => b - item.price)
    confetti({ element: card.current, particleCount: 80, spread: 100, shapes: ['star', 'strip'] })
  }

  return (
    <section
      data-slot="block-shop-03"
      aria-labelledby={`${id}-title`}
      style={{ '--rarity': rarityColor[item.rarity] } as React.CSSProperties}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto grid max-w-5xl items-center gap-10 px-6 py-12 @3xl:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <div ref={card} className="mx-auto w-full max-w-xs">
          <HoloCard className="rounded-2xl">
            <div className="relative flex aspect-[3/4] flex-col overflow-hidden rounded-2xl border border-(--rarity)/60 bg-[radial-gradient(circle_at_50%_40%,color-mix(in_oklab,var(--rarity)_50%,transparent),var(--card)_70%)] shadow-[0_0_80px_-24px_var(--rarity)]">
              <div className="flex items-center justify-between p-4 font-mono text-[10px] uppercase tracking-[0.25em]">
                <span className="text-(--rarity)">{labels.rarity[item.rarity]}</span>
                <span className="text-muted-foreground">
                  {edition === null ? `/${total.toLocaleString('en')}` : `#${edition}`}
                </span>
              </div>
              <div className="flex flex-1 items-center justify-center">
                {item.image ? (
                  <img src={item.image} alt="" className="size-full object-cover" />
                ) : (
                  <span
                    aria-hidden="true"
                    className="text-(--rarity) drop-shadow-[0_0_24px_var(--rarity)] [&_svg]:size-28"
                  >
                    {item.icon}
                  </span>
                )}
              </div>
              <div className="border-(--rarity)/30 border-t bg-background/60 p-4">
                <p className="font-black text-xl uppercase italic tracking-tight">{item.name}</p>
                <p className="text-muted-foreground text-xs">{item.type}</p>
              </div>
            </div>
          </HoloCard>
        </div>

        <div>
          <p className="inline-flex items-center gap-2 font-mono text-(--rarity) text-[11px] uppercase tracking-[0.3em]">
            <span className="relative flex size-2">
              <span className="absolute inset-0 animate-ping rounded-full bg-(--rarity) opacity-60 motion-reduce:animate-none" />
              <span className="relative size-2 rounded-full bg-(--rarity)" />
            </span>
            {labels.live}
          </p>
          <h2
            id={`${id}-title`}
            className="mt-3 font-black text-[clamp(2.5rem,8cqi,4.5rem)] uppercase italic leading-[0.9] tracking-tighter"
          >
            {item.name}
          </h2>
          {description && <p className="mt-4 max-w-md text-muted-foreground">{description}</p>}

          {includes.length > 0 && (
            <div className="mt-5">
              <h3 className="font-mono text-[11px] text-muted-foreground uppercase tracking-[0.25em]">
                {labels.includes}
              </h3>
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {includes.map((name) => (
                  <li key={name} className={cn('border bg-card px-2.5 py-1 text-xs', cut)}>
                    {name}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="mt-8 grid gap-6 @lg:grid-cols-2">
            <div>
              <p className="font-mono text-[11px] text-muted-foreground uppercase tracking-[0.25em]">
                {labels.endsIn}
              </p>
              <FlipClock value={clock(left)} role="timer" className="mt-2 text-3xl" />
            </div>
            <div>
              <p className="font-mono text-[11px] text-muted-foreground uppercase tracking-[0.25em]">
                <span className={cn(low && 'text-destructive')}>
                  {labels.left(remaining, total)}
                </span>
              </p>
              {/* A meter, not a progress bar: it is a level, not a task finishing. */}
              {/* biome-ignore lint/a11y/useSemanticElements: a <meter> cannot hold the segments */}
              <div
                role="meter"
                aria-label={labels.left(remaining, total)}
                aria-valuetext={labels.left(remaining, total)}
                aria-valuemin={0}
                aria-valuemax={total}
                aria-valuenow={remaining}
                className="mt-3 flex h-8 gap-0.5"
              >
                {Array.from({ length: SEGMENTS }, (_, i) => (
                  <span
                    // biome-ignore lint/suspicious/noArrayIndexKey: segments never reorder
                    key={i}
                    className={cn(
                      'flex-1 -skew-x-12 transition-colors duration-500 motion-reduce:transition-none',
                      i < Math.ceil(ratio * SEGMENTS)
                        ? low
                          ? 'bg-destructive'
                          : 'bg-(--rarity)'
                        : 'bg-muted',
                    )}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
            <p className="inline-flex items-center gap-2 font-black font-mono text-2xl tabular-nums">
              <CoinsIcon aria-hidden="true" className="size-5 text-chart-3" />
              {item.price.toLocaleString('en')}
              <span className="sr-only">{currency}</span>
            </p>
            {edition !== null ? (
              <p
                role="status"
                className={cn(
                  'inline-flex h-12 items-center gap-2 border border-(--rarity)/50 bg-(--rarity)/10 px-5 font-bold font-mono text-sm uppercase tracking-wider',
                  cut,
                )}
              >
                <TicketIcon aria-hidden="true" className="size-4 text-(--rarity)" />
                {labels.claimed} · {labels.edition(edition, total)}
              </p>
            ) : (
              <HoldToConfirm
                variant="default"
                size="lg"
                onConfirm={claim}
                resetAfter={false}
                disabled={blocked !== null}
                className={cn(
                  'h-12 border-(--rarity)/60 px-8 font-bold uppercase tracking-wider',
                  cut,
                )}
              >
                {blocked ?? labels.hold}
              </HoldToConfirm>
            )}
          </div>
          <p className="mt-3 text-muted-foreground text-xs">{labels.onePerPlayer}</p>
        </div>
      </div>
    </section>
  )
}

export { Shop03 }
