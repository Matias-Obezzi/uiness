'use client'

import {
  CrosshairIcon,
  EyeOffIcon,
  FlameIcon,
  GhostIcon,
  LockIcon,
  RocketIcon,
  ShieldIcon,
  SkullIcon,
  SwordsIcon,
  TrophyIcon,
  ZapIcon,
} from 'lucide-react'
import * as React from 'react'
import { Gauge } from '@/components/ui/gauge'
import { GlowBorder } from '@/components/ui/glow-border'
import { SegmentedControl, SegmentedControlItem } from '@/components/ui/segmented-control'
import { cn } from '@/lib/utils'

export interface Achievement {
  id: string
  name: string
  description: string
  icon?: React.ReactNode
  /** Share of all players who have it, 0 to 100. Sets its rarity. */
  percent: number
  points?: number
  /** When it was unlocked, as already written text. Unset means locked. */
  unlockedAt?: string
  /** How far along a locked one is. */
  progress?: { value: number; max: number }
  /** Name and description stay hidden until it is unlocked. */
  secret?: boolean
}

type Tier = 'common' | 'rare' | 'epic' | 'legendary'
type Filter = 'all' | 'unlocked' | 'locked'

export interface Player05Labels {
  filter: string
  all: string
  unlocked: string
  locked: string
  completion: string
  points: string
  rarest: string
  secret: string
  secretDescription: string
  /** Under each achievement: how many players have it. */
  players: (percent: number) => string
  unlockedOn: (when: string) => string
  tier: Record<Tier, string>
}

export interface Player05Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  title?: React.ReactNode
  description?: React.ReactNode
  achievements?: Achievement[]
  labels?: Partial<Player05Labels>
}

const defaultLabels: Player05Labels = {
  filter: 'Show',
  all: 'All',
  unlocked: 'Unlocked',
  locked: 'Locked',
  completion: 'Completion',
  points: 'pts',
  rarest: 'Rarest unlocked',
  secret: 'Secret achievement',
  secretDescription: 'Keep playing to find out.',
  players: (percent: number) => `${percent}% of players`,
  unlockedOn: (when: string) => `Unlocked ${when}`,
  tier: { common: 'Common', rare: 'Rare', epic: 'Very rare', legendary: 'Ultra rare' },
}

const defaultAchievements: Achievement[] = [
  {
    id: 'ghost',
    name: 'Ghost',
    description: 'Win a round without being seen.',
    icon: <GhostIcon />,
    percent: 1.2,
    points: 100,
    unlockedAt: 'Nov 28',
  },
  {
    id: 'ace',
    name: 'Ace',
    description: 'Take out a whole team alone.',
    icon: <CrosshairIcon />,
    percent: 8.4,
    points: 50,
    unlockedAt: 'Oct 3',
  },
  {
    id: 'streak',
    name: 'On fire',
    description: 'Win ten matches in a row.',
    icon: <FlameIcon />,
    percent: 21.6,
    points: 25,
    unlockedAt: 'Sep 14',
  },
  {
    id: 'first',
    name: 'First blood',
    description: 'Get the first elimination of a match.',
    icon: <SwordsIcon />,
    percent: 74.3,
    points: 10,
    unlockedAt: 'Aug 2',
  },
  {
    id: 'wall',
    name: 'The wall',
    description: 'Block 500 shots with your shield.',
    icon: <ShieldIcon />,
    percent: 33.1,
    points: 25,
    progress: { value: 412, max: 500 },
  },
  {
    id: 'reaper',
    name: 'Reaper',
    description: 'Reach 10,000 eliminations.',
    icon: <SkullIcon />,
    percent: 4.7,
    points: 100,
    progress: { value: 6820, max: 10000 },
  },
  {
    id: 'speed',
    name: 'Overclocked',
    description: 'Finish a match in under five minutes.',
    icon: <ZapIcon />,
    percent: 12.9,
    points: 50,
    progress: { value: 0, max: 1 },
  },
  {
    id: 'moon',
    name: 'Moonshot',
    description: 'Land a jump pad kill from the other side of the map.',
    icon: <RocketIcon />,
    percent: 0.6,
    points: 100,
    secret: true,
  },
  {
    id: 'champion',
    name: 'Champion',
    description: 'Reach Master rank.',
    icon: <TrophyIcon />,
    percent: 2.3,
    points: 100,
    progress: { value: 2184, max: 3000 },
  },
]

