'use client'

import { ChevronDownIcon, MailIcon } from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { SearchField } from '@/components/ui/search-field'
import { cn } from '@/lib/utils'

export interface FaqItem {
  question: string
  /** Plain-string answers are searched and highlighted; other nodes are shown as they are. */
  answer: React.ReactNode
}

export interface FaqContact {
  label: string
  href: string
}

export interface Faq03Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  title?: React.ReactNode
  /** The lead under the heading. `null` hides it. */
  description?: React.ReactNode | null
  items?: FaqItem[]
  /** Searches offered under the field, one click away. `[]` hides them. */
  suggestions?: string[]
  /** Placeholder and accessible name of the search field. */
  searchLabel?: string
  /** Where to go when nothing matches. `null` hides the link. */
  contact?: FaqContact | null
  /** Announced and shown above the results. */
  resultsLabel?: (count: number) => string
  /** Title of the empty state. */
  noResultsLabel?: (query: string) => string
  /** The line under it. */
  noResultsDescription?: string
  /** The button that empties the field. */
  clearLabel?: string
}

const defaultItems: FaqItem[] = [
  {
    question: 'Is there a free plan?',
    answer: 'Yes. The Starter plan is free forever for up to three projects, with no card needed.',
  },
  {
    question: 'How do refunds work?',
    answer:
      'Ask within 30 days of a payment and we refund it in full, no questions asked. It reaches your card in five to ten days.',
  },
  {
    question: 'Can I change my plan later?',
    answer:
      'Any time, from the billing page. Upgrades apply right away and are prorated; downgrades apply at the next renewal.',
  },
  {
    question: 'Where is my data stored?',
    answer:
      'In the EU or the US, your choice, encrypted at rest and in transit. You can export all of it whenever you like.',
  },
  {
    question: 'How do I reset my password?',
    answer:
      'Use “Forgot password” on the sign-in page. The reset link in the email works for one hour.',
  },
  {
    question: 'Do you offer an API?',
    answer:
      'Yes, a REST API with webhooks on every plan. Rate limits grow with the plan; the docs list them.',
  },
  {
    question: 'Can I invite my team?',
    answer:
      'Invite as many people as you like. Only those who edit count as seats; viewers are free.',
  },
]

/** Lower case without accents, so “cafe” finds “Café”. */
const fold = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

/** The words of a search, folded. */
export function searchTerms(query: string) {
  return fold(query).split(/\s+/).filter(Boolean)
}

/**
 * The text cut into pieces, with every place a term appears wrapped in `<mark>`. Matching ignores
 * case and accents, but the pieces keep the original characters.
 */
export function highlight(text: string, terms: string[]): React.ReactNode[] {
  // Fold one character at a time and remember where each folded one came from.
  let folded = ''
  const from: number[] = []
  let at = 0
  for (const char of text) {
    const f = fold(char)
    for (let k = 0; k < f.length; k++) from.push(at)
    folded += f
    at += char.length
  }
  from.push(text.length)

  const ranges: [number, number][] = []
  for (const term of terms) {
    for (let i = folded.indexOf(term); i !== -1; i = folded.indexOf(term, i + term.length)) {
      ranges.push([from[i] as number, from[i + term.length] as number])
    }
  }
  ranges.sort((a, b) => a[0] - b[0])

  const out: React.ReactNode[] = []
  let last = 0
  for (const [start, end] of ranges) {
    if (end <= last) continue
    const begin = Math.max(start, last)
    if (begin > last) out.push(text.slice(last, begin))
    out.push(
      <mark key={begin} className="rounded-sm bg-primary/15 text-foreground">
        {text.slice(begin, end)}
      </mark>,
    )
    last = end
  }
  if (last < text.length) out.push(text.slice(last))
  return out
}

/**
 * A FAQ to search rather than scan: a big search field, a few one-click searches, and the
 * questions that match every word typed, with the words highlighted and their answers opened.
 * Case and accents do not matter. The result count is announced, and when nothing matches it
 * says so and offers a way to ask a person.
 */
