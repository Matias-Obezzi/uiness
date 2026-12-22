'use client'

import { ArrowRightIcon, PauseIcon, PlayIcon, QuoteIcon } from 'lucide-react'
import { Tabs as TabsPrimitive } from 'radix-ui'
import * as React from 'react'
import { NumberTicker } from '@/components/ui/number-ticker'
import { Reveal } from '@/components/ui/reveal'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { cn } from '@/lib/utils'

export interface CareersVideo {
  src: string
  /** The still shown before it plays, and instead of it with reduced motion. */
  poster?: string
}

export interface CareersStat {
  value: number
  /** Digits after the decimal point. Default 0. */
  decimals?: number
  /** Like `%` or `+`. */
  suffix?: string
  label: string
}

export interface CareersStory {
  name: string
  role: string
  /** Like `3 years here`. */
  tenure?: string
  quote: React.ReactNode
  photo: { src: string; alt: string }
}

export interface CareersCulturePhoto {
  src: string
  alt: string
  caption?: string
}

export interface Careers05Labels {
  play: string
  pause: string
  stories: string
  /** Accessible name of the row of people. */
  people: string
  photos: string
}

export interface Careers05Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** The small line above the heading. `null` hides it. */
  eyebrow?: React.ReactNode | null
  title?: React.ReactNode
  /** The lead under the heading. `null` hides it. */
  description?: React.ReactNode | null
  /** A silent loop behind the heading. `null` shows the poster or a plain panel. */
  video?: CareersVideo | null
  /** The link on the hero. `null` hides it. */
  cta?: { label: string; href: string } | null
  /** Figures that count up under the hero. An empty list hides them. */
  stats?: CareersStat[]
  /** People and what they say about working here. An empty list hides them. */
  stories?: CareersStory[]
  /** A masonry of moments. An empty list hides it. */
  photos?: CareersCulturePhoto[]
  labels?: Partial<Careers05Labels>
}

const defaultStats: CareersStat[] = [
  { value: 64, label: 'people' },
  { value: 19, label: 'countries' },
  { value: 4.8, decimals: 1, label: 'average rating from the team' },
  { value: 92, suffix: '%', label: 'would recommend us to a friend' },
]

const defaultStories: CareersStory[] = [
  {
    name: 'Ana Ribeiro',
    role: 'Staff Engineer',
    tenure: '4 years here',
    quote:
      'I moved to the mountains in my second year and nothing changed, except my commute is now a walk to the kitchen.',
    photo: { src: '/img/gallery-2.png', alt: 'Ana at her desk by a window' },
  },
  {
    name: 'Kwame Mensah',
    role: 'Product Designer',
    tenure: '2 years here',
    quote:
      'The first week I shipped a change to the onboarding. Nobody asked me to wait until I knew more.',
    photo: { src: '/img/gallery-3.png', alt: 'Kwame sketching on a whiteboard' },
  },
  {
    name: 'Lena Fischer',
    role: 'Head of Support',
    tenure: '5 years here',
    quote:
      'When my daughter was born I took five months off. The team planned it with me, and my job was waiting.',
    photo: { src: '/img/gallery-4.png', alt: 'Lena laughing with colleagues at lunch' },
  },
]

const defaultPhotos: CareersCulturePhoto[] = [
  {
    src: '/img/gallery-1.png',
    alt: 'The team around a long table',
    caption: 'Spring offsite, Porto',
  },
  { src: '/img/gallery-5.png', alt: 'People hiking up a hill', caption: 'The yearly hike' },
  { src: '/img/gallery-2.png', alt: 'Two people pairing at a desk', caption: 'Pairing Friday' },
  { src: '/img/gallery-6.png', alt: 'A small group on a terrace', caption: 'Lisbon hub' },
  { src: '/img/gallery-3.png', alt: 'A design review on a whiteboard', caption: 'Design crit' },
  { src: '/img/gallery-4.png', alt: 'Lunch on the office terrace', caption: 'Lunch, most days' },
]

const defaultLabels: Careers05Labels = {
  play: 'Play the video',
  pause: 'Pause the video',
  stories: 'In their words',
  people: 'Team members',
  photos: 'A few of our days',
}

