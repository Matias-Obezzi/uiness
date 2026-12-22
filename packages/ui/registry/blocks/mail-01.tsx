'use client'

import {
  ArchiveIcon,
  ArrowLeftIcon,
  FileIcon,
  InboxIcon,
  type LucideIcon,
  MailIcon,
  MailOpenIcon,
  PanelLeftIcon,
  SendIcon,
  Trash2Icon,
  XIcon,
} from 'lucide-react'
import * as React from 'react'
import { Attachments } from '@/components/ui/attachments'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Kbd } from '@/components/ui/kbd'
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from '@/components/ui/resizable-panels'
import { SearchField } from '@/components/ui/search-field'
import { SwipeActions, SwipeActionsRow } from '@/components/ui/swipe-actions'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'

export interface MailFolder {
  id: string
  name: string
  icon?: LucideIcon
}

export interface MailAttachment {
  id: string
  name: string
  size?: number
  type?: string
  /** An image address shows as a thumbnail. */
  url?: string
}

export interface MailMessage {
  id: string
  from: string
  email?: string
  /** ISO date. */
  date: string
  body: string
  attachments?: MailAttachment[]
}

export interface MailThread {
  id: string
  /** The id of the folder it sits in. Archive moves it to `archive`, delete to `trash`. */
  folder: string
  subject: string
  /** Oldest first. The last one is what the list shows. */
  messages: MailMessage[]
  unread?: boolean
  labels?: string[]
}

export interface MailLabels {
  folders: string
  collapseFolders: string
  expandFolders: string
  /** `{count}` is replaced. */
  unread: string
  /** Read after the subject of an unread thread. */
  unreadThread: string
  search: string
  threads: string
  selectAll: string
  /** `{subject}` is replaced. */
  select: string
  /** `{count}` is replaced. */
  selected: string
  bulkActions: string
  archive: string
  delete: string
  markRead: string
  markUnread: string
  clearSelection: string
  back: string
  reply: string
  /** `{name}` is replaced. */
  replyPlaceholder: string
  send: string
  me: string
  empty: string
  noneOpen: string
  shortcuts: { move: string; archive: string; reply: string; search: string }
}

export interface Mail01Props extends React.ComponentProps<'section'> {
  folders?: MailFolder[]
  /** Newest first. Read once, on mount; the block keeps the changes after that. */
  threads?: MailThread[]
  /** Called when threads are archived or deleted, with the folder they moved to. */
  onMove?: (ids: string[], folder: string) => void
  /** Called with ids whenever threads are marked read or unread, opening one included. */
  onReadChange?: (ids: string[], read: boolean) => void
  /** Called with the text of a reply, after it is added to the thread. */
  onReply?: (threadId: string, text: string) => void
  locale?: string
  labels?: Partial<MailLabels>
}

const defaultFolders: MailFolder[] = [
  { id: 'inbox', name: 'Inbox', icon: InboxIcon },
  { id: 'drafts', name: 'Drafts', icon: FileIcon },
  { id: 'sent', name: 'Sent', icon: SendIcon },
  { id: 'archive', name: 'Archive', icon: ArchiveIcon },
  { id: 'trash', name: 'Trash', icon: Trash2Icon },
]

const defaultLabels: MailLabels = {
  folders: 'Folders',
  collapseFolders: 'Collapse folders',
  expandFolders: 'Expand folders',
  unread: '{count} unread',
  unreadThread: 'unread',
  search: 'Search mail',
  threads: 'Conversations',
  selectAll: 'Select all',
  select: 'Select {subject}',
  selected: '{count} selected',
  bulkActions: 'Selected conversations',
  archive: 'Archive',
  delete: 'Delete',
  markRead: 'Mark as read',
  markUnread: 'Mark as unread',
  clearSelection: 'Clear selection',
  back: 'Back to conversations',
  reply: 'Reply',
  replyPlaceholder: 'Reply to {name}…',
  send: 'Send',
  me: 'Me',
  empty: 'Nothing here.',
  noneOpen: 'Pick a conversation to read it.',
  shortcuts: { move: 'Next and previous', archive: 'Archive', reply: 'Reply', search: 'Search' },
}

/** The default mail is written relative to the moment it is shown, so it never looks stale. */
const ago = (minutes: number) => new Date(Date.now() - minutes * 60 * 1000).toISOString()

