'use client'

import { CheckIcon, ClockIcon, ZapIcon } from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { cn } from '@/lib/utils'

export interface Challenge {
  id: string
  title: string
  progress: number
  goal: number
  /** Experience it pays once claimed. */
  xp: number
}

export interface ChallengeSet {
  id: string
  label: string
  /** When the set resets: a date, a timestamp or an ISO string. */
  resetsAt?: Date | number | string
  challenges: Challenge[]
}

export interface BattlePass04Labels {
  title: string
  tier: string
  xp: string
  resetsIn: string
  claim: string
  claimed: string
  tierUp: string
  gained: string
}

export interface BattlePass04Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  season?: string
  title?: React.ReactNode
  /** The tier to start from. */
  tier?: number
  /** Experience towards the next tier, out of `xpPerTier`. */
  xp?: number
  xpPerTier?: number
  sets?: ChallengeSet[]
  /** Ids of challenges already claimed. */
  claimed?: string[]
  /** Called with the challenge, once its experience is added. */
  onClaim?: (challenge: Challenge) => void
  labels?: Partial<BattlePass04Labels>
}

const defaultLabels: BattlePass04Labels = {
  title: 'Challenges',
  tier: 'Tier',
  xp: 'Experience to the next tier',
  resetsIn: 'Resets in',
  claim: 'Claim',
  claimed: 'Claimed',
  tierUp: 'Tier up! Now tier',
  gained: 'XP added',
}

const HOUR = 3600000

const defaultSets = (now: number): ChallengeSet[] => [
  {
    id: 'daily',
    label: 'Daily',
    resetsAt: now + 7 * HOUR + 42 * 60000,
    challenges: [
      { id: 'win-3', title: 'Win 3 matches', progress: 3, goal: 3, xp: 500 },
      { id: 'drift', title: 'Drift 2,000 m', progress: 1400, goal: 2000, xp: 300 },
      { id: 'top-3', title: 'Finish top 3 twice', progress: 1, goal: 2, xp: 400 },
      { id: 'friend', title: 'Play with a friend', progress: 1, goal: 1, xp: 200 },
    ],
  },
  {
    id: 'weekly',
    label: 'Weekly',
    resetsAt: now + 3 * 24 * HOUR + 5 * HOUR,
    challenges: [
      { id: 'win-15', title: 'Win 15 matches', progress: 9, goal: 15, xp: 2000 },
      { id: 'cells', title: 'Collect 30 boost cells', progress: 30, goal: 30, xp: 1500 },
      { id: 'combo', title: 'Land a 10× combo', progress: 0, goal: 1, xp: 2500 },
      { id: 'dailies', title: 'Finish 10 dailies', progress: 6, goal: 10, xp: 3000 },
    ],
  },
]

const toTime = (value: Date | number | string) => new Date(value).getTime()
const two = (n: number) => String(n).padStart(2, '0')

/** Days and hours when a day or more is left, a ticking clock when less. */
function formatLeft(ms: number) {
  const s = Math.floor(ms / 1000)
  const days = Math.floor(s / 86400)
  if (days > 0) return `${days}d ${two(Math.floor((s % 86400) / 3600))}h`
  return `${two(Math.floor(s / 3600))}:${two(Math.floor((s % 3600) / 60))}:${two(s % 60)}`
}

/** The time, ticking every second. */
function useNow() {
  const [now, setNow] = React.useState(() => Date.now())
  React.useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])
  return now
}

/** A progress ring: the bar of a challenge, the way game menus draw it. */
function Ring({
  value,
  goal,
  done,
  label,
}: {
  value: number
  goal: number
  done: boolean
  label: string
}) {
  const r = 22
  const length = 2 * Math.PI * r
  const part = Math.min(1, value / goal)
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={goal}
      aria-valuenow={Math.min(value, goal)}
      className="relative size-14 shrink-0"
    >
      <svg aria-hidden="true" viewBox="0 0 56 56" className="size-full -rotate-90">
        <circle cx="28" cy="28" r={r} fill="none" strokeWidth="5" className="stroke-muted" />
        <circle
          cx="28"
          cy="28"
          r={r}
          fill="none"
          strokeWidth="5"
          strokeDasharray={length}
          strokeDashoffset={length * (1 - part)}
          className={cn(
            'transition-[stroke-dashoffset] duration-700 motion-reduce:transition-none',
            done ? 'stroke-chart-2' : 'stroke-primary drop-shadow-[0_0_4px_var(--primary)]',
          )}
        />
      </svg>
      <span
        aria-hidden="true"
        className="absolute inset-0 flex items-center justify-center font-bold font-mono text-[11px] tabular-nums"
      >
        {done ? <CheckIcon className="size-5 text-chart-2" /> : `${Math.round(part * 100)}%`}
      </span>
    </div>
  )
}

/**
 * The season's challenges, daily and weekly, each with a ring for its progress and a clock to
 * its reset. Claiming one pours its experience into the tier bar above, and tiers up past the
 * top.
 */
