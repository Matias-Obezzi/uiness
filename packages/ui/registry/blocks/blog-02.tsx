'use client'

import * as React from 'react'
import { Marquee } from '@/components/ui/marquee'
import { cn } from '@/lib/utils'

export interface MagazineStory {
  /** Unique, used as the key. */
  slug: string
  title: string
  /** The line under the headline that sells the story. */
  dek: string
  /** The section it runs in, shown above the headline. */
  category: string
  href: string
  author: string
  /** ISO day, like `2026-10-14`. */
  date: string
  /** Minutes, shown as `6 min read`. */
  readingTime?: number
  /** Reads so far. The stories with the most fill the most read list. */
  reads?: number
  image?: { src: string; alt: string }
  /** Lead the page with this story. Without one, the first story leads. */
  lead?: boolean
}

export interface MagazineSection {
  label: string
  href: string
}

export interface Blog02Labels {
  sections: string
  latest: string
  mostRead: string
  /** `{count}` is replaced. */
  reads: string
  /** `{minutes}` is replaced. */
  readingTime: string
}

export interface Blog02Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** The masthead, the name of the publication. */
  title?: React.ReactNode
  /** ISO day of the issue, shown spelled out over the masthead. `null` hides it. */
  issueDate?: string | null
  /** The small line opposite the date: volume, issue, a motto. `null` hides it. */
  edition?: React.ReactNode | null
  /** Links under the masthead. An empty list hides the row. */
  sections?: MagazineSection[]
  /** Newest first. The lead, then four more in the grid; all of them can make the most read list. */
  stories?: MagazineStory[]
  /** How many stories the most read list holds. Default 5. */
  mostRead?: number
  /** Scroll the newest headlines in a ticker under the masthead. Default true. */
  ticker?: boolean
  /** Locale for dates and numbers. Defaults to the browser's. */
  locale?: string
  labels?: Partial<Blog02Labels>
}

const defaultStories: MagazineStory[] = [
  {
    slug: 'night-trains',
    title: 'The night train is back, and this time it might stay',
    dek: 'Sleeper routes across Europe doubled in three years. We rode six of them to find out who is buying the tickets, and why.',
    category: 'Travel',
    href: '#night-trains',
    author: 'Inès Moreau',
    date: '2026-10-14',
    readingTime: 14,
    reads: 48200,
    image: { src: '/img/gallery-1.png', alt: 'A sleeper carriage at dusk' },
    lead: true,
  },
  {
    slug: 'four-day-week',
    title: 'What a year of four-day weeks did to one factory',
    dek: 'Output held. Sick days fell. The hard part was the meetings.',
    category: 'Work',
    href: '#four-day-week',
    author: 'Daniel Achterberg',
    date: '2026-10-13',
    readingTime: 9,
    reads: 61300,
    image: { src: '/img/photos/welder.jpg', alt: 'A welder cutting steel with a torch' },
  },
  {
    slug: 'city-trees',
    title: 'The city that counted every tree',
    dek: 'A census of 900,000 trees, done by volunteers with phones, changed where the next ones go.',
    category: 'Cities',
    href: '#city-trees',
    author: 'Ama Boateng',
    date: '2026-10-13',
    readingTime: 7,
    reads: 22900,
    image: { src: '/img/photos/pine-lake.jpg', alt: 'Pine forest around a turquoise lake' },
  },
  {
    slug: 'slow-software',
    title: 'In praise of software that does one thing',
    dek: 'A columnist uninstalls the everything app and does not miss it.',
    category: 'Opinion',
    href: '#slow-software',
    author: 'Rui Tanaka',
    date: '2026-10-12',
    readingTime: 5,
    reads: 35800,
  },
  {
    slug: 'deep-sea-mining',
    title: 'Who owns the bottom of the sea?',
    dek: 'Mining licences, a treaty nobody has signed, and the ecologists racing to map it first.',
    category: 'Science',
    href: '#deep-sea-mining',
    author: 'Inès Moreau',
    date: '2026-10-12',
    readingTime: 12,
    reads: 52700,
    image: { src: '/img/photos/water-metal.jpg', alt: 'Drops of water on a metal surface' },
  },
  {
    slug: 'bread-prices',
    title: 'Why your bread costs more than the wheat in it suggests',
    dek: 'Energy, rent and wages: the loaf, taken apart.',
    category: 'Economy',
    href: '#bread-prices',
    author: 'Daniel Achterberg',
    date: '2026-10-11',
    readingTime: 6,
    reads: 19400,
  },
  {
    slug: 'choir',
    title: 'The choir with no auditions',
    dek: 'Two hundred voices, half of them new to singing, and a concert in six weeks.',
    category: 'Culture',
    href: '#choir',
    author: 'Ama Boateng',
    date: '2026-10-10',
    readingTime: 8,
    reads: 27100,
    image: { src: '/img/gallery-5.png', alt: 'A choir mid-song' },
  },
]

