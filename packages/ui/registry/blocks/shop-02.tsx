'use client'

import { CoinsIcon } from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { confetti } from '@/components/ui/confetti'
import { Odometer } from '@/components/ui/odometer'
import { RadioCards, RadioCardsItem, RadioCardsTitle } from '@/components/ui/radio-cards'
import { cn } from '@/lib/utils'

export interface CreditPack {
  id: string
  /** Credits in the pack before the bonus. */
  amount: number
  /** Extra credits on top. */
  bonus?: number
  /** The real money price, already formatted: "$4.99". */
  price: string
  /** A ribbon on the card: "Most popular", "Best value". */
  tag?: string
}

export interface Shop02Labels {
  balance: string
  youGet: string
  after: string
  bonus: (bonus: number) => string
  buy: (price: string) => string
  added: (credits: number) => string
}

export interface Shop02Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  title?: React.ReactNode
  description?: React.ReactNode
  /** Credits the player has now. */
  balance?: number
  /** The currency's name, for screen readers. */
  currency?: string
  /** The packs, smallest first: the coin piles grow along the row. */
  packs?: CreditPack[]
  /** The pack picked at first. Default the one tagged, or the first. */
  defaultPack?: string
  /**
   * Called to charge for the pack. Return a promise to hold the button until payment clears;
   * the credits land on the balance once it resolves, and nothing changes if it rejects.
   */
  onPurchase?: (pack: CreditPack) => unknown
  labels?: Partial<Shop02Labels>
}

const defaultLabels: Shop02Labels = {
  balance: 'Balance',
  youGet: 'You get',
  after: 'Balance after',
  bonus: (bonus) => `+${bonus.toLocaleString('en')} bonus`,
  buy: (price) => `Buy for ${price}`,
  added: (credits) => `${credits.toLocaleString('en')} credits added`,
}

const defaultPacks: CreditPack[] = [
  { id: 'p1', amount: 500, price: '$4.99' },
  { id: 'p2', amount: 1000, bonus: 100, price: '$9.99' },
  { id: 'p3', amount: 2500, bonus: 400, price: '$19.99', tag: 'Most popular' },
  { id: 'p4', amount: 5000, bonus: 1250, price: '$39.99' },
  { id: 'p5', amount: 10000, bonus: 3500, price: '$79.99', tag: 'Best value' },
]

/** Corners cut at 45°: the shape of a game's menu rather than a web app's. */
const cut =
  '[clip-path:polygon(8px_0,100%_0,100%_calc(100%_-_8px),calc(100%_-_8px)_100%,0_100%,0_8px)]'

/** Coins per stack, so a pile looks heaped rather than stamped out. */
const heights = [4, 6, 3, 5, 7, 4]

/** A pile of coin stacks drawn in CSS: one stack for the first pack, one more for each after. */
function Pile({ stacks }: { stacks: number }) {
  return (
    <span aria-hidden="true" className="flex h-20 items-end justify-center gap-0.5">
      {heights.slice(0, stacks).map((coins, s) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: stacks never reorder
        <span key={s} className="flex flex-col-reverse">
          {Array.from({ length: coins }, (_, c) => (
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: coins never reorder
              key={c}
              className="-mt-1.5 h-2.5 w-5 rounded-[50%] @xl:w-7 border border-chart-3 bg-[color-mix(in_oklab,var(--chart-3)_70%,var(--background))] shadow-[inset_0_-2px_0_color-mix(in_oklab,var(--chart-3)_50%,black)] transition-transform duration-300 group-hover/card:-translate-y-0.5 motion-reduce:transition-none"
            />
          ))}
        </span>
      ))}
    </span>
  )
}

/**
 * A game's credit store: packs as cards whose coin piles grow with the pack, the bonus on each,
 * and a total that rolls to show what the player gets and the balance after. Buying rolls the
 * balance up and throws a few coins.
 */
