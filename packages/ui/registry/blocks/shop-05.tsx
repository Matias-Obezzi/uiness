'use client'

import {
  CarIcon,
  CheckIcon,
  CoinsIcon,
  CrownIcon,
  FlameIcon,
  GhostIcon,
  MusicIcon,
  PaletteIcon,
  PlusIcon,
  RocketIcon,
  ShieldIcon,
  ShirtIcon,
  ShoppingCartIcon,
  SparklesIcon,
  SwordIcon,
  XIcon,
} from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { ChipGroup, ChipGroupItem } from '@/components/ui/chip-group'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from '@/components/ui/drawer'
import { HistogramSlider } from '@/components/ui/histogram-slider'
import { Label } from '@/components/ui/label'
import { NativeSelect } from '@/components/ui/native-select'
import { cn } from '@/lib/utils'

export type StoreRarity = 'common' | 'rare' | 'epic' | 'legendary'

export interface StoreItem {
  id: string
  name: string
  /** What it is: an outfit, an emote, a wrap. Also the filter it falls under. */
  type: string
  rarity: StoreRarity
  price: number
  /** A line or two for the quick view. */
  description?: string
  image?: string
  /** Drawn on the item's art when there is no image. */
  icon?: React.ReactNode
}

type Sort = 'featured' | 'low' | 'high'

export interface Shop05Labels {
  balance: string
  filters: string
  rarity: string
  type: string
  price: string
  sort: string
  sorts: Record<Sort, string>
  results: (count: number) => string
  clear: string
  view: (name: string) => string
  add: (name: string) => string
  addToCart: string
  inCart: string
  owned: string
  cart: (count: number) => string
  empty: string
  total: string
  after: string
  remove: (name: string) => string
  checkout: string
  notEnough: string
  rarities: Record<StoreRarity, string>
}

export interface Shop05Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  title?: React.ReactNode
  /** Credits the player has to spend. */
  balance?: number
  /** The currency's name, for screen readers. */
  currency?: string
  items?: StoreItem[]
  /** Ids already owned: they show as owned and never reach the cart. */
  owned?: string[]
  /**
   * Called with the cart at checkout. Return a promise to hold the button until it goes
   * through; the items turn owned and the total comes off once it resolves.
   */
  onCheckout?: (items: StoreItem[]) => unknown
  labels?: Partial<Shop05Labels>
}

const defaultLabels: Shop05Labels = {
  balance: 'Balance',
  filters: 'Filters',
  rarity: 'Rarity',
  type: 'Type',
  price: 'Price',
  sort: 'Sort by',
  sorts: { featured: 'Featured', low: 'Price: low to high', high: 'Price: high to low' },
  results: (count) => `${count} ${count === 1 ? 'item' : 'items'}`,
  clear: 'Clear filters',
  view: (name) => `Quick view: ${name}`,
  add: (name) => `Add ${name} to cart`,
  addToCart: 'Add to cart',
  inCart: 'In cart',
  owned: 'Owned',
  cart: (count) => `Cart, ${count} ${count === 1 ? 'item' : 'items'}`,
  empty: 'Your cart is empty.',
  total: 'Total',
  after: 'Balance after',
  remove: (name) => `Remove ${name}`,
  checkout: 'Check out',
  notEnough: 'Not enough credits',
  rarities: { common: 'Common', rare: 'Rare', epic: 'Epic', legendary: 'Legendary' },
}