const defaultSections: MagazineSection[] = [
  'World',
  'Work',
  'Cities',
  'Science',
  'Economy',
  'Culture',
  'Travel',
  'Opinion',
].map((label) => ({ label, href: `#${label.toLowerCase()}` }))

const defaultLabels: Blog02Labels = {
  sections: 'Sections',
  latest: 'Latest',
  mostRead: 'Most read',
  reads: '{count} reads',
  readingTime: '{minutes} min read',
}

const fill = (template: string, values: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ''))

const toDay = (iso: string) => {
  const [y = 1970, m = 1, d = 1] = iso.slice(0, 10).split('-').map(Number)
  return new Date(y, m - 1, d)
}

/** The `count` stories with the most reads, most first. Stories without a count never make it. */
export function rankMostRead(stories: MagazineStory[], count: number) {
  return stories
    .filter((s) => s.reads != null)
    .sort((a, b) => (b.reads ?? 0) - (a.reads ?? 0))
    .slice(0, count)
}

/** A link that covers its whole card, with a focus ring around the card rather than the words. */
const cover =
  'outline-none after:absolute after:inset-0 after:rounded-xl focus-visible:after:ring-[3px] focus-visible:after:ring-ring/50'

/**
 * A magazine front page: a masthead with the issue date, section links and a ticker of the
 * newest headlines, then a lead story with a big picture, a numbered list of the most read
 * stories beside it, and a row of four more stories under thin rules. Serif headlines, like
 * print. One column when narrow; the most read list moves beside the lead when wide.
 */
