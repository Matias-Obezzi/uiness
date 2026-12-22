'use client'

import {
  HashIcon,
  HeadphoneOffIcon,
  HeadphonesIcon,
  MenuIcon,
  MicIcon,
  MicOffIcon,
  PhoneOffIcon,
  UsersIcon,
  Volume2Icon,
} from 'lucide-react'
import * as React from 'react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import {
  ChatComposer,
  ChatDaySeparator,
  ChatMessages,
  formatChatDay,
  groupChatMessages,
} from '@/components/ui/chat-thread'
import { TypingIndicator } from '@/components/ui/presence'
import { cn } from '@/lib/utils'

export type CommunityStatus = 'online' | 'idle' | 'dnd' | 'offline'

export interface CommunityMember {
  id: string
  name: string
  avatar?: string
  /** Default offline. */
  status?: CommunityStatus
  /** Lists them under that role. */
  roleId?: string
  /** "Playing chess", under the name. */
  activity?: string
}

export interface CommunityRole {
  id: string
  name: string
  /** Colors the names of its members. Any CSS color. */
  color?: string
}

export interface CommunityChannel {
  id: string
  name: string
  kind: 'text' | 'voice'
  unread?: boolean
  mentions?: number
  /** Who is in a voice channel. */
  members?: string[]
}

export interface CommunityServer {
  id: string
  name: string
  /** Picture URL. Without one the rail shows the initials. */
  icon?: string
  channels: CommunityChannel[]
}

export interface CommunityMessage {
  id: string
  channelId: string
  authorId: string
  text: string
  /** ISO date. */
  createdAt: string
}

export interface Chat04Labels {
  servers: string
  channels: string
  textChannels: string
  voiceChannels: string
  members: string
  offline: string
  unread: string
  mentions: (count: number) => string
  speaking: string
  join: (channel: string) => string
  voiceConnected: string
  mute: string
  deafen: string
  disconnect: string
  showChannels: string
  showMembers: string
  message: (channel: string) => string
  status: Record<CommunityStatus, string>
}

export interface Chat04Props extends React.ComponentProps<'section'> {
  /** Read once, on mount. The first one opens. */
  servers?: CommunityServer[]
  members?: CommunityMember[]
  /** In display order. Members without a role go under Online or Offline. */
  roles?: CommunityRole[]
  /** Every text channel's messages, oldest first. Read once, on mount. */
  messages?: CommunityMessage[]
  /** You. Default the first member. */
  currentUserId?: string
  /** Ids of the people talking in voice right now. */
  speaking?: string[]
  /** Ids of the people writing in the open channel. */
  typing?: string[]
  onSend?: (channelId: string, text: string) => void
  /** Called with the voice channel you joined, or `null` when you leave. */
  onVoiceChange?: (channelId: string | null) => void
  locale?: string
  labels?: Partial<Chat04Labels>
}

const defaultLabels: Chat04Labels = {
  servers: 'Servers',
  channels: 'Channels',
  textChannels: 'Text channels',
  voiceChannels: 'Voice channels',
  members: 'Members',
  offline: 'Offline',
  unread: 'unread',
  mentions: (count: number) => (count === 1 ? '1 mention' : `${count} mentions`),
  speaking: 'speaking',
  join: (channel: string) => `Join ${channel}`,
  voiceConnected: 'Voice connected',
  mute: 'Mute',
  deafen: 'Deafen',
  disconnect: 'Disconnect',
  showChannels: 'Show channels',
  showMembers: 'Show members',
  message: (channel: string) => `Message #${channel}`,
  status: { online: 'Online', idle: 'Idle', dnd: 'Do not disturb', offline: 'Offline' },
}

const ago = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString()

const defaultRoles: CommunityRole[] = [
  { id: 'mod', name: 'Moderators', color: '#f97316' },
  { id: 'crew', name: 'Crew', color: '#8b5cf6' },
]

