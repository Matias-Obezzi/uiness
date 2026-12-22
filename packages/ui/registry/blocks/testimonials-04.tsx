'use client'

import * as React from 'react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useInView } from '@/hooks/use-in-view'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { cn } from '@/lib/utils'

export interface SpotlightTestimonial {
  /** Plain text, so the words can rise in one at a time. */
  quote: string
  name: string
  /** Job title and company, or whatever says who they are. */
  role?: string
  /** A photo. Without one the avatar shows their initials. */
  image?: { src: string; alt?: string }
}

export interface Testimonials04Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** The small line above the quote. `null` hides it. */
  eyebrow?: React.ReactNode
  /** The heading. Shown to screen readers only by default, since the quote is the headline. */
  title?: React.ReactNode
  testimonials?: SpotlightTestimonial[]
  /** Milliseconds each quote stays before the next. `0` turns the rotation off. Default 7000. */
  interval?: number
}

const avatar = (n: number) => `/img/gallery-${n}-tiny.png`

const defaultTestimonials: SpotlightTestimonial[] = [
  {
    quote:
      'We replaced three internal tools in a week. Nobody asks where things live anymore, and Monday planning takes ten minutes.',
    name: 'Maya Lindqvist',
    role: 'Head of Product, Cinderhouse',
    image: { src: avatar(1) },
  },
  {
    quote:
      'The first product where the defaults are better than what I would have built myself. I mostly delete code now.',
    name: 'Tomás Herrera',
    role: 'Staff Engineer, Wavelength',
    image: { src: avatar(2) },
  },
  {
    quote:
      'Support answered in minutes, on a Sunday, with a fix. That was the day we moved the whole company over.',
    name: 'Jonas Becker',
    role: 'CTO, Parcel & Co',
    image: { src: avatar(3) },
  },
  {
    quote: 'It feels fast in the way only well-made software does. Nothing ever gets in the way.',
    name: 'Aiko Tanaka',
    role: 'Founder, Kumo Studio',
    image: { src: avatar(4) },
  },
  {
    quote:
      'Our weekly report used to eat a morning. Now it writes itself, and people actually read it.',
    name: 'Daniel Osei',
    role: 'Operations, Brightline',
    image: { src: avatar(5) },
  },
]

/** "Maya Lindqvist" → "ML": first and last initials, one for a single name. */
function initials(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean)
  const first = words[0]?.[0] ?? ''
  const last = words.length > 1 ? (words[words.length - 1]?.[0] ?? '') : ''
  return (first + last).toUpperCase()
}

const RING = 2 * Math.PI * 27

/**
 * One quote at a time, set large, over a strip of faces. The faces are tabs: pick one to read
 * what they said. On its own the block moves through the quotes, a ring filling around the
 * current face as it goes, and each new quote rises in word by word. It pauses under the
 * pointer or keyboard focus, waits while off screen, and stops for good once someone picks a
 * face. With reduced motion it never moves on its own and the words simply appear.
 */
