'use client'

import { ChevronDownIcon, ChevronUpIcon } from 'lucide-react'
import * as React from 'react'
import { SegmentedControl, SegmentedControlItem } from '@/components/ui/segmented-control'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { cn } from '@/lib/utils'

export type Tier = 'S' | 'A' | 'B' | 'C' | 'D'

export interface TierPick {
  id: string
  name: string
  /** A portrait. Without one the tile shows the name's first letter. */
  image?: string
  /** Where it stood before the patch. Leave it out for a pick the patch added. */
  before?: Tier
  after: Tier
}

export interface PatchNotes05Labels {
  view: string
  before: string
  after: string
  /** A tier's name, as its row is announced. */
  tier: (tier: string) => string
  /** Marks a pick the patch added. */
  newPick: string
  /** Read after a pick that moved, in the after view. */
  moved: (from: string) => string
}

export interface PatchNotes05Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  version?: string
  title?: React.ReactNode
  description?: React.ReactNode
  picks?: TierPick[]
  labels?: Partial<PatchNotes05Labels>
}

const defaultLabels: PatchNotes05Labels = {
  view: 'Tier list',
  before: 'Before patch',
  after: 'After patch',
  tier: (tier: string) => `${tier} tier`,
  newPick: 'New',
  moved: (from: string) => `was ${from}`,
}

const defaultPicks: TierPick[] = [
  { id: 'vex', name: 'Vex', before: 'A', after: 'S' },
  { id: 'kairo', name: 'Kairo', before: 'S', after: 'B' },
  { id: 'nyx', name: 'Nyx', after: 'A' },
  { id: 'brakka', name: 'Brakka', before: 'B', after: 'B' },
  { id: 'lumen', name: 'Lumen', before: 'C', after: 'A' },
  { id: 'ion', name: 'Ion', before: 'A', after: 'A' },
  { id: 'sable', name: 'Sable', before: 'B', after: 'C' },
  { id: 'rook', name: 'Rook', before: 'D', after: 'C' },
  { id: 'echo', name: 'Echo', before: 'C', after: 'D' },
  { id: 'juno', name: 'Juno', before: 'S', after: 'S' },
]

const tiers: Tier[] = ['S', 'A', 'B', 'C', 'D']

/** Tiers take the theme's chart colours, so the list follows any theme. */
const tierColor: Record<Tier, string> = {
  S: 'var(--chart-1)',
  A: 'var(--chart-2)',
  B: 'var(--chart-3)',
  C: 'var(--chart-4)',
  D: 'var(--chart-5)',
}

/** Corners cut at 45°: the shape of a game's menu rather than a web app's. */
const cut =
  '[clip-path:polygon(8px_0,100%_0,100%_calc(100%_-_8px),calc(100%_-_8px)_100%,0_100%,0_8px)]'

type View = 'before' | 'after'

/**
 * How a patch moved the meta, as a tier list from S to D. A switch flips between the list before
 * the patch and after it, and every pick glides to its new row, so the risers and the fallers
 * show at a glance. After the patch each moved pick wears an arrow and a new one a tag. Under a
 * reduced motion preference the picks change rows without the glide.
 */