const defaultMembers: CommunityMember[] = [
  { id: 'me', name: 'Sam', status: 'online', roleId: 'crew' },
  { id: 'nova', name: 'Nova', status: 'online', roleId: 'mod', avatar: '/img/gallery-5.png' },
  { id: 'bo', name: 'Bo Lindqvist', status: 'idle', roleId: 'mod' },
  { id: 'ana', name: 'Ana Costa', status: 'online', roleId: 'crew', activity: 'Playing chess' },
  { id: 'rui', name: 'Rui', status: 'dnd', activity: 'In a meeting' },
  { id: 'zed', name: 'Zed', status: 'online' },
  { id: 'kim', name: 'Kim Seo-yeon' },
  { id: 'pat', name: 'Pat Okoye' },
]

const defaultServers: CommunityServer[] = [
  {
    id: 'pixel',
    name: 'Pixel Club',
    channels: [
      { id: 'showcase', name: 'showcase', kind: 'text' },
      { id: 'help', name: 'help', kind: 'text', unread: true, mentions: 2 },
      { id: 'offtopic', name: 'off-topic', kind: 'text', unread: true },
      { id: 'lounge', name: 'Lounge', kind: 'voice', members: ['nova', 'ana', 'zed'] },
      { id: 'jam', name: 'Game jam', kind: 'voice', members: [] },
    ],
  },
  {
    id: 'trail',
    name: 'Trail Runners',
    channels: [
      { id: 'routes', name: 'routes', kind: 'text', unread: true },
      { id: 'campfire', name: 'Campfire', kind: 'voice', members: ['bo'] },
    ],
  },
  { id: 'synth', name: 'Synth Lab', channels: [{ id: 'patches', name: 'patches', kind: 'text' }] },
]

const makeMessages = (): CommunityMessage[] => [
  {
    id: 's1',
    channelId: 'showcase',
    authorId: 'nova',
    text: 'Theme for this month: tiny worlds. Post your pixel scenes here!',
    createdAt: ago(60 * 26),
  },
  {
    id: 's2',
    channelId: 'showcase',
    authorId: 'ana',
    text: 'A lighthouse on a rock, 64 by 64. Took me all weekend.',
    createdAt: ago(48),
  },
  {
    id: 's3',
    channelId: 'showcase',
    authorId: 'zed',
    text: 'The way the light hits the water is so good',
    createdAt: ago(45),
  },
  { id: 's4', channelId: 'showcase', authorId: 'zed', text: 'palette?', createdAt: ago(44) },
  {
    id: 's5',
    channelId: 'showcase',
    authorId: 'ana',
    text: 'Endesga 32, with two extra blues.',
    createdAt: ago(10),
  },
  {
    id: 'h1',
    channelId: 'help',
    authorId: 'rui',
    text: '@Sam how do you export with a transparent background?',
    createdAt: ago(15),
  },
  {
    id: 'r1',
    channelId: 'routes',
    authorId: 'bo',
    text: 'Ridge loop on Saturday, 18 km, meet at 7.',
    createdAt: ago(60 * 3),
  },
]

const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((part) => part.charAt(0))
    .slice(0, 2)
    .join('')
    .toUpperCase()

const statusDot: Record<CommunityStatus, string> = {
  online: 'bg-emerald-500',
  idle: 'bg-amber-400',
  dnd: 'bg-red-500',
  offline: 'bg-muted-foreground/50',
}

/** A role's color pulled towards the text color, so names stay readable in light and dark. */
const tint = (color?: string) =>
  color ? `color-mix(in oklab, ${color} 70%, var(--foreground))` : undefined

function MemberAvatar({
  member,
  dot = false,
  speaking = false,
  className,
}: {
  member?: CommunityMember
  dot?: boolean
  speaking?: boolean
  className?: string
}) {
  return (
    <span aria-hidden className={cn('relative shrink-0 rounded-full', className)}>
      <Avatar
        className={cn(
          'size-full ring-offset-2 ring-offset-background transition-shadow',
          speaking && 'ring-2 ring-emerald-500',
        )}
      >
        {member?.avatar ? <AvatarImage src={member.avatar} alt="" /> : null}
        <AvatarFallback className="text-[0.6875rem]">
          {initials(member?.name ?? '?')}
        </AvatarFallback>
      </Avatar>
      {speaking && (
        // A soft pulse around whoever talks; reduced motion keeps the still ring.
        <span
          aria-hidden
          className="absolute inset-0 animate-ping rounded-full ring-2 ring-emerald-500/60 [animation-duration:1.4s] motion-reduce:hidden"
        />
      )}
      {dot && (
        <span
          aria-hidden
          className={cn(
            'absolute -right-0.5 -bottom-0.5 size-3 rounded-full ring-[3px] ring-muted',
            statusDot[member?.status ?? 'offline'],
          )}
        />
      )}
    </span>
  )
}

