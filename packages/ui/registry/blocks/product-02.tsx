'use client'

import { ShoppingBagIcon, StarIcon, ZoomInIcon } from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { Lens } from '@/components/ui/lens'
import { RadioCards, RadioCardsItem } from '@/components/ui/radio-cards'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Rating } from '@/components/ui/rating'
import { useInView } from '@/hooks/use-in-view'
import { cn } from '@/lib/utils'

export interface Product02Variant {
  id: string
  name: string
  /** The picture shown, and zoomed, while this variant is chosen. */
  image: { src: string; alt: string }
  /** False shows the variant as sold out. Default true. */
  inStock?: boolean
}

export interface Product02Frame {
  id: string
  name: string
  /** The frame's color. `null` shows the picture unframed. */
  color: string | null
  /** Added to the price. */
  price?: number
}

export interface Product02Size {
  id: string
  label: string
  /** The price in this size. Without it, `price` is used. */
  price?: number
  /** False shows the size as sold out. Default true. */
  inStock?: boolean
}

export interface Product02Reviews {
  average: number
  count: number
  /** How many reviews gave 5, 4, 3, 2 and 1 stars, in that order. */
  breakdown: number[]
  /** Where all the reviews are. */
  href?: string
}

export interface Product02Labels {
  variant: string
  frame: string
  size: string
  /** `{name}` is replaced. */
  soldOut: string
  zoom: string
  addToCart: string
  added: string
  reviews: string
  /** `{count}` is replaced. */
  reviewCount: string
  readReviews: string
  stars: (n: number) => string
}

export interface Product02Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** A line above the name. `null` hides it. */
  category?: React.ReactNode
  name?: string
  description?: React.ReactNode
  /** The price when a size has none of its own. */
  price?: number
  currency?: string
  locale?: string
  variants?: Product02Variant[]
  /** An empty list hides the frame picker. */
  frames?: Product02Frame[]
  /** An empty list hides the size picker. */
  sizes?: Product02Size[]
  /** The rating summary with a bar per star. `null` hides it. */
  reviews?: Product02Reviews | null
  /** Called with what was chosen. Return a promise to keep the button busy until it settles. */
  onAddToCart?: (choice: {
    variant: Product02Variant
    frame?: Product02Frame
    size?: Product02Size
  }) => unknown
  labels?: Partial<Product02Labels>
}

const defaultLabels: Product02Labels = {
  variant: 'Print',
  frame: 'Frame',
  size: 'Size',
  soldOut: '{name}, sold out',
  zoom: 'Hover to look closer',
  addToCart: 'Add to cart',
  added: 'Added to cart',
  reviews: 'Reviews',
  reviewCount: '{count} reviews',
  readReviews: 'Read the reviews',
  stars: (n) => (n === 1 ? '1 star' : `${n} stars`),
}

const defaultVariants: Product02Variant[] = [
  { id: 'dawn', name: 'Dawn', image: { src: '/img/gallery-1.png', alt: 'Hills at dawn' } },
  { id: 'lagoon', name: 'Lagoon', image: { src: '/img/gallery-2.png', alt: 'A green lagoon' } },
  { id: 'dusk', name: 'Dusk', image: { src: '/img/gallery-3.png', alt: 'A violet sky at dusk' } },
  {
    id: 'night',
    name: 'Night',
    image: { src: '/img/gallery-4.png', alt: 'A valley under the stars' },
    inStock: false,
  },
]

const defaultFrames: Product02Frame[] = [
  { id: 'oak', name: 'Oak', color: '#c69c6d', price: 60 },
  { id: 'black', name: 'Black', color: '#1c1c1f', price: 60 },
  { id: 'white', name: 'White', color: '#f4f2ee', price: 60 },
  { id: 'none', name: 'No frame', color: null },
]

const defaultSizes: Product02Size[] = [
  { id: 's', label: '30 × 40 cm', price: 85 },
  { id: 'm', label: '50 × 70 cm', price: 140 },
  { id: 'l', label: '70 × 100 cm', price: 220, inStock: false },
]

const defaultReviews: Product02Reviews = {
  average: 4.7,
  count: 312,
  breakdown: [241, 48, 14, 6, 3],
  href: '#',
}

