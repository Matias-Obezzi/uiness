'use client'

import {
  ArrowLeftIcon,
  HashIcon,
  LockIcon,
  MessageSquareTextIcon,
  SendHorizontalIcon,
  SmileIcon,
  XIcon,
} from 'lucide-react'
import * as React from 'react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import {
  ChatDaySeparator,
  type ChatMessage,
  ChatMessages,
  type ChatReaction,
  ChatReactionPicker,
  formatChatDay,
  groupChatMessages,
} from '@/components/ui/chat-thread'
import { EmojiPicker } from '@/components/ui/emoji-picker'
import { MentionInput, type MentionValue, serializeMentions } from '@/components/ui/mention-input'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Presence } from '@/components/ui/presence'
import { ReactionBar } from '@/components/ui/reaction-bar'
import { cn } from '@/lib/utils'

export interface WorkspaceUser {
  id: string
  name: string
  avatar?: string
  /** A dot on the avatar. Default offline. */
  status?: 'online' | 'away' | 'offline'
}

export interface WorkspaceChannel {
  id: string
  /** Without the #. For a direct message, the other person's name. */
  name: string
  /** `dm` lists it under Direct messages with `userId`'s avatar. Default `channel`. */
  kind?: 'channel' | 'dm'
  userId?: string
  topic?: string
  private?: boolean
  /** Messages you have not read. */
  unread?: number
  /** How many of those mention you. They get a badge. */
  mentions?: number
}

export interface WorkspaceMessage
  extends Pick<ChatMessage, 'id' | 'authorId' | 'createdAt' | 'reactions'> {
  channelId: string
  text: string
  /** The message this answers in a thread. Replies stay out of the channel. */
  parentId?: string
}

export interface WorkspaceSend {
  channelId: string
  /** Mentions written out as `@Name` and `#channel`. */
  text: string
  /** Ids of the people mentioned. */
  mentions: string[]
  parentId?: string
}

export interface Chat01Labels {
  channels: string
  directMessages: string
  unread: (count: number) => string
  mentions: (count: number) => string
  back: string
  message: (channel: string) => string
  reply: string
  replyInThread: string
  replies: (count: number) => string
  thread: string
  closeThread: string
  emoji: string
  send: string
}

export interface Chat01Props extends React.ComponentProps<'section'> {
  /** Read once, on mount. */
  channels?: WorkspaceChannel[]
  users?: WorkspaceUser[]
  /** Every channel's messages, oldest first. Read once, on mount. */
  messages?: WorkspaceMessage[]
  /** You. Default the first user. */
  currentUserId?: string
  /** The channel open first. Default the first one. */
  defaultChannelId?: string
  /** Called after a message joins its channel or thread. */
  onSend?: (message: WorkspaceSend) => void
  onReact?: (messageId: string, emoji: string, added: boolean) => void
  locale?: string
  labels?: Partial<Chat01Labels>
}

const defaultLabels: Chat01Labels = {
  channels: 'Channels',
  directMessages: 'Direct messages',
  unread: (count: number) => `${count} unread`,
  mentions: (count: number) => (count === 1 ? '1 mention' : `${count} mentions`),
  back: 'Back to channels',
  message: (channel: string) => `Message ${channel}`,
  reply: 'Reply…',
  replyInThread: 'Reply in thread',
  replies: (count: number) => (count === 1 ? '1 reply' : `${count} replies`),
  thread: 'Thread',
  closeThread: 'Close thread',
  emoji: 'Emoji',
  send: 'Send',
}

const ago = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString()

const defaultUsers: WorkspaceUser[] = [
  { id: 'me', name: 'Sam Rivera', status: 'online' },
  { id: 'maya', name: 'Maya Okafor', status: 'online', avatar: '/img/gallery-2.png' },
  { id: 'kenji', name: 'Kenji Mori', status: 'away' },
  { id: 'lena', name: 'Lena Fischer', status: 'online' },
  { id: 'omar', name: 'Omar Haddad' },
]

const defaultChannels: WorkspaceChannel[] = [
  { id: 'general', name: 'general', topic: 'Company news and the odd question' },
  { id: 'design', name: 'design', topic: 'Reviews, crits and Figma links', unread: 3, mentions: 1 },
  { id: 'launch', name: 'launch', topic: 'Pricing page, live Thursday', unread: 2 },
  { id: 'leads', name: 'leads', private: true, topic: 'Team leads only' },
  { id: 'dm-maya', name: 'Maya Okafor', kind: 'dm', userId: 'maya', unread: 1, mentions: 1 },
  { id: 'dm-kenji', name: 'Kenji Mori', kind: 'dm', userId: 'kenji' },
]

