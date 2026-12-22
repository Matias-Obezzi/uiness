'use client'

import { CarIcon, CrownIcon, GiftIcon, MusicIcon, PaletteIcon, SparklesIcon } from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { confetti } from '@/components/ui/confetti'
import { FlipCard, FlipCardBack, FlipCardFront } from '@/components/ui/flip-card'
import { LightRays } from '@/components/ui/light-rays'
import { Sparkles } from '@/components/ui/sparkles'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { cn } from '@/lib/utils'

export type PassRarity = 'common' | 'rare' | 'epic' | 'legendary'

export interface DropReward {
  name: string
  /** What kind of item, like "Outfit" or "Emote". */
  type?: string
  rarity: PassRarity
  icon?: React.ReactNode
}

export interface BattlePass05Labels {
  open: string
  next: string
  done: string
  sealed: string
  opened: string
  got: string
  collected: string
  rarity: Record<PassRarity, string>
}

export interface BattlePass05Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  season?: string
  title?: React.ReactNode
  /** The rewards waiting to be opened, in order. */
  rewards?: DropReward[]
  /** Called as each reward is revealed. */
  onReveal?: (reward: DropReward, index: number) => void
  labels?: Partial<BattlePass05Labels>
}

const defaultLabels: BattlePass05Labels = {
  open: 'Open',
  next: 'Next reward',
  done: 'All rewards opened',
  sealed: 'Sealed reward',
  opened: 'opened',
  got: 'You got',
  collected: 'Collected',
  rarity: { common: 'Common', rare: 'Rare', epic: 'Epic', legendary: 'Legendary' },
}

const defaultRewards: DropReward[] = [
  { name: 'Synthwave track', type: 'Music', rarity: 'common', icon: <MusicIcon /> },
  { name: 'Chrome wrap', type: 'Wrap', rarity: 'rare', icon: <PaletteIcon /> },
  { name: 'Glitch emote', type: 'Emote', rarity: 'epic', icon: <SparklesIcon /> },
  { name: 'Crown banner', type: 'Banner', rarity: 'epic', icon: <CrownIcon /> },
  { name: 'Drift car Mk 1', type: 'Vehicle', rarity: 'legendary', icon: <CarIcon /> },
]

/** The theme's chart colors stand in for the rarities, so they follow any theme. */
const rarityColor: Record<PassRarity, string> = {
  common: 'var(--muted-foreground)',
  rare: 'var(--chart-1)',
  epic: 'var(--chart-4)',
  legendary: 'var(--chart-3)',
}

/** The shake before it opens: harder for the rarer rewards, as a tease. */
const shake = (rarity: PassRarity) => {
  const a = rarity === 'legendary' ? 6 : rarity === 'epic' ? 4 : 2
  return [0, -a, a, -a, a, -a / 2, 0].map((deg, i) => ({
    transform: `rotate(${deg}deg) scale(${i === 0 || i === 6 ? 1 : 1.03})`,
  }))
}

type Phase = 'sealed' | 'opening' | 'open'

/**
 * Rewards opened one at a time, like a loot drop: the sealed card shakes, turns over on the
 * reward and glows in its rarity, with light and confetti for the rarest. Each one joins the
 * collection below. Reduced motion turns it over at once, without the show.
 */
