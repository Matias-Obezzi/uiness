'use client'

import type * as React from 'react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Pattern } from '@/components/ui/pattern'
import { RadarChart } from '@/components/ui/radar-chart'
import { cn } from '@/lib/utils'

export interface RivalPlayer {
  name: string
  /** Region or clan, shown after the name. */
  tag?: string
  avatar?: string
  /** Like `Diamond II`. */
  rank?: string
  level?: number
}

export interface RivalAttribute {
  /** Like `Aim`. One corner of the radar. */
  label: string
  /** The first player's score, 0 to 100. */
  a: number
  /** The second player's score, 0 to 100. */
  b: number
}

export interface RivalStat {
  label: string
  a: number
  b: number
  /** Written after each number, like `%`. */
  unit?: string
  /** For figures like deaths, where the smaller number wins the row. */
  lowerWins?: boolean
}

export interface Player02Labels {
  versus: string
  attributes: string
  stats: string
  /** Under the score of their games against each other. */
  meetings: string
  level: string
}

export interface Player02Props extends React.ComponentProps<'section'> {
  /** The two players, left and right. */
  players?: [RivalPlayer, RivalPlayer]
  attributes?: RivalAttribute[]
  stats?: RivalStat[]
  /** Games each one won against the other. */
  record?: { a: number; b: number }
  labels?: Partial<Player02Labels>
}

const defaultLabels: Player02Labels = {
  versus: 'VS',
  attributes: 'Playstyle',
  stats: 'Head to head',
  meetings: 'Meetings won',
  level: 'Level',
}

const defaultPlayers: [RivalPlayer, RivalPlayer] = [
  { name: 'Hexa', tag: 'EU', rank: 'Diamond II', level: 47 },
  { name: 'Vanta', tag: 'NA', rank: 'Diamond I', level: 52 },
]

const defaultAttributes: RivalAttribute[] = [
  { label: 'Aim', a: 86, b: 74 },
  { label: 'Utility', a: 58, b: 81 },
  { label: 'Survival', a: 70, b: 77 },
  { label: 'Clutch', a: 91, b: 62 },
  { label: 'Team', a: 64, b: 88 },
  { label: 'Speed', a: 79, b: 69 },
]

const defaultStats: RivalStat[] = [
  { label: 'K/D', a: 1.84, b: 1.52 },
  { label: 'Win rate', a: 57, b: 61, unit: '%' },
  { label: 'Headshots', a: 34, b: 27, unit: '%' },
  { label: 'Damage / round', a: 162, b: 148 },
  { label: 'Deaths / round', a: 0.62, b: 0.58, lowerWins: true },
  { label: 'Assists', a: 4.1, b: 6.8 },
]

/** The left player in the first chart color, the right one in the fourth, as the chart draws them. */
const side = ['var(--chart-1)', 'var(--chart-4)'] as const

/** Corners cut at 45°: the shape of a game's menu rather than a web app's. */
const cut =
  '[clip-path:polygon(10px_0,100%_0,100%_calc(100%_-_10px),calc(100%_-_10px)_100%,0_100%,0_10px)]'

const hexagon = '[clip-path:polygon(25%_4%,75%_4%,100%_50%,75%_96%,25%_96%,0_50%)]'

function Fighter({
  player,
  color,
  flip,
  level,
}: {
  player: RivalPlayer
  color: string
  flip?: boolean
  level: string
}) {
  return (
    <div
      style={{ '--side': color } as React.CSSProperties}
      className={cn(
        'relative flex min-w-0 flex-col items-center gap-3 overflow-hidden border border-(--side)/40 p-4 text-center @xl:flex-row @xl:p-5',
        'bg-[linear-gradient(var(--dir),color-mix(in_oklab,var(--side)_30%,transparent),transparent_75%)]',
        flip
          ? '[--dir:250deg] @xl:flex-row-reverse @xl:text-right'
          : '[--dir:110deg] @xl:text-left',
      )}
    >
      <Pattern variant="grid" className="text-(--side)/15" />
      <div className={cn('relative shrink-0 bg-(--side) p-0.5', hexagon)}>
        <Avatar className={cn('size-14 rounded-none @xl:size-16', hexagon)}>
          {player.avatar && <AvatarImage src={player.avatar} alt="" />}
          <AvatarFallback className="rounded-none font-black font-mono">
            {player.name.slice(0, 2).toUpperCase()}
          </AvatarFallback>
        </Avatar>
      </div>
      <div className="relative min-w-0">
        <p className="truncate font-black text-lg uppercase italic tracking-tight @xl:text-2xl">
          {player.name}
          {player.tag && (
            <span className="ml-1.5 font-mono font-normal text-muted-foreground text-xs not-italic">
              #{player.tag}
            </span>
          )}
        </p>
        <p
          className={cn(
            'flex flex-wrap justify-center gap-x-2 whitespace-nowrap font-mono text-[10px] text-muted-foreground uppercase tracking-[0.1em] @xl:text-[11px] @xl:tracking-[0.2em]',
            flip ? '@xl:justify-end' : '@xl:justify-start',
          )}
        >
          {player.rank && <span>{player.rank}</span>}
          {player.level !== undefined && <span>{`${level} ${player.level}`}</span>}
        </p>
      </div>
    </div>
  )
}

