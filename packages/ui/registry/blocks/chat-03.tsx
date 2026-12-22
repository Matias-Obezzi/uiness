'use client'

import {
  ArrowLeftIcon,
  CheckCircle2Icon,
  ChevronDownIcon,
  MessageSquareQuoteIcon,
  PanelRightIcon,
  RotateCcwIcon,
  SendHorizontalIcon,
  StickyNoteIcon,
  XIcon,
} from 'lucide-react'
import * as React from 'react'
import { type Attachment, Attachments } from '@/components/ui/attachments'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import {
  ChatBubble,
  ChatDaySeparator,
  ChatMessages,
  formatChatDay,
  groupChatMessages,
} from '@/components/ui/chat-thread'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { SegmentedControl, SegmentedControlItem } from '@/components/ui/segmented-control'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'

export interface SupportAgent {
  id: string
  name: string
  avatar?: string
}

export interface SupportCustomer {
  name: string
  email: string
  avatar?: string
  plan?: string
  location?: string
  /** ISO date they signed up. */
  since?: string
  tags?: string[]
  /** Their earlier conversations. */
  history?: { subject: string; date: string }[]
}

export interface SupportMessage {
  id: string
  text: string
  /** ISO date. */
  createdAt: string
  /** `note` is internal: the team sees it, the customer never does. */
  from: 'customer' | 'agent' | 'note'
  /** Who wrote an answer or a note. */
  agentId?: string
  attachments?: Attachment[]
}

export interface SupportConversation {
  id: string
  subject: string
  customer: SupportCustomer
  /** Oldest first. */
  messages: SupportMessage[]
  status: 'open' | 'closed'
  assigneeId?: string | null
  urgent?: boolean
  unread?: boolean
}

export interface CannedReply {
  id: string
  title: string
  /** `{name}` becomes the customer's first name. */
  text: string
}

export type SupportView = 'mine' | 'open' | 'closed'

export interface Chat03Labels {
  queue: string
  views: Record<SupportView, string>
  empty: string
  urgent: string
  unread: string
  unassigned: string
  assign: string
  assignedTo: (name: string) => string
  close: string
  reopen: string
  closedNotice: string
  details: string
  hideDetails: string
  back: string
  reply: string
  note: string
  internalNote: string
  replyPlaceholder: string
  notePlaceholder: string
  cannedReplies: string
  send: string
  addNote: string
  customer: string
  plan: string
  location: string
  since: string
  history: string
  you: string
}

export interface Chat03Props extends React.ComponentProps<'section'> {
  /** Read once, on mount. */
  conversations?: SupportConversation[]
  agents?: SupportAgent[]
  /** You. Default the first agent. */
  currentAgentId?: string
  cannedReplies?: CannedReply[]
  /** Called after an answer or a note joins the conversation. */
  onReply?: (conversationId: string, message: { text: string; note: boolean }) => void
  onAssign?: (conversationId: string, agentId: string | null) => void
  onStatusChange?: (conversationId: string, status: 'open' | 'closed') => void
  locale?: string
  labels?: Partial<Chat03Labels>
}

const defaultLabels: Chat03Labels = {
  queue: 'Conversations',
  views: { mine: 'Mine', open: 'Open', closed: 'Closed' },
  empty: 'Nothing here. Nice work.',
  urgent: 'Urgent',
  unread: 'unread',
  unassigned: 'Unassigned',
  assign: 'Assign',
  assignedTo: (name: string) => `Assigned to ${name}`,
  close: 'Close',
  reopen: 'Reopen',
  closedNotice: 'This conversation is closed.',
  details: 'Customer details',
  hideDetails: 'Hide customer details',
  back: 'Back to conversations',
  reply: 'Reply',
  note: 'Note',
  internalNote: 'Internal note',
  replyPlaceholder: 'Write a reply…',
  notePlaceholder: 'Only your team sees notes…',
  cannedReplies: 'Saved replies',
  send: 'Send',
  addNote: 'Add note',
  customer: 'Customer',
  plan: 'Plan',
  location: 'Location',
  since: 'Customer since',
  history: 'Earlier conversations',
  you: 'You',
}

