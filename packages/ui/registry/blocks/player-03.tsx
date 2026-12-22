'use client'

import { RotateCcwIcon } from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { HoloCard } from '@/components/ui/holo-card'
import { Pattern } from '@/components/ui/pattern'
import { cn } from '@/lib/utils'

export type CardRarity = 'common' | 'rare' | 'epic' | 'legendary'

export interface PlayerCard {
  name: string
  /** Like `Duelist`. */
  role: string
  /** The overall rating in the corner, like 91. */
  rating: number
  rarity: CardRarity
  /** Like `047/250`. */
  number: string
  /** The player's art. Without it, their initials on the foil. */
  image?: string
}

export interface PlayerCardStat {
  /** Short, like `AIM`: the back has room for three letters. */
  label: string
  /** Out of 99. */
  value: number
}

export interface PlayerCardFact {
  label: string
  value: string
}

export interface Player03Labels {
  overall: string
  showStats: string
  showFront: string
  signature: string
  facts: string
  rarity: Record<CardRarity, string>
}

export interface Player03Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  card?: PlayerCard
  stats?: PlayerCardStat[]
  /** The move on the back of the card. */
  signature?: { name: string; description: string }
  /** A heading beside the card. Set to null to leave it out. */
  title?: React.ReactNode
  description?: React.ReactNode
  /** Set, pull rate and the like, beside the card. */
  facts?: PlayerCardFact[]
  labels?: Partial<Player03Labels>
}

const defaultLabels: Player03Labels = {
  overall: 'OVR',
  showStats: 'Show stats',
  showFront: 'Show card',
  signature: 'Signature',
  facts: 'Card details',
  rarity: { common: 'Common', rare: 'Rare', epic: 'Epic', legendary: 'Legendary' },
}

const defaultCard: PlayerCard = {
  name: 'Hexa',
  role: 'Duelist',
  rating: 91,
  rarity: 'legendary',
  number: '047/250',
}

const defaultStats: PlayerCardStat[] = [
  { label: 'AIM', value: 94 },
  { label: 'SPD', value: 88 },
  { label: 'UTL', value: 71 },
  { label: 'SRV', value: 79 },
  { label: 'CLT', value: 96 },
  { label: 'TEM', value: 74 },
]

const defaultFacts: PlayerCardFact[] = [
  { label: 'Set', value: 'Season 7 · Neon Drift' },
  { label: 'Pulled by', value: '0.8% of players' },
  { label: 'Owned since', value: 'Oct 12, 2026' },
]

/** The same colors the shop draws rarities in, so a card reads the same across blocks. */
const rarityColor: Record<CardRarity, string> = {
  common: 'var(--muted-foreground)',
  rare: 'var(--chart-1)',
  epic: 'var(--chart-4)',
  legendary: 'var(--chart-3)',
}

/** The card's face on the holographic foil, filling the scene the flip gives it. */
function Face({
  hidden,
  back,
  children,
}: {
  hidden: boolean
  back?: boolean
  children: React.ReactNode
}) {
  return (
    <div
      inert={hidden}
      className={cn(
        'absolute inset-0 [backface-visibility:hidden] [&>[data-slot=holo-card-scene]]:h-full',
        back && '[transform:rotateY(180deg)]',
      )}
    >
      <HoloCard className="flex h-full flex-col border-(--rarity) border-2 bg-card p-3">
        {children}
      </HoloCard>
    </div>
  )
}

/**
 * A collectible player card on holographic foil that tilts toward the pointer: rating and role
 * in the corner, the art glowing in the color of its rarity, and a button that flips it over to
 * the stats and signature move on the back. Reduced motion swaps the faces without turning.
 */