const makeDefaults = (): MailThread[] => [
  {
    id: 't1',
    folder: 'inbox',
    subject: 'Offsite venue shortlist',
    unread: true,
    labels: ['Work'],
    messages: [
      {
        id: 'm1',
        from: 'Camille Laurent',
        email: 'camille@acme.com',
        date: ago(12),
        body: 'Hi all,\n\nI narrowed the venues down to three. The lake house has the best rooms for workshops, the farm is cheapest, and the city loft is easiest to reach by train.\n\nCan you pick a favourite by Thursday?\n\nCamille',
        attachments: [
          { id: 'a1', name: 'venues.pdf', size: 2_400_000, type: 'application/pdf' },
          {
            id: 'a2',
            name: 'lake-house.png',
            size: 840_000,
            type: 'image/png',
            url: '/img/gallery-2.png',
          },
        ],
      },
    ],
  },
  {
    id: 't2',
    folder: 'inbox',
    subject: 'Re: Keyboard shortcuts spec',
    unread: true,
    labels: ['Design'],
    messages: [
      {
        id: 'm2',
        from: 'Oskar Lind',
        email: 'oskar@acme.com',
        date: ago(60 * 3),
        body: 'Single key shortcuts should only work while focus is inside the mail view. Otherwise they fight with the browser and with screen readers.',
      },
      {
        id: 'm3',
        from: 'Wei Zhang',
        email: 'wei@acme.com',
        date: ago(60 * 2),
        body: 'Agreed. And every shortcut needs a visible button that does the same thing.',
      },
    ],
  },
  {
    id: 't3',
    folder: 'inbox',
    subject: 'Your invoice for November',
    labels: ['Billing'],
    messages: [
      {
        id: 'm4',
        from: 'Billing',
        email: 'billing@example.com',
        date: ago(60 * 26),
        body: 'Thanks for your payment of $24.00. Your receipt is attached.',
        attachments: [
          { id: 'a3', name: 'receipt-1182.pdf', size: 96_000, type: 'application/pdf' },
        ],
      },
    ],
  },
  {
    id: 't4',
    folder: 'inbox',
    subject: 'Lunch on Friday?',
    messages: [
      {
        id: 'm5',
        from: 'Bruna Lima',
        email: 'bruna@example.com',
        date: ago(60 * 30),
        body: 'There is a new place by the river that does great dumplings. Noon?',
      },
    ],
  },
  {
    id: 't5',
    folder: 'inbox',
    subject: 'Quarterly roadmap review',
    unread: true,
    labels: ['Work'],
    messages: [
      {
        id: 'm6',
        from: 'Amara Nwosu',
        email: 'amara@acme.com',
        date: ago(60 * 24 * 3),
        body: 'The review moved to Monday at 10. Please add your three biggest risks to the doc before then.',
      },
    ],
  },
  {
    id: 't6',
    folder: 'inbox',
    subject: 'Welcome to the Infrastructure team',
    messages: [
      {
        id: 'm7',
        from: 'Kenji Sato',
        email: 'kenji@acme.com',
        date: ago(60 * 24 * 6),
        body: 'Glad to have you. Your first week is mostly reading: start with the runbooks and the on call guide.',
      },
    ],
  },
  {
    id: 't7',
    folder: 'sent',
    subject: 'Slides for Tuesday',
    messages: [
      {
        id: 'm8',
        from: 'Me',
        date: ago(60 * 20),
        body: 'Here are the slides. Shout if anything is unclear.',
        attachments: [{ id: 'a4', name: 'tuesday.key', size: 12_800_000 }],
      },
    ],
  },
  {
    id: 't8',
    folder: 'archive',
    subject: 'Conference badge pickup',
    messages: [
      {
        id: 'm9',
        from: 'Events',
        date: ago(60 * 24 * 12),
        body: 'Badges can be picked up at the north entrance from 8am.',
      },
    ],
  },
]

const tones = [
  'bg-chart-1/15 text-chart-1',
  'bg-chart-2/15 text-chart-2',
  'bg-chart-3/15 text-chart-3',
  'bg-chart-4/15 text-chart-4',
  'bg-chart-5/15 text-chart-5',
]

/** The same label gets the same color everywhere, without a color table to keep. */
const toneOf = (label: string) =>
  tones[[...label].reduce((sum, c) => sum + c.charCodeAt(0), 0) % tones.length]

const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((part) => part.charAt(0))
    .slice(0, 2)
    .join('')
    .toUpperCase()

/** Below this container width the panes give way to list, then thread. */
const NARROW = 768