const makeMessages = (): WorkspaceMessage[] => [
  {
    id: 'g1',
    channelId: 'general',
    authorId: 'lena',
    text: 'Morning all. The office is closed on Friday for the move, so plan to work from home.',
    createdAt: ago(60 * 26),
    reactions: [{ emoji: '👍', userIds: ['maya', 'kenji', 'omar'] }],
  },
  {
    id: 'g2',
    channelId: 'general',
    authorId: 'omar',
    text: 'Will the new place have the standing desks from day one?',
    createdAt: ago(60 * 25),
  },
  {
    id: 'g3',
    channelId: 'general',
    authorId: 'maya',
    text: 'Pricing page preview is up. @Sam Rivera can you give the copy a last pass before lunch?',
    createdAt: ago(55),
    reactions: [{ emoji: '🎉', userIds: ['lena', 'me'] }],
  },
  {
    id: 'g4',
    channelId: 'general',
    authorId: 'maya',
    text: 'Link is pinned in #launch.',
    createdAt: ago(54),
  },
  {
    id: 't1',
    channelId: 'general',
    parentId: 'g3',
    authorId: 'me',
    text: 'On it.',
    createdAt: ago(50),
  },
  {
    id: 't2',
    channelId: 'general',
    parentId: 'g3',
    authorId: 'kenji',
    text: 'The FAQ still says monthly billing only, that changed last week.',
    createdAt: ago(40),
  },
  {
    id: 't3',
    channelId: 'general',
    parentId: 'g3',
    authorId: 'maya',
    text: 'Good catch, fixing it now.',
    createdAt: ago(38),
  },
  {
    id: 'g5',
    channelId: 'general',
    authorId: 'kenji',
    text: 'Lunch at the noodle place at 12:30, who is in?',
    createdAt: ago(12),
  },
  {
    id: 'd1',
    channelId: 'design',
    authorId: 'lena',
    text: 'New icon set for the dashboard is ready for review.',
    createdAt: ago(90),
  },
  {
    id: 'd2',
    channelId: 'design',
    authorId: 'omar',
    text: 'The empty states feel a bit heavy next to the charts.',
    createdAt: ago(70),
  },
  {
    id: 'd3',
    channelId: 'design',
    authorId: 'lena',
    text: '@Sam Rivera what do you think, lighter strokes?',
    createdAt: ago(20),
  },
  {
    id: 'l1',
    channelId: 'launch',
    authorId: 'maya',
    text: 'Redirects are done and tested.',
    createdAt: ago(30),
  },
  {
    id: 'l2',
    channelId: 'launch',
    authorId: 'kenji',
    text: 'Screenshots are in the doc, dark theme for the hero.',
    createdAt: ago(25),
  },
  {
    id: 'p1',
    channelId: 'leads',
    authorId: 'lena',
    text: 'Planning for next quarter starts Monday.',
    createdAt: ago(60 * 30),
  },
  {
    id: 'm1',
    channelId: 'dm-maya',
    authorId: 'maya',
    text: 'Hey @Sam Rivera, free for a quick call about the launch?',
    createdAt: ago(8),
  },
  {
    id: 'k1',
    channelId: 'dm-kenji',
    authorId: 'me',
    text: 'Thanks for the review yesterday!',
    createdAt: ago(60 * 22),
  },
]

const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((part) => part.charAt(0))
    .slice(0, 2)
    .join('')
    .toUpperCase()

const dots = { online: 'bg-emerald-500', away: 'bg-amber-400', offline: 'bg-muted-foreground/40' }

function UserAvatar({
  user,
  dot = false,
  className,
}: {
  user?: WorkspaceUser
  dot?: boolean
  className?: string
}) {
  return (
    <span aria-hidden className={cn('relative shrink-0', className)}>
      <Avatar className="size-full rounded-md">
        {user?.avatar ? <AvatarImage src={user.avatar} alt="" /> : null}
        <AvatarFallback className="rounded-md text-[0.6875rem]">
          {initials(user?.name ?? '?')}
        </AvatarFallback>
      </Avatar>
      {dot && (
        <span
          aria-hidden
          className={cn(
            'absolute -right-0.5 -bottom-0.5 size-2.5 rounded-full ring-2 ring-background',
            dots[user?.status ?? 'offline'],
          )}
        />
      )}
    </span>
  )
}

