'use client'

import { CheckIcon, CrownIcon, GemIcon, MinusIcon } from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { HoloCard } from '@/components/ui/holo-card'
import {
  RadioCards,
  RadioCardsDescription,
  RadioCardsItem,
  RadioCardsPrice,
  RadioCardsTitle,
} from '@/components/ui/radio-cards'
import { cn } from '@/lib/utils'

export interface PassPerk {
  label: string
  /** `true` for a tick, `false` for a dash, or a figure like "100" or "+10%". */
  free: boolean | string
  premium: boolean | string
}

export interface PassOffer {
  id: string
  name: string
  /** As written text, in gems. */
  price: string
  description?: string
  /** A short tag like "Save 30%". */
  badge?: string
}

export interface BattlePass03Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  season?: string
  title?: React.ReactNode
  description?: React.ReactNode
  /** The big mark on the card, like the season's number. */
  mark?: string
  perks?: PassPerk[]
  offers?: PassOffer[]
  /** Called with the chosen offer. */
  onBuy?: (offer: PassOffer) => void
  labels?: Partial<BattlePass03Labels>
}

export interface BattlePass03Labels {
  pass: string
  free: string
  premium: string
  perk: string
  offers: string
  buy: string
  included: string
  missing: string
}

const defaultLabels: BattlePass03Labels = {
  pass: 'Premium pass',
  free: 'Free',
  premium: 'Premium',
  perk: 'What you get',
  offers: 'Choose an offer',
  buy: 'Buy for',
  included: 'Included',
  missing: 'Not included',
}

const defaultPerks: PassPerk[] = [
  { label: 'Tier rewards', free: '32', premium: '100' },
  { label: 'Exclusive outfits', free: false, premium: '8' },
  { label: 'Drift cars', free: false, premium: '3' },
  { label: 'Credits back', free: '300', premium: '1,500' },
  { label: 'Match XP boost', free: false, premium: '+10%' },
  { label: 'Seasonal challenges', free: true, premium: true },
]

const defaultOffers: PassOffer[] = [
  { id: 'pass', name: 'Premium pass', price: '950', description: 'Every premium reward' },
  {
    id: 'bundle',
    name: 'Pass + 25 tiers',
    price: '2,800',
    description: 'Jump ahead 25 tiers now',
    badge: 'Save 30%',
  },
]

/** Corners cut at 45°: the shape of a game's menu rather than a web app's. */
const cut =
  '[clip-path:polygon(10px_0,100%_0,100%_calc(100%_-_10px),calc(100%_-_10px)_100%,0_100%,0_10px)]'

function Cell({ value, labels }: { value: boolean | string; labels: BattlePass03Labels }) {
  if (value === true)
    return (
      <>
        <CheckIcon aria-hidden="true" className="mx-auto size-4" />
        <span className="sr-only">{labels.included}</span>
      </>
    )
  if (value === false)
    return (
      <>
        <MinusIcon aria-hidden="true" className="mx-auto size-4 opacity-40" />
        <span className="sr-only">{labels.missing}</span>
      </>
    )
  return <span className="font-bold font-mono tabular-nums">{value}</span>
}

/**
 * The upsell for a season's premium pass: the pass as a holographic card that tilts and
 * catches the light, what the free and premium tracks each give, and the offers to buy it.
 */
