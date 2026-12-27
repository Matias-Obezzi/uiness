'use client'

import { ApertureIcon, ChevronDownIcon, DownloadIcon } from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import {
  Carousel,
  CarouselContent,
  CarouselDots,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
  useCarousel,
} from '@/components/ui/carousel'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { MacBook } from '@/components/ui/macbook'
import { Rating } from '@/components/ui/rating'
import { cn } from '@/lib/utils'

export interface Product05Platform {
  /** `mac`, `windows`, `linux`, `ios` or `android` is matched against the visitor's device. */
  id: string
  name: string
  href: string
  /** A line under the button, like the size and the chips it runs on. */
  detail?: string
  /** What the device needs, shown under Requirements. */
  requirements?: string
}

export interface Product05Screenshot {
  src: string
  alt: string
  /** A line under the screen while this one shows. */
  caption?: React.ReactNode
}

export interface Product05Release {
  version: string
  date: string
  notes: React.ReactNode[]
}

export interface Product05Labels {
  /** `{name}` is replaced with the platform. */
  download: string
  otherPlatforms: string
  screenshots: string
  /** `{count}` is replaced. */
  ratings: string
  whatsNew: string
  /** `{count}` is replaced. */
  earlier: string
  requirements: string
  information: string
}

export interface Product05Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  name?: string
  tagline?: React.ReactNode
  /** The app icon. Defaults to a gradient tile. */
  icon?: React.ReactNode
  /** The price line beside the rating, like "Free to try". `null` hides it. */
  price?: React.ReactNode
  /** The average out of 5 and how many people rated. `null` hides it. */
  rating?: { average: number; count: number } | null
  locale?: string
  /** The first one is offered when the visitor's device matches none. */
  platforms?: Product05Platform[]
  screenshots?: Product05Screenshot[]
  /** Newest first. The newest shows open, the rest fold away. */
  releases?: Product05Release[]
  /** Term and detail pairs, like size and languages. */
  information?: [term: string, detail: React.ReactNode][]
  labels?: Partial<Product05Labels>
}

const defaultLabels: Product05Labels = {
  download: 'Download for {name}',
  otherPlatforms: 'Also on',
  screenshots: 'Screenshots',
  ratings: '{count} ratings',
  whatsNew: 'What’s new',
  earlier: 'Earlier versions ({count})',
  requirements: 'Requirements',
  information: 'Information',
}

const defaultPlatforms: Product05Platform[] = [
  {
    id: 'mac',
    name: 'macOS',
    href: '#',
    detail: 'Version 3.2 · 84 MB · Apple silicon and Intel',
    requirements: 'macOS 13 Ventura or later',
  },
  {
    id: 'windows',
    name: 'Windows',
    href: '#',
    detail: 'Version 3.2 · 96 MB · 64-bit',
    requirements: 'Windows 10 (22H2) or later',
  },
  {
    id: 'linux',
    name: 'Linux',
    href: '#',
    detail: 'Version 3.2 · 102 MB · AppImage and .deb',
    requirements: 'Ubuntu 22.04, Fedora 39 or similar',
  },
]

const defaultScreenshots: Product05Screenshot[] = [
  {
    src: '/img/photos/fog-lake.jpg',
    alt: 'Lumen editing a sunrise photo',
    caption: 'Grade a whole shoot at once.',
  },
  {
    src: '/img/photos/pine-lake.jpg',
    alt: 'Lumen matching the colors of two photos',
    caption: 'Match the color of one photo to another in a click.',
  },
  {
    src: '/img/photos/dunes.jpg',
    alt: 'Lumen showing a dusk photo before and after',
    caption: 'Compare before and after side by side.',
  },
  {
    src: '/img/photos/ridges.jpg',
    alt: 'Lumen removing haze from a misty photo',
    caption: 'Lift haze without flattening the light.',
  },
]