/** Adds or takes away your reaction, dropping emoji nobody has left. */
function toggleReaction(list: ChatReaction[], emoji: string, userId: string, added: boolean) {
  const has = list.some((r) => r.emoji === emoji)
  const next = has
    ? list.map((r) =>
        r.emoji !== emoji
          ? r
          : {
              ...r,
              userIds: added
                ? [...new Set([...r.userIds, userId])]
                : r.userIds.filter((id) => id !== userId),
            },
      )
    : added
      ? [...list, { emoji, userIds: [userId] }]
      : list
  return next.filter((r) => r.userIds.length > 0)
}

/** Draws `@Name` for the people in the workspace as a highlighted token. */
function MessageText({ text, users }: { text: string; users: WorkspaceUser[] }) {
  const pattern = React.useMemo(() => {
    const names = users
      .map((u) => u.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
      .sort((a, b) => b.length - a.length)
    return names.length ? new RegExp(`(@(?:${names.join('|')}))`) : null
  }, [users])
  const parts = pattern ? text.split(pattern) : [text]
  return (
    <p className="whitespace-pre-wrap break-words leading-relaxed">
      {parts.map((part, i) =>
        i % 2 ? (
          // biome-ignore lint/suspicious/noArrayIndexKey: the parts of one fixed string
          <span key={i} className="rounded bg-primary/10 px-0.5 font-medium text-primary">
            {part}
          </span>
        ) : (
          part
        ),
      )}
    </p>
  )
}

function Composer({
  placeholder,
  users,
  channels,
  onSend,
  labels,
}: {
  placeholder: string
  users: WorkspaceUser[]
  channels: WorkspaceChannel[]
  onSend: (text: string, mentions: string[]) => void
  labels: Chat01Labels
}) {
  const [value, setValue] = React.useState<MentionValue>({ text: '', mentions: [] })
  const [emojiOpen, setEmojiOpen] = React.useState(false)
  const formRef = React.useRef<HTMLFormElement>(null)
  const triggers = React.useMemo(
    () => [
      {
        char: '@',
        label: 'People',
        items: users.map((u) => ({
          id: u.id,
          label: u.name,
          icon: (
            <UserAvatar user={u} className="size-5 [&_[data-slot=avatar-fallback]]:text-[0.5rem]" />
          ),
        })),
      },
      {
        char: '#',
        label: 'Channels',
        items: channels
          .filter((c) => c.kind !== 'dm')
          .map((c) => ({ id: c.id, label: c.name, description: c.topic })),
      },
    ],
    [users, channels],
  )

  const send = () => {
    const text = serializeMentions(value, (m) => `${m.trigger}${m.label}`).trim()
    if (!text) return
    onSend(
      text,
      value.mentions.filter((m) => m.trigger === '@').map((m) => m.id),
    )
    setValue({ text: '', mentions: [] })
  }

  return (
    <form
      ref={formRef}
      onSubmit={(event) => {
        event.preventDefault()
        send()
      }}
      className="shrink-0 px-3 pb-3"
    >
      <div className="rounded-xl border border-input shadow-xs transition-[color,box-shadow] focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50 dark:bg-input/30">
        <MentionInput
          value={value}
          onValueChange={setValue}
          triggers={triggers}
          placeholder={placeholder}
          aria-label={placeholder}
          onKeyDown={(event) => {
            // With suggestions open, Enter picks one; the input says so with aria-controls.
            if (
              event.key !== 'Enter' ||
              event.shiftKey ||
              event.nativeEvent.isComposing ||
              event.currentTarget.hasAttribute('aria-controls')
            )
              return
            event.preventDefault()
            send()
          }}
          textareaClassName="min-h-10 max-h-40 border-transparent shadow-none focus-visible:border-transparent focus-visible:ring-0"
        />
        <div className="flex items-center justify-between px-1.5 pb-1.5">
          <Popover open={emojiOpen} onOpenChange={setEmojiOpen}>
            <PopoverTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={labels.emoji}
                title={labels.emoji}
                className="size-8 text-muted-foreground"
              >
                <SmileIcon />
              </Button>
            </PopoverTrigger>
            <PopoverContent align="start" side="top" className="w-auto p-0">
              <EmojiPicker
                onEmojiSelect={(emoji) => {
                  setValue((v) => ({ ...v, text: v.text + emoji }))
                  setEmojiOpen(false)
                  requestAnimationFrame(() => formRef.current?.querySelector('textarea')?.focus())
                }}
              />
            </PopoverContent>
          </Popover>
          <Button
            type="submit"
            size="icon"
            aria-label={labels.send}
            title={labels.send}
            disabled={!value.text.trim()}
            className="size-8"
          >
            <SendHorizontalIcon />
          </Button>
        </div>
      </div>
    </form>
  )
}

/**
 * A team workspace: channels and direct messages down the side, bold with a count while unread
 * and a badge when they mention you; the open channel's messages grouped by day under one avatar
 * per run, with reactions; threads that open in a side panel; and a composer where @ and #
 * suggest people and channels. In a narrow container the side opens into the channel and back.
 */
function Chat01({
  channels: channelsProp,
  users = defaultUsers,
  messages: messagesProp,
  currentUserId,
  defaultChannelId,
  onSend,
  onReact,
  locale,
  labels: labelsProp,
  className,
  ...props
}: Chat01Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const me = currentUserId ?? users[0]?.id ?? ''
  const [channels, setChannels] = React.useState(() => {
    const list = channelsProp ?? defaultChannels
    const first = defaultChannelId ?? list[0]?.id
    // The channel that opens first has been read.
    return list.map((c) => (c.id === first ? { ...c, unread: 0, mentions: 0 } : c))
  })
  const [messages, setMessages] = React.useState(() => messagesProp ?? makeMessages())
  const [activeId, setActiveId] = React.useState(() => defaultChannelId ?? channels[0]?.id)
  const [showList, setShowList] = React.useState(true)
  const [threadId, setThreadId] = React.useState<string | null>(null)
  const navRef = React.useRef<HTMLElement>(null)
  const headingRef = React.useRef<HTMLHeadingElement>(null)
  const threadHeadingRef = React.useRef<HTMLHeadingElement>(null)
  const returnRef = React.useRef<HTMLElement | null>(null)
  const headingId = React.useId()

  const byId = React.useMemo(() => new Map(users.map((u) => [u.id, u])), [users])
  const active = channels.find((c) => c.id === activeId)
  const title = active ? (active.kind === 'dm' ? active.name : `#${active.name}`) : ''
  const time = React.useMemo(
    () => new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit' }),
    [locale],
  )
  const top = messages.filter((m) => m.channelId === activeId && !m.parentId)
  const rows = groupChatMessages(top)
  const repliesTo = (id: string) => messages.filter((m) => m.parentId === id)
  const parent = threadId ? messages.find((m) => m.id === threadId) : undefined

  const open = (id: string) => {
    setActiveId(id)
    setThreadId(null)
    setShowList(false)
    setChannels((list) => list.map((c) => (c.id === id ? { ...c, unread: 0, mentions: 0 } : c)))
    // Only when the side gave way to the channel does focus need to follow it.
    requestAnimationFrame(() => {
      if (navRef.current?.offsetParent === null) headingRef.current?.focus()
    })
  }

  const openThread = (id: string) => {
    returnRef.current = document.activeElement as HTMLElement | null
    setThreadId(id)
    requestAnimationFrame(() => threadHeadingRef.current?.focus())
  }

  const closeThread = () => {
    setThreadId(null)
    requestAnimationFrame(() => returnRef.current?.focus())
  }

  const send = (text: string, mentions: string[], parentId?: string) => {
    if (!activeId) return
    const message: WorkspaceMessage = {
      id: `sent-${Date.now()}-${messages.length}`,
      channelId: activeId,
      authorId: me,
      text,
      createdAt: new Date().toISOString(),
      parentId,
    }
    setMessages((list) => [...list, message])
    onSend?.({ channelId: activeId, text, mentions, parentId })
  }

  const react = (id: string, emoji: string, added: boolean) => {
    setMessages((list) =>
      list.map((m) =>
        m.id === id ? { ...m, reactions: toggleReaction(m.reactions ?? [], emoji, me, added) } : m,
      ),
    )
    onReact?.(id, emoji, added)
  }

  const renderMessage = (m: WorkspaceMessage, head: boolean, inThread = false) => {
    const author = byId.get(m.authorId)
    const date = new Date(m.createdAt)
    const replies = inThread ? [] : repliesTo(m.id)
    const mine = (emoji: string) =>
      !!m.reactions?.find((r) => r.emoji === emoji)?.userIds.includes(me)
    return (
      <div
        key={m.id}
        data-slot="chat-message"
        className={cn(
          'group/message relative -mx-2 flex gap-3 rounded-lg px-2 py-0.5 hover:bg-accent/40',
          head && 'mt-2 first:mt-0',
        )}
      >
        {head ? (
          <UserAvatar user={author} className="mt-0.5 size-9" />
        ) : (
          <time
            dateTime={date.toISOString()}
            className="w-9 shrink-0 pt-0.5 text-right text-[10px] text-muted-foreground opacity-0 group-hover/message:opacity-100"
          >
            {time.format(date)}
          </time>
        )}
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          {head && (
            <div className="flex items-baseline gap-2">
              <span className="font-semibold">{author?.name}</span>
              <time dateTime={date.toISOString()} className="text-muted-foreground text-xs">
                {time.format(date)}
              </time>
            </div>
          )}
          <span className="sr-only">{head ? '' : `${author?.name}: `}</span>
          <MessageText text={m.text} users={users} />
          {m.reactions?.length ? (
            <ReactionBar
              reactions={m.reactions}
              currentUserId={me}
              users={users}
              locale={locale}
              onToggle={(emoji, added) => react(m.id, emoji, added)}
            />
          ) : null}
          {replies.length > 0 && (
            <button
              type="button"
              onClick={() => openThread(m.id)}
              className="-ml-1 flex w-fit items-center gap-2 rounded-md px-1 py-0.5 text-xs outline-none hover:bg-background focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              <span className="flex -space-x-1">
                {[...new Set(replies.map((r) => r.authorId))].slice(0, 3).map((id) => (
                  <UserAvatar
                    key={id}
                    user={byId.get(id)}
                    className="size-5 rounded-md ring-2 ring-background [&_[data-slot=avatar-fallback]]:text-[0.5rem]"
                  />
                ))}
              </span>
              <span className="font-medium text-primary">{labels.replies(replies.length)}</span>
              <span className="text-muted-foreground">
                {time.format(new Date(replies[replies.length - 1]?.createdAt ?? date))}
              </span>
            </button>
          )}
        </div>
        <div className="absolute -top-3 right-2 flex items-center rounded-lg border bg-background opacity-0 shadow-sm transition-opacity focus-within:opacity-100 group-hover/message:opacity-100 has-data-[state=open]:opacity-100 pointer-coarse:static pointer-coarse:self-start pointer-coarse:border-0 pointer-coarse:opacity-100 pointer-coarse:shadow-none">
          <ChatReactionPicker
            onPick={(emoji) => react(m.id, emoji, !mine(emoji))}
            className="rounded-md opacity-100"
          />
          {!inThread && (
            <button
              type="button"
              aria-label={labels.replyInThread}
              title={labels.replyInThread}
              onClick={() => openThread(m.id)}
              className="relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))] grid size-7 place-items-center rounded-md text-muted-foreground outline-none hover:bg-accent hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              <MessageSquareTextIcon aria-hidden className="size-4" />
            </button>
          )}
        </div>
      </div>
    )
  }

  const navButton = (c: WorkspaceChannel) => {
    const current = c.id === activeId
    const unread = c.unread ?? 0
    const mentions = c.mentions ?? 0
    const Icon = c.private ? LockIcon : HashIcon
    return (
      <li key={c.id}>
        <button
          type="button"
          aria-current={current ? 'page' : undefined}
          onClick={() => open(c.id)}
          className={cn(
            'relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))] flex h-8 w-full items-center gap-2 rounded-md px-2 text-left outline-none transition-colors hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50',
            current
              ? 'bg-primary/10 font-medium text-foreground'
              : unread
                ? 'font-semibold text-foreground'
                : 'text-muted-foreground',
          )}
        >
          {c.kind === 'dm' ? (
            <UserAvatar
              user={byId.get(c.userId ?? '')}
              dot
              className="size-5 [&_[data-slot=avatar-fallback]]:text-[0.5rem]"
            />
          ) : (
            <Icon aria-hidden className="size-4 shrink-0 opacity-70" />
          )}
          <span className="min-w-0 flex-1 truncate">{c.name}</span>
          {mentions > 0 ? (
            <span className="min-w-5 rounded-full bg-destructive px-1.5 text-center font-semibold text-[11px] text-white tabular-nums">
              <span aria-hidden>{mentions}</span>
              <span className="sr-only">, {labels.mentions(mentions)}</span>
            </span>
          ) : unread > 0 ? (
            <span className="sr-only">, {labels.unread(unread)}</span>
          ) : null}
        </button>
      </li>
    )
  }

  const online = users
    .filter((u) => u.id !== me && u.status && u.status !== 'offline')
    .map((u, i) => ({
      id: u.id,
      name: u.name,
      src: u.avatar,
      status: u.status as 'online' | 'away',
      color: ['#6366f1', '#f59e0b', '#10b981', '#ec4899', '#0ea5e9'][i % 5] as string,
    }))

  return (
    <section
      data-slot="block-chat-01"
      aria-label={title}
      className={cn(
        '@container relative flex h-[40rem] w-full overflow-hidden bg-background text-sm',
        className,
      )}
      {...props}
    >
      <nav
        ref={navRef}
        aria-label={labels.channels}
        className={cn(
          'w-full shrink-0 flex-col gap-4 overflow-y-auto bg-muted/40 p-2 @3xl:flex @3xl:w-60 @3xl:border-r',
          showList ? 'flex' : 'hidden',
        )}
      >
        {[
          { title: labels.channels, list: channels.filter((c) => c.kind !== 'dm') },
          { title: labels.directMessages, list: channels.filter((c) => c.kind === 'dm') },
        ].map((group) =>
          group.list.length ? (
            <div key={group.title} className="flex flex-col gap-1">
              <h3 className="px-2 font-medium text-muted-foreground text-xs">{group.title}</h3>
              <ul className="flex flex-col gap-0.5">{group.list.map(navButton)}</ul>
            </div>
          ) : null,
        )}
      </nav>

      <div className={cn('min-w-0 flex-1 flex-col @3xl:flex', showList ? 'hidden' : 'flex')}>
        <header className="flex h-14 shrink-0 items-center gap-2 border-b px-3">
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
          <div className="min-w-0 flex-1">
            <h2
              ref={headingRef}
              id={headingId}
              tabIndex={-1}
              className="truncate font-semibold text-base outline-none"
            >
              {title}
            </h2>
            {active?.topic && (
              <p className="truncate text-muted-foreground text-xs">{active.topic}</p>
            )}
          </div>
          {online.length > 0 && <Presence users={online} max={3} className="hidden @md:flex" />}
        </header>
        <ChatMessages aria-labelledby={headingId} className="[&_[data-slot=chat-day]]:py-2">
          {rows.map((row) =>
            row.type === 'day' ? (
              <ChatDaySeparator
                key={row.key}
                role="separator"
                aria-label={formatChatDay(row.date, locale)}
              >
                {formatChatDay(row.date, locale)}
              </ChatDaySeparator>
            ) : (
              <div key={row.key} className="flex flex-col">
                {(row.messages as WorkspaceMessage[]).map((m, i) => renderMessage(m, i === 0))}
              </div>
            ),
          )}
        </ChatMessages>
        <Composer
          key={activeId}
          placeholder={labels.message(title)}
          users={users}
          channels={channels}
          labels={labels}
          onSend={(text, mentions) => send(text, mentions)}
        />
      </div>

      {parent && (
        <aside
          aria-labelledby={`${headingId}-thread`}
          onKeyDown={(event) => {
            if (event.key === 'Escape' && !event.defaultPrevented) closeThread()
          }}
          className="absolute inset-0 z-10 flex flex-col bg-background @5xl:static @5xl:w-80 @5xl:shrink-0 @5xl:border-l motion-safe:animate-in motion-safe:slide-in-from-right-4 motion-safe:fade-in-0"
        >
          <header className="flex h-14 shrink-0 items-center gap-2 border-b px-3">
            <div className="min-w-0 flex-1">
              <h2
                ref={threadHeadingRef}
                id={`${headingId}-thread`}
                tabIndex={-1}
                className="font-semibold text-base outline-none"
              >
                {labels.thread}
              </h2>
              <p className="truncate text-muted-foreground text-xs">{title}</p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              aria-label={labels.closeThread}
              title={labels.closeThread}
              onClick={closeThread}
            >
              <XIcon />
            </Button>
          </header>
          <ChatMessages aria-label={labels.thread}>
            {renderMessage(parent, true, true)}
            <ChatDaySeparator>{labels.replies(repliesTo(parent.id).length)}</ChatDaySeparator>
            {repliesTo(parent.id).map((m, i, list) =>
              renderMessage(m, list[i - 1]?.authorId !== m.authorId, true),
            )}
          </ChatMessages>
          <Composer
            key={parent.id}
            placeholder={labels.reply}
            users={users}
            channels={channels}
            labels={labels}
            onSend={(text, mentions) => send(text, mentions, parent.id)}
          />
        </aside>
      )}
    </section>
  )
}

export { Chat01 }
