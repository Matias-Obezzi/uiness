'use client'

import {
  ArrowLeftIcon,
  ArrowRightIcon,
  ChevronDownIcon,
  MenuIcon,
  PencilIcon,
  ThumbsDownIcon,
  ThumbsUpIcon,
} from 'lucide-react'
import * as React from 'react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { CodeBlock } from '@/components/ui/code-block'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { cn } from '@/lib/utils'

export interface DocsNavGroup {
  title: string
  pages: { title: string; href: string }[]
}

export interface DocsSection {
  /** The id of the heading, the target of its link in "On this page". */
  id: string
  title: string
  body: React.ReactNode
}

export interface DocsPageLink {
  title: string
  href: string
}

export interface Docs01Labels {
  menu: string
  navigation: string
  onThisPage: string
  previous: string
  next: string
  helpful: string
  yes: string
  no: string
  thanks: string
  edit: string
  /** `{date}` is replaced. */
  updated: string
}

export interface Docs01Props extends Omit<React.ComponentProps<'div'>, 'title'> {
  nav?: DocsNavGroup[]
  /** The `href` of the page being read, marked in the nav. */
  current?: string
  /** The small line above the title, like the nav group. `null` hides it. */
  eyebrow?: React.ReactNode | null
  title?: React.ReactNode
  description?: React.ReactNode | null
  /** The article, one entry per `h2`. */
  sections?: DocsSection[]
  previous?: DocsPageLink | null
  next?: DocsPageLink | null
  /** Where the page's source can be edited. `null` hides the link. */
  editHref?: string | null
  /** ISO day of the last change. */
  updated?: string
  /** Called with the reader's answer to "Was this page helpful?". */
  onFeedback?: (helpful: boolean) => void
  /** Locale for the date. Defaults to the browser's. */
  locale?: string
  labels?: Partial<Docs01Labels>
}

const defaultLabels: Docs01Labels = {
  menu: 'Menu',
  navigation: 'Documentation',
  onThisPage: 'On this page',
  previous: 'Previous',
  next: 'Next',
  helpful: 'Was this page helpful?',
  yes: 'Yes',
  no: 'No',
  thanks: 'Thanks for the feedback.',
  edit: 'Edit this page on GitHub',
  updated: 'Last updated {date}',
}

const touch =
  'relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))]'

const callouts = {
  note: { variant: 'info', title: 'Note' },
  tip: { variant: 'success', title: 'Tip' },
  warning: { variant: 'warning', title: 'Warning' },
} as const

export interface Docs01CalloutProps extends Omit<React.ComponentProps<'div'>, 'title'> {
  kind?: keyof typeof callouts
  /** Defaults to Note, Tip or Warning. `null` hides it. */
  title?: React.ReactNode | null
}

/**
 * A note, tip or warning inside the article. It is part of the text, not news, so it is a
 * `note` to screen readers and never interrupts them the way an alert would.
 */
function Docs01Callout({
  kind = 'note',
  title,
  children,
  className,
  ...props
}: Docs01CalloutProps) {
  const { variant, title: fallback } = callouts[kind]
  return (
    <Alert
      variant={variant}
      role="note"
      data-slot="docs-01-callout"
      className={cn('my-6', className)}
      {...props}
    >
      {title !== null && <AlertTitle>{title ?? fallback}</AlertTitle>}
      <AlertDescription className="text-pretty leading-relaxed">
        {/* One cell, so inline code and links flow with the text instead of taking rows of their own. */}
        <div>{children}</div>
      </AlertDescription>
    </Alert>
  )
}

export interface DocsCodeExample {
  /** The key the tabs share across the page, like `python`. */
  language: string
  /** The tab's name. Defaults to `language`. */
  label?: string
  code: string
  filename?: string
}

/** The language picked in any code tab on the page, so every other one follows it. */
const LanguageContext = React.createContext<
  [string | undefined, (language: string) => void] | null
>(null)

/**
 * The same code in several languages, one tab each. Inside a Docs01, picking a language
 * switches every code tab on the page to it, as readers expect from docs.
 */
function Docs01Code({
  examples,
  className,
  ...props
}: Omit<
  React.ComponentProps<typeof Tabs>,
  'value' | 'defaultValue' | 'onValueChange' | 'children'
> & { examples: DocsCodeExample[] }) {
  const shared = React.useContext(LanguageContext)
  const [local, setLocal] = React.useState(examples[0]?.language)
  const wanted = shared?.[0] ?? local
  const value = examples.some((e) => e.language === wanted) ? wanted : examples[0]?.language
  return (
    <Tabs
      value={value}
      onValueChange={(language) => {
        setLocal(language)
        shared?.[1](language)
      }}
      data-slot="docs-01-code"
      className={cn('my-6', className)}
      {...props}
    >
      <TabsList>
        {examples.map((e) => (
          <TabsTrigger key={e.language} value={e.language} className="px-3">
            {e.label ?? e.language}
          </TabsTrigger>
        ))}
      </TabsList>
      {examples.map((e) => (
        <TabsContent key={e.language} value={e.language}>
          <CodeBlock code={e.code} filename={e.filename} lineNumbers={false} />
        </TabsContent>
      ))}
    </Tabs>
  )
}

