'use client'

import * as React from 'react'
import { HoverHighlight, HoverHighlightItem } from '@/components/ui/hover-highlight'
import { SearchField } from '@/components/ui/search-field'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { cn } from '@/lib/utils'

export interface ArchivePost {
  /** Unique, used as the key. */
  slug: string
  title: string
  href: string
  /** ISO day, like `2026-10-02`. Posts are grouped by its year. */
  date: string
  /** A short tag after the title, like `essay` or `note`. */
  category?: string
  /** Minutes, shown at the end of the row. */
  readingTime?: number
}

export interface Blog04Labels {
  search: string
  years: string
  /** `{count}` is replaced. Said when the search changes, and shown beside each year. */
  count: (count: number) => string
  empty: string
  /** `{minutes}` is replaced. */
  readingTime: string
}

export interface Blog04Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  title?: React.ReactNode
  /** The line under the title. `null` hides it. */
  description?: React.ReactNode | null
  /** In any order: they are sorted newest first and grouped by year. */
  posts?: ArchivePost[]
  /** Show a search field that filters the list by title and tag. Default true. */
  searchable?: boolean
  /** Locale for dates. Defaults to the browser's. */
  locale?: string
  labels?: Partial<Blog04Labels>
}

const defaultLabels: Blog04Labels = {
  search: 'Search posts',
  years: 'Years',
  count: (count: number) => `${count} ${count === 1 ? 'post' : 'posts'}`,
  empty: 'Nothing matches that search.',
  readingTime: '{minutes} min',
}

const defaultPosts: ArchivePost[] = [
  ['quiet-tools', 'In defence of quiet tools', '2026-10-02', 'essay', 8],
  ['notes-on-naming', 'Notes on naming things', '2026-08-19', 'note', 3],
  ['one-file', 'Everything in one file, on purpose', '2026-06-11', 'essay', 11],
  ['reading-list-spring', 'What I read this spring', '2026-04-27', 'list', 5],
  ['deleting-code', 'The joy of deleting code', '2026-02-03', 'note', 4],
  ['year-in-review-2025', 'A year of small releases', '2025-12-30', 'essay', 9],
  ['css-has', 'Five things :has() replaced', '2025-10-14', 'tutorial', 7],
  ['offline-first', 'Offline first, eventually', '2025-07-08', 'essay', 12],
  ['tiny-servers', 'Running a blog on a ten-euro server', '2025-03-21', 'tutorial', 6],
  ['keyboard', 'I built a keyboard and now I type slower', '2024-11-05', 'note', 3],
  ['writing-daily', 'Writing every day for a hundred days', '2024-06-30', 'essay', 10],
  ['hello', 'Hello again, world', '2024-01-01', 'note', 2],
].map(([slug, title, date, category, readingTime]) => ({
  slug: slug as string,
  title: title as string,
  href: `#${slug}`,
  date: date as string,
  category: category as string,
  readingTime: readingTime as number,
}))

const fill = (template: string, values: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ''))

const toDay = (iso: string) => {
  const [y = 1970, m = 1, d = 1] = iso.slice(0, 10).split('-').map(Number)
  return new Date(y, m - 1, d)
}

/** Lowercase without accents, so `cafe` finds `Café`. */
const fold = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()

/** Posts matching every word of the query, newest first, grouped by year, newest year first. */
export function groupByYear(posts: ArchivePost[], query = '') {
  const words = fold(query).split(/\s+/).filter(Boolean)
  const groups = new Map<string, ArchivePost[]>()
  const sorted = [...posts].sort((a, b) => b.date.localeCompare(a.date))
  for (const post of sorted) {
    const haystack = fold(`${post.title} ${post.category ?? ''}`)
    if (!words.every((w) => haystack.includes(w))) continue
    const year = post.date.slice(0, 4)
    groups.set(year, [...(groups.get(year) ?? []), post])
  }
  return [...groups].map(([year, items]) => ({ year, items }))
}

/**
 * A plain archive, the kind a personal site keeps: every post on one page, grouped under big
 * years that stay in view while their posts scroll by. Each row is a date, the title, a dotted
 * leader and the reading time, with one highlight sliding between rows as you point. A search
 * filters by title and tag (press `/` to jump to it), and links at the top jump to a year.
 */
