'use client'

import {
  ArrowLeftIcon,
  ChevronRightIcon,
  CreditCardIcon,
  FileTextIcon,
  LifeBuoyIcon,
  PlugIcon,
  RocketIcon,
  ShieldCheckIcon,
  UsersIcon,
} from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { SearchField } from '@/components/ui/search-field'
import { cn } from '@/lib/utils'

export interface HelpCategory {
  id: string
  title: string
  description: string
  icon?: React.ReactNode
}

export interface HelpArticle {
  id: string
  title: string
  /** The id of its category. */
  category: string
  href: string
  excerpt?: string
  /** Views, to rank the popular list. */
  views?: number
}

export interface Docs04Labels {
  search: string
  placeholder: string
  categories: string
  popular: string
  allCategories: string
  /** `{count}` is replaced. */
  articles: string
  /** `{count}` and `{query}` are replaced. */
  results: string
  /** `{query}` is replaced. */
  noResults: string
}

export interface Docs04Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  title?: React.ReactNode
  description?: React.ReactNode | null
  categories?: HelpCategory[]
  articles?: HelpArticle[]
  /** How many articles the popular list shows, the most viewed first. Default 5. */
  popular?: number
  contactTitle?: React.ReactNode
  contactDescription?: React.ReactNode | null
  contactLabel?: React.ReactNode
  /** Where the contact button goes. Left out with `onContact`, the button runs that instead. */
  contactHref?: string
  onContact?: () => void
  labels?: Partial<Docs04Labels>
}

const defaultLabels: Docs04Labels = {
  search: 'Search help articles',
  placeholder: 'Search for answers…',
  categories: 'Browse by topic',
  popular: 'Popular articles',
  allCategories: 'All topics',
  articles: '{count} articles',
  results: '{count} results for “{query}”',
  noResults: 'No articles match “{query}”. Try other words, or contact us below.',
}

const icon = 'size-5'

const defaultCategories: HelpCategory[] = [
  {
    id: 'start',
    title: 'Getting started',
    description: 'Set up your workspace and invite your team.',
    icon: <RocketIcon className={icon} />,
  },
  {
    id: 'billing',
    title: 'Billing and plans',
    description: 'Invoices, payment methods and changing plans.',
    icon: <CreditCardIcon className={icon} />,
  },
  {
    id: 'team',
    title: 'Team and permissions',
    description: 'Roles, guests and single sign-on.',
    icon: <UsersIcon className={icon} />,
  },
  {
    id: 'integrations',
    title: 'Integrations',
    description: 'Connect Slack, GitHub, Figma and more.',
    icon: <PlugIcon className={icon} />,
  },
  {
    id: 'security',
    title: 'Security and privacy',
    description: 'Data handling, exports and two-factor sign-in.',
    icon: <ShieldCheckIcon className={icon} />,
  },
]

const article = (
  id: string,
  category: string,
  title: string,
  excerpt: string,
  views: number,
): HelpArticle => ({ id, category, title, excerpt, views, href: `#${id}` })

const defaultArticles: HelpArticle[] = [
  article(
    'create-workspace',
    'start',
    'Create your workspace',
    'Pick a name, a URL and a plan.',
    9200,
  ),
  article('invite', 'start', 'Invite teammates', 'Send invites by email or share a link.', 7400),
  article('import', 'start', 'Import from another tool', 'Bring projects over from a CSV.', 3100),
  article('change-plan', 'billing', 'Change your plan', 'Upgrade or downgrade at any time.', 6800),
  article('invoices', 'billing', 'Download invoices', 'Every invoice, as a PDF, in Billing.', 5200),
  article('payment', 'billing', 'Update your payment method', 'Cards and bank debits.', 2900),
  article('refunds', 'billing', 'Refunds', 'When and how we refund unused time.', 2100),
  article('roles', 'team', 'Roles and what they can do', 'Owner, admin, member and guest.', 4800),
  article('sso', 'team', 'Set up single sign-on', 'SAML with Okta, Entra ID or Google.', 3600),
  article('remove-member', 'team', 'Remove a member', 'Their work stays where it is.', 1900),
  article('slack', 'integrations', 'Connect Slack', 'Get updates in a channel.', 4100),
  article('github', 'integrations', 'Link GitHub pull requests', 'Status follows the PR.', 3300),
  article('2fa', 'security', 'Turn on two-factor sign-in', 'Use an app or a security key.', 5600),
  article('export', 'security', 'Export your data', 'Everything, as JSON, in one file.', 2500),
]

const fill = (template: string, values: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ''))

/**
 * A help center home: a big search that filters articles as you type, topic cards with their
 * article counts that open the topic's list in place, the most read articles, and a way to
 * reach support. Cards run one to three across by the width of the container.
 */