/**
 * A community server. Servers sit in a rail, with a pip for unread ones; the channel list splits
 * text from voice, and voice channels show who is inside, ringed in green while they speak. Pick
 * one to join and the panel at the bottom offers mute, deafen and disconnect. The open text
 * channel groups messages by day, with names in their role's color, and the members down the
 * right are grouped by role, then online, then offline.
 */
function Chat04({
  servers: serversProp,
  members = defaultMembers,
  roles = defaultRoles,
  messages: messagesProp,
  currentUserId,
  speaking = ['nova'],
  typing = ['zed'],
  onSend,
  onVoiceChange,
  locale,
  labels: labelsProp,
  className,
  ...props
}: Chat04Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const me = currentUserId ?? members[0]?.id ?? ''
  const [servers, setServers] = React.useState(() => serversProp ?? defaultServers)
  const [messages, setMessages] = React.useState(() => messagesProp ?? makeMessages())
  const [serverId, setServerId] = React.useState(() => servers[0]?.id)
  const server = servers.find((s) => s.id === serverId) ?? servers[0]
  const firstText = (s?: CommunityServer) => s?.channels.find((c) => c.kind === 'text')?.id
  const [channelId, setChannelId] = React.useState(() => firstText(server))
  const [voiceId, setVoiceId] = React.useState<string | null>(null)
  const [muted, setMuted] = React.useState(false)
  const [deafened, setDeafened] = React.useState(false)
  const [navOpen, setNavOpen] = React.useState(false)
  const [membersOpen, setMembersOpen] = React.useState(false)
  const headingId = React.useId()

  const byId = React.useMemo(() => new Map(members.map((m) => [m.id, m])), [members])
  const roleColor = (id: string) => tint(roles.find((r) => r.id === byId.get(id)?.roleId)?.color)
  const time = React.useMemo(
    () => new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit' }),
    [locale],
  )
  const channel = server?.channels.find((c) => c.id === channelId)
  const allChannels = servers.flatMap((s) => s.channels)
  const voice = allChannels.find((c) => c.id === voiceId)
  const rows = groupChatMessages(messages.filter((m) => m.channelId === channelId))

  const patchChannels = (fn: (c: CommunityChannel) => CommunityChannel) =>
    setServers((list) => list.map((s) => ({ ...s, channels: s.channels.map(fn) })))

  const openChannel = (id: string) => {
    setChannelId(id)
    setNavOpen(false)
    patchChannels((c) => (c.id === id ? { ...c, unread: false, mentions: 0 } : c))
  }

  const openServer = (id: string) => {
    setServerId(id)
    const next = servers.find((s) => s.id === id)
    const first = firstText(next)
    if (first) openChannel(first)
  }

  const joinVoice = (id: string | null) => {
    if (id === voiceId) return
    setVoiceId(id)
    patchChannels((c) =>
      c.kind !== 'voice'
        ? c
        : {
            ...c,
            members: [...(c.members ?? []).filter((m) => m !== me), ...(c.id === id ? [me] : [])],
          },
    )
    onVoiceChange?.(id)
  }

  const send = (text: string) => {
    if (!channelId || !text) return
    setMessages((list) => [
      ...list,
      {
        id: `sent-${Date.now()}`,
        channelId,
        authorId: me,
        text,
        createdAt: new Date().toISOString(),
      },
    ])
    onSend?.(channelId, text)
  }

  const memberGroups = [
    ...roles.map((r) => ({
      id: r.id,
      title: r.name,
      color: r.color,
      list: members.filter((m) => m.roleId === r.id && (m.status ?? 'offline') !== 'offline'),
    })),
    {
      id: 'online',
      title: labels.status.online,
      color: undefined,
      list: members.filter(
        (m) => !roles.some((r) => r.id === m.roleId) && (m.status ?? 'offline') !== 'offline',
      ),
    },
    {
      id: 'offline',
      title: labels.offline,
      color: undefined,
      list: members.filter((m) => (m.status ?? 'offline') === 'offline'),
    },
  ].filter((g) => g.list.length)

  const meMember = byId.get(me)
  const isSpeaking = (id: string) =>
    id === me ? !!voiceId && !muted && speaking.includes(me) : speaking.includes(id)

  const channelButton = (c: CommunityChannel) => {
    const current = c.id === channelId
    const inVoice = c.id === voiceId
    const Icon = c.kind === 'voice' ? Volume2Icon : HashIcon
    return (
      <li key={c.id}>
        <button
          type="button"
          aria-current={c.kind === 'text' && current ? 'page' : undefined}
          aria-pressed={c.kind === 'voice' ? inVoice : undefined}
          title={c.kind === 'voice' && !inVoice ? labels.join(c.name) : undefined}
          onClick={() =>
            c.kind === 'voice' ? joinVoice(inVoice ? null : c.id) : openChannel(c.id)
          }
          className={cn(
            'relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))] flex h-8 w-full items-center gap-1.5 rounded-md px-2 text-left outline-none transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50',
            (c.kind === 'text' && current) || inVoice
              ? 'bg-accent font-medium text-foreground'
              : c.unread
                ? 'font-semibold text-foreground'
                : 'text-muted-foreground',
          )}
        >
          {c.unread && !current && (
            <span aria-hidden className="absolute -left-2 h-2 w-1 rounded-r-full bg-foreground" />
          )}
          <Icon aria-hidden className="size-4 shrink-0 opacity-70" />
          <span className="min-w-0 flex-1 truncate">{c.name}</span>
          {c.unread && !current && !c.mentions && (
            <span className="sr-only">, {labels.unread}</span>
          )}
          {c.mentions ? (
            <span className="min-w-4 rounded-full bg-red-500 px-1 text-center font-semibold text-[11px] text-white tabular-nums">
              <span aria-hidden>{c.mentions}</span>
              <span className="sr-only">, {labels.mentions(c.mentions)}</span>
            </span>
          ) : null}
        </button>
        {c.kind === 'voice' && c.members?.length ? (
          <ul aria-label={c.name} className="flex flex-col gap-0.5 py-1 pl-7">
            {c.members.map((id) => {
              const m = byId.get(id)
              const talking = isSpeaking(id)
              return (
                <li key={id} className="flex h-7 items-center gap-2 text-muted-foreground">
                  <MemberAvatar
                    member={m}
                    speaking={talking}
                    className="size-5 [&_[data-slot=avatar-fallback]]:text-[0.5rem]"
                  />
                  <span className={cn('truncate', talking && 'text-foreground')}>{m?.name}</span>
                  {talking && <span className="sr-only">, {labels.speaking}</span>}
                  {id === me && muted && (
                    <MicOffIcon role="img" aria-label={labels.mute} className="ml-auto size-3.5" />
                  )}
                </li>
              )
            })}
          </ul>
        ) : null}
      </li>
    )
  }

  const iconToggle = (
    label: string,
    pressed: boolean,
    onClick: () => void,
    on: React.ReactNode,
    off: React.ReactNode,
  ) => (
    <Button
      variant="ghost"
      size="icon"
      aria-label={label}
      title={label}
      aria-pressed={pressed}
      onClick={onClick}
      className="size-8 aria-pressed:text-red-500"
    >
      {pressed ? on : off}
    </Button>
  )

  return (
    <section
      data-slot="block-chat-04"
      aria-label={server?.name}
      className={cn(
        '@container relative flex h-[40rem] w-full overflow-hidden bg-background text-sm',
        className,
      )}
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || !(navOpen || membersOpen)) return
        setNavOpen(false)
        setMembersOpen(false)
      }}
      {...props}
    >
      {(navOpen || membersOpen) && (
        // Tapping beside an open panel closes it; Escape does the same from the keyboard.
        <div
          aria-hidden
          onClick={() => {
            setNavOpen(false)
            setMembersOpen(false)
          }}
          className="absolute inset-0 z-10 bg-black/40 motion-safe:animate-in motion-safe:fade-in-0 @5xl:hidden"
        />
      )}
      <div
        className={cn(
          'absolute inset-y-0 left-0 z-20 shrink-0 bg-background shadow-lg @3xl:static @3xl:flex @3xl:shadow-none',
          navOpen ? 'flex' : 'hidden',
        )}
      >
        <nav
          aria-label={labels.servers}
          className="flex w-[4.5rem] flex-col items-center gap-2 overflow-y-auto bg-muted/70 py-3"
        >
          {servers.map((s) => {
            const current = s.id === server?.id
            const unread = s.channels.some((c) => c.unread)
            const mentions = s.channels.reduce((n, c) => n + (c.mentions ?? 0), 0)
            return (
              <div key={s.id} className="relative flex w-full justify-center">
                <span
                  aria-hidden
                  className={cn(
                    'absolute top-1/2 left-0 w-1 -translate-y-1/2 rounded-r-full bg-foreground transition-[height] duration-(--duration-normal,200ms)',
                    current ? 'h-10' : unread ? 'h-2' : 'h-0',
                  )}
                />
                <button
                  type="button"
                  aria-current={current ? 'page' : undefined}
                  aria-label={
                    mentions
                      ? `${s.name}, ${labels.mentions(mentions)}`
                      : unread
                        ? `${s.name}, ${labels.unread}`
                        : s.name
                  }
                  title={s.name}
                  onClick={() => openServer(s.id)}
                  className={cn(
                    'relative grid size-12 place-items-center overflow-hidden bg-background font-semibold outline-none transition-[border-radius,background-color] duration-(--duration-normal,200ms) hover:rounded-2xl hover:bg-primary hover:text-primary-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50',
                    current ? 'rounded-2xl bg-primary text-primary-foreground' : 'rounded-3xl',
                  )}
                >
                  {s.icon ? (
                    <img src={s.icon} alt="" className="size-full object-cover" />
                  ) : (
                    initials(s.name)
                  )}
                </button>
                {mentions > 0 && (
                  <span
                    aria-hidden
                    className="absolute right-2 -bottom-0.5 min-w-5 rounded-full bg-red-500 px-1 text-center font-semibold text-[11px] text-white ring-[3px] ring-muted"
                  >
                    {mentions}
                  </span>
                )}
              </div>
            )
          })}
        </nav>
        <div className="flex w-60 flex-col bg-muted/40">
          <h2 className="flex h-14 shrink-0 items-center border-b px-4 font-semibold">
            {server?.name}
          </h2>
          <nav
            aria-label={labels.channels}
            className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-2"
          >
            {(
              [
                ['text', labels.textChannels],
                ['voice', labels.voiceChannels],
              ] as const
            ).map(([kind, title]) => {
              const list = server?.channels.filter((c) => c.kind === kind) ?? []
              return list.length ? (
                <div key={kind} className="flex flex-col gap-0.5">
                  <h3 className="px-2 pb-1 font-semibold text-[11px] text-muted-foreground uppercase tracking-wide">
                    {title}
                  </h3>
                  <ul className="flex flex-col gap-0.5">{list.map(channelButton)}</ul>
                </div>
              ) : null
            })}
          </nav>
          {voice && (
            <div className="flex shrink-0 items-center gap-2 border-t px-3 py-2">
              <div className="min-w-0 flex-1" role="status">
                <p className="font-semibold text-emerald-600 text-xs dark:text-emerald-400">
                  {labels.voiceConnected}
                </p>
                <p className="truncate text-muted-foreground text-xs">{voice.name}</p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                aria-label={labels.disconnect}
                title={labels.disconnect}
                onClick={() => joinVoice(null)}
                className="size-8"
              >
                <PhoneOffIcon />
              </Button>
            </div>
          )}
          <div className="flex shrink-0 items-center gap-2 border-t bg-muted/60 px-2 py-2">
            <MemberAvatar member={meMember} dot className="size-8" />
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium text-xs">{meMember?.name}</p>
              <p className="truncate text-[11px] text-muted-foreground">
                {labels.status[meMember?.status ?? 'offline']}
              </p>
            </div>
            {iconToggle(
              labels.mute,
              muted || deafened,
              () => setMuted(!muted),
              <MicOffIcon />,
              <MicIcon />,
            )}
            {iconToggle(
              labels.deafen,
              deafened,
              () => setDeafened(!deafened),
              <HeadphoneOffIcon />,
              <HeadphonesIcon />,
            )}
          </div>
        </div>
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center gap-2 border-b px-3">
          <Button
            variant="ghost"
            size="icon"
            aria-label={labels.showChannels}
            title={labels.showChannels}
            aria-expanded={navOpen}
            onClick={() => setNavOpen(!navOpen)}
            className="@3xl:hidden"
          >
            <MenuIcon />
          </Button>
          <HashIcon aria-hidden className="size-5 shrink-0 text-muted-foreground" />
          <h2 id={headingId} className="min-w-0 flex-1 truncate font-semibold">
            {channel?.name}
          </h2>
          <Button
            variant="ghost"
            size="icon"
            aria-label={labels.showMembers}
            title={labels.showMembers}
            aria-expanded={membersOpen}
            onClick={() => setMembersOpen(!membersOpen)}
            className="@5xl:hidden"
          >
            <UsersIcon />
          </Button>
        </header>
        <ChatMessages
          aria-labelledby={headingId}
          status={
            <TypingIndicator
              names={typing.filter((id) => id !== me).map((id) => byId.get(id)?.name ?? id)}
              className="text-xs"
            />
          }
        >
          {rows.map((row) => {
            if (row.type === 'day') {
              const label = formatChatDay(row.date, locale)
              return (
                <ChatDaySeparator key={row.key} role="separator" aria-label={label}>
                  {label}
                </ChatDaySeparator>
              )
            }
            const author = byId.get(row.authorId)
            const first = row.messages[0]
            const date = new Date(first?.createdAt ?? 0)
            return (
              <div key={row.key} className="flex gap-3">
                <MemberAvatar member={author} className="mt-0.5 size-9" />
                <div className="flex min-w-0 flex-col gap-0.5">
                  <p className="flex items-baseline gap-2">
                    <span className="font-semibold" style={{ color: roleColor(row.authorId) }}>
                      {author?.name}
                    </span>
                    <time dateTime={date.toISOString()} className="text-muted-foreground text-xs">
                      {time.format(date)}
                    </time>
                  </p>
                  {row.messages.map((m) => (
                    <p key={m.id} className="whitespace-pre-wrap break-words leading-relaxed">
                      {messages.find((x) => x.id === m.id)?.text}
                    </p>
                  ))}
                </div>
              </div>
            )
          })}
        </ChatMessages>
        <ChatComposer
          key={channelId}
          onSend={(draft) => send(draft.text)}
          allowAttachments={false}
          placeholder={labels.message(channel?.name ?? '')}
          className="pt-0"
        />
      </div>

      <aside
        aria-label={labels.members}
        className={cn(
          'absolute inset-y-0 right-0 z-20 w-60 shrink-0 flex-col gap-4 overflow-y-auto border-l bg-background p-3 shadow-lg @5xl:static @5xl:flex @5xl:bg-muted/40 @5xl:shadow-none',
          membersOpen ? 'flex' : 'hidden',
        )}
      >
        {memberGroups.map((g) => (
          <section key={g.id} className="flex flex-col gap-1">
            <h3 className="px-1 font-semibold text-[11px] text-muted-foreground uppercase tracking-wide">
              {g.title} — {g.list.length}
            </h3>
            <ul className="flex flex-col gap-0.5">
              {g.list.map((m) => {
                const status = m.status ?? 'offline'
                return (
                  <li
                    key={m.id}
                    className={cn(
                      'flex items-center gap-2.5 rounded-md px-1 py-1',
                      status === 'offline' && 'opacity-50',
                    )}
                  >
                    <MemberAvatar member={m} dot={status !== 'offline'} className="size-8" />
                    <div className="min-w-0">
                      <p className="truncate font-medium" style={{ color: tint(g.color) }}>
                        {m.name}
                        <span className="sr-only">, {labels.status[status]}</span>
                      </p>
                      {m.activity && (
                        <p className="truncate text-muted-foreground text-xs">{m.activity}</p>
                      )}
                    </div>
                  </li>
                )
              })}
            </ul>
          </section>
        ))}
      </aside>
    </section>
  )
}

export { Chat04 }
