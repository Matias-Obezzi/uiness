'use client'

import { ArrowLeftIcon, ArrowRightIcon, SearchIcon } from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

export interface NotFoundRoute {
  label: string
  href: string
}

export interface NotFound03Labels {
  youAsked: string
  didYouMean: string
  noMatch: string
  search: string
  searchPlaceholder: string
  submit: string
  closest: string
  results: (count: number) => string
}

export interface NotFound03Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** The address that was not found. Defaults to the current path. */
  path?: string
  /** Every page worth suggesting. The closest ones to `path`, or to what is typed, come first. */
  routes?: NotFoundRoute[]
  title?: React.ReactNode
  /** Where search goes: the query is sent as `q`. `null` hides the search. */
  searchAction?: string | null
  /** Called with the query instead of navigating, for a search in the page. */
  onSearch?: (query: string) => void
  home?: { label: string; href: string } | null
  labels?: Partial<NotFound03Labels>
}

const defaultLabels: NotFound03Labels = {
  youAsked: 'You asked for',
  didYouMean: 'Did you mean',
  noMatch: 'Nothing close to that address. These might help.',
  search: 'Search pages',
  searchPlaceholder: 'Type a page name',
  submit: 'Search',
  closest: 'Closest pages',
  results: (count: number) => (count === 1 ? '1 page matches' : `${count} pages match`),
}

const defaultRoutes: NotFoundRoute[] = [
  { label: 'Home', href: '/' },
  { label: 'Pricing', href: '/pricing' },
  { label: 'Documentation', href: '/docs' },
  { label: 'Installation', href: '/docs/installation' },
  { label: 'Changelog', href: '/changelog' },
  { label: 'Blog', href: '/blog' },
  { label: 'Careers', href: '/careers' },
  { label: 'Support', href: '/support' },
]

const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()

/** Edits needed to turn `a` into `b`, one row at a time. */
function distance(a: string, b: string) {
  let row = Array.from({ length: b.length + 1 }, (_, j) => j)
  for (let i = 1; i <= a.length; i++) {
    const next = [i]
    for (let j = 1; j <= b.length; j++) {
      const swap = (row[j - 1] ?? 0) + (a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1)
      next.push(Math.min((row[j] ?? 0) + 1, (next[j - 1] ?? 0) + 1, swap))
    }
    row = next
  }
  return row[b.length] ?? 0
}

const similarity = (a: string, b: string) => 1 - distance(a, b) / Math.max(a.length, b.length, 1)

/**
 * How close a route is to `query`, 0 to 1. Whole strings count fully, single words a little
 * less, so `/docs/instalation` finds Installation and `/old-pricing-page` still finds Pricing.
 */
function score(query: string, route: NotFoundRoute) {
  const q = norm(query)
  if (!q) return 0
  const words = q.split(' ').filter((w) => w.length > 2)
  let best = 0
  for (const text of [route.href, route.label]) {
    const t = norm(text)
    if (!t) continue
    if (t.startsWith(q)) best = Math.max(best, 0.9 + (0.1 * q.length) / t.length)
    best = Math.max(best, similarity(q, t))
    for (const w of words) {
      for (const part of t.split(' ')) {
        const s = part.startsWith(w) || w.startsWith(part) ? 0.8 : similarity(w, part)
        best = Math.max(best, s * 0.85)
      }
    }
  }
  return best
}

/** Routes ordered by how close they are to `query`, with their scores. */
function rankRoutes(query: string, routes: NotFoundRoute[]) {
  return routes
    .map((route) => ({ route, score: score(query, route) }))
    .sort((a, b) => b.score - a.score)
}

/** `to` split into runs, marking the characters `from` was missing (by longest common subsequence). */
function diff(from: string, to: string) {
  const n = from.length
  const m = to.length
  // Flat table: the common subsequence length of from[i..] and to[j..] sits at i * (m + 1) + j.
  const lcs = new Array<number>((n + 1) * (m + 1)).fill(0)
  const at = (i: number, j: number) => lcs[i * (m + 1) + j] ?? 0
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      lcs[i * (m + 1) + j] =
        from.charAt(i) === to.charAt(j)
          ? at(i + 1, j + 1) + 1
          : Math.max(at(i + 1, j), at(i, j + 1))
    }
  }
  const runs: { text: string; added: boolean }[] = []
  const push = (char: string, added: boolean) => {
    const last = runs[runs.length - 1]
    if (last?.added === added) last.text += char
    else runs.push({ text: char, added })
  }
  let i = 0
  let j = 0
  while (j < m) {
    if (i < n && from.charAt(i) === to.charAt(j)) {
      push(to.charAt(j), false)
      i++
      j++
    } else if (i < n && at(i + 1, j) >= at(i, j + 1)) i++
    else push(to.charAt(j++), true)
  }
  return runs
}

const noSubscribe = () => () => {}

/**
 * A 404 that guesses: it compares the address against the pages that exist, puts the closest
 * one up front with the missing letters marked, and ranks the rest. Typing re-ranks the list as
 * you go; pressing Enter runs a full search, a plain `GET` form that works without script.
 */
