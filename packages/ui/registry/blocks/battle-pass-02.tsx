'use client'

import {
  CarIcon,
  CheckIcon,
  CoinsIcon,
  CrownIcon,
  FlagIcon,
  GemIcon,
  LockIcon,
  MusicIcon,
  PaletteIcon,
  ShirtIcon,
  SparklesIcon,
} from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { ConfettiButton } from '@/components/ui/confetti'
import { cn } from '@/lib/utils'

export type PassRarity = 'common' | 'rare' | 'epic' | 'legendary'

export interface SeasonStop {
  level: number
  name: string
  rarity: PassRarity
  icon?: React.ReactNode
}

export interface BattlePass02Labels {
  tier: string
  xp: string
  claim: string
  claimed: string
  ready: string
  next: string
  locked: string
  toGo: string
  reach: string
  map: string
  rarity: Record<PassRarity, string>
}

export interface BattlePass02Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  season?: string
  title?: React.ReactNode
  /** The highest tier reached. */
  tier?: number
  /** Experience earned towards the next tier, out of `xpPerTier`. */
  xp?: number
  xpPerTier?: number
  /** One stop per tier, from the first. Every fifth is drawn bigger, as a milestone. */
  stops?: SeasonStop[]
  /** Levels already claimed. Default every reached tier but the last two, left to claim. */
  claimed?: number[]
  /** Called when a reached reward is claimed. */
  onClaim?: (stop: SeasonStop) => void
  labels?: Partial<BattlePass02Labels>
}

const defaultLabels: BattlePass02Labels = {
  tier: 'Tier',
  xp: 'Experience to the next tier',
  claim: 'Claim',
  claimed: 'Claimed',
  ready: 'Ready to claim',
  next: 'Next up',
  locked: 'Locked',
  toGo: 'XP to go',
  reach: 'Reach this tier to unlock it',
  map: 'Season map',
  rarity: { common: 'Common', rare: 'Rare', epic: 'Epic', legendary: 'Legendary' },
}

/** The theme's chart colors stand in for the rarities, so they follow any theme. */
const rarityColor: Record<PassRarity, string> = {
  common: 'var(--muted-foreground)',
  rare: 'var(--chart-1)',
  epic: 'var(--chart-4)',
  legendary: 'var(--chart-3)',
}

const everyday: [string, React.ReactNode][] = [
  ['200 credits', <CoinsIcon key="i" />],
  ['Chrome wrap', <PaletteIcon key="i" />],
  ['Night runner', <ShirtIcon key="i" />],
  ['Glitch emote', <SparklesIcon key="i" />],
  ['Synthwave track', <MusicIcon key="i" />],
  ['Holo banner', <FlagIcon key="i" />],
]

/** Twenty tiers: a milestone every fifth, a car every tenth. */
const defaultStops: SeasonStop[] = Array.from({ length: 20 }, (_, i) => {
  const level = i + 1
  const [name, icon] = everyday[i % everyday.length] as [string, React.ReactNode]
  if (level % 10 === 0)
    return { level, name: `Drift car Mk ${level / 10}`, rarity: 'legendary', icon: <CarIcon /> }
  if (level % 5 === 0) return { level, name: 'Crown banner', rarity: 'epic', icon: <CrownIcon /> }
  return { level, name, rarity: level % 3 === 0 ? 'rare' : 'common', icon: icon ?? <GemIcon /> }
})

/** Height of one tier on the map, in pixels. */
const ROW = 96

/** How far across the map a stop sits, in percent: a gentle zigzag up the climb. */
const across = (i: number) => 50 + 28 * Math.sin(i * 0.9)

type State = 'claimed' | 'ready' | 'next' | 'locked'

/**
 * A season pass drawn as a map you climb: one stop per tier on a winding path, lit up to the
 * tier reached. Pick a stop to see its reward, and claim what is reached. The arrow keys walk
 * the path.
 */
