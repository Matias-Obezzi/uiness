'use client'

import { CrownIcon, RotateCcwIcon } from 'lucide-react'
import * as React from 'react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { confetti } from '@/components/ui/confetti'
import { useInView } from '@/hooks/use-in-view'
import { useMotionReady } from '@/hooks/use-motion-ready'
import { cn } from '@/lib/utils'

export interface Leaderboard02Player {
  id: string
  name: string
  /** Region or clan, shown under the name. */
  tag?: string
  avatar?: string
  score: number
}

export interface Leaderboard02Labels {
  rank: string
  points: string
  /** Before the gap to the player one place up, in the list. */
  behind: string
  you: string
  replay: string
}

export interface Leaderboard02Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  title?: React.ReactNode
  description?: React.ReactNode
  /** In rank order, first place first. The first three take the podium. */
  players?: Leaderboard02Player[]
  /** The reader's player id: their place is marked. */
  you?: string
  labels?: Partial<Leaderboard02Labels>
}

const defaultLabels: Leaderboard02Labels = {
  rank: 'Rank',
  points: 'points',
  behind: 'Behind by',
  you: 'You',
  replay: 'Replay the ceremony',
}

const defaultPlayers: Leaderboard02Player[] = [
  ['Kairo', 'KR', 51840],
  ['Vex', 'EU', 49210],
  ['NovaByte', 'NA', 47650],
  ['Mira.exe', 'EU', 44120],
  ['Hexa', 'EU', 43980],
  ['Glitchwave', 'BR', 41300],
  ['Driftking', 'JP', 39875],
  ['Lumen', 'OCE', 37440],
].map(([name, tag, score]) => ({
  id: String(name).toLowerCase(),
  name: String(name),
  tag: String(tag),
  score: Number(score),
}))

/** Corners cut at 45°: the shape of a game's menu rather than a web app's. */
const cut =
  '[clip-path:polygon(8px_0,100%_0,100%_calc(100%_-_8px),calc(100%_-_8px)_100%,0_100%,0_8px)]'

// In rank order for reading; `order` puts first in the middle and the steps rise third, second, first.
const places = [
  { order: 2, step: 'h-28 @lg:h-36', delay: 500 },
  { order: 1, step: 'h-20 @lg:h-24', delay: 250 },
  { order: 3, step: 'h-14 @lg:h-16', delay: 0 },
]

function PlayerAvatar({ player, className }: { player: Leaderboard02Player; className?: string }) {
  return (
    <Avatar className={className}>
      {player.avatar && <AvatarImage src={player.avatar} alt="" />}
      <AvatarFallback className="font-bold font-mono text-xs">
        {player.name.slice(0, 2).toUpperCase()}
      </AvatarFallback>
    </Avatar>
  )
}

/**
 * The end of a season as a ceremony: the top three's steps rise out of the stage one after the
 * other, the winner lands with a burst of confetti, and everyone else follows in a list with the
 * gap to the player one place up. The ceremony plays once when the stage scrolls into view and
 * can be replayed. With reduced motion the podium simply stands there.
 */
