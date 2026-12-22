'use client'

import { ChevronDownIcon, ChevronUpIcon, PauseIcon, PlayIcon } from 'lucide-react'
import * as React from 'react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Odometer } from '@/components/ui/odometer'
import { useInView } from '@/hooks/use-in-view'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { cn } from '@/lib/utils'

export interface Leaderboard03Player {
  id: string
  name: string
  /** Team or region, shown under the name. */
  tag?: string
  avatar?: string
  score: number
}

export interface Leaderboard03Labels {
  live: string
  paused: string
  pause: string
  resume: string
  rank: string
  points: string
  you: string
  up: string
  down: string
  /** Announced to screen readers when first place changes hands. */
  lead: (name: string) => string
}

export interface Leaderboard03Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  title?: React.ReactNode
  description?: React.ReactNode
  /** The starting standings, in any order: the block sorts them. */
  players?: Leaderboard03Player[]
  /** The reader's player id: their row is marked. */
  you?: string
  /** Milliseconds between score updates. Default 1800. */
  interval?: number
  /**
   * Make up score updates while on screen. Default true. Set it to `false` and pass new
   * `players` from a real feed: rows still slide and show who moved.
   */
  simulate?: boolean
  labels?: Partial<Leaderboard03Labels>
}

const defaultLabels: Leaderboard03Labels = {
  live: 'Live',
  paused: 'Paused',
  pause: 'Pause live updates',
  resume: 'Resume live updates',
  rank: 'Rank',
  points: 'points',
  you: 'You',
  up: 'Up',
  down: 'Down',
  lead: (name: string) => `${name} takes the lead`,
}

const defaultPlayers: Leaderboard03Player[] = [
  ['Vex', 'Nightfall', 2840],
  ['Kairo', 'Apex Unit', 2795],
  ['NovaByte', 'Static', 2710],
  ['Hexa', 'Nightfall', 2655],
  ['Mira.exe', 'Static', 2590],
  ['Glitchwave', 'Ronin', 2480],
  ['Driftking', 'Apex Unit', 2410],
].map(([name, tag, score]) => ({
  id: String(name).toLowerCase(),
  name: String(name),
  tag: String(tag),
  score: Number(score),
}))

interface Row extends Leaderboard03Player {
  /** Places gained in the last update, negative for lost. */
  moved: number
  /** Points gained in the last update. */
  gain: number
}

const byScore = (a: { score: number }, b: { score: number }) => b.score - a.score

/** Corners cut at 45°: the shape of a game's menu rather than a web app's. */
const cut =
  '[clip-path:polygon(6px_0,100%_0,100%_calc(100%_-_6px),calc(100%_-_6px)_100%,0_100%,0_6px)]'

/**
 * Applies one score update. `pick` and `amount` come from outside so the updater stays pure:
 * trailing players are picked more often, so overtakes keep happening.
 */
function step(rows: Row[], pick: number, amount: number): Row[] {
  const index = Math.min(rows.length - 1, Math.floor(Math.sqrt(pick) * rows.length))
  const target = rows[index]?.id
  const next = rows
    .map((r) => ({ ...r, score: r.id === target ? r.score + amount : r.score, gain: 0 }))
    .sort(byScore)
  return next.map((r, i) => ({
    ...r,
    gain: r.id === target ? amount : 0,
    moved: rows.findIndex((o) => o.id === r.id) - i,
  }))
}

/**
 * A live match table. Scores tick up while it is on screen, and rows slide to their new place
 * as players overtake each other: each row is measured before and after the reorder and
 * animated across the difference. Arrows show who moved, bars show the distance to the
 * leader, and a change of leader is announced. With reduced motion it starts paused and rows
 * jump instead of sliding.
 */