function BattlePass05({
  season = 'Season 04',
  title = 'Rewards unlocked',
  rewards = defaultRewards,
  onReveal,
  labels: labelsProp,
  className,
  ...props
}: BattlePass05Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const reduced = useReducedMotion()
  const [index, setIndex] = React.useState(0)
  const [phase, setPhase] = React.useState<Phase>('sealed')
  const card = React.useRef<HTMLDivElement>(null)
  const reward = rewards[index]
  const rare = reward && (reward.rarity === 'epic' || reward.rarity === 'legendary')
  const opened = phase === 'open' ? index + 1 : index
  const last = index >= rewards.length - 1

  const reveal = () => {
    if (!reward) return
    setPhase('open')
    onReveal?.(reward, index)
    if (reward.rarity !== 'common')
      confetti({
        element: card.current,
        particleCount: reward.rarity === 'legendary' ? 140 : rare ? 80 : 40,
        spread: reward.rarity === 'legendary' ? 120 : 70,
        colors: [rarityColor[reward.rarity], 'var(--primary)', '#ffffff'],
        shapes: ['star', 'square', 'strip'],
      })
  }

  const open = () => {
    const el = card.current
    if (!reward || phase !== 'sealed') return
    // No show without motion, or where the browser cannot animate (tests, old engines).
    if (reduced || !el || typeof el.animate !== 'function') return reveal()
    setPhase('opening')
    el.animate(shake(reward.rarity), { duration: 650, easing: 'ease-in-out' }).onfinish = reveal
  }

  const next = () => {
    setIndex((i) => i + 1)
    setPhase('sealed')
  }

  const color = reward ? rarityColor[reward.rarity] : 'var(--primary)'

  return (
    <section
      data-slot="block-battle-pass-05"
      aria-labelledby={`${id}-title`}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-5xl px-6 py-12 text-center">
        <p className="font-mono text-primary text-xs uppercase tracking-[0.25em]">{season}</p>
        <h2
          id={`${id}-title`}
          className="mt-1 font-black text-[clamp(2.25rem,7cqi,3.5rem)] uppercase italic leading-none tracking-tighter"
        >
          {title}
        </h2>
        <p className="mt-2 font-mono text-muted-foreground text-xs uppercase tracking-[0.2em] tabular-nums">
          {opened}/{rewards.length} {labels.opened}
        </p>

        <div
          style={{ '--rarity': color } as React.CSSProperties}
          className="relative mx-auto mt-8 flex max-w-xl justify-center overflow-hidden py-10"
        >
          {phase === 'open' && rare && (
            // Faded at the edges, so the beams do not end on the stage's hard sides.
            <div className="absolute inset-0 [mask-image:radial-gradient(closest-side,#000_55%,transparent)]">
              <LightRays color={color} className="opacity-70" />
            </div>
          )}
          {reward && (
            <div ref={card} className="relative w-56">
              <FlipCard trigger="manual" flipped={phase === 'open'} className="aspect-[3/4] w-full">
                <FlipCardFront className="flex flex-col items-center justify-center gap-4 overflow-hidden rounded-none border-2 border-primary/40 bg-[repeating-linear-gradient(45deg,transparent_0_10px,color-mix(in_oklab,var(--primary)_10%,transparent)_10px_20px)] bg-card">
                  <GiftIcon
                    aria-hidden="true"
                    className="size-16 text-primary drop-shadow-[0_0_16px_var(--primary)]"
                  />
                  <span className="font-mono text-muted-foreground text-xs uppercase tracking-[0.2em]">
                    {labels.sealed}
                  </span>
                </FlipCardFront>
                <FlipCardBack className="relative flex flex-col items-center justify-center gap-3 overflow-hidden rounded-none border-(--rarity) border-2 bg-[radial-gradient(circle_at_50%_40%,color-mix(in_oklab,var(--rarity)_40%,transparent),transparent_70%)] bg-card p-4 shadow-[0_0_48px_-8px_var(--rarity)]">
                  {rare && <Sparkles color={color} density={3} />}
                  <span
                    aria-hidden="true"
                    className="relative text-(--rarity) drop-shadow-[0_0_20px_var(--rarity)] [&_svg]:size-16"
                  >
                    {reward.icon}
                  </span>
                  <span className="relative font-black text-lg uppercase italic leading-tight tracking-tight">
                    {reward.name}
                  </span>
                  <span className="relative font-mono text-(--rarity) text-xs uppercase tracking-[0.2em]">
                    {labels.rarity[reward.rarity]}
                    {reward.type && ` · ${reward.type}`}
                  </span>
                </FlipCardBack>
              </FlipCard>
            </div>
          )}
        </div>

        <p role="status" className="sr-only">
          {phase === 'open' && reward
            ? `${labels.got}: ${reward.name}, ${labels.rarity[reward.rarity]}`
            : ''}
        </p>

        <div className="mt-2 flex justify-center">
          {/* One button throughout, so keyboard focus stays on it from one reward to the next. */}
          <Button
            size="lg"
            onClick={phase === 'open' ? (last ? undefined : next) : open}
            aria-disabled={phase === 'opening' || (phase === 'open' && last) || undefined}
            className={cn(
              'h-12 px-8 font-bold uppercase tracking-wider',
              phase === 'sealed' && 'shadow-[0_0_32px_-6px_var(--primary)]',
              phase === 'open' &&
                last &&
                'bg-transparent text-chart-2 shadow-none aria-disabled:opacity-100',
            )}
          >
            {phase === 'open' ? (
              last ? (
                labels.done
              ) : (
                labels.next
              )
            ) : (
              <>
                <GiftIcon />
                {labels.open}
              </>
            )}
          </Button>
        </div>

        {opened > 0 && (
          <div className="mt-10 text-left">
            <h3 className="font-mono text-muted-foreground text-xs uppercase tracking-[0.2em]">
              {labels.collected}
            </h3>
            <ul className="mt-3 grid grid-cols-[repeat(auto-fill,minmax(6.5rem,1fr))] gap-2">
              {rewards.slice(0, opened).map((r, i) => (
                <li
                  // biome-ignore lint/suspicious/noArrayIndexKey: the same reward can drop twice
                  key={i}
                  style={{ '--rarity': rarityColor[r.rarity] } as React.CSSProperties}
                  className="flex flex-col items-center gap-1.5 border border-b-2 border-b-(--rarity) bg-[linear-gradient(to_top,color-mix(in_oklab,var(--rarity)_25%,transparent),transparent_75%)] p-3 text-center"
                >
                  <span aria-hidden="true" className="text-(--rarity) [&_svg]:size-6">
                    {r.icon}
                  </span>
                  <span className="line-clamp-2 font-medium text-[11px] leading-tight">
                    {r.name}
                  </span>
                  <span className="sr-only">{labels.rarity[r.rarity]}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  )
}

export { BattlePass05 }