function Docs04({
  title = 'How can we help?',
  description = 'Search the help center or browse by topic.',
  categories = defaultCategories,
  articles = defaultArticles,
  popular = 5,
  contactTitle = 'Still stuck?',
  contactDescription = 'Our support team answers in under two hours on weekdays.',
  contactLabel = 'Contact support',
  contactHref = '#contact',
  onContact,
  labels: labelsProp,
  className,
  ...props
}: Docs04Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const headingId = React.useId()
  const [query, setQuery] = React.useState('')
  const [category, setCategory] = React.useState<string | null>(null)

  const term = query.trim().toLowerCase()
  const results = term
    ? articles.filter((a) => `${a.title} ${a.excerpt ?? ''}`.toLowerCase().includes(term))
    : []
  const topic = categories.find((c) => c.id === category)
  const countOf = (id: string) => articles.filter((a) => a.category === id).length
  const top = [...articles].sort((a, b) => (b.views ?? 0) - (a.views ?? 0)).slice(0, popular)
  const nameOf = (id: string) => categories.find((c) => c.id === id)?.title

  return (
    <section
      data-slot="block-docs-04"
      aria-labelledby={headingId}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="bg-linear-to-b from-primary/10 to-transparent px-6 pt-16 pb-10 text-center @3xl:pt-24">
        <h2 id={headingId} className="text-balance text-display">
          {title}
        </h2>
        {description != null && (
          <p className="mx-auto mt-4 max-w-xl text-pretty text-lead text-muted-foreground">
            {description}
          </p>
        )}
        <search className="mx-auto mt-8 block max-w-xl">
          <SearchField
            value={query}
            onValueChange={setQuery}
            aria-label={labels.search}
            placeholder={labels.placeholder}
            shortcut="/"
            className="h-12 rounded-xl bg-background shadow-sm pointer-coarse:h-12 dark:bg-background"
            inputClassName="text-base md:text-base"
          />
        </search>
      </div>

      <div className="mx-auto max-w-5xl px-6 pb-16">
        <p role="status" className="sr-only">
          {term ? fill(labels.results, { count: results.length, query: query.trim() }) : ''}
        </p>

        {term ? (
          results.length ? (
            <div>
              <p aria-hidden className="mb-4 text-muted-foreground text-sm">
                {fill(labels.results, { count: results.length, query: query.trim() })}
              </p>
              <ArticleList articles={results} nameOf={nameOf} />
            </div>
          ) : (
            <p className="rounded-2xl border border-dashed px-6 py-12 text-center text-muted-foreground">
              {fill(labels.noResults, { query: query.trim() })}
            </p>
          )
        ) : topic ? (
          <div>
            <Button variant="ghost" size="sm" onClick={() => setCategory(null)} className="-ml-2">
              <ArrowLeftIcon aria-hidden />
              {labels.allCategories}
            </Button>
            <div className="mt-4 mb-6 flex items-center gap-3">
              {topic.icon && (
                <span
                  aria-hidden
                  className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary"
                >
                  {topic.icon}
                </span>
              )}
              <div>
                <h3 className="font-semibold text-heading">{topic.title}</h3>
                <p className="text-muted-foreground text-sm">{topic.description}</p>
              </div>
            </div>
            <ArticleList articles={articles.filter((a) => a.category === topic.id)} />
          </div>
        ) : (
          <>
            <h3 className="mb-4 font-semibold text-lg">{labels.categories}</h3>
            <ul className="grid gap-4 @xl:grid-cols-2 @4xl:grid-cols-3">
              {categories.map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => setCategory(c.id)}
                    className="group/card flex h-full w-full flex-col items-start gap-3 rounded-2xl border bg-card p-5 text-left outline-none transition-[box-shadow,border-color] duration-(--duration-normal,200ms) hover:border-primary/40 hover:shadow-md focus-visible:ring-[3px] focus-visible:ring-ring/50"
                  >
                    {c.icon && (
                      <span
                        aria-hidden
                        className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary"
                      >
                        {c.icon}
                      </span>
                    )}
                    <span className="font-semibold">{c.title}</span>
                    <span className="text-pretty text-muted-foreground text-sm">
                      {c.description}
                    </span>
                    <span className="mt-auto inline-flex items-center gap-1 pt-2 font-medium text-primary text-sm">
                      {fill(labels.articles, { count: countOf(c.id) })}
                      <ChevronRightIcon
                        aria-hidden
                        className="size-4 transition-transform duration-(--duration-fast,150ms) group-hover/card:translate-x-0.5 motion-reduce:transition-none"
                      />
                    </span>
                  </button>
                </li>
              ))}
            </ul>

            {top.length > 0 && (
              <>
                <h3 className="mt-12 mb-4 font-semibold text-lg">{labels.popular}</h3>
                <ArticleList articles={top} nameOf={nameOf} />
              </>
            )}
          </>
        )}

        <div className="mt-12 flex flex-col items-start gap-4 rounded-2xl border bg-muted/40 p-6 @xl:flex-row @xl:items-center">
          <span
            aria-hidden
            className="flex size-11 shrink-0 items-center justify-center rounded-full bg-background text-primary shadow-sm"
          >
            <LifeBuoyIcon className="size-5" />
          </span>
          <div className="flex-1">
            <p className="font-semibold">{contactTitle}</p>
            {contactDescription != null && (
              <p className="mt-0.5 text-muted-foreground text-sm">{contactDescription}</p>
            )}
          </div>
          {onContact && !contactHref ? (
            <Button onClick={onContact}>{contactLabel}</Button>
          ) : (
            <Button asChild>
              <a href={contactHref} onClick={onContact}>
                {contactLabel}
              </a>
            </Button>
          )}
        </div>
      </div>
    </section>
  )
}

function ArticleList({
  articles,
  nameOf,
}: {
  articles: HelpArticle[]
  nameOf?: (id: string) => string | undefined
}) {
  return (
    <ul className="divide-y overflow-hidden rounded-2xl border bg-card">
      {articles.map((a) => (
        <li key={a.id}>
          <a
            href={a.href}
            className="flex items-start gap-3 px-5 py-4 outline-none transition-colors hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset"
          >
            <FileTextIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
            <span className="min-w-0 flex-1">
              <span className="block font-medium">{a.title}</span>
              {a.excerpt && (
                <span className="mt-0.5 block text-muted-foreground text-sm">{a.excerpt}</span>
              )}
            </span>
            {nameOf && (
              <span className="hidden shrink-0 text-muted-foreground text-xs @xl:block">
                {nameOf(a.category)}
              </span>
            )}
          </a>
        </li>
      ))}
    </ul>
  )
}

export { Docs04 }