function Leaderboard02({
  title = 'Season champions',
  description = 'Season 04 · Final standings',
  players = defaultPlayers,
  you = 'hexa',
  labels: labelsProp,
  className,
  ...props
}: Leaderboard02Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const stageRef = React.useRef<HTMLOListElement>(null)
  const crownRef = React.useRef<HTMLSpanElement>(null)
  const ready = useMotionReady(stageRef)
  const inView = useInView(stageRef)
  const played = React.useRef(false)
  const podium = players.slice(0, 3)
  const rest = players.slice(3)

  const play = React.useCallback(() => {
    const stage = stageRef.current
    if (!stage) return
    const steps = stage.querySelectorAll<HTMLElement>('[data-step]')
    const heads = stage.querySelectorAll<HTMLElement>('[data-head]')
    const burst = () =>
      confetti({
        element: crownRef.current,
        particleCount: 90,
        spread: 80,
        velocity: 38,
        colors: ['var(--primary)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-4)'],
      })
    if (typeof stage.animate !== 'function') {
      burst()
      return
    }
    let last: Animation | undefined
    steps.forEach((el, i) => {
      const delay = places[i]?.delay ?? 0
      el.animate([{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }], {
        duration: 600,
        delay,
        easing: 'cubic-bezier(0.2, 0.9, 0.3, 1.15)',
        fill: 'backwards',
      })
      const head = heads[i]?.animate(
        [
          { opacity: 0, transform: 'translateY(-24px)' },
          { opacity: 1, transform: 'none' },
        ],
        {
          duration: 450,
          delay: delay + 450,
          easing: 'cubic-bezier(0.3, 1.4, 0.5, 1)',
          fill: 'backwards',
        },
      )
      if (i === 0) last = head
    })
    // Hidden before the stage is reached; the animations' backwards fill holds them from here.
    for (const el of [...steps, ...heads]) el.style.visibility = ''
    if (last) last.onfinish = burst
    else burst()
  }, [])

  // Before paint, so a client render never shows the finished podium and then drops it.
  React.useLayoutEffect(() => {
    const stage = stageRef.current
    if (ready !== 'armed' || played.current || !stage) return
    if (!inView) {
      for (const el of stage.querySelectorAll<HTMLElement>('[data-step],[data-head]')) {
        el.style.visibility = 'hidden'
      }
      return
    }
    played.current = true
    play()
  }, [ready, inView, play])

  return (
    <section
      data-slot="block-leaderboard-02"
      aria-labelledby={`${id}-title`}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-5xl px-4 py-12 @xl:px-6 @3xl:py-16">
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
          {ready !== 'idle' && podium.length > 0 && (
            <Button variant="outline" size="sm" onClick={play}>
              <RotateCcwIcon aria-hidden="true" />
              {labels.replay}
            </Button>
          )}
        </div>

        <div className="mt-8 grid gap-6 @3xl:grid-cols-[3fr_2fr] @3xl:items-end">
          <div
            className={cn(
              'relative overflow-hidden border bg-card px-4 pt-10 @lg:px-8',
              'bg-[radial-gradient(ellipse_60%_70%_at_50%_100%,color-mix(in_oklab,var(--primary)_22%,transparent),transparent)]',
              cut,
            )}
          >
            <ol ref={stageRef} className="grid grid-cols-3 items-end gap-2 @lg:gap-4">
              {podium.map((player, i) => {
                const place = places[i]
                const mine = player.id === you
                return (
                  <li
                    key={player.id}
                    style={{ order: place?.order }}
                    aria-current={mine ? 'true' : undefined}
                    className="flex min-w-0 flex-col items-center text-center"
                  >
                    <div
                      data-head
                      className="flex min-w-0 max-w-full flex-col items-center gap-1.5 pb-3"
                    >
                      {i === 0 && (
                        <span ref={crownRef}>
                          <CrownIcon
                            aria-hidden="true"
                            className="size-6 text-chart-3 drop-shadow-[0_0_10px_var(--chart-3)]"
                          />
                        </span>
                      )}
                      <PlayerAvatar
                        player={player}
                        className={cn(
                          'ring-2 ring-offset-2 ring-offset-card',
                          i === 0
                            ? 'size-16 ring-chart-3 @lg:size-20'
                            : 'size-12 ring-border @lg:size-14',
                        )}
                      />
                      <span className="max-w-full truncate font-semibold text-sm">
                        {player.name}
                        {mine && <span className="sr-only">{` (${labels.you})`}</span>}
                      </span>
                      <span className="font-mono text-muted-foreground text-xs tabular-nums">
                        {player.score.toLocaleString('en')}
                        <span className="sr-only">{` ${labels.points}`}</span>
                      </span>
                    </div>
                    <span
                      data-step
                      className={cn(
                        'flex w-full origin-bottom items-start justify-center pt-3 font-black font-mono text-3xl',
                        place?.step,
                        i === 0
                          ? 'bg-primary text-primary-foreground shadow-[0_0_40px_-8px_var(--primary)]'
                          : 'bg-muted text-muted-foreground',
                        mine && 'outline-2 outline-primary outline-offset-[-2px]',
                      )}
                    >
                      <span className="sr-only">{`${labels.rank} ${i + 1}`}</span>
                      <span aria-hidden="true">{i + 1}</span>
                    </span>
                  </li>
                )
              })}
            </ol>
          </div>

          {rest.length > 0 && (
            <ol start={4} className="divide-y border bg-card">
              {rest.map((player, i) => {
                const mine = player.id === you
                const above = players[i + 2]
                const gap = above ? above.score - player.score : 0
                return (
                  <li
                    key={player.id}
                    aria-current={mine ? 'true' : undefined}
                    className={cn(
                      'flex items-center gap-3 px-3 py-2.5',
                      mine && 'bg-primary/10 shadow-[inset_3px_0_0_var(--primary)]',
                    )}
                  >
                    <span className="w-6 font-bold font-mono text-muted-foreground text-sm tabular-nums">
                      <span className="sr-only">{`${labels.rank} `}</span>
                      {String(i + 4).padStart(2, '0')}
                    </span>
                    <PlayerAvatar player={player} className="size-8 shrink-0" />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2 font-semibold text-sm">
                        <span className="truncate">{player.name}</span>
                        {mine && (
                          <span
                            className={cn(
                              'shrink-0 bg-primary px-1.5 py-px font-mono text-[10px] text-primary-foreground uppercase',
                              '[clip-path:polygon(4px_0,100%_0,100%_calc(100%_-_4px),calc(100%_-_4px)_100%,0_100%,0_4px)]',
                            )}
                          >
                            {labels.you}
                          </span>
                        )}
                      </span>
                      {player.tag && (
                        <span className="block truncate font-mono text-muted-foreground text-xs">
                          #{player.tag}
                        </span>
                      )}
                    </span>
                    <span className="text-right">
                      <span className="block font-bold font-mono text-sm tabular-nums">
                        {player.score.toLocaleString('en')}
                        <span className="sr-only">{` ${labels.points}`}</span>
                      </span>
                      {gap > 0 && (
                        <span className="block font-mono text-[11px] text-muted-foreground tabular-nums">
                          <span className="sr-only">{`${labels.behind} `}</span>
                          <span aria-hidden="true">−</span>
                          {gap.toLocaleString('en')}
                        </span>
                      )}
                    </span>
                  </li>
                )
              })}
            </ol>
          )}
        </div>
      </div>
    </section>
  )
}

export { Leaderboard02 }
