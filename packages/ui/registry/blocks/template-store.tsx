'use client'

import * as React from 'react'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import { Rating } from '@/components/ui/rating'
import { type Review, ReviewSummary } from '@/components/ui/review-summary'
import { cn } from '@/lib/utils'
// Blocks install next to each other in the components folder, so a relative path resolves in
// the registry and in a project alike.
import { Product02 } from './product-02'

export interface TemplateStoreProps extends React.ComponentProps<'div'> {
  /** The shop's name, for the header and the footer. */
  brand?: string
  /** The series the print belongs to: the page's main heading. */
  series?: string
  /** A sentence on the series, beside its name. */
  seriesDescription?: React.ReactNode
  /** The print's name, above its price. */
  name?: string
  /** What it is and what it is made of, under the name. */
  description?: React.ReactNode
}

const reviews: Review[] = [
  {
    id: 'r1',
    author: 'Mairi C.',
    rating: 5,
    date: '2026-11-28',
    title: 'Better than the photos',
    body: 'The paper has a soft texture you cannot see on screen, and the dusk ink is deeper in person. It arrived flat between two boards, with a handwritten note.',
    verified: true,
    helpful: 14,
  },
  {
    id: 'r2',
    author: 'Daniel O.',
    rating: 4,
    date: '2026-11-09',
    title: 'Darker than I expected',
    body: 'Lovely print, but the night colourway is closer to black than the picture shows. I asked and they sent a photo in daylight before I chose a frame, which helped.',
    verified: true,
    helpful: 22,
    reply: {
      author: 'Fold & Ferry',
      body: 'Thank you, Daniel. We have retaken the Night photo under daylight so it shows the ink as it is.',
      date: '2026-11-11',
    },
  },
  {
    id: 'r3',
    author: 'Priya S.',
    rating: 5,
    date: '2026-10-21',
    body: 'Bought the A3 in oak for my parents, who live on the estuary. They could point to the exact sandbank.',
    verified: true,
    helpful: 9,
  },
  {
    id: 'r4',
    author: 'Tom W.',
    rating: 3,
    date: '2026-10-02',
    title: 'Good print, slow delivery',
    body: 'The print itself is great. Framing took two and a half weeks, longer than the ten days on the page at the time.',
    verified: true,
    helpful: 17,
  },
  {
    id: 'r5',
    author: 'Ana R.',
    rating: 5,
    date: '2026-09-15',
    body: 'Numbered 12 of 60 and signed in pencil on the front. The registration between colours is perfect.',
    helpful: 4,
  },
  {
    id: 'r6',
    author: 'Callum B.',
    rating: 5,
    date: '2026-08-30',
    body: 'Second print from them. Same care in the packing as the first.',
    verified: true,
    helpful: 2,
  },
]

/**
 * A product page for one physical thing, set like a printed catalogue: the series as the
 * heading with its rating, the product block with colourways, frames and sizes that set the
 * price, the details people check before paying in an accordion, and every review with the
 * critical ones left in. No countdown, no stock pressure, no discount that is not real.
 */
