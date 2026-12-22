'use client'

import {
  AlarmClockIcon,
  ArchiveIcon,
  AtSignIcon,
  CircleDotIcon,
  EyeIcon,
  type LucideIcon,
  MailOpenIcon,
  UserCheckIcon,
} from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { EmptyState } from '@/components/ui/empty-state'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { cn } from '@/lib/utils'

export type InboxReason = 'mention' | 'assigned' | 'review' | 'update'

export interface InboxItem {
  id: string
  reason: InboxReason
  title: string
  /** Where it lives, like a repo or a project. */
  source: string
  /** Who caused it. */
  actor?: string
  /** When it happened, ISO. */
  time: string
  read?: boolean
  /** Opening it marks it read. */
  href?: string
}

export interface SnoozeOption {
  id: string
  label: string
  /** When the snooze ends, from now. */
  until: (now: Date) => Date
}

export type InboxAction = 'read' | 'unread' | 'archive' | 'restore' | 'snooze' | 'wake'

export interface Notifications03Labels {
  all: string
  mentions: string
  assigned: string
  snoozed: string
  unreadOnly: string
  /** Read after an unread count or title. */
  unread: string
  selectAll: string
  select: (title: string) => string
  /** `{count}` selected. */
  selected: (count: number) => string
  markRead: string
  markUnread: string
  snooze: string
  snoozeUntil: string
  wake: string
  archive: string
  /** After archiving. */
  archived: (count: number) => string
  undo: string
  until: (when: string) => string
  emptyTitle: string
  emptyDescription: string
  reasons: Record<InboxReason, string>
}

export interface Notifications03Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  title?: React.ReactNode
  /** The line under the heading. `null` hides it. */
  description?: React.ReactNode | null
  /** Newest first. */
  items?: InboxItem[]
  snoozeOptions?: SnoozeOption[]
  /** Called with what was done and to which ids. `until` comes with `snooze`. */
  onAction?: (action: InboxAction, ids: string[], until?: Date) => void
  /** The moment times and snoozes are measured from. Defaults to now. */
  now?: Date
  locale?: string
  labels?: Partial<Notifications03Labels>
}

const defaultLabels: Notifications03Labels = {
  all: 'All',
  mentions: 'Mentions',
  assigned: 'Assigned',
  snoozed: 'Snoozed',
  unreadOnly: 'Unread only',
  unread: 'unread',
  selectAll: 'Select all',
  select: (title) => `Select ${title}`,
  selected: (count) => `${count} selected`,
  markRead: 'Mark as read',
  markUnread: 'Mark as unread',
  snooze: 'Snooze',
  snoozeUntil: 'Snooze until',
  wake: 'Bring back now',
  archive: 'Archive',
  archived: (count) => (count === 1 ? '1 archived' : `${count} archived`),
  undo: 'Undo',
  until: (when) => `Until ${when}`,
  emptyTitle: 'Inbox zero',
  emptyDescription: 'Nothing here. Enjoy the quiet.',
  reasons: { mention: 'Mention', assigned: 'Assigned', review: 'Review', update: 'Update' },
}

const at9 = (date: Date, addDays: number) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() + addDays, 9)

const defaultSnoozes: SnoozeOption[] = [
  { id: 'later', label: 'Later today', until: (now) => new Date(now.getTime() + 3 * 3600_000) },
  { id: 'tomorrow', label: 'Tomorrow', until: (now) => at9(now, 1) },
  { id: 'week', label: 'Next week', until: (now) => at9(now, (8 - now.getDay()) % 7 || 7) },
]

const reasons: Record<InboxReason, { icon: LucideIcon; tone: string }> = {
  mention: { icon: AtSignIcon, tone: 'text-chart-1' },
  assigned: { icon: UserCheckIcon, tone: 'text-chart-2' },
  review: { icon: EyeIcon, tone: 'text-chart-4' },
  update: { icon: CircleDotIcon, tone: 'text-muted-foreground' },
}

const ago = (minutes: number) => new Date(Date.now() - minutes * 60 * 1000).toISOString()

