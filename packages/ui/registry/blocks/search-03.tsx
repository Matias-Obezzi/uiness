'use client'

import { ArrowRightIcon, ChevronRightIcon, FileTextIcon, HashIcon } from 'lucide-react'
import * as React from 'react'
import { ChipGroup, ChipGroupItem } from '@/components/ui/chip-group'
import { EmptyState } from '@/components/ui/empty-state'
import { Kbd } from '@/components/ui/kbd'
import { SearchField } from '@/components/ui/search-field'
import { cn } from '@/lib/utils'

export interface DocEntry {
  id: string
  /** The part of the docs it lives in, like "Guides". Results are grouped by it. */
  section: string
  /** The page. */
  title: string
  /** A heading inside the page, when the entry points at one. */
  heading?: string
  href: string
  /** A paragraph of the page, shown in the preview with the matches marked. */
  excerpt: string
}

export interface Search03Labels {
  title: string
  description: string
  placeholder: string
  results: string
  all: string
  preview: string
  open: string
  move: string
  select: string
  clear: string
  count: (count: number) => string
  noResults: (query: string) => string
  noResultsHint: string
}

export interface Search03Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  entries?: DocEntry[]
  defaultQuery?: string
  /** Searches offered when nothing matches. */
  popular?: string[]
  /** Called when a result is opened. Default follows its `href`. */
  onOpen?: (entry: DocEntry) => void
  labels?: Partial<Search03Labels>
}

const defaultLabels: Search03Labels = {
  title: 'Search the docs',
  description: 'Results show as you type. Use the arrow keys to preview them.',
  placeholder: 'Search guides, components and API…',
  results: 'Results',
  all: 'All',
  preview: 'Preview',
  open: 'Open page',
  move: 'to move',
  select: 'to open',
  clear: 'to clear',
  count: (count) => `${count} ${count === 1 ? 'result' : 'results'}`,
  noResults: (query) => `Nothing found for “${query}”`,
  noResultsHint: 'Try one of these instead.',
}

const defaultEntries: DocEntry[] = [
  {
    id: 'install',
    section: 'Guides',
    title: 'Installation',
    href: '#installation',
    excerpt:
      'Add the registry to components.json, then install any component with one command and pick a theme. Each component lands in your project as source you own.',
  },
  {
    id: 'theming',
    section: 'Guides',
    title: 'Theming',
    heading: 'CSS variables',
    href: '#theming-css-variables',
    excerpt:
      'Every color is a CSS variable, so a theme is a list of variables. Change --primary and every button, ring and chart follows.',
  },
  {
    id: 'dark',
    section: 'Guides',
    title: 'Theming',
    heading: 'Dark mode',
    href: '#theming-dark-mode',
    excerpt:
      'Put the dark class on the root element to switch the theme’s variables to their dark values. Components need no extra classes.',
  },
  {
    id: 'forms',
    section: 'Guides',
    title: 'Forms',
    heading: 'Validation',
    href: '#forms-validation',
    excerpt:
      'Show errors under the field once it is touched, set aria-invalid on the input and move focus to the first invalid field on submit.',
  },
  {
    id: 'dialog',
    section: 'Components',
    title: 'Dialog',
    href: '#dialog',
    excerpt:
      'A window over the page that traps focus and returns it to the trigger when it closes. Escape and a click outside close it.',
  },
  {
    id: 'dialog-controlled',
    section: 'Components',
    title: 'Dialog',
    heading: 'Controlled',
    href: '#dialog-controlled',
    excerpt:
      'Pass open and onOpenChange to drive the dialog from your state, for example to close it once a form is saved.',
  },
  {
    id: 'select',
    section: 'Components',
    title: 'Select',
    href: '#select',
    excerpt:
      'A list of options in a popover, with typeahead and arrow keys. Use the native select on touch screens for the phone’s own picker.',
  },
  {
    id: 'toast',
    section: 'Components',
    title: 'Toast',
    href: '#toast',
    excerpt:
      'Brief messages in a corner of the screen. Call toast() from anywhere; a toast pauses while hovered or focused.',
  },
  {
    id: 'use-theme',
    section: 'API',
    title: 'useTheme',
    href: '#use-theme',
    excerpt:
      'Returns the current theme and a setter. The choice is stored in local storage and applied before the first paint.',
  },
  {
    id: 'cn',
    section: 'API',
    title: 'cn()',
    href: '#cn',
    excerpt:
      'Joins class names and merges Tailwind classes that conflict, so a className prop can override a component’s defaults.',
  },
  {
    id: 'labels',
    section: 'API',
    title: 'LabelsProvider',
    href: '#labels-provider',
    excerpt:
      'Sets the words every component uses, for a whole app or one part of it. Components fall back to English for anything left out.',
  },
]