const defaultNav: DocsNavGroup[] = [
  {
    title: 'Getting started',
    pages: [
      { title: 'Introduction', href: '#introduction' },
      { title: 'Quickstart', href: '#quickstart' },
      { title: 'Authentication', href: '#authentication' },
    ],
  },
  {
    title: 'Guides',
    pages: [
      { title: 'Webhooks', href: '#webhooks' },
      { title: 'Pagination', href: '#pagination' },
      { title: 'Errors', href: '#errors' },
      { title: 'Rate limits', href: '#rate-limits' },
    ],
  },
  {
    title: 'SDKs',
    pages: [
      { title: 'JavaScript', href: '#sdk-js' },
      { title: 'Python', href: '#sdk-python' },
    ],
  },
]

const defaultSections: DocsSection[] = [
  {
    id: 'docs-overview',
    title: 'Overview',
    body: (
      <>
        <p>
          Every request to the API carries a secret key. The key tells us which workspace the
          request belongs to and what it is allowed to do.
        </p>
        <Docs01Callout kind="note">
          Test keys start with <code>sk_test_</code> and never touch live data. Use them while you
          build.
        </Docs01Callout>
      </>
    ),
  },
  {
    id: 'docs-create-key',
    title: 'Create a key',
    body: (
      <>
        <p>
          Open Settings, then API keys, and choose Create key. Give it a name you will recognize
          later, like the service that uses it, and pick the scopes it needs.
        </p>
        <Docs01Callout kind="warning">
          The key is shown once. Store it in your secrets manager straight away; we cannot show it
          again.
        </Docs01Callout>
      </>
    ),
  },
  {
    id: 'docs-send-request',
    title: 'Send a request',
    body: (
      <>
        <p>Pass the key as a bearer token in the Authorization header.</p>
        <Docs01Code
          examples={[
            {
              language: 'curl',
              label: 'cURL',
              code: 'curl https://api.example.com/v1/projects \\\n  -H "Authorization: Bearer $API_KEY"',
            },
            {
              language: 'js',
              label: 'JavaScript',
              // biome-ignore lint/suspicious/noTemplateCurlyInString: the snippet is JavaScript source
              code: "const res = await fetch('https://api.example.com/v1/projects', {\n  headers: { Authorization: `Bearer ${process.env.API_KEY}` },\n})\nconst projects = await res.json()",
            },
            {
              language: 'python',
              label: 'Python',
              code: 'import os, requests\n\nres = requests.get(\n    "https://api.example.com/v1/projects",\n    headers={"Authorization": f"Bearer {os.environ[\'API_KEY\']}"},\n)\nprojects = res.json()',
            },
          ]}
        />
        <p>A missing or wrong key answers with 401 and a short message saying which.</p>
      </>
    ),
  },
  {
    id: 'docs-rotate',
    title: 'Rotate keys',
    body: (
      <>
        <p>
          Create the new key first, deploy it, then revoke the old one. Both keep working in
          between, so nothing fails while the change rolls out.
        </p>
        <Docs01Callout kind="tip">
          Name keys after the date you made them, so the oldest is easy to spot.
        </Docs01Callout>
      </>
    ),
  },
  {
    id: 'docs-scopes',
    title: 'Scopes',
    body: (
      <p>
        A key with fewer scopes does less damage if it leaks. Give read only keys to dashboards and
        keep write scopes for the services that need them.
      </p>
    ),
  },
]

const fill = (template: string, values: Record<string, string>) =>
  template.replace(/\{(\w+)\}/g, (_, key: string) => values[key] ?? '')

/** The share of the viewport from the top past which a heading counts as the one being read. */
const READ_AT = 0.3

/**
 * A documentation article: a nav tree of sections on the left, the article with callouts and
 * code in tabs per language, an "On this page" list on the right that follows the scroll,
 * previous and next links, a "Was this helpful?" question and an edit link. The nav folds
 * behind a menu button when narrow, and the page list shows only when there is room.
 */
