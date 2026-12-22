'use client'

import { ChevronsUpIcon, ShieldIcon } from 'lucide-react'
import * as React from 'react'
import { NumberTicker } from '@/components/ui/number-ticker'
import { Progress } from '@/components/ui/progress'
import { cn } from '@/lib/utils'

export interface Leaderboard04Tier {
  id: string
  name: string
  /** The rating the tier starts at. Tiers go lowest first; each ends where the next begins. */
  min: number
  /** Share of players in the tier, 0 to 1. */
  share: number
  /** Any CSS color for its emblem. */
  color: string
  /** What reaching it earns, shown when the tier is picked. */
  reward?: string
}

export interface Leaderboard04Neighbor {
  id: string
  name: string
  rating: number
}

export interface Leaderboard04Labels {
  tiers: string
  yourRank: string
  rating: string
  /** Before the next division or tier, over the progress bar. */
  promotion: string
  /** How many points are left, after the progress bar. */
  toGo: (points: number) => string
  /** The share of players at or above the reader's rating. */
  top: string
  /** Over the picked tier's share of players. */
  share: string
  range: string
  reward: string
  nearby: string
  you: string
  maxed: string
}

export interface Leaderboard04Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  title?: React.ReactNode
  description?: React.ReactNode
  tiers?: Leaderboard04Tier[]
  /** The reader's rating. Their tier and division are worked out from it. */
  rating?: number
  /** Split each tier but the last into this many divisions, III to I. Default 3, 1 for none. */
  divisions?: number
  /** Players around the reader, with the reader left out: they are placed by rating. */
  nearby?: Leaderboard04Neighbor[]
  labels?: Partial<Leaderboard04Labels>
}

const defaultLabels: Leaderboard04Labels = {
  tiers: 'Tiers',
  yourRank: 'Your rank',
  rating: 'SR',
  promotion: 'Promotion to',
  toGo: (points: number) => `${points} SR to go`,
  top: 'Top',
  share: 'Players',
  range: 'Rating',
  reward: 'Reward',
  nearby: 'Around you',
  you: 'You',
  maxed: 'Highest tier reached',
}

const defaultTiers: Leaderboard04Tier[] = [
  {
    id: 'bronze',
    name: 'Bronze',
    min: 0,
    share: 0.18,
    color: 'oklch(0.62 0.11 50)',
    reward: 'Bronze emblem',
  },
  {
    id: 'silver',
    name: 'Silver',
    min: 1000,
    share: 0.26,
    color: 'oklch(0.78 0.02 250)',
    reward: 'Silver banner',
  },
  {
    id: 'gold',
    name: 'Gold',
    min: 1400,
    share: 0.24,
    color: 'oklch(0.8 0.15 85)',
    reward: 'Gold weapon charm',
  },
  {
    id: 'platinum',
    name: 'Platinum',
    min: 1800,
    share: 0.17,
    color: 'oklch(0.78 0.09 190)',
    reward: 'Platinum trail',
  },
  {
    id: 'diamond',
    name: 'Diamond',
    min: 2200,
    share: 0.1,
    color: 'oklch(0.7 0.15 255)',
    reward: 'Diamond outfit',
  },
  {
    id: 'master',
    name: 'Master',
    min: 2600,
    share: 0.04,
    color: 'oklch(0.62 0.2 305)',
    reward: 'Master title',
  },
  {
    id: 'legend',
    name: 'Legend',
    min: 3000,
    share: 0.01,
    color: 'oklch(0.65 0.22 25)',
    reward: 'Animated Legend frame',
  },
]

const defaultNearby: Leaderboard04Neighbor[] = [
  { id: 'vex', name: 'Vex', rating: 2421 },
  { id: 'lumen', name: 'Lumen', rating: 2398 },
  { id: 'kairo', name: 'Kairo', rating: 2362 },
  { id: 'ashen', name: 'Ashen', rating: 2331 },
  { id: 'pyrex', name: 'Pyrex', rating: 2304 },
]

const numerals = ['I', 'II', 'III', 'IV', 'V']

/** A shield cut from a hexagon, the shape most ranked emblems share. */
const emblem = '[clip-path:polygon(50%_0,100%_22%,100%_70%,50%_100%,0_70%,0_22%)]'

/** Corners cut at 45°: the shape of a game's menu rather than a web app's. */
const cut =
  '[clip-path:polygon(8px_0,100%_0,100%_calc(100%_-_8px),calc(100%_-_8px)_100%,0_100%,0_8px)]'

const touch =
  'pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))]'

/** Where a rating sits: its tier, its division and the next step up. */
function place(tiers: Leaderboard04Tier[], rating: number, divisions: number) {
  const index = Math.max(0, tiers.filter((t) => rating >= t.min).length - 1)
  const tier = tiers[index] as Leaderboard04Tier
  const next = tiers[index + 1]
  if (!next)
    return { index, tier, division: '', from: tier.min, to: undefined, nextName: undefined }
  const size = (next.min - tier.min) / divisions
  const step = Math.min(divisions - 1, Math.floor((rating - tier.min) / size))
  const name = (d: number) => (divisions > 1 ? numerals[divisions - 1 - d] : '')
  const last = step === divisions - 1
  return {
    index,
    tier,
    division: name(step) ?? '',
    from: tier.min + step * size,
    to: tier.min + (step + 1) * size,
    nextName: last ? next.name : `${tier.name} ${name(step + 1)}`,
  }
}