const firstInStock = <T extends { inStock?: boolean }>(list: T[]) =>
  list.find((item) => item.inStock !== false) ?? list[0]

/**
 * A product page for something people inspect before buying: a large picture with a loupe that
 * follows the pointer, a picker that swaps the picture, a frame drawn around it in the chosen
 * color, sizes that set the price, and a rating summary with a bar per star. Once the buy
 * button scrolls off the top, a slim bar with the choice and the price follows along the bottom.
 */
function Product02({
  category = 'Fine art prints',
  name = 'Four Hours',
  description = 'One valley at four times of day, printed on cotton rag paper with archival inks. Signed and numbered.',
  price = 85,
  currency = 'USD',
  locale = 'en-US',
  variants = defaultVariants,
  frames = defaultFrames,
  sizes = defaultSizes,
  reviews = defaultReviews,
  onAddToCart,
  labels: labelsProp,
  className,
  ...props
}: Product02Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const [variantId, setVariantId] = React.useState(firstInStock(variants)?.id)
  const [frameId, setFrameId] = React.useState(frames[0]?.id)
  const [sizeId, setSizeId] = React.useState(firstInStock(sizes)?.id)
  const [adding, setAdding] = React.useState(false)
  const [added, setAdded] = React.useState(false)
  const [pastButton, setPastButton] = React.useState(false)
  const buyRef = React.useRef<HTMLButtonElement>(null)
  const barsRef = React.useRef<HTMLUListElement>(null)
  const barsInView = useInView(barsRef, { amount: 0.4 })

  const variant = variants.find((v) => v.id === variantId)
  const frame = frames.find((f) => f.id === frameId)
  const size = sizes.find((s) => s.id === sizeId)
  const total = (size?.price ?? price) + (frame?.price ?? 0)
  const money = new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  })
  const soldOut = variant?.inStock === false || size?.inStock === false
  const reviewTotal = reviews?.breakdown.reduce((a, b) => a + b, 0) || 1

  // The bar shows only once the real button has left through the top, not before reaching it.
  React.useEffect(() => {
    const el = buyRef.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(([entry]) => {
      if (entry) setPastButton(!entry.isIntersecting && entry.boundingClientRect.top < 0)
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const choose =
    <T,>(set: (value: T) => void) =>
    (value: T) => {
      set(value)
      setAdded(false)
    }

  const addToCart = async () => {
    if (!variant) return
    setAdding(true)
    try {
      await onAddToCart?.({ variant, frame, size })
      setAdded(true)
    } finally {
      setAdding(false)
    }
  }

  const buyLabel = added ? labels.added : labels.addToCart
  const choiceLine = [variant?.name, frame?.name, size?.label].filter(Boolean).join(' · ')

  return (
    <section
      data-slot="block-product-02"
      aria-labelledby={`${id}-name`}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-6xl px-6 py-10 @3xl:py-16">
        {/* The reviews sit outside this grid, so the sticky picture stops before them. */}
        <div className="grid gap-10 @3xl:grid-cols-[1.15fr_1fr]">
          <figure className="@3xl:sticky @3xl:top-6 flex flex-col gap-3 @3xl:self-start">
            <div className="flex aspect-[4/5] items-center justify-center rounded-2xl bg-muted p-[8%]">
              <div
                data-slot="product-02-frame"
                className={cn(
                  'w-full transition-[padding,background-color] duration-(--duration-slow,300ms) motion-reduce:transition-none',
                  frame?.color && 'p-[4%] shadow-xl',
                )}
                style={{ backgroundColor: frame?.color ?? 'transparent' }}
              >
                <div className={cn(frame?.color && 'bg-white p-[9%] shadow-inner')}>
                  {variant && (
                    <Lens zoom={2.5} size={180} ring="ring-white/80" className="aspect-[4/3]">
                      <img
                        key={variant.image.src}
                        src={variant.image.src}
                        alt={variant.image.alt}
                        className="fade-in-0 size-full animate-in object-cover duration-500 motion-reduce:animate-none"
                      />
                    </Lens>
                  )}
                </div>
              </div>
            </div>
            <figcaption className="flex items-center justify-center gap-1.5 text-muted-foreground text-xs">
              <ZoomInIcon aria-hidden className="size-3.5" />
              {labels.zoom}
            </figcaption>
          </figure>

          <div className="flex flex-col">
            {category && <p className="text-eyebrow text-muted-foreground uppercase">{category}</p>}
            <h2 id={`${id}-name`} className="mt-2 text-balance text-title">
              {name}
            </h2>
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1">
              <p className="font-semibold text-2xl tabular-nums">{money.format(total)}</p>
              {reviews && (
                <a
                  href={reviews.href ?? `#${id}-reviews`}
                  className="flex items-center gap-1.5 rounded-sm text-muted-foreground text-sm underline-offset-4 outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50"
                >
                  <StarIcon aria-hidden className="size-4 fill-amber-400 text-amber-400" />
                  <span className="font-medium text-foreground">{reviews.average.toFixed(1)}</span>
                  {labels.reviewCount.replace('{count}', reviews.count.toLocaleString(locale))}
                </a>
              )}
            </div>
            {description && <p className="mt-4 text-pretty text-muted-foreground">{description}</p>}

            {variants.length > 1 && (
              <fieldset className="mt-8">
                <legend className="font-medium text-sm">
                  {labels.variant}
                  {variant && <span className="ml-2 text-muted-foreground">{variant.name}</span>}
                </legend>
                <RadioCards
                  value={variantId}
                  onValueChange={choose(setVariantId)}
                  className="mt-3 grid-cols-4 gap-2"
                >
                  {variants.map((v) => (
                    <RadioCardsItem
                      key={v.id}
                      value={v.id}
                      indicator={false}
                      disabled={v.inStock === false}
                      aria-label={
                        v.inStock === false ? labels.soldOut.replace('{name}', v.name) : v.name
                      }
                      className="gap-1.5 p-1.5"
                    >
                      <img
                        src={v.image.src}
                        alt=""
                        className="aspect-square w-full rounded-lg object-cover"
                      />
                      <span className="w-full truncate px-0.5 text-center text-xs">{v.name}</span>
                    </RadioCardsItem>
                  ))}
                </RadioCards>
              </fieldset>
            )}

            {frames.length > 0 && (
              <fieldset className="mt-6">
                <legend className="font-medium text-sm">
                  {labels.frame}
                  {frame && <span className="ml-2 text-muted-foreground">{frame.name}</span>}
                </legend>
                <RadioGroup
                  value={frameId}
                  onValueChange={choose(setFrameId)}
                  className="mt-3 flex flex-wrap gap-3"
                >
                  {frames.map((f) => (
                    <RadioGroupItem
                      key={f.id}
                      value={f.id}
                      aria-label={f.name}
                      title={f.name}
                      style={{ background: f.color ?? undefined }}
                      className={cn(
                        'size-9 border-2 border-background ring-1 ring-border [&_[data-slot=radio-group-indicator]]:hidden',
                        'data-[state=checked]:ring-2 data-[state=checked]:ring-foreground',
                        // No frame: an empty swatch, struck through.
                        !f.color &&
                          'bg-background after:absolute after:inset-0 after:m-auto after:h-px after:w-full after:-rotate-45 after:bg-muted-foreground',
                      )}
                    />
                  ))}
                </RadioGroup>
              </fieldset>
            )}

            {sizes.length > 0 && (
              <fieldset className="mt-6">
                <legend className="font-medium text-sm">{labels.size}</legend>
                <RadioCards
                  value={sizeId}
                  onValueChange={choose(setSizeId)}
                  className="mt-3 grid-cols-[repeat(auto-fit,minmax(7rem,1fr))] gap-2"
                >
                  {sizes.map((s) => {
                    const sizePrice = money.format((s.price ?? price) + (frame?.price ?? 0))
                    const out = s.inStock === false
                    return (
                      <RadioCardsItem
                        key={s.id}
                        value={s.id}
                        indicator={false}
                        disabled={out}
                        aria-label={
                          out
                            ? labels.soldOut.replace('{name}', s.label)
                            : `${s.label}, ${sizePrice}`
                        }
                        className="items-center p-3"
                      >
                        <span className={cn('font-medium text-sm', out && 'line-through')}>
                          {s.label}
                        </span>
                        <span className="text-muted-foreground text-xs tabular-nums">
                          {sizePrice}
                        </span>
                      </RadioCardsItem>
                    )
                  })}
                </RadioCards>
              </fieldset>
            )}

            <Button
              ref={buyRef}
              size="lg"
              className="mt-8"
              loading={adding}
              disabled={!variant || soldOut}
              onClick={addToCart}
            >
              <ShoppingBagIcon />
              {buyLabel}
            </Button>
            <p role="status" className="sr-only">
              {added ? labels.added : ''}
            </p>
          </div>
        </div>

        {reviews && (
          <div
            id={`${id}-reviews`}
            className="mt-12 grid gap-8 border-t pt-10 @2xl:grid-cols-[auto_1fr] @2xl:gap-16"
          >
            <div className="flex flex-col gap-2">
              <h3 className="font-medium">{labels.reviews}</h3>
              <p className="font-semibold text-5xl tabular-nums tracking-tight">
                {reviews.average.toFixed(1)}
              </p>
              <Rating value={reviews.average} allowHalf readOnly />
              <p className="text-muted-foreground text-sm">
                {labels.reviewCount.replace('{count}', reviews.count.toLocaleString(locale))}
              </p>
              {reviews.href && (
                <a
                  href={reviews.href}
                  className="mt-2 w-fit rounded-sm font-medium text-primary text-sm underline-offset-4 outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50"
                >
                  {labels.readReviews}
                </a>
              )}
            </div>
            <ul ref={barsRef} className="flex flex-col justify-center gap-2.5">
              {reviews.breakdown.map((count, i) => {
                const stars = 5 - i
                const share = Math.round((count / reviewTotal) * 100)
                return (
                  <li key={stars} className="grid grid-cols-[4.5rem_1fr_3rem] items-center gap-3">
                    <span className="text-sm">{labels.stars(stars)}</span>
                    <span aria-hidden className="h-2 overflow-hidden rounded-full bg-muted">
                      <span
                        className="block h-full origin-left rounded-full bg-amber-400 transition-transform duration-(--duration-slower,700ms) ease-emphasized motion-reduce:transition-none"
                        style={{
                          transform: `scaleX(${barsInView ? count / reviewTotal : 0})`,
                          transitionDelay: `${i * 60}ms`,
                        }}
                      />
                    </span>
                    <span className="text-right text-muted-foreground text-sm tabular-nums">
                      {share}%
                    </span>
                  </li>
                )
              })}
            </ul>
          </div>
        )}
      </div>

      {/* Zero height and sticky, so the bar rides the bottom edge without taking room in the page. */}
      <div className="sticky bottom-0 z-(--z-sticky,40) h-0">
        <div
          data-slot="product-02-bar"
          data-state={pastButton ? 'open' : 'closed'}
          aria-hidden={!pastButton}
          inert={!pastButton}
          className="absolute inset-x-0 bottom-0 border-t bg-background/90 backdrop-blur-md transition-[translate,opacity] duration-(--duration-slow,300ms) ease-emphasized data-[state=closed]:pointer-events-none data-[state=closed]:translate-y-full data-[state=closed]:opacity-0 motion-reduce:transition-none"
        >
          <div className="mx-auto flex max-w-6xl items-center gap-3 px-6 py-3">
            {variant && (
              <img
                src={variant.image.src}
                alt=""
                className="size-10 shrink-0 rounded-md object-cover"
              />
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium text-sm">{name}</p>
              <p className="truncate text-muted-foreground text-xs">{choiceLine}</p>
            </div>
            <p className="font-semibold tabular-nums">{money.format(total)}</p>
            <Button loading={adding} disabled={!variant || soldOut} onClick={addToCart}>
              <ShoppingBagIcon />
              <span className="sr-only @md:not-sr-only">{buyLabel}</span>
            </Button>
          </div>
        </div>
      </div>
    </section>
  )
}

export { Product02 }
