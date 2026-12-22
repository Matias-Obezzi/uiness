'use client'

import { ArrowUpRightIcon, CheckIcon, HeartIcon, MapPinIcon, PlusIcon } from 'lucide-react'
import * as React from 'react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { NumberTicker } from '@/components/ui/number-ticker'
import { SegmentedControl, SegmentedControlItem } from '@/components/ui/segmented-control'
import { cn } from '@/lib/utils'

export interface ProfilePost {
  /** Unique, used as the key. */
  slug: string
  title: string
  excerpt?: string
  href: string
  /** ISO day, like `2026-10-02`. */
  date: string
  tag?: string
  /** Minutes, shown on the card. */
  readingTime?: number
  likes?: number
  /** With a picture the card shows it and slides the excerpt up over it on hover; without, the card is text. */
  image?: { src: string; alt: string }
}

export interface ProfileAuthor {
  name: string
  /** Shown after the name, like `@maya`. */
  handle?: string
  role?: string
  bio?: React.ReactNode
  image?: string
  location?: string
  followers?: number
  links?: { label: string; href: string }[]
}

export interface Blog05Labels {
  follow: string
  following: string
  posts: string
  followers: string
  likes: string
  sort: string
  latest: string
  popular: string
  /** `{minutes}` is replaced. */
  readingTime: string
  /** `{count}` is replaced. */
  likeCount: string
}

export interface Blog05Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  author?: ProfileAuthor
  posts?: ProfilePost[]
  /** Start as following. The button toggles it from there. */
  defaultFollowing?: boolean
  /** Called when the reader follows or unfollows. */
  onFollowChange?: (following: boolean) => void
  /** Locale for dates and numbers. Defaults to the browser's. */
  locale?: string
  labels?: Partial<Blog05Labels>
}

const defaultLabels: Blog05Labels = {
  follow: 'Follow',
  following: 'Following',
  posts: 'Posts',
  followers: 'Followers',
  likes: 'Likes',
  sort: 'Sort posts',
  latest: 'Latest',
  popular: 'Most liked',
  readingTime: '{minutes} min read',
  likeCount: '{count} likes',
}

const defaultAuthor: ProfileAuthor = {
  name: 'Ama Boateng',
  handle: '@ama',
  role: 'Writer and photographer',
  bio: 'I write about cities, the people who keep them running and the small things that make a street feel like home. Usually with a camera somewhere close.',
  location: 'Lisbon',
  followers: 12480,
  links: [
    { label: 'Website', href: '#website' },
    { label: 'Newsletter', href: '#newsletter' },
  ],
}

const defaultPosts: ProfilePost[] = [
  {
    slug: 'tram-28',
    title: 'A day on tram 28',
    excerpt: 'Eight hours, forty laps and one driver who knows every cat on the route.',
    href: '#tram-28',
    date: '2026-10-08',
    tag: 'Cities',
    readingTime: 9,
    likes: 1840,
    image: { src: '/img/gallery-1.png', alt: 'A yellow tram on a steep street' },
  },
  {
    slug: 'benches',
    title: 'Why the best cities are full of benches',
    excerpt:
      'A bench is an invitation to stay. Count them on a street and you can guess how it feels to walk it.',
    href: '#benches',
    date: '2026-09-29',
    tag: 'Essay',
    readingTime: 6,
    likes: 2630,
  },
  {
    slug: 'markets',
    title: 'Morning markets, photographed',
    excerpt: 'Twelve markets, twelve mornings, before the crowds.',
    href: '#markets',
    date: '2026-09-17',
    tag: 'Photo',
    readingTime: 4,
    likes: 3120,
    image: { src: '/img/gallery-3.png', alt: 'Fruit stalls under awnings' },
  },
  {
    slug: 'night-shift',
    title: 'The people who clean the city at night',
    href: '#night-shift',
    date: '2026-09-02',
    tag: 'Cities',
    readingTime: 11,
    likes: 960,
    image: { src: '/img/gallery-4.png', alt: 'A street sweeper under streetlights' },
  },
  {
    slug: 'notebook',
    title: 'What is in my notebook',
    excerpt: 'Addresses, overheard lines and a list of doors I want to photograph.',
    href: '#notebook',
    date: '2026-08-21',
    tag: 'Note',
    readingTime: 3,
    likes: 540,
  },
  {
    slug: 'rooftops',
    title: 'Rooftops after rain',
    excerpt: 'The best light in the city lasts eleven minutes.',
    href: '#rooftops',
    date: '2026-08-05',
    tag: 'Photo',
    readingTime: 2,
    likes: 2210,
    image: { src: '/img/gallery-5.png', alt: 'Wet rooftops at sunset' },
  },
  {
    slug: 'corner-shop',
    title: 'Forty years behind the counter of a corner shop',
    excerpt: 'Senhor Lopes has sold milk, stamps and advice to three generations of the street.',
    href: '#corner-shop',
    date: '2026-07-19',
    tag: 'Profile',
    readingTime: 8,
    likes: 1490,
    image: { src: '/img/gallery-2.png', alt: 'An old shopkeeper smiling behind a counter' },
  },
]