const defaultItems: StoreItem[] = [
  {
    id: 'specter',
    name: 'Specter',
    type: 'Outfit',
    rarity: 'epic',
    price: 1200,
    description: 'A cloak stitched from static. Fades at the edges when you stand still.',
    icon: <GhostIcon />,
  },
  {
    id: 'phantom',
    name: 'Phantom Drift',
    type: 'Vehicle',
    rarity: 'legendary',
    price: 2000,
    description: 'Lowered, widened and tuned for corners. Leaves a violet haze when it slides.',
    icon: <CarIcon />,
  },
  {
    id: 'katana',
    name: 'Neon Katana',
    type: 'Melee',
    rarity: 'rare',
    price: 800,
    description: 'Hums when drawn. The blade glows brighter with every elimination.',
    icon: <SwordIcon />,
  },
  {
    id: 'chrome',
    name: 'Liquid Chrome',
    type: 'Wrap',
    rarity: 'rare',
    price: 600,
    description: 'A mirror finish that ripples as you move. Fits every weapon and vehicle.',
    icon: <PaletteIcon />,
  },
  {
    id: 'liftoff',
    name: 'Liftoff',
    type: 'Emote',
    rarity: 'common',
    price: 300,
    description: 'Count down from three and blast off. Lands where you started.',
    icon: <RocketIcon />,
  },
  {
    id: 'crown',
    name: 'Pixel Crown',
    type: 'Banner',
    rarity: 'epic',
    price: 900,
    description: 'For the ones who finish first. Animated on the lobby screen.',
    icon: <CrownIcon />,
  },
  {
    id: 'runner',
    name: 'Night Runner',
    type: 'Outfit',
    rarity: 'common',
    price: 500,
    description: 'A light jacket with reflective stripes, made for running the rooftops.',
    icon: <ShirtIcon />,
  },
  {
    id: 'afterglow',
    name: 'Afterglow',
    type: 'Trail',
    rarity: 'legendary',
    price: 1500,
    description: 'A ribbon of light that lingers behind every jump and glide.',
    icon: <SparklesIcon />,
  },
  {
    id: 'aegis',
    name: 'Aegis',
    type: 'Back bling',
    rarity: 'rare',
    price: 700,
    description: 'A folding shield that opens up when you take damage. Purely for show.',
    icon: <ShieldIcon />,
  },
  {
    id: 'ember',
    name: 'Ember',
    type: 'Trail',
    rarity: 'epic',
    price: 1000,
    description: 'Sparks that drift up and burn out. Brighter at night.',
    icon: <FlameIcon />,
  },
  {
    id: 'bassline',
    name: 'Bassline',
    type: 'Music',
    rarity: 'common',
    price: 400,
    description: 'A lobby track with a drop you can feel through the controller.',
    icon: <MusicIcon />,
  },
]

const RARITIES: StoreRarity[] = ['common', 'rare', 'epic', 'legendary']

/** The theme's chart colors stand in for the rarities, so they follow any theme. */
const rarityColor: Record<StoreRarity, string> = {
  common: 'var(--muted-foreground)',
  rare: 'var(--chart-1)',
  epic: 'var(--chart-4)',
  legendary: 'var(--chart-3)',
}

/** Corners cut at 45°: the shape of a game's menu rather than a web app's. */
const cut =
  '[clip-path:polygon(8px_0,100%_0,100%_calc(100%_-_8px),calc(100%_-_8px)_100%,0_100%,0_8px)]'

const reducedMotion = () =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

const tint = (item: StoreItem) => ({ '--rarity': rarityColor[item.rarity] }) as React.CSSProperties
const fmt = (n: number) => n.toLocaleString('en')