function Blog04({
  title = 'Archive',
  description = 'Everything I have written here, newest first.',
  posts = defaultPosts,
  searchable = true,
  locale,
  labels: labelsProp,
  className,
  ...props
}: Blog04Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const headingId = React.useId()
  const reduced = useReducedMotion()
  const [query, setQuery] = React.useState('')
  const groups = React.useMemo(() => groupByYear(posts, query), [posts, query])
  const total = groups.reduce((sum, g) => sum + g.items.length, 0)
  const day = new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric' })

  const jump = (year: string) => {
    const heading = document.getElementById(`${headingId}-${year}`)
    heading?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' })
    heading?.focus({ preventScroll: true })
  }

  return (
    <section
      data-slot="block-blog-04"
      aria-labelledby={headingId}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-3xl px-6 py-16 @3xl:py-24">
        <h2 id={headingId} className="text-balance text-title">
          {title}
        </h2>
        {description != null && (
          <p className="mt-3 text-pretty text-muted-foreground">{description}</p>
        )}

        <div className="mt-8 flex flex-col gap-4 @xl:flex-row @xl:items-center @xl:justify-between">
          <nav aria-label={labels.years}>
            <ul className="-ml-2 flex flex-wrap gap-1">
              {groups.map((group) => (
                <li key={group.year}>
                  <a
                    href={`#${headingId}-${group.year}`}
                    onClick={(e) => {
                      e.preventDefault()
                      jump(group.year)
                    }}
                    className="relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))] inline-flex rounded-md px-2 py-1 font-mono text-muted-foreground text-sm tabular-nums outline-none transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
                  >
                    {group.year}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          {searchable && (
            <SearchField
              value={query}
              onValueChange={setQuery}
              shortcut="/"
              aria-label={labels.search}
              placeholder={`${labels.search}…`}
              className="@xl:w-64"
            />
          )}
        </div>

        {searchable && (
          <p aria-live="polite" className="sr-only">
            {query ? labels.count(total) : ''}
          </p>
        )}

        {groups.length === 0 ? (
          <p className="mt-12 border-t pt-12 text-center text-muted-foreground">{labels.empty}</p>
        ) : (
          <HoverHighlight highlightClassName="rounded-lg bg-muted/70" className="mt-10">
            {groups.map((group) => (
              <section
                key={group.year}
                aria-labelledby={`${headingId}-${group.year}`}
                className="grid border-t py-6 @xl:grid-cols-[7rem_minmax(0,1fr)] @xl:gap-6"
              >
                <div className="@xl:sticky @xl:top-6 @xl:self-start">
                  <h3
                    id={`${headingId}-${group.year}`}
                    tabIndex={-1}
                    className="scroll-mt-6 font-light font-mono text-4xl text-muted-foreground tabular-nums tracking-tight outline-none @xl:text-5xl"
                  >
                    {group.year}
                  </h3>
                  <p className="mt-1 text-caption text-muted-foreground">
                    {labels.count(group.items.length)}
                  </p>
                </div>
                <ul className="mt-3 @xl:mt-0">
                  {group.items.map((post) => (
                    <li key={post.slug}>
                      <HoverHighlightItem className="-mx-3 rounded-lg has-focus-visible:ring-[3px] has-focus-visible:ring-ring/50">
                        <a
                          href={post.href}
                          className="flex items-baseline gap-3 px-3 py-2.5 outline-none"
                        >
                          <time
                            dateTime={post.date}
                            className="w-14 shrink-0 text-muted-foreground text-sm tabular-nums"
                          >
                            {day.format(toDay(post.date))}
                          </time>
                          <span className="min-w-0 text-pretty font-medium">
                            {post.title}
                            {post.category && (
                              <span className="ml-2 font-normal text-muted-foreground text-xs">
                                {post.category}
                              </span>
                            )}
                          </span>
                          {post.readingTime != null && (
                            <>
                              <span
                                aria-hidden
                                className="hidden min-w-6 flex-1 translate-y-[-0.2em] border-muted-foreground/30 border-b border-dotted @md:block"
                              />
                              <span className="ml-auto shrink-0 text-muted-foreground text-sm tabular-nums @md:ml-0">
                                {fill(labels.readingTime, { minutes: post.readingTime })}
                              </span>
                            </>
                          )}
                        </a>
                      </HoverHighlightItem>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </HoverHighlight>
        )}
      </div>
    </section>
  )
}

export { Blog04 }
