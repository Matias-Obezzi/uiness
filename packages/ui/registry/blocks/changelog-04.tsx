'use client'

import { ArrowUpRightIcon, CheckIcon } from 'lucide-react'
import * as React from 'react'
import { NumberTicker } from '@/components/ui/number-ticker'
import { SegmentedControl, SegmentedControlItem } from '@/components/ui/segmented-control'
import { SpotlightCard } from '@/components/ui/spotlight'
import { cn } from '@/lib/utils'

export interface ReleaseCard {
  /** Semver, like `3.1.0`. Also the key, so keep it unique. */
  version: string
  /** The release day, ISO, like `2026-09-28`. */
  date: string
  /** A name for the release, shown big under the number. */
  title: string
  highlights?: React.ReactNode[]
  href?: string
}

export type ReleaseBump = 'major' | 'minor' | 'patch'

export interface Changelog04Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** The small line above the heading. `null` hides it. */
  eyebrow?: React.ReactNode | null
  title?: React.ReactNode
  /** The lead under the heading. `null` hides it. */
  description?: React.ReactNode | null
  /** Newest first. Each one's bump is read against the release after it. */
  releases?: ReleaseCard[]
  /** Numbers that count up above the grid. `null` hides the row. */
  stats?: { value: number; label: React.ReactNode }[] | null
  /** Names of the filter segments and of each card's kind. */
  bumps?: Record<ReleaseBump | 'all', string>
  /** Accessible name of the filter. */
  filterLabel?: string
  /** Shown when no release is of the chosen kind. */
  empty?: React.ReactNode
  /** The link on a card with `href`. */
  readMore?: React.ReactNode
  /** Locale for the dates and numbers. Defaults to the browser's. */
  locale?: string
}

const defaultReleases: ReleaseCard[] = [
  {
    version: '4.0.0',
    date: '2026-11-03',
    title: 'Workspaces, rebuilt',
    highlights: [
      'One sidebar for every team you are in.',
      'Permissions you can read in a sentence.',
      'Moves between workspaces keep history and comments.',
    ],
    href: '#',
  },
  {
    version: '3.9.0',
    date: '2026-10-06',
    title: 'Forms',
    highlights: ['Collect answers straight into a table.', 'Logic that skips questions.'],
    href: '#',
  },
  {
    version: '3.8.2',
    date: '2026-09-25',
    title: 'Polish',
    highlights: ['Faster cold start on mobile.', 'Fixes for pasted tables.'],
  },
  {
    version: '3.8.0',
    date: '2026-09-09',
    title: 'Automations',
    highlights: ['Rules with conditions.', 'A week of dry runs before you switch one on.'],
    href: '#',
  },
  {
    version: '3.7.1',
    date: '2026-08-28',
    title: 'Fixes',
    highlights: ['Date ranges across a clock change keep their length.'],
  },
]

const defaultStats = [
  { value: 38, label: 'releases this year' },
  { value: 214, label: 'improvements shipped' },
  { value: 9, label: 'days between releases' },
]

const defaultBumps = { all: 'All', major: 'Major', minor: 'Minor', patch: 'Patch' }

const parse = (version: string) => version.split(/[.+-]/).slice(0, 3).map(Number)

/** How far a release moved from the one before it. The oldest one counts by its own digits. */
const bumpOf = (version: string, previous?: string): ReleaseBump => {
  const [major = 0, minor = 0, patch = 0] = parse(version)
  if (!previous) return patch ? 'patch' : minor ? 'minor' : 'major'
  const [pMajor, pMinor] = parse(previous)
  if (major !== pMajor) return 'major'
  return minor !== pMinor ? 'minor' : 'patch'
}

/** `2026-09-28` read as a calendar day, not as midnight UTC, so it never slips a day. */
const toDay = (iso: string) => {
  const [y = 1970, m = 1, d = 1] = iso.slice(0, 10).split('-').map(Number)
  return new Date(y, m - 1, d)
}

/**
 * Releases as a grid of cards, each led by its version set huge: the major digit big, the rest
 * small. Majors take two columns and a gradient, so the big moments stand out. Cards light up
 * around the pointer, a switch narrows the grid to majors, minors or patches, and a row of
 * numbers counts up above it.
 */