function BattlePass04({
  season = 'Season 04',
  title,
  tier: tierProp = 12,
  xp: xpProp = 1350,
  xpPerTier = 2000,
  sets: setsProp,
  claimed: claimedProp = [],
  onClaim,
  labels: labelsProp,
  className,
  ...props
}: BattlePass04Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const now = useNow()
  // Without sets the resets are counted from the first render, and stay put.
  const [fallback] = React.useState(() => defaultSets(Date.now()))
  const sets = setsProp ?? fallback
  const [claimed, setClaimed] = React.useState(() => new Set(claimedProp))
  // Experience in total, so a claim past the top of the bar carries over to the next tier.
  const [total, setTotal] = React.useState(tierProp * xpPerTier + xpProp)
  const [news, setNews] = React.useState('')
  const tier = Math.floor(total / xpPerTier)
  const xp = total % xpPerTier
  const segments = 20
  const filled = Math.round((xp / xpPerTier) * segments)

  const claim = (c: Challenge) => {
    const next = total + c.xp
    setClaimed((prev) => new Set(prev).add(c.id))
    setTotal(next)
    const up = Math.floor(next / xpPerTier)
    setNews(
      up > tier ? `+${c.xp} ${labels.gained}. ${labels.tierUp} ${up}` : `+${c.xp} ${labels.gained}`,
    )
    onClaim?.(c)
  }

  return (
    <section
      data-slot="block-battle-pass-04"
      aria-labelledby={`${id}-title`}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-5xl px-6 py-12">
        <p className="font-mono text-primary text-xs uppercase tracking-[0.25em]">{season}</p>
        <h2
          id={`${id}-title`}
          className="mt-1 font-black text-[clamp(2.25rem,7cqi,3.5rem)] uppercase italic leading-none tracking-tighter"
        >
          {title ?? labels.title}
        </h2>

        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3 border bg-card p-4">
          <p className="font-black font-mono text-3xl tabular-nums">
            <span className="text-muted-foreground text-sm uppercase tracking-[0.2em]">
              {labels.tier}{' '}
            </span>
            {tier}
          </p>
          <div className="min-w-48 flex-1 space-y-1.5">
            <div
              role="progressbar"
              aria-label={labels.xp}
              aria-valuemin={0}
              aria-valuemax={xpPerTier}
              aria-valuenow={xp}
              className="flex gap-0.5"
            >
              {Array.from({ length: segments }, (_, i) => (
                <span
                  // biome-ignore lint/suspicious/noArrayIndexKey: the segments are positions, not items
                  key={i}
                  className={cn(
                    'h-2.5 flex-1 -skew-x-12 transition-colors duration-300 motion-reduce:transition-none',
                    i < filled ? 'bg-primary shadow-[0_0_8px_-1px_var(--primary)]' : 'bg-muted',
                  )}
                  style={{ transitionDelay: `${i * 25}ms` }}
                />
              ))}
            </div>
            <p className="flex justify-between font-mono text-muted-foreground text-xs tabular-nums">
              <span role="status" className="text-primary">
                {news}
              </span>
              <span>
                {xp.toLocaleString('en')} / {xpPerTier.toLocaleString('en')} XP
              </span>
            </p>
          </div>
        </div>

        <Tabs defaultValue={sets[0]?.id} className="mt-6">
          <TabsList>
            {sets.map((set) => {
              const ready = set.challenges.filter(
                (c) => c.progress >= c.goal && !claimed.has(c.id),
              ).length
              return (
                <TabsTrigger key={set.id} value={set.id} className="gap-2">
                  {set.label}
                  {ready > 0 && (
                    <span className="flex size-5 items-center justify-center bg-primary font-mono text-[10px] text-primary-foreground tabular-nums">
                      {ready}
                    </span>
                  )}
                </TabsTrigger>
              )
            })}
          </TabsList>
          {sets.map((set) => (
            <TabsContent key={set.id} value={set.id} className="mt-4">
              {set.resetsAt !== undefined && (
                <p className="mb-3 flex items-center gap-2 font-mono text-muted-foreground text-xs uppercase tracking-[0.2em]">
                  <ClockIcon aria-hidden="true" className="size-3.5" />
                  {labels.resetsIn}{' '}
                  <span role="timer" className="text-foreground tabular-nums">
                    {formatLeft(Math.max(0, toTime(set.resetsAt) - now))}
                  </span>
                </p>
              )}
              <ul className="grid gap-3 @xl:grid-cols-2">
                {set.challenges.map((c) => {
                  const done = c.progress >= c.goal
                  const taken = claimed.has(c.id)
                  return (
                    <li
                      key={c.id}
                      className={cn(
                        'flex items-center gap-4 border bg-card p-4',
                        done &&
                          !taken &&
                          'border-primary/60 shadow-[0_0_24px_-12px_var(--primary)]',
                        taken && 'bg-muted/40',
                      )}
                    >
                      <Ring value={c.progress} goal={c.goal} done={done} label={c.title} />
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold leading-tight">{c.title}</p>
                        <p className="mt-1 flex items-center gap-3 font-mono text-muted-foreground text-xs tabular-nums">
                          <span>
                            {Math.min(c.progress, c.goal).toLocaleString('en')}/
                            {c.goal.toLocaleString('en')}
                          </span>
                          <span className="inline-flex items-center gap-1 text-primary">
                            <ZapIcon aria-hidden="true" className="size-3" />+
                            {c.xp.toLocaleString('en')} XP
                          </span>
                        </p>
                      </div>
                      {done && (
                        // Stays in place once claimed, so keyboard focus is not lost with it.
                        <Button
                          size="sm"
                          variant={taken ? 'ghost' : 'default'}
                          aria-disabled={taken || undefined}
                          onClick={taken ? undefined : () => claim(c)}
                          aria-label={`${taken ? labels.claimed : labels.claim} ${c.title}`}
                          className={cn(
                            'font-bold uppercase tracking-wider',
                            taken
                              ? 'text-chart-2 aria-disabled:opacity-100'
                              : 'shadow-[0_0_16px_-4px_var(--primary)]',
                          )}
                        >
                          {taken && <CheckIcon aria-hidden="true" />}
                          {taken ? labels.claimed : labels.claim}
                        </Button>
                      )}
                    </li>
                  )
                })}
              </ul>
            </TabsContent>
          ))}
        </Tabs>
      </div>
    </section>
  )
}

export { BattlePass04 }
