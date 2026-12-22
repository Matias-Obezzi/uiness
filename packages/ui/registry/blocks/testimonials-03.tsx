'use client'

import {
  AtSignIcon,
  BadgeCheckIcon,
  type LucideIcon,
  MailIcon,
  PauseIcon,
  PlayIcon,
  StarIcon,
} from 'lucide-react'
import * as React from 'react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Marquee } from '@/components/ui/marquee'
import { cn } from '@/lib/utils'

/** Where a quote came from. Each kind gets a plain icon, never a brand logo. */
export type TestimonialSourceKind = 'social' | 'review' | 'email'

export interface WallTestimonial {
  quote: React.ReactNode
  name: string
  /** Job title and company, or whatever says who they are. */
  role?: string
  /** A photo. Without one the avatar shows their initials. */
  image?: { src: string; alt?: string }
  /** Stars out of five. Leave it out to show none. */
  rating?: number
  /** The badge in the corner, like `{ kind: 'social', label: 'X' }`. */
  source?: { kind: TestimonialSourceKind; label: string }
  /** A still from a video review. The card that has one is the featured card. */
  video?: { poster: string; alt: string; length?: string }
}

export interface Testimonials03Labels {
  /** Accessible name of the wall. */
  list: string
  pause: string
  play: string
}

export interface Testimonials03Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** The small line above the heading. `null` hides it. */
  eyebrow?: React.ReactNode | null
  title?: React.ReactNode
  /** The big aggregate score under the heading. `null` hides it. */
  score?: { value: number; label: React.ReactNode } | null
  /** Dealt across the columns in turn, so neighbours in the list end up side by side. */
  testimonials?: WallTestimonial[]
  /** Seconds for one loop of a column. The others run a little faster or slower. Default 40. */
  duration?: number
  labels?: Partial<Testimonials03Labels>
}

const defaultLabels: Testimonials03Labels = {
  list: 'Reviews',
  pause: 'Pause the reviews',
  play: 'Play the reviews',
}

const sourceIcons: Record<TestimonialSourceKind, LucideIcon> = {
  social: AtSignIcon,
  review: BadgeCheckIcon,
  email: MailIcon,
}

const defaultTestimonials: WallTestimonial[] = [
  {
    quote: 'We replaced three internal tools in a week. Nobody asks where things live anymore.',
    name: 'Maya Lindqvist',
    role: 'Head of Product, Cinderhouse',
    rating: 5,
    source: { kind: 'social', label: 'X' },
  },
  {
    quote:
      'The first product where the defaults are better than what I would have built. I mostly delete code now.',
    name: 'Tomás Herrera',
    role: 'Staff Engineer, Wavelength',
    rating: 5,
    source: { kind: 'review', label: 'Verified review' },
    video: { poster: '/img/gallery-3.png', alt: 'Tomás at his desk', length: '0:42' },
  },
  {
    quote: 'Onboarding took an afternoon.',
    name: 'Priya Raman',
    role: 'Design Lead, Fieldnote',
    rating: 5,
    source: { kind: 'email', label: 'Email' },
  },
  {
    quote:
      'Support answered in minutes, on a Sunday, with a fix. That is when we moved the whole company over.',
    name: 'Jonas Becker',
    role: 'CTO, Parcel & Co',
    rating: 5,
    source: { kind: 'review', label: 'Verified review' },
  },
  {
    quote: 'It feels fast in the way only well-made software does.',
    name: 'Aiko Tanaka',
    role: 'Founder, Kumo Studio',
    rating: 4,
    source: { kind: 'social', label: 'X' },
  },
  {
    quote:
      'Our weekly report used to take a morning. Now it writes itself and people actually read it.',
    name: 'Daniel Osei',
    role: 'Operations, Brightline',
    rating: 5,
    source: { kind: 'email', label: 'Email' },
  },
  {
    quote: 'I recommend it to every founder I advise. The boring, reliable choice, and lovely.',
    name: 'Sofia Marchetti',
    role: 'Partner, Seedwell',
    rating: 5,
    source: { kind: 'social', label: 'X' },
  },
  {
    quote: 'We cut our release checklist in half. The other half is now a button.',
    name: 'Ethan Brooks',
    role: 'Engineering Manager, Tidal',
    rating: 5,
    source: { kind: 'review', label: 'Verified review' },
  },
  {
    quote: 'My team stopped dreading Mondays. That is the whole review.',
    name: 'Lena Fischer',
    role: 'Team Lead, Northpass',
    rating: 5,
    source: { kind: 'email', label: 'Email' },
  },
  {
    quote: 'Planning went from an hour of meetings to ten minutes of reading.',
    name: 'Rafael Costa',
    role: 'PM, Lumen Health',
    rating: 5,
    source: { kind: 'social', label: 'X' },
  },
]