function Testimonials04({
  eyebrow = 'Customer stories',
  title = 'What our customers say',
  testimonials = defaultTestimonials,
  interval = 7000,
  className,
  ...props
}: Testimonials04Props) {
  const headingId = React.useId()
  const root = React.useRef<HTMLElement>(null)
  const ring = React.useRef<SVGCircleElement>(null)
  const quote = React.useRef<HTMLParagraphElement>(null)
  const run = React.useRef<Animation | null>(null)
  const [active, setActive] = React.useState(0)
  const [stopped, setStopped] = React.useState(false)
  const [held, setHeld] = React.useState({ pointer: false, focus: false })
  const reduced = useReducedMotion()
  const inView = useInView(root, { once: false, amount: 0.3 })
  const rotating = interval > 0 && !stopped && !reduced && testimonials.length > 1
  const current = testimonials[active] ?? testimonials[0]

  // The ring's own animation is the clock: when it finishes the next quote comes, and pausing
  // it pauses the rotation, remaining time and all.
  // biome-ignore lint/correctness/useExhaustiveDependencies: each quote gets a fresh run
  React.useEffect(() => {
    if (!rotating) return
    const animation = ring.current?.animate?.(
      [{ strokeDashoffset: RING }, { strokeDashoffset: 0 }],
      { duration: interval, fill: 'forwards' },
    )
    if (!animation) return
    run.current = animation
    animation.onfinish = () => setActive((i) => (i + 1) % testimonials.length)
    return () => {
      animation.cancel()
      run.current = null
    }
  }, [active, rotating, interval, testimonials.length])

  const paused = held.pointer || held.focus || !inView
  // biome-ignore lint/correctness/useExhaustiveDependencies: a new run starts playing, so check it again
  React.useEffect(() => {
    if (paused) run.current?.pause()
    else run.current?.play()
  }, [paused, active, rotating])

  // Each new quote rises in word by word. The first one is already there when the page loads.
  const first = React.useRef(true)
  // biome-ignore lint/correctness/useExhaustiveDependencies: replay for every new quote
  React.useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    if (reduced) return
    const words = quote.current?.querySelectorAll<HTMLElement>('[data-word]') ?? []
    words.forEach((word, i) => {
      word.animate?.(
        [
          { opacity: 0, filter: 'blur(6px)', translate: '0 0.4em' },
          { opacity: 1, filter: 'blur(0)', translate: '0 0' },
        ],
        { duration: 600, delay: i * 35, easing: 'cubic-bezier(0.2, 0, 0, 1)', fill: 'backwards' },
      )
    })
  }, [active, reduced])

  if (!current) return null

  return (
    <section
      ref={root}
      data-slot="block-testimonials-04"
      aria-labelledby={headingId}
      className={cn('@container relative w-full overflow-hidden', className)}
      onPointerEnter={() => setHeld((h) => ({ ...h, pointer: true }))}
      onPointerLeave={() => setHeld((h) => ({ ...h, pointer: false }))}
      onFocus={() => setHeld((h) => ({ ...h, focus: true }))}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setHeld((h) => ({ ...h, focus: false }))
      }}
      {...props}
    >
      <div className="mx-auto flex max-w-4xl flex-col items-center px-6 py-16 text-center @3xl:py-28">
        <h2 id={headingId} className="sr-only">
          {title}
        </h2>
        {eyebrow && (
          <p className="mb-14 text-eyebrow text-primary uppercase @3xl:mb-20">{eyebrow}</p>
        )}
        <Tabs
          value={String(active)}
          onValueChange={(value) => {
            setActive(Number(value))
            setStopped(true)
          }}
          className="w-full items-center gap-0"
        >
          <div className="relative grid w-full">
            <span
              aria-hidden
              className="-top-10 @3xl:-top-16 -translate-x-1/2 pointer-events-none absolute left-1/2 select-none font-serif text-[9rem] text-primary/15 leading-none @3xl:text-[13rem]"
            >
              “
            </span>
            <TabsContent value={String(active)} className="relative">
              <figure>
                <blockquote>
                  <p
                    ref={quote}
                    className="text-balance font-medium text-[clamp(1.5rem,4.5cqw,2.75rem)] leading-tight tracking-tight"
                  >
                    {current.quote.split(/\s+/).map((word, i) => (
                      // biome-ignore lint/suspicious/noArrayIndexKey: words of one fixed quote
                      <React.Fragment key={i}>
                        <span data-word className="inline-block">
                          {word}
                        </span>{' '}
                      </React.Fragment>
                    ))}
                  </p>
                </blockquote>
                <figcaption className="mt-8">
                  <div className="font-semibold">{current.name}</div>
                  {current.role && (
                    <div className="text-caption text-muted-foreground">{current.role}</div>
                  )}
                </figcaption>
              </figure>
            </TabsContent>
          </div>

          <TabsList className="mt-10 h-auto gap-1 rounded-full bg-transparent p-0 @md:gap-3">
            {testimonials.map((t, i) => {
              const on = i === active
              return (
                <TabsTrigger
                  key={t.name}
                  value={String(i)}
                  aria-label={t.name}
                  className="group/face relative size-14 flex-none rounded-full border-0 p-0 data-[state=active]:bg-transparent data-[state=active]:shadow-none dark:data-[state=active]:border-transparent dark:data-[state=active]:bg-transparent"
                >
                  <Avatar
                    className={cn(
                      'size-10 ring-2 ring-background transition-[scale,opacity,filter] duration-(--duration-slow,300ms) ease-emphasized motion-reduce:transition-none',
                      on
                        ? 'scale-110'
                        : 'opacity-60 grayscale group-hover/face:opacity-100 group-hover/face:grayscale-0',
                    )}
                  >
                    {t.image && <AvatarImage src={t.image.src} alt="" />}
                    <AvatarFallback className="bg-linear-to-br from-primary/20 to-primary/5 font-semibold text-foreground text-xs">
                      {initials(t.name)}
                    </AvatarFallback>
                  </Avatar>
                  {/* A ring around the current face: it fills while the rotation runs. */}
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 56 56"
                    className={cn(
                      '-rotate-90 pointer-events-none absolute inset-0 size-full text-primary transition-opacity',
                      !on && 'opacity-0',
                    )}
                  >
                    <circle
                      cx="28"
                      cy="28"
                      r="27"
                      fill="none"
                      stroke="currentColor"
                      strokeOpacity="0.15"
                      strokeWidth="2"
                    />
                    <circle
                      ref={on ? ring : undefined}
                      cx="28"
                      cy="28"
                      r="27"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeDasharray={RING}
                      strokeDashoffset={on && !rotating ? 0 : RING}
                    />
                  </svg>
                </TabsTrigger>
              )
            })}
          </TabsList>
        </Tabs>
      </div>
    </section>
  )
}

export { Testimonials04 }
