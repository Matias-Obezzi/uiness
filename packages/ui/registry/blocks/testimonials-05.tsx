'use client'

import {
  ArrowUpRightIcon,
  FeatherIcon,
  HexagonIcon,
  LeafIcon,
  MountainIcon,
  OrbitIcon,
} from 'lucide-react'
import * as React from 'react'
import {
  Carousel,
  CarouselContent,
  CarouselDots,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from '@/components/ui/carousel'
import { NumberTicker } from '@/components/ui/number-ticker'
import { cn } from '@/lib/utils'

export interface CaseStudy {
  /** The customer, shown as a wordmark over the picture. */
  company: string
  /** A mark before the company name, like `<HexagonIcon />`. */
  logo?: React.ReactNode
  /** A photo from the customer's world. */
  image: { src: string; alt: string }
  /** The headline result. It counts up as the card comes into view. */
  metric: { value: number; label: string; prefix?: string; suffix?: string; decimals?: number }
  quote: React.ReactNode
  name: string
  /** Job title, or whatever says who they are. */
  role?: string
  /** The full story. Without it the card has no link. */
  href?: string
}

export interface Testimonials05Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** The small line above the heading. `null` hides it. */
  eyebrow?: React.ReactNode
  title?: React.ReactNode
  description?: React.ReactNode
  stories?: CaseStudy[]
  /** The words on each card's link. Default "Read the story". */
  linkLabel?: string
}

const defaultStories: CaseStudy[] = [
  {
    company: 'Ridgeline',
    logo: <MountainIcon />,
    image: { src: '/img/gallery-1.png', alt: 'The Ridgeline team at a whiteboard' },
    metric: { value: 3.2, decimals: 1, suffix: '×', label: 'more releases a month' },
    quote: 'We ship on Tuesdays now, not when the stars align.',
    name: 'Maya Lindqvist',
    role: 'Head of Product',
    href: '#',
  },
  {
    company: 'HEXA',
    logo: <HexagonIcon />,
    image: { src: '/img/gallery-2.png', alt: 'An engineer reviewing a pull request' },
    metric: { value: 48, prefix: '−', suffix: '%', label: 'time spent in meetings' },
    quote: 'Planning went from an hour of talking to ten minutes of reading.',
    name: 'Tomás Herrera',
    role: 'Staff Engineer',
    href: '#',
  },
  {
    company: 'Fieldwork',
    logo: <LeafIcon />,
    image: { src: '/img/gallery-3.png', alt: 'Designers sketching on paper' },
    metric: { value: 12, suffix: ' h', label: 'saved per person, every week' },
    quote: 'The weekly report writes itself. People finally read it.',
    name: 'Priya Raman',
    role: 'Design Lead',
    href: '#',
  },
  {
    company: 'orbital',
    logo: <OrbitIcon />,
    image: { src: '/img/gallery-4.png', alt: 'A support agent answering a customer' },
    metric: { value: 99.9, decimals: 1, suffix: '%', label: 'of tickets answered same day' },
    quote: 'Support stopped being a queue and became a conversation.',
    name: 'Jonas Becker',
    role: 'CTO',
    href: '#',
  },
  {
    company: 'Quill&Co',
    logo: <FeatherIcon />,
    image: { src: '/img/gallery-5.png', alt: 'An editor marking up a printed draft' },
    metric: { value: 4, suffix: ' tools', label: 'replaced in the first month' },
    quote: 'One place for drafts, reviews and sign-off. That was the whole pitch.',
    name: 'Sofia Marchetti',
    role: 'Managing Editor',
    href: '#',
  },
]