/** Written relative to the moment it is shown, so the demo never looks stale. */
const makeDefaults = (): InboxItem[] => [
  {
    id: 'i1',
    reason: 'mention',
    title: 'Can we ship the import flow behind a flag?',
    source: 'web/app',
    actor: 'Camille Laurent',
    time: ago(6),
    href: '#',
  },
  {
    id: 'i2',
    reason: 'review',
    title: 'Faster search for large workspaces',
    source: 'core/search',
    actor: 'Wei Zhang',
    time: ago(25),
    href: '#',
  },
  {
    id: 'i3',
    reason: 'assigned',
    title: 'Billing page shows the wrong currency',
    source: 'web/billing',
    actor: 'Oskar Lind',
    time: ago(70),
    href: '#',
  },
  {
    id: 'i4',
    reason: 'update',
    title: 'Release 2.4.0 is out',
    source: 'core/release',
    time: ago(180),
    read: true,
    href: '#',
  },
  {
    id: 'i5',
    reason: 'mention',
    title: 'Copy for the onboarding emails',
    source: 'marketing/site',
    actor: 'Amara Nwosu',
    time: ago(60 * 20),
    href: '#',
  },
  {
    id: 'i6',
    reason: 'assigned',
    title: 'Flaky test in sync worker',
    source: 'core/sync',
    actor: 'Priya Raman',
    time: ago(60 * 30),
    read: true,
    href: '#',
  },
  {
    id: 'i7',
    reason: 'review',
    title: 'Dark mode tokens for charts',
    source: 'design/tokens',
    actor: 'Kenji Mori',
    time: ago(60 * 52),
    href: '#',
  },
]

interface ItemState {
  read: boolean
  archived?: boolean
  snoozedUntil?: Date
}

type TabId = 'all' | 'mentions' | 'assigned' | 'snoozed'

/**
 * A full inbox for notifications: tabs for all, mentions, assigned and snoozed, an unread only
 * filter, and a selection you act on at once: mark read or unread, snooze until later, or
 * archive with an undo. Tabs sit on the side when there is room and along the top when not.
 */
