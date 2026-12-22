'use client'

import { TrophyIcon } from 'lucide-react'
import * as React from 'react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { cn } from '@/lib/utils'

export interface Leaderboard05Entrant {
  id: string
  name: string
  seed?: number
  avatar?: string
}

export interface Leaderboard05Match {
  id: string
  /** Leave a side out while it is still to be decided. */
  a?: Leaderboard05Entrant
  b?: Leaderboard05Entrant
  /** `[a, b]`. Leave it out until the match is played. */
  score?: [number, number]
}

export interface Leaderboard05Round {
  name: string
  /** In bracket order: matches 1 and 2 feed match 1 of the next round, and so on. */
  matches: Leaderboard05Match[]
}

export interface Leaderboard05Labels {
  bracket: string
  champion: string
  winner: string
  tbd: string
  /** Over the picked player's results. */
  run: (name: string) => string
  beat: (name: string) => string
  lostTo: (name: string) => string
  pick: string
}

export interface Leaderboard05Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  title?: React.ReactNode
  description?: React.ReactNode
  /** First round first. Each round has half the matches of the one before. */
  rounds?: Leaderboard05Round[]
  labels?: Partial<Leaderboard05Labels>
}

const defaultLabels: Leaderboard05Labels = {
  bracket: 'Bracket',
  champion: 'Champion',
  winner: 'winner',
  tbd: 'TBD',
  run: (name: string) => `${name}'s run`,
  beat: (name: string) => `beat ${name}`,
  lostTo: (name: string) => `lost to ${name}`,
  pick: 'Pick a player to follow their run.',
}

const p = (id: string, name: string, seed: number): Leaderboard05Entrant => ({ id, name, seed })
const vex = p('vex', 'Vex', 1)
const kairo = p('kairo', 'Kairo', 2)
const nova = p('novabyte', 'NovaByte', 3)
const hexa = p('hexa', 'Hexa', 4)
const mira = p('mira', 'Mira.exe', 5)
const ashen = p('ashen', 'Ashen', 6)
const lumen = p('lumen', 'Lumen', 7)
const pyrex = p('pyrex', 'Pyrex', 8)

const defaultRounds: Leaderboard05Round[] = [
  {
    name: 'Quarterfinals',
    matches: [
      { id: 'qf1', a: vex, b: pyrex, score: [3, 0] },
      { id: 'qf2', a: hexa, b: mira, score: [1, 3] },
      { id: 'qf3', a: kairo, b: lumen, score: [3, 2] },
      { id: 'qf4', a: nova, b: ashen, score: [3, 1] },
    ],
  },
  {
    name: 'Semifinals',
    matches: [
      { id: 'sf1', a: vex, b: mira, score: [3, 2] },
      { id: 'sf2', a: kairo, b: nova, score: [1, 3] },
    ],
  },
  { name: 'Grand final', matches: [{ id: 'f', a: vex, b: nova, score: [2, 3] }] },
]

/** Corners cut at 45°: the shape of a game's menu rather than a web app's. */
const cut =
  '[clip-path:polygon(6px_0,100%_0,100%_calc(100%_-_6px),calc(100%_-_6px)_100%,0_100%,0_6px)]'

const winnerOf = (m: Leaderboard05Match) =>
  m.score ? (m.score[0] > m.score[1] ? m.a : m.score[1] > m.score[0] ? m.b : undefined) : undefined

const pairs = <T,>(list: T[]) =>
  Array.from({ length: Math.ceil(list.length / 2) }, (_, i) => list.slice(i * 2, i * 2 + 2))

/**
 * A single-elimination bracket. Rounds stand in columns joined by lines, each match a card with
 * both sides and the score, and the champion on top. Picking a player, or pointing at one,
 * lights up every match on their way through and lists their results, so a run can be followed
 * at a glance. Narrow containers scroll the bracket sideways.
 */