const percent = (n: number) => Math.round(n * 1000) / 10

/**
 * A ranked ladder from the first tier to the last. The reader sees their emblem, tier and
 * division, how far the next promotion is, what share of players sit above them and who is
 * around them. Every tier can be picked to see its rating range, how many players reach it
 * and what it earns.
 */
function Leaderboard04({
  title = 'Competitive ranks',
  description = 'Season 04 · Placement complete',
  tiers = defaultTiers,
  rating = 2347,
  divisions = 3,
  nearby = defaultNearby,
  labels: labelsProp,
  className,
  ...props
}: Leaderboard04Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const you = place(tiers, rating, divisions)
  const [picked, setPicked] = React.useState(you.tier.id)
  const shown = tiers.find((t) => t.id === picked) ?? you.tier
  const shownIndex = tiers.indexOf(shown)
  const shownEnd = tiers[shownIndex + 1]?.min
  // Players in the tiers above, plus the part of the reader's own tier above their rating.
  const yourEnd = tiers[you.index + 1]?.min
  const above =
    tiers.slice(you.index + 1).reduce((sum, t) => sum + t.share, 0) +
    (yourEnd ? you.tier.share * ((yourEnd - rating) / (yourEnd - you.tier.min)) : 0)
  const progress = you.to ? ((rating - you.from) / (you.to - you.from)) * 100 : 100
  const ladder = [...nearby, { id: '', name: labels.you, rating }].sort(
    (a, b) => b.rating - a.rating,
  )
  const widest = Math.max(...tiers.map((t) => t.share), 0.01)

  return (
    <section
      data-slot="block-leaderboard-04"
      aria-labelledby={`${id}-title`}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-5xl px-4 py-12 @xl:px-6 @3xl:py-16">
        <h2 id={`${id}-title`} className="font-black text-title uppercase italic tracking-tight">
          {title}
        </h2>
        {description && (
          <p className="mt-1 font-mono text-muted-foreground text-xs uppercase tracking-[0.2em]">
            {description}
          </p>
        )}

        {/* The ladder: a line through every emblem, lit up to the reader's tier. */}
        <div className="relative mt-10">
          <span aria-hidden="true" className="absolute inset-x-[7%] top-5 h-0.5 bg-border" />
          <span
            aria-hidden="true"
            className="absolute top-5 left-[7%] h-0.5 bg-primary shadow-[0_0_8px_var(--primary)]"
            style={{ width: `${(you.index / Math.max(tiers.length - 1, 1)) * 86}%` }}
          />
          <ul
            aria-label={labels.tiers}
            className="relative grid"
            style={{ gridTemplateColumns: `repeat(${tiers.length}, minmax(0, 1fr))` }}
          >
            {tiers.map((tier, i) => {
              const mine = i === you.index
              const selected = tier.id === shown.id
              return (
                <li key={tier.id} className="flex justify-center">
                  <button
                    type="button"
                    aria-pressed={selected}
                    aria-current={mine ? 'true' : undefined}
                    onClick={() => setPicked(tier.id)}
                    className={cn(
                      'group relative flex flex-col items-center gap-2 rounded-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
                      touch,
                    )}
                  >
                    <span
                      className={cn(
                        'grid size-10 place-items-center transition-transform group-hover:scale-110 motion-reduce:transition-none',
                        emblem,
                        i > you.index && 'opacity-40 saturate-50',
                        selected && 'scale-110',
                        mine && 'drop-shadow-[0_0_10px_var(--primary)]',
                      )}
                      style={{
                        background: `linear-gradient(160deg, color-mix(in oklab, ${tier.color} 70%, white), ${tier.color} 55%, color-mix(in oklab, ${tier.color} 60%, black))`,
                      }}
                    >
                      <ShieldIcon aria-hidden="true" className="size-4 text-black/50" />
                    </span>
                    <span
                      className={cn(
                        'sr-only font-mono text-[11px] uppercase tracking-wider @2xl:not-sr-only',
                        selected ? 'font-bold text-foreground' : 'text-muted-foreground',
                      )}
                    >
                      {tier.name}
                    </span>
                    <span
                      aria-hidden="true"
                      className={cn(
                        'h-0.5 w-6 bg-primary transition-opacity',
                        selected ? 'opacity-100' : 'opacity-0',
                      )}
                    />
                  </button>
                </li>
              )
            })}
          </ul>
        </div>

        <div className="mt-8 grid gap-4 @2xl:grid-cols-2">
          <div className={cn('relative overflow-hidden border bg-card p-5 @lg:p-6', cut)}>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -top-16 -right-16 size-48 rounded-full opacity-25 blur-3xl"
              style={{ background: you.tier.color }}
            />
            <p className="font-mono text-muted-foreground text-xs uppercase tracking-[0.2em]">
              {labels.yourRank}
            </p>
            <div className="mt-3 flex items-center gap-4">
              <span
                aria-hidden="true"
                className={cn('grid size-16 shrink-0 place-items-center', emblem)}
                style={{
                  background: `linear-gradient(160deg, color-mix(in oklab, ${you.tier.color} 70%, white), ${you.tier.color} 55%, color-mix(in oklab, ${you.tier.color} 60%, black))`,
                }}
              >
                <span className="font-black font-mono text-black/60 text-lg">{you.division}</span>
              </span>
              <div className="min-w-0">
                <p className="font-black text-2xl uppercase italic tracking-tight">
                  {you.tier.name} {you.division}
                </p>
                <p className="font-mono text-muted-foreground text-sm tabular-nums">
                  <NumberTicker value={rating} format={false} /> {labels.rating}
                  <span aria-hidden="true"> · </span>
                  <span className="text-foreground">
                    {labels.top} {percent(above)}%
                  </span>
                </p>
              </div>
            </div>
            <div className="mt-6">
              {you.to && you.nextName ? (
                <>
                  <div className="mb-2 flex items-center justify-between gap-2 text-xs">
                    <span
                      id={`${id}-promo`}
                      className="inline-flex items-center gap-1 font-mono uppercase tracking-wider"
                    >
                      <ChevronsUpIcon aria-hidden="true" className="size-3.5 text-primary" />
                      {labels.promotion} {you.nextName}
                    </span>
                    <span className="font-mono text-muted-foreground tabular-nums">
                      {labels.toGo(Math.ceil(you.to - rating))}
                    </span>
                  </div>
                  <Progress
                    aria-labelledby={`${id}-promo`}
                    value={Math.round(progress)}
                    className="h-2.5 rounded-none bg-muted [&>[data-slot=progress-indicator]]:shadow-[0_0_12px_var(--primary)]"
                  />
                </>
              ) : (
                <p className="font-mono text-primary text-xs uppercase tracking-wider">
                  {labels.maxed}
                </p>
              )}
            </div>
            {ladder.length > 1 && (
              <div className="mt-6">
                <p className="font-mono text-muted-foreground text-xs uppercase tracking-[0.2em]">
                  {labels.nearby}
                </p>
                <ol className="mt-2 divide-y">
                  {ladder.map((p) => {
                    const mine = p.id === ''
                    return (
                      <li
                        key={p.id || 'you'}
                        aria-current={mine ? 'true' : undefined}
                        className={cn(
                          'flex items-center justify-between gap-2 px-2 py-1.5 text-sm',
                          mine && 'bg-primary/10 font-bold shadow-[inset_3px_0_0_var(--primary)]',
                        )}
                      >
                        <span className="truncate">{p.name}</span>
                        <span className="font-mono tabular-nums">
                          {p.rating.toLocaleString('en')}
                        </span>
                      </li>
                    )
                  })}
                </ol>
              </div>
            )}
          </div>

          <div className={cn('border bg-card p-5 @lg:p-6', cut)}>
            <div aria-live="polite">
              <p className="font-black text-xl uppercase italic tracking-tight">{shown.name}</p>
              <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
                <div>
                  <dt className="font-mono text-muted-foreground text-xs uppercase tracking-wider">
                    {labels.range}
                  </dt>
                  <dd className="font-mono tabular-nums">
                    {shown.min.toLocaleString('en')}
                    {shownEnd ? `–${(shownEnd - 1).toLocaleString('en')}` : '+'}
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-muted-foreground text-xs uppercase tracking-wider">
                    {labels.share}
                  </dt>
                  <dd className="font-mono tabular-nums">{percent(shown.share)}%</dd>
                </div>
                {shown.reward && (
                  <div className="col-span-2">
                    <dt className="font-mono text-muted-foreground text-xs uppercase tracking-wider">
                      {labels.reward}
                    </dt>
                    <dd>{shown.reward}</dd>
                  </div>
                )}
              </dl>
            </div>
            {/* How players spread over the tiers; the table above says the same for the picked one. */}
            <div aria-hidden="true" className="mt-6 flex h-32 items-end gap-1.5">
              {tiers.map((tier, i) => (
                <span key={tier.id} className="flex h-full flex-1 flex-col justify-end gap-1">
                  {i === you.index && (
                    <span className="text-center font-bold font-mono text-[10px] text-primary uppercase">
                      {labels.you}
                    </span>
                  )}
                  <span
                    className={cn(
                      'w-full transition-opacity',
                      tier.id === shown.id ? 'opacity-100' : 'opacity-35',
                    )}
                    style={{
                      height: `${Math.max((tier.share / widest) * 100, 4)}%`,
                      background: tier.color,
                    }}
                  />
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export { Leaderboard04 }
