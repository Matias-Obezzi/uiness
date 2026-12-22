'use client'

import { CrosshairIcon, ShieldIcon, TargetIcon, ZapIcon } from 'lucide-react'
import * as React from 'react'
import { Pattern } from '@/components/ui/pattern'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { cn } from '@/lib/utils'

export type LoadoutRarity = 'common' | 'rare' | 'epic' | 'legendary'

export interface LoadoutStat {
  id: string
  label: string
  /** The character's value with nothing equipped. */
  base: number
  /** The end of the bar. Default 100. */
  max?: number
}

export interface LoadoutSlot {
  id: string
  label: string
  icon?: React.ReactNode
}

export interface LoadoutItem {
  id: string
  /** The `id` of the slot it goes in. */
  slot: string
  name: string
  rarity: LoadoutRarity
  description?: string
  /** Shown instead of the slot's icon. */
  icon?: React.ReactNode
  /** What it adds to each stat, by stat `id`. Negative takes away. */
  mods: Record<string, number>
}

export interface Player04Labels {
  slots: string
  stats: string
  power: string
  equipped: string
  empty: string
  rarity: Record<LoadoutRarity, string>
}

export interface Player04Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** The character's name. Set to null to leave it out. */
  title?: React.ReactNode
  /** Their class or role, above the name. */
  eyebrow?: React.ReactNode
  stats?: LoadoutStat[]
  slots?: LoadoutSlot[]
  items?: LoadoutItem[]
  /** Item `id` equipped in each slot at first, by slot `id`. */
  defaultEquipped?: Record<string, string>
  /** Called with the slot and the item when one is equipped. */
  onEquip?: (slot: string, item: string) => void
  labels?: Partial<Player04Labels>
}

const defaultLabels: Player04Labels = {
  slots: 'Equipment',
  stats: 'Stats',
  power: 'Power',
  equipped: 'Equipped',
  empty: 'Empty',
  rarity: { common: 'Common', rare: 'Rare', epic: 'Epic', legendary: 'Legendary' },
}

const defaultStats: LoadoutStat[] = [
  { id: 'damage', label: 'Damage', base: 20 },
  { id: 'rate', label: 'Fire rate', base: 20 },
  { id: 'range', label: 'Range', base: 20 },
  { id: 'mobility', label: 'Mobility', base: 60 },
  { id: 'armor', label: 'Armor', base: 20 },
  { id: 'utility', label: 'Utility', base: 20 },
]

const defaultSlots: LoadoutSlot[] = [
  { id: 'primary', label: 'Primary', icon: <CrosshairIcon /> },
  { id: 'sidearm', label: 'Sidearm', icon: <TargetIcon /> },
  { id: 'armor', label: 'Armor', icon: <ShieldIcon /> },
  { id: 'gadget', label: 'Gadget', icon: <ZapIcon /> },
]

const defaultItems: LoadoutItem[] = [
  {
    id: 'vx-rifle',
    slot: 'primary',
    name: 'VX Rifle',
    rarity: 'rare',
    description: 'Steady at any range.',
    mods: { damage: 28, rate: 18, range: 20, mobility: -6 },
  },
  {
    id: 'helix',
    slot: 'primary',
    name: 'Helix SMG',
    rarity: 'epic',
    description: 'Shreds up close, light in the hand.',
    mods: { damage: 18, rate: 34, range: 6, mobility: 8 },
  },
  {
    id: 'longshot',
    slot: 'primary',
    name: 'Longshot',
    rarity: 'legendary',
    description: 'One shot, one round.',
    mods: { damage: 44, rate: 4, range: 38, mobility: -14 },
  },
  {
    id: 'p9',
    slot: 'sidearm',
    name: 'P9',
    rarity: 'common',
    mods: { damage: 6, rate: 8 },
  },
  {
    id: 'viper',
    slot: 'sidearm',
    name: 'Viper',
    rarity: 'rare',
    mods: { damage: 10, rate: 4, range: 6 },
  },
  {
    id: 'hand-cannon',
    slot: 'sidearm',
    name: 'Hand Cannon',
    rarity: 'epic',
    description: 'Slow, loud and final.',
    mods: { damage: 16, rate: -4, mobility: -2 },
  },
  {
    id: 'vest',
    slot: 'armor',
    name: 'Light Vest',
    rarity: 'common',
    mods: { armor: 12, mobility: 4 },
  },
  {
    id: 'plate',
    slot: 'armor',
    name: 'Plate Carrier',
    rarity: 'rare',
    mods: { armor: 30, mobility: -10 },
  },
  {
    id: 'phase',
    slot: 'armor',
    name: 'Phase Suit',
    rarity: 'legendary',
    description: 'Bends the hit away, weighs nothing.',
    mods: { armor: 22, mobility: 10 },
  },
  {
    id: 'smoke',
    slot: 'gadget',
    name: 'Smoke',
    rarity: 'common',
    mods: { utility: 14 },
  },
  {
    id: 'drone',
    slot: 'gadget',
    name: 'Recon Drone',
    rarity: 'rare',
    mods: { utility: 24, mobility: -2 },
  },
  {
    id: 'stim',
    slot: 'gadget',
    name: 'Stim Pack',
    rarity: 'epic',
    mods: { utility: 18, mobility: 10, armor: 4 },
  },
]