const ago = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString()

const defaultAgents: SupportAgent[] = [
  { id: 'me', name: 'Sam Rivera' },
  { id: 'ines', name: 'Inés Duarte', avatar: '/img/gallery-4.png' },
  { id: 'theo', name: 'Theo Becker' },
]

const defaultCanned: CannedReply[] = [
  {
    id: 'hello',
    title: 'Greeting',
    text: 'Hi {name}, thanks for reaching out! Let me look into this for you.',
  },
  {
    id: 'refund',
    title: 'Refund on its way',
    text: 'Hi {name}, I have issued the refund. It shows on your statement in 5 to 10 days.',
  },
  {
    id: 'logs',
    title: 'Ask for details',
    text: 'Could you send a screenshot and the browser you use, {name}? That helps us find it fast.',
  },
]

const makeDefault = (): SupportConversation[] => [
  {
    id: 'c1',
    subject: 'Charged twice this month',
    status: 'open',
    assigneeId: 'me',
    urgent: true,
    unread: true,
    customer: {
      name: 'Priya Natarajan',
      email: 'priya@lumen.io',
      plan: 'Team, yearly',
      location: 'Toronto, Canada',
      since: '2023-03-14',
      tags: ['Billing', 'VIP'],
      history: [
        { subject: 'Adding seats mid-cycle', date: '2024-11-02' },
        { subject: 'Invoice with VAT number', date: '2024-06-19' },
      ],
    },
    messages: [
      {
        id: 'c1m1',
        from: 'customer',
        text: 'Hi, I see two charges of $240 on my card for December. Can you check?',
        createdAt: ago(42),
        attachments: [
          {
            id: 'c1a1',
            name: 'statement.png',
            type: 'image/png',
            size: 184_000,
            url: '/img/gallery-1.png',
          },
        ],
      },
      {
        id: 'c1m2',
        from: 'note',
        agentId: 'ines',
        text: 'Stripe shows a retry after a failed 3DS check. The first one should be voided.',
        createdAt: ago(30),
      },
      {
        id: 'c1m3',
        from: 'customer',
        text: 'Any news? Our finance team is asking.',
        createdAt: ago(6),
      },
    ],
  },
  {
    id: 'c2',
    subject: 'Cannot invite a teammate',
    status: 'open',
    assigneeId: 'me',
    customer: { name: 'Jonas Weber', email: 'jonas@kraft.de', plan: 'Starter', tags: ['Bug'] },
    messages: [
      {
        id: 'c2m1',
        from: 'customer',
        text: 'The invite button does nothing when I press it.',
        createdAt: ago(60 * 3),
      },
      {
        id: 'c2m2',
        from: 'agent',
        agentId: 'me',
        text: 'Sorry about that, Jonas. Which browser are you on?',
        createdAt: ago(60 * 2.5),
      },
      { id: 'c2m3', from: 'customer', text: 'Safari 17.', createdAt: ago(60 * 2) },
    ],
  },
  {
    id: 'c3',
    subject: 'Export to CSV',
    status: 'open',
    assigneeId: null,
    unread: true,
    customer: { name: 'Aiko Tanaka', email: 'aiko@hoshi.jp', plan: 'Free' },
    messages: [
      {
        id: 'c3m1',
        from: 'customer',
        text: 'Is there a way to export all my projects to CSV?',
        createdAt: ago(18),
      },
    ],
  },
  {
    id: 'c4',
    subject: 'Dark mode in the mobile app',
    status: 'closed',
    assigneeId: 'theo',
    customer: { name: 'Rosa Martín', email: 'rosa@sol.es', plan: 'Team' },
    messages: [
      {
        id: 'c4m1',
        from: 'customer',
        text: 'Will the app get a dark mode?',
        createdAt: ago(60 * 30),
      },
      {
        id: 'c4m2',
        from: 'agent',
        agentId: 'theo',
        text: 'It shipped yesterday in version 4.2. Enjoy!',
        createdAt: ago(60 * 28),
      },
    ],
  },
]