function Player03({
  card = defaultCard,
  stats = defaultStats,
  signature = {
    name: 'Overclock',
    description: 'Reloads instantly and moves 30% faster for four seconds after an elimination.',
  },
  title = 'Legendary pull',
  description = 'Only 250 were minted for the season finale. Tilt it to catch the foil, then turn it over for the numbers.',
  facts = defaultFacts,
  labels: labelsProp,
  className,
  ...props
}: Player03Props) {
  const labels = {
    ...defaultLabels,
    ...labelsProp,
    rarity: { ...defaultLabels.rarity, ...labelsProp?.rarity },
  }
  const [flipped, setFlipped] = React.useState(false)
  const id = React.useId()

  return (
    <section
      data-slot="block-player-03"
      aria-label={card.name}
      className={cn('@container w-full', className)}
      style={{ '--rarity': rarityColor[card.rarity] } as React.CSSProperties}
      {...props}
    >
      <div className="mx-auto grid max-w-5xl items-center gap-10 px-6 py-12 @3xl:grid-cols-[auto_1fr] @3xl:gap-16">
        <div className="relative mx-auto flex flex-col items-center gap-5">
          {/* A spotlight in the rarity's color behind the card. */}
          <div
            aria-hidden="true"
            className="absolute inset-[-15%] bg-[radial-gradient(closest-side,color-mix(in_oklab,var(--rarity)_35%,transparent),transparent)] blur-2xl"
          />
          <div className="relative aspect-[5/7] w-64 [perspective:1400px] @md:w-72">
            <div
              id={`${id}-card`}
              className={cn(
                'relative size-full transition-transform duration-700 ease-[cubic-bezier(.3,1.4,.5,1)] [transform-style:preserve-3d] motion-reduce:transition-none',
                flipped && '[transform:rotateY(180deg)]',
              )}
            >
              <Face hidden={flipped}>
                <div className="relative flex items-start justify-between">
                  <div className="flex flex-col items-center leading-none">
                    <span className="font-black font-mono text-4xl text-(--rarity) tabular-nums drop-shadow-[0_0_12px_var(--rarity)]">
                      {card.rating}
                    </span>
                    <span className="mt-1 font-mono text-[10px] text-muted-foreground uppercase tracking-[0.2em]">
                      {labels.overall}
                    </span>
                  </div>
                  <span className="bg-(--rarity) px-2 py-0.5 font-bold font-mono text-[10px] text-background uppercase tracking-[0.2em] [clip-path:polygon(6px_0,100%_0,100%_calc(100%_-_6px),calc(100%_-_6px)_100%,0_100%,0_6px)]">
                    {labels.rarity[card.rarity]}
                  </span>
                </div>
                <div className="relative my-3 flex flex-1 items-center justify-center overflow-hidden rounded-md bg-[radial-gradient(closest-side,color-mix(in_oklab,var(--rarity)_45%,transparent),transparent)]">
                  <Pattern variant="dots" className="text-(--rarity)/30" />
                  {card.image ? (
                    <img src={card.image} alt="" className="relative size-full object-cover" />
                  ) : (
                    <span
                      aria-hidden="true"
                      className="relative font-black text-7xl text-foreground/90 italic drop-shadow-[0_0_24px_var(--rarity)]"
                    >
                      {card.name.slice(0, 2).toUpperCase()}
                    </span>
                  )}
                </div>
                <div className="relative text-center">
                  <p className="truncate font-black text-2xl uppercase italic tracking-tight">
                    {card.name}
                  </p>
                  <p className="font-mono text-[11px] text-muted-foreground uppercase tracking-[0.2em]">
                    {card.role} · #{card.number}
                  </p>
                </div>
              </Face>

              <Face hidden={!flipped} back>
                <p className="relative flex items-baseline justify-between font-black uppercase italic">
                  {card.name}
                  <span className="font-mono font-normal text-[11px] text-muted-foreground not-italic">
                    #{card.number}
                  </span>
                </p>
                <dl className="relative mt-3 grid gap-2">
                  {stats.map((stat) => (
                    <div key={stat.label} className="grid grid-cols-[2.5rem_1fr_2rem] items-center">
                      <dt className="font-mono text-[11px] text-muted-foreground tracking-[0.15em]">
                        {stat.label}
                      </dt>
                      <span aria-hidden="true" className="h-1.5 bg-muted">
                        <span
                          className="block h-full -skew-x-12 bg-(--rarity)"
                          style={{ width: `${Math.min(stat.value, 99) / 0.99}%` }}
                        />
                      </span>
                      <dd className="text-right font-bold font-mono text-sm tabular-nums">
                        {stat.value}
                      </dd>
                    </div>
                  ))}
                </dl>
                {signature && (
                  <div className="relative mt-auto border border-(--rarity)/40 bg-(--rarity)/10 p-2.5">
                    <p className="font-mono text-(--rarity) text-[10px] uppercase tracking-[0.2em]">
                      {labels.signature}
                    </p>
                    <p className="font-bold text-sm">{signature.name}</p>
                    <p className="text-muted-foreground text-xs leading-snug">
                      {signature.description}
                    </p>
                  </div>
                )}
              </Face>
            </div>
          </div>
          <Button
            variant="outline"
            aria-controls={`${id}-card`}
            onClick={() => setFlipped((f) => !f)}
            className="relative"
          >
            <RotateCcwIcon aria-hidden="true" />
            {flipped ? labels.showFront : labels.showStats}
          </Button>
        </div>

        {(title || description || facts.length > 0) && (
          <div className="text-center @3xl:text-left">
            {title && (
              <h2 className="font-black text-3xl uppercase italic tracking-tight @md:text-4xl">
                {title}
              </h2>
            )}
            {description && (
              <p className="mx-auto mt-3 max-w-md text-muted-foreground @3xl:mx-0">{description}</p>
            )}
            {facts.length > 0 && (
              <dl
                aria-label={labels.facts}
                className="mx-auto mt-6 grid max-w-md gap-px border bg-border text-left @3xl:mx-0"
              >
                {facts.map((fact) => (
                  <div
                    key={fact.label}
                    className="flex items-baseline justify-between gap-4 bg-card px-4 py-3"
                  >
                    <dt className="font-mono text-[11px] text-muted-foreground uppercase tracking-[0.2em]">
                      {fact.label}
                    </dt>
                    <dd className="text-right font-semibold text-sm">{fact.value}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
        )}
      </div>
    </section>
  )
}

export { Player03 }