const rarityColor: Record<LoadoutRarity, string> = {
  common: 'var(--muted-foreground)',
  rare: 'var(--chart-1)',
  epic: 'var(--chart-4)',
  legendary: 'var(--chart-3)',
}

const cut =
  '[clip-path:polygon(8px_0,100%_0,100%_calc(100%_-_8px),calc(100%_-_8px)_100%,0_100%,0_8px)]'

const signed = (n: number) => (n > 0 ? `+${n}` : `−${Math.abs(n)}`)

/** Each stat with what the equipped items add, keyed by stat `id`. */
function totals(stats: LoadoutStat[], items: LoadoutItem[], equipped: Record<string, string>) {
  const worn = items.filter((item) => equipped[item.slot] === item.id)
  return Object.fromEntries(
    stats.map((s) => [s.id, worn.reduce((sum, item) => sum + (item.mods[s.id] ?? 0), s.base)]),
  )
}

/**
 * A character's loadout: a slot for each kind of gear, the items that fit the chosen slot, and
 * the stats with what each item would change. Hover or focus an item to preview it: the bars
 * grow in green or give back in red before anything is equipped.
 */
function Player04({
  title = 'Kairo',
  eyebrow = 'Vanguard',
  stats = defaultStats,
  slots = defaultSlots,
  items = defaultItems,
  defaultEquipped = { primary: 'vx-rifle', sidearm: 'p9', armor: 'vest', gadget: 'smoke' },
  onEquip,
  labels: labelsProp,
  className,
  ...props
}: Player04Props) {
  const labels = {
    ...defaultLabels,
    ...labelsProp,
    rarity: { ...defaultLabels.rarity, ...labelsProp?.rarity },
  }
  const id = React.useId()
  const [equipped, setEquipped] = React.useState(defaultEquipped)
  const [slot, setSlot] = React.useState(slots[0]?.id ?? '')
  const [preview, setPreview] = React.useState<LoadoutItem | null>(null)

  const now = totals(stats, items, equipped)
  const next = preview ? totals(stats, items, { ...equipped, [preview.slot]: preview.id }) : now
  const sum = (t: Record<string, number>) => Object.values(t).reduce((a, b) => a + b, 0)
  const powerDelta = sum(next) - sum(now)
  const shown = preview ?? items.find((item) => item.id === equipped[slot])
  const slotIcon = (slotId: string) => slots.find((s) => s.id === slotId)?.icon

  const changes = (item: LoadoutItem) => {
    const after = totals(stats, items, { ...equipped, [item.slot]: item.id })
    return stats
      .filter((s) => after[s.id] !== now[s.id])
      .map((s) => `${s.label} ${signed((after[s.id] ?? 0) - (now[s.id] ?? 0))}`)
      .join(', ')
  }

  return (
    <section
      data-slot="block-player-04"
      aria-labelledby={title ? `${id}-title` : undefined}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-5xl px-6 py-12">
        {(eyebrow || title) && (
          <div className="mb-6">
            {eyebrow && (
              <p className="font-mono text-primary text-xs uppercase tracking-[0.3em]">{eyebrow}</p>
            )}
            {title && (
              <h2
                id={`${id}-title`}
                className="font-black text-3xl uppercase italic tracking-tight @md:text-4xl"
              >
                {title}
              </h2>
            )}
          </div>
        )}

        <div className="grid gap-4 @3xl:grid-cols-[1.15fr_1fr]">
          <Tabs value={slot} onValueChange={setSlot} className="gap-4 border bg-card p-4 @md:p-5">
            <TabsList
              aria-label={labels.slots}
              className="grid h-auto w-full grid-cols-2 gap-2 rounded-none bg-transparent p-0 @md:grid-cols-4"
            >
              {slots.map((s) => {
                const item = items.find((i) => i.id === equipped[s.id])
                return (
                  <TabsTrigger
                    key={s.id}
                    value={s.id}
                    style={
                      {
                        '--rarity': item ? rarityColor[item.rarity] : 'var(--border)',
                      } as React.CSSProperties
                    }
                    className={cn(
                      'relative h-auto min-h-16 flex-col items-start gap-0.5 overflow-hidden rounded-none border border-border bg-background px-3 py-2 text-left shadow-none',
                      'data-[state=active]:border-primary data-[state=active]:bg-primary/10 data-[state=active]:shadow-[0_0_16px_-6px_var(--primary)] dark:data-[state=active]:border-primary dark:data-[state=active]:bg-primary/10',
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className="absolute inset-y-0 left-0 w-1 bg-(--rarity)"
                    />
                    <span className="flex items-center gap-1.5 font-mono text-[10px] text-muted-foreground uppercase tracking-[0.2em] [&_svg]:size-3">
                      {s.icon}
                      {s.label}
                    </span>
                    <span className="max-w-full truncate font-semibold text-sm">
                      {item?.name ?? labels.empty}
                    </span>
                  </TabsTrigger>
                )
              })}
            </TabsList>

            {slots.map((s) => (
              <TabsContent key={s.id} value={s.id}>
                <ul className="grid grid-cols-2 gap-2 @md:grid-cols-3">
                  {items
                    .filter((item) => item.slot === s.id)
                    .map((item) => {
                      const on = equipped[s.id] === item.id
                      const delta = changes(item)
                      return (
                        <li key={item.id}>
                          <button
                            type="button"
                            aria-pressed={on}
                            aria-describedby={delta ? `${id}-${item.id}` : undefined}
                            onClick={() => {
                              setEquipped((e) => ({ ...e, [s.id]: item.id }))
                              setPreview(null)
                              onEquip?.(s.id, item.id)
                            }}
                            onPointerEnter={() => setPreview(item)}
                            onPointerLeave={() => setPreview(null)}
                            onFocus={() => setPreview(item)}
                            onBlur={() => setPreview(null)}
                            style={{ '--rarity': rarityColor[item.rarity] } as React.CSSProperties}
                            className={cn(
                              'group relative flex h-full w-full flex-col items-center gap-2 overflow-hidden border bg-[radial-gradient(circle_at_50%_35%,color-mix(in_oklab,var(--rarity)_22%,transparent),transparent_70%)] px-2 pt-4 pb-2 text-center outline-none transition-colors hover:border-(--rarity) focus-visible:ring-[3px] focus-visible:ring-ring/50',
                              on ? 'border-(--rarity) bg-(--rarity)/10' : 'border-border',
                            )}
                          >
                            <span
                              aria-hidden="true"
                              className="text-(--rarity) drop-shadow-[0_0_10px_var(--rarity)] transition-transform group-hover:scale-110 motion-reduce:transition-none [&_svg]:size-7"
                            >
                              {item.icon ?? s.icon}
                            </span>
                            <span className="w-full truncate font-semibold text-sm">
                              {item.name}
                            </span>
                            <span
                              className={cn(
                                'font-mono text-[10px] uppercase tracking-[0.2em]',
                                on ? 'text-foreground' : 'text-(--rarity)',
                              )}
                            >
                              {on ? labels.equipped : labels.rarity[item.rarity]}
                            </span>
                            {/* What it adds, for touch screens that cannot hover to preview. */}
                            <span
                              aria-hidden="true"
                              className="mt-auto grid w-full gap-0.5 border-t pt-2 font-mono text-[10px] leading-4 tabular-nums"
                            >
                              {stats
                                .filter((st) => item.mods[st.id])
                                .map((st) => (
                                  <span key={st.id} className="flex justify-between gap-2">
                                    <span className="truncate text-muted-foreground">
                                      {st.label}
                                    </span>
                                    <span
                                      className={
                                        (item.mods[st.id] ?? 0) > 0
                                          ? 'text-chart-2'
                                          : 'text-destructive'
                                      }
                                    >
                                      {signed(item.mods[st.id] ?? 0)}
                                    </span>
                                  </span>
                                ))}
                            </span>
                            {delta && (
                              <span id={`${id}-${item.id}`} className="sr-only">
                                {delta}
                              </span>
                            )}
                          </button>
                        </li>
                      )
                    })}
                </ul>
              </TabsContent>
            ))}
          </Tabs>

          <div className="flex flex-col gap-4 border bg-card p-4 @md:p-5">
            {shown && (
              <div
                style={{ '--rarity': rarityColor[shown.rarity] } as React.CSSProperties}
                className="relative flex items-center gap-4 overflow-hidden border border-(--rarity)/40 bg-[linear-gradient(110deg,color-mix(in_oklab,var(--rarity)_22%,transparent),transparent_70%)] p-4"
              >
                <Pattern variant="grid" className="text-(--rarity)/15" />
                <span
                  aria-hidden="true"
                  className={cn(
                    'relative flex size-14 shrink-0 items-center justify-center bg-(--rarity)/15 text-(--rarity) drop-shadow-[0_0_12px_var(--rarity)] [&_svg]:size-7',
                    cut,
                  )}
                >
                  {shown.icon ?? slotIcon(shown.slot)}
                </span>
                <div className="relative min-w-0">
                  <p className="font-mono text-(--rarity) text-[10px] uppercase tracking-[0.2em]">
                    {labels.rarity[shown.rarity]}
                  </p>
                  <p className="truncate font-black text-lg uppercase italic">{shown.name}</p>
                  {shown.description && (
                    <p className="text-muted-foreground text-xs">{shown.description}</p>
                  )}
                </div>
              </div>
            )}

            <div className="flex items-baseline justify-between">
              <h3 className="font-bold uppercase tracking-wide">{labels.stats}</h3>
              <p className="font-mono text-sm tabular-nums">
                <span className="text-[11px] text-muted-foreground uppercase tracking-[0.2em]">
                  {labels.power}{' '}
                </span>
                <span className="font-bold">{sum(next)}</span>
                {powerDelta !== 0 && (
                  <span
                    className={cn(
                      'ml-1.5 font-bold',
                      powerDelta > 0 ? 'text-chart-2' : 'text-destructive',
                    )}
                  >
                    {signed(powerDelta)}
                  </span>
                )}
              </p>
            </div>

            <dl className="grid gap-3">
              {stats.map((s) => {
                const max = s.max ?? 100
                const from = now[s.id] ?? 0
                const to = next[s.id] ?? 0
                const pct = (n: number) => `${(Math.max(0, Math.min(n, max)) / max) * 100}%`
                return (
                  <div key={s.id}>
                    <div className="flex items-baseline justify-between font-mono text-xs tabular-nums">
                      <dt className="text-muted-foreground uppercase tracking-[0.15em]">
                        {s.label}
                      </dt>
                      <dd className="font-bold">
                        {to}
                        {to !== from && (
                          <span
                            className={cn(
                              'ml-1.5',
                              to > from ? 'text-chart-2' : 'text-destructive',
                            )}
                          >
                            {signed(to - from)}
                          </span>
                        )}
                      </dd>
                    </div>
                    <div aria-hidden="true" className="relative mt-1 h-2 -skew-x-12 bg-muted">
                      <span
                        className="absolute inset-y-0 left-0 bg-primary transition-[width] duration-300 motion-reduce:transition-none"
                        style={{ width: pct(Math.min(from, to)) }}
                      />
                      {to !== from && (
                        <span
                          className={cn(
                            'absolute inset-y-0',
                            to > from
                              ? 'bg-chart-2 shadow-[0_0_8px_var(--chart-2)]'
                              : 'bg-destructive/70',
                          )}
                          style={{
                            left: pct(Math.min(from, to)),
                            width: `calc(${pct(Math.max(from, to))} - ${pct(Math.min(from, to))})`,
                          }}
                        />
                      )}
                    </div>
                  </div>
                )
              })}
            </dl>
          </div>
        </div>
      </div>
    </section>
  )
}

export { Player04 }
