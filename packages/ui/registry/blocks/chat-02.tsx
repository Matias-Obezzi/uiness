'use client'

import {
  ArrowLeftIcon,
  CheckCheckIcon,
  CheckIcon,
  PinIcon,
  ReplyIcon,
  SearchIcon,
  XIcon,
} from 'lucide-react'
import * as React from 'react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import {
  ChatBubble,
  ChatComposer,
  ChatDaySeparator,
  type ChatMessage,
  ChatMessages,
  ChatTypingIndicator,
  formatChatDay,
  groupChatMessages,
} from '@/components/ui/chat-thread'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { cn } from '@/lib/utils'

export interface MessengerContact {
  id: string
  name: string
  avatar?: string
  online?: boolean
}

export type MessengerReceipt = 'sent' | 'delivered' | 'read'

export interface MessengerMessage {
  id: string
  text: string
  /** ISO date. */
  createdAt: string
  fromMe?: boolean
  /** How far your own message got. */
  receipt?: MessengerReceipt
  /** Id of the message this one answers, quoted above it. */
  replyTo?: string
}

export interface MessengerConversation {
  id: string
  contact: MessengerContact
  /** Oldest first. */
  messages: MessengerMessage[]
  unread?: number
  /** Pinned conversations stay on top. */
  pinned?: boolean
  /** The contact is writing right now. */
  typing?: boolean
}

export interface Chat02Labels {
  title: string
  search: string
  noResults: string
  pinned: string
  unread: (count: number) => string
  back: string
  online: string
  typing: string
  you: string
  reply: string
  replyingTo: (name: string) => string
  cancelReply: string
  message: string
  receipts: Record<MessengerReceipt, string>
}

export interface Chat02Props extends React.ComponentProps<'section'> {
  /** Read once, on mount. */
  conversations?: MessengerConversation[]
  /** Called after a message joins its conversation. */
  onSend?: (conversationId: string, message: { text: string; replyTo?: string }) => void
  /** Called when a conversation opens, which marks it read. */
  onOpen?: (conversationId: string) => void
  locale?: string
  labels?: Partial<Chat02Labels>
}

const defaultLabels: Chat02Labels = {
  title: 'Chats',
  search: 'Search chats',
  noResults: 'No chats match.',
  pinned: 'Pinned',
  unread: (count: number) => (count === 1 ? '1 unread message' : `${count} unread messages`),
  back: 'Back to chats',
  online: 'online',
  typing: 'typing…',
  you: 'You',
  reply: 'Reply',
  replyingTo: (name: string) => `Replying to ${name}`,
  cancelReply: 'Cancel reply',
  message: 'Message',
  receipts: { sent: 'Sent', delivered: 'Delivered', read: 'Read' },
}

const ago = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString()

