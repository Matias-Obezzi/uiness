'use client'

import { ClockIcon, ListIcon, MailIcon } from 'lucide-react'
import * as React from 'react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { CopyButton } from '@/components/ui/copy-button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { cn } from '@/lib/utils'

export interface ArticleSection {
  /** Unique, used for the heading's anchor. */
  id: string
  heading: string
  /** Paragraphs, lists, figures. Put `<Blog03Note id="…" />` after a claim to cite a footnote. */
  body: React.ReactNode
}

export interface ArticleFootnote {
  id: string
  content: React.ReactNode
}

export interface ArticleAuthor {
  name: string
  role?: string
  image?: string
  /** A line or two about them, shown at the end of the article. */
  bio?: React.ReactNode
}

export interface Blog03Labels {
  contents: string
  /** `{minutes}` is replaced. */
  readingTime: string
  share: string
  copyLink: string
  copied: string
  email: string
  /** `{n}` is replaced. Names a footnote marker for screen readers. */
  note: string
  notes: string
  /** Names the link from a note back to where it was cited. */
  backToText: string
  writtenBy: string
}

export interface Blog03Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** The section it runs in, above the title. `null` hides it. */
  category?: React.ReactNode | null
  title?: string
  /** The standfirst under the title. `null` hides it. */
  dek?: React.ReactNode | null
  author?: ArticleAuthor
  /** ISO day, like `2026-10-02`. */
  date?: string
  cover?: { src: string; alt: string; caption?: React.ReactNode }
  sections?: ArticleSection[]
  /** Numbered in this order. Cite one in a body with `<Blog03Note id />`. */
  footnotes?: ArticleFootnote[]
  /** Minutes to read. Left out, it is estimated from the words in the sections. */
  readingTime?: number
  /** The address to share. Left out, the page's own address at the moment of sharing. */
  shareUrl?: string
  /** Locale for the date. Defaults to the browser's. */
  locale?: string
  labels?: Partial<Blog03Labels>
}

const defaultLabels: Blog03Labels = {
  contents: 'On this page',
  readingTime: '{minutes} min read',
  share: 'Share',
  copyLink: 'Copy link',
  copied: 'Link copied',
  email: 'Email',
  note: 'Note {n}',
  notes: 'Notes',
  backToText: 'Back to text',
  writtenBy: 'Written by',
}

const NotesContext = React.createContext<{
  footnotes: ArticleFootnote[]
  prefix: string
  label: (n: number) => string
}>({ footnotes: [], prefix: '', label: (n) => String(n) })

/**
 * A footnote marker for a `Blog03` body: a small number that opens the note in a popover, so
 * readers can check a source without losing their place. The note is also listed at the end.
 */
function Blog03Note({ id }: { id: string }) {
  const { footnotes, prefix, label } = React.useContext(NotesContext)
  const index = footnotes.findIndex((f) => f.id === id)
  const note = footnotes[index]
  if (!note) return null
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          id={`${prefix}-ref-${id}`}
          aria-label={label(index + 1)}
          className="relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))] mx-0.5 inline-flex h-4 min-w-4 -translate-y-1.5 items-center justify-center rounded-sm bg-primary/10 px-1 font-semibold text-[0.65rem] text-primary tabular-nums leading-none outline-none transition-colors hover:bg-primary hover:text-primary-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 data-[state=open]:bg-primary data-[state=open]:text-primary-foreground"
        >
          {index + 1}
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-80 max-w-[calc(100vw-2rem)] text-pretty text-sm leading-relaxed">
        <span className="mr-1.5 font-semibold tabular-nums">{index + 1}.</span>
        {note.content}
      </PopoverContent>
    </Popover>
  )
}

/** The plain text of a React tree, to count its words. Components other than DOM tags count by their children. */
export function textOf(node: React.ReactNode): string {
  if (node == null || typeof node === 'boolean') return ''
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(textOf).join(' ')
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) return textOf(node.props.children)
  return ''
}

/** Minutes to read some words at about 230 a minute, never less than one. */
export function readingMinutes(text: string, perMinute = 230) {
  const words = text.trim().split(/\s+/).filter(Boolean).length
  return Math.max(1, Math.round(words / perMinute))
}

/** Share of the viewport from the top past which a section counts as the one being read. */
const READ_AT = 0.3

const fill = (template: string, values: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ''))

