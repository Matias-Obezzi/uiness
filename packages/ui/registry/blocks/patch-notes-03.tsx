'use client'

import { PauseIcon, PlayIcon } from 'lucide-react'
import * as React from 'react'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import { Ambilight } from '@/components/ui/ambilight'
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from '@/components/ui/carousel'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { cn } from '@/lib/utils'

export interface PatchTrailer {
  src: string
  /** The still shown before it plays, and under a reduced motion preference. */
  poster?: string
  /** Names the video for screen readers. */
  label: string
}

export interface PatchHighlight {
  id: string
  /** A short word above the title, like `New map`. */
  kicker?: string
  title: string
  description?: string
  image?: string
}

export interface PatchNotesSection {
  id: string
  title: string
  notes: string[]
}

export interface PatchNotes03Labels {
  play: string
  pause: string
  highlights: string
  notes: string
}

export interface PatchNotes03Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  version?: string
  title?: React.ReactNode
  /** When it shipped, as already written text. */
  date?: string
  tagline?: React.ReactNode
  /** `null` leaves the trailer out. */
  trailer?: PatchTrailer | null
  highlights?: PatchHighlight[]
  sections?: PatchNotesSection[]
  labels?: Partial<PatchNotes03Labels>
}

const defaultLabels: PatchNotes03Labels = {
  play: 'Play trailer',
  pause: 'Pause trailer',
  highlights: 'Highlights',
  notes: 'Full patch notes',
}

const defaultHighlights: PatchHighlight[] = [
  {
    id: 'map',
    kicker: 'New map',
    title: 'Eclipse Station',
    description: 'A research base in orbit, with low gravity in the central ring.',
    image: '/img/gallery-2.png',
  },
  {
    id: 'agent',
    kicker: 'New agent',
    title: 'Nyx',
    description: 'Hides in her own shadow and strikes from the dark.',
    image: '/img/gallery-3.png',
  },
  {
    id: 'mode',
    kicker: 'Limited mode',
    title: 'Blackout',
    description: 'The lights go out every ninety seconds. Bring a flashlight.',
    image: '/img/gallery-4.png',
  },
  {
    id: 'skins',
    kicker: 'Cosmetics',
    title: 'Corona collection',
    description: 'Eight skins that burn brighter with every round you win.',
    image: '/img/gallery-5.png',
  },
]

const defaultSections: PatchNotesSection[] = [
  {
    id: 'agents',
    title: 'Agents',
    notes: [
      'Nyx joins the roster as a controller.',
      'Vex: Pulse Rifle damage up from 24 to 28.',
      'Kairo: Phase Step cooldown up from 8 to 11 seconds.',
    ],
  },
  {
    id: 'maps',
    title: 'Maps and modes',
    notes: [
      'Eclipse Station is in every queue, ranked included.',
      'Blackout runs until the end of the season.',
      'Neon Docks: players can no longer stand on the crane in B site.',
    ],
  },
  {
    id: 'system',
    title: 'System',
    notes: [
      'Replays now save the last ten matches.',
      'Parties of five no longer wait longer than solo players.',
    ],
  },
]

/** Corners cut at 45°: the shape of a game's menu rather than a web app's. */
const cut =
  '[clip-path:polygon(10px_0,100%_0,100%_calc(100%_-_10px),calc(100%_-_10px)_100%,0_100%,0_10px)]'

/**
 * A patch launched like a premiere: the trailer plays muted in a letterbox frame that spills
 * its own colors around it, the patch name sits under it in huge type, the big additions slide
 * by in a carousel, and the full notes wait below in sections that open. The trailer plays only
 * while on screen, never on its own under a reduced motion preference, and always has a pause.
 */
