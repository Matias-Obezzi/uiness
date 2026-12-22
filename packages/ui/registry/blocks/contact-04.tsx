'use client'

import {
  ArrowRightIcon,
  FileTextIcon,
  type LucideIcon,
  MailIcon,
  MessageCircleIcon,
  PhoneIcon,
} from 'lucide-react'
import * as React from 'react'
import { SearchField } from '@/components/ui/search-field'
import { cn } from '@/lib/utils'

export interface HelpArticle {
  title: string
  /** One line under the title, searched too. */
  excerpt?: string
  category: string
  href: string
  /** Other words people search for, like `sso`. */
  keywords?: string[]
}

export interface SupportChannel {
  icon?: LucideIcon
  title: string
  description: string
  /** The link text, like "Start a chat" or a phone number. */
  label: string
  href: string
  /** Like "Replies in about 2 minutes". */
  response?: string
  /** Staffed hours, as `[open, close]` in `timeZone`. Without them the channel is always open. */
  hours?: [number, number]
  /** An IANA time zone for `hours`. Default the browser's. */
  timeZone?: string
  /** Open on Saturday and Sunday too. */
  weekends?: boolean
}

export interface Contact04Labels {
  search: string
  /** Over the articles while the search is empty. */
  popular: string
  /** Over the matches. */
  results: (n: number) => string
  /** `{query}` is replaced. */
  noResults: string
  /** The link from an empty search to the channels. */
  askUs: string
  /** Above the channel cards. */
  channels: string
  /** Names the topic filter. */
  topics: string
  all: string
  open: string
  closed: string
  /** `{time}` is replaced with the closing time. */
  until: string
  /** `{time}` is replaced with the opening time. */
  opens: string
  always: string
}

export interface Contact04Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** The small line above the heading. `null` hides it. */
  eyebrow?: React.ReactNode | null
  title?: React.ReactNode
  description?: React.ReactNode | null
  /** A status line above the heading, like the state of your systems. `null` hides it. */
  status?: { label: string; href: string; tone?: 'ok' | 'warn' } | null
  /** The help articles to search. Their categories become the topic filter. */
  articles?: HelpArticle[]
  /** How many articles to list at once. Default 5. */
  limit?: number
  /** Ways to reach a person. An empty list hides them. */
  channels?: SupportChannel[]
  /** Locale for the opening times. Defaults to the browser's. */
  locale?: string
  labels?: Partial<Contact04Labels>
}

const defaultArticles: HelpArticle[] = [
  {
    title: 'Change your plan or billing cycle',
    excerpt: 'Upgrade, downgrade or switch to yearly billing.',
    category: 'Billing',
    href: '#',
  },
  {
    title: 'Download invoices and receipts',
    excerpt: 'Every invoice as a PDF, with your tax details.',
    category: 'Billing',
    href: '#',
  },
  {
    title: 'Reset your password',
    excerpt: 'Get a reset link when you cannot sign in.',
    category: 'Account',
    href: '#',
  },
  {
    title: 'Turn on two-factor authentication',
    excerpt: 'Protect your account with an authenticator app or a security key.',
    category: 'Security',
    href: '#',
  },
  {
    title: 'Set up single sign-on with SAML',
    excerpt: 'Connect Okta, Entra ID or Google Workspace.',
    category: 'Security',
    href: '#',
    keywords: ['sso', 'okta'],
  },
  {
    title: 'Invite teammates and set roles',
    excerpt: 'Admins, members and guests, and what each can do.',
    category: 'Account',
    href: '#',
  },
  {
    title: 'Connect Slack',
    excerpt: 'Get notifications and share updates in your channels.',
    category: 'Integrations',
    href: '#',
  },
  {
    title: 'Use the REST API',
    excerpt: 'Create a token, make your first request and handle rate limits.',
    category: 'Integrations',
    href: '#',
  },
  {
    title: 'Export all of your data',
    excerpt: 'A full archive as CSV and JSON, any time.',
    category: 'Account',
    href: '#',
  },
]

