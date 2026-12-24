'use client'

import { ArrowDownIcon, ArrowUpDownIcon, ArrowUpIcon, MessageSquareQuoteIcon } from 'lucide-react'
import * as React from 'react'
import { ChipGroup, ChipGroupItem } from '@/components/ui/chip-group'
import { useInView } from '@/hooks/use-in-view'
import { cn } from '@/lib/utils'

export interface BalanceStat {
  label: string
  from: number
  to: number
  /** The top of the bar's scale, so every card draws the same stat to the same length. */
  max: number
  /** Written after the number, like `s` or `m`. */
  unit?: string
  /** For cooldowns, cast times and costs: going down is the buff. */
  lowerIsBetter?: boolean
}

export interface BalanceTarget {
  id: string
  /** A hero, a weapon, an item. */
  name: string
  /** Its class or slot, like `Duelist` or `Rifle`. */
  role: string
  /** A portrait. Without one the card shows the name's first letter. */
  image?: string
  stats: BalanceStat[]
  /** Why it changed, in the designers' words. */
  note?: string
}

export type BalanceVerdict = 'buff' | 'nerf' | 'mixed'

export interface PatchNotes02Labels {
  filter: string
  buff: string
  nerf: string
  mixed: string
  /** Names the designers' note. */
  note: string
  empty: string
}

export interface PatchNotes02Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  version?: string
  title?: React.ReactNode
  description?: React.ReactNode
  targets?: BalanceTarget[]
  labels?: Partial<PatchNotes02Labels>
}

const defaultLabels: PatchNotes02Labels = {
  filter: 'Show only',
  buff: 'Buffed',
  nerf: 'Nerfed',
  mixed: 'Adjusted',
  note: 'Dev note',
  empty: 'Nothing of that kind in this patch.',
}

const defaultTargets: BalanceTarget[] = [
  {
    id: 'vex',
    name: 'Vex',
    role: 'Duelist',
    stats: [
      { label: 'Pulse Rifle damage', from: 24, to: 28, max: 40 },
      { label: 'Overdrive charge', from: 60, to: 52, max: 90, unit: 's', lowerIsBetter: true },
    ],
    note: 'Vex lost too many duels at mid range. She should win them now, not walk through them.',
  },
  {
    id: 'kairo',
    name: 'Kairo',
    role: 'Duelist',
    stats: [
      { label: 'Phase Step cooldown', from: 8, to: 11, max: 15, unit: 's', lowerIsBetter: true },
      { label: 'Blink range', from: 12, to: 10, max: 16, unit: 'm' },
    ],
    note: 'Two blinks per fight was one too many.',
  },
  {
    id: 'brakka',
    name: 'Brakka',
    role: 'Tank',
    stats: [
      { label: 'Shield health', from: 800, to: 950, max: 1200 },
      { label: 'Move speed', from: 5.8, to: 5.4, max: 7, unit: 'm/s' },
    ],
  },
  {
    id: 'lumen',
    name: 'Lumen',
    role: 'Support',
    stats: [
      { label: 'Heal per second', from: 45, to: 55, max: 80 },
      { label: 'Flash duration', from: 1.2, to: 1.5, max: 2, unit: 's' },
    ],
    note: 'Her first week was quiet. A little more healing makes her worth the slot.',
  },
  {
    id: 'arc-lance',
    name: 'Arc Lance',
    role: 'Rifle',
    stats: [
      { label: 'Headshot multiplier', from: 2.5, to: 2.2, max: 3 },
      { label: 'Fire rate', from: 9, to: 8, max: 12, unit: '/s' },
    ],
  },
  {
    id: 'mantis',
    name: 'Mantis SMG',
    role: 'SMG',
    stats: [
      { label: 'Magazine', from: 25, to: 30, max: 40 },
      { label: 'Damage falloff start', from: 15, to: 12, max: 25, unit: 'm' },
    ],
  },
]

/** Whether a change helps the player holding it: up is good, unless lower is better. */
function helps(stat: BalanceStat) {
  return stat.to > stat.from !== Boolean(stat.lowerIsBetter)
}