function PatchNotes05({
  version = 'Patch 4.3',
  title = 'Meta shift',
  description = 'Where every agent landed in our pro play data, one week after the patch.',
  picks = defaultPicks,
  labels: labelsProp,
  className,
  ...props
}: PatchNotes05Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const reduced = useReducedMotion()
  const [view, setView] = React.useState<View>('after')
  const tiles = React.useRef(new Map<string, HTMLElement>())
  // Where each tile sat before the switch, read in the handler and played back after the render.
  const first = React.useRef<Map<string, DOMRect> | null>(null)

  const change = (next: string) => {
    if (!next || next === view) return
    if (!reduced) {
      first.current = new Map(
        [...tiles.current].map(([key, el]) => [key, el.getBoundingClientRect()]),
      )
    }
    setView(next as View)
  }

  // biome-ignore lint/correctness/useExhaustiveDependencies: plays the glide each time the view flips
  React.useLayoutEffect(() => {
    const from = first.current
    first.current = null
    if (!from) return
    for (const [key, el] of tiles.current) {
      const was = from.get(key)
      const now = el.getBoundingClientRect()
      const timing = { duration: 550, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' }
      if (!was) {
        el.animate(
          [
            { opacity: 0, transform: 'scale(0.6)' },
            { opacity: 1, transform: 'none' },
          ],
          timing,
        )
        continue
      }
      const dx = was.left - now.left
      const dy = was.top - now.top
      if (dx || dy) {
        el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], timing)
      }
    }
  }, [view])

  const tierOf = (pick: TierPick) => (view === 'before' ? pick.before : pick.after)

  return (
    <section
      data-slot="block-patch-notes-05"
      aria-labelledby={`${id}-title`}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-4xl px-6 py-12 @3xl:py-16">
        <header className="flex flex-col gap-6 @2xl:flex-row @2xl:items-end @2xl:justify-between">
          <div className="max-w-lg">
            <p className="font-mono text-primary text-sm uppercase tracking-[0.25em]">{version}</p>
            <h2
              id={`${id}-title`}
              className="mt-3 font-black text-[clamp(2.25rem,8cqi,4rem)] uppercase italic leading-none tracking-tighter"
            >
              {title}
            </h2>
            {description && <p className="mt-4 text-pretty text-muted-foreground">{description}</p>}
          </div>
          <SegmentedControl aria-label={labels.view} value={view} onValueChange={change} size="sm">
            <SegmentedControlItem value="before">{labels.before}</SegmentedControlItem>
            <SegmentedControlItem value="after">{labels.after}</SegmentedControlItem>
          </SegmentedControl>
        </header>

        <div className="mt-10 space-y-2">
          {tiers.map((tier) => {
            const row = picks.filter((p) => tierOf(p) === tier)
            return (
              <section
                key={tier}
                aria-labelledby={`${id}-${tier}`}
                className="flex min-h-20 border bg-card"
                style={{ '--tier': tierColor[tier] } as React.CSSProperties}
              >
                <h3
                  id={`${id}-${tier}`}
                  className="grid w-14 shrink-0 place-items-center border-(--tier) border-l-4 bg-(--tier)/20 font-black text-3xl text-[color-mix(in_oklab,var(--tier)_55%,var(--foreground))] italic @lg:w-20 @lg:text-4xl dark:text-(--tier)"
                >
                  <span aria-hidden="true">{tier}</span>
                  <span className="sr-only">{labels.tier(tier)}</span>
                </h3>
                <ul className="flex flex-1 flex-wrap content-center gap-2 p-2">
                  {row.map((pick) => {
                    const rise = pick.before
                      ? tiers.indexOf(pick.before) - tiers.indexOf(pick.after)
                      : 0
                    return (
                      <li
                        key={pick.id}
                        ref={(el) => {
                          if (el) tiles.current.set(pick.id, el)
                          else tiles.current.delete(pick.id)
                        }}
                        className="relative flex w-16 flex-col items-center gap-1 @lg:w-[4.5rem]"
                      >
                        <span
                          className={cn(
                            'grid aspect-square w-full place-items-center overflow-hidden border border-(--tier)/40 bg-gradient-to-br from-(--tier)/35 to-(--tier)/5',
                            cut,
                          )}
                        >
                          {pick.image ? (
                            <img src={pick.image} alt="" className="size-full object-cover" />
                          ) : (
                            <span aria-hidden="true" className="font-black text-2xl italic">
                              {pick.name.charAt(0)}
                            </span>
                          )}
                        </span>
                        <span className="w-full truncate text-center font-bold text-[11px] uppercase tracking-wide">
                          {pick.name}
                        </span>
                        {view === 'after' && (!pick.before || rise !== 0) && (
                          <span
                            className={cn(
                              'absolute -top-1 -right-1 inline-flex items-center border bg-background px-1 font-bold font-mono text-[10px] uppercase shadow-sm',
                              !pick.before
                                ? 'border-primary/50 text-[color-mix(in_oklab,var(--primary)_70%,var(--foreground))] dark:text-primary'
                                : rise > 0
                                  ? 'border-chart-2/50 text-[color-mix(in_oklab,var(--chart-2)_70%,var(--foreground))] dark:text-chart-2'
                                  : 'border-destructive/50 text-[color-mix(in_oklab,var(--destructive)_70%,var(--foreground))] dark:text-destructive',
                            )}
                          >
                            {!pick.before ? (
                              labels.newPick
                            ) : (
                              <>
                                {rise > 0 ? (
                                  <ChevronUpIcon aria-hidden="true" className="size-3" />
                                ) : (
                                  <ChevronDownIcon aria-hidden="true" className="size-3" />
                                )}
                                <span aria-hidden="true">{Math.abs(rise)}</span>
                                <span className="sr-only">{labels.moved(pick.before)}</span>
                              </>
                            )}
                          </span>
                        )}
                      </li>
                    )
                  })}
                  {row.length === 0 && (
                    <li aria-hidden="true" className="self-center px-2 text-muted-foreground">
                      —
                    </li>
                  )}
                </ul>
              </section>
            )
          })}
        </div>
      </div>
    </section>
  )
}

export { PatchNotes05 }