/** The wall is laid out three times and container queries show the one that fits, so no
 * card is lost when columns drop. Only the shown one is in the accessibility tree. */
const layouts = [
  { columns: 1, className: 'grid-cols-1 @2xl:hidden' },
  { columns: 3, className: 'hidden grid-cols-3 @2xl:grid @5xl:hidden' },
  { columns: 4, className: 'hidden grid-cols-4 @5xl:grid' },
]

/** Each column runs at its own pace so the wall never moves in lockstep. */
const paces = [1, 1.3, 0.85, 1.15]

/** "Maya Lindqvist" → "ML": first and last initials, one for a single name. */
function initials(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean)
  const first = words[0]?.[0] ?? ''
  const last = words.length > 1 ? (words[words.length - 1]?.[0] ?? '') : ''
  return (first + last).toUpperCase()
}

/** Five stars with the filled row clipped to the value, so 4.9 reads as almost five. */
function Stars({ value, className }: { value: number; className?: string }) {
  const clamped = Math.max(0, Math.min(5, value))
  const row = (fill: string) =>
    [1, 2, 3, 4, 5].map((i) => <StarIcon key={i} aria-hidden className={cn('shrink-0', fill)} />)
  return (
    <div
      role="img"
      aria-label={`${clamped} out of 5 stars`}
      className={cn('relative inline-flex [&_svg]:size-4', className)}
    >
      <span className="flex gap-0.5">
        {row('fill-muted-foreground/20 text-muted-foreground/20')}
      </span>
      <span
        className="absolute inset-y-0 left-0 flex gap-0.5 overflow-hidden"
        style={{ width: `${(clamped / 5) * 100}%` }}
      >
        {row('fill-amber-400 text-amber-400')}
      </span>
    </div>
  )
}