function TemplateStore({
  brand = 'Fold & Ferry',
  series = 'Tidewater',
  seriesDescription = 'Four screen prints of the Firth of Forth, one for each hour the tide turns. Printed by hand in Leith, 2026.',
  name = 'Low Water',
  description = 'The estuary at low tide, pulled in six inks on 300 gsm cotton paper. Signed and numbered in an edition of 60.',
  className,
  ...props
}: TemplateStoreProps) {
  const id = React.useId()
  return (
    <div
      data-slot="block-template-store"
      className={cn('@container w-full bg-background text-foreground', className)}
      {...props}
    >
      <header className="border-b">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-x-6 px-6">
          <a
            href="/"
            className="relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))] rounded-sm font-semibold outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            {brand}
          </a>
          <nav aria-label="Main" className="ml-auto">
            <ul className="flex gap-x-5 text-sm">
              {[
                ['Prints', '#prints'],
                ['About', '#about'],
                ['Cart (0)', '#cart'],
              ].map(([label, href]) => (
                <li key={label} className={cn(label === 'About' && 'hidden @md:block')}>
                  <a
                    href={href}
                    className="relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))] rounded-sm underline-offset-4 outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50"
                  >
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </header>

      <main>
        <div className="mx-auto max-w-6xl px-6 pt-8">
          <nav aria-label="Breadcrumb" className="text-muted-foreground text-sm">
            <ol className="flex flex-wrap gap-x-2">
              <li>
                <a href="#prints" className="underline-offset-4 hover:underline">
                  Prints
                </a>
              </li>
              <li aria-hidden>/</li>
              <li aria-current="page">{series}</li>
            </ol>
          </nav>
          <div className="mt-4 flex flex-wrap items-end justify-between gap-x-10 gap-y-3 border-b pb-6">
            <div className="max-w-2xl">
              <h1 className="text-heading">{series}</h1>
              <p className="mt-1 text-pretty text-muted-foreground">{seriesDescription}</p>
            </div>
            <a
              href={`#${id}-reviews`}
              className="flex items-center gap-2 rounded-sm text-sm underline-offset-4 outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              <Rating readOnly value={4.7} aria-hidden className="pointer-events-none" />
              <span>4.7 from 38 reviews</span>
            </a>
          </div>
        </div>

        <Product02
          category="Screen print, edition of 60"
          name={name}
          description={description}
          price={95}
          currency="GBP"
          locale="en-GB"
          variants={[
            {
              id: 'dawn',
              name: 'Dawn',
              image: {
                src: '/img/gallery-1.png',
                alt: 'Low Water at dawn: orange sky over dark hills',
              },
            },
            {
              id: 'noon',
              name: 'Noon',
              image: {
                src: '/img/gallery-2.png',
                alt: 'Low Water at noon: green hills under a blue sky',
              },
            },
            {
              id: 'dusk',
              name: 'Dusk',
              image: {
                src: '/img/gallery-3.png',
                alt: 'Low Water at dusk: a violet sky going red',
              },
            },
            {
              id: 'night',
              name: 'Night',
              image: {
                src: '/img/gallery-4.png',
                alt: 'Low Water at night: hills under a dark blue sky',
              },
              inStock: false,
            },
          ]}
          sizes={[
            { id: 'a3', label: 'A3, 30 × 42 cm', price: 95 },
            { id: '50x70', label: '50 × 70 cm', price: 160 },
          ]}
          reviews={null}
        />

        <section
          aria-labelledby={`${id}-details`}
          className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] gap-6 border-t px-6 py-16 @3xl:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] @3xl:py-20"
        >
          <h2 id={`${id}-details`} className="text-heading">
            Before you buy
          </h2>
          <Accordion type="multiple" defaultValue={['paper']}>
            <AccordionItem value="paper">
              <AccordionTrigger>Paper and inks</AccordionTrigger>
              <AccordionContent>
                Somerset Satin, 300 gsm, 100% cotton, acid free. Six water-based inks, each pulled
                by hand, so no two prints are exactly alike. The edge is deckled on two sides.
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="sizes">
              <AccordionTrigger>Sizes and frames</AccordionTrigger>
              <AccordionContent>
                A3 is 30 × 42 cm with a 2 cm white border; 50 × 70 cm has a 3 cm border. Frames are
                solid oak or black-stained ash with museum glass that cuts 99% of UV light, made in
                our workshop to the size of the print.
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="shipping">
              <AccordionTrigger>Shipping</AccordionTrigger>
              <AccordionContent>
                Unframed prints ship flat between boards in 2 working days, £6 in the UK and £14 to
                Europe. Framed prints take 10 to 14 working days and ship by courier, £18 in the UK.
                We do not ship framed prints outside Europe.
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="returns">
              <AccordionTrigger>Returns</AccordionTrigger>
              <AccordionContent>
                Send it back within 30 days in its packing for a full refund; we pay the return
                label in the UK. A print damaged in transit is replaced: send us a photo.
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </section>

        <div id={`${id}-reviews`} className="mx-auto max-w-6xl border-t px-6 py-16 @3xl:py-20">
          <ReviewSummary
            reviews={reviews}
            average={4.7}
            total={38}
            histogram={[30, 5, 2, 1, 0]}
            aspects={[
              { label: 'Print', value: 4.9 },
              { label: 'Colour', value: 4.3 },
              { label: 'Packing', value: 4.8 },
            ]}
            locale="en-GB"
          />
        </div>
      </main>

      <footer className="border-t">
        <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-x-6 gap-y-1 px-6 py-6 text-muted-foreground text-sm">
          <p>{brand}, 14 Coburg Street, Leith. Open Thursday to Saturday, 11 to 5.</p>
          <p>© 2026 {brand}</p>
        </div>
      </footer>
    </div>
  )
}

export { TemplateStore }