const defaultChannels: SupportChannel[] = [
  {
    icon: MessageCircleIcon,
    title: 'Chat with us',
    description: 'The quickest way to a person on the support team.',
    label: 'Start a chat',
    href: '#',
    response: 'Replies in about 2 minutes',
    hours: [8, 20],
    timeZone: 'Europe/London',
  },
  {
    icon: MailIcon,
    title: 'Email',
    description: 'For anything that needs screenshots or a longer story.',
    label: 'support@acme.com',
    href: 'mailto:support@acme.com',
    response: 'Replies within 4 hours',
  },
  {
    icon: PhoneIcon,
    title: 'Phone',
    description: 'For urgent issues on Business and Enterprise plans.',
    label: '+1 (555) 010-2030',
    href: 'tel:+15550102030',
    hours: [9, 17],
    timeZone: 'America/New_York',
  },
]

const defaultLabels: Contact04Labels = {
  search: 'Search help articles',
  popular: 'Popular articles',
  results: (n) => `${n} ${n === 1 ? 'article' : 'articles'}`,
  noResults: 'No articles match “{query}”.',
  askUs: 'Ask a person instead',
  channels: 'Still stuck? Talk to us',
  topics: 'Topics',
  all: 'All',
  open: 'Open now',
  closed: 'Closed',
  until: 'until {time}',
  opens: 'opens {time}',
  always: 'Always open',
}

/** One clock for the whole page, read again every half minute while a card shows hours. */
const clock = {
  now: null as number | null,
  listeners: new Set<() => void>(),
  timer: undefined as ReturnType<typeof setInterval> | undefined,
  subscribe(listener: () => void) {
    clock.listeners.add(listener)
    if (clock.listeners.size === 1) {
      clock.now = Date.now()
      clock.timer = setInterval(() => {
        clock.now = Date.now()
        for (const l of clock.listeners) l()
      }, 30_000)
    }
    return () => {
      clock.listeners.delete(listener)
      if (clock.listeners.size > 0) return
      clearInterval(clock.timer)
      clock.now = null
    }
  },
  get: () => clock.now,
}
const nothing = () => null
const subscribeNever = () => () => {}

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
 * A support hub: a search over your help articles that narrows as you type and marks what
 * matched, a topic filter made from their categories, and the channels to reach a person,
 * each saying whether it is staffed right now and until when, in the visitor's own time.
 */