function Blog02({
  title = 'The Weekly Ledger',
  issueDate = '2026-10-14',
  edition = 'Vol. 12 · No. 41',
  sections = defaultSections,
  stories = defaultStories,
  mostRead = 5,
  ticker = true,
  locale,
  labels: labelsProp,
  className,
  ...props
}: Blog02Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const headingId = React.useId()
  const lead = stories.find((s) => s.lead) ?? stories[0]
  const rest = stories.filter((s) => s !== lead).slice(0, 4)
  const ranked = rankMostRead(stories, mostRead)
  const longDate = new Intl.DateTimeFormat(locale, { dateStyle: 'full' })
  const shortDate = new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric' })
  const compact = new Intl.NumberFormat(locale, { notation: 'compact' })

  const byline = (story: MagazineStory) => (
    <p className="text-caption text-muted-foreground">
      <span className="font-medium text-foreground">{story.author}</span>
      {' · '}
      <time dateTime={story.date}>{shortDate.format(toDay(story.date))}</time>
      {story.readingTime != null && (
        <> · {fill(labels.readingTime, { minutes: story.readingTime })}</>
      )}
    </p>
  )

  return (
    <section
      data-slot="block-blog-02"
      aria-labelledby={headingId}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-6xl px-6 py-12 @3xl:py-16">
        <header>
          {(issueDate != null || edition != null) && (
            <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 border-b pb-3 text-caption text-muted-foreground">
              {issueDate != null && (
                <time dateTime={issueDate}>{longDate.format(toDay(issueDate))}</time>
              )}
              {edition != null && <span>{edition}</span>}
            </div>
          )}
          <h2
            id={headingId}
            className="text-balance py-6 text-center font-bold font-serif text-5xl leading-none tracking-tight @3xl:py-8 @3xl:text-7xl"
          >
            {title}
          </h2>
          {sections.length > 0 && (
            <nav aria-label={labels.sections} className="border-foreground border-y-2 py-1">
              <ul className="flex gap-1 overflow-x-auto [scrollbar-width:none] @3xl:justify-center">
                {sections.map((section) => (
                  <li key={section.href} className="shrink-0">
                    <a
                      href={section.href}
                      className="relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))] inline-flex rounded-md px-3 py-2 font-medium text-sm outline-none transition-colors duration-(--duration-fast,150ms) hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50"
                    >
                      {section.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          )}
          {ticker && stories.length > 0 && (
            <div className="flex items-center gap-4 border-b py-2.5">
              <span className="flex shrink-0 items-center gap-2 font-semibold text-eyebrow text-primary uppercase">
                <span aria-hidden className="relative flex size-2">
                  <span className="absolute inset-0 animate-ping rounded-full bg-primary opacity-60 motion-reduce:animate-none" />
                  <span className="relative size-2 rounded-full bg-primary" />
                </span>
                {labels.latest}
              </span>
              {/* The headlines are all on the page as links: the ticker only adds motion. */}
              <Marquee aria-hidden duration={50} gap="2.5rem" className="min-w-0 flex-1">
                {stories.map((story) => (
                  <span key={story.slug} className="whitespace-nowrap text-sm">
                    <span className="font-medium text-muted-foreground">{story.category}</span>
                    {' · '}
                    {story.title}
                  </span>
                ))}
              </Marquee>
            </div>
          )}
        </header>

        <div className="mt-10 grid gap-10 @4xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] @4xl:gap-12">
          {lead && (
            <article className="group/story relative">
              {lead.image && (
                <div className="overflow-hidden rounded-xl bg-muted">
                  <img
                    src={lead.image.src}
                    alt={lead.image.alt}
                    className="aspect-[16/9] w-full object-cover transition-transform duration-(--duration-slow,300ms) ease-out motion-safe:group-hover/story:scale-[1.03]"
                  />
                </div>
              )}
              <p className="mt-6 font-semibold text-eyebrow text-primary uppercase">
                {lead.category}
              </p>
              <h3 className="mt-3 text-balance font-serif text-title @3xl:text-display">
                <a
                  href={lead.href}
                  className={cn(
                    cover,
                    'underline decoration-1 decoration-transparent underline-offset-[0.15em] transition-[text-decoration-color] group-hover/story:decoration-current',
                  )}
                >
                  {lead.title}
                </a>
              </h3>
              <p className="mt-4 max-w-2xl text-pretty text-lead text-muted-foreground">
                {lead.dek}
              </p>
              <div className="mt-4">{byline(lead)}</div>
            </article>
          )}

          {ranked.length > 0 && (
            <aside aria-labelledby={`${headingId}-popular`} className="@4xl:border-l @4xl:pl-10">
              <h3
                id={`${headingId}-popular`}
                className="border-foreground border-t-2 pt-3 font-semibold text-eyebrow uppercase"
              >
                {labels.mostRead}
              </h3>
              <ol className="mt-2 divide-y">
                {ranked.map((story, i) => (
                  <li key={story.slug} className="group/story relative flex gap-4 py-4">
                    <span
                      aria-hidden
                      className="w-8 shrink-0 font-bold font-serif text-4xl text-muted-foreground/40 tabular-nums leading-none transition-colors duration-(--duration-normal,200ms) group-hover/story:text-primary"
                    >
                      {i + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="text-caption text-muted-foreground">{story.category}</p>
                      <h4 className="mt-1 text-pretty font-medium font-serif text-lg leading-snug">
                        <a
                          href={story.href}
                          className={cn(cover, 'group-hover/story:underline underline-offset-4')}
                        >
                          {story.title}
                        </a>
                      </h4>
                      <p className="mt-1 text-caption text-muted-foreground tabular-nums">
                        {fill(labels.reads, { count: compact.format(story.reads ?? 0) })}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </aside>
          )}
        </div>

        {rest.length > 0 && (
          <ul className="mt-12 grid gap-y-10 border-t pt-8 @xl:grid-cols-2 @xl:gap-x-8 @4xl:grid-cols-4 @4xl:gap-x-0">
            {rest.map((story) => (
              <li
                key={story.slug}
                className="@4xl:border-l @4xl:px-6 @4xl:first:border-l-0 @4xl:first:pl-0 @4xl:last:pr-0"
              >
                <article className="group/story relative flex h-full flex-col">
                  {story.image && (
                    <div className="mb-4 overflow-hidden rounded-lg bg-muted">
                      <img
                        src={story.image.src}
                        alt={story.image.alt}
                        loading="lazy"
                        className="aspect-[3/2] w-full object-cover transition-transform duration-(--duration-slow,300ms) ease-out motion-safe:group-hover/story:scale-105"
                      />
                    </div>
                  )}
                  <p className="font-semibold text-eyebrow text-primary uppercase">
                    {story.category}
                  </p>
                  <h3 className="mt-2 text-balance font-semibold font-serif text-xl leading-snug">
                    <a
                      href={story.href}
                      className={cn(cover, 'group-hover/story:underline underline-offset-4')}
                    >
                      {story.title}
                    </a>
                  </h3>
                  <p className="mt-2 line-clamp-3 text-pretty text-muted-foreground text-sm">
                    {story.dek}
                  </p>
                  <div className="mt-auto pt-4">{byline(story)}</div>
                </article>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}

export { Blog02 }