function useNarrow(ref: React.RefObject<HTMLElement | null>) {
  const [narrow, setNarrow] = React.useState(false)
  React.useEffect(() => {
    const el = ref.current
    if (!el || typeof ResizeObserver === 'undefined') return
    // The first report arrives before the first paint, so a phone never flashes the panes.
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setNarrow(entry.contentRect.width < NARROW)
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [ref])
  return narrow
}

const isEditable = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))

function IconAction({ label, ...props }: React.ComponentProps<typeof Button> & { label: string }) {
  return <Button variant="ghost" size="icon" aria-label={label} title={label} {...props} />
}

function LabelChips({ labels }: { labels?: string[] }) {
  if (!labels?.length) return null
  return (
    <span className="flex flex-wrap gap-1">
      {labels.map((label) => (
        <span
          key={label}
          className={cn('rounded-full px-1.5 py-px font-medium text-[11px]', toneOf(label))}
        >
          {label}
        </span>
      ))}
    </span>
  )
}

/**
 * An email client: folders with unread counts that fold to icons, a searchable list with unread
 * dots, labels, many at once selection and swipe actions, and a reading pane with the thread,
 * its attachments and a reply box. The list and the pane trade space with a handle; in a narrow
 * container the list opens into the thread and back. Inside it, j and k move, e archives,
 * r replies and / searches.
 */