function verdictOf(target: BalanceTarget): BalanceVerdict {
  const changed = target.stats.filter((s) => s.to !== s.from)
  const buffs = changed.filter(helps).length
  if (buffs === changed.length) return 'buff'
  if (buffs === 0) return 'nerf'
  return 'mixed'
}

/** `+17%`, with a real minus sign going down. From zero there is no percentage, so the step. */
function delta(stat: BalanceStat) {
  const diff = stat.to - stat.from
  const value = stat.from === 0 ? diff : Math.round((diff / stat.from) * 100)
  const sign = diff > 0 ? '+' : diff < 0 ? '−' : ''
  return `${sign}${Math.abs(value)}${stat.from === 0 ? (stat.unit ?? '') : '%'}`
}

const verdicts: BalanceVerdict[] = ['buff', 'nerf', 'mixed']

// On a light card the green and red are mixed toward the foreground, which keeps the hue and
// reads at 4.5:1; dark themes need no mix.
const good = 'text-[color-mix(in_oklab,var(--chart-2)_70%,var(--foreground))] dark:text-chart-2'
const bad =
  'text-[color-mix(in_oklab,var(--destructive)_70%,var(--foreground))] dark:text-destructive'

const verdictStyle: Record<
  BalanceVerdict,
  { tag: string; ring: string; Icon: typeof ArrowUpIcon }
> = {
  buff: { tag: cn('bg-chart-2/15', good), ring: 'hover:border-chart-2/60', Icon: ArrowUpIcon },
  nerf: {
    tag: cn('bg-destructive/15', bad),
    ring: 'hover:border-destructive/60',
    Icon: ArrowDownIcon,
  },
  mixed: {
    tag: 'bg-muted text-muted-foreground',
    ring: 'hover:border-primary/50',
    Icon: ArrowUpDownIcon,
  },
}

/** Corners cut at 45°: the shape of a game's menu rather than a web app's. */
const cut =
  '[clip-path:polygon(6px_0,100%_0,100%_calc(100%_-_6px),calc(100%_-_6px)_100%,0_100%,0_6px)]'
const cutLarge =
  '[clip-path:polygon(14px_0,100%_0,100%_calc(100%_-_14px),calc(100%_-_14px)_100%,0_100%,0_14px)]'

function StatRow({ stat, shown }: { stat: BalanceStat; shown: boolean }) {
  const pct = (n: number) => `${Math.min(100, Math.max(0, (n / stat.max) * 100))}%`
  const up = helps(stat)
  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <dt className="text-muted-foreground">{stat.label}</dt>
        <dd className="flex shrink-0 items-baseline gap-2 font-mono tabular-nums">
          <del className="text-muted-foreground text-xs">
            {stat.from}
            {stat.unit}
          </del>
          <span aria-hidden="true" className="text-muted-foreground text-xs">
            →
          </span>
          <ins className="font-semibold no-underline">
            {stat.to}
            {stat.unit}
          </ins>
          <span className={cn('font-bold text-xs', stat.to === stat.from ? '' : up ? good : bad)}>
            {delta(stat)}
          </span>
        </dd>
      </div>
      {/* The old value stays as a hatched ghost, and the new one grows or shrinks out of it. */}
      <div aria-hidden="true" className="relative h-2 overflow-hidden bg-muted">
        <span
          className="absolute inset-y-0 left-0 [background:repeating-linear-gradient(135deg,color-mix(in_oklab,var(--foreground)_25%,transparent)_0_2px,transparent_2px_5px)]"
          style={{ width: pct(stat.from) }}
        />
        <span
          className={cn(
            'absolute inset-y-0 left-0 transition-[width] duration-700 ease-(--easing-emphasized,cubic-bezier(0.16,1,0.3,1)) motion-reduce:transition-none',
            up ? 'bg-chart-2' : 'bg-destructive',
          )}
          style={{ width: pct(shown ? stat.to : stat.from) }}
        />
      </div>
    </div>
  )
}