function NotFound03({
  path: pathProp,
  routes = defaultRoutes,
  title = 'That page is not here',
  searchAction = '/search',
  onSearch,
  home = { label: 'Back to home', href: '/' },
  labels: labelsProp,
  className,
  ...props
}: NotFound03Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const location = React.useSyncExternalStore(
    noSubscribe,
    () => window.location.pathname,
    () => '',
  )
  const path = pathProp ?? location
  const [query, setQuery] = React.useState('')

  const guess = rankRoutes(path, routes)[0]
  const match = guess && guess.score >= 0.6 ? guess.route : null
  const ranked = query.trim()
    ? rankRoutes(query, routes).filter((r) => r.score >= 0.4)
    : rankRoutes(path, routes).slice(0, 5)

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    if (!onSearch) return
    e.preventDefault()
    onSearch(query.trim())
  }

  return (
    <section
      data-slot="block-not-found-03"
      aria-labelledby={`${id}-title`}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto grid max-w-5xl gap-12 px-6 py-16 @3xl:grid-cols-[1.1fr_1fr] @3xl:gap-16 @3xl:py-24">
        <div className="flex flex-col items-start">
          <p className="font-mono text-muted-foreground text-sm">404</p>
          <h1 id={`${id}-title`} className="mt-2 text-balance text-title">
            <span className="sr-only">404. </span>
            {title}
          </h1>

          {path && (
            <p className="mt-8 text-muted-foreground text-sm">
              {labels.youAsked}{' '}
              <code className="break-all rounded bg-muted px-1.5 py-0.5 font-mono text-foreground line-through decoration-destructive/70">
                {path}
              </code>
            </p>
          )}

          {match ? (
            <div className="mt-6">
              <p className="text-lead text-muted-foreground">{labels.didYouMean}</p>
              <a
                href={match.href}
                className="group mt-1 block max-w-full rounded-md outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                <span className="block font-mono text-[clamp(1.5rem,5cqi,2.5rem)] leading-tight tracking-tight [overflow-wrap:anywhere]">
                  {diff(path, match.href).map((run, i) =>
                    run.added ? (
                      <span
                        // biome-ignore lint/suspicious/noArrayIndexKey: runs never reorder
                        key={i}
                        className="text-primary underline decoration-2 underline-offset-4"
                      >
                        {run.text}
                      </span>
                    ) : (
                      // biome-ignore lint/suspicious/noArrayIndexKey: runs never reorder
                      <span key={i}>{run.text}</span>
                    ),
                  )}
                </span>
                <span className="mt-2 flex items-center gap-2 text-muted-foreground group-hover:text-foreground">
                  {match.label}
                  <ArrowRightIcon
                    aria-hidden="true"
                    className="size-4 transition-transform group-hover:translate-x-1 motion-reduce:transition-none"
                  />
                </span>
              </a>
            </div>
          ) : (
            path && <p className="mt-6 text-lead text-muted-foreground">{labels.noMatch}</p>
          )}

          {home && (
            <Button asChild variant="ghost" className="mt-10 -ml-3">
              <a href={home.href}>
                <ArrowLeftIcon />
                {home.label}
              </a>
            </Button>
          )}
        </div>

        <div className="flex flex-col">
          {searchAction !== null && (
            <search>
              <form action={searchAction} method="get" onSubmit={submit} className="flex gap-2">
                <label htmlFor={`${id}-q`} className="sr-only">
                  {labels.search}
                </label>
                <div className="relative flex-1">
                  <SearchIcon
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                  />
                  <Input
                    id={`${id}-q`}
                    name="q"
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={labels.searchPlaceholder}
                    aria-describedby={`${id}-count`}
                    className="pl-9"
                  />
                </div>
                <Button type="submit">{labels.submit}</Button>
              </form>
            </search>
          )}

          <nav aria-labelledby={`${id}-closest`} className="mt-6">
            <div className="mb-2 flex items-baseline justify-between gap-4">
              <h2 id={`${id}-closest`} className="text-eyebrow text-muted-foreground uppercase">
                {labels.closest}
              </h2>
              <p id={`${id}-count`} aria-live="polite" className="text-muted-foreground text-xs">
                {query.trim() ? labels.results(ranked.length) : ''}
              </p>
            </div>
            {ranked.length > 0 && (
              <ul className="divide-y rounded-xl border bg-card">
                {ranked.map(({ route, score }) => (
                  <li key={route.href}>
                    <a
                      href={route.href}
                      className="group flex items-center gap-4 px-4 py-3 outline-none transition-colors hover:bg-accent focus-visible:bg-accent motion-reduce:transition-none"
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block font-medium">{route.label}</span>
                        <span className="block truncate font-mono text-muted-foreground text-xs">
                          {route.href}
                        </span>
                      </span>
                      {/* How close it is, for the eye; the order already says it. */}
                      <span
                        aria-hidden="true"
                        className="h-1 w-12 shrink-0 overflow-hidden rounded-full bg-muted"
                      >
                        <span
                          className="block h-full rounded-full bg-primary"
                          style={{ width: `${Math.round(score * 100)}%` }}
                        />
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </nav>
        </div>
      </div>
    </section>
  )
}

export { NotFound03 }