/** Text cards take a soft tint from the chart colours, so the wall does not read as one grey. */
const tints = ['bg-chart-1/10', 'bg-chart-2/10', 'bg-chart-3/10', 'bg-chart-4/10', 'bg-chart-5/10']

const fill = (template: string, values: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ''))

const toDay = (iso: string) => {
  const [y = 1970, m = 1, d = 1] = iso.slice(0, 10).split('-').map(Number)
  return new Date(y, m - 1, d)
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((part) => part.charAt(0))
    .slice(0, 2)
    .join('')
    .toUpperCase()

/**
 * An author's page: a banner, their picture, name and bio, a follow button and counts that tick
 * up as they come into view, then their posts as a masonry wall that can be sorted by date or
 * by likes. Cards with a picture slide their excerpt up over it on hover or focus; cards without
 * one are set as big type on a tint. One column when narrow, up to three when wide.
 */
function Blog05({
  author = defaultAuthor,
  posts = defaultPosts,
  defaultFollowing = false,
  onFollowChange,
  locale,
  labels: labelsProp,
  className,
  ...props
}: Blog05Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const headingId = React.useId()
  const [following, setFollowing] = React.useState(defaultFollowing)
  const [sort, setSort] = React.useState<'latest' | 'popular'>('latest')
  const compact = new Intl.NumberFormat(locale, { notation: 'compact' })
  const date = new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric', year: 'numeric' })

  const sorted = [...posts].sort((a, b) =>
    sort === 'popular' ? (b.likes ?? 0) - (a.likes ?? 0) : b.date.localeCompare(a.date),
  )
  // `followers` already counts the reader when they start out following.
  const followers = (author.followers ?? 0) + Number(following) - Number(defaultFollowing)
  const stats = [
    { label: labels.posts, value: posts.length },
    { label: labels.followers, value: followers },
    { label: labels.likes, value: posts.reduce((sum, p) => sum + (p.likes ?? 0), 0) },
  ]

  const toggle = () => {
    setFollowing(!following)
    onFollowChange?.(!following)
  }

  return (
    <section
      data-slot="block-blog-05"
      aria-labelledby={headingId}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-6xl px-6 py-12 @3xl:py-16">
        <header>
          <div aria-hidden className="relative h-32 overflow-hidden rounded-3xl bg-muted @3xl:h-48">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_30%,var(--chart-1),transparent_55%),radial-gradient(circle_at_80%_20%,var(--chart-2),transparent_50%),radial-gradient(circle_at_60%_90%,var(--chart-4),transparent_55%)] opacity-60" />
          </div>
          <div className="-mt-12 flex flex-col gap-6 px-2 @3xl:-mt-14 @3xl:flex-row @3xl:items-end @3xl:justify-between @3xl:px-6">
            <div className="flex flex-col gap-4 @xl:flex-row @xl:items-start">
              <Avatar className="size-24 shadow-lg ring-4 ring-background @3xl:size-28">
                {author.image && <AvatarImage src={author.image} alt="" />}
                <AvatarFallback className="text-2xl">{initials(author.name)}</AvatarFallback>
              </Avatar>
              <div className="min-w-0 @xl:pt-14 @3xl:pt-16">
                <h2 id={headingId} className="text-balance text-title">
                  {author.name}
                </h2>
                <p className="mt-1 text-muted-foreground">
                  {[author.handle, author.role].filter(Boolean).join(' · ')}
                </p>
              </div>
            </div>
            <Button
              variant={following ? 'outline' : 'default'}
              aria-pressed={following}
              onClick={toggle}
              className="self-start @3xl:self-end"
            >
              {following ? <CheckIcon aria-hidden /> : <PlusIcon aria-hidden />}
              {following ? labels.following : labels.follow}
            </Button>
          </div>

          <div className="mt-8 grid gap-8 px-2 @3xl:grid-cols-[minmax(0,1fr)_auto] @3xl:px-6">
            <div>
              {author.bio && (
                <p className="max-w-2xl text-pretty text-lead text-muted-foreground">
                  {author.bio}
                </p>
              )}
              <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
                {author.location && (
                  <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                    <MapPinIcon aria-hidden className="size-4" />
                    {author.location}
                  </span>
                )}
                {author.links?.map((link) => (
                  <a
                    key={link.href}
                    href={link.href}
                    className="relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))] inline-flex items-center gap-1 rounded-sm font-medium underline-offset-4 outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50"
                  >
                    {link.label}
                    <ArrowUpRightIcon aria-hidden className="size-3.5" />
                  </a>
                ))}
              </div>
            </div>
            <dl className="flex gap-8 @3xl:gap-10">
              {stats.map((stat) => (
                <div key={stat.label} className="flex flex-col-reverse">
                  <dt className="text-caption text-muted-foreground">{stat.label}</dt>
                  <dd className="font-semibold text-2xl tabular-nums tracking-tight">
                    <NumberTicker
                      value={stat.value}
                      locale={locale}
                      format={{ notation: 'compact', maximumFractionDigits: 1 }}
                    />
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </header>

        <div className="mt-12 flex items-center justify-between gap-4 border-t pt-8">
          <h3 className="font-semibold text-lg">{labels.posts}</h3>
          <SegmentedControl
            aria-label={labels.sort}
            value={sort}
            onValueChange={(value) => setSort(value as 'latest' | 'popular')}
            size="sm"
          >
            <SegmentedControlItem value="latest">{labels.latest}</SegmentedControlItem>
            <SegmentedControlItem value="popular">{labels.popular}</SegmentedControlItem>
          </SegmentedControl>
        </div>

        <ul key={sort} className="mt-6 columns-1 gap-5 @xl:columns-2 @4xl:columns-3">
          {sorted.map((post, i) => (
            <li
              key={post.slug}
              className="mb-5 break-inside-avoid fill-mode-backwards duration-(--duration-slow,300ms) animate-in fade-in-0 slide-in-from-bottom-3 motion-reduce:animate-none"
              style={{ animationDelay: `${i * 40}ms` }}
            >
              <article
                className={cn(
                  'group/post relative overflow-hidden rounded-2xl border transition-shadow duration-(--duration-normal,200ms) hover:shadow-lg has-focus-visible:ring-[3px] has-focus-visible:ring-ring/50',
                  !post.image && tints[i % tints.length],
                )}
              >
                {post.image ? (
                  <div className="relative overflow-hidden">
                    <img
                      src={post.image.src}
                      alt={post.image.alt}
                      loading="lazy"
                      className={cn(
                        'w-full object-cover transition-transform duration-(--duration-slow,300ms) ease-out motion-safe:group-hover/post:scale-105 motion-safe:group-focus-within/post:scale-105',
                        i % 3 === 0 ? 'aspect-[3/4]' : 'aspect-[4/3]',
                      )}
                    />
                    {post.excerpt && (
                      // The excerpt is in the text below for everyone; this copy only shows it over the picture.
                      <div
                        aria-hidden
                        className="absolute inset-x-0 bottom-0 translate-y-full bg-linear-to-t from-black/80 to-transparent p-5 pt-12 text-pretty text-sm text-white opacity-0 transition-[translate,opacity] duration-(--duration-slow,300ms) ease-out group-hover/post:translate-y-0 group-hover/post:opacity-100 group-focus-within/post:translate-y-0 group-focus-within/post:opacity-100 motion-reduce:translate-y-0 motion-reduce:transition-opacity pointer-coarse:hidden"
                      >
                        {post.excerpt}
                      </div>
                    )}
                  </div>
                ) : null}
                <div className="p-5">
                  {post.tag && (
                    <p className="font-semibold text-eyebrow text-muted-foreground uppercase">
                      {post.tag}
                    </p>
                  )}
                  <h4
                    className={cn(
                      'mt-2 text-balance',
                      post.image
                        ? 'font-semibold text-lg leading-snug'
                        : 'font-serif text-2xl leading-tight',
                    )}
                  >
                    <a
                      href={post.href}
                      className="outline-none after:absolute after:inset-0 group-hover/post:underline underline-offset-4"
                    >
                      {post.title}
                    </a>
                  </h4>
                  {post.excerpt && (
                    <p
                      className={cn(
                        'mt-2 text-pretty text-muted-foreground text-sm',
                        // Shown over the picture on hover where a pointer can hover; kept for touch and screen readers.
                        post.image && 'sr-only pointer-coarse:not-sr-only pointer-coarse:block',
                      )}
                    >
                      {post.excerpt}
                    </p>
                  )}
                  <div className="mt-4 flex items-center justify-between gap-3 text-caption text-muted-foreground">
                    <span>
                      <time dateTime={post.date}>{date.format(toDay(post.date))}</time>
                      {post.readingTime != null &&
                        ` · ${fill(labels.readingTime, { minutes: post.readingTime })}`}
                    </span>
                    {post.likes != null && (
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <HeartIcon aria-hidden className="size-3.5" />
                        <span aria-hidden>{compact.format(post.likes)}</span>
                        <span className="sr-only">
                          {fill(labels.likeCount, { count: post.likes })}
                        </span>
                      </span>
                    )}
                  </div>
                </div>
              </article>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

export { Blog05 }
