'use client'

import { CalendarIcon, ClockIcon, PencilLineIcon } from 'lucide-react'
import * as React from 'react'
import { AvatarGroup } from '@/components/ui/avatar-group'
import { Button } from '@/components/ui/button'
import { CopyButton } from '@/components/ui/copy-button'
import { cn } from '@/lib/utils'

export interface ArticleAuthor {
  name: string
  image?: string
}

export interface PageHeader04Labels {
  by: string
  copyLink: string
  copied: string
  edit: string
  /** `{date}` is replaced. */
  updated: string
  /** `{minutes}` is replaced. */
  readingTime: string
  /** `{minutes}` is replaced. */
  minutesLeft: string
  finished: string
}

export interface PageHeader04Props
  extends Omit<React.ComponentProps<'section'>, 'title' | 'children'> {
  /** The eyebrow above the title, like `Guides`. `null` hides it. */
  category?: { label: string; href: string } | null
  title?: string
  /** The opening line under the title. `null` hides it. */
  description?: React.ReactNode | null
  authors?: ArticleAuthor[]
  /** ISO day, like `2026-11-04`. */
  published?: string
  /** ISO day of the last edit. `null` hides it. */
  updated?: string | null
  /** Minutes to read the whole piece. It also counts down in the pill while reading. */
  readingTime?: number
  /** A wide picture under the header. `null` hides it. */
  image?: { src: string; alt: string; caption?: string } | null
  /** The link that Copy link copies. Default the address of the page. */
  url?: string
  /** Where Edit goes, like the file on GitHub. `null` hides the button. */
  editHref?: string | null
  /** Gives the block a scroll box of this height to read inside. `null` uses the page. */
  height?: string | null
  locale?: string
  labels?: Partial<PageHeader04Labels>
  /** The article. Default a few paragraphs to scroll. */
  children?: React.ReactNode
}

const defaultLabels: PageHeader04Labels = {
  by: 'By',
  copyLink: 'Copy link',
  copied: 'Link copied',
  edit: 'Edit on GitHub',
  updated: 'Updated {date}',
  readingTime: '{minutes} min read',
  minutesLeft: '{minutes} min left',
  finished: 'Finished',
}

/** `2026-11-04` at local midnight: `new Date` alone reads it as UTC and can land a day early. */
const localDay = (iso: string) => {
  const [y = 0, m = 1, d = 1] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}

const RING = 2 * Math.PI * 9

/**
 * An article or docs header: a category, a large title and an opening line, the authors with
 * the dates and reading time, and a row to copy the link or edit the page. While you read, a
 * pill at the bottom counts down the minutes left with a ring that fills, and says when you are
 * done. It works inside its own scroll box or on the page.
 */