function WallCard({ testimonial }: { testimonial: WallTestimonial }) {
  const { quote, name, role, image, rating, source, video } = testimonial
  const SourceIcon = source && sourceIcons[source.kind]
  return (
    // biome-ignore lint/a11y/useSemanticElements: the marquee wraps cards in its own divs, so no <li>
    <div role="listitem">
      <figure
        data-featured={video ? '' : undefined}
        className="flex flex-col gap-4 rounded-2xl border border-white/20 bg-background/50 p-5 text-card-foreground shadow-sm ring-1 ring-foreground/5 backdrop-blur-md dark:border-white/10 dark:bg-background/40 data-featured:border-primary/30 data-featured:ring-primary/15"
      >
        {video && (
          <div className="relative aspect-video overflow-hidden rounded-xl bg-muted">
            <img src={video.poster} alt={video.alt} className="size-full object-cover" />
            <span
              aria-hidden
              className="absolute inset-0 flex items-center justify-center bg-linear-to-t from-black/50 to-transparent"
            >
              <span className="flex size-11 items-center justify-center rounded-full bg-white/85 text-black shadow-lg backdrop-blur">
                <PlayIcon className="size-4 translate-x-px fill-current" />
              </span>
            </span>
            {video.length && (
              <span className="absolute right-2 bottom-2 rounded-md bg-black/60 px-1.5 py-0.5 font-medium text-[11px] text-white tabular-nums">
                {video.length}
              </span>
            )}
          </div>
        )}
        {(rating != null || source) && (
          <div className="flex items-center justify-between gap-2">
            {rating != null ? <Stars value={Math.round(rating)} /> : <span />}
            {source && SourceIcon && (
              <span className="inline-flex items-center gap-1 rounded-full border bg-background/60 px-2 py-0.5 text-[11px] text-muted-foreground">
                <SourceIcon aria-hidden className="size-3" />
                {source.label}
              </span>
            )}
          </div>
        )}
        <blockquote className={cn('text-pretty', video ? 'text-lead' : 'text-body')}>
          <p>“{quote}”</p>
        </blockquote>
        <figcaption className="flex items-center gap-3">
          <Avatar className="size-9 ring-1 ring-border">
            {image && <AvatarImage src={image.src} alt={image.alt ?? name} />}
            <AvatarFallback className="bg-linear-to-br from-primary/20 to-primary/5 font-semibold text-foreground text-xs">
              {initials(name)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <div className="truncate font-medium text-sm">{name}</div>
            {role && <div className="truncate text-caption text-muted-foreground">{role}</div>}
          </div>
        </figcaption>
      </figure>
    </div>
  )
}

/**
 * A wall of love: a big aggregate score over columns of glass quote cards drifting up and down
 * at their own pace. The wall pauses under the pointer, while anything in it has focus, and
 * with its pause button. Screen readers get each quote once, as a list. With reduced motion
 * the columns stand still as a plain masonry showing every card.
 */
function Testimonials03({
  eyebrow = 'Wall of love',
  title = 'Teams that switched never looked back',
  score = { value: 4.9, label: 'from 2,000+ reviews' },
  testimonials = defaultTestimonials,
  duration = 40,
  labels: labelsProp,
  className,
  ...props
}: Testimonials03Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const headingId = React.useId()
  const [paused, setPaused] = React.useState(false)

  return (
    <section
      data-slot="block-testimonials-03"
      aria-labelledby={headingId}
      className={cn('@container relative w-full overflow-hidden', className)}
      {...props}
    >
      {/* Colour behind the glass, or the blur has nothing to show. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(40%_30%_at_20%_60%,color-mix(in_oklab,var(--primary)_18%,transparent),transparent),radial-gradient(35%_30%_at_80%_80%,color-mix(in_oklab,var(--primary)_12%,transparent),transparent)]"
      />
      <div className="relative mx-auto max-w-6xl px-6 py-16 @3xl:py-24">
        <div className="mx-auto flex max-w-2xl flex-col items-center text-center">
          {eyebrow != null && <p className="mb-3 text-eyebrow text-primary uppercase">{eyebrow}</p>}
          <h2 id={headingId} className="text-balance text-title">
            {title}
          </h2>
          {score && (
            <div className="mt-8 flex flex-col items-center gap-2 @md:flex-row @md:gap-5">
              <span className="font-semibold text-[clamp(3.5rem,14cqw,6rem)] leading-none tracking-tight tabular-nums">
                {score.value.toFixed(1)}
              </span>
              <div className="flex flex-col items-center gap-1.5 @md:items-start">
                <Stars value={score.value} className="[&_svg]:size-5" />
                <p className="text-muted-foreground text-sm">{score.label}</p>
              </div>
            </div>
          )}
        </div>

        <div
          data-paused={paused ? '' : undefined}
          className="relative mt-12 @3xl:mt-16 [&:focus-within_[data-slot=marquee-group]]:[animation-play-state:paused] [&[data-paused]_[data-slot=marquee-group]]:[animation-play-state:paused] motion-reduce:[&_[data-slot=marquee-group]~[data-slot=marquee-group]]:hidden"
        >
          {/* The mask sits inside, so the pause button over the faded edge stays solid. */}
          <div className="h-[40rem] [mask-image:linear-gradient(to_bottom,transparent,#000_12%,#000_88%,transparent)] motion-reduce:h-auto motion-reduce:[mask-image:none]">
            {layouts.map(({ columns, className: layout }) => (
              // biome-ignore lint/a11y/useSemanticElements: the marquee wraps cards in its own divs, so no <ul>
              <div
                key={columns}
                role="list"
                aria-label={labels.list}
                className={cn('grid h-full items-start gap-4', layout)}
              >
                {Array.from({ length: columns }, (_, col) => {
                  const column = testimonials.filter((_, i) => i % columns === col)
                  return (
                    <Marquee
                      // biome-ignore lint/suspicious/noArrayIndexKey: columns are positions
                      key={col}
                      vertical
                      reverse={col % 2 === 1}
                      fade={false}
                      className="p-1"
                      duration={duration * (paces[col] ?? 1)}
                      repeat={Math.ceil(4 / Math.max(1, column.length)) + 1}
                    >
                      {column.map((testimonial) => (
                        <WallCard key={testimonial.name} testimonial={testimonial} />
                      ))}
                    </Marquee>
                  )
                })}
              </div>
            ))}
          </div>
          <Button
            variant="outline"
            size="icon"
            aria-label={paused ? labels.play : labels.pause}
            onClick={() => setPaused((p) => !p)}
            className="absolute right-2 bottom-2 z-10 rounded-full bg-background/80 backdrop-blur motion-reduce:hidden"
          >
            {paused ? <PlayIcon /> : <PauseIcon />}
          </Button>
        </div>
      </div>
    </section>
  )
}

export { Testimonials03 }