function PatchNotes03({
  version = 'Patch 4.3',
  title = 'Eclipse',
  date = 'December 17, 2026',
  tagline = 'A new map, a new agent and the lights going out.',
  trailer = {
    src: '/video/text-video-background.webm',
    poster: '/img/gallery-1.png',
    label: 'Patch 4.3 trailer',
  },
  highlights = defaultHighlights,
  sections = defaultSections,
  labels: labelsProp,
  className,
  ...props
}: PatchNotes03Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const videoRef = React.useRef<HTMLVideoElement>(null)
  const reduced = useReducedMotion()
  const [playing, setPlaying] = React.useState(false)
  // Once the viewer pauses, scrolling back must not start it again.
  const pausedByViewer = React.useRef(false)

  React.useEffect(() => {
    const el = videoRef.current
    if (!el || reduced || typeof IntersectionObserver !== 'function') return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting && !pausedByViewer.current) void el.play().catch(() => {})
        else if (!entry?.isIntersecting) el.pause()
      },
      { threshold: 0.5 },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [reduced])

  const toggle = () => {
    const el = videoRef.current
    if (!el) return
    pausedByViewer.current = !el.paused
    if (el.paused) void el.play().catch(() => {})
    else el.pause()
  }

  return (
    <section
      data-slot="block-patch-notes-03"
      aria-labelledby={`${id}-title`}
      className={cn('@container relative isolate w-full overflow-hidden', className)}
      {...props}
    >
      <div className="mx-auto max-w-5xl px-6 py-12 @3xl:py-16">
        {trailer && (
          <Ambilight blur={70} spread={1.08} intensity={0.75} className="mx-auto">
            <video
              ref={videoRef}
              src={trailer.src}
              poster={trailer.poster}
              aria-label={trailer.label}
              muted
              loop
              playsInline
              preload="metadata"
              onPlay={() => setPlaying(true)}
              onPause={() => setPlaying(false)}
              className="aspect-[21/9] w-full border border-white/10 bg-black object-cover shadow-2xl"
            />
          </Ambilight>
        )}

        <header className="relative z-10 mt-8 flex flex-col gap-6 @3xl:flex-row @3xl:items-end @3xl:justify-between">
          <div>
            <p className="font-mono text-primary text-sm uppercase tracking-[0.25em]">
              {version}
              {date && <span className="text-muted-foreground"> · {date}</span>}
            </p>
            <h2
              id={`${id}-title`}
              className="mt-2 font-black text-[clamp(3rem,14cqi,8rem)] uppercase italic leading-[0.85] tracking-tighter [text-shadow:0_0_48px_color-mix(in_oklab,var(--primary)_50%,transparent)]"
            >
              {title}
            </h2>
            {tagline && (
              <p className="mt-4 max-w-lg text-pretty text-lead text-muted-foreground">{tagline}</p>
            )}
          </div>
          {trailer && (
            <button
              type="button"
              onClick={toggle}
              className={cn(
                'relative inline-flex h-11 shrink-0 items-center gap-2 self-start bg-primary px-5 font-bold font-mono text-primary-foreground text-sm uppercase tracking-wider outline-none transition-shadow hover:shadow-[0_0_28px_-4px_var(--primary)] focus-visible:ring-[3px] focus-visible:ring-ring/50 @3xl:self-end',
                cut,
              )}
            >
              {playing ? (
                <PauseIcon aria-hidden="true" className="size-4" />
              ) : (
                <PlayIcon aria-hidden="true" className="size-4" />
              )}
              {playing ? labels.pause : labels.play}
            </button>
          )}
        </header>

        {highlights.length > 0 && (
          <Carousel label={labels.highlights} className="relative z-10 mt-14">
            <div className="flex items-center justify-between gap-4">
              <h3 className="flex flex-1 items-center gap-3 font-mono text-muted-foreground text-xs uppercase tracking-[0.25em]">
                {labels.highlights}
                <span aria-hidden="true" className="h-px flex-1 bg-border" />
              </h3>
              <div className="flex gap-2">
                <CarouselPrevious />
                <CarouselNext />
              </div>
            </div>
            <CarouselContent className="mt-4 pb-1">
              {highlights.map((item) => (
                <CarouselItem key={item.id} className="w-[78cqi] @xl:w-[22rem]">
                  <article className={cn('group h-full border bg-card', cut)}>
                    {item.image && (
                      <div className="aspect-video overflow-hidden">
                        <img
                          src={item.image}
                          alt=""
                          draggable={false}
                          className="size-full object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none"
                        />
                      </div>
                    )}
                    <div className="p-4">
                      {item.kicker && (
                        <p className="font-mono text-primary text-xs uppercase tracking-[0.2em]">
                          {item.kicker}
                        </p>
                      )}
                      <h4 className="mt-1 font-black text-lg uppercase italic tracking-tight">
                        {item.title}
                      </h4>
                      {item.description && (
                        <p className="mt-1 text-muted-foreground text-sm">{item.description}</p>
                      )}
                    </div>
                  </article>
                </CarouselItem>
              ))}
            </CarouselContent>
          </Carousel>
        )}

        {sections.length > 0 && (
          <div className="relative z-10 mt-14">
            <h3 className="flex items-center gap-3 font-mono text-muted-foreground text-xs uppercase tracking-[0.25em]">
              {labels.notes}
              <span aria-hidden="true" className="h-px flex-1 bg-border" />
            </h3>
            <Accordion
              type="multiple"
              defaultValue={sections[0] ? [sections[0].id] : []}
              className="mt-2"
            >
              {sections.map((section) => (
                <AccordionItem key={section.id} value={section.id}>
                  <AccordionTrigger className="font-bold text-base uppercase tracking-wide">
                    <span>
                      {section.title}
                      <span className="ml-2 font-mono text-muted-foreground text-xs tabular-nums">
                        {section.notes.length}
                      </span>
                    </span>
                  </AccordionTrigger>
                  <AccordionContent>
                    <ul className="space-y-1.5 pl-1">
                      {section.notes.map((note) => (
                        <li key={note} className="flex gap-2">
                          <span aria-hidden="true" className="text-primary">
                            ›
                          </span>
                          {note}
                        </li>
                      ))}
                    </ul>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        )}
      </div>
    </section>
  )
}

export { PatchNotes03 }