function Leaderboard03({
  title = 'Live standings',
  description = 'Grand Finals · Map 3 · Neon Docks',
  players = defaultPlayers,
  you = 'hexa',
  interval = 1800,
  simulate = true,
  labels: labelsProp,
  className,
  ...props
}: Leaderboard03Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const listRef = React.useRef<HTMLOListElement>(null)
  const inView = useInView(listRef, { once: false })
  const reduced = useReducedMotion()
  // Until the reader picks, reduced motion decides.
  const [paused, setPaused] = React.useState<boolean | null>(null)
  const stopped = paused ?? reduced
  const [rows, setRows] = React.useState<Row[]>(() =>
    [...players].sort(byScore).map((p) => ({ ...p, moved: 0, gain: 0 })),
  )
  const [source, setSource] = React.useState(players)
  if (source !== players) {
    // New standings from outside: take them, keeping how far each player moved.
    setSource(players)
    const sorted = [...players].sort(byScore)
    setRows(
      sorted.map((p, i) => {
        const was = rows.findIndex((r) => r.id === p.id)
        return {
          ...p,
          gain: p.score - (rows[was]?.score ?? p.score),
          moved: (was === -1 ? i : was) - i,
        }
      }),
    )
  }
  const leader = rows[0]
  const top = Math.max(leader?.score ?? 1, 1)
  // Says who took first place, once per change of leader.
  const [lead, setLead] = React.useState({ id: leader?.id, text: '' })
  if (leader && leader.id !== lead.id) setLead({ id: leader.id, text: labels.lead(leader.name) })

  React.useEffect(() => {
    if (!simulate || stopped || !inView) return
    const timer = setInterval(() => {
      const pick = Math.random()
      const amount = 20 + Math.round(Math.random() * 12) * 10
      setRows((r) => step(r, pick, amount))
    }, interval)
    return () => clearInterval(timer)
  }, [simulate, stopped, inView, interval])

  // FLIP: where each row was last time, so it can start there and slide to where it is now.
  const tops = React.useRef(new Map<string, number>())
  // biome-ignore lint/correctness/useExhaustiveDependencies: `rows` is the trigger, the DOM is what it reads
  React.useLayoutEffect(() => {
    const list = listRef.current
    if (!list) return
    for (const li of list.querySelectorAll<HTMLElement>('[data-id]')) {
      const key = li.dataset.id ?? ''
      const now = li.offsetTop
      const before = tops.current.get(key)
      tops.current.set(key, now)
      if (reduced || before === undefined || before === now || typeof li.animate !== 'function') {
        continue
      }
      li.animate([{ transform: `translateY(${before - now}px)` }, { transform: 'none' }], {
        duration: 550,
        easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
      })
    }
  }, [rows, reduced])

  return (
    <section
      data-slot="block-leaderboard-03"
      aria-labelledby={`${id}-title`}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-3xl px-4 py-12 @xl:px-6 @3xl:py-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2
              id={`${id}-title`}
              className="font-black text-title uppercase italic tracking-tight"
            >
              {title}
            </h2>
            {description && (
              <p className="mt-1 font-mono text-muted-foreground text-xs uppercase tracking-[0.2em]">
                {description}
              </p>
            )}
          </div>
          {simulate && (
            <div className="flex items-center gap-2">
              <span
                className={cn(
                  'inline-flex items-center gap-1.5 px-2 py-1 font-bold font-mono text-[11px] uppercase tracking-[0.15em]',
                  cut,
                  stopped ? 'bg-muted text-muted-foreground' : 'bg-destructive text-white',
                )}
              >
                <span className="relative flex size-1.5">
                  {!stopped && (
                    <span className="absolute inset-0 animate-ping rounded-full bg-current opacity-75 motion-reduce:hidden" />
                  )}
                  <span className="relative size-1.5 rounded-full bg-current" />
                </span>
                {stopped ? labels.paused : labels.live}
              </span>
              <Button
                variant="outline"
                size="icon"
                className="size-8"
                aria-label={stopped ? labels.resume : labels.pause}
                onClick={() => setPaused(!stopped)}
              >
                {stopped ? <PlayIcon aria-hidden="true" /> : <PauseIcon aria-hidden="true" />}
              </Button>
            </div>
          )}
        </div>

        <ol ref={listRef} className="relative mt-8 flex flex-col gap-1.5">
          {rows.map((row, i) => {
            const mine = row.id === you
            const first = i === 0
            return (
              <li
                key={row.id}
                data-id={row.id}
                aria-current={mine ? 'true' : undefined}
                className={cn(
                  'relative flex items-center gap-3 overflow-hidden border bg-card px-3 py-2.5 @lg:gap-4 @lg:px-4',
                  cut,
                  first && 'border-primary/60 shadow-[0_0_28px_-10px_var(--primary)]',
                  mine && 'bg-primary/10 shadow-[inset_3px_0_0_var(--primary)]',
                )}
              >
                {/* Distance to the leader, behind the row. */}
                <span
                  aria-hidden="true"
                  className="absolute inset-y-0 left-0 border-primary/50 border-r-2 bg-linear-to-r from-transparent to-primary/15 transition-[width] duration-500 motion-reduce:transition-none"
                  style={{ width: `${(row.score / top) * 100}%` }}
                />
                <span
                  className={cn(
                    'relative w-7 font-black font-mono text-lg tabular-nums',
                    first
                      ? 'text-[color-mix(in_oklab,var(--primary)_80%,var(--foreground))] dark:text-primary'
                      : 'text-muted-foreground',
                  )}
                >
                  <span className="sr-only">{`${labels.rank} `}</span>
                  {i + 1}
                </span>
                <span className="relative w-4">
                  {row.moved !== 0 && (
                    <span
                      className={cn('flex', row.moved > 0 ? 'text-chart-2' : 'text-destructive')}
                    >
                      {row.moved > 0 ? (
                        <ChevronUpIcon aria-hidden="true" className="size-4" />
                      ) : (
                        <ChevronDownIcon aria-hidden="true" className="size-4" />
                      )}
                      <span className="sr-only">{`${row.moved > 0 ? labels.up : labels.down} ${Math.abs(row.moved)}`}</span>
                    </span>
                  )}
                </span>
                <Avatar className="relative size-9 shrink-0">
                  {row.avatar && <AvatarImage src={row.avatar} alt="" />}
                  <AvatarFallback className="font-bold font-mono text-xs">
                    {row.name.slice(0, 2).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <span className="relative min-w-0 flex-1">
                  <span className="flex items-center gap-2 font-semibold text-sm">
                    <span className="truncate">{row.name}</span>
                    {mine && (
                      <span
                        className={cn(
                          'shrink-0 bg-primary px-1.5 py-px font-mono text-[10px] text-primary-foreground uppercase',
                          cut,
                        )}
                      >
                        {labels.you}
                      </span>
                    )}
                  </span>
                  {row.tag && (
                    <span className="block truncate font-mono text-muted-foreground text-xs">
                      {row.tag}
                    </span>
                  )}
                </span>
                <span className="relative flex items-baseline gap-2">
                  {row.gain > 0 && (
                    <span
                      aria-hidden="true"
                      className="font-bold font-mono text-chart-2 text-xs tabular-nums"
                    >
                      +{row.gain}
                    </span>
                  )}
                  <span className="font-black font-mono text-base tabular-nums">
                    <Odometer value={row.score} locale="en" />
                    <span className="sr-only">{` ${labels.points}`}</span>
                  </span>
                </span>
              </li>
            )
          })}
        </ol>
        <p aria-live="polite" className="sr-only">
          {lead.text}
        </p>
      </div>
    </section>
  )
}

export { Leaderboard03 }