function Leaderboard05({
  title = 'Neon Cup Finals',
  description = 'Single elimination · Best of five',
  rounds = defaultRounds,
  labels: labelsProp,
  className,
  ...props
}: Leaderboard05Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const final = rounds.at(-1)?.matches[0]
  const champion = final && winnerOf(final)
  const [picked, setPicked] = React.useState(champion?.id)
  const [pointed, setPointed] = React.useState<string>()
  const active = pointed ?? picked
  const all = rounds.flatMap((r) => r.matches.map((m) => ({ ...m, round: r.name })))
  const runner = all.flatMap((m) => [m.a, m.b]).find((e) => e?.id === active)
  const run = all.filter((m) => m.score && (m.a?.id === active || m.b?.id === active))

  // Render helpers rather than components, so React keeps the buttons (and focus) between renders.
  function side(match: Leaderboard05Match, which: 0 | 1) {
    const entrant = which === 0 ? match.a : match.b
    const won = entrant && winnerOf(match)?.id === entrant.id
    const lost = match.score && entrant && !won
    if (!entrant) {
      return (
        <div className="flex h-9 items-center px-2.5 font-mono text-muted-foreground text-xs uppercase">
          {labels.tbd}
        </div>
      )
    }
    const on = entrant.id === active
    return (
      <button
        type="button"
        aria-pressed={entrant.id === picked}
        onClick={() => setPicked(entrant.id === picked ? undefined : entrant.id)}
        onPointerEnter={() => setPointed(entrant.id)}
        onPointerLeave={() => setPointed(undefined)}
        className={cn(
          'flex h-9 w-full items-center gap-2 px-2.5 text-left text-sm outline-none transition-colors focus-visible:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset',
          'pointer-coarse:h-11',
          on ? 'bg-primary/15' : 'hover:bg-muted/60',
          lost && !on && 'text-muted-foreground',
        )}
      >
        {entrant.seed !== undefined && (
          <span className="w-4 font-mono text-[10px] text-muted-foreground tabular-nums">
            {entrant.seed}
          </span>
        )}
        <span className={cn('min-w-0 flex-1 truncate', won && 'font-bold')}>{entrant.name}</span>
        {won && <span className="sr-only">{`, ${labels.winner}`}</span>}
        {match.score && (
          <span
            className={cn(
              'grid h-6 min-w-6 place-items-center px-1 font-bold font-mono text-xs tabular-nums',
              won ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground',
            )}
          >
            {match.score[which]}
          </span>
        )}
      </button>
    )
  }

  function card(match: Leaderboard05Match, label: string, joined: boolean) {
    const lit = match.a?.id === active || match.b?.id === active
    return (
      <div
        key={match.id}
        className={cn(
          'relative self-center py-2',
          // The stub reaching back to the line that joins the two matches feeding this one.
          joined && 'before:absolute before:top-1/2 before:-left-3 before:w-3 before:border-t-2',
          joined && (lit ? 'before:border-primary' : 'before:border-border'),
        )}
      >
        {/* biome-ignore lint/a11y/useSemanticElements: a fieldset would bring a border and a legend to undo */}
        <div
          role="group"
          aria-label={label}
          data-lit={lit || undefined}
          className={cn(
            'divide-y border bg-card transition-[border-color,box-shadow] motion-reduce:transition-none',
            cut,
            lit && 'border-primary shadow-[0_0_24px_-8px_var(--primary)]',
          )}
        >
          {side(match, 0)}
          {side(match, 1)}
        </div>
      </div>
    )
  }

  return (
    <section
      data-slot="block-leaderboard-05"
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

        <div className="mt-8 grid gap-3 @2xl:grid-cols-[minmax(0,16rem)_1fr]">
          {champion && (
            <div
              className={cn(
                'relative flex items-center gap-3 overflow-hidden border border-chart-3/50 bg-card p-4',
                'bg-[radial-gradient(ellipse_at_0%_0%,color-mix(in_oklab,var(--chart-3)_22%,transparent),transparent_70%)]',
                cut,
              )}
            >
              <TrophyIcon
                aria-hidden="true"
                className="size-8 shrink-0 text-chart-3 drop-shadow-[0_0_10px_var(--chart-3)]"
              />
              <Avatar className="size-10 shrink-0 ring-2 ring-chart-3 ring-offset-2 ring-offset-card">
                {champion.avatar && <AvatarImage src={champion.avatar} alt="" />}
                <AvatarFallback className="font-bold font-mono text-xs">
                  {champion.name.slice(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <p className="font-mono text-[11px] text-muted-foreground uppercase tracking-[0.2em]">
                  {labels.champion}
                </p>
                <p className="truncate font-black text-lg uppercase italic">{champion.name}</p>
              </div>
            </div>
          )}
          <div
            aria-live="polite"
            className="flex min-h-16 flex-col justify-center border bg-muted/30 p-4"
          >
            {runner ? (
              <>
                <p className="font-mono text-[11px] text-muted-foreground uppercase tracking-[0.2em]">
                  {labels.run(runner.name)}
                </p>
                <ol className="mt-2 flex flex-wrap gap-1.5">
                  {run.map((m) => {
                    const mine = m.a?.id === runner.id ? 0 : 1
                    const other = mine === 0 ? m.b : m.a
                    const won = winnerOf(m)?.id === runner.id
                    const score = m.score as [number, number]
                    return (
                      <li
                        key={m.id}
                        className={cn(
                          'px-2 py-1 font-mono text-xs',
                          cut,
                          won
                            ? 'bg-primary/15 text-foreground'
                            : 'bg-destructive/15 text-foreground',
                        )}
                      >
                        <span className="text-muted-foreground">{m.round}</span>{' '}
                        {(won ? labels.beat : labels.lostTo)(other?.name ?? labels.tbd)}{' '}
                        <span className="font-bold tabular-nums">
                          {score[mine]}–{score[1 - mine]}
                        </span>
                      </li>
                    )
                  })}
                </ol>
              </>
            ) : (
              <p className="text-muted-foreground text-sm">{labels.pick}</p>
            )}
          </div>
        </div>

        <section
          aria-label={labels.bracket}
          // biome-ignore lint/a11y/noNoninteractiveTabindex: a scrolling region has to take focus to scroll by keyboard
          tabIndex={0}
          className="mt-6 overflow-x-auto pb-2 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          <div
            className="grid min-w-max gap-6"
            style={{ gridTemplateColumns: `repeat(${rounds.length}, minmax(11rem, 1fr))` }}
          >
            {rounds.map((round, r) => {
              const last = r === rounds.length - 1
              return (
                <div key={round.name} className="flex flex-col">
                  <h3 className="mb-3 font-mono text-[11px] text-muted-foreground uppercase tracking-[0.2em]">
                    {round.name}
                  </h3>
                  <div className="flex flex-1 flex-col">
                    {(last ? [round.matches] : pairs(round.matches)).map((pair) => (
                      <div
                        key={pair.map((m) => m.id).join()}
                        className={cn(
                          'relative grid flex-1',
                          last ? 'content-center' : 'grid-rows-2',
                          // The line from the middle of one match to the next, meeting the next round.
                          !last &&
                            pair.length === 2 &&
                            'after:absolute after:top-1/4 after:-right-3 after:bottom-1/4 after:w-3 after:border-border after:border-y-2 after:border-r-2',
                          !last &&
                            pair.some((m) => winnerOf(m)?.id === active) &&
                            'after:border-primary',
                        )}
                      >
                        {pair.map((m) =>
                          card(m, `${round.name} ${round.matches.indexOf(m) + 1}`, r > 0),
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      </div>
    </section>
  )
}

export { Leaderboard05 }