function PageHeader04({
  category = { label: 'Guides', href: '#' },
  title = 'Designing motion that respects the reader',
  description = 'Animation should explain, not decorate. A field guide to timing, easing and the people who switch it all off.',
  authors = [{ name: 'Maya Chen' }, { name: 'Leo Park' }],
  published = '2026-11-04',
  updated = '2026-12-01',
  readingTime = 6,
  image = { src: '/img/photos/fog-lake.jpg', alt: 'Fog over a still lake at dusk' },
  url,
  editHref = '#',
  height = '36rem',
  locale,
  labels: labelsProp,
  children,
  className,
  style,
  ...props
}: PageHeader04Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const headingId = React.useId()
  const scrollRef = React.useRef<HTMLElement>(null)
  const pillRef = React.useRef<HTMLDivElement>(null)
  // null until the reader starts, then the whole minutes left, 0 when done.
  const [left, setLeft] = React.useState<number | null>(null)
  const date = new Intl.DateTimeFormat(locale, { dateStyle: 'medium' })
  const names = new Intl.ListFormat(locale, { type: 'conjunction' }).format(
    authors.map((a) => a.name),
  )

  // One listener reads how far through the block the reader is: the ring takes it as a CSS
  // variable, and the text only re-renders when the whole minute changes.
  React.useEffect(() => {
    const box = scrollRef.current
    if (!box) return
    const scroller: HTMLElement | Window = height ? box : window
    let frame = 0
    const update = () => {
      frame = 0
      let progress: number
      if (height) {
        const max = box.scrollHeight - box.clientHeight
        progress = max > 0 ? box.scrollTop / max : 0
      } else {
        const rect = box.getBoundingClientRect()
        const max = rect.height - window.innerHeight
        progress = max > 0 ? -rect.top / max : 0
      }
      progress = Math.min(Math.max(progress, 0), 1)
      pillRef.current?.style.setProperty('--read', progress.toFixed(3))
      const next =
        progress < 0.03 ? null : progress > 0.98 ? 0 : Math.ceil(readingTime * (1 - progress))
      setLeft(next)
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    scroller.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      scroller.removeEventListener('scroll', onScroll)
    }
  }, [height, readingTime])

  return (
    <section
      ref={scrollRef}
      data-slot="block-page-header-04"
      aria-labelledby={headingId}
      className={cn(
        '@container relative w-full',
        height && 'overflow-y-auto overscroll-contain',
        className,
      )}
      style={height ? { height, ...style } : style}
      {...props}
    >
      <header className="mx-auto flex max-w-3xl flex-col items-start px-6 pt-10 @3xl:pt-16">
        {category && (
          <a
            href={category.href}
            className="relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))] rounded-full bg-primary/10 px-3 py-1 font-medium text-primary text-sm outline-none transition-colors hover:bg-primary/15 focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            {category.label}
          </a>
        )}
        <h1 id={headingId} className="mt-4 text-balance text-display">
          {title}
        </h1>
        {description != null && (
          <p className="mt-4 text-pretty text-lg text-muted-foreground @3xl:text-xl">
            {description}
          </p>
        )}

        <div className="mt-6 flex w-full flex-wrap items-center gap-x-6 gap-y-3 border-y py-4 text-sm">
          {authors.length > 0 && (
            <div className="flex items-center gap-3">
              <AvatarGroup items={authors.map((a) => ({ name: a.name, src: a.image }))} max={3} />
              <span>
                <span className="text-muted-foreground">{labels.by} </span>
                <span className="font-medium">{names}</span>
              </span>
            </div>
          )}
          <ul className="flex flex-wrap items-center gap-x-4 gap-y-1 text-muted-foreground">
            <li className="flex items-center gap-1.5">
              <CalendarIcon aria-hidden className="size-4" />
              <time dateTime={published}>{date.format(localDay(published))}</time>
            </li>
            {updated && (
              <li>
                <time dateTime={updated}>
                  {labels.updated.replace('{date}', date.format(localDay(updated)))}
                </time>
              </li>
            )}
            <li className="flex items-center gap-1.5">
              <ClockIcon aria-hidden className="size-4" />
              {labels.readingTime.replace('{minutes}', String(readingTime))}
            </li>
          </ul>
          <div className="flex flex-wrap items-center gap-2 @3xl:ml-auto">
            <CopyButton
              value={url ?? (() => window.location.href)}
              variant="outline"
              size="sm"
              copiedLabel={labels.copied}
            >
              {labels.copyLink}
            </CopyButton>
            {editHref && (
              <Button asChild variant="ghost" size="sm">
                <a href={editHref}>
                  <PencilLineIcon aria-hidden />
                  {labels.edit}
                </a>
              </Button>
            )}
          </div>
        </div>
      </header>

      {image && (
        <figure className="mx-auto mt-8 max-w-5xl px-6">
          <img
            src={image.src}
            alt={image.alt}
            className="aspect-[2/1] w-full rounded-2xl object-cover"
          />
          {image.caption && (
            <figcaption className="mt-2 text-center text-muted-foreground text-sm">
              {image.caption}
            </figcaption>
          )}
        </figure>
      )}

      <div className="mx-auto max-w-3xl px-6 py-10">{children ?? <DemoArticle />}</div>

      {/* At the end of the block, so it stays pinned to the bottom for the whole read. A
          picture of the countdown: the reading time is already stated as text above. */}
      <div className="pointer-events-none sticky bottom-4 z-(--z-sticky,40) h-0">
        <div
          ref={pillRef}
          aria-hidden
          data-slot="page-header-reading"
          data-state={left === null ? 'idle' : 'reading'}
          className="absolute right-4 bottom-0 flex translate-y-2 items-center gap-2 rounded-full border bg-background/90 py-1.5 pr-3.5 pl-1.5 font-medium text-sm opacity-0 shadow-lg backdrop-blur-md transition-[opacity,translate] duration-(--duration-slow,300ms) ease-(--easing-emphasized,ease-out) data-[state=reading]:translate-y-0 data-[state=reading]:opacity-100 motion-reduce:transition-none"
        >
          <svg aria-hidden viewBox="0 0 24 24" className="size-6 -rotate-90">
            <circle cx="12" cy="12" r="9" fill="none" strokeWidth="3" className="stroke-muted" />
            <circle
              cx="12"
              cy="12"
              r="9"
              fill="none"
              strokeWidth="3"
              strokeLinecap="round"
              strokeDasharray={RING}
              className="stroke-primary"
              style={{ strokeDashoffset: `calc(${RING} * (1 - var(--read, 0)))` }}
            />
          </svg>
          <span className="tabular-nums">
            {left === 0
              ? labels.finished
              : labels.minutesLeft.replace('{minutes}', String(left ?? readingTime))}
          </span>
        </div>
      </div>
    </section>
  )
}

/** Paragraphs to scroll through in the preview, so the countdown has something to count. */
function DemoArticle() {
  return (
    <div className="flex flex-col gap-4">
      {Array.from({ length: 6 }, (_, i) => (
        <div
          // biome-ignore lint/suspicious/noArrayIndexKey: placeholders without identity
          key={i}
          className="flex flex-col gap-2.5"
        >
          {i % 2 === 0 && <span className="mt-4 mb-1 h-4 w-1/3 rounded-full bg-muted" />}
          <span className="h-2.5 w-full rounded-full bg-muted/70" />
          <span className="h-2.5 w-full rounded-full bg-muted/70" />
          <span className="h-2.5 w-11/12 rounded-full bg-muted/70" />
          <span className="h-2.5 w-3/5 rounded-full bg-muted/70" />
        </div>
      ))}
    </div>
  )
}

export { PageHeader04 }