function Contact04({
  eyebrow = 'Help center',
  title = 'How can we help?',
  description = 'Search the guides, or reach a person if you would rather talk.',
  status = { label: 'All systems operational', href: '#', tone: 'ok' },
  articles = defaultArticles,
  limit = 5,
  channels = defaultChannels,
  locale,
  labels: labelsProp,
  className,
  ...props
}: Contact04Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const headingId = React.useId()
  const resultsId = React.useId()
  const channelsId = React.useId()
  const [query, setQuery] = React.useState('')
  const [topic, setTopic] = React.useState<string | null>(null)
  const now = React.useSyncExternalStore(
    channels.some((c) => c.hours) ? clock.subscribe : subscribeNever,
    clock.get,
    nothing,
  )

  const topics = [...new Set(articles.map((a) => a.category))]
  const terms = words(query)
  const matches = articles.filter((a) => {
    if (topic && a.category !== topic) return false
    const haystack =
      `${a.title} ${a.excerpt ?? ''} ${a.category} ${a.keywords?.join(' ') ?? ''}`.toLowerCase()
    return terms.every((t) => haystack.includes(t))
  })
  const shown = matches.slice(0, limit)
  const searching = terms.length > 0 || topic != null

  return (
    <section
      data-slot="block-contact-04"
      aria-labelledby={headingId}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-5xl px-6 py-16 @3xl:py-24">
        <div className="mx-auto max-w-2xl text-center">
          {status != null && (
            <a
              href={status.href}
              className="relative mb-6 inline-flex items-center gap-2 rounded-full border bg-background px-3 py-1 text-sm outline-none transition-colors hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 pointer-coarse:before:absolute pointer-coarse:before:inset-x-0 pointer-coarse:before:inset-y-[min(0px,calc((100%_-_44px)/2))]"
            >
              <span aria-hidden className="relative flex size-2">
                <span
                  className={cn(
                    'absolute inset-0 animate-ping rounded-full opacity-60 motion-reduce:hidden',
                    status.tone === 'warn' ? 'bg-amber-500' : 'bg-emerald-500',
                  )}
                />
                <span
                  className={cn(
                    'relative size-2 rounded-full',
                    status.tone === 'warn' ? 'bg-amber-500' : 'bg-emerald-500',
                  )}
                />
              </span>
              {status.label}
              <ArrowRightIcon aria-hidden className="size-3.5 text-muted-foreground" />
            </a>
          )}
          {eyebrow != null && (
            <p className="mb-3 text-eyebrow text-muted-foreground uppercase">{eyebrow}</p>
          )}
          <h2 id={headingId} className="text-balance text-title">
            {title}
          </h2>
          {description != null && (
            <p className="mt-4 text-pretty text-lead text-muted-foreground">{description}</p>
          )}
          <SearchField
            value={query}
            onValueChange={setQuery}
            shortcut="/"
            aria-label={labels.search}
            aria-controls={resultsId}
            placeholder={`${labels.search}…`}
            className="mt-8 w-full"
            inputClassName="h-12 rounded-xl text-base shadow-sm"
          />
          {topics.length > 1 && (
            // biome-ignore lint/a11y/useSemanticElements: a row of toggle buttons
            <div
              role="group"
              aria-label={labels.topics}
              className="mt-4 flex flex-wrap justify-center gap-2"
            >
              {[null, ...topics].map((t) => (
                <button
                  key={t ?? ''}
                  type="button"
                  aria-pressed={topic === t}
                  onClick={() => setTopic(t)}
                  className="relative h-8 rounded-full border bg-background px-3 text-sm outline-none transition-colors hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground pointer-coarse:after:absolute pointer-coarse:after:inset-x-0 pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))]"
                >
                  {t ?? labels.all}
                </button>
              ))}
            </div>
          )}
        </div>

        <div id={resultsId} className="mx-auto mt-10 max-w-2xl">
          <div className="mb-2 flex items-baseline justify-between px-1 text-muted-foreground text-sm">
            <h3 className="font-medium text-foreground">
              {searching ? labels.results(matches.length) : labels.popular}
            </h3>
          </div>
          <p role="status" className="sr-only">
            {searching ? labels.results(matches.length) : ''}
          </p>
          {shown.length > 0 ? (
            <ul className="divide-y overflow-hidden rounded-2xl border bg-card">
              {shown.map((a) => (
                <li key={a.title} className="group/article relative">
                  <a
                    href={a.href}
                    className="flex items-start gap-3 px-4 py-3.5 outline-none transition-colors hover:bg-accent/50 focus-visible:bg-accent/50 focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset"
                  >
                    <FileTextIcon
                      aria-hidden
                      className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium text-sm">{highlight(a.title, terms)}</span>
                      {a.excerpt && (
                        <span className="mt-0.5 block text-muted-foreground text-sm">
                          {highlight(a.excerpt, terms)}
                        </span>
                      )}
                    </span>
                    <span className="hidden shrink-0 rounded-full bg-muted px-2 py-0.5 text-muted-foreground text-xs @md:inline">
                      {a.category}
                    </span>
                    <ArrowRightIcon
                      aria-hidden
                      className="mt-0.5 size-4 shrink-0 text-muted-foreground transition-transform duration-(--duration-fast,150ms) group-hover/article:translate-x-0.5 motion-reduce:transition-none"
                    />
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <div className="rounded-2xl border border-dashed p-8 text-center text-sm">
              <p className="text-muted-foreground">
                {labels.noResults.replace('{query}', query.trim() || (topic ?? ''))}
              </p>
              {channels.length > 0 && (
                <a
                  href={`#${channelsId}`}
                  className="mt-2 inline-flex items-center gap-1 rounded-sm font-medium underline-offset-4 outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50"
                >
                  {labels.askUs}
                  <ArrowRightIcon aria-hidden className="size-3.5" />
                </a>
              )}
            </div>
          )}
        </div>

        {channels.length > 0 && (
          <div className="mt-16">
            <h3 id={channelsId} className="scroll-mt-8 text-center text-subheading">
              {labels.channels}
            </h3>
            <ul
              aria-labelledby={channelsId}
              className="mt-6 grid gap-3 @2xl:grid-cols-2 @4xl:grid-cols-3"
            >
              {channels.map((c) => (
                <li key={c.title}>
                  <ChannelCard channel={c} now={now} locale={locale} labels={labels} />
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  )
}

function ChannelCard({
  channel,
  now,
  locale,
  labels,
}: {
  channel: SupportChannel
  now: number | null
  locale?: string
  labels: Contact04Labels
}) {
  const { icon: Icon = MessageCircleIcon, hours, timeZone } = channel
  const state = React.useMemo(() => {
    if (!hours) return { open: true, note: labels.always }
    if (now == null) return null
    const format = new Intl.DateTimeFormat('en-US', {
      timeZone,
      weekday: 'short',
      hour: 'numeric',
      hourCycle: 'h23',
    })
    const isOpen = (at: number) => {
      const parts = format.formatToParts(new Date(at))
      const get = (type: string) => parts.find((p) => p.type === type)?.value ?? ''
      const hour = Number(get('hour')) % 24
      const weekend = get('weekday') === 'Sat' || get('weekday') === 'Sun'
      return (channel.weekends === true || !weekend) && hour >= hours[0] && hour < hours[1]
    }
    const open = isOpen(now)
    // Step a quarter hour at a time to the next change, for up to a week: that skips weekends,
    // daylight-saving jumps and half-hour zones without special cases.
    const quarter = 900_000
    let edge = Math.ceil((now + 1) / quarter) * quarter
    for (let i = 0; i < 96 * 8 && isOpen(edge) === open; i++) edge += quarter
    const at = new Date(edge)
    const sameDay = at.toDateString() === new Date(now).toDateString()
    const time = new Intl.DateTimeFormat(locale, {
      weekday: sameDay ? undefined : 'short',
      hour: 'numeric',
      minute: '2-digit',
    }).format(at)
    return {
      open,
      note: open ? labels.until.replace('{time}', time) : labels.opens.replace('{time}', time),
    }
  }, [hours, timeZone, now, channel.weekends, locale, labels])

  return (
    <article className="group/channel relative flex h-full flex-col rounded-2xl border bg-card p-5 transition-colors hover:bg-accent/40">
      <div className="flex items-start justify-between gap-3">
        <span
          aria-hidden
          className="flex size-10 items-center justify-center rounded-xl bg-muted ring-1 ring-border"
        >
          <Icon className="size-4.5" />
        </span>
        {state && (
          <span
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 font-medium text-xs',
              state.open
                ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                : 'bg-muted text-muted-foreground',
            )}
          >
            <span
              aria-hidden
              className={cn(
                'size-1.5 rounded-full',
                state.open ? 'bg-emerald-500' : 'bg-muted-foreground/60',
              )}
            />
            {hours ? (state.open ? labels.open : labels.closed) : labels.always}
          </span>
        )}
      </div>
      <h4 className="mt-4 font-semibold">{channel.title}</h4>
      <p className="mt-1 text-muted-foreground text-sm">{channel.description}</p>
      <p className="mt-3 text-muted-foreground text-xs">
        {[channel.response, hours && state ? state.note : null].filter(Boolean).join(' · ')}
      </p>
      <a
        href={channel.href}
        className="mt-auto inline-flex items-center gap-1 pt-4 font-medium text-sm underline-offset-4 outline-none after:absolute after:inset-0 after:rounded-2xl hover:underline focus-visible:after:ring-[3px] focus-visible:after:ring-ring/50"
      >
        <span className="truncate">{channel.label}</span>
        <ArrowRightIcon
          aria-hidden
          className="size-3.5 shrink-0 transition-transform duration-(--duration-fast,150ms) group-hover/channel:translate-x-0.5 motion-reduce:transition-none"
        />
      </a>
    </article>
  )
}

export { Contact04 }