function StoryCard({ story, linkLabel }: { story: CaseStudy; linkLabel: string }) {
  const { company, logo, image, metric, quote, name, role, href } = story
  return (
    <article className="group/story flex h-full flex-col overflow-hidden rounded-2xl border bg-card text-card-foreground shadow-xs transition-[translate,box-shadow] duration-(--duration-slow,300ms) ease-emphasized hover:-translate-y-1 hover:shadow-lg motion-reduce:transition-none motion-reduce:hover:translate-y-0">
      <div className="relative aspect-[16/10] overflow-hidden bg-muted">
        <img
          src={image.src}
          alt={image.alt}
          className="size-full object-cover transition-transform duration-(--duration-slower,500ms) ease-emphasized group-hover/story:scale-105 motion-reduce:transition-none"
        />
        <div className="absolute inset-0 bg-linear-to-t from-black/70 via-black/10 to-transparent" />
        <h3 className="absolute bottom-3 left-4 flex items-center gap-2 font-semibold text-lg text-white tracking-tight [&_svg]:size-5">
          {logo && <span aria-hidden>{logo}</span>}
          {company}
        </h3>
      </div>
      <div className="flex flex-1 flex-col gap-4 p-5">
        <p className="flex flex-col">
          <span className="font-semibold text-4xl tracking-tight tabular-nums">
            {metric.prefix}
            <NumberTicker value={metric.value} decimals={metric.decimals ?? 0} />
            {metric.suffix}
          </span>
          <span className="text-muted-foreground text-sm">{metric.label}</span>
        </p>
        <figure className="flex flex-1 flex-col gap-3 border-t pt-4">
          <blockquote className="flex-1 text-pretty">
            <p>“{quote}”</p>
          </blockquote>
          <figcaption className="text-sm">
            <span className="font-medium">{name}</span>
            {role && <span className="text-muted-foreground">, {role}</span>}
          </figcaption>
        </figure>
        {href && (
          <a
            href={href}
            className="inline-flex w-fit items-center gap-1 rounded-sm font-medium text-primary text-sm underline-offset-4 outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            {linkLabel}
            <span className="sr-only">: {company}</span>
            <ArrowUpRightIcon
              aria-hidden
              className="size-4 transition-transform group-hover/story:translate-x-0.5 group-hover/story:-translate-y-0.5 motion-reduce:transition-none"
            />
          </a>
        )}
      </div>
    </article>
  )
}

/**
 * Case studies in a run you can drag, swipe or step through: each card leads with the
 * customer's picture and wordmark, then the one number that changed, counting up as it comes
 * into view, then a short quote and a link to the full story. Arrows and dots under the run
 * move it for those not dragging.
 */
function Testimonials05({
  eyebrow = 'Case studies',
  title = 'Results you can put a number on',
  description = 'Teams of every size, and the one figure each of them cares about most.',
  stories = defaultStories,
  linkLabel = 'Read the story',
  className,
  ...props
}: Testimonials05Props) {
  const headingId = React.useId()
  return (
    <section
      data-slot="block-testimonials-05"
      aria-labelledby={headingId}
      className={cn('@container relative w-full overflow-hidden', className)}
      {...props}
    >
      <div className="mx-auto max-w-6xl px-6 py-16 @3xl:py-24">
        <div className="max-w-2xl">
          {eyebrow && <p className="mb-3 text-eyebrow text-primary uppercase">{eyebrow}</p>}
          <h2 id={headingId} className="text-balance text-title">
            {title}
          </h2>
          {description && (
            <p className="mt-4 text-pretty text-lead text-muted-foreground">{description}</p>
          )}
        </div>
        <Carousel label={typeof title === 'string' ? title : undefined} className="mt-12">
          {/* The padding keeps the lifted card and its shadow inside the scroller's clip. */}
          <CarouselContent className="-mx-2 px-2 pt-2 pb-6 scroll-px-2">
            {stories.map((story) => (
              <CarouselItem key={story.company} className="w-[85%] @xl:w-[22rem]">
                <StoryCard story={story} linkLabel={linkLabel} />
              </CarouselItem>
            ))}
          </CarouselContent>
          <div className="mt-2 flex items-center justify-between gap-4">
            <CarouselDots className="justify-start" />
            <div className="flex gap-2">
              <CarouselPrevious />
              <CarouselNext />
            </div>
          </div>
        </Carousel>
      </div>
    </section>
  )
}

export { Testimonials05 }
