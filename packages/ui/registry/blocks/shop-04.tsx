'use client'

import {
  CheckIcon,
  CoinsIcon,
  CrownIcon,
  DicesIcon,
  FlameIcon,
  GhostIcon,
  MusicIcon,
  PaletteIcon,
  RocketIcon,
  ShieldIcon,
  SwordIcon,
  XIcon,
} from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { confetti } from '@/components/ui/confetti'
import { Odometer } from '@/components/ui/odometer'
import { cn } from '@/lib/utils'

export type BundleRarity = 'common' | 'rare' | 'epic' | 'legendary'

export interface BundleItem {
  id: string
  name: string
  /** What it is: an outfit, an emote, a wrap. */
  type: string
  rarity: BundleRarity
  /** What it costs on its own. */
  price: number
  image?: string
  /** Drawn on the item's art when there is no image. */
  icon?: React.ReactNode
}

export interface Shop04Labels {
  pick: (size: number) => string
  picked: (count: number, size: number) => string
  slot: (n: number) => string
  remove: (name: string) => string
  worth: string
  save: (percent: number) => string
  surprise: string
  claim: string
  claimed: string
  notEnough: string
  balance: string
  rarity: Record<BundleRarity, string>
}

export interface Shop04Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  title?: React.ReactNode
  /** How many items make a bundle. Default 3. */
  size?: number
  /** What a full bundle costs. */
  price?: number
  /** The items to pick from. */
  items?: BundleItem[]
  /** Credits the player has to spend. */
  balance?: number
  /** The currency's name, for screen readers. */
  currency?: string
  /**
   * Called with the items picked when the player claims the bundle. Return a promise to hold
   * the button until it goes through; the price comes off once it resolves.
   */
  onClaim?: (items: BundleItem[]) => unknown
  labels?: Partial<Shop04Labels>
}

const defaultLabels: Shop04Labels = {
  pick: (size) => `Pick any ${size} for`,
  picked: (count, size) => `${count} of ${size} picked`,
  slot: (n) => `Slot ${n}`,
  remove: (name) => `Remove ${name}`,
  worth: 'Worth',
  save: (percent) => `Save ${percent}%`,
  surprise: 'Fill for me',
  claim: 'Claim bundle',
  claimed: 'Bundle claimed',
  notEnough: 'Not enough credits',
  balance: 'Balance',
  rarity: { common: 'Common', rare: 'Rare', epic: 'Epic', legendary: 'Legendary' },
}

const defaultItems: BundleItem[] = [
  {
    id: 'wraith',
    name: 'Wraith',
    type: 'Outfit',
    rarity: 'epic',
    price: 1200,
    icon: <GhostIcon />,
  },
  { id: 'edge', name: 'Ion Edge', type: 'Melee', rarity: 'rare', price: 800, icon: <SwordIcon /> },
  {
    id: 'oil',
    name: 'Oil Slick',
    type: 'Wrap',
    rarity: 'rare',
    price: 600,
    icon: <PaletteIcon />,
  },
  {
    id: 'boost',
    name: 'Boost Off',
    type: 'Emote',
    rarity: 'common',
    price: 300,
    icon: <RocketIcon />,
  },
  {
    id: 'regal',
    name: 'Regal',
    type: 'Banner',
    rarity: 'epic',
    price: 900,
    icon: <CrownIcon />,
  },
  {
    id: 'bulwark',
    name: 'Bulwark',
    type: 'Back bling',
    rarity: 'rare',
    price: 700,
    icon: <ShieldIcon />,
  },
  {
    id: 'ember',
    name: 'Ember',
    type: 'Trail',
    rarity: 'legendary',
    price: 1500,
    icon: <FlameIcon />,
  },
  {
    id: 'bassline',
    name: 'Bassline',
    type: 'Music',
    rarity: 'common',
    price: 400,
    icon: <MusicIcon />,
  },
]

/** The theme's chart colors stand in for the rarities, so they follow any theme. */
const rarityColor: Record<BundleRarity, string> = {
  common: 'var(--muted-foreground)',
  rare: 'var(--chart-1)',
  epic: 'var(--chart-4)',
  legendary: 'var(--chart-3)',
}

/** Corners cut at 45°: the shape of a game's menu rather than a web app's. */
const cut =
  '[clip-path:polygon(8px_0,100%_0,100%_calc(100%_-_8px),calc(100%_-_8px)_100%,0_100%,0_8px)]'

const reducedMotion = () =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

const tint = (item: BundleItem) => ({ '--rarity': rarityColor[item.rarity] }) as React.CSSProperties