const makeDefault = (): MessengerConversation[] => [
  {
    id: 'maya',
    pinned: true,
    typing: true,
    contact: { id: 'maya', name: 'Maya Okafor', online: true, avatar: '/img/gallery-2.png' },
    messages: [
      { id: 'm1', text: 'Are we still on for climbing tonight?', createdAt: ago(60 * 25) },
      {
        id: 'm2',
        text: 'Yes! 7pm at the north wall.',
        createdAt: ago(60 * 24),
        fromMe: true,
        receipt: 'read',
      },
      { id: 'm3', text: 'That was so much fun 🧗', createdAt: ago(40) },
      { id: 'm4', text: 'Same time next week?', createdAt: ago(39) },
      {
        id: 'm5',
        text: 'Definitely. I will book the wall.',
        createdAt: ago(20),
        fromMe: true,
        receipt: 'read',
        replyTo: 'm4',
      },
      { id: 'm6', text: 'Also, did you see the photos?', createdAt: ago(4) },
    ],
    unread: 1,
  },
  {
    id: 'kenji',
    contact: { id: 'kenji', name: 'Kenji Mori' },
    messages: [
      { id: 'k1', text: 'Sending the slides tonight.', createdAt: ago(60 * 3) },
      {
        id: 'k2',
        text: 'Perfect, thanks!',
        createdAt: ago(60 * 2),
        fromMe: true,
        receipt: 'delivered',
      },
    ],
  },
  {
    id: 'family',
    contact: { id: 'family', name: 'Family', online: true },
    messages: [
      { id: 'f1', text: 'Dinner on Sunday at ours?', createdAt: ago(60 * 5) },
      { id: 'f2', text: 'Bring dessert 🍰', createdAt: ago(60 * 4.5) },
      { id: 'f3', text: 'Who is picking up grandma?', createdAt: ago(60 * 4) },
    ],
    unread: 3,
  },
  {
    id: 'lena',
    contact: { id: 'lena', name: 'Lena Fischer' },
    messages: [
      {
        id: 'l1',
        text: 'Happy birthday!! 🎂',
        createdAt: ago(60 * 50),
        fromMe: true,
        receipt: 'sent',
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

/** How far a bubble has to travel before letting go replies to it. */
const SWIPE = 56

function ContactAvatar({ contact, className }: { contact: MessengerContact; className?: string }) {
  return (
    <span aria-hidden className={cn('relative shrink-0', className)}>
      <Avatar className="size-full">
        {contact.avatar ? <AvatarImage src={contact.avatar} alt="" /> : null}
        <AvatarFallback>{initials(contact.name)}</AvatarFallback>
      </Avatar>
      {contact.online && (
        <span
          aria-hidden
          className="absolute right-0 bottom-0 size-3 rounded-full bg-emerald-500 ring-2 ring-background"
        />
      )}
    </span>
  )
}

function Receipt({ receipt, labels }: { receipt: MessengerReceipt; labels: Chat02Labels }) {
  const Icon = receipt === 'sent' ? CheckIcon : CheckCheckIcon
  return (
    <span role="img" aria-label={labels.receipts[receipt]} title={labels.receipts[receipt]}>
      <Icon
        aria-hidden
        className={cn('size-3.5', receipt === 'read' ? 'text-sky-400' : 'opacity-70')}
      />
    </span>
  )
}

/**
 * A phone messenger. The list of chats puts pinned ones first and shows the last line, its time,
 * read receipts and unread counts, or that the other person is typing. A chat opens full screen
 * with bubbles grouped by day, ticks for sent, delivered and read, and a typing indicator. Swipe
 * a bubble to the right to reply to it; the reply quotes it above your answer.
 */
function Chat02({
  conversations: conversationsProp,
  onSend,
  onOpen,
  locale,
  labels: labelsProp,
  className,
  ...props
}: Chat02Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const reduced = useReducedMotion()
  const [conversations, setConversations] = React.useState(() => conversationsProp ?? makeDefault())
  const [openId, setOpenId] = React.useState<string | null>(null)
  const [query, setQuery] = React.useState('')
  const [replyTo, setReplyTo] = React.useState<string | null>(null)
  const [drag, setDrag] = React.useState<{ id: string; dx: number } | null>(null)
  const dragStart = React.useRef<{ x: number; y: number; axis: 'x' | 'y' | null } | null>(null)
  const rootRef = React.useRef<HTMLElement>(null)
  const headingId = React.useId()

  const time = React.useMemo(
    () => new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit' }),
    [locale],
  )
  const day = React.useMemo(
    () => new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric' }),
    [locale],
  )
  const stamp = (iso: string) => {
    const date = new Date(iso)
    return date.toDateString() === new Date().toDateString() ? time.format(date) : day.format(date)
  }

  const conversation = conversations.find((c) => c.id === openId)
  const last = (c: MessengerConversation) => c.messages[c.messages.length - 1]
  const sorted = conversations
    .filter((c) => c.contact.name.toLowerCase().includes(query.trim().toLowerCase()))
    .sort(
      (a, b) =>
        Number(!!b.pinned) - Number(!!a.pinned) ||
        (last(b)?.createdAt ?? '').localeCompare(last(a)?.createdAt ?? ''),
    )

  const focusLater = (selector: string) =>
    requestAnimationFrame(() =>
      rootRef.current?.querySelector<HTMLElement>(selector)?.focus({ preventScroll: true }),
    )

  const open = (id: string) => {
    setOpenId(id)
    setReplyTo(null)
    setConversations((list) => list.map((c) => (c.id === id ? { ...c, unread: 0 } : c)))
    onOpen?.(id)
    focusLater(`[id="${headingId}"]`)
  }

  const back = () => {
    const id = openId
    setOpenId(null)
    focusLater(`[data-conversation="${id}"]`)
  }

  const startReply = (id: string) => {
    setReplyTo(id)
    focusLater('[data-slot=chat-composer] textarea')
  }

  const send = (text: string) => {
    if (!conversation) return
    const message: MessengerMessage = {
      id: `sent-${Date.now()}`,
      text,
      createdAt: new Date().toISOString(),
      fromMe: true,
      receipt: 'sent',
      replyTo: replyTo ?? undefined,
    }
    setConversations((list) =>
      list.map((c) =>
        c.id === conversation.id ? { ...c, messages: [...c.messages, message] } : c,
      ),
    )
    setReplyTo(null)
    onSend?.(conversation.id, { text, replyTo: replyTo ?? undefined })
  }

  const swipe = {
    onPointerDown: (event: React.PointerEvent, id: string) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return
      dragStart.current = { x: event.clientX, y: event.clientY, axis: null }
      setDrag({ id, dx: 0 })
    },
    onPointerMove: (event: React.PointerEvent) => {
      const start = dragStart.current
      if (!start || !drag) return
      const dx = event.clientX - start.x
      const dy = event.clientY - start.y
      // Sideways moves swipe, up and down ones are left to the scroll.
      if (!start.axis && Math.hypot(dx, dy) > 6) {
        start.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y'
        if (start.axis === 'x') event.currentTarget.setPointerCapture?.(event.pointerId)
      }
      if (start.axis === 'x') setDrag({ id: drag.id, dx: Math.max(0, Math.min(dx, SWIPE + 16)) })
    },
    onPointerUp: () => {
      if (drag && drag.dx >= SWIPE) startReply(drag.id)
      dragStart.current = null
      setDrag(null)
    },
  }

  const quoted = (id?: string) => conversation?.messages.find((m) => m.id === id)
  const quoteName = (m?: MessengerMessage) =>
    m?.fromMe ? labels.you : (conversation?.contact.name ?? '')

  const list = (
    <div className="flex h-full flex-col">
      <header className="flex shrink-0 flex-col gap-3 px-4 pt-4 pb-2">
        <h2 className="font-bold text-2xl tracking-tight">{labels.title}</h2>
        <label className="relative flex items-center">
          <SearchIcon
            aria-hidden
            className="pointer-events-none absolute left-3 size-4 text-muted-foreground"
          />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={labels.search}
            aria-label={labels.search}
            className="h-10 w-full rounded-full bg-muted pr-3 pl-9 text-base outline-none placeholder:text-muted-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 md:text-sm"
          />
        </label>
      </header>
      {sorted.length === 0 ? (
        <p className="px-4 py-10 text-center text-muted-foreground">{labels.noResults}</p>
      ) : (
        <ul className="min-h-0 flex-1 overflow-y-auto px-2 pb-2">
          {sorted.map((c) => {
            const m = last(c)
            const unread = c.unread ?? 0
            return (
              <li key={c.id}>
                <button
                  type="button"
                  data-conversation={c.id}
                  onClick={() => open(c.id)}
                  className="flex w-full items-center gap-3 rounded-xl px-2 py-2.5 text-left outline-none transition-colors hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50"
                >
                  <ContactAvatar contact={c.contact} className="size-12" />
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="flex items-baseline gap-2">
                      <span className={cn('truncate', unread ? 'font-semibold' : 'font-medium')}>
                        {c.contact.name}
                      </span>
                      {m && (
                        <time
                          dateTime={m.createdAt}
                          className={cn(
                            'ml-auto shrink-0 text-xs',
                            unread ? 'font-medium text-primary' : 'text-muted-foreground',
                          )}
                        >
                          {stamp(m.createdAt)}
                        </time>
                      )}
                    </span>
                    <span className="flex items-center gap-1.5">
                      {c.typing ? (
                        <span className="truncate text-primary">{labels.typing}</span>
                      ) : (
                        <span
                          className={cn(
                            'flex min-w-0 items-center gap-1 truncate',
                            unread ? 'text-foreground' : 'text-muted-foreground',
                          )}
                        >
                          {m?.fromMe && m.receipt && (
                            <Receipt receipt={m.receipt} labels={labels} />
                          )}
                          <span className="truncate">{m?.text}</span>
                        </span>
                      )}
                      <span className="ml-auto flex shrink-0 items-center gap-1">
                        {c.pinned && (
                          <PinIcon
                            role="img"
                            aria-label={labels.pinned}
                            className="size-3.5 text-muted-foreground"
                          />
                        )}
                        {unread > 0 && (
                          <span className="min-w-5 rounded-full bg-primary px-1.5 text-center font-semibold text-[11px] text-primary-foreground tabular-nums leading-5">
                            <span aria-hidden>{unread}</span>
                            <span className="sr-only">, {labels.unread(unread)}</span>
                          </span>
                        )}
                      </span>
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

  const chat = conversation && (
    <div className="flex h-full flex-col motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-right-4">
      <header className="flex h-14 shrink-0 items-center gap-2 border-b px-2">
        <Button
          variant="ghost"
          size="icon"
          aria-label={labels.back}
          title={labels.back}
          onClick={back}
        >
          <ArrowLeftIcon />
        </Button>
        <ContactAvatar contact={conversation.contact} className="size-9" />
        <div className="min-w-0">
          <h2 id={headingId} tabIndex={-1} className="truncate font-semibold outline-none">
            {conversation.contact.name}
          </h2>
          <p
            className={cn(
              'text-xs',
              conversation.typing ? 'text-primary' : 'text-muted-foreground',
            )}
          >
            {conversation.typing ? labels.typing : conversation.contact.online ? labels.online : ''}
          </p>
        </div>
      </header>
      <ChatMessages
        aria-labelledby={headingId}
        className="bg-muted/30"
        status={
          <ChatTypingIndicator
            users={conversation.typing ? [conversation.contact] : []}
            locale={locale}
          />
        }
      >
        {groupChatMessages(
          conversation.messages.map(
            (m): ChatMessage => ({
              id: m.id,
              createdAt: m.createdAt,
              authorId: m.fromMe ? 'me' : conversation.contact.id,
            }),
          ),
        ).map((row) => {
          if (row.type === 'day') {
            const label = formatChatDay(row.date, locale)
            return (
              <ChatDaySeparator key={row.key} role="separator" aria-label={label}>
                {label}
              </ChatDaySeparator>
            )
          }
          const self = row.authorId === 'me'
          return (
            <div
              key={row.key}
              className={cn('flex flex-col gap-0.5', self ? 'items-end' : 'items-start')}
            >
              {row.messages.map((item, index) => {
                const m = conversation.messages.find((x) => x.id === item.id) as MessengerMessage
                const count = row.messages.length
                const position =
                  count === 1
                    ? 'single'
                    : index === 0
                      ? 'first'
                      : index === count - 1
                        ? 'last'
                        : 'middle'
                const dx = drag?.id === m.id ? drag.dx : 0
                const quote = quoted(m.replyTo)
                return (
                  <div
                    key={m.id}
                    data-slot="chat-message"
                    className={cn(
                      'group/message relative flex max-w-[85%] items-center gap-1 @md:max-w-[70%]',
                      self && 'flex-row-reverse',
                    )}
                  >
                    <div className="relative min-w-0">
                      {/* Behind the bubble, uncovered as it slides. */}
                      <span
                        aria-hidden
                        className="absolute top-1/2 left-0 grid size-7 -translate-y-1/2 place-items-center rounded-full bg-background text-muted-foreground shadow-sm"
                        style={{ opacity: Math.min(dx / SWIPE, 1) }}
                      >
                        <ReplyIcon className="size-4" />
                      </span>
                      <div
                        onPointerDown={(event) => swipe.onPointerDown(event, m.id)}
                        onPointerMove={swipe.onPointerMove}
                        onPointerUp={swipe.onPointerUp}
                        onPointerCancel={swipe.onPointerUp}
                        className={cn(
                          'relative touch-pan-y select-none',
                          dx === 0 &&
                            !reduced &&
                            'transition-transform duration-(--duration-normal,200ms) ease-out',
                        )}
                        style={{ transform: dx ? `translateX(${dx}px)` : undefined }}
                      >
                        <ChatBubble self={self} position={position} className="flow-root shadow-xs">
                          <span className="sr-only">
                            {self ? labels.you : conversation.contact.name}:{' '}
                          </span>
                          {quote && (
                            <span
                              className={cn(
                                'mb-1 block rounded-md border-l-2 px-2 py-1 text-xs',
                                self
                                  ? 'border-primary-foreground/60 bg-primary-foreground/15'
                                  : 'border-primary bg-background/60',
                              )}
                            >
                              <span className="block font-semibold">{quoteName(quote)}</span>
                              <span className="line-clamp-2 opacity-80">{quote.text}</span>
                            </span>
                          )}
                          {m.text}
                          <span className="float-right mt-1.5 ml-2 inline-flex translate-y-0.5 items-center gap-1 text-[10px] opacity-70">
                            <time dateTime={m.createdAt}>{time.format(new Date(m.createdAt))}</time>
                            {self && m.receipt && <Receipt receipt={m.receipt} labels={labels} />}
                          </span>
                        </ChatBubble>
                      </div>
                    </div>
                    <button
                      type="button"
                      aria-label={`${labels.reply}: ${m.text}`}
                      title={labels.reply}
                      onClick={() => startReply(m.id)}
                      className="grid size-7 shrink-0 place-items-center rounded-full text-muted-foreground opacity-0 outline-none transition-opacity hover:bg-accent hover:text-foreground focus-visible:opacity-100 focus-visible:ring-[3px] focus-visible:ring-ring/50 group-hover/message:opacity-100"
                    >
                      <ReplyIcon aria-hidden className="size-4" />
                    </button>
                  </div>
                )
              })}
            </div>
          )
        })}
      </ChatMessages>
      {replyTo && (
        <div className="flex shrink-0 items-center gap-2 border-t bg-background px-3 pt-2">
          <ReplyIcon aria-hidden className="size-4 shrink-0 text-primary" />
          <div className="min-w-0 flex-1 border-l-2 border-primary pl-2 text-xs">
            <p className="font-semibold text-primary">
              {labels.replyingTo(quoteName(quoted(replyTo)))}
            </p>
            <p className="truncate text-muted-foreground">{quoted(replyTo)?.text}</p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            aria-label={labels.cancelReply}
            title={labels.cancelReply}
            onClick={() => {
              setReplyTo(null)
              focusLater('[data-slot=chat-composer] textarea')
            }}
            className="size-8"
          >
            <XIcon />
          </Button>
        </div>
      )}
      <ChatComposer
        onSend={(draft) => send(draft.text)}
        allowAttachments={false}
        placeholder={labels.message}
        className={cn(!replyTo && 'border-t')}
      />
    </div>
  )

  return (
    <section
      ref={rootRef}
      data-slot="block-chat-02"
      aria-label={labels.title}
      className={cn('@container w-full bg-background text-sm', className)}
      {...props}
    >
      <div className="mx-auto h-[40rem] max-w-md overflow-hidden @md:border-x">{chat || list}</div>
    </section>
  )
}

export { Chat02 }