/**
 * Two players side by side: their playstyles laid over each other on a radar, the score of
 * their games against each other, and bars that meet in the middle for each figure, the winner
 * of every row lit in their color.
 */
function Player02({
  players = defaultPlayers,
  attributes = defaultAttributes,
  stats = defaultStats,
  record = { a: 7, b: 4 },
  labels: labelsProp,
  className,
  ...props
}: Player02Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const [a, b] = players

  return (
    <section
      data-slot="block-player-02"
      aria-label={`${a.name} ${labels.versus} ${b.name}`}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-5xl px-6 py-12">
        <div className="grid grid-cols-[1fr_auto_1fr] items-stretch gap-2 @xl:gap-4">
          <Fighter player={a} color={side[0]} level={labels.level} />
          <div className="flex flex-col items-center justify-center gap-1 px-1">
            <span
              aria-hidden="true"
              className={cn(
                'bg-foreground px-2.5 py-1 font-black text-background text-lg italic @xl:text-2xl',
                cut,
              )}
            >
              {labels.versus}
            </span>
            <span className="font-black font-mono text-xl tabular-nums @xl:text-3xl">
              <span className="text-(--chart-1)">{record.a}</span>
              <span aria-hidden="true" className="text-muted-foreground">
                {' '}
                :{' '}
              </span>
              <span className="sr-only"> – </span>
              <span className="text-(--chart-4)">{record.b}</span>
            </span>
            <span className="max-w-20 text-center font-mono text-[10px] text-muted-foreground uppercase leading-tight tracking-[0.15em]">
              {labels.meetings}
            </span>
          </div>
          <Fighter player={b} color={side[1]} flip level={labels.level} />
        </div>

        <div className="mt-4 grid gap-4 @3xl:grid-cols-2">
          {attributes.length > 0 && (
            <div className="border bg-card p-5">
              <h3 className="font-bold uppercase tracking-wide">{labels.attributes}</h3>
              <RadarChart
                className="mt-3"
                data={attributes as unknown as Record<string, unknown>[]}
                x="label"
                series={[
                  { key: 'a', label: a.name, color: side[0] },
                  { key: 'b', label: b.name, color: side[1] },
                ]}
                height={280}
                yFormat={(v) => String(Math.round(v))}
              />
            </div>
          )}

          {stats.length > 0 && (
            <div className="border bg-card p-5">
              <h3 className="font-bold uppercase tracking-wide">{labels.stats}</h3>
              <ul className="mt-4 space-y-4">
                {stats.map((stat) => {
                  const max = Math.max(stat.a, stat.b) || 1
                  const winner =
                    stat.a === stat.b ? null : stat.a > stat.b !== !!stat.lowerWins ? 0 : 1
                  const value = (n: number) => `${n.toLocaleString('en')}${stat.unit ?? ''}`
                  return (
                    <li key={stat.label}>
                      <span className="sr-only">
                        {`${stat.label}: ${a.name} ${value(stat.a)}, ${b.name} ${value(stat.b)}`}
                      </span>
                      <div aria-hidden="true">
                        <div className="flex items-baseline justify-between gap-3 font-mono text-sm tabular-nums">
                          <span
                            className={cn(
                              winner === 0 ? 'font-bold text-(--chart-1)' : 'text-muted-foreground',
                            )}
                          >
                            {value(stat.a)}
                          </span>
                          <span className="truncate text-[11px] text-muted-foreground uppercase tracking-[0.2em]">
                            {stat.label}
                          </span>
                          <span
                            className={cn(
                              winner === 1 ? 'font-bold text-(--chart-4)' : 'text-muted-foreground',
                            )}
                          >
                            {value(stat.b)}
                          </span>
                        </div>
                        <div className="mt-1.5 grid grid-cols-2 gap-1">
                          {[stat.a, stat.b].map((n, i) => (
                            <span
                              // biome-ignore lint/suspicious/noArrayIndexKey: the two sides are positions
                              key={i}
                              className={cn('flex h-2 bg-muted', i === 0 && 'justify-end')}
                            >
                              <span
                                style={
                                  {
                                    width: `${(n / max) * 100}%`,
                                    '--bar': side[i],
                                  } as React.CSSProperties
                                }
                                className={cn(
                                  'block h-full -skew-x-12 bg-(--bar) transition-[width] duration-700 motion-reduce:transition-none',
                                  winner === i ? 'shadow-[0_0_10px_-1px_var(--bar)]' : 'opacity-40',
                                )}
                              />
                            </span>
                          ))}
                        </div>
                      </div>
                    </li>
                  )
                })}
              </ul>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

export { Player02 }