const defaultReleases: Product05Release[] = [
  {
    version: '3.2',
    date: 'Dec 12, 2026',
    notes: [
      'Match color: pick a reference photo and Lumen grades the rest to it.',
      'Exports to AVIF and JPEG XL.',
      'Faster previews on large RAW files.',
    ],
  },
  {
    version: '3.1',
    date: 'Oct 30, 2026',
    notes: ['Haze removal.', 'Keyboard shortcuts for every slider.'],
  },
  {
    version: '3.0',
    date: 'Sep 2, 2026',
    notes: ['A new editor, rebuilt for speed.', 'Batch grading for whole shoots.'],
  },
]

const defaultInformation: [string, string][] = [
  ['Developer', 'Northlight Labs'],
  ['Languages', 'English, Spanish, French and 9 more'],
  ['License', 'Free for 14 days, then $49 once'],
]

const subscribeNever = () => () => {}

/** The visitor's platform from the user agent. Only a hint: every platform stays one tap away. */
function detectPlatform(): string | null {
  const ua = navigator.userAgent
  if (/Android/i.test(ua)) return 'android'
  if (/iPhone|iPad|iPod/i.test(ua)) return 'ios'
  if (/Mac/i.test(ua)) return 'mac'
  if (/Win/i.test(ua)) return 'windows'
  if (/Linux|X11/i.test(ua)) return 'linux'
  return null
}

function Caption({ screenshots }: { screenshots: Product05Screenshot[] }) {
  const { index } = useCarousel()
  const caption = screenshots[index]?.caption
  return (
    <p
      key={index}
      className="fade-in-0 slide-in-from-bottom-1 min-h-6 animate-in text-pretty text-center text-muted-foreground duration-300 motion-reduce:animate-none"
    >
      {caption}
    </p>
  )
}

/**
 * A page for software rather than a thing: the app's icon, name and rating, one download
 * button for the visitor's own platform with the others beside it, screenshots in a laptop you
 * can step or swipe through, release notes with the newest open, and the requirements for each
 * platform. The platform is guessed after the page loads; until then the first one is offered.
 */
