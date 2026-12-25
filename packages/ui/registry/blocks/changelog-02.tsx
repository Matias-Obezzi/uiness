'use client'

import { ArrowUpRightIcon } from 'lucide-react'
import * as React from 'react'
import { Badge } from '@/components/ui/badge'
import { TracingBeam } from '@/components/ui/tracing-beam'
import { VideoPlayer } from '@/components/ui/video-player'
import { cn } from '@/lib/utils'

export interface ReleaseMedia {
  /** `video` plays in a player with controls. Default `image`. */
  type?: 'image' | 'video'
  src: string
  /** Describes the picture, or names the video for screen readers. */
  alt: string
  /** The still a video shows before it plays. */
  poster?: string
}

export interface TimelineRelease {
  /** Shown on the badge, like `2.4.0`. Also the key, so keep it unique. */
  version: string
  /** The release day, ISO, like `2026-09-28`. */
  date: string
  title: string
  summary?: React.ReactNode
  /** The highlights, one bullet each. */
  highlights?: React.ReactNode[]
  /** A screenshot or a short clip of what shipped. */
  media?: ReleaseMedia
  /** A link to the full notes. */
  href?: string
}

export interface Changelog02Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** An optional small line above the heading. Off unless you pass one. */
  eyebrow?: React.ReactNode | null
  title?: React.ReactNode
  /** The lead under the heading. `null` hides it. */
  description?: React.ReactNode | null
  /** Newest first. */
  releases?: TimelineRelease[]
  /** The badge on the newest release. `null` hides it. */
  latest?: React.ReactNode | null
  /** The link at the end of a release with `href`. */
  readMore?: React.ReactNode
  /** Locale for the dates. Defaults to the browser's. */
  locale?: string
}

const defaultReleases: TimelineRelease[] = [
  {
    version: '3.0.0',
    date: '2026-10-14',
    title: 'A new editor, built for speed',
    summary: 'The editor was rebuilt from the ground up. Big documents open instantly.',
    highlights: [
      'Documents with 50,000 blocks open in under a second.',
      'Slash commands now search every block type and template.',
      'Undo history survives a reload.',
    ],
    media: {
      type: 'video',
      src: '/video/text-video-background.webm',
      poster: '/img/gallery-1.png',
      alt: 'A tour of the new editor',
    },
    href: '#',
  },
  {
    version: '2.8.0',
    date: '2026-09-22',
    title: 'Boards you can share with anyone',
    summary: 'Send a read only link to people outside your workspace.',
    highlights: [
      'Links can expire after a day, a week or a month.',
      'Viewers see live updates without an account.',
    ],
    media: { src: '/img/gallery-2.png', alt: 'The share dialog with a public link turned on' },
    href: '#',
  },
  {
    version: '2.7.2',
    date: '2026-09-05',
    title: 'Quieter notifications',
    summary: 'Replies in a thread you muted no longer ping you.',
    highlights: [
      'Digest emails group a day of updates into one message.',
      'Mentions in edited comments notify only the people added.',
    ],
  },
  {
    version: '2.7.0',
    date: '2026-08-18',
    title: 'Timeline view',
    summary: 'See every task on a calendar, and drag to change its dates.',
    media: { src: '/img/gallery-3.png', alt: 'Tasks laid out as bars across three weeks' },
  },
]

/** `2026-09-28` read as a calendar day, not as midnight UTC, so it never slips a day. */
const toDay = (iso: string) => {
  const [y = 1970, m = 1, d = 1] = iso.slice(0, 10).split('-').map(Number)
  return new Date(y, m - 1, d)
}

/**
 * Releases on a vertical line that lights up as the reader scrolls, each with its version,
 * highlights and a screenshot or a clip. On a wide container the version and date ride in a
 * sticky column beside the release; narrow, they sit above it.
 */