function Docs01({
  nav = defaultNav,
  current = '#authentication',
  eyebrow = 'Getting started',
  title = 'Authentication',
  description = 'Create a secret key, send it with every request and rotate it without downtime.',
  sections = defaultSections,
  previous = { title: 'Quickstart', href: '#quickstart' },
  next = { title: 'Webhooks', href: '#webhooks' },
  editHref = 'https://github.com/',
  updated = '2026-11-28',
  onFeedback,
  locale,
  labels: labelsProp,
  className,
  ...props
}: Docs01Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const navId = React.useId()
  const [menuOpen, setMenuOpen] = React.useState(false)
  const [closed, setClosed] = React.useState<Set<string>>(() => new Set())
  const [active, setActive] = React.useState(sections[0]?.id)
  const [vote, setVote] = React.useState<boolean | null>(null)
  const body = React.useRef<HTMLDivElement>(null)
  const language = React.useState<string>()
  const date = React.useMemo(
    () =>
      updated
        ? new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(
            new Date(`${updated}T12:00:00`),
          )
        : null,
    [updated, locale],
  )

  // The section being read: the last heading above the reading line. Scroll is caught in the
  // capture phase, so it works whether the page or a panel around the block scrolls.
  React.useEffect(() => {
    const update = () => {
      // Once the end of the article is in view, the last sections can never reach the line, so
      // the last heading on screen wins instead.
      const ended = (body.current?.getBoundingClientRect().bottom ?? Infinity) <= window.innerHeight
      const line = ended ? window.innerHeight : window.innerHeight * READ_AT
      let at = sections[0]?.id
      for (const s of sections) {
        const top = document.getElementById(s.id)?.getBoundingClientRect().top
        if (top !== undefined && top <= line) at = s.id
      }
      setActive(at)
    }
    update()
    document.addEventListener('scroll', update, { capture: true, passive: true })
    window.addEventListener('resize', update)
    return () => {
      document.removeEventListener('scroll', update, { capture: true })
      window.removeEventListener('resize', update)
    }
  }, [sections])

  const toggle = (group: string) =>
    setClosed((prev) => {
      const nextSet = new Set(prev)
      if (!nextSet.delete(group)) nextSet.add(group)
      return nextSet
    })

  const answer = (helpful: boolean) => {
    setVote(helpful)
    onFeedback?.(helpful)
  }

  return (
    <div data-slot="block-docs-01" className={cn('@container w-full', className)} {...props}>
      <div className="mx-auto grid max-w-7xl gap-8 px-6 py-10 @2xl:grid-cols-[12rem_minmax(0,1fr)] @2xl:gap-8 @4xl:grid-cols-[12rem_minmax(0,1fr)_10rem]">
        <div className="@2xl:sticky @2xl:top-20 @2xl:max-h-[calc(100svh-6rem)] @2xl:self-start @2xl:overflow-y-auto">
          <button
            type="button"
            aria-expanded={menuOpen}
            aria-controls={navId}
            onClick={() => setMenuOpen((o) => !o)}
            className={cn(
              touch,
              'inline-flex h-9 items-center gap-2 rounded-lg border px-3 font-medium text-sm outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 @2xl:hidden',
            )}
          >
            <MenuIcon aria-hidden className="size-4" />
            {labels.menu}
          </button>
          <nav
            id={navId}
            aria-label={labels.navigation}
            className={cn('mt-4 @2xl:mt-0 @2xl:block', menuOpen ? 'block' : 'hidden')}
          >
            {nav.map((group) => {
              const open = !closed.has(group.title)
              const listId = `${navId}-${group.title.replace(/\W+/g, '-')}`
              return (
                <div key={group.title} className="mb-4">
                  <button
                    type="button"
                    aria-expanded={open}
                    aria-controls={listId}
                    onClick={() => toggle(group.title)}
                    className={cn(
                      touch,
                      'flex w-full items-center justify-between rounded-md px-2 py-1 font-semibold text-sm outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50',
                    )}
                  >
                    {group.title}
                    <ChevronDownIcon
                      aria-hidden
                      className={cn(
                        'size-4 text-muted-foreground transition-transform duration-(--duration-fast,150ms) motion-reduce:transition-none',
                        !open && '-rotate-90',
                      )}
                    />
                  </button>
                  <ul id={listId} hidden={!open} className="mt-1 ml-2 border-l">
                    {group.pages.map((page) => {
                      const here = page.href === current
                      return (
                        <li key={page.href}>
                          <a
                            href={page.href}
                            aria-current={here ? 'page' : undefined}
                            className={cn(
                              touch,
                              '-ml-px block border-l py-1 pl-3 text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
                              here
                                ? 'border-primary font-medium text-foreground'
                                : 'border-transparent text-muted-foreground hover:border-foreground/30 hover:text-foreground',
                            )}
                          >
                            {page.title}
                          </a>
                        </li>
                      )
                    })}
                  </ul>
                </div>
              )
            })}
          </nav>
        </div>

        <LanguageContext.Provider value={language}>
          <article className="min-w-0">
            {eyebrow != null && <p className="mb-2 font-medium text-primary text-sm">{eyebrow}</p>}
            <h1 className="text-balance text-title">{title}</h1>
            {description != null && (
              <p className="mt-3 text-pretty text-lead text-muted-foreground">{description}</p>
            )}
            <div
              ref={body}
              className="mt-8 text-pretty text-body leading-relaxed [&_code]:rounded [&_code]:bg-muted [&_code]:px-1 [&_code]:font-mono [&_code]:text-[0.9em] [&_figure_code]:bg-transparent [&_figure_code]:p-0 [&_p]:my-4"
            >
              {sections.map((s) => (
                <section key={s.id} aria-labelledby={s.id}>
                  <h2 id={s.id} className="mt-10 scroll-mt-20 font-semibold text-heading">
                    <a
                      href={`#${s.id}`}
                      className="outline-none hover:underline focus-visible:rounded-sm focus-visible:ring-[3px] focus-visible:ring-ring/50"
                    >
                      {s.title}
                    </a>
                  </h2>
                  {s.body}
                </section>
              ))}
            </div>

            <footer className="mt-14 border-t pt-8">
              <div className="flex flex-wrap items-center justify-between gap-4">
                {/* biome-ignore lint/a11y/useSemanticElements: a fieldset would bring a border and a legend to undo */}
                <div role="group" aria-label={labels.helpful} className="flex items-center gap-2">
                  <span className="font-medium text-sm">{labels.helpful}</span>
                  {(
                    [
                      [true, labels.yes, ThumbsUpIcon],
                      [false, labels.no, ThumbsDownIcon],
                    ] as const
                  ).map(([value, text, Icon]) => (
                    <button
                      key={text}
                      type="button"
                      aria-pressed={vote === value}
                      onClick={() => answer(value)}
                      className={cn(
                        touch,
                        'inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-sm outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-pressed:border-primary aria-pressed:bg-primary/10',
                      )}
                    >
                      <Icon aria-hidden className="size-3.5" />
                      {text}
                    </button>
                  ))}
                  <span role="status" className="text-muted-foreground text-sm">
                    {vote !== null && labels.thanks}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-muted-foreground text-sm">
                  {date && <span>{fill(labels.updated, { date })}</span>}
                  {editHref && (
                    <a
                      href={editHref}
                      className={cn(
                        touch,
                        'inline-flex items-center gap-1.5 underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:rounded-sm focus-visible:ring-[3px] focus-visible:ring-ring/50',
                      )}
                    >
                      <PencilIcon aria-hidden className="size-3.5" />
                      {labels.edit}
                    </a>
                  )}
                </div>
              </div>

              {(previous || next) && (
                <nav
                  aria-label={`${labels.previous} / ${labels.next}`}
                  className="mt-8 grid gap-3 @md:grid-cols-2"
                >
                  {previous && (
                    <PageLink link={previous} label={labels.previous} direction="previous" />
                  )}
                  {next && <PageLink link={next} label={labels.next} direction="next" />}
                </nav>
              )}
            </footer>
          </article>
        </LanguageContext.Provider>

        <nav aria-label={labels.onThisPage} className="sticky top-20 hidden self-start @4xl:block">
          <p className="mb-3 font-semibold text-sm">{labels.onThisPage}</p>
          <ul className="border-l">
            {sections.map((s) => {
              const on = s.id === active
              return (
                <li key={s.id}>
                  <a
                    href={`#${s.id}`}
                    aria-current={on ? 'location' : undefined}
                    className={cn(
                      touch,
                      '-ml-px block border-l py-1 pl-3 text-sm outline-none transition-colors duration-(--duration-fast,150ms) focus-visible:ring-[3px] focus-visible:ring-ring/50',
                      on
                        ? 'border-primary text-foreground'
                        : 'border-transparent text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {s.title}
                  </a>
                </li>
              )
            })}
          </ul>
        </nav>
      </div>
    </div>
  )
}

function PageLink({
  link,
  label,
  direction,
}: {
  link: DocsPageLink
  label: string
  direction: 'previous' | 'next'
}) {
  const next = direction === 'next'
  const Icon = next ? ArrowRightIcon : ArrowLeftIcon
  return (
    <a
      href={link.href}
      rel={next ? 'next' : 'prev'}
      className={cn(
        'group/link flex flex-col gap-1 rounded-xl border p-4 outline-none transition-colors hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50',
        next && '@md:col-start-2 @md:items-end @md:text-right',
      )}
    >
      <span className="inline-flex items-center gap-1 text-muted-foreground text-sm">
        {!next && <Icon aria-hidden className="size-3.5" />}
        {label}
        {next && <Icon aria-hidden className="size-3.5" />}
      </span>
      <span className="font-medium">{link.title}</span>
    </a>
  )
}

export { Docs01, Docs01Callout, Docs01Code }
