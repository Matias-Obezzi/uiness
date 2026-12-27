'use client'

import * as React from 'react'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import { Button } from '@/components/ui/button'
import {
  Carousel,
  CarouselContent,
  CarouselDots,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from '@/components/ui/carousel'
import { Reveal } from '@/components/ui/reveal'
import { cn } from '@/lib/utils'

export interface Product03Plate {
  src: string
  alt: string
  /** A line under the picture, set in italics. */
  caption?: React.ReactNode
}

export interface Product03Spec {
  title: string
  /** Term and detail pairs, shown as a list inside the section. */
  rows: [term: string, detail: React.ReactNode][]
}

export interface Product03Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** The small line above the name. `null` hides it. */
  eyebrow?: React.ReactNode
  /** The name, set very large. */
  name?: string
  /** Who made it, under the name. `null` hides it. */
  byline?: React.ReactNode
  price?: number
  currency?: string
  locale?: string
  /** The words on the buy button. */
  actionLabel?: string
  /** The words on the buy button once the item is in the cart. */
  addedLabel?: string
  /** A short line beside the button, like when it ships. `null` hides it. */
  note?: React.ReactNode
  /** The large pictures in the run under the name. */
  plates?: Product03Plate[]
  /** What screen readers call the run of pictures. */
  platesLabel?: string
  /** Paragraphs about the product. The first one opens with a drop cap. */
  story?: React.ReactNode[]
  /** A line pulled out large between the pictures and the story. `null` hides it. */
  quote?: { text: React.ReactNode; source?: React.ReactNode } | null
  /** The sections that open in place beside the story. */
  specs?: Product03Spec[]
  /** Return a promise to keep the button busy until it settles. */
  onAddToCart?: () => unknown
}

const defaultPlates: Product03Plate[] = [
  {
    src: '/img/photos/fog-lake.jpg',
    alt: 'Fog over a lake at dusk, reeds lit orange',
    caption: 'Plate 3. First light',
  },
  {
    src: '/img/photos/pine-lake.jpg',
    alt: 'A turquoise lake below pine forest and mountains',
    caption: 'Plate 11. The lagoon',
  },
  {
    src: '/img/photos/dunes.jpg',
    alt: 'A sand dune under a blue sky with clouds',
    caption: 'Plate 24. After rain',
  },
  {
    src: '/img/photos/ridges.jpg',
    alt: 'Snow on granite peaks above a larch forest',
    caption: 'Plate 40. North face',
  },
  {
    src: '/img/photos/water-metal.jpg',
    alt: 'Drops of water on a grey metal surface',
    caption: 'Plate 52. Weather',
  },
]

const defaultStory = [
  'Lena Ward spent four winters walking the same hundred kilometers of coast, returning to each place until the light did something she had not seen before. Horizons collects sixty of those mornings.',
  'The pictures are printed large, one to a spread, with nothing on the facing page. Captions sit at the back, so the first time through it is just you and the weather.',
]

const defaultSpecs: Product03Spec[] = [
  {
    title: 'Format',
    rows: [
      ['Size', '30 × 24 cm, landscape'],
      ['Pages', '168, with 60 plates'],
      ['Weight', '1.6 kg'],
    ],
  },
  {
    title: 'Paper and printing',
    rows: [
      ['Paper', '170 gsm uncoated, from a mill in Bavaria'],
      ['Printing', 'Four colour with a varnish on the plates'],
    ],
  },
  {
    title: 'Binding',
    rows: [
      ['Cover', 'Linen over board, blind debossed'],
      ['Spine', 'Swiss bound, so every spread lies flat'],
    ],
  },
  {
    title: 'Shipping and returns',
    rows: [
      ['Ships', 'In two working days, in a rigid box'],
      ['Returns', 'Within 30 days, unread or not'],
    ],
  },
]

/**
 * A quiet, editorial product page that lets the pictures sell: the name set huge across the
 * width, the price and one button under it, a run of large pictures with captions, a pulled
 * quote, and the story beside specifications that open in place. Made for objects people buy
 * for how they look, like books, prints or furniture.
 */