function Shop02({
  title = 'Get credits',
  description = 'Credits buy outfits, emotes and passes. Bigger packs come with more bonus.',
  balance: initialBalance = 2600,
  currency = 'credits',
  packs = defaultPacks,
  defaultPack,
  onPurchase,
  labels: labelsProp,
  className,
  ...props
}: Shop02Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const [picked, setPicked] = React.useState(
    () => defaultPack ?? packs.find((p) => p.tag)?.id ?? packs[0]?.id ?? '',
  )
  const [balance, setBalance] = React.useState(initialBalance)
  const [busy, setBusy] = React.useState(false)
  const [status, setStatus] = React.useState('')
  const button = React.useRef<HTMLButtonElement>(null)
  const pack = packs.find((p) => p.id === picked)
  const total = pack ? pack.amount + (pack.bonus ?? 0) : 0

  const buy = async () => {
    if (!pack || busy) return
    setBusy(true)
    try {
      await onPurchase?.(pack)
      setBalance((b) => b + total)
      setStatus(labels.added(total))
      confetti({
        element: button.current,
        particleCount: 40,
        spread: 70,
        velocity: 40,
        shapes: ['circle'],
        colors: ['var(--chart-3)'],
      })
    } catch {
      // Payment failed: the balance stays as it was.
    } finally {
      setBusy(false)
    }
  }

  return (
    <section
      data-slot="block-shop-02"
      aria-labelledby={`${id}-title`}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-5xl px-6 py-12">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-xl">
            <h2
              id={`${id}-title`}
              className="font-black text-[clamp(2.25rem,7cqi,3.5rem)] uppercase italic leading-none tracking-tighter"
            >
              {title}
            </h2>
            {description && <p className="mt-3 text-muted-foreground">{description}</p>}
          </div>
          <p
            className={cn(
              'inline-flex items-center gap-2 border border-chart-3/40 bg-chart-3/10 px-4 py-2 font-bold font-mono',
              cut,
            )}
          >
            <CoinsIcon aria-hidden="true" className="size-4 text-chart-3" />
            <span className="sr-only">{`${labels.balance}:`}</span>
            <Odometer value={balance} locale="en" />
            <span className="sr-only">{currency}</span>
          </p>
        </div>

        <RadioCards
          aria-label={typeof title === 'string' ? title : labels.youGet}
          value={picked}
          onValueChange={setPicked}
          className="mt-8 grid-cols-2 @xl:grid-cols-3 @4xl:grid-cols-5 [&>[data-slot=radio-cards-ring]]:rounded-none [&>[data-slot=radio-cards-ring]]:border-chart-3"
        >
          {packs.map((p, i) => (
            <RadioCardsItem
              key={p.id}
              value={p.id}
              indicator={false}
              className="items-center gap-2 overflow-hidden rounded-none px-3 pt-8 pb-4 text-center data-[state=checked]:bg-chart-3/5 data-[state=checked]:shadow-[0_0_40px_-16px_var(--chart-3)]"
            >
              {p.tag && (
                <span className="absolute inset-x-0 top-0 bg-chart-3 py-1 font-bold font-mono text-[10px] text-background uppercase tracking-[0.2em]">
                  {p.tag}
                </span>
              )}
              <Pile stacks={Math.min(i + 1, heights.length)} />
              <RadioCardsTitle className="font-black font-mono text-2xl tabular-nums">
                {p.amount.toLocaleString('en')}
                <span className="sr-only">{` ${currency}`}</span>
              </RadioCardsTitle>
              <span
                className={cn(
                  'font-bold font-mono text-[11px] text-chart-2 uppercase tracking-wider',
                  !p.bonus && 'invisible',
                )}
              >
                {p.bonus ? labels.bonus(p.bonus) : '·'}
              </span>
              <span className="mt-1 font-semibold text-muted-foreground text-sm">{p.price}</span>
            </RadioCardsItem>
          ))}
        </RadioCards>

        {pack && (
          <div
            className={cn(
              'mt-6 flex flex-wrap items-center justify-between gap-x-8 gap-y-4 border bg-card p-5',
              cut,
            )}
          >
            <dl className="flex flex-wrap gap-x-10 gap-y-3">
              <div>
                <dt className="font-mono text-[11px] text-muted-foreground uppercase tracking-[0.25em]">
                  {labels.youGet}
                </dt>
                <dd className="mt-1 inline-flex items-center gap-2 font-black font-mono text-3xl">
                  <CoinsIcon aria-hidden="true" className="size-6 text-chart-3" />
                  <Odometer value={total} locale="en" />
                </dd>
              </div>
              <div>
                <dt className="font-mono text-[11px] text-muted-foreground uppercase tracking-[0.25em]">
                  {labels.after}
                </dt>
                <dd className="mt-1 font-bold font-mono text-3xl text-muted-foreground">
                  <Odometer value={balance + total} locale="en" />
                </dd>
              </div>
            </dl>
            <Button
              ref={button}
              size="lg"
              onClick={buy}
              disabled={busy}
              className={cn('h-12 px-8 font-bold uppercase tracking-wider', cut)}
            >
              {labels.buy(pack.price)}
            </Button>
          </div>
        )}
        <p className="sr-only" aria-live="polite">
          {status}
        </p>
      </div>
    </section>
  )
}

export { Shop02 }
