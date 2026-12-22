'use client'

import { ArrowRightIcon, SparklesIcon } from 'lucide-react'
import * as React from 'react'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { ScrollArea } from '@/components/ui/scroll-area'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { cn } from '@/lib/utils'

export interface WhatsNewItem {
  /** Unique, passed back to `onReact`. */
  id: string
  /** When it shipped, ISO. Items newer than `lastSeen` count as unread. */
  date: string
  /** A short kind shown above the title, like `New` or `Fixed`. */
  tag?: string
  title: string
  summary?: React.ReactNode
  /** A picture of it, shown above the title. */
  image?: { src: string; alt: string }
  /** How many people reacted with each emoji so far, not counting the viewer. */
  reactions?: Record<string, number>
  href?: string
}

export interface Changelog03Labels {
  /** The trigger and the panel's heading. */
  title: string
  /** Read after the trigger's name. */
  unread: (count: number) => string
  /** Read before an item that was new when the panel opened. */
  unreadItem: string
  /** The link on an item with `href`. */
  learnMore: string
  /** The link at the bottom of the panel. */
  viewAll: string
  /** Name of an emoji button. */
  react: (emoji: string, count: number) => string
  /** Shown when there are no items. */
  empty: string
}

export interface Changelog03Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** The product name at the left of the bar. */
  brand?: React.ReactNode
  /** Newest first. */
  items?: WhatsNewItem[]
  /**
   * ISO time the viewer last opened the panel; newer items get a dot. Leave it out and every
   * item is unread. Store what `onSeen` gives you and pass it back next visit.
   */
  lastSeen?: string
  /** Called with the newest item's date when the panel opens. */
  onSeen?: (date: string) => void
  /** The emoji offered under each item. */
  emojis?: string[]
  /** Called when the viewer adds or takes back a reaction. */
  onReact?: (id: string, emoji: string, added: boolean) => void
  /** Where "View all updates" goes. `null` hides it. */
  allHref?: string | null
  /** What sits under the bar, your app. Defaults to a placeholder. */
  children?: React.ReactNode
  /** Locale for the dates. Defaults to the browser's. */
  locale?: string
  labels?: Partial<Changelog03Labels>
}

const defaultItems: WhatsNewItem[] = [
  {
    id: 'ai-summaries',
    date: '2026-12-18',
    tag: 'New',
    title: 'Summaries for long threads',
    summary: 'Catch up on a thread of any length with a five line summary at the top.',
    image: { src: '/img/gallery-4.png', alt: 'A thread with a summary card pinned above it' },
    reactions: { '🎉': 24, '❤️': 11, '👀': 6 },
    href: '#',
  },
  {
    id: 'offline',
    date: '2026-12-11',
    tag: 'Improved',
    title: 'Work offline, sync later',
    summary: 'Edits made on a plane are saved and merge when you are back online.',
    reactions: { '🎉': 9, '❤️': 4 },
    href: '#',
  },
  {
    id: 'export-fix',
    date: '2026-11-27',
    tag: 'Fixed',
    title: 'Exports keep their formatting',
    summary: 'Tables and code blocks look the same in PDF as on screen.',
    reactions: { '👀': 2 },
  },
  {
    id: 'shortcuts',
    date: '2026-11-14',
    tag: 'New',
    title: 'Keyboard shortcuts you can change',
    summary: 'Remap any shortcut from settings.',
  },
]

const defaultLabels: Changelog03Labels = {
  title: 'What’s new',
  unread: (count) => (count === 1 ? '1 unread update' : `${count} unread updates`),
  unreadItem: 'Unread',
  learnMore: 'Learn more',
  viewAll: 'View all updates',
  react: (emoji, count) => `React with ${emoji}, ${count}`,
  empty: 'Nothing new yet.',
}

const touch =
  'relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))]'
const focus = 'outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50'

/** Tag colours by the usual words; anything else gets the muted one. */
const tagTone: Record<string, string> = {
  new: 'text-emerald-700 dark:text-emerald-400',
  improved: 'text-sky-700 dark:text-sky-400',
  fixed: 'text-amber-700 dark:text-amber-400',
}

/** `2026-09-28` read as a calendar day, not as midnight UTC, so it never slips a day. */
const toDay = (iso: string) => {
  const [y = 1970, m = 1, d = 1] = iso.slice(0, 10).split('-').map(Number)
  return new Date(y, m - 1, d)
}