function Product05({
  name = 'Lumen',
  tagline = 'A photo editor that grades a whole shoot as fast as one picture.',
  icon,
  price = 'Free to try',
  rating = { average: 4.8, count: 2140 },
  locale = 'en-US',
  platforms = defaultPlatforms,
  screenshots = defaultScreenshots,
  releases = defaultReleases,
  information = defaultInformation,
  labels: labelsProp,
  className,
  ...props
}: Product05Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const detected = React.useSyncExternalStore(subscribeNever, detectPlatform, () => null)
  const platform = platforms.find((p) => p.id === detected) ?? platforms[0]
  const others = platforms.filter((p) => p !== platform)
  const [latest, ...earlier] = releases

  return (
    <section
      data-slot="block-product-05"
      aria-labelledby={`${id}-name`}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-6xl px-6 py-12 @3xl:py-20">
        <div className="grid items-center gap-12 @4xl:grid-cols-[1fr_1.35fr]">
          <div className="flex flex-col items-start">
            <div
              aria-hidden
              className="flex size-20 items-center justify-center rounded-[1.4rem] bg-linear-to-br from-amber-300 via-rose-500 to-indigo-600 text-white shadow-lg [&_svg]:size-10"
            >
              {icon ?? <ApertureIcon />}
            </div>
            <h2 id={`${id}-name`} className="mt-6 text-title">
              {name}
            </h2>
            {tagline && (
              <p className="mt-3 max-w-md text-pretty text-lead text-muted-foreground">{tagline}</p>
            )}
            {(rating || price) && (
              <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
                {rating && (
                  <span className="flex items-center gap-2">
                    <Rating value={rating.average} allowHalf readOnly className="[&_svg]:size-4" />
                    <span className="font-medium tabular-nums">{rating.average.toFixed(1)}</span>
                    <span className="text-muted-foreground">
                      {labels.ratings.replace('{count}', rating.count.toLocaleString(locale))}
                    </span>
                  </span>
                )}
                {price && <span className="rounded-full border px-2.5 py-0.5">{price}</span>}
              </div>
            )}
            {platform && (
              <div className="mt-8 flex flex-col gap-2">
                <Button size="lg" asChild>
                  <a href={platform.href}>
                    <DownloadIcon />
                    {labels.download.replace('{name}', platform.name)}
                  </a>
                </Button>
                {platform.detail && (
                  <p className="text-muted-foreground text-xs">{platform.detail}</p>
                )}
              </div>
            )}
            {others.length > 0 && (
              <p className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                <span className="text-muted-foreground">{labels.otherPlatforms}</span>
                {others.map((p) => (
                  <a
                    key={p.id}
                    href={p.href}
                    className="relative rounded-sm font-medium underline underline-offset-4 outline-none hover:text-primary focus-visible:ring-[3px] focus-visible:ring-ring/50 pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))]"
                  >
                    {p.name}
                  </a>
                ))}
              </p>
            )}
          </div>

          {screenshots.length > 0 && (
            <Carousel label={labels.screenshots} className="flex flex-col gap-4">
              <MacBook>
                <CarouselContent className="h-full">
                  {screenshots.map((shot) => (
                    <CarouselItem key={shot.src} className="h-full w-full">
                      <img src={shot.src} alt={shot.alt} className="size-full object-cover" />
                    </CarouselItem>
                  ))}
                </CarouselContent>
              </MacBook>
              <Caption screenshots={screenshots} />
              <div className="flex items-center justify-center gap-3">
                <CarouselPrevious />
                <CarouselDots />
                <CarouselNext />
              </div>
            </Carousel>
          )}
        </div>

        <div className="mt-16 grid gap-12 border-t pt-12 @3xl:mt-24 @3xl:grid-cols-[1.4fr_1fr] @3xl:gap-16">
          {latest && (
            <div>
              <h3 className="font-semibold text-xl">{labels.whatsNew}</h3>
              <Release release={latest} className="mt-6" />
              {earlier.length > 0 && (
                <Collapsible className="mt-6">
                  <CollapsibleTrigger asChild>
                    <Button variant="ghost" size="sm" className="group -ml-3">
                      {labels.earlier.replace('{count}', String(earlier.length))}
                      <ChevronDownIcon className="transition-transform group-data-[state=open]:rotate-180 motion-reduce:transition-none" />
                    </Button>
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <div className="mt-4 flex flex-col gap-6">
                      {earlier.map((release) => (
                        <Release key={release.version} release={release} />
                      ))}
                    </div>
                  </CollapsibleContent>
                </Collapsible>
              )}
            </div>
          )}

          <div className="flex flex-col gap-10">
            {platforms.some((p) => p.requirements) && (
              <div>
                <h3 className="font-semibold text-xl">{labels.requirements}</h3>
                <dl className="mt-6 grid grid-cols-[auto_1fr] gap-x-6 gap-y-3 text-sm">
                  {platforms
                    .filter((p) => p.requirements)
                    .map((p) => (
                      <React.Fragment key={p.id}>
                        <dt className="font-medium">{p.name}</dt>
                        <dd className="text-muted-foreground">{p.requirements}</dd>
                      </React.Fragment>
                    ))}
                </dl>
              </div>
            )}
            {information.length > 0 && (
              <div>
                <h3 className="font-semibold text-xl">{labels.information}</h3>
                <dl className="mt-6 grid grid-cols-[auto_1fr] gap-x-6 gap-y-3 text-sm">
                  {information.map(([term, detail]) => (
                    <React.Fragment key={term}>
                      <dt className="font-medium">{term}</dt>
                      <dd className="text-muted-foreground">{detail}</dd>
                    </React.Fragment>
                  ))}
                </dl>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

function Release({ release, className }: { release: Product05Release; className?: string }) {
  return (
    <article className={cn('flex flex-col gap-3', className)}>
      <h4 className="flex items-baseline gap-3">
        <span className="font-semibold">{release.version}</span>
        <span className="text-muted-foreground text-sm">{release.date}</span>
      </h4>
      <ul className="flex list-disc flex-col gap-1.5 pl-5 text-pretty text-sm marker:text-muted-foreground">
        {release.notes.map((note, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: notes are fixed text in a fixed order
          <li key={i}>{note}</li>
        ))}
      </ul>
    </article>
  )
}

export { Product05 }