const toDay = (iso: string) => {
  const [y = 1970, m = 1, d = 1] = iso.slice(0, 10).split('-').map(Number)
  return new Date(y, m - 1, d)
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((part) => part.charAt(0))
    .slice(0, 2)
    .join('')
    .toUpperCase()

const defaultFootnotes: ArticleFootnote[] = [
  {
    id: 'survey',
    content: 'From our 2026 reader survey: 2,140 answers, collected over two weeks in May.',
  },
  {
    id: 'skim',
    content:
      'Eye-tracking studies keep finding the same F-shaped pattern: people read the first lines, then scan down the left edge.',
  },
  {
    id: 'measure',
    content:
      'Roughly 60 to 75 characters a line. Longer and the eye loses the start of the next line; shorter and it hops too often.',
  },
]

const defaultSections: ArticleSection[] = [
  {
    id: 'why',
    heading: 'Why long reads still win',
    body: (
      <>
        <p>
          Every year someone declares the long article dead, and every year our longest pieces are
          the ones people finish, save and send to a friend. Two thirds of readers told us they
          prefer one deep story to five short ones.
          <Blog03Note id="survey" />
        </p>
        <p>
          The catch is that a long read has to earn every screen. Nobody owes a writer their
          attention, and a wall of grey text is an easy reason to close the tab.
        </p>
      </>
    ),
  },
  {
    id: 'scan',
    heading: 'Design for the skim first',
    body: (
      <>
        <p>
          Most people skim before they commit.
          <Blog03Note id="skim" /> Headings that say something, a standfirst that makes a promise
          and pull quotes that stand on their own let a skimmer decide in seconds that the piece is
          worth their evening.
        </p>
        <blockquote className="border-primary border-l-2 pl-5 font-serif text-xl italic leading-snug">
          A heading is a promise. The paragraph under it has to keep it.
        </blockquote>
        <p>
          A table of contents helps too, as long as it stays in view and shows where you are, so the
          length feels like a map rather than a mountain.
        </p>
      </>
    ),
  },
  {
    id: 'type',
    heading: 'Let the type do the work',
    body: (
      <>
        <p>
          Comfortable reading is mostly measure and rhythm: lines that are not too long,
          <Blog03Note id="measure" /> generous line height, and paragraphs short enough to breathe.
        </p>
        <p>
          Keep asides out of the main line. Footnotes that open in place let curious readers check a
          source and come straight back, while everyone else reads on.
        </p>
      </>
    ),
  },
  {
    id: 'end',
    heading: 'End with somewhere to go',
    body: (
      <p>
        The last paragraph is not the end of the visit. Tell readers who wrote the piece, make it
        easy to share, and point at the next thing worth their time.
      </p>
    ),
  },
]

/**
 * An article page built for reading: a bar along the top fills as you read, a table of contents
 * stays beside the text and marks the section you are in, footnotes open in a popover where they
 * are cited and are listed again at the end, and share links sit under the contents. The reading
 * time is worked out from the words unless you give it. The contents fold into a disclosure when
 * narrow.
 */
function Blog03({
  category = 'Design',
  title = 'How to write a long read people finish',
  dek = 'Length is not the problem. Here is what keeps readers going to the last line, from the stories our readers finished most.',
  author = {
    name: 'Maya Okafor',
    role: 'Features editor',
    bio: 'Maya edits the long reads and still reads every footnote.',
  },
  date = '2026-10-02',
  cover = {
    src: '/img/gallery-2.png',
    alt: 'An open notebook beside a cup of coffee',
    caption: 'The first draft is always too long. The second is usually too short.',
  },
  sections = defaultSections,
  footnotes = defaultFootnotes,
  readingTime,
  shareUrl,
  locale,
  labels: labelsProp,
  className,
  ...props
}: Blog03Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const headingId = React.useId()
  const reduced = useReducedMotion()
  const bodyRef = React.useRef<HTMLDivElement>(null)
  const barRef = React.useRef<HTMLDivElement>(null)
  const headings = React.useRef<(HTMLElement | null)[]>([])
  const [active, setActive] = React.useState(0)

  const minutes = readingTime ?? readingMinutes(textOf(sections.map((s) => s.body)))
  const notes = React.useMemo(
    () => ({ footnotes, prefix: headingId, label: (n: number) => fill(labels.note, { n }) }),
    [footnotes, headingId, labels.note],
  )

  // One listener drives both the bar (written straight to the DOM, it changes every frame)
  // and the section marked in the contents.
  React.useEffect(() => {
    let frame = 0
    const update = () => {
      frame = 0
      const line = window.innerHeight * READ_AT
      const body = bodyRef.current
      if (body && barRef.current) {
        const box = body.getBoundingClientRect()
        // Empty when the text reaches the reading line, full when its end reaches the bottom.
        const span = Math.max(1, box.height - (window.innerHeight - line))
        const read = Math.min(1, Math.max(0, (line - box.top) / span))
        barRef.current.style.transform = `scaleX(${read})`
      }
      let at = 0
      headings.current.forEach((el, i) => {
        if (el && el.getBoundingClientRect().top <= line) at = i
      })
      setActive(at)
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
    }
  }, [])

  const go = (i: number) => {
    const heading = headings.current[i]
    heading?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' })
    heading?.focus({ preventScroll: true })
    setActive(i)
  }

  const anchor = (id: string) => `${headingId}-${id}`

  const contents = (
    <ol className="flex flex-col border-l">
      {sections.map((section, i) => (
        <li key={section.id}>
          <a
            href={`#${anchor(section.id)}`}
            aria-current={i === active ? 'location' : undefined}
            onClick={(e) => {
              e.preventDefault()
              go(i)
            }}
            className="relative -ml-px block border-transparent border-l-2 py-1.5 pl-4 text-muted-foreground text-sm outline-none transition-colors duration-(--duration-normal,200ms) hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-[current]:border-primary aria-[current]:font-medium aria-[current]:text-foreground motion-reduce:transition-none"
          >
            {section.heading}
          </a>
        </li>
      ))}
    </ol>
  )

  const share = (
    <div className="flex flex-wrap items-center gap-2">
      <CopyButton
        variant="outline"
        size="sm"
        value={() => shareUrl ?? window.location.href}
        label={labels.copyLink}
        copiedLabel={labels.copied}
      >
        {labels.copyLink}
      </CopyButton>
      {[
        {
          label: 'X',
          href: (url: string) =>
            `https://x.com/intent/post?url=${encodeURIComponent(url)}&text=${encodeURIComponent(title)}`,
        },
        {
          label: 'LinkedIn',
          href: (url: string) =>
            `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`,
        },
        {
          label: labels.email,
          icon: <MailIcon aria-hidden className="size-3.5" />,
          href: (url: string) =>
            `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(url)}`,
        },
      ].map((target) => (
        <a
          key={target.label}
          href={target.href(shareUrl ?? '')}
          target={target.href('').startsWith('mailto:') ? undefined : '_blank'}
          rel="noreferrer"
          // Without a fixed address, share the one the reader is on when they click.
          onClick={(e) => {
            if (!shareUrl) e.currentTarget.href = target.href(window.location.href)
          }}
          className="relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))] inline-flex h-8 items-center gap-1.5 rounded-md border bg-background px-3 font-medium text-sm outline-none transition-colors hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          {target.icon}
          {target.label}
        </a>
      ))}
    </div>
  )

  return (
    <section
      data-slot="block-blog-03"
      aria-labelledby={headingId}
      className={cn('@container relative w-full', className)}
      {...props}
    >
      <div aria-hidden className="sticky top-0 z-20 h-1 bg-muted/60">
        <div
          ref={barRef}
          data-slot="blog-03-progress"
          className="h-full origin-left bg-primary [transform:scaleX(0)]"
        />
      </div>

      <article className="mx-auto max-w-5xl px-6 py-12 @3xl:py-20">
        <header className="mx-auto max-w-3xl text-center">
          {category != null && (
            <p className="font-semibold text-eyebrow text-primary uppercase">{category}</p>
          )}
          <h2 id={headingId} className="mt-4 text-balance font-serif text-title @3xl:text-display">
            {title}
          </h2>
          {dek != null && <p className="mt-5 text-pretty text-lead text-muted-foreground">{dek}</p>}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-x-5 gap-y-3 text-caption text-muted-foreground">
            <span className="flex items-center gap-2.5">
              <Avatar className="size-8">
                {author.image && <AvatarImage src={author.image} alt="" />}
                <AvatarFallback className="text-[0.65rem]">{initials(author.name)}</AvatarFallback>
              </Avatar>
              <span className="font-medium text-foreground">{author.name}</span>
            </span>
            <time dateTime={date}>
              {new Intl.DateTimeFormat(locale, { dateStyle: 'long' }).format(toDay(date))}
            </time>
            <span className="inline-flex items-center gap-1">
              <ClockIcon aria-hidden className="size-3.5" />
              {fill(labels.readingTime, { minutes })}
            </span>
          </div>
        </header>

        {cover && (
          <figure className="mt-10 @3xl:mt-14">
            <img
              src={cover.src}
              alt={cover.alt}
              className="aspect-[21/9] w-full rounded-2xl bg-muted object-cover"
            />
            {cover.caption && (
              <figcaption className="mt-3 text-center text-caption text-muted-foreground">
                {cover.caption}
              </figcaption>
            )}
          </figure>
        )}

        <div className="mt-10 grid gap-10 @4xl:mt-14 @4xl:grid-cols-[13rem_minmax(0,1fr)] @4xl:gap-16">
          <aside className="@4xl:sticky @4xl:top-10 @4xl:self-start">
            <details className="group rounded-xl border @4xl:hidden">
              <summary className="flex cursor-pointer list-none items-center gap-2 rounded-xl px-4 py-3 font-medium text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
                <ListIcon aria-hidden className="size-4 text-muted-foreground" />
                {labels.contents}
              </summary>
              <nav aria-label={labels.contents} className="px-4 pb-4">
                {contents}
              </nav>
            </details>
            <nav aria-label={labels.contents} className="hidden @4xl:block">
              <p className="mb-3 font-semibold text-eyebrow text-muted-foreground uppercase">
                {labels.contents}
              </p>
              {contents}
            </nav>
            <div className="mt-8 hidden @4xl:block">
              <p className="mb-3 font-semibold text-eyebrow text-muted-foreground uppercase">
                {labels.share}
              </p>
              {share}
            </div>
          </aside>

          <NotesContext.Provider value={notes}>
            <div ref={bodyRef} className="max-w-[42rem]">
              {sections.map((section, i) => (
                <section
                  key={section.id}
                  aria-labelledby={anchor(section.id)}
                  className="mt-10 first:mt-0"
                >
                  <h3
                    id={anchor(section.id)}
                    ref={(el) => {
                      headings.current[i] = el
                    }}
                    tabIndex={-1}
                    className="scroll-mt-10 text-balance text-heading outline-none"
                  >
                    {section.heading}
                  </h3>
                  <div className="mt-4 flex flex-col gap-5 text-pretty text-body text-foreground/90 leading-relaxed @3xl:text-lg">
                    {section.body}
                  </div>
                </section>
              ))}

              {footnotes.length > 0 && (
                <section aria-labelledby={`${headingId}-notes`} className="mt-14 border-t pt-8">
                  <h3 id={`${headingId}-notes`} className="font-semibold text-eyebrow uppercase">
                    {labels.notes}
                  </h3>
                  <ol className="mt-4 flex flex-col gap-3 text-muted-foreground text-sm">
                    {footnotes.map((note, i) => (
                      <li key={note.id} className="flex gap-3">
                        <span className="w-5 shrink-0 font-semibold text-foreground tabular-nums">
                          {i + 1}.
                        </span>
                        <span className="text-pretty">
                          {note.content}{' '}
                          <a
                            href={`#${headingId}-ref-${note.id}`}
                            aria-label={labels.backToText}
                            className="rounded-sm text-primary outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50"
                          >
                            ↩
                          </a>
                        </span>
                      </li>
                    ))}
                  </ol>
                </section>
              )}

              <div className="mt-10 @4xl:hidden">
                <p className="mb-3 font-semibold text-eyebrow text-muted-foreground uppercase">
                  {labels.share}
                </p>
                {share}
              </div>

              <div className="mt-12 flex gap-4 rounded-2xl border bg-muted/40 p-6">
                <Avatar className="size-12">
                  {author.image && <AvatarImage src={author.image} alt="" />}
                  <AvatarFallback>{initials(author.name)}</AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <p className="text-caption text-muted-foreground">{labels.writtenBy}</p>
                  <p className="font-semibold">
                    {author.name}
                    {author.role && (
                      <span className="font-normal text-muted-foreground"> · {author.role}</span>
                    )}
                  </p>
                  {author.bio && (
                    <p className="mt-1 text-pretty text-muted-foreground text-sm">{author.bio}</p>
                  )}
                </div>
              </div>
            </div>
          </NotesContext.Provider>
        </div>
      </article>
    </section>
  )
}

export { Blog03, Blog03Note }