const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((part) => part.charAt(0))
    .slice(0, 2)
    .join('')
    .toUpperCase()

function Person({ name, src, className }: { name: string; src?: string; className?: string }) {
  return (
    <Avatar aria-hidden className={className}>
      {src ? <AvatarImage src={src} alt="" /> : null}
      <AvatarFallback className="text-[0.6875rem]">{initials(name)}</AvatarFallback>
    </Avatar>
  )
}

/**
 * A support inbox for agents. The queue on the left shows your conversations, every open one or
 * the closed ones, urgent and unread first to catch the eye, with how long each customer has been
 * waiting. The open conversation reads like a chat, with internal notes in yellow that only the
 * team sees; answer in place, or drop in a saved reply. Assign it to someone and close it from
 * its header. The customer's plan, tags and earlier conversations sit on the right.
 */
function Chat03({
  conversations: conversationsProp,
  agents = defaultAgents,
  currentAgentId,
  cannedReplies = defaultCanned,
  onReply,
  onAssign,
  onStatusChange,
  locale,
  labels: labelsProp,
  className,
  ...props
}: Chat03Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const me = currentAgentId ?? agents[0]?.id ?? ''
  const [conversations, setConversations] = React.useState(() => {
    const list = conversationsProp ?? makeDefault()
    return list.map((c, i) => (i === 0 ? { ...c, unread: false } : c))
  })
  const [view, setView] = React.useState<SupportView>('mine')
  const [activeId, setActiveId] = React.useState(() => conversations[0]?.id)
  const [showList, setShowList] = React.useState(true)
  const [showDetails, setShowDetails] = React.useState(false)
  const [mode, setMode] = React.useState<'reply' | 'note'>('reply')
  const [draft, setDraft] = React.useState('')
  const listRef = React.useRef<HTMLDivElement>(null)
  const headingRef = React.useRef<HTMLHeadingElement>(null)
  const boxRef = React.useRef<HTMLTextAreaElement>(null)
  const headingId = React.useId()

  const time = React.useMemo(
    () => new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit' }),
    [locale],
  )
  const date = React.useMemo(
    // Plain dates like 2023-03-14 parse as UTC midnight; read them back in UTC too.
    () =>
      new Intl.DateTimeFormat(locale, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        timeZone: 'UTC',
      }),
    [locale],
  )
  // Waiting times count from here, moved on every minute.
  const [now, setNow] = React.useState(() => Date.now())
  React.useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60_000)
    return () => clearInterval(timer)
  }, [])
  /** "6m", "3h", "2d": how long since the customer last wrote. */
  const waiting = (iso: string) => {
    const minutes = Math.max(0, (now - new Date(iso).getTime()) / 60_000)
    const [value, unit] =
      minutes < 60
        ? [minutes, 'minute']
        : minutes < 1440
          ? [minutes / 60, 'hour']
          : [minutes / 1440, 'day']
    return new Intl.NumberFormat(locale, { style: 'unit', unit, unitDisplay: 'narrow' }).format(
      Math.floor(value),
    )
  }

  const inView = (c: SupportConversation, v: SupportView) =>
    v === 'closed'
      ? c.status === 'closed'
      : c.status === 'open' && (v === 'open' || c.assigneeId === me)
  const queue = conversations
    .filter((c) => inView(c, view))
    .sort((a, b) => Number(!!b.urgent) - Number(!!a.urgent))
  const active = conversations.find((c) => c.id === activeId)
  const agentOf = (id?: string | null) => agents.find((a) => a.id === id)
  const firstName = active?.customer.name.split(/\s+/)[0] ?? ''

  const update = (id: string, patch: Partial<SupportConversation>) =>
    setConversations((list) => list.map((c) => (c.id === id ? { ...c, ...patch } : c)))

  const open = (id: string) => {
    setActiveId(id)
    setShowList(false)
    setDraft('')
    update(id, { unread: false })
    requestAnimationFrame(() => {
      if (listRef.current?.offsetParent === null) headingRef.current?.focus()
    })
  }

  const send = (event?: React.FormEvent) => {
    event?.preventDefault()
    const text = draft.trim()
    if (!text || !active) return
    const message: SupportMessage = {
      id: `sent-${active.messages.length}`,
      text,
      createdAt: new Date().toISOString(),
      from: mode === 'note' ? 'note' : 'agent',
      agentId: me,
    }
    update(active.id, { messages: [...active.messages, message] })
    setDraft('')
    onReply?.(active.id, { text, note: mode === 'note' })
  }

  const setStatus = (status: 'open' | 'closed') => {
    if (!active) return
    update(active.id, { status })
    onStatusChange?.(active.id, status)
  }

  const queueColumn = (
    <div
      ref={listRef}
      className={cn(
        'w-full shrink-0 flex-col border-r @3xl:flex @3xl:w-72',
        showList ? 'flex' : 'hidden',
      )}
    >
      <div className="flex shrink-0 flex-col gap-3 border-b p-3">
        <h2 className="font-semibold text-base">{labels.queue}</h2>
        <SegmentedControl
          aria-label={labels.queue}
          value={view}
          onValueChange={(v) => setView(v as SupportView)}
          size="sm"
          fullWidth
        >
          {(['mine', 'open', 'closed'] as const).map((v) => (
            <SegmentedControlItem key={v} value={v}>
              {labels.views[v]}
              <span className="text-muted-foreground tabular-nums">
                {conversations.filter((c) => inView(c, v)).length}
              </span>
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
      </div>
      {queue.length === 0 ? (
        <p className="p-6 text-center text-muted-foreground">{labels.empty}</p>
      ) : (
        <ul aria-label={labels.views[view]} className="min-h-0 flex-1 overflow-y-auto p-1.5">
          {queue.map((c) => {
            const last = c.messages[c.messages.length - 1]
            const lastCustomer = [...c.messages].reverse().find((m) => m.from === 'customer')
            const assignee = agentOf(c.assigneeId)
            return (
              <li key={c.id}>
                <button
                  type="button"
                  aria-current={c.id === activeId ? 'true' : undefined}
                  onClick={() => open(c.id)}
                  className="flex w-full gap-3 rounded-lg p-2.5 text-left outline-none transition-colors hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-[current]:bg-accent"
                >
                  <Person name={c.customer.name} src={c.customer.avatar} className="size-9" />
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="flex items-baseline gap-2">
                      <span className={cn('truncate', c.unread ? 'font-semibold' : 'font-medium')}>
                        {c.customer.name}
                      </span>
                      {c.unread && <span className="sr-only">, {labels.unread}</span>}
                      {lastCustomer && c.status === 'open' && (
                        <span className="ml-auto shrink-0 text-muted-foreground text-xs tabular-nums">
                          {waiting(lastCustomer.createdAt)}
                        </span>
                      )}
                    </span>
                    <span className="truncate font-medium text-xs">{c.subject}</span>
                    <span className="truncate text-muted-foreground text-xs">{last?.text}</span>
                    <span className="mt-1 flex items-center gap-1.5">
                      {c.urgent && (
                        <span className="rounded-full bg-destructive/10 px-1.5 py-px font-medium text-[11px] text-destructive">
                          {labels.urgent}
                        </span>
                      )}
                      {assignee ? (
                        <span title={labels.assignedTo(assignee.name)} className="ml-auto">
                          <Person name={assignee.name} src={assignee.avatar} className="size-5" />
                          <span className="sr-only">{labels.assignedTo(assignee.name)}</span>
                        </span>
                      ) : (
                        <span className="ml-auto text-[11px] text-muted-foreground">
                          {labels.unassigned}
                        </span>
                      )}
                    </span>
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )

  const details = active && (
    <aside
      aria-label={labels.details}
      className={cn(
        'absolute inset-y-0 right-0 z-10 w-full max-w-72 flex-col gap-5 overflow-y-auto border-l bg-background p-4 shadow-lg @5xl:static @5xl:flex @5xl:shadow-none',
        showDetails ? 'flex' : 'hidden',
      )}
    >
      <div className="flex items-start gap-3">
        <Person name={active.customer.name} src={active.customer.avatar} className="size-11" />
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-semibold">{active.customer.name}</h3>
          <a
            href={`mailto:${active.customer.email}`}
            className="block truncate text-muted-foreground text-xs underline-offset-2 hover:underline"
          >
            {active.customer.email}
          </a>
        </div>
        <Button
          variant="ghost"
          size="icon"
          aria-label={labels.hideDetails}
          title={labels.hideDetails}
          onClick={() => setShowDetails(false)}
          className="-mt-1 -mr-2 size-8 @5xl:hidden"
        >
          <XIcon />
        </Button>
      </div>
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-2 text-xs">
        {(
          [
            [labels.plan, active.customer.plan],
            [labels.location, active.customer.location],
            [
              labels.since,
              active.customer.since ? date.format(new Date(active.customer.since)) : undefined,
            ],
          ] as const
        ).map(([term, value]) =>
          value ? (
            <React.Fragment key={term}>
              <dt className="text-muted-foreground">{term}</dt>
              <dd className="font-medium">{value}</dd>
            </React.Fragment>
          ) : null,
        )}
      </dl>
      {active.customer.tags?.length ? (
        <ul className="flex flex-wrap gap-1">
          {active.customer.tags.map((tag) => (
            <li key={tag} className="rounded-full bg-muted px-2 py-0.5 font-medium text-xs">
              {tag}
            </li>
          ))}
        </ul>
      ) : null}
      {active.customer.history?.length ? (
        <section className="flex flex-col gap-2">
          <h4 className="font-medium text-muted-foreground text-xs">{labels.history}</h4>
          <ul className="flex flex-col gap-1.5">
            {active.customer.history.map((h) => (
              <li key={h.subject + h.date} className="rounded-lg border p-2 text-xs">
                <p className="truncate font-medium">{h.subject}</p>
                <time dateTime={h.date} className="text-muted-foreground">
                  {date.format(new Date(h.date))}
                </time>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </aside>
  )

  const authorOf = (m: SupportMessage) =>
    m.from === 'customer' ? 'customer' : `${m.from}:${m.agentId ?? ''}`

  const conversationColumn = active ? (
    <div className={cn('min-w-0 flex-1 flex-col @3xl:flex', showList ? 'hidden' : 'flex')}>
      <header className="flex h-14 shrink-0 items-center gap-1 border-b px-2">
        <Button
          variant="ghost"
          size="icon"
          aria-label={labels.back}
          title={labels.back}
          onClick={() => setShowList(true)}
          className="@3xl:hidden"
        >
          <ArrowLeftIcon />
        </Button>
        <div className="min-w-0 flex-1 px-1">
          <h2
            ref={headingRef}
            id={headingId}
            tabIndex={-1}
            className="truncate font-semibold outline-none"
          >
            {active.subject}
          </h2>
          <p className="truncate text-muted-foreground text-xs">{active.customer.name}</p>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="sm"
              aria-label={`${labels.assign}: ${agentOf(active.assigneeId)?.name ?? labels.unassigned}`}
              className="gap-1.5"
            >
              {agentOf(active.assigneeId) ? (
                <Person
                  name={agentOf(active.assigneeId)?.name ?? ''}
                  src={agentOf(active.assigneeId)?.avatar}
                  className="size-5"
                />
              ) : null}
              <span className="hidden @lg:inline">
                {agentOf(active.assigneeId)?.name ?? labels.unassigned}
              </span>
              <ChevronDownIcon aria-hidden />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>{labels.assign}</DropdownMenuLabel>
            <DropdownMenuRadioGroup
              value={active.assigneeId ?? ''}
              onValueChange={(value) => {
                update(active.id, { assigneeId: value || null })
                onAssign?.(active.id, value || null)
              }}
            >
              {agents.map((a) => (
                <DropdownMenuRadioItem key={a.id} value={a.id}>
                  {a.id === me ? `${a.name} (${labels.you})` : a.name}
                </DropdownMenuRadioItem>
              ))}
              <DropdownMenuSeparator />
              <DropdownMenuRadioItem value="">{labels.unassigned}</DropdownMenuRadioItem>
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>
        {active.status === 'open' ? (
          <Button variant="outline" size="sm" onClick={() => setStatus('closed')}>
            <CheckCircle2Icon aria-hidden />
            {labels.close}
          </Button>
        ) : (
          <Button variant="outline" size="sm" onClick={() => setStatus('open')}>
            <RotateCcwIcon aria-hidden />
            {labels.reopen}
          </Button>
        )}
        <Button
          variant="ghost"
          size="icon"
          aria-label={labels.details}
          title={labels.details}
          aria-expanded={showDetails}
          onClick={() => setShowDetails(!showDetails)}
          className="@5xl:hidden"
        >
          <PanelRightIcon />
        </Button>
      </header>
      <ChatMessages aria-labelledby={headingId} className="bg-muted/20">
        {groupChatMessages(
          active.messages.map((m) => ({ id: m.id, createdAt: m.createdAt, authorId: authorOf(m) })),
        ).map((row) => {
          if (row.type === 'day') {
            const label = formatChatDay(row.date, locale)
            return (
              <ChatDaySeparator key={row.key} role="separator" aria-label={label}>
                {label}
              </ChatDaySeparator>
            )
          }
          const items = row.messages.map(
            (item) => active.messages.find((m) => m.id === item.id) as SupportMessage,
          )
          const first = items[0] as SupportMessage
          const agent = agentOf(first.agentId)
          const who =
            first.from === 'customer'
              ? active.customer.name
              : first.agentId === me
                ? labels.you
                : (agent?.name ?? '')
          const stamp = (
            <time dateTime={first.createdAt}>{time.format(new Date(first.createdAt))}</time>
          )
          if (first.from === 'note') {
            return (
              <div key={row.key} className="flex flex-col gap-1.5">
                {items.map((m) => (
                  <div
                    key={m.id}
                    className="rounded-lg border border-amber-300/60 bg-amber-50 px-3 py-2 dark:border-amber-500/30 dark:bg-amber-500/10"
                  >
                    <p className="mb-1 flex items-center gap-1.5 font-medium text-amber-800 text-xs dark:text-amber-300">
                      <StickyNoteIcon aria-hidden className="size-3.5" />
                      {labels.internalNote} · {who} · {stamp}
                    </p>
                    <p className="whitespace-pre-wrap">{m.text}</p>
                  </div>
                ))}
              </div>
            )
          }
          const self = first.from === 'agent'
          return (
            <div key={row.key} className={cn('flex items-end gap-2', self && 'flex-row-reverse')}>
              <Person
                name={first.from === 'customer' ? active.customer.name : (agent?.name ?? '?')}
                src={first.from === 'customer' ? active.customer.avatar : agent?.avatar}
                className="mb-0.5 size-7"
              />
              <div
                className={cn(
                  'flex min-w-0 max-w-[80%] flex-col gap-1',
                  self ? 'items-end' : 'items-start',
                )}
              >
                <p className="px-1 text-xs">
                  <span className="font-medium">{who}</span>{' '}
                  <span className="text-muted-foreground">{stamp}</span>
                </p>
                {items.map((m, i) => (
                  <React.Fragment key={m.id}>
                    {m.attachments?.length ? <Attachments items={m.attachments} /> : null}
                    <ChatBubble
                      self={self}
                      position={
                        items.length === 1
                          ? 'single'
                          : i === 0
                            ? 'first'
                            : i === items.length - 1
                              ? 'last'
                              : 'middle'
                      }
                    >
                      <span className="sr-only">{who}: </span>
                      {m.text}
                    </ChatBubble>
                  </React.Fragment>
                ))}
              </div>
            </div>
          )
        })}
      </ChatMessages>
      {active.status === 'closed' ? (
        <div className="flex shrink-0 items-center justify-between gap-3 border-t bg-muted/40 px-4 py-3">
          <p className="text-muted-foreground">{labels.closedNotice}</p>
          <Button size="sm" variant="outline" onClick={() => setStatus('open')}>
            {labels.reopen}
          </Button>
        </div>
      ) : (
        <form
          onSubmit={send}
          className={cn(
            'shrink-0 border-t p-3',
            mode === 'note' && 'bg-amber-50/70 dark:bg-amber-500/5',
          )}
        >
          <div className="mb-2 flex items-center gap-2">
            <SegmentedControl
              aria-label={labels.reply}
              value={mode}
              onValueChange={(v) => setMode(v as 'reply' | 'note')}
              size="sm"
            >
              <SegmentedControlItem value="reply">{labels.reply}</SegmentedControlItem>
              <SegmentedControlItem value="note">{labels.note}</SegmentedControlItem>
            </SegmentedControl>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button type="button" variant="ghost" size="sm" className="ml-auto">
                  <MessageSquareQuoteIcon aria-hidden />
                  <span className="sr-only @md:not-sr-only">{labels.cannedReplies}</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-72">
                <DropdownMenuLabel>{labels.cannedReplies}</DropdownMenuLabel>
                {cannedReplies.map((r) => {
                  const text = r.text.replaceAll('{name}', firstName)
                  return (
                    <DropdownMenuItem
                      key={r.id}
                      onSelect={() => {
                        setDraft((d) => (d.trim() ? `${d.trimEnd()}\n\n${text}` : text))
                        requestAnimationFrame(() => boxRef.current?.focus())
                      }}
                      className="flex-col items-start gap-0.5"
                    >
                      <span className="font-medium">{r.title}</span>
                      <span className="line-clamp-2 text-muted-foreground text-xs">{text}</span>
                    </DropdownMenuItem>
                  )
                })}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
          <Textarea
            ref={boxRef}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) send(event)
            }}
            aria-label={mode === 'note' ? labels.internalNote : labels.reply}
            placeholder={mode === 'note' ? labels.notePlaceholder : labels.replyPlaceholder}
            className="min-h-16 resize-none bg-background"
          />
          <div className="mt-2 flex justify-end">
            <Button type="submit" size="sm" disabled={!draft.trim()}>
              {mode === 'note' ? (
                <StickyNoteIcon aria-hidden />
              ) : (
                <SendHorizontalIcon aria-hidden />
              )}
              {mode === 'note' ? labels.addNote : labels.send}
            </Button>
          </div>
        </form>
      )}
    </div>
  ) : (
    <div className={cn('flex-1 @3xl:block', showList ? 'hidden' : 'block')} />
  )

  return (
    <section
      data-slot="block-chat-03"
      aria-label={labels.queue}
      className={cn(
        '@container relative flex h-[40rem] w-full overflow-hidden bg-background text-sm',
        className,
      )}
      {...props}
    >
      {queueColumn}
      {conversationColumn}
      {details}
    </section>
  )
}

export { Chat03 }