function BalanceCard({ target, labels }: { target: BalanceTarget; labels: PatchNotes02Labels }) {
  const ref = React.useRef<HTMLLIElement>(null)
  const shown = useInView(ref, { amount: 0.4 })
  const verdict = verdictOf(target)
  const { tag, ring, Icon } = verdictStyle[verdict]
  return (
    <li
      ref={ref}
      className={cn('flex flex-col border bg-card p-5 transition-colors', ring, cutLarge)}
    >
      <div className="flex items-center gap-4">
        <div
          className={cn(
            'grid size-14 shrink-0 place-items-center overflow-hidden bg-gradient-to-br from-primary/30 to-primary/5',
            cut,
          )}
        >
          {target.image ? (
            <img src={target.image} alt="" className="size-full object-cover" />
          ) : (
            <span aria-hidden="true" className="font-black text-2xl text-primary italic">
              {target.name.charAt(0)}
            </span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-black text-xl uppercase italic tracking-tight">
            {target.name}
          </h3>
          <p className="font-mono text-muted-foreground text-xs uppercase tracking-[0.2em]">
            {target.role}
          </p>
        </div>
        <span
          className={cn(
            'inline-flex shrink-0 items-center gap-1 px-2 py-0.5 font-bold font-mono text-[11px] uppercase tracking-wider',
            tag,
            cut,
          )}
        >
          <Icon aria-hidden="true" className="size-3" />
          {labels[verdict]}
        </span>
      </div>
      <dl className="mt-5 space-y-4">
        {target.stats.map((stat) => (
          <StatRow key={stat.label} stat={stat} shown={shown} />
        ))}
      </dl>
      {target.note && (
        <blockquote className="mt-5 flex gap-2 border-primary border-l-2 bg-primary/5 px-3 py-2 text-sm">
          <MessageSquareQuoteIcon
            aria-hidden="true"
            className="mt-0.5 size-4 shrink-0 text-primary"
          />
          <p>
            <span className="sr-only">{labels.note}: </span>
            {target.note}
          </p>
        </blockquote>
      )}
    </li>
  )
}

/**
 * A patch's balance changes as a grid of cards, one per hero or weapon. Each stat shows its old
 * value as a hatched ghost bar and the new one growing or shrinking out of it, green when it
 * helps and red when it hurts, with the change in percent. Cooldowns count down as a buff. The
 * card is tagged buffed, nerfed or adjusted from its stats, and chips keep one kind.
 */
function PatchNotes02({
  version = 'Patch 4.3',
  title = 'Balance changes',
  description = 'Every number we touched this patch, and why. Bars show the old value hatched and the new one in color.',
  targets = defaultTargets,
  labels: labelsProp,
  className,
  ...props
}: PatchNotes02Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const [filter, setFilter] = React.useState('')

  const count = (verdict: BalanceVerdict) => targets.filter((t) => verdictOf(t) === verdict).length
  const shown = filter ? targets.filter((t) => verdictOf(t) === filter) : targets

  return (
    <section
      data-slot="block-patch-notes-02"
      aria-labelledby={`${id}-title`}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-6xl px-6 py-12 @3xl:py-16">
        <header className="flex flex-col gap-6 @3xl:flex-row @3xl:items-end @3xl:justify-between">
          <div className="max-w-xl">
            <p className="font-mono text-primary text-sm uppercase tracking-[0.25em]">{version}</p>
            <h2
              id={`${id}-title`}
              className="mt-3 font-black text-[clamp(2.25rem,7cqi,4rem)] uppercase italic leading-none tracking-tighter"
            >
              {title}
            </h2>
            {description && <p className="mt-4 text-pretty text-muted-foreground">{description}</p>}
          </div>
          <ChipGroup
            type="single"
            size="sm"
            aria-label={labels.filter}
            value={filter}
            onValueChange={setFilter}
          >
            {verdicts.map((verdict) => (
              <ChipGroupItem key={verdict} value={verdict} disabled={count(verdict) === 0}>
                {labels[verdict]}
                <span className="ml-1.5 font-mono tabular-nums opacity-70">{count(verdict)}</span>
              </ChipGroupItem>
            ))}
          </ChipGroup>
        </header>

        {shown.length === 0 ? (
          <p className="mt-10 text-muted-foreground">{labels.empty}</p>
        ) : (
          <ul className="mt-10 grid grid-cols-[minmax(0,1fr)] gap-4 @2xl:grid-cols-2 @5xl:grid-cols-3">
            {shown.map((target) => (
              <BalanceCard key={target.id} target={target} labels={labels} />
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}

export { PatchNotes02 }