function Notifications03({
  title = 'Inbox',
  description = 'Everything that asked for you, in one place.',
  items: itemsProp,
  snoozeOptions = defaultSnoozes,
  onAction,
  now: nowProp,
  locale,
  labels: labelsProp,
  className,
  ...props
}: Notifications03Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const headingId = React.useId()
  const [defaults] = React.useState(makeDefaults)
  const items = itemsProp ?? defaults
  const [state, setState] = React.useState<Record<string, ItemState>>(() =>
    Object.fromEntries(items.map((i) => [i.id, { read: !!i.read }])),
  )
  const [tab, setTab] = React.useState<TabId>('all')
  const [unreadOnly, setUnreadOnly] = React.useState(false)
  const [selected, setSelected] = React.useState<Set<string>>(new Set())
  const [undo, setUndo] = React.useState<string[] | null>(null)
  const now = nowProp ?? new Date()

  const get = (id: string): ItemState => state[id] ?? { read: false }
  const live = items.filter((i) => !get(i.id).archived)
  const isSnoozed = (id: string) => {
    const until = get(id).snoozedUntil
    return !!until && until > now
  }
  const tabs: { id: TabId; label: string; match: (i: InboxItem) => boolean }[] = [
    { id: 'all', label: labels.all, match: (i) => !isSnoozed(i.id) },
    {
      id: 'mentions',
      label: labels.mentions,
      match: (i) => !isSnoozed(i.id) && i.reason === 'mention',
    },
    {
      id: 'assigned',
      label: labels.assigned,
      match: (i) => !isSnoozed(i.id) && i.reason === 'assigned',
    },
    { id: 'snoozed', label: labels.snoozed, match: (i) => isSnoozed(i.id) },
  ]
  const active = tabs.find((t) => t.id === tab) ?? tabs[0]
  const visible = live.filter((i) => active?.match(i) && (!unreadOnly || !get(i.id).read))
  const chosen = visible.filter((i) => selected.has(i.id)).map((i) => i.id)
  const allChosen = visible.length > 0 && chosen.length === visible.length

  const apply = (action: InboxAction, ids: string[], until?: Date) => {
    if (ids.length === 0) return
    setState((prev) => {
      const next = { ...prev }
      for (const id of ids) {
        const cur = next[id] ?? { read: false }
        next[id] =
          action === 'read' || action === 'unread'
            ? { ...cur, read: action === 'read' }
            : action === 'archive' || action === 'restore'
              ? { ...cur, archived: action === 'archive' }
              : { ...cur, snoozedUntil: action === 'snooze' ? until : undefined }
      }
      return next
    })
    if (action !== 'read' && action !== 'unread') setSelected(new Set())
    setUndo(action === 'archive' ? ids : null)
    onAction?.(action, ids, until)
  }

  const time = new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit' })
  const day = new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric' })
  const snoozeWhen = new Intl.DateTimeFormat(locale, {
    weekday: 'short',
    hour: 'numeric',
    minute: '2-digit',
  })
  const when = (iso: string) => {
    const date = new Date(iso)
    return date.toDateString() === now.toDateString() ? time.format(date) : day.format(date)
  }
  const unreadIn = (t: (typeof tabs)[number]) =>
    live.filter((i) => t.match(i) && !get(i.id).read).length

  return (
    <section
      data-slot="block-notifications-03"
      aria-labelledby={headingId}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-5xl px-4 py-12 @md:px-6 @3xl:py-16">
        <h2 id={headingId} className="text-heading">
          {title}
        </h2>
        {description != null && (
          <p className="mt-1.5 text-muted-foreground text-sm">{description}</p>
        )}

        <Tabs
          value={tab}
          onValueChange={(value) => {
            setTab(value as TabId)
            setSelected(new Set())
          }}
          className="mt-6 flex flex-col gap-4 @3xl:flex-row @3xl:items-start"
        >
          <TabsList className="h-auto w-full justify-start overflow-x-auto @3xl:w-48 @3xl:shrink-0 @3xl:flex-col @3xl:items-stretch">
            {tabs.map((t) => {
              const count = unreadIn(t)
              return (
                <TabsTrigger
                  key={t.id}
                  value={t.id}
                  className="flex-none justify-between gap-3 @3xl:h-9 @3xl:px-3"
                >
                  {t.label}
                  {count > 0 && (
                    <span className="rounded-full bg-primary/10 px-1.5 text-primary text-xs tabular-nums">
                      {count}
                      <span className="sr-only"> {labels.unread}</span>
                    </span>
                  )}
                </TabsTrigger>
              )
            })}
          </TabsList>

          {tabs.map((t) => (
            <TabsContent
              key={t.id}
              value={t.id}
              className="min-w-0 flex-1 overflow-hidden rounded-2xl border bg-card"
            >
              <div className="flex min-h-12 flex-wrap items-center gap-2 border-b px-4 py-2">
                <Checkbox
                  aria-label={labels.selectAll}
                  disabled={visible.length === 0}
                  checked={allChosen ? true : chosen.length > 0 ? 'indeterminate' : false}
                  onCheckedChange={() =>
                    setSelected(new Set(allChosen ? [] : visible.map((i) => i.id)))
                  }
                  className="mr-1"
                />
                {chosen.length > 0 ? (
                  <>
                    <span className="mr-auto text-sm font-medium" aria-live="polite">
                      {labels.selected(chosen.length)}
                    </span>
                    <Button size="sm" variant="ghost" onClick={() => apply('read', chosen)}>
                      <MailOpenIcon aria-hidden />
                      <span className="sr-only @lg:not-sr-only">{labels.markRead}</span>
                    </Button>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button size="sm" variant="ghost">
                          <AlarmClockIcon aria-hidden />
                          <span className="sr-only @lg:not-sr-only">{labels.snooze}</span>
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuLabel>{labels.snoozeUntil}</DropdownMenuLabel>
                        {snoozeOptions.map((o) => {
                          const until = o.until(now)
                          return (
                            <DropdownMenuItem
                              key={o.id}
                              onSelect={() => apply('snooze', chosen, until)}
                              className="justify-between gap-6"
                            >
                              {o.label}
                              <span className="text-muted-foreground text-xs">
                                {snoozeWhen.format(until)}
                              </span>
                            </DropdownMenuItem>
                          )
                        })}
                        {tab === 'snoozed' && (
                          <>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onSelect={() => apply('wake', chosen)}>
                              {labels.wake}
                            </DropdownMenuItem>
                          </>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                    <Button size="sm" variant="ghost" onClick={() => apply('archive', chosen)}>
                      <ArchiveIcon aria-hidden />
                      <span className="sr-only @lg:not-sr-only">{labels.archive}</span>
                    </Button>
                  </>
                ) : (
                  <div className="ml-auto flex items-center gap-2 text-muted-foreground text-sm">
                    <Checkbox
                      id={`${headingId}-unread`}
                      checked={unreadOnly}
                      onCheckedChange={(v) => setUnreadOnly(v === true)}
                    />
                    <label htmlFor={`${headingId}-unread`} className="cursor-pointer">
                      {labels.unreadOnly}
                    </label>
                  </div>
                )}
              </div>

              {visible.length === 0 ? (
                <EmptyState
                  illustration="inbox-zero"
                  title={labels.emptyTitle}
                  description={labels.emptyDescription}
                  size="sm"
                  className="py-12"
                />
              ) : (
                <ul>
                  {visible.map((item) => {
                    const { icon: Icon, tone } = reasons[item.reason]
                    const { read, snoozedUntil } = get(item.id)
                    const checked = selected.has(item.id)
                    return (
                      <li
                        key={item.id}
                        data-read={read ? '' : undefined}
                        className={cn(
                          'group/row flex items-center gap-3 border-b px-4 py-3 transition-colors duration-(--duration-fast,150ms) last:border-b-0 hover:bg-muted/40',
                          checked && 'bg-primary/[0.06] hover:bg-primary/[0.08]',
                        )}
                      >
                        <Checkbox
                          aria-label={labels.select(item.title)}
                          checked={checked}
                          onCheckedChange={() =>
                            setSelected((prev) => {
                              const next = new Set(prev)
                              next.has(item.id) ? next.delete(item.id) : next.add(item.id)
                              return next
                            })
                          }
                        />
                        <span
                          aria-hidden
                          className={cn(
                            'size-2 shrink-0 rounded-full',
                            read ? 'bg-transparent' : 'bg-primary',
                          )}
                        />
                        <Icon aria-hidden className={cn('size-4 shrink-0', tone)} />
                        <div className="min-w-0 flex-1">
                          <p
                            className={cn(
                              'line-clamp-2 text-sm @xl:line-clamp-1',
                              read ? 'text-muted-foreground' : 'font-semibold',
                            )}
                          >
                            {item.href ? (
                              <a
                                href={item.href}
                                onClick={() => !read && apply('read', [item.id])}
                                className="rounded-sm outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50"
                              >
                                {item.title}
                              </a>
                            ) : (
                              item.title
                            )}
                            {!read && <span className="sr-only">, {labels.unread}</span>}
                          </p>
                          <p className="mt-0.5 truncate text-muted-foreground text-xs">
                            <span className="font-mono">{item.source}</span>
                            {item.actor && <> · {item.actor}</>} · {labels.reasons[item.reason]}
                          </p>
                        </div>
                        <div className="shrink-0 text-right text-muted-foreground text-xs tabular-nums">
                          {snoozedUntil && tab === 'snoozed' ? (
                            <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-300">
                              <AlarmClockIcon aria-hidden className="size-3.5" />
                              {labels.until(snoozeWhen.format(snoozedUntil))}
                            </span>
                          ) : (
                            <time dateTime={item.time}>{when(item.time)}</time>
                          )}
                        </div>
                        <Button
                          size="icon"
                          variant="ghost"
                          aria-label={`${read ? labels.markUnread : labels.markRead}, ${item.title}`}
                          title={read ? labels.markUnread : labels.markRead}
                          onClick={() => apply(read ? 'unread' : 'read', [item.id])}
                          className="size-7 shrink-0 opacity-100 @lg:opacity-0 @lg:group-hover/row:opacity-100 @lg:focus-visible:opacity-100 @lg:pointer-coarse:opacity-100"
                        >
                          <MailOpenIcon aria-hidden className="size-3.5" />
                        </Button>
                      </li>
                    )
                  })}
                </ul>
              )}

              <div role="status" className="empty:hidden">
                {undo && (
                  <div className="flex items-center justify-between gap-3 border-t bg-muted/50 px-4 py-2 text-sm duration-(--duration-normal,200ms) animate-in fade-in-0 slide-in-from-bottom-1 motion-reduce:animate-none">
                    {labels.archived(undo.length)}
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7"
                      onClick={() => apply('restore', undo)}
                    >
                      {labels.undo}
                    </Button>
                  </div>
                )}
              </div>
            </TabsContent>
          ))}
        </Tabs>
      </div>
    </section>
  )
}

export { Notifications03 }
