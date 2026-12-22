'use client'

import { ImageIcon, NewspaperIcon, SearchIcon } from 'lucide-react'
import * as React from 'react'
import { Paginator } from '@/components/ui/pagination'
import { SearchField } from '@/components/ui/search-field'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { cn } from '@/lib/utils'

export interface WebResult {
  id: string
  title: string
  url: string
  snippet: string
  /** When it was published, already formatted. Results with a date show under News. */
  date?: string
  /** A picture. Results with one show under Images. */
  image?: string
  /** Links into the site, shown under the result. */
  sitelinks?: { title: string; href: string }[]
}

export interface Search01Labels {
  placeholder: string
  suggestions: string
  all: string
  images: string
  news: string
  /** The count above the results. */
  about: (count: number) => string
  didYouMean: string
  related: string
  noResults: (query: string) => string
  noResultsHint: string
}

export interface Search01Props extends Omit<React.ComponentProps<'section'>, 'results'> {
  /** The search the page opens on. */
  defaultQuery?: string
  results?: WebResult[]
  /** Searches offered under the field as the visitor types. */
  suggestions?: string[]
  /** Searches offered at the bottom of the results. */
  related?: string[]
  /** Misspelled words and their fix. A query with one of them gets a "Did you mean". */
  corrections?: Record<string, string>
  /** Results on each page. Default 4. */
  pageSize?: number
  /** Called with every search the visitor runs, to fetch its results. */
  onSearch?: (query: string) => void
  labels?: Partial<Search01Labels>
}

const defaultLabels: Search01Labels = {
  placeholder: 'Search the web',
  suggestions: 'Suggestions',
  all: 'All',
  images: 'Images',
  news: 'News',
  about: (count) => `About ${count} ${count === 1 ? 'result' : 'results'}`,
  didYouMean: 'Did you mean:',
  related: 'Related searches',
  noResults: (query) => `No results for “${query}”`,
  noResultsHint: 'Check the spelling or try fewer words.',
}

const defaultResults: WebResult[] = [
  {
    id: 'guide',
    title: 'The best trail shoes of the year, tested on 400 miles of dirt',
    url: 'https://www.trailmag.com/gear/best-trail-shoes',
    snippet:
      'We ran mud, scree and wet roots in 32 pairs of trail shoes. Here are the ones with the grip, cushioning and fit worth paying for.',
    sitelinks: [
      { title: 'Best for mud', href: 'https://www.trailmag.com/gear/best-trail-shoes#mud' },
      { title: 'Best for ultras', href: 'https://www.trailmag.com/gear/best-trail-shoes#ultra' },
      { title: 'Budget picks', href: 'https://www.trailmag.com/gear/best-trail-shoes#budget' },
      { title: 'How we test', href: 'https://www.trailmag.com/how-we-test' },
    ],
  },
  {
    id: 'fit',
    title: 'How trail shoes should fit: a sizing guide',
    url: 'https://www.runnersworld.example/fit/trail-shoe-sizing',
    snippet:
      'Leave a thumb’s width at the toe, lock the heel and size up half a number for long downhill runs in your trail shoes.',
    image: '/img/gallery-2.png',
  },
  {
    id: 'drop',
    title: 'Heel drop explained: zero, low or high for trail running',
    url: 'https://www.biomech.example/articles/heel-drop',
    snippet:
      'Drop changes where you land. Low drop shoes suit a midfoot stride on technical trail; high drop eases the calves on long climbs.',
  },
  {
    id: 'launch',
    title: 'Peak Runner 5 launches with a softer foam and a deeper lug',
    url: 'https://www.gearwire.example/news/peak-runner-5',
    snippet:
      'The fifth Peak Runner trail shoe drops 30 grams and adds 5 mm lugs for loose ground. It ships in March.',
    date: '2 days ago',
    image: '/img/gallery-1.png',
  },
  {
    id: 'waterproof',
    title: 'Waterproof or not? What we learned running wet trail all winter',
    url: 'https://www.trailmag.com/gear/waterproof-shoes',
    snippet:
      'Membranes keep puddles out but keep sweat in. For most trail runners, fast-draining shoes and wool socks win.',
    date: '1 week ago',
    image: '/img/gallery-3.png',
  },
  {
    id: 'care',
    title: 'Make your running shoes last: cleaning, drying and rotation',
    url: 'https://www.cobbler.example/care/running-shoes',
    snippet:
      'Rinse the mud off, dry them away from heat and rotate two pairs. Shoes last up to a third longer.',
    image: '/img/gallery-4.png',
  },
  {
    id: 'race',
    title: 'Mountain race adds a 50 km trail category for the new season',
    url: 'https://www.racenews.example/2026/mountain-50k',
    snippet:
      'The race now runs a 50 km trail course with 2,800 m of climbing. Entries open next month.',
    date: '3 weeks ago',
    image: '/img/gallery-5.png',
  },
  {
    id: 'forum',
    title: 'Which trail shoes for wide feet? (forum thread)',
    url: 'https://forum.ultrarunning.example/t/wide-feet-trail-shoes',
    snippet:
      'Runners with wide feet share the trail shoes that fit them, from roomy toe boxes to adjustable lacing.',
  },
]