function BattlePass02({
  season = 'Season 04',
  title = 'The climb',
  tier = 7,
  xp = 1200,
  xpPerTier = 2000,
  stops = defaultStops,
  claimed: claimedProp,
  onClaim,
  labels: labelsProp,
  className,
  ...props
}: BattlePass02Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const [claimed, setClaimed] = React.useState(
    () => new Set(claimedProp ?? stops.filter((s) => s.level <= tier - 2).map((s) => s.level)),
  )
  const stateOf = (s: SeasonStop): State =>
    s.level > tier + 1
      ? 'locked'
      : s.level === tier + 1
        ? 'next'
        : claimed.has(s.level)
          ? 'claimed'
          : 'ready'
  const [selected, setSelected] = React.useState(
    () =>
      (
        stops.find((s) => s.level <= tier && !claimed.has(s.level)) ??
        stops.find((s) => s.level === tier + 1) ??
        stops[0]
      )?.level,
  )
  const map = React.useRef<HTMLDivElement>(null)
  const count = stops.length
  const height = count * ROW
  // The list is reversed on screen, so the first tier sits at the bottom.
  const y = (i: number) => height - (i + 0.5) * ROW

  // Start with the picked stop in the middle of the map.
  React.useEffect(() => {
    const box = map.current
    const node = box?.querySelector<HTMLElement>('[aria-pressed=true]')
    if (!box || !node) return
    const top = node.getBoundingClientRect().top - box.getBoundingClientRect().top
    box.scrollTop += top - box.clientHeight / 2
  }, [])

  const pick = (level: number) => {
    setSelected(level)
    map.current?.querySelector<HTMLElement>(`[data-level="${level}"]`)?.focus()
  }

  const onKeyDown = (e: React.KeyboardEvent, i: number) => {
    const to =
      e.key === 'ArrowUp' || e.key === 'ArrowRight'
        ? i + 1
        : e.key === 'ArrowDown' || e.key === 'ArrowLeft'
          ? i - 1
          : e.key === 'Home'
            ? 0
            : e.key === 'End'
              ? count - 1
              : null
    if (to === null) return
    e.preventDefault()
    const stop = stops[Math.max(0, Math.min(count - 1, to))]
    if (stop) pick(stop.level)
  }

  const claim = (stop: SeasonStop) => {
    setClaimed((prev) => new Set(prev).add(stop.level))
    onClaim?.(stop)
    // The claim button goes away with the claim; the stop takes focus and says it is claimed.
    pick(stop.level)
  }

  const current = stops.find((s) => s.level === selected)
  const currentState = current && stateOf(current)
  const last = stops[count - 1]?.level ?? 0
  const describe = (s: SeasonStop) => {
    const state = stateOf(s)
    const word =
      state === 'claimed'
        ? labels.claimed
        : state === 'ready'
          ? labels.ready
          : state === 'next'
            ? labels.next
            : labels.locked
    return `${labels.tier} ${s.level}: ${s.name}, ${labels.rarity[s.rarity]}, ${word}`
  }

  return (
    <section
      data-slot="block-battle-pass-02"
      aria-labelledby={`${id}-title`}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-5xl px-6 py-12">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="font-mono text-primary text-xs uppercase tracking-[0.25em]">{season}</p>
            <h2
              id={`${id}-title`}
              className="mt-1 font-black text-[clamp(2.25rem,7cqi,3.5rem)] uppercase italic leading-none tracking-tighter"
            >
              {title}
            </h2>
          </div>
          <div className="w-full max-w-64 space-y-1.5">
            <p className="flex items-baseline justify-between font-mono text-muted-foreground text-xs uppercase tracking-[0.2em]">
              <span>
                {labels.tier}{' '}
                <span className="font-black text-2xl text-foreground tabular-nums">{tier}</span>/
                {last}
              </span>
              <span className="tabular-nums">
                {xp.toLocaleString('en')} / {xpPerTier.toLocaleString('en')}
              </span>
            </p>
            <div
              role="progressbar"
              aria-label={labels.xp}
              aria-valuemin={0}
              aria-valuemax={xpPerTier}
              aria-valuenow={xp}
              className="h-2 -skew-x-12 bg-muted"
            >
              <div
                className="h-full bg-primary shadow-[0_0_10px_-1px_var(--primary)]"
                style={{ width: `${(Math.min(xp, xpPerTier) / xpPerTier) * 100}%` }}
              />
            </div>
          </div>
        </div>

        <div className="mt-8 grid gap-4 @3xl:grid-cols-[1fr_17rem]">
          <div
            ref={map}
            className="relative h-[30rem] overflow-y-auto border bg-card [mask-image:linear-gradient(to_bottom,transparent,#000_3rem,#000_calc(100%_-_3rem),transparent)] [scrollbar-width:thin]"
          >
            <div
              className="relative bg-[linear-gradient(var(--border)_1px,transparent_1px),linear-gradient(90deg,var(--border)_1px,transparent_1px)] bg-[size:32px_32px]"
              style={{ height }}
            >
              {/* Stretched across the width, so the curves keep their x in percent like the stops. */}
              <svg
                aria-hidden="true"
                className="absolute inset-0 size-full overflow-visible"
                viewBox={`0 0 100 ${height}`}
                preserveAspectRatio="none"
              >
                {stops.slice(1).map((s, i) => {
                  const [x1, y1, x2, y2] = [across(i), y(i), across(i + 1), y(i + 1)]
                  const mid = (y1 + y2) / 2
                  const lit = s.level <= tier
                  return (
                    <path
                      key={s.level}
                      d={`M${x1} ${y1}C${x1} ${mid} ${x2} ${mid} ${x2} ${y2}`}
                      fill="none"
                      vectorEffect="non-scaling-stroke"
                      strokeWidth={lit ? 4 : 2}
                      strokeDasharray={lit ? undefined : '6 6'}
                      className={cn(
                        lit
                          ? 'stroke-primary drop-shadow-[0_0_6px_var(--primary)]'
                          : 'stroke-muted-foreground/40',
                      )}
                    />
                  )
                })}
              </svg>

              <ol aria-label={labels.map} className="relative flex flex-col-reverse">
                {stops.map((s, i) => {
                  const state = stateOf(s)
                  const big = s.level % 5 === 0
                  const x = across(i)
                  return (
                    <li key={s.level} className="relative" style={{ height: ROW }}>
                      <button
                        type="button"
                        data-level={s.level}
                        aria-label={describe(s)}
                        aria-pressed={s.level === selected}
                        tabIndex={s.level === selected ? 0 : -1}
                        onClick={() => setSelected(s.level)}
                        onKeyDown={(e) => onKeyDown(e, i)}
                        style={
                          {
                            left: `${x}%`,
                            '--rarity': rarityColor[s.rarity],
                          } as React.CSSProperties
                        }
                        className={cn(
                          'group/stop absolute top-1/2 flex -translate-x-1/2 -translate-y-1/2 rotate-45 items-center justify-center border-2 outline-none transition-[box-shadow,transform] duration-200 focus-visible:ring-[3px] focus-visible:ring-ring/50 motion-reduce:transition-none',
                          big ? 'size-16' : 'size-12',
                          state === 'locked'
                            ? 'border-border bg-muted text-muted-foreground'
                            : 'border-(--rarity) bg-[color-mix(in_oklab,var(--rarity)_22%,var(--card))] text-(--rarity)',
                          state === 'ready' && 'shadow-[0_0_24px_-2px_var(--rarity)]',
                          state === 'next' && 'border-dashed',
                          s.level === selected &&
                            'scale-110 outline-2 outline-foreground outline-offset-4 outline-solid',
                        )}
                      >
                        {state === 'ready' && (
                          <span
                            aria-hidden="true"
                            className="absolute inset-0 border-2 border-(--rarity) motion-safe:animate-ping"
                          />
                        )}
                        <span
                          aria-hidden="true"
                          className={cn(
                            '-rotate-45',
                            big ? '[&_svg]:size-7' : '[&_svg]:size-5',
                            state === 'locked' && 'opacity-50',
                          )}
                        >
                          {s.icon}
                        </span>
                        {(state === 'claimed' || state === 'locked') && (
                          <span
                            aria-hidden="true"
                            className={cn(
                              'absolute -top-1.5 -right-1.5 flex size-5 -rotate-45 items-center justify-center',
                              state === 'claimed'
                                ? 'bg-chart-2 text-background'
                                : 'bg-background text-muted-foreground',
                            )}
                          >
                            {state === 'claimed' ? (
                              <CheckIcon className="size-3" />
                            ) : (
                              <LockIcon className="size-3" />
                            )}
                          </span>
                        )}
                      </button>
                      <span
                        aria-hidden="true"
                        className={cn(
                          'absolute top-1/2 -translate-y-1/2 font-bold font-mono text-xs tabular-nums',
                          s.level <= tier ? 'text-primary' : 'text-muted-foreground',
                        )}
                        // On the side of the stop with more room.
                        style={
                          x > 50
                            ? { right: `calc(${100 - x}% + ${big ? 3.5 : 3.25}rem)` }
                            : { left: `calc(${x}% + ${big ? 3.5 : 3.25}rem)` }
                        }
                      >
                        {String(s.level).padStart(2, '0')}
                      </span>
                    </li>
                  )
                })}
              </ol>
            </div>
          </div>

          {current && (
            <aside
              style={{ '--rarity': rarityColor[current.rarity] } as React.CSSProperties}
              className="relative flex flex-col items-center gap-3 overflow-hidden border border-t-2 border-t-(--rarity) bg-[linear-gradient(to_bottom,color-mix(in_oklab,var(--rarity)_22%,transparent),transparent_60%)] bg-card p-6 text-center"
            >
              <p className="font-mono text-muted-foreground text-xs uppercase tracking-[0.2em]">
                {labels.tier} {current.level}
              </p>
              <span
                aria-hidden="true"
                className="flex size-20 items-center justify-center text-(--rarity) drop-shadow-[0_0_16px_var(--rarity)] [&_svg]:size-12"
              >
                {current.icon}
              </span>
              <div>
                <p className="font-black text-xl uppercase italic tracking-tight">{current.name}</p>
                <p className="font-mono text-(--rarity) text-xs uppercase tracking-[0.2em]">
                  {labels.rarity[current.rarity]}
                </p>
              </div>
              <div className="mt-auto w-full pt-2">
                {currentState === 'ready' ? (
                  <ConfettiButton
                    asChild
                    options={{ colors: [rarityColor[current.rarity], 'var(--primary)'] }}
                  >
                    <Button
                      onClick={() => claim(current)}
                      className="h-11 w-full font-bold uppercase tracking-wider shadow-[0_0_24px_-6px_var(--primary)]"
                    >
                      {labels.claim} {current.name}
                    </Button>
                  </ConfettiButton>
                ) : currentState === 'claimed' ? (
                  <p className="inline-flex items-center gap-2 font-bold text-chart-2 text-sm uppercase tracking-wider">
                    <CheckIcon aria-hidden="true" className="size-4" />
                    {labels.claimed}
                  </p>
                ) : currentState === 'next' ? (
                  <p className="font-mono text-muted-foreground text-xs uppercase tracking-[0.2em]">
                    <span className="text-foreground tabular-nums">
                      {Math.max(0, xpPerTier - xp).toLocaleString('en')}
                    </span>{' '}
                    {labels.toGo}
                  </p>
                ) : (
                  <p className="inline-flex items-center gap-2 text-muted-foreground text-sm">
                    <LockIcon aria-hidden="true" className="size-4" />
                    {labels.reach}
                  </p>
                )}
              </div>
            </aside>
          )}
        </div>
      </div>
    </section>
  )
}

export { BattlePass02 }