function Mail01({
  folders = defaultFolders,
  threads: threadsProp,
  onMove,
  onReadChange,
  onReply,
  locale,
  labels: labelsProp,
  className,
  onKeyDown,
  ...props
}: Mail01Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  // shortcut: threads are read once and kept here; give the block a new `key` to load others.
  const [threads, setThreads] = React.useState(() => threadsProp ?? makeDefaults())
  const [folder, setFolder] = React.useState(folders[0]?.id ?? 'inbox')
  const [query, setQuery] = React.useState('')
  const [openId, setOpenId] = React.useState<string | null>(null)
  const [selected, setSelected] = React.useState<Set<string>>(() => new Set())
  const [collapsed, setCollapsed] = React.useState(false)
  const [draft, setDraft] = React.useState('')
  const rootRef = React.useRef<HTMLElement>(null)
  const searchRef = React.useRef<HTMLInputElement>(null)
  const replyRef = React.useRef<HTMLTextAreaElement>(null)
  const headingRef = React.useRef<HTMLHeadingElement>(null)
  const subjectId = React.useId()
  const narrow = useNarrow(rootRef)
  const iconsOnly = collapsed || narrow

  const q = query.trim().toLowerCase()
  const visible = threads.filter(
    (t) =>
      t.folder === folder &&
      (!q ||
        [t.subject, ...(t.labels ?? []), ...t.messages.flatMap((m) => [m.from, m.body])].some(
          (text) => text.toLowerCase().includes(q),
        )),
  )
  const thread = threads.find((t) => t.id === openId)
  const selectedCount = selected.size
  const allSelected = visible.length > 0 && visible.every((t) => selected.has(t.id))

  const day = React.useMemo(
    () => new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric' }),
    [locale],
  )
  const time = React.useMemo(
    () => new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit' }),
    [locale],
  )
  const full = React.useMemo(
    () => new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }),
    [locale],
  )
  const short = (iso: string) => {
    const date = new Date(iso)
    return date.toDateString() === new Date().toDateString() ? time.format(date) : day.format(date)
  }

  const mark = (ids: string[], read: boolean) => {
    const changed = threads.filter((t) => ids.includes(t.id) && !t.unread !== read).map((t) => t.id)
    if (changed.length === 0) return
    setThreads((prev) => prev.map((t) => (changed.includes(t.id) ? { ...t, unread: !read } : t)))
    onReadChange?.(changed, read)
  }

  const open = (id: string | null) => {
    setOpenId(id)
    setDraft('')
    if (id) mark([id], true)
  }

  const move = (ids: string[], to: string) => {
    if (ids.length === 0) return
    const root = rootRef.current
    const hadFocus = root?.contains(document.activeElement)
    const at = visible.findIndex((t) => t.id === openId)
    const keep = (t: MailThread) => !ids.includes(t.id)
    const next =
      visible.slice(at + 1).find(keep) ?? visible.slice(0, Math.max(0, at)).reverse().find(keep)
    // Archiving the open thread moves on to the next one, like working through a pile.
    if (openId && ids.includes(openId)) open(narrow ? null : (next?.id ?? null))
    setThreads((prev) => prev.map((t) => (ids.includes(t.id) ? { ...t, folder: to } : t)))
    setSelected((prev) => new Set([...prev].filter((id) => !ids.includes(id))))
    onMove?.(ids, to)
    // A removed row or the bulk toolbar takes focus with it; hand it to the next thread.
    if (hadFocus)
      requestAnimationFrame(() => {
        if (!root || root.contains(document.activeElement)) return
        const target = root.querySelector<HTMLElement>(`[data-thread="${next?.id}"]`)
        ;(target ?? searchRef.current)?.focus()
      })
  }

  const toggle = (id: string, on: boolean) =>
    setSelected((prev) => {
      const next = new Set(prev)
      on ? next.add(id) : next.delete(id)
      return next
    })

  const step = (direction: 1 | -1) => {
    if (visible.length === 0) return
    const at = visible.findIndex((t) => t.id === openId)
    const next = visible[at === -1 ? 0 : Math.min(visible.length - 1, Math.max(0, at + direction))]
    if (!next) return
    open(next.id)
    rootRef.current?.querySelector<HTMLElement>(`[data-thread="${next.id}"]`)?.focus()
  }

  // On a narrow screen the list is gone once a thread opens, so focus lands on its subject.
  React.useEffect(() => {
    if (narrow && openId) headingRef.current?.focus()
  }, [narrow, openId])

  const handleKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    onKeyDown?.(event)
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return
    if (isEditable(event.target)) return
    if (event.key === 'j') step(1)
    else if (event.key === 'k') step(-1)
    else if (event.key === 'e')
      move(selectedCount ? [...selected] : openId ? [openId] : [], 'archive')
    else if (event.key === 'r' && thread) replyRef.current?.focus()
    else if (event.key === '/') searchRef.current?.focus()
    else return
    event.preventDefault()
  }

  const sendReply = (event: React.FormEvent) => {
    event.preventDefault()
    const text = draft.trim()
    if (!thread || !text) return
    const message: MailMessage = {
      id: `${thread.id}-${thread.messages.length}`,
      from: labels.me,
      date: new Date().toISOString(),
      body: text,
    }
    setThreads((prev) =>
      prev.map((t) => (t.id === thread.id ? { ...t, messages: [...t.messages, message] } : t)),
    )
    setDraft('')
    onReply?.(thread.id, text)
  }

  const list = (
    <div className="flex h-full min-w-0 flex-col">
      <div className="flex h-14 shrink-0 items-center gap-3 border-b px-3">
        <Checkbox
          aria-label={labels.selectAll}
          disabled={visible.length === 0}
          checked={allSelected ? true : selectedCount > 0 ? 'indeterminate' : false}
          onCheckedChange={() =>
            setSelected(allSelected ? new Set() : new Set(visible.map((t) => t.id)))
          }
        />
        <SearchField
          ref={searchRef}
          value={query}
          onValueChange={setQuery}
          placeholder={labels.search}
          aria-label={labels.search}
          aria-keyshortcuts="/"
          className="h-9"
        />
      </div>
      {selectedCount > 0 && (
        <div
          role="toolbar"
          aria-label={labels.bulkActions}
          className="flex h-11 shrink-0 items-center gap-1 border-b bg-muted/40 px-2 duration-(--duration-fast,150ms) animate-in fade-in-0 motion-reduce:animate-none"
        >
          <span aria-live="polite" className="mr-auto px-1 font-medium tabular-nums">
            {labels.selected.replace('{count}', String(selectedCount))}
          </span>
          <IconAction label={labels.archive} onClick={() => move([...selected], 'archive')}>
            <ArchiveIcon />
          </IconAction>
          <IconAction label={labels.delete} onClick={() => move([...selected], 'trash')}>
            <Trash2Icon />
          </IconAction>
          <IconAction label={labels.markRead} onClick={() => mark([...selected], true)}>
            <MailOpenIcon />
          </IconAction>
          <IconAction label={labels.markUnread} onClick={() => mark([...selected], false)}>
            <MailIcon />
          </IconAction>
          <IconAction label={labels.clearSelection} onClick={() => setSelected(new Set())}>
            <XIcon />
          </IconAction>
        </div>
      )}
      <div className="min-h-0 flex-1 overflow-y-auto">
        {visible.length === 0 ? (
          <p className="px-4 py-12 text-center text-muted-foreground">{labels.empty}</p>
        ) : (
          <SwipeActions aria-label={labels.threads}>
            {visible.map((t) => {
              const last = t.messages[t.messages.length - 1]
              const current = t.id === openId
              return (
                <SwipeActionsRow
                  key={t.id}
                  label={t.subject}
                  leading={[
                    {
                      label: t.unread ? labels.markRead : labels.markUnread,
                      icon: t.unread ? <MailOpenIcon /> : <MailIcon />,
                      tone: 'primary',
                      keepRow: true,
                      onSelect: () => mark([t.id], !!t.unread),
                    },
                  ]}
                  trailing={[
                    ...(t.folder === 'archive'
                      ? []
                      : [
                          {
                            label: labels.archive,
                            icon: <ArchiveIcon />,
                            onSelect: () => move([t.id], 'archive'),
                          },
                        ]),
                    {
                      label: labels.delete,
                      icon: <Trash2Icon />,
                      tone: 'destructive' as const,
                      onSelect: () => move([t.id], 'trash'),
                    },
                  ]}
                  contentClassName={cn(current && 'bg-accent')}
                >
                  <div className="flex items-start gap-3 py-3 pl-3">
                    <Checkbox
                      data-swipe-ignore=""
                      aria-label={labels.select.replace('{subject}', t.subject)}
                      checked={selected.has(t.id)}
                      onCheckedChange={(on) => toggle(t.id, on === true)}
                      className="mt-0.5"
                    />
                    <button
                      type="button"
                      data-thread={t.id}
                      aria-current={current || undefined}
                      onClick={() => open(t.id)}
                      className="flex min-w-0 flex-1 flex-col gap-0.5 rounded-md text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
                    >
                      <span className="flex items-center gap-2">
                        {t.unread && (
                          <span aria-hidden className="size-2 shrink-0 rounded-full bg-primary" />
                        )}
                        <span
                          className={cn('truncate', t.unread ? 'font-semibold' : 'font-medium')}
                        >
                          {last?.from}
                        </span>
                        {t.messages.length > 1 && (
                          <span className="text-muted-foreground text-xs tabular-nums">
                            {t.messages.length}
                          </span>
                        )}
                        {last && (
                          <time
                            dateTime={last.date}
                            className="ml-auto shrink-0 text-muted-foreground text-xs"
                          >
                            {short(last.date)}
                          </time>
                        )}
                      </span>
                      <span className={cn('truncate', t.unread && 'font-medium')}>
                        {t.subject}
                        {t.unread && <span className="sr-only">, {labels.unreadThread}</span>}
                      </span>
                      <span className="line-clamp-1 text-muted-foreground text-xs">
                        {last?.body}
                      </span>
                      <LabelChips labels={t.labels} />
                    </button>
                  </div>
                </SwipeActionsRow>
              )
            })}
          </SwipeActions>
        )}
      </div>
    </div>
  )

  const reading = thread ? (
    <article aria-labelledby={subjectId} className="flex h-full min-w-0 flex-col">
      <div className="flex h-14 shrink-0 items-center gap-1 border-b px-2">
        {narrow && (
          <IconAction label={labels.back} onClick={() => open(null)}>
            <ArrowLeftIcon />
          </IconAction>
        )}
        <div className="ml-auto flex items-center gap-1">
          {thread.folder !== 'archive' && (
            <IconAction label={labels.archive} onClick={() => move([thread.id], 'archive')}>
              <ArchiveIcon />
            </IconAction>
          )}
          <IconAction label={labels.delete} onClick={() => move([thread.id], 'trash')}>
            <Trash2Icon />
          </IconAction>
          <IconAction label={labels.markUnread} onClick={() => mark([thread.id], false)}>
            <MailIcon />
          </IconAction>
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-5 @3xl:px-6">
        <h2
          ref={headingRef}
          id={subjectId}
          tabIndex={-1}
          className="font-semibold text-lg leading-snug outline-none"
        >
          {thread.subject}
        </h2>
        <div className="mt-2">
          <LabelChips labels={thread.labels} />
        </div>
        <ol className="mt-5 flex flex-col gap-4">
          {thread.messages.map((m) => (
            <li key={m.id} className="rounded-xl border bg-card p-4">
              <div className="flex items-start gap-3">
                <span
                  aria-hidden
                  className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted font-medium text-xs"
                >
                  {initials(m.from)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{m.from}</p>
                  {m.email && <p className="truncate text-muted-foreground text-xs">{m.email}</p>}
                </div>
                <time dateTime={m.date} className="shrink-0 text-muted-foreground text-xs">
                  {narrow ? short(m.date) : full.format(new Date(m.date))}
                </time>
              </div>
              <p className="mt-3 whitespace-pre-wrap leading-relaxed">{m.body}</p>
              {m.attachments?.length ? (
                <Attachments items={m.attachments} className="mt-4" />
              ) : null}
            </li>
          ))}
        </ol>
      </div>
      <form onSubmit={sendReply} className="shrink-0 border-t p-3">
        <Textarea
          ref={replyRef}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) sendReply(event)
          }}
          aria-label={labels.reply}
          aria-keyshortcuts="r"
          placeholder={labels.replyPlaceholder.replace(
            '{name}',
            thread.messages[thread.messages.length - 1]?.from ?? '',
          )}
          className="max-h-40 min-h-20 resize-none"
        />
        <div className="mt-2 flex justify-end">
          <Button type="submit" size="sm" disabled={!draft.trim()}>
            <SendIcon aria-hidden />
            {labels.send}
          </Button>
        </div>
      </form>
    </article>
  ) : (
    <div className="flex h-full flex-col items-center justify-center gap-5 p-6 text-center text-muted-foreground">
      <MailIcon aria-hidden className="size-8" />
      <p>{labels.noneOpen}</p>
      <dl className="grid grid-cols-[auto_auto] items-center gap-x-3 gap-y-2 text-left text-xs">
        {(
          [
            ['j k', labels.shortcuts.move],
            ['e', labels.shortcuts.archive],
            ['r', labels.shortcuts.reply],
            ['/', labels.shortcuts.search],
          ] as const
        ).map(([keys, label]) => (
          <React.Fragment key={keys}>
            <dt className="flex justify-end gap-1">
              {keys.split(' ').map((key) => (
                <Kbd key={key}>{key}</Kbd>
              ))}
            </dt>
            <dd>{label}</dd>
          </React.Fragment>
        ))}
      </dl>
    </div>
  )

  return (
    <section
      ref={rootRef}
      data-slot="block-mail-01"
      aria-label={folders.find((f) => f.id === folder)?.name}
      onKeyDown={handleKeyDown}
      className={cn(
        '@container flex h-[40rem] w-full overflow-hidden bg-background text-sm',
        className,
      )}
      {...props}
    >
      <nav
        aria-label={labels.folders}
        className={cn(
          'flex shrink-0 flex-col gap-1 border-r p-2 transition-[width] duration-(--duration-normal,200ms) ease-(--easing-standard,ease-out) motion-reduce:transition-none',
          iconsOnly ? 'w-14' : 'w-52',
        )}
      >
        {!narrow && (
          <IconAction
            label={collapsed ? labels.expandFolders : labels.collapseFolders}
            onClick={() => setCollapsed(!collapsed)}
          >
            <PanelLeftIcon />
          </IconAction>
        )}
        <ul className="flex flex-col gap-0.5">
          {folders.map((f) => {
            const Icon = f.icon ?? InboxIcon
            const count = threads.filter((t) => t.folder === f.id && t.unread).length
            const current = f.id === folder
            return (
              <li key={f.id}>
                <button
                  type="button"
                  aria-current={current ? 'page' : undefined}
                  title={iconsOnly ? f.name : undefined}
                  onClick={() => {
                    setFolder(f.id)
                    setSelected(new Set())
                    open(null)
                  }}
                  className={cn(
                    'relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))] flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 outline-none transition-colors hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50',
                    current ? 'bg-accent font-medium text-foreground' : 'text-muted-foreground',
                  )}
                >
                  <Icon aria-hidden className="size-4 shrink-0" />
                  <span className={cn('truncate', iconsOnly && 'sr-only')}>{f.name}</span>
                  {count > 0 && (
                    <span
                      className={cn(
                        'rounded-full bg-primary font-medium text-primary-foreground text-[11px] tabular-nums',
                        iconsOnly
                          ? 'absolute top-0.5 right-0.5 min-w-4 px-1 text-center'
                          : 'ml-auto px-1.5',
                      )}
                    >
                      <span aria-hidden>{count}</span>
                      <span className="sr-only">
                        , {labels.unread.replace('{count}', String(count))}
                      </span>
                    </span>
                  )}
                </button>
              </li>
            )
          })}
        </ul>
      </nav>
      {narrow ? (
        <div className="min-w-0 flex-1">{thread ? reading : list}</div>
      ) : (
        <ResizablePanelGroup className="min-w-0 flex-1">
          <ResizablePanel defaultSize={42} minSize={30} maxSize={60}>
            {list}
          </ResizablePanel>
          <ResizableHandle withHandle />
          <ResizablePanel minSize={35}>{reading}</ResizablePanel>
        </ResizablePanelGroup>
      )}
    </section>
  )
}

export { Mail01 }