function Art({ item, className }: { item: BundleItem; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'relative flex items-center justify-center overflow-hidden bg-[radial-gradient(circle_at_50%_60%,color-mix(in_oklab,var(--rarity)_45%,transparent),transparent_70%)]',
        className,
      )}
    >
      {item.image ? (
        <img src={item.image} alt="" className="size-full object-cover" />
      ) : (
        <span className="text-(--rarity) drop-shadow-[0_0_14px_var(--rarity)] [&_svg]:size-10">
          {item.icon}
        </span>
      )}
    </span>
  )
}

/**
 * A "pick any three" bundle: tap items to drop them into the slots, which pop as they fill,
 * and watch what the bundle is worth against its price. "Fill for me" rolls the empty slots.
 * The bundle can be claimed once every slot is full.
 */
function Shop04({
  title = 'Build your bundle',
  size = 3,
  price = 1500,
  items = defaultItems,
  balance: initialBalance = 2600,
  currency = 'credits',
  onClaim,
  labels: labelsProp,
  className,
  ...props
}: Shop04Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const [picked, setPicked] = React.useState<string[]>([])
  const [balance, setBalance] = React.useState(initialBalance)
  const [busy, setBusy] = React.useState(false)
  const [claimed, setClaimed] = React.useState(false)
  const slots = React.useRef<(HTMLLIElement | null)[]>([])
  const count = React.useRef(0)

  const chosen = picked.flatMap((p) => items.filter((item) => item.id === p))
  const full = chosen.length === size
  const worth = chosen.reduce((sum, item) => sum + item.price, 0)
  const percent = full && worth > price ? Math.round((1 - price / worth) * 100) : 0
  const short = price > balance

  // A slot that just filled pops in.
  React.useLayoutEffect(() => {
    const before = count.current
    count.current = picked.length
    if (picked.length <= before || reducedMotion()) return
    for (let i = before; i < picked.length; i++) {
      const el = slots.current[i]
      el?.animate?.(
        [
          { transform: 'scale(0.6) rotate(-6deg)', opacity: 0 },
          { transform: 'scale(1.08) rotate(2deg)', opacity: 1, offset: 0.6 },
          { transform: 'none', opacity: 1 },
        ],
        {
          duration: 420,
          delay: (i - before) * 90,
          easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
          fill: 'backwards',
        },
      )
    }
  }, [picked])

  const toggle = (item: BundleItem) =>
    setPicked((p) =>
      p.includes(item.id) ? p.filter((x) => x !== item.id) : p.length < size ? [...p, item.id] : p,
    )

  const surprise = () => {
    const rest = items.filter((item) => !picked.includes(item.id)).map((item) => item.id)
    for (let i = rest.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[rest[i], rest[j]] = [rest[j] as string, rest[i] as string]
    }
    setPicked((p) => [...p, ...rest.slice(0, size - p.length)])
  }

  const claim = async () => {
    if (!full || short || busy) return
    setBusy(true)
    try {
      await onClaim?.(chosen)
      setBalance((b) => b - price)
      setClaimed(true)
      confetti({ element: slots.current[Math.floor(size / 2)], particleCount: 70, spread: 90 })
    } catch {
      // The claim failed: the picks and the balance stay.
    } finally {
      setBusy(false)
    }
  }

  return (
    <section
      data-slot="block-shop-04"
      aria-labelledby={`${id}-title`}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-5xl px-6 py-12">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2
              id={`${id}-title`}
              className="font-black text-[clamp(2.25rem,7cqi,3.5rem)] uppercase italic leading-none tracking-tighter"
            >
              {title}
            </h2>
            <p className="mt-2 inline-flex items-center gap-2 font-mono text-muted-foreground text-sm uppercase tracking-[0.15em]">
              {labels.pick(size)}
              <CoinsIcon aria-hidden="true" className="size-4 text-chart-3" />
              <span className="font-bold text-foreground">{price.toLocaleString('en')}</span>
              <span className="sr-only">{currency}</span>
            </p>
          </div>
          <p
            className={cn(
              'inline-flex items-center gap-2 border border-chart-3/40 bg-chart-3/10 px-4 py-2 font-bold font-mono',
              cut,
            )}
          >
            <CoinsIcon aria-hidden="true" className="size-4 text-chart-3" />
            <span className="sr-only">{`${labels.balance}:`}</span>
            <Odometer value={balance} locale="en" />
            <span className="sr-only">{currency}</span>
          </p>
        </div>

        <div className="mt-8 grid gap-6 @3xl:grid-cols-[minmax(0,1fr)_16rem] @3xl:items-stretch">
          <ol
            className="grid gap-3"
            style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
          >
            {Array.from({ length: size }, (_, i) => {
              const item = chosen[i]
              return (
                <li
                  // biome-ignore lint/suspicious/noArrayIndexKey: a slot is its place
                  key={i}
                  ref={(el) => {
                    slots.current[i] = el
                  }}
                  aria-label={item ? `${labels.slot(i + 1)}: ${item.name}` : labels.slot(i + 1)}
                  style={item ? tint(item) : undefined}
                  className={cn(
                    'relative flex aspect-[3/4] max-h-64 flex-col border-2',
                    cut,
                    item
                      ? 'border-(--rarity)/70 bg-card shadow-[inset_0_0_40px_-16px_var(--rarity)]'
                      : 'border-dashed bg-muted/30',
                    claimed && 'border-chart-3',
                  )}
                >
                  {item ? (
                    <>
                      <Art item={item} className="flex-1" />
                      <span className="truncate border-t px-2 py-1.5 text-center font-bold text-xs">
                        {item.name}
                      </span>
                      {!claimed && (
                        <Button
                          variant="secondary"
                          size="icon"
                          onClick={() => toggle(item)}
                          aria-label={labels.remove(item.name)}
                          className="absolute top-2 right-2 size-7 rounded-full"
                        >
                          <XIcon />
                        </Button>
                      )}
                    </>
                  ) : (
                    <span
                      aria-hidden="true"
                      className="m-auto font-black font-mono text-4xl text-muted-foreground/40"
                    >
                      {i + 1}
                    </span>
                  )}
                </li>
              )
            })}
          </ol>

          <div className={cn('flex flex-col justify-between gap-4 border bg-card p-5', cut)}>
            <div>
              <p className="font-mono text-[11px] text-muted-foreground uppercase tracking-[0.25em]">
                {labels.worth}
              </p>
              <p className="mt-1 flex items-baseline gap-3 font-mono">
                <del className="text-muted-foreground text-xl">{worth.toLocaleString('en')}</del>
                <span className="inline-flex items-center gap-1.5 font-black text-3xl">
                  <CoinsIcon aria-hidden="true" className="size-5 text-chart-3" />
                  {price.toLocaleString('en')}
                </span>
              </p>
              <p
                className={cn(
                  'mt-2 inline-block bg-chart-2/15 px-2 py-0.5 font-bold font-mono text-chart-2 text-xs uppercase tracking-wider transition-opacity',
                  percent ? 'opacity-100' : 'opacity-0',
                )}
              >
                {labels.save(percent)}
              </p>
              <p className="mt-3 text-muted-foreground text-sm" aria-live="polite">
                {claimed ? labels.claimed : labels.picked(chosen.length, size)}
              </p>
            </div>
            <div className="grid gap-2">
              <Button
                onClick={claim}
                disabled={!full || short || busy || claimed}
                title={short ? labels.notEnough : undefined}
                className={cn('h-11 font-bold uppercase tracking-wider', cut)}
              >
                {claimed ? (
                  <>
                    <CheckIcon />
                    {labels.claimed}
                  </>
                ) : (
                  labels.claim
                )}
              </Button>
              {!claimed && (
                <Button
                  variant="outline"
                  onClick={surprise}
                  disabled={full}
                  className={cn('font-bold uppercase tracking-wider', cut)}
                >
                  <DicesIcon />
                  {labels.surprise}
                </Button>
              )}
            </div>
          </div>
        </div>

        <ul className="mt-8 grid grid-cols-2 gap-3 @xl:grid-cols-4">
          {items.map((item) => {
            const on = picked.includes(item.id)
            return (
              <li key={item.id} style={tint(item)}>
                <button
                  type="button"
                  aria-pressed={on}
                  disabled={claimed || (full && !on)}
                  onClick={() => toggle(item)}
                  className={cn(
                    'group relative flex w-full flex-col overflow-hidden border bg-card text-left outline-none transition-[border-color,box-shadow,opacity] focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-40 motion-reduce:transition-none',
                    on
                      ? 'border-(--rarity) shadow-[0_0_24px_-8px_var(--rarity)]'
                      : 'hover:border-(--rarity)/60',
                  )}
                >
                  <Art
                    item={item}
                    className="aspect-[4/3] transition-transform duration-300 group-enabled:group-hover:scale-105 motion-reduce:transition-none"
                  />
                  <span className="flex flex-col gap-0.5 p-3">
                    <span className="font-mono text-(--rarity) text-[10px] uppercase tracking-[0.2em]">
                      {labels.rarity[item.rarity]} · {item.type}
                    </span>
                    <span className="font-bold leading-tight">{item.name}</span>
                    <span className="inline-flex items-center gap-1 font-mono text-muted-foreground text-xs tabular-nums">
                      <CoinsIcon aria-hidden="true" className="size-3 text-chart-3" />
                      {item.price.toLocaleString('en')}
                      <span className="sr-only">{currency}</span>
                    </span>
                  </span>
                  <span
                    aria-hidden="true"
                    className={cn(
                      'absolute top-2 right-2 flex size-6 items-center justify-center rounded-full bg-(--rarity) text-background transition-transform duration-200 motion-reduce:transition-none',
                      on ? 'scale-100' : 'scale-0',
                    )}
                  >
                    <CheckIcon className="size-3.5" />
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}

export { Shop04 }