const defaultSuggestions = [
  'trail running shoes',
  'trail running shoes for wide feet',
  'trail running shoes waterproof',
  'trail running vest',
  'trail running near me',
  'road running shoes',
  'running shoes sale',
]

const defaultRelated = [
  'trail running shoes for beginners',
  'waterproof trail shoes',
  'zero drop trail shoes',
  'trail shoes for wide feet',
  'how long do trail shoes last',
  'trail running vest',
]

const defaultCorrections = { runing: 'running', shoos: 'shoes', trial: 'trail' }

const words = (text: string) => text.toLowerCase().split(/\s+/).filter(Boolean)

/** Wraps the parts of `text` that match a search word in bold, the way search engines do. */
function highlight(text: string, terms: string[]) {
  if (terms.length === 0) return text
  const pattern = new RegExp(
    `(${terms.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`,
    'gi',
  )
  return text.split(pattern).map((part, i) =>
    i % 2 === 1 ? (
      // biome-ignore lint/suspicious/noArrayIndexKey: the pieces of one string, in order
      <mark key={i} className="bg-transparent font-semibold text-foreground">
        {part}
      </mark>
    ) : (
      part
    ),
  )
}

/** "https://www.site.com/a/b" → "site.com › a › b", the trail search engines show. */
function breadcrumb(url: string) {
  try {
    const { hostname, pathname } = new URL(url)
    return [hostname.replace(/^www\./, ''), ...pathname.split('/').filter(Boolean)].join(' › ')
  } catch {
    return url
  }
}

const linkClass =
  'rounded-sm outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50'

/**
 * A web search results page: a query bar that suggests as you type, tabs for all results,
 * images and news, matched words in bold, sitelinks, a "Did you mean" for typos, related
 * searches and pages.
 */