function Faq03({
  title = 'How can we help?',
  description = 'Search the questions people ask most, or browse them below.',
  items = defaultItems,
  suggestions = ['refund', 'password', 'team', 'data'],
  searchLabel = 'Search questions…',
  contact = { label: 'Contact support', href: '#' },
  resultsLabel = (count) => (count === 1 ? '1 question' : `${count} questions`),
  noResultsLabel = (query) => `Nothing about “${query}” yet`,
  noResultsDescription = 'Try other words, or ask us directly. We usually answer within a day.',
  clearLabel = 'Clear search',
  className,
  ...props
}: Faq03Props) {
  const headingId = React.useId()
  const [query, setQuery] = React.useState('')
  const terms = searchTerms(query)
  const searching = terms.length > 0

  const results = items.filter((item) => {
    const haystack = fold(
      typeof item.answer === 'string' ? `${item.question} ${item.answer}` : item.question,
    )
    return terms.every((term) => haystack.includes(term))
  })

  return (
    <section
      data-slot="block-faq-03"
      aria-labelledby={headingId}
      className={cn('@container relative w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-3xl px-6 py-16 @3xl:py-24">
        <div className="text-center">
          <h2 id={headingId} className="text-balance text-title">
            {title}
          </h2>
          {description != null && (
            <p className="mt-4 text-pretty text-lead text-muted-foreground">{description}</p>
          )}
        </div>

        <div className="mx-auto mt-8 max-w-xl">
          <SearchField
            value={query}
            onValueChange={setQuery}
            placeholder={searchLabel}
            aria-label={searchLabel.replace(/…$/, '')}
            shortcut="/"
            className="h-12 rounded-xl bg-background pointer-coarse:h-12"
            inputClassName="text-base md:text-base"
          />
          {suggestions.length > 0 && (
            <ul className="mt-3 flex flex-wrap justify-center gap-2">
              {suggestions.map((s) => (
                <li key={s}>
                  <button
                    type="button"
                    aria-pressed={fold(query.trim()) === fold(s)}
                    onClick={() => setQuery(s)}
                    className="relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))] rounded-full border px-3 py-1 text-muted-foreground text-xs outline-none transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-pressed:border-primary aria-pressed:bg-primary/10 aria-pressed:text-foreground"
                  >
                    {s}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <p aria-live="polite" className="mt-10 mb-2 text-muted-foreground text-sm">
          {searching && resultsLabel(results.length)}
        </p>

        {results.length > 0 ? (
          <div className="border-t [interpolate-size:allow-keywords]">
            {results.map((item) => (
              <details
                key={item.question}
                // Opened while searching, so matches in the answer are visible.
                open={searching}
                className="group border-b details-content:h-0 details-content:overflow-clip details-content:transition-[height,content-visibility] details-content:duration-(--duration-slow,300ms) details-content:ease-emphasized details-content:[transition-behavior:allow-discrete] open:details-content:h-auto motion-safe:animate-in motion-safe:fade-in-0 motion-reduce:details-content:transition-none"
              >
                <summary className="-mx-2 flex cursor-pointer list-none items-center justify-between gap-6 rounded-lg px-2 py-4 text-left font-medium outline-none transition-colors hover:text-foreground/80 focus-visible:ring-[3px] focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
                  <span>{highlight(item.question, terms)}</span>
                  <ChevronDownIcon
                    aria-hidden
                    className="size-4 shrink-0 text-muted-foreground transition-transform duration-(--duration-slow,300ms) ease-emphasized group-open:rotate-180 motion-reduce:transition-none"
                  />
                </summary>
                <div className="pr-10 pb-5 text-muted-foreground text-pretty">
                  {typeof item.answer === 'string' ? highlight(item.answer, terms) : item.answer}
                </div>
              </details>
            ))}
          </div>
        ) : (
          <EmptyState
            illustration="no-results"
            variant="dashed"
            title={noResultsLabel(query.trim())}
            description={noResultsDescription}
            actions={
              <>
                <Button variant="outline" onClick={() => setQuery('')}>
                  {clearLabel}
                </Button>
                {contact != null && (
                  <Button asChild>
                    <a href={contact.href}>
                      <MailIcon aria-hidden />
                      {contact.label}
                    </a>
                  </Button>
                )}
              </>
            }
          />
        )}
      </div>
    </section>
  )
}

export { Faq03 }