// Varied heights so the masonry columns break unevenly, whatever shape the photos are.
const shapes = ['aspect-[4/5]', 'aspect-square', 'aspect-[4/3]', 'aspect-[3/4]', 'aspect-[5/4]']

/**
 * A culture page: a silent video loop behind the headline with a button to pause it, figures
 * that count up, team stories you pick by face with the quote and photo cross-fading in, and a
 * masonry of moments. With reduced motion the video waits on its poster until you press play,
 * and the figures and stories appear without moving.
 */
function Careers05({
  eyebrow = 'Our culture',
  title = 'Good people, doing their best work, from wherever they are',
  description = 'We are a remote team of sixty-odd people who like each other, and the work.',
  video = { src: '/video/text-video-background.webm', poster: '/img/gallery-1.png' },
  cta = { label: 'See open roles', href: '#roles' },
  stats = defaultStats,
  stories = defaultStories,
  photos = defaultPhotos,
  labels: labelsProp,
  className,
  ...props
}: Careers05Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const headingId = React.useId()
  const storiesId = React.useId()
  const photosId = React.useId()
  const reduced = useReducedMotion()
  const videoRef = React.useRef<HTMLVideoElement>(null)
  const [playing, setPlaying] = React.useState(false)
  const [story, setStory] = React.useState('0')

  // Started here rather than with autoPlay, so it never moves for someone who asked for less motion.
  React.useEffect(() => {
    const el = videoRef.current
    if (!el || reduced) return
    Promise.resolve(el.play()).catch(() => {})
  }, [reduced])

  const toggle = () => {
    const el = videoRef.current
    if (!el) return
    if (el.paused) Promise.resolve(el.play()).catch(() => {})
    else el.pause()
  }

  return (
    <section
      data-slot="block-careers-05"
      aria-labelledby={headingId}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-6xl px-6 py-16 @3xl:py-24">
        <div className="relative isolate flex min-h-[28rem] flex-col justify-end overflow-hidden rounded-3xl bg-muted @3xl:min-h-[36rem]">
          {video ? (
            <video
              ref={videoRef}
              src={video.src}
              poster={video.poster}
              muted
              loop
              playsInline
              preload="metadata"
              aria-hidden
              tabIndex={-1}
              onPlay={() => setPlaying(true)}
              onPause={() => setPlaying(false)}
              className="absolute inset-0 -z-10 size-full object-cover"
            />
          ) : null}
          <div
            aria-hidden
            className="absolute inset-0 -z-10 bg-gradient-to-t from-black/85 via-black/45 to-black/10"
          />
          <div className="max-w-3xl p-6 text-white @md:p-10 @3xl:p-14">
            {eyebrow != null && (
              <p className="mb-3 text-eyebrow text-white/80 uppercase">{eyebrow}</p>
            )}
            <h2 id={headingId} className="text-balance text-display">
              {title}
            </h2>
            {description != null && (
              <p className="mt-4 max-w-xl text-pretty text-lead text-white/85">{description}</p>
            )}
            {cta && (
              <a
                href={cta.href}
                className="relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))] mt-8 inline-flex h-11 items-center gap-2 rounded-full bg-white px-6 font-medium text-black text-sm outline-none transition-colors hover:bg-white/90 focus-visible:ring-[3px] focus-visible:ring-white/60"
              >
                {cta.label}
                <ArrowRightIcon aria-hidden className="size-4" />
              </a>
            )}
          </div>
          {video && (
            <button
              type="button"
              aria-label={playing ? labels.pause : labels.play}
              onClick={toggle}
              className="absolute top-4 right-4 flex size-11 items-center justify-center rounded-full bg-black/40 text-white outline-none backdrop-blur-sm transition-colors hover:bg-black/60 focus-visible:ring-[3px] focus-visible:ring-white/60"
            >
              {playing ? (
                <PauseIcon aria-hidden className="size-4" />
              ) : (
                <PlayIcon aria-hidden className="size-4" />
              )}
            </button>
          )}
        </div>

        {stats.length > 0 && (
          <dl className="mt-12 grid grid-cols-2 gap-x-6 gap-y-8 @3xl:grid-cols-4">
            {stats.map((stat) => (
              <div
                key={stat.label}
                className="flex flex-col-reverse gap-1 border-l-2 border-primary pl-4"
              >
                <dt className="text-pretty text-muted-foreground text-sm">{stat.label}</dt>
                <dd className="font-semibold text-4xl tabular-nums tracking-tight">
                  <NumberTicker value={stat.value} decimals={stat.decimals ?? 0} />
                  {stat.suffix}
                </dd>
              </div>
            ))}
          </dl>
        )}

        {stories.length > 0 && (
          <div className="mt-20 @3xl:mt-28">
            <h3 id={storiesId} className="text-heading">
              {labels.stories}
            </h3>
            <TabsPrimitive.Root value={story} onValueChange={setStory} className="mt-8">
              {stories.map((item, i) => (
                <TabsPrimitive.Content
                  key={item.name}
                  value={String(i)}
                  className="grid items-center gap-8 rounded-3xl outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 @3xl:grid-cols-[2fr_3fr] @3xl:gap-12"
                >
                  <img
                    src={item.photo.src}
                    alt={item.photo.alt}
                    className="aspect-[4/3] w-full rounded-3xl bg-muted object-cover duration-(--duration-slow,300ms) animate-in fade-in-0 zoom-in-95 motion-reduce:animate-none @3xl:aspect-[4/5]"
                  />
                  <figure className="duration-(--duration-slow,300ms) animate-in fade-in-0 slide-in-from-bottom-3 motion-reduce:animate-none">
                    <QuoteIcon aria-hidden className="size-8 text-primary" />
                    <blockquote className="mt-4 text-balance font-medium text-2xl leading-snug @3xl:text-3xl">
                      {item.quote}
                    </blockquote>
                    <figcaption className="mt-6">
                      <span className="block font-medium">{item.name}</span>
                      <span className="text-muted-foreground text-sm">
                        {[item.role, item.tenure].filter(Boolean).join(' · ')}
                      </span>
                    </figcaption>
                  </figure>
                </TabsPrimitive.Content>
              ))}
              <TabsPrimitive.List
                aria-label={labels.people}
                className="mt-8 flex flex-wrap gap-3 @3xl:ml-[calc(40%+1.2rem)]"
              >
                {stories.map((item, i) => (
                  <TabsPrimitive.Trigger
                    key={item.name}
                    value={String(i)}
                    className="group/person flex h-12 items-center gap-3 rounded-full border bg-background py-1 pr-4 pl-1 text-left outline-none transition-colors hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 data-[state=active]:border-foreground data-[state=active]:bg-foreground data-[state=active]:text-background"
                  >
                    <img
                      src={item.photo.src}
                      alt=""
                      className="size-10 rounded-full object-cover grayscale transition-[filter] group-data-[state=active]/person:grayscale-0 motion-reduce:transition-none"
                    />
                    <span className="font-medium text-sm">{item.name}</span>
                  </TabsPrimitive.Trigger>
                ))}
              </TabsPrimitive.List>
            </TabsPrimitive.Root>
          </div>
        )}

        {photos.length > 0 && (
          <div className="mt-20 @3xl:mt-28">
            <h3 id={photosId} className="text-heading">
              {labels.photos}
            </h3>
            <Reveal
              stagger={70}
              aria-labelledby={photosId}
              className="mt-8 columns-2 gap-4 @3xl:columns-3"
            >
              {photos.map((photo, i) => (
                <figure key={photo.src} className="group mb-4 break-inside-avoid">
                  <div className="overflow-hidden rounded-2xl bg-muted">
                    <img
                      src={photo.src}
                      alt={photo.alt}
                      loading="lazy"
                      className={cn(
                        'w-full object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none',
                        shapes[i % shapes.length],
                      )}
                    />
                  </div>
                  {photo.caption && (
                    <figcaption className="mt-2 text-caption text-muted-foreground">
                      {photo.caption}
                    </figcaption>
                  )}
                </figure>
              ))}
            </Reveal>
          </div>
        )}
      </div>
    </section>
  )
}

export { Careers05 }