const words = (text: string) => text.toLowerCase().split(/\s+/).filter(Boolean)

/** Wraps the parts of `text` that match a search word in a mark. */
function highlight(text: string, terms: string[]) {
  if (terms.length === 0) return text
  const pattern = new RegExp(
    `(${terms.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`,
    'gi',
  )
  return text.split(pattern).map((part, i) =>
    i % 2 === 1 ? (
      // biome-ignore lint/suspicious/noArrayIndexKey: the pieces of one string, in order
      <mark key={i} className="rounded-sm bg-primary/15 px-0.5 text-foreground">
        {part}
      </mark>
    ) : (
      part
    ),
  )
}

/**
 * A docs search page: results as you type, grouped by section and filtered by chips, and a
 * preview of the active result that the arrow keys drive. Enter opens it.
 */
function Search03({
  entries = defaultEntries,
  defaultQuery = 'theme',
  popular = ['install', 'dialog', 'dark mode'],
  onOpen,
  labels: labelsProp,
  className,
  ...props
}: Search03Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const [query, setQuery] = React.useState(defaultQuery)
  const [section, setSection] = React.useState('')
  const [active, setActive] = React.useState(0)

  const terms = words(query)
  const sections = [...new Set(entries.map((e) => e.section))]
  // Every word has to match; a match in the title ranks above one in the text.
  const results = entries
    .filter((e) => !section || e.section === section)
    .map((e) => {
      const head = `${e.title} ${e.heading ?? ''}`.toLowerCase()
      const all = `${head} ${e.excerpt.toLowerCase()}`
      return {
        e,
        ok: terms.every((t) => all.includes(t)),
        rank: terms.filter((t) => head.includes(t)).length,
      }
    })
    .filter((r) => r.ok)
    .sort(
      (a, b) => sections.indexOf(a.e.section) - sections.indexOf(b.e.section) || b.rank - a.rank,
    )
    .map((r) => r.e)
  const current = results[Math.min(active, results.length - 1)]
  const optionId = (entry: DocEntry) => `${id}-${entry.id}`

  const open = (entry: DocEntry) => {
    if (onOpen) onOpen(entry)
    else window.location.assign(entry.href)
  }

  const move = (index: number) => {
    const next = results[index]
    if (!next) return
    setActive(index)
    document.getElementById(optionId(next))?.scrollIntoView?.({ block: 'nearest' })
  }

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    const at = Math.min(active, results.length - 1)
    const keys: Record<string, number> = {
      ArrowDown: (at + 1) % results.length,
      ArrowUp: (at - 1 + results.length) % results.length,
    }
    if (e.key in keys && results.length) {
      e.preventDefault()
      move(keys[e.key] as number)
    } else if (e.key === 'Enter' && current) {
      e.preventDefault()
      open(current)
    }
  }

  const search = (q: string) => {
    setQuery(q)
    setActive(0)
  }

  return (
    <section
      data-slot="block-search-03"
      aria-labelledby={`${id}-title`}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-5xl px-6 py-12">
        <h2 id={`${id}-title`} className="font-semibold text-3xl tracking-tight">
          {labels.title}
        </h2>
        <p className="mt-2 text-muted-foreground">{labels.description}</p>

        {/* biome-ignore lint/a11y/useSemanticElements: a search landmark around the combobox */}
        <div role="search" className="mt-6">
          <SearchField
            value={query}
            onValueChange={search}
            onKeyDown={onKeyDown}
            placeholder={labels.placeholder}
            aria-label={labels.placeholder}
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={results.length > 0}
            aria-controls={`${id}-list`}
            aria-activedescendant={current ? optionId(current) : undefined}
            shortcut="/"
            className="h-12 text-base"
          />
        </div>

        <ChipGroup
          type="single"
          size="sm"
          aria-label={labels.results}
          value={section}
          onValueChange={(v) => {
            setSection(v)
            setActive(0)
          }}
          className="mt-4"
        >
          {sections.map((s) => (
            <ChipGroupItem key={s} value={s}>
              {s}
            </ChipGroupItem>
          ))}
        </ChipGroup>

        <p className="sr-only" aria-live="polite">
          {labels.count(results.length)}
        </p>

        {results.length === 0 ? (
          <EmptyState
            illustration="no-results"
            title={labels.noResults(query)}
            description={labels.noResultsHint}
            className="mt-6"
            actions={popular.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => {
                  search(p)
                  setSection('')
                }}
                className="rounded-full border px-3 py-1 text-sm outline-none transition-colors hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                {p}
              </button>
            ))}
          />
        ) : (
          <div className="mt-6 grid overflow-hidden rounded-xl border @3xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
            <div
              id={`${id}-list`}
              role="listbox"
              aria-label={labels.results}
              className="max-h-[28rem] overflow-y-auto p-2 @3xl:border-r"
            >
              {sections.map((s) => {
                const group = results.filter((r) => r.section === s)
                if (group.length === 0) return null
                return (
                  // biome-ignore lint/a11y/useSemanticElements: an option group inside a listbox
                  <div
                    key={s}
                    role="group"
                    aria-labelledby={`${id}-g-${s}`}
                    className="mb-2 last:mb-0"
                  >
                    <p
                      id={`${id}-g-${s}`}
                      className="px-2 pt-2 pb-1 font-medium text-muted-foreground text-xs uppercase tracking-wide"
                    >
                      {s}
                    </p>
                    {group.map((entry) => {
                      const selected = entry === current
                      return (
                        // biome-ignore lint/a11y/useKeyWithClickEvents: the field drives the keyboard
                        <div
                          key={entry.id}
                          id={optionId(entry)}
                          role="option"
                          tabIndex={-1}
                          aria-selected={selected}
                          onMouseMove={() => !selected && setActive(results.indexOf(entry))}
                          onClick={() => open(entry)}
                          className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-2 text-sm aria-selected:bg-accent aria-selected:text-accent-foreground"
                        >
                          <span
                            aria-hidden
                            className="flex size-7 shrink-0 items-center justify-center rounded-md border bg-background text-muted-foreground [&_svg]:size-3.5"
                          >
                            {entry.heading ? <HashIcon /> : <FileTextIcon />}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate font-medium">
                              {highlight(entry.heading ?? entry.title, terms)}
                            </span>
                            {entry.heading && (
                              <span className="block truncate text-muted-foreground text-xs">
                                {entry.title}
                              </span>
                            )}
                          </span>
                          {selected && (
                            <ArrowRightIcon aria-hidden className="size-4 shrink-0 opacity-60" />
                          )}
                        </div>
                      )
                    })}
                  </div>
                )
              })}
            </div>

            {current && (
              <aside
                aria-label={labels.preview}
                className="hidden flex-col bg-muted/30 p-6 @3xl:flex"
              >
                <p className="flex flex-wrap items-center gap-1 text-muted-foreground text-xs">
                  {[current.section, current.title, current.heading]
                    .filter(Boolean)
                    .map((crumb, i) => (
                      <React.Fragment key={crumb}>
                        {i > 0 && <ChevronRightIcon aria-hidden className="size-3" />}
                        <span>{crumb}</span>
                      </React.Fragment>
                    ))}
                </p>
                <h3 className="mt-3 font-semibold text-2xl tracking-tight">
                  {highlight(current.heading ?? current.title, terms)}
                </h3>
                <p className="mt-3 text-muted-foreground leading-relaxed">
                  {highlight(current.excerpt, terms)}
                </p>
                <a
                  href={current.href}
                  onClick={(e) => {
                    if (!onOpen) return
                    e.preventDefault()
                    onOpen(current)
                  }}
                  className="mt-auto inline-flex items-center gap-1.5 self-start pt-6 font-medium text-primary text-sm outline-none hover:underline focus-visible:underline"
                >
                  {labels.open}
                  <ArrowRightIcon aria-hidden className="size-4" />
                </a>
              </aside>
            )}

            <p className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t px-4 py-2 text-muted-foreground text-xs @3xl:col-span-2">
              <span className="inline-flex items-center gap-1">
                <Kbd>↑</Kbd>
                <Kbd>↓</Kbd> {labels.move}
              </span>
              <span className="inline-flex items-center gap-1">
                <Kbd>↵</Kbd> {labels.select}
              </span>
              <span className="inline-flex items-center gap-1">
                <Kbd>Esc</Kbd> {labels.clear}
              </span>
            </p>
          </div>
        )}
      </div>
    </section>
  )
}

export { Search03 }