/**
 * The "What's new" button of an app bar, with a dot and a count for updates the viewer has not
 * seen. It opens a panel of recent updates, each with a picture, a link and emoji reactions.
 * The unread dots stay on the items while the panel is open, so the viewer can tell which ones
 * are new, and clear the next time.
 */
function Changelog03({
  brand = 'Acme',
  items = defaultItems,
  lastSeen,
  onSeen,
  emojis = ['🎉', '❤️', '👀'],
  onReact,
  allHref = '#',
  children,
  locale,
  labels: labelsProp,
  className,
  ...props
}: Changelog03Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const reduced = useReducedMotion()
  const [seen, setSeen] = React.useState(lastSeen ?? '')
  // What was unread when the panel opened, so the dots outlive the moment they are seen.
  const [fresh, setFresh] = React.useState<string[]>([])
  const [mine, setMine] = React.useState<Record<string, string[]>>({})
  const unread = items.filter((item) => item.date > seen)
  const dayFormat = React.useMemo(
    () => new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric' }),
    [locale],
  )

  const onOpenChange = (open: boolean) => {
    if (!open || unread.length === 0) return
    const newest = unread.reduce((max, item) => (item.date > max ? item.date : max), seen)
    setFresh(unread.map((item) => item.id))
    setSeen(newest)
    onSeen?.(newest)
  }

  const react = (id: string, emoji: string, button: HTMLElement) => {
    const added = !mine[id]?.includes(emoji)
    setMine((all) => ({
      ...all,
      [id]: added ? [...(all[id] ?? []), emoji] : (all[id] ?? []).filter((e) => e !== emoji),
    }))
    // WAAPI, so there is no keyframe to ship; jsdom simply skips it.
    if (added && !reduced) {
      button.firstElementChild?.animate?.(
        [{ transform: 'scale(1)' }, { transform: 'scale(1.4)' }, { transform: 'scale(1)' }],
        { duration: 300, easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)' },
      )
    }
    onReact?.(id, emoji, added)
  }

  return (
    <section
      data-slot="block-changelog-03"
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-6xl px-4 py-10 @3xl:px-6">
        <div className="overflow-hidden rounded-2xl border bg-background shadow-sm">
          <div className="flex h-14 items-center gap-3 border-b px-4">
            <span className="font-semibold">{brand}</span>
            <div className="ml-auto flex items-center gap-2">
              <Popover onOpenChange={onOpenChange}>
                <PopoverTrigger
                  className={cn(
                    touch,
                    focus,
                    'inline-flex h-9 items-center gap-2 rounded-full border bg-background px-3 font-medium text-sm shadow-xs transition-colors hover:bg-accent data-[state=open]:bg-accent',
                  )}
                >
                  <SparklesIcon aria-hidden className="size-4 text-primary" />
                  <span className="hidden @sm:inline">{labels.title}</span>
                  <span className="sr-only @sm:hidden">{labels.title}</span>
                  {unread.length > 0 && (
                    <span className="relative flex">
                      <span
                        aria-hidden
                        className="absolute inset-0 animate-ping rounded-full bg-primary/60 motion-reduce:hidden"
                      />
                      <span
                        aria-hidden
                        className="relative min-w-5 rounded-full bg-primary px-1.5 text-center text-primary-foreground text-xs tabular-nums leading-5"
                      >
                        {unread.length}
                      </span>
                      <span className="sr-only">, {labels.unread(unread.length)}</span>
                    </span>
                  )}
                </PopoverTrigger>
                <PopoverContent
                  align="end"
                  sideOffset={8}
                  aria-label={labels.title}
                  className="w-[min(24rem,calc(100vw-2rem))] p-0"
                >
                  <div className="flex items-center gap-2 border-b px-4 py-3">
                    <SparklesIcon aria-hidden className="size-4 text-primary" />
                    <p className="font-semibold text-sm">{labels.title}</p>
                  </div>
                  {items.length === 0 ? (
                    <p className="px-4 py-10 text-center text-muted-foreground text-sm">
                      {labels.empty}
                    </p>
                  ) : (
                    <ScrollArea className="*:data-[slot=scroll-area-viewport]:max-h-[min(28rem,60vh)]">
                      <ul className="divide-y">
                        {items.map((item) => {
                          const isNew = fresh.includes(item.id)
                          return (
                            <li
                              key={item.id}
                              data-unread={isNew || undefined}
                              className="relative px-4 py-4 transition-colors data-unread:bg-primary/5"
                            >
                              {item.image && (
                                <img
                                  src={item.image.src}
                                  alt={item.image.alt}
                                  loading="lazy"
                                  className="mb-3 aspect-[2/1] w-full rounded-lg border bg-muted object-cover"
                                />
                              )}
                              <div className="flex items-center gap-2 text-caption">
                                {isNew && (
                                  <span className="size-2 rounded-full bg-primary">
                                    <span className="sr-only">{labels.unreadItem}</span>
                                  </span>
                                )}
                                {item.tag && (
                                  <span
                                    className={cn(
                                      'font-semibold',
                                      tagTone[item.tag.toLowerCase()] ?? 'text-muted-foreground',
                                    )}
                                  >
                                    {item.tag}
                                  </span>
                                )}
                                <time dateTime={item.date} className="text-muted-foreground">
                                  {dayFormat.format(toDay(item.date))}
                                </time>
                              </div>
                              <p className="mt-1 font-medium text-sm">{item.title}</p>
                              {item.summary != null && (
                                <p className="mt-1 text-pretty text-muted-foreground text-sm">
                                  {item.summary}
                                </p>
                              )}
                              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                                {emojis.map((emoji) => {
                                  const pressed = !!mine[item.id]?.includes(emoji)
                                  const count = (item.reactions?.[emoji] ?? 0) + (pressed ? 1 : 0)
                                  return (
                                    <button
                                      key={emoji}
                                      type="button"
                                      aria-pressed={pressed}
                                      aria-label={labels.react(emoji, count)}
                                      onClick={(e) => react(item.id, emoji, e.currentTarget)}
                                      className={cn(
                                        touch,
                                        focus,
                                        'inline-flex h-7 items-center gap-1 rounded-full border px-2 text-xs tabular-nums transition-colors',
                                        pressed
                                          ? 'border-primary/40 bg-primary/10 text-foreground'
                                          : 'bg-background text-muted-foreground hover:bg-accent',
                                      )}
                                    >
                                      <span aria-hidden className="inline-block">
                                        {emoji}
                                      </span>
                                      {count > 0 && <span aria-hidden>{count}</span>}
                                    </button>
                                  )
                                })}
                                {item.href && (
                                  <a
                                    href={item.href}
                                    className={cn(
                                      touch,
                                      focus,
                                      'ml-auto inline-flex items-center gap-1 rounded-sm font-medium text-xs underline-offset-4 hover:underline',
                                    )}
                                  >
                                    {labels.learnMore}
                                    <span className="sr-only">: {item.title}</span>
                                    <ArrowRightIcon aria-hidden className="size-3" />
                                  </a>
                                )}
                              </div>
                            </li>
                          )
                        })}
                      </ul>
                    </ScrollArea>
                  )}
                  {allHref != null && (
                    <a
                      href={allHref}
                      className={cn(
                        focus,
                        'flex items-center justify-center gap-1 border-t px-4 py-3 font-medium text-sm transition-colors hover:bg-accent',
                      )}
                    >
                      {labels.viewAll}
                      <ArrowRightIcon aria-hidden className="size-3.5" />
                    </a>
                  )}
                </PopoverContent>
              </Popover>
              <span
                aria-hidden
                className="size-8 rounded-full bg-gradient-to-br from-primary/60 to-primary"
              />
            </div>
          </div>
          {children ?? (
            <div aria-hidden className="grid gap-4 p-6 @2xl:grid-cols-[12rem_minmax(0,1fr)]">
              <div className="hidden flex-col gap-2 @2xl:flex">
                {[0, 1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="h-3 rounded-full bg-muted"
                    style={{ width: `${90 - i * 12}%` }}
                  />
                ))}
              </div>
              <div className="flex flex-col gap-3">
                <div className="h-6 w-1/3 rounded-md bg-muted" />
                <div className="h-28 rounded-xl bg-muted/60" />
                <div className="grid grid-cols-2 gap-3">
                  <div className="h-20 rounded-xl bg-muted/60" />
                  <div className="h-20 rounded-xl bg-muted/60" />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

export { Changelog03 }