const tierOf = (percent: number): Tier =>
  percent < 5 ? 'legendary' : percent < 15 ? 'epic' : percent < 40 ? 'rare' : 'common'

const tierColor: Record<Tier, string> = {
  common: 'var(--muted-foreground)',
  rare: 'var(--chart-1)',
  epic: 'var(--chart-4)',
  legendary: 'var(--chart-3)',
}

const hexagon = '[clip-path:polygon(25%_4%,75%_4%,100%_50%,75%_96%,25%_96%,0_50%)]'

/**
 * An achievements wall: completion on a ring with the points earned, the rarest one unlocked
 * in a glowing frame, and every achievement with how many players have it, from common to ultra
 * rare. Locked ones show how far along they are; secret ones keep their name until unlocked.
 */
function Player05({
  title = 'Achievements',
  description = 'Every feat in Neon Drift, and how few players have pulled it off.',
  achievements = defaultAchievements,
  labels: labelsProp,
  className,
  ...props
}: Player05Props) {
  const labels = {
    ...defaultLabels,
    ...labelsProp,
    tier: { ...defaultLabels.tier, ...labelsProp?.tier },
  }
  const id = React.useId()
  const [filter, setFilter] = React.useState<Filter>('all')

  const unlocked = achievements.filter((a) => a.unlockedAt)
  const count: Record<Filter, number> = {
    all: achievements.length,
    unlocked: unlocked.length,
    locked: achievements.length - unlocked.length,
  }
  const earned = unlocked.reduce((sum, a) => sum + (a.points ?? 0), 0)
  const total = achievements.reduce((sum, a) => sum + (a.points ?? 0), 0)
  const rarest = unlocked.reduce<Achievement | undefined>(
    (best, a) => (!best || a.percent < best.percent ? a : best),
    undefined,
  )
  const shown = achievements.filter((a) =>
    filter === 'all' ? true : filter === 'unlocked' ? !!a.unlockedAt : !a.unlockedAt,
  )

  return (
    <section
      data-slot="block-player-05"
      aria-labelledby={title ? `${id}-title` : undefined}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-5xl px-6 py-12">
        <div className="grid items-center gap-6 @3xl:grid-cols-[1fr_auto_auto]">
          <div>
            {title && (
              <h2
                id={`${id}-title`}
                className="font-black text-3xl uppercase italic tracking-tight @md:text-4xl"
              >
                {title}
              </h2>
            )}
            {description && <p className="mt-2 max-w-md text-muted-foreground">{description}</p>}
          </div>

          {achievements.length > 0 && (
            <div className="flex items-center gap-4">
              <Gauge
                variant="ring"
                size={96}
                thickness={10}
                value={Math.round((unlocked.length / achievements.length) * 100)}
                formatValue={(v) => `${Math.round(v)}%`}
                color="var(--primary)"
                label={labels.completion}
              />
              {total > 0 && (
                <p className="font-mono text-sm tabular-nums">
                  <span className="block font-bold text-2xl">{earned.toLocaleString('en')}</span>
                  <span className="text-muted-foreground">
                    / {total.toLocaleString('en')} {labels.points}
                  </span>
                </p>
              )}
            </div>
          )}

          {rarest && (
            <GlowBorder className="w-full @3xl:w-64">
              <div
                style={{ '--tier': tierColor[tierOf(rarest.percent)] } as React.CSSProperties}
                className="flex items-center gap-3 rounded-lg bg-card p-3"
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    'flex size-12 shrink-0 items-center justify-center bg-(--tier) text-background [&_svg]:size-5',
                    hexagon,
                  )}
                >
                  {rarest.icon ?? <TrophyIcon />}
                </span>
                <span className="min-w-0">
                  <span className="block font-mono text-[10px] text-muted-foreground uppercase tracking-[0.2em]">
                    {labels.rarest}
                  </span>
                  <span className="block truncate font-bold">{rarest.name}</span>
                  <span className="block font-mono text-(--tier) text-xs">
                    {labels.players(rarest.percent)}
                  </span>
                </span>
              </div>
            </GlowBorder>
          )}
        </div>

        <SegmentedControl
          aria-label={labels.filter}
          value={filter}
          onValueChange={(value) => value && setFilter(value as Filter)}
          size="sm"
          className="mt-8"
        >
          {(['all', 'unlocked', 'locked'] as const).map((f) => (
            <SegmentedControlItem key={f} value={f}>
              {labels[f]}
              <span className="font-mono text-muted-foreground tabular-nums">{count[f]}</span>
            </SegmentedControlItem>
          ))}
        </SegmentedControl>

        <ul className="mt-4 grid gap-2 @md:grid-cols-2 @3xl:grid-cols-3">
          {shown.map((a) => {
            const open = !!a.unlockedAt
            const hidden = a.secret && !open
            const tier = tierOf(a.percent)
            return (
              <li
                key={a.id}
                style={{ '--tier': tierColor[tier] } as React.CSSProperties}
                className={cn(
                  'relative flex gap-3 overflow-hidden border p-3',
                  open
                    ? 'border-(--tier)/40 bg-[linear-gradient(110deg,color-mix(in_oklab,var(--tier)_14%,transparent),transparent_60%)]'
                    : 'border-dashed bg-muted/20',
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    'relative flex size-12 shrink-0 items-center justify-center [&_svg]:size-5',
                    hexagon,
                    open
                      ? 'bg-(--tier) text-background shadow-[0_0_20px_var(--tier)]'
                      : 'bg-muted text-muted-foreground',
                  )}
                >
                  {hidden ? <EyeOffIcon /> : open ? (a.icon ?? <TrophyIcon />) : <LockIcon />}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className={cn('truncate font-bold', !open && 'text-muted-foreground')}>
                      {hidden ? labels.secret : a.name}
                    </p>
                    {a.points !== undefined && (
                      <span className="shrink-0 font-mono text-muted-foreground text-xs tabular-nums">
                        {a.points} {labels.points}
                      </span>
                    )}
                  </div>
                  <p className="text-muted-foreground text-xs leading-snug">
                    {hidden ? labels.secretDescription : a.description}
                  </p>
                  <span className="sr-only">{open ? labels.unlocked : labels.locked}. </span>
                  {!open && a.progress && (
                    <div className="mt-2 flex items-center gap-2">
                      <span
                        role="progressbar"
                        aria-label={hidden ? labels.secret : a.name}
                        aria-valuemin={0}
                        aria-valuemax={a.progress.max}
                        aria-valuenow={a.progress.value}
                        className="h-1 flex-1 bg-muted"
                      >
                        <span
                          className="block h-full bg-primary"
                          style={{
                            width: `${Math.min(1, a.progress.value / a.progress.max) * 100}%`,
                          }}
                        />
                      </span>
                      <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                        {a.progress.value.toLocaleString('en')}/
                        {a.progress.max.toLocaleString('en')}
                      </span>
                    </div>
                  )}
                  <p className="mt-2 flex flex-wrap items-center gap-x-2 font-mono text-[10px] uppercase tracking-[0.15em]">
                    <span className="text-(--tier)">{labels.tier[tier]}</span>
                    <span className="text-muted-foreground">{labels.players(a.percent)}</span>
                    {open && (
                      <span className="text-muted-foreground">
                        {labels.unlockedOn(a.unlockedAt as string)}
                      </span>
                    )}
                  </p>
                </div>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}

export { Player05 }