function Changelog02({
  eyebrow,
  title = 'Every release, in order',
  description = 'What we shipped, with a look at each piece.',
  releases = defaultReleases,
  latest = 'Latest',
  readMore = 'Read the release notes',
  locale,
  className,
  ...props
}: Changelog02Props) {
  const headingId = React.useId()
  const dayFormat = React.useMemo(
    () => new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }),
    [locale],
  )

  return (
    <section
      data-slot="block-changelog-02"
      aria-labelledby={headingId}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-5xl px-6 py-16 @3xl:py-24">
        <div className="max-w-2xl">
          {eyebrow != null && <p className="mb-3 text-eyebrow text-primary uppercase">{eyebrow}</p>}
          <h2 id={headingId} className="text-balance text-title">
            {title}
          </h2>
          {description != null && (
            <p className="mt-4 text-pretty text-lead text-muted-foreground">{description}</p>
          )}
        </div>

        <TracingBeam className="mt-12 @3xl:mt-16">
          <ol className="flex flex-col gap-14 pt-8 @3xl:gap-20">
            {releases.map((release, index) => (
              <li key={release.version} className="relative">
                {/* A marker on the beam for each release, centred on the 2px line. */}
                <span
                  aria-hidden
                  className="absolute top-1.5 -left-[29px] size-3 rounded-full border-2 border-primary bg-background"
                />
                <article
                  aria-labelledby={`${headingId}-${index}`}
                  className="grid gap-4 @3xl:grid-cols-[9rem_minmax(0,1fr)] @3xl:gap-10"
                >
                  <div className="flex flex-wrap items-center gap-2 @3xl:sticky @3xl:top-24 @3xl:flex-col @3xl:items-start @3xl:self-start">
                    <Badge variant="outline" className="font-mono">
                      v{release.version}
                    </Badge>
                    {index === 0 && latest != null && <Badge>{latest}</Badge>}
                    <time dateTime={release.date} className="text-caption text-muted-foreground">
                      {dayFormat.format(toDay(release.date))}
                    </time>
                  </div>
                  <div className="min-w-0">
                    <h3 id={`${headingId}-${index}`} className="text-balance text-heading">
                      {release.title}
                    </h3>
                    {release.summary != null && (
                      <p className="mt-2 text-pretty text-muted-foreground">{release.summary}</p>
                    )}
                    {release.media && <Media media={release.media} />}
                    {release.highlights && release.highlights.length > 0 && (
                      <ul className="mt-5 flex flex-col gap-2 text-pretty text-sm">
                        {release.highlights.map((item, i) => (
                          // biome-ignore lint/suspicious/noArrayIndexKey: highlights are static nodes with no id
                          <li key={i} className="flex gap-3">
                            <span
                              aria-hidden
                              className="mt-2 size-1.5 shrink-0 rounded-full bg-primary"
                            />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                    {release.href && (
                      <a
                        href={release.href}
                        className="relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))] mt-5 inline-flex items-center gap-1 rounded-sm font-medium text-sm underline-offset-4 outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50"
                      >
                        {readMore}
                        <span className="sr-only"> v{release.version}</span>
                        <ArrowUpRightIcon aria-hidden className="size-3.5" />
                      </a>
                    )}
                  </div>
                </article>
              </li>
            ))}
          </ol>
        </TracingBeam>
      </div>
    </section>
  )
}

function Media({ media }: { media: ReleaseMedia }) {
  const frame = 'mt-5 overflow-hidden rounded-xl border shadow-sm'
  if (media.type === 'video') {
    return (
      <VideoPlayer
        src={media.src}
        poster={media.poster}
        aria-label={media.alt}
        preload="none"
        className={cn(frame, 'aspect-video')}
        videoClassName="size-full object-cover"
      />
    )
  }
  return (
    <div className={cn(frame, 'bg-muted')}>
      <img
        src={media.src}
        alt={media.alt}
        loading="lazy"
        decoding="async"
        className="aspect-video size-full object-cover"
      />
    </div>
  )
}

export { Changelog02 }