function Product03({
  eyebrow = 'Edition of 500',
  name = 'Horizons',
  byline = 'Photographs by Lena Ward',
  price = 64,
  currency = 'USD',
  locale = 'en-US',
  actionLabel = 'Add to bag',
  addedLabel = 'In your bag',
  note = 'Ships in two days',
  plates = defaultPlates,
  platesLabel = 'Plates',
  story = defaultStory,
  quote = {
    text: 'A book to leave open on the table and turn one page a day.',
    source: 'Field Notes Quarterly',
  },
  specs = defaultSpecs,
  onAddToCart,
  className,
  ...props
}: Product03Props) {
  const id = React.useId()
  const [adding, setAdding] = React.useState(false)
  const [added, setAdded] = React.useState(false)
  const money = new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  })

  const addToCart = async () => {
    setAdding(true)
    try {
      await onAddToCart?.()
      setAdded(true)
    } finally {
      setAdding(false)
    }
  }

  return (
    <section
      data-slot="block-product-03"
      aria-labelledby={`${id}-name`}
      className={cn('@container w-full overflow-hidden', className)}
      {...props}
    >
      <div className="mx-auto max-w-6xl px-6 py-12 @3xl:py-20">
        <header className="border-b pb-8">
          {eyebrow && <p className="text-eyebrow text-muted-foreground uppercase">{eyebrow}</p>}
          {/* Sized by the container, so one short word fills the width at any size. */}
          <h2
            id={`${id}-name`}
            className="mt-3 break-words font-serif text-[clamp(3.5rem,17cqi,13rem)] leading-[0.85] tracking-tighter"
          >
            {name}
          </h2>
          <div className="mt-8 flex flex-col gap-6 @2xl:flex-row @2xl:items-end @2xl:justify-between">
            {byline && <p className="font-serif text-lg italic @3xl:text-xl">{byline}</p>}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
              <p className="font-serif text-3xl tabular-nums">{money.format(price)}</p>
              <Button size="lg" className="rounded-full" loading={adding} onClick={addToCart}>
                {added ? addedLabel : actionLabel}
              </Button>
              {note && <p className="text-muted-foreground text-sm">{note}</p>}
              <p role="status" className="sr-only">
                {added ? addedLabel : ''}
              </p>
            </div>
          </div>
        </header>

        {plates.length > 0 && (
          <Carousel label={platesLabel} className="mt-10">
            <CarouselContent className="gap-4 @3xl:gap-6">
              {plates.map((plate) => (
                <CarouselItem key={plate.src} className="w-[88%] @3xl:w-[78%]">
                  <figure>
                    <img
                      src={plate.src}
                      alt={plate.alt}
                      className="aspect-[3/2] w-full bg-muted object-cover"
                    />
                    {plate.caption && (
                      <figcaption className="mt-3 font-serif text-muted-foreground text-sm italic">
                        {plate.caption}
                      </figcaption>
                    )}
                  </figure>
                </CarouselItem>
              ))}
            </CarouselContent>
            <div className="mt-4 flex items-center justify-between gap-4">
              <CarouselDots className="justify-start" />
              <div className="flex gap-2">
                <CarouselPrevious />
                <CarouselNext />
              </div>
            </div>
          </Carousel>
        )}

        {quote && (
          <Reveal>
            <figure className="mx-auto mt-16 max-w-3xl text-center @3xl:mt-24">
              <blockquote className="text-balance font-serif text-3xl leading-tight @3xl:text-5xl">
                <p>“{quote.text}”</p>
              </blockquote>
              {quote.source && (
                <figcaption className="mt-5 text-eyebrow text-muted-foreground uppercase">
                  {quote.source}
                </figcaption>
              )}
            </figure>
          </Reveal>
        )}

        {(story.length > 0 || specs.length > 0) && (
          <div className="mt-16 grid gap-12 border-t pt-12 @3xl:mt-24 @3xl:grid-cols-[1.3fr_1fr] @3xl:gap-20">
            <Reveal className="flex flex-col gap-5 text-pretty text-lg leading-relaxed">
              {story.map((paragraph, i) => (
                <p
                  // biome-ignore lint/suspicious/noArrayIndexKey: paragraphs have no id and never reorder
                  key={i}
                  className={cn(
                    i === 0 &&
                      'first-letter:float-left first-letter:mt-1 first-letter:mr-3 first-letter:font-serif first-letter:text-7xl first-letter:leading-[0.8]',
                  )}
                >
                  {paragraph}
                </p>
              ))}
            </Reveal>
            {specs.length > 0 && (
              <Accordion
                type="multiple"
                defaultValue={[specs[0]?.title ?? '']}
                className="border-t"
              >
                {specs.map((spec) => (
                  <AccordionItem key={spec.title} value={spec.title}>
                    <AccordionTrigger className="font-serif text-lg">{spec.title}</AccordionTrigger>
                    <AccordionContent>
                      <dl className="grid grid-cols-[minmax(5rem,auto)_1fr] gap-x-6 gap-y-2 text-sm">
                        {spec.rows.map(([term, detail]) => (
                          <React.Fragment key={term}>
                            <dt className="text-muted-foreground">{term}</dt>
                            <dd>{detail}</dd>
                          </React.Fragment>
                        ))}
                      </dl>
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            )}
          </div>
        )}
      </div>
    </section>
  )
}

export { Product03 }