function Search01({
  defaultQuery = 'trail runing shoes',
  results = defaultResults,
  suggestions = defaultSuggestions,
  related = defaultRelated,
  corrections = defaultCorrections,
  pageSize = 4,
  onSearch,
  labels: labelsProp,
  className,
  ...props
}: Search01Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const [query, setQuery] = React.useState(defaultQuery)
  const [draft, setDraft] = React.useState(defaultQuery)
  const [open, setOpen] = React.useState(false)
  const [active, setActive] = React.useState(-1)
  const [tab, setTab] = React.useState('all')
  const [page, setPage] = React.useState(1)

  const terms = words(query)
  const corrected = terms.map((t) => (corrections as Record<string, string>)[t] ?? t).join(' ')
  const didYouMean = corrected !== terms.join(' ') ? corrected : null

  // Each word found counts; a word in the title counts twice.
  const matches = terms.length
    ? results
        .map((r) => ({
          r,
          score: terms.reduce(
            (s, t) =>
              s +
              (r.title.toLowerCase().includes(t) ? 2 : 0) +
              (r.snippet.toLowerCase().includes(t) ? 1 : 0),
            0,
          ),
        }))
        .filter((m) => m.score > 0)
        .sort((a, b) => b.score - a.score)
        .map((m) => m.r)
    : results
  const lists = {
    all: matches,
    images: matches.filter((r) => r.image),
    news: matches.filter((r) => r.date),
  }
  const shown = lists[tab as keyof typeof lists] ?? matches

  const typed = draft.trim().toLowerCase()
  const options = typed
    ? suggestions
        .filter((s) => s.toLowerCase().includes(typed) && s.toLowerCase() !== typed)
        .slice(0, 6)
    : []
  const listOpen = open && options.length > 0

  const search = (next: string) => {
    const q = next.trim()
    setDraft(q)
    setQuery(q)
    setOpen(false)
    setActive(-1)
    setPage(1)
    if (q) onSearch?.(q)
  }

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!listOpen) return
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      const step = e.key === 'ArrowDown' ? 1 : -1
      // -1 is the field itself, so the arrows cycle through it as well.
      setActive((i) => ((i + 1 + step + options.length + 1) % (options.length + 1)) - 1)
    } else if (e.key === 'Enter' && active >= 0 && options[active]) {
      e.preventDefault()
      search(options[active])
    } else if (e.key === 'Escape') {
      e.preventDefault()
      setOpen(false)
    }
  }

  const pageItems = shown.slice((page - 1) * pageSize, page * pageSize)
  const tabs = [
    { value: 'all', label: labels.all, icon: <SearchIcon /> },
    { value: 'images', label: labels.images, icon: <ImageIcon /> },
    { value: 'news', label: labels.news, icon: <NewspaperIcon /> },
  ]

  return (
    <section
      data-slot="block-search-01"
      aria-label={labels.placeholder}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-4xl px-6 py-10">
        {/* biome-ignore lint/a11y/useSemanticElements: a search landmark around the combobox */}
        <div role="search" className="relative max-w-2xl">
          <SearchField
            value={draft}
            onValueChange={(v) => {
              setDraft(v)
              setOpen(true)
              setActive(-1)
            }}
            onSearch={search}
            onKeyDown={onKeyDown}
            onFocus={() => setOpen(true)}
            onBlur={() => setOpen(false)}
            placeholder={labels.placeholder}
            aria-label={labels.placeholder}
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={listOpen}
            aria-controls={`${id}-list`}
            aria-activedescendant={listOpen && active >= 0 ? `${id}-opt-${active}` : undefined}
            className="h-11 rounded-full px-1 shadow-sm"
          />
          <div
            id={`${id}-list`}
            role="listbox"
            aria-label={labels.suggestions}
            hidden={!listOpen}
            className="absolute inset-x-0 top-full z-20 mt-1 overflow-hidden rounded-2xl border bg-popover py-1 text-popover-foreground shadow-lg"
          >
            {options.map((option, i) => {
              const at = option.toLowerCase().indexOf(typed)
              return (
                // biome-ignore lint/a11y/useKeyWithClickEvents: the field drives the keyboard
                <div
                  key={option}
                  id={`${id}-opt-${i}`}
                  role="option"
                  tabIndex={-1}
                  aria-selected={i === active}
                  // Keep focus in the field so the click lands before the list closes.
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => search(option)}
                  className="flex cursor-pointer items-center gap-3 px-4 py-2 text-sm aria-selected:bg-accent hover:bg-accent"
                >
                  <SearchIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
                  <span>
                    {option.slice(0, at)}
                    <span className="font-normal">{option.slice(at, at + typed.length)}</span>
                    <b className="font-semibold">{option.slice(at + typed.length)}</b>
                  </span>
                </div>
              )
            })}
          </div>
        </div>

        <Tabs
          value={tab}
          onValueChange={(v) => {
            setTab(v)
            setPage(1)
          }}
          className="mt-6 gap-0"
        >
          <TabsList className="h-auto w-full justify-start gap-4 rounded-none border-b bg-transparent p-0">
            {tabs.map((t) => (
              <TabsTrigger
                key={t.value}
                value={t.value}
                className="-mb-px h-10 flex-none rounded-none border-0 border-transparent border-b-2 px-1 text-muted-foreground data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none dark:data-[state=active]:bg-transparent"
              >
                {t.icon}
                {t.label}
              </TabsTrigger>
            ))}
          </TabsList>

          {tabs.map((t) => (
            <TabsContent key={t.value} value={t.value} className="pt-4">
              <p className="text-muted-foreground text-sm" aria-live="polite">
                {labels.about(shown.length)}
              </p>
              {didYouMean && (
                <p className="mt-3 text-sm">
                  <span className="text-destructive">{labels.didYouMean}</span>{' '}
                  <button
                    type="button"
                    onClick={() => search(didYouMean)}
                    className={cn(
                      linkClass,
                      'font-semibold text-primary italic underline-offset-2',
                    )}
                  >
                    {didYouMean}
                  </button>
                </p>
              )}

              {shown.length === 0 ? (
                <div className="py-12 text-center">
                  <p className="font-medium">{labels.noResults(query)}</p>
                  <p className="mt-1 text-muted-foreground text-sm">{labels.noResultsHint}</p>
                </div>
              ) : t.value === 'images' ? (
                <ul className="mt-4 grid grid-cols-2 gap-3 @xl:grid-cols-3">
                  {pageItems.map((r) => (
                    <li key={r.id}>
                      <a href={r.url} className={cn(linkClass, 'group block')}>
                        <img
                          src={r.image}
                          alt=""
                          className="aspect-[4/3] w-full rounded-lg border object-cover transition-opacity group-hover:opacity-90"
                        />
                        <span className="mt-1.5 block truncate text-muted-foreground text-xs">
                          {breadcrumb(r.url).split(' › ')[0]}
                        </span>
                        <span className="line-clamp-2 font-medium text-sm">{r.title}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              ) : (
                <ol className="mt-4 flex max-w-2xl flex-col gap-7">
                  {pageItems.map((r, i) => (
                    <li key={r.id}>
                      <article className="flex gap-4">
                        <div className="min-w-0 flex-1">
                          <p className="flex items-center gap-2 truncate text-muted-foreground text-xs">
                            <span
                              aria-hidden
                              className="flex size-6 shrink-0 items-center justify-center rounded-full border bg-muted font-semibold text-[10px] uppercase"
                            >
                              {breadcrumb(r.url).charAt(0)}
                            </span>
                            <span className="truncate">{breadcrumb(r.url)}</span>
                          </p>
                          <h3 className="mt-1.5 font-medium text-lg text-primary leading-snug">
                            <a href={r.url} className={linkClass}>
                              {r.title}
                            </a>
                          </h3>
                          <p className="mt-1 text-muted-foreground text-sm leading-relaxed">
                            {r.date && <span className="text-foreground/70">{r.date} — </span>}
                            {highlight(r.snippet, terms)}
                          </p>
                          {t.value === 'all' && page === 1 && i === 0 && r.sitelinks && (
                            <ul className="mt-3 grid gap-x-6 gap-y-2 border-l-2 pl-4 @md:grid-cols-2">
                              {r.sitelinks.map((s) => (
                                <li key={s.href}>
                                  <a
                                    href={s.href}
                                    className={cn(linkClass, 'text-primary text-sm')}
                                  >
                                    {s.title}
                                  </a>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                        {t.value === 'news' && r.image && (
                          <img
                            src={r.image}
                            alt=""
                            className="size-20 shrink-0 rounded-lg border object-cover"
                          />
                        )}
                      </article>
                    </li>
                  ))}
                </ol>
              )}

              {shown.length > pageSize && (
                <Paginator
                  page={page}
                  total={shown.length}
                  pageSize={pageSize}
                  onPageChange={setPage}
                  className="mt-10 justify-start"
                />
              )}
            </TabsContent>
          ))}
        </Tabs>

        {related.length > 0 && (
          <div className="mt-12 max-w-2xl">
            <h2 className="font-semibold text-lg">{labels.related}</h2>
            <ul className="mt-3 grid gap-2 @md:grid-cols-2">
              {related.map((r) => (
                <li key={r}>
                  <button
                    type="button"
                    onClick={() => search(r)}
                    className="flex w-full items-center gap-3 rounded-full bg-muted px-4 py-2.5 text-left text-sm outline-none transition-colors hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50"
                  >
                    <SearchIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
                    {r}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  )
}

export { Search01 }