function Changelog04({
  eyebrow = 'Releases',
  title = 'Shipped, one version at a time',
  description = 'Big launches and small fixes, side by side.',
  releases = defaultReleases,
  stats = defaultStats,
  bumps = defaultBumps,
  filterLabel = 'Filter releases',
  empty = 'No releases of this kind yet.',
  readMore = 'Notes',
  locale,
  className,
  ...props
}: Changelog04Props) {
  const headingId = React.useId()
  const [filter, setFilter] = React.useState<ReleaseBump | 'all'>('all')
  const dayFormat = React.useMemo(
    () => new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric', year: 'numeric' }),
    [locale],
  )
  const cards = releases
    .map((release, i) => ({ release, bump: bumpOf(release.version, releases[i + 1]?.version) }))
    .filter((card) => filter === 'all' || card.bump === filter)

  return (
    <section
      data-slot="block-changelog-04"
      aria-labelledby={headingId}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-6xl px-6 py-16 @3xl:py-24">
        <div className="flex flex-col gap-8 @3xl:flex-row @3xl:items-end @3xl:justify-between">
          <div className="max-w-2xl">
            {eyebrow != null && (
              <p className="mb-3 text-eyebrow text-primary uppercase">{eyebrow}</p>
            )}
            <h2 id={headingId} className="text-balance text-title">
              {title}
            </h2>
            {description != null && (
              <p className="mt-4 text-pretty text-lead text-muted-foreground">{description}</p>
            )}
          </div>
          <SegmentedControl
            aria-label={filterLabel}
            value={filter}
            onValueChange={(value) => setFilter(value as ReleaseBump | 'all')}
            className="shrink-0"
          >
            {(['all', 'major', 'minor', 'patch'] as const).map((value) => (
              <SegmentedControlItem key={value} value={value}>
                {bumps[value]}
              </SegmentedControlItem>
            ))}
          </SegmentedControl>
        </div>

        {stats && stats.length > 0 && (
          <dl className="mt-10 grid grid-cols-2 gap-6 border-y py-6 @2xl:grid-cols-3">
            {stats.map((stat, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: stats are static and labels may be nodes
              <div key={i} className="flex flex-col-reverse gap-1">
                <dt className="text-muted-foreground text-sm">{stat.label}</dt>
                <dd className="font-semibold text-4xl tracking-tight">
                  <NumberTicker value={stat.value} locale={locale} />
                </dd>
              </div>
            ))}
          </dl>
        )}

        <div aria-live="polite" className="mt-10">
          {cards.length === 0 && (
            <p className="rounded-2xl border border-dashed px-6 py-12 text-center text-muted-foreground">
              {empty}
            </p>
          )}
          <ol className="grid gap-4 empty:hidden @xl:grid-cols-2 @4xl:grid-cols-3">
            {cards.map(({ release, bump }) => {
              const [major, ...rest] = release.version.split('.')
              const isMajor = bump === 'major'
              return (
                <li
                  key={`${filter}:${release.version}`}
                  className={cn(
                    'flex duration-(--duration-slow,300ms) animate-in fade-in-0 zoom-in-95 motion-reduce:animate-none',
                    isMajor && '@xl:col-span-2',
                  )}
                >
                  <SpotlightCard className="w-full rounded-2xl">
                    <article
                      className={cn(
                        'relative flex h-full flex-col overflow-hidden rounded-[inherit] p-6',
                        isMajor &&
                          'bg-[radial-gradient(120%_80%_at_100%_0%,color-mix(in_oklab,var(--primary)_14%,transparent),transparent)]',
                      )}
                    >
                      <div className="flex items-center justify-between gap-3 text-caption">
                        <span
                          className={cn(
                            'rounded-full border px-2 py-0.5 font-medium',
                            isMajor && 'border-primary/40 text-primary',
                          )}
                        >
                          {bumps[bump]}
                        </span>
                        <time dateTime={release.date} className="text-muted-foreground">
                          {dayFormat.format(toDay(release.date))}
                        </time>
                      </div>
                      <p
                        aria-hidden
                        className="mt-6 flex items-baseline font-semibold font-mono leading-none tracking-tighter"
                      >
                        <span
                          className={cn(
                            'text-[clamp(4.5rem,18cqw,8rem)]',
                            isMajor
                              ? 'bg-gradient-to-br from-foreground to-primary bg-clip-text text-transparent'
                              : 'text-foreground',
                          )}
                        >
                          {major}
                        </span>
                        {rest.length > 0 && (
                          <span className="text-3xl text-muted-foreground">.{rest.join('.')}</span>
                        )}
                      </p>
                      <h3 className="mt-4 text-balance text-subheading">
                        <span className="sr-only">v{release.version}: </span>
                        {release.title}
                      </h3>
                      {release.highlights && release.highlights.length > 0 && (
                        <ul
                          className={cn(
                            'mt-4 flex flex-col gap-2 text-pretty text-muted-foreground text-sm',
                            isMajor && '@3xl:grid @3xl:grid-cols-2 @3xl:gap-x-6',
                          )}
                        >
                          {release.highlights.map((item, i) => (
                            // biome-ignore lint/suspicious/noArrayIndexKey: highlights are static nodes with no id
                            <li key={i} className="flex gap-2">
                              <CheckIcon
                                aria-hidden
                                className="mt-0.5 size-4 shrink-0 text-primary"
                              />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                      {release.href && (
                        <a
                          href={release.href}
                          className="relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))] mt-auto inline-flex w-fit items-center gap-1 self-start rounded-sm pt-6 font-medium text-sm underline-offset-4 outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50"
                        >
                          {readMore}
                          <span className="sr-only"> v{release.version}</span>
                          <ArrowUpRightIcon aria-hidden className="size-3.5" />
                        </a>
                      )}
                    </article>
                  </SpotlightCard>
                </li>
              )
            })}
          </ol>
        </div>
      </div>
    </section>
  )
}

export { Changelog04 }