function BattlePass03({
  season = 'Season 04',
  title = 'Go premium',
  description = 'Unlock the premium track and every reward on it, from the first tier to the last car.',
  mark = 'S04',
  perks = defaultPerks,
  offers = defaultOffers,
  onBuy,
  labels: labelsProp,
  className,
  ...props
}: BattlePass03Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const [choice, setChoice] = React.useState(offers[0]?.id ?? '')
  const offer = offers.find((o) => o.id === choice) ?? offers[0]

  return (
    <section
      data-slot="block-battle-pass-03"
      aria-labelledby={`${id}-title`}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto grid max-w-5xl items-center gap-10 px-6 py-12 @3xl:grid-cols-[minmax(0,20rem)_1fr] @3xl:gap-14">
        <HoloCard className="mx-auto aspect-[5/7] w-full max-w-72 rounded-2xl">
          {/* Always dark, with white type, so the foil reads in any theme. */}
          <div className="relative flex size-full flex-col justify-between overflow-hidden rounded-2xl border border-white/15 bg-[radial-gradient(120%_80%_at_50%_0%,color-mix(in_oklab,var(--primary)_55%,transparent),transparent_70%),radial-gradient(100%_60%_at_50%_110%,color-mix(in_oklab,var(--chart-4)_60%,transparent),transparent_70%)] bg-neutral-950 p-5 text-white">
            <div className="flex items-center justify-between font-mono text-[10px] text-white/70 uppercase tracking-[0.25em]">
              <span>{season}</span>
              <CrownIcon aria-hidden="true" className="size-5 text-white" />
            </div>
            <p
              aria-hidden="true"
              className="text-center font-black text-[clamp(4rem,30cqi,6rem)] text-transparent italic leading-none tracking-tighter [-webkit-text-stroke:2px_rgb(255_255_255/0.85)]"
            >
              {mark}
            </p>
            <div>
              <p className="font-black text-2xl uppercase italic leading-none tracking-tight">
                {labels.pass}
              </p>
              <div aria-hidden="true" className="mt-3 flex gap-0.5">
                {Array.from({ length: 12 }, (_, i) => (
                  <span
                    // biome-ignore lint/suspicious/noArrayIndexKey: decoration, positions only
                    key={i}
                    className="h-1.5 flex-1 -skew-x-12 bg-white/80"
                  />
                ))}
              </div>
            </div>
          </div>
        </HoloCard>

        <div>
          <p className="font-mono text-primary text-xs uppercase tracking-[0.25em]">{season}</p>
          <h2
            id={`${id}-title`}
            className="mt-1 font-black text-[clamp(2.25rem,7cqi,3.5rem)] uppercase italic leading-none tracking-tighter"
          >
            {title}
          </h2>
          {description && <p className="mt-3 max-w-prose text-muted-foreground">{description}</p>}

          <table className="mt-6 w-full border-collapse text-sm">
            <thead>
              <tr className="font-mono text-xs uppercase tracking-[0.2em]">
                <th scope="col" className="py-2 text-left font-normal text-muted-foreground">
                  {labels.perk}
                </th>
                <th scope="col" className="w-24 py-2 font-normal text-muted-foreground">
                  {labels.free}
                </th>
                <th
                  scope="col"
                  className="w-24 border-primary border-t-2 bg-primary/10 py-2 font-bold text-primary"
                >
                  <span className="inline-flex items-center gap-1">
                    <CrownIcon aria-hidden="true" className="size-3.5" />
                    {labels.premium}
                  </span>
                </th>
              </tr>
            </thead>
            <tbody>
              {perks.map((p) => (
                <tr key={p.label} className="border-t">
                  <th scope="row" className="py-2.5 text-left font-medium">
                    {p.label}
                  </th>
                  <td className="py-2.5 text-center text-muted-foreground">
                    <Cell value={p.free} labels={labels} />
                  </td>
                  <td className="bg-primary/10 py-2.5 text-center text-primary">
                    <Cell value={p.premium} labels={labels} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {offer && (
            <div className="mt-6 space-y-4">
              <RadioCards
                aria-label={labels.offers}
                value={choice}
                onValueChange={setChoice}
                // Square like the cards, for the cut-and-edge look of the gaming blocks.
                className="[&>[data-slot=radio-cards-ring]]:rounded-none"
              >
                {offers.map((o) => (
                  <RadioCardsItem key={o.id} value={o.id} className="rounded-none">
                    {o.badge && (
                      <span className="bg-chart-3 px-1.5 py-0.5 font-bold font-mono text-[10px] text-background uppercase tracking-wider">
                        {o.badge}
                      </span>
                    )}
                    <RadioCardsTitle className="font-bold uppercase tracking-wide">
                      {o.name}
                    </RadioCardsTitle>
                    {o.description && (
                      <RadioCardsDescription>{o.description}</RadioCardsDescription>
                    )}
                    <RadioCardsPrice className="inline-flex items-center gap-1 font-mono">
                      <GemIcon aria-hidden="true" className="size-3.5 text-primary" />
                      {o.price}
                    </RadioCardsPrice>
                  </RadioCardsItem>
                ))}
              </RadioCards>
              <Button
                size="lg"
                onClick={() => onBuy?.(offer)}
                className={cn(
                  'h-12 w-full px-6 font-bold uppercase tracking-wider shadow-[0_0_32px_-6px_var(--primary)] @md:w-auto',
                  cut,
                )}
              >
                <CrownIcon />
                {labels.buy}{' '}
                <span className="inline-flex items-center gap-1 font-mono">
                  <GemIcon aria-hidden="true" className="size-3.5" />
                  {offer.price}
                </span>
              </Button>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

export { BattlePass03 }