/** Sends a copy of `from` along an arc into `to`, then pops `to`. Skipped with reduced motion. */
function fly(from: Element | null | undefined, to: HTMLElement | null) {
  if (!from || !to || reducedMotion() || typeof to.animate !== 'function') return
  const a = from.getBoundingClientRect()
  const b = to.getBoundingClientRect()
  const ghost = from.cloneNode(true) as HTMLElement
  Object.assign(ghost.style, {
    position: 'fixed',
    left: `${a.left}px`,
    top: `${a.top}px`,
    width: `${a.width}px`,
    height: `${a.height}px`,
    margin: '0',
    zIndex: '60',
    pointerEvents: 'none',
    borderRadius: '12px',
  })
  document.body.append(ghost)
  const dx = b.left + b.width / 2 - (a.left + a.width / 2)
  const dy = b.top + b.height / 2 - (a.top + a.height / 2)
  const flight = ghost.animate(
    [
      { transform: 'none', opacity: 1 },
      // Up and over before it drops in: an arc reads as thrown, a line as teleported.
      {
        transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 120}px) scale(0.55) rotate(-8deg)`,
        opacity: 1,
        offset: 0.5,
      },
      { transform: `translate(${dx}px, ${dy}px) scale(0.1)`, opacity: 0.3 },
    ],
    { duration: 700, easing: 'cubic-bezier(0.5, 0, 0.3, 1)' },
  )
  const land = () => {
    ghost.remove()
    to.animate(
      [{ transform: 'scale(1)' }, { transform: 'scale(1.25)' }, { transform: 'scale(1)' }],
      { duration: 300, easing: 'ease-out' },
    )
  }
  flight.onfinish = land
  flight.oncancel = () => ghost.remove()
}

function Art({
  item,
  big = false,
  className,
}: {
  item: StoreItem
  big?: boolean
  className?: string
}) {
  return (
    <span
      aria-hidden="true"
      data-art=""
      style={tint(item)}
      className={cn(
        'relative flex items-center justify-center overflow-hidden bg-card bg-[radial-gradient(circle_at_50%_60%,color-mix(in_oklab,var(--rarity)_45%,transparent),transparent_70%)]',
        className,
      )}
    >
      {item.image ? (
        <img src={item.image} alt="" className="size-full object-cover" />
      ) : (
        <span
          className={cn(
            'text-(--rarity) drop-shadow-[0_0_14px_var(--rarity)]',
            big ? '[&_svg]:size-24' : '[&_svg]:size-10',
          )}
        >
          {item.icon}
        </span>
      )}
    </span>
  )
}

function Price({
  value,
  currency,
  className,
}: {
  value: number
  currency: string
  className?: string
}) {
  return (
    <span
      className={cn('inline-flex items-center gap-1 font-bold font-mono tabular-nums', className)}
    >
      <CoinsIcon aria-hidden="true" className="size-3.5 text-chart-3" />
      {fmt(value)}
      <span className="sr-only">{currency}</span>
    </span>
  )
}

/**
 * A game's full store: filter by rarity, type and a price range drawn over how prices spread,
 * sort, open any item in a quick view, and add it to a cart it flies into. The cart opens in a
 * drawer with the total and the balance after.
 */
function Shop05({
  title = 'Store',
  balance: initialBalance = 4200,
  currency = 'credits',
  items = defaultItems,
  owned: initialOwned = ['liftoff'],
  onCheckout,
  labels: labelsProp,
  className,
  ...props
}: Shop05Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const prices = items.map((item) => item.price)
  const floor = 0
  const ceiling = Math.ceil(Math.max(100, ...prices) / 100) * 100
  const types = [...new Set(items.map((item) => item.type))]

  const [rarities, setRarities] = React.useState<StoreRarity[]>([])
  const [kinds, setKinds] = React.useState<string[]>([])
  const [range, setRange] = React.useState<[number, number]>([floor, ceiling])
  const [sort, setSort] = React.useState<Sort>('featured')
  const [viewing, setViewing] = React.useState<StoreItem | null>(null)
  const [cart, setCart] = React.useState<string[]>([])
  const [cartOpen, setCartOpen] = React.useState(false)
  const [owned, setOwned] = React.useState(() => new Set(initialOwned))
  const [balance, setBalance] = React.useState(initialBalance)
  const [busy, setBusy] = React.useState(false)
  const cartButton = React.useRef<HTMLButtonElement>(null)

  const shown = items
    .filter(
      (item) =>
        (!rarities.length || rarities.includes(item.rarity)) &&
        (!kinds.length || kinds.includes(item.type)) &&
        item.price >= range[0] &&
        item.price <= range[1],
    )
    .sort((a, b) => (sort === 'low' ? a.price - b.price : sort === 'high' ? b.price - a.price : 0))
  const filtered = rarities.length > 0 || kinds.length > 0 || range[0] > floor || range[1] < ceiling
  const inCart = cart.flatMap((c) => items.filter((item) => item.id === c))
  const total = inCart.reduce((sum, item) => sum + item.price, 0)
  const short = total > balance

  const add = (item: StoreItem, from?: Element | null) => {
    if (owned.has(item.id) || cart.includes(item.id)) return
    setCart((c) => [...c, item.id])
    fly(from, cartButton.current)
  }

  const checkout = async () => {
    if (!inCart.length || short || busy) return
    setBusy(true)
    try {
      await onCheckout?.(inCart)
      setBalance((b) => b - total)
      setOwned((set) => new Set([...set, ...cart]))
      setCart([])
      setCartOpen(false)
    } catch {
      // Checkout failed: the cart stays as it was.
    } finally {
      setBusy(false)
    }
  }

  const action = (
    item: StoreItem,
    onAdd: (e: React.MouseEvent<HTMLButtonElement>) => void,
    full = false,
  ) => {
    const has = owned.has(item.id)
    const added = cart.includes(item.id)
    return (
      <Button
        size={full ? 'lg' : 'icon'}
        variant={has || added ? 'secondary' : 'default'}
        disabled={has || added}
        onClick={onAdd}
        aria-label={full || has || added ? undefined : labels.add(item.name)}
        className={cn(full ? 'font-bold uppercase tracking-wider' : 'size-8', cut)}
      >
        {has || added ? <CheckIcon /> : <PlusIcon />}
        {(full || has || added) && (
          <span className={cn(!full && 'sr-only')}>
            {has ? labels.owned : added ? labels.inCart : labels.addToCart}
          </span>
        )}
      </Button>
    )
  }

  return (
    <section
      data-slot="block-shop-05"
      aria-labelledby={`${id}-title`}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-6xl px-6 py-12">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2
            id={`${id}-title`}
            className="font-black text-[clamp(2.25rem,7cqi,3.5rem)] uppercase italic leading-none tracking-tighter"
          >
            {title}
          </h2>
          <div className="flex items-center gap-2">
            <p
              className={cn(
                'inline-flex h-10 items-center gap-2 border border-chart-3/40 bg-chart-3/10 px-4 font-bold font-mono tabular-nums',
                cut,
              )}
            >
              <CoinsIcon aria-hidden="true" className="size-4 text-chart-3" />
              <span className="sr-only">{`${labels.balance}:`}</span>
              {fmt(balance)}
              <span className="sr-only">{currency}</span>
            </p>
            <Button
              ref={cartButton}
              variant="outline"
              size="icon"
              onClick={() => setCartOpen(true)}
              aria-label={labels.cart(cart.length)}
              className={cn('relative size-10', cut)}
            >
              <ShoppingCartIcon />
              {cart.length > 0 && (
                <span
                  aria-hidden="true"
                  className="absolute top-0.5 right-0.5 flex size-4 items-center justify-center rounded-full bg-primary font-bold font-mono text-[10px] text-primary-foreground"
                >
                  {cart.length}
                </span>
              )}
            </Button>
          </div>
        </div>

        <div className="mt-8 grid gap-8 @3xl:grid-cols-[15rem_minmax(0,1fr)]">
          <aside aria-label={labels.filters} className="grid content-start gap-6">
            <fieldset>
              <legend className="font-mono text-[11px] text-muted-foreground uppercase tracking-[0.25em]">
                {labels.rarity}
              </legend>
              <div className="mt-3 grid grid-cols-2 gap-2.5 @3xl:grid-cols-1">
                {RARITIES.map((rarity) => (
                  <div key={rarity} className="flex items-center gap-2">
                    <Checkbox
                      id={`${id}-${rarity}`}
                      checked={rarities.includes(rarity)}
                      onCheckedChange={(on) =>
                        setRarities((r) => (on ? [...r, rarity] : r.filter((x) => x !== rarity)))
                      }
                    />
                    <Label htmlFor={`${id}-${rarity}`} className="flex-1 font-normal">
                      <span
                        aria-hidden="true"
                        className="size-2 rotate-45"
                        style={{ background: rarityColor[rarity] }}
                      />
                      {labels.rarities[rarity]}
                      <span className="ml-auto font-mono text-muted-foreground text-xs">
                        {items.filter((item) => item.rarity === rarity).length}
                      </span>
                    </Label>
                  </div>
                ))}
              </div>
            </fieldset>

            <div>
              <p
                id={`${id}-type`}
                className="font-mono text-[11px] text-muted-foreground uppercase tracking-[0.25em]"
              >
                {labels.type}
              </p>
              <ChipGroup
                type="multiple"
                size="sm"
                aria-labelledby={`${id}-type`}
                value={kinds}
                onValueChange={setKinds}
                className="mt-3 flex-wrap"
              >
                {types.map((type) => (
                  <ChipGroupItem key={type} value={type}>
                    {type}
                  </ChipGroupItem>
                ))}
              </ChipGroup>
            </div>

            <div>
              <p
                id={`${id}-price`}
                className="font-mono text-[11px] text-muted-foreground uppercase tracking-[0.25em]"
              >
                {labels.price}
              </p>
              <HistogramSlider
                aria-labelledby={`${id}-price`}
                data={prices}
                bins={12}
                min={floor}
                max={ceiling}
                step={100}
                value={range}
                onValueChange={setRange}
                locale="en"
                height={48}
                className="mt-3"
              />
            </div>
          </aside>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-muted-foreground text-sm" aria-live="polite">
                {labels.results(shown.length)}
              </p>
              <div className="flex items-center gap-2">
                {filtered && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setRarities([])
                      setKinds([])
                      setRange([floor, ceiling])
                    }}
                  >
                    <XIcon />
                    {labels.clear}
                  </Button>
                )}
                <NativeSelect
                  size="sm"
                  aria-label={labels.sort}
                  value={sort}
                  onChange={(e) => setSort(e.target.value as Sort)}
                >
                  {(Object.keys(labels.sorts) as Sort[]).map((key) => (
                    <option key={key} value={key}>
                      {labels.sorts[key]}
                    </option>
                  ))}
                </NativeSelect>
              </div>
            </div>

            <ul className="mt-4 grid grid-cols-2 gap-3 @xl:grid-cols-3 @5xl:grid-cols-4">
              {shown.map((item) => (
                <li
                  key={item.id}
                  style={tint(item)}
                  className="group flex flex-col overflow-hidden border border-b-2 border-b-(--rarity) bg-card transition-[border-color,box-shadow] hover:border-(--rarity)/60 hover:shadow-[0_0_24px_-10px_var(--rarity)] motion-reduce:transition-none"
                >
                  <button
                    type="button"
                    onClick={() => setViewing(item)}
                    className="outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset"
                  >
                    <span className="sr-only">{labels.view(item.name)}</span>
                    <Art
                      item={item}
                      className="aspect-[4/3] transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none"
                    />
                  </button>
                  <div className="flex flex-1 flex-col gap-0.5 p-3">
                    <p className="font-mono text-(--rarity) text-[10px] uppercase tracking-[0.2em]">
                      {labels.rarities[item.rarity]} · {item.type}
                    </p>
                    <p className="font-bold leading-tight">{item.name}</p>
                    <div className="mt-auto flex items-center justify-between gap-2 pt-2">
                      <Price value={item.price} currency={currency} />
                      {action(item, (e) =>
                        add(item, e.currentTarget.closest('li')?.querySelector('[data-art]')),
                      )}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <Dialog open={viewing !== null} onOpenChange={(open) => !open && setViewing(null)}>
        {viewing && (
          <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-md" style={tint(viewing)}>
            <Art item={viewing} big className="aspect-video border-b" />
            <div className="grid gap-2 p-6">
              <p className="font-mono text-(--rarity) text-[11px] uppercase tracking-[0.25em]">
                {labels.rarities[viewing.rarity]} · {viewing.type}
              </p>
              <DialogTitle className="font-black text-2xl uppercase italic tracking-tight">
                {viewing.name}
              </DialogTitle>
              <DialogDescription>{viewing.description ?? viewing.type}</DialogDescription>
            </div>
            <DialogFooter className="flex-row items-center justify-between border-t p-6 sm:justify-between">
              <Price value={viewing.price} currency={currency} className="text-lg" />
              {action(
                viewing,
                (e) =>
                  add(
                    viewing,
                    e.currentTarget
                      .closest('[data-slot=dialog-content]')
                      ?.querySelector('[data-art]'),
                  ),
                true,
              )}
            </DialogFooter>
          </DialogContent>
        )}
      </Dialog>

      <Drawer open={cartOpen} onOpenChange={setCartOpen}>
        <DrawerContent side="right">
          <DrawerHeader className="pt-6">
            <DrawerTitle className="font-black uppercase italic tracking-tight">
              {labels.cart(cart.length)}
            </DrawerTitle>
          </DrawerHeader>
          <DrawerBody>
            {inCart.length === 0 ? (
              <p className="py-10 text-center text-muted-foreground text-sm">{labels.empty}</p>
            ) : (
              <ul className="grid gap-2">
                {inCart.map((item) => (
                  <li
                    key={item.id}
                    style={tint(item)}
                    className="flex items-center gap-3 border bg-card p-2"
                  >
                    <Art item={item} className="size-14 shrink-0 [&_svg]:size-7!" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-bold text-sm">{item.name}</p>
                      <p className="font-mono text-(--rarity) text-[10px] uppercase tracking-[0.2em]">
                        {labels.rarities[item.rarity]}
                      </p>
                    </div>
                    <Price value={item.price} currency={currency} className="text-sm" />
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={labels.remove(item.name)}
                      onClick={() => setCart((c) => c.filter((x) => x !== item.id))}
                      className="size-8"
                    >
                      <XIcon />
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </DrawerBody>
          <DrawerFooter className="border-t">
            <dl className="grid gap-1 text-sm">
              <div className="flex justify-between">
                <dt>{labels.total}</dt>
                <dd>
                  <Price value={total} currency={currency} />
                </dd>
              </div>
              <div className="flex justify-between text-muted-foreground">
                <dt>{labels.after}</dt>
                <dd className={cn('font-mono tabular-nums', short && 'text-destructive')}>
                  {fmt(balance - total)}
                </dd>
              </div>
            </dl>
            <Button
              size="lg"
              onClick={checkout}
              disabled={!inCart.length || short || busy}
              className={cn('h-11 font-bold uppercase tracking-wider', cut)}
            >
              {short ? labels.notEnough : labels.checkout}
            </Button>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
    </section>
  )
}

export { Shop05 }
