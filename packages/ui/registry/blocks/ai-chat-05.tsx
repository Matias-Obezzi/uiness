'use client'

import { HeadsetIcon, LoaderCircleIcon, MessageCircleIcon, SparklesIcon, XIcon } from 'lucide-react'
import * as React from 'react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import {
  ChatBubble,
  ChatComposer,
  ChatMessageGroup,
  ChatMessages,
  ChatTypingIndicator,
  type ChatUser,
} from '@/components/ui/chat-thread'
import { cn } from '@/lib/utils'

export interface SupportAgent {
  id: string
  name: string
  avatar?: string
  /** Under the name in the header, like `Support`. */
  role?: string
}

export interface SupportMessage {
  id: string
  /** `system` lines tell what happened, like someone joining. */
  from: 'user' | 'bot' | 'agent' | 'system'
  text: string
}

export type SupportRespond = (request: {
  /** The conversation so far, the new message last. */
  messages: SupportMessage[]
  /** The person who took over, or null while the assistant answers. */
  agent: SupportAgent | null
  signal: AbortSignal
}) => AsyncIterable<string>

export interface AiChat05Labels {
  title: string
  subtitle: string
  botName: string
  greeting: string
  open: string
  close: string
  /** `{n}` is replaced. */
  unread: string
  dismiss: string
  suggestions: string
  handoff: string
  connecting: string
  /** `{name}` is replaced. */
  joined: string
  placeholder: string
}

export interface AiChat05Props extends React.ComponentProps<'section'> {
  /** Questions offered under the greeting. */
  suggestions?: string[]
  /** People shown in the header before anyone takes over. */
  team?: SupportAgent[]
  /** Streams the answer to a message, from the assistant or from the person who took over. The default makes one up. */
  respond?: SupportRespond
  /** Finds a person to take over. Resolve with who joined. The default waits a moment and sends the first of `team`. */
  onHandoff?: (messages: SupportMessage[]) => Promise<SupportAgent> | SupportAgent
  onSend?: (text: string, agent: SupportAgent | null) => void
  labels?: Partial<AiChat05Labels>
  /** The page the widget floats over. */
  children?: React.ReactNode
}

const defaultLabels: AiChat05Labels = {
  title: 'Help',
  subtitle: 'Answers now, a person in minutes',
  botName: 'Assistant',
  greeting: 'Hi! I can answer questions about your account, billing and orders.',
  open: 'Open chat',
  close: 'Close chat',
  unread: '{n} unread',
  dismiss: 'Dismiss',
  suggestions: 'Suggested questions',
  handoff: 'Talk to a person',
  connecting: 'Connecting you to a person…',
  joined: '{name} joined the chat',
  placeholder: 'Write a message…',
}

const defaultTeam: SupportAgent[] = [
  { id: 'maya', name: 'Maya Chen', role: 'Support' },
  { id: 'leo', name: 'Leo Park', role: 'Support' },
  { id: 'ana', name: 'Ana Ruiz', role: 'Billing' },
]

const defaultSuggestions = ['Where is my order?', 'How do I change my plan?', 'I was charged twice']

const sleep = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const timer = window.setTimeout(resolve, ms)
    signal?.addEventListener(
      'abort',
      () => {
        window.clearTimeout(timer)
        reject(signal.reason)
      },
      { once: true },
    )
  })

/** Made up answers: the assistant points to a guide, a person replies after a moment of typing. */
async function* simulate({ agent, signal }: Parameters<SupportRespond>[0]) {
  await sleep(agent ? 1500 : 700, signal)
  const text = agent
    ? `Hi, I'm ${agent.name.split(' ')[0]}. I've read the chat so far, give me a minute to look at your account.`
    : 'Here is what usually helps: open Settings, then Billing, and you will see every charge and order. If that does not answer it, a person can take over.'
  for (const word of text.match(/\S+\s*/g) ?? []) {
    await sleep(35, signal)
    yield word
  }
}

const newId = () => Math.random().toString(36).slice(2, 10)
const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

/**
 * A support chat that floats in the corner of a page. The round button opens a panel that
 * grows out of it; closed, it counts unread replies and shows the latest one beside it. An
 * assistant answers first, with suggested questions; "Talk to a person" hands the conversation
 * to someone from the team, who joins with their name and face and carries on in the same
 * thread. Escape closes it and puts focus back on the button.
 */
function AiChat05({
  suggestions = defaultSuggestions,
  team = defaultTeam,
  respond = simulate,
  onHandoff,
  onSend,
  labels: labelsProp,
  className,
  children,
  ...props
}: AiChat05Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const panelId = React.useId()
  const titleId = React.useId()
  const [open, setOpen] = React.useState(false)
  const [messages, setMessages] = React.useState<SupportMessage[]>(() => [
    { id: 'greeting', from: 'bot', text: labels.greeting },
  ])
  const [agent, setAgent] = React.useState<SupportAgent | null>(null)
  const [connecting, setConnecting] = React.useState(false)
  const [typing, setTyping] = React.useState(false)
  // Messages seen while the panel was last open; the rest from others are unread.
  const [seen, setSeen] = React.useState(0)
  const [dismissed, setDismissed] = React.useState(false)
  const launcherRef = React.useRef<HTMLButtonElement>(null)
  const panelRef = React.useRef<HTMLDivElement>(null)
  const abortRef = React.useRef<AbortController | null>(null)
  // The latest messages, for the handoff, which resumes after renders its closure never saw.
  const messagesRef = React.useRef(messages)
  React.useLayoutEffect(() => {
    messagesRef.current = messages
  })
  const unread = open
    ? []
    : messages.slice(seen).filter((m) => m.from === 'bot' || m.from === 'agent')
  const latest = unread[unread.length - 1]

  React.useEffect(() => () => abortRef.current?.abort(), [])

  const toggle = (next: boolean) => {
    setOpen(next)
    setSeen(messages.length)
    if (next) {
      setDismissed(false)
      // The panel mounts with this render; the field takes focus once it is there.
      requestAnimationFrame(() => panelRef.current?.querySelector('textarea')?.focus())
    } else launcherRef.current?.focus()
  }

  const reply = async (history: SupportMessage[], who: SupportAgent | null) => {
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller
    const id = newId()
    setTyping(true)
    try {
      for await (const chunk of respond({
        messages: history,
        agent: who,
        signal: controller.signal,
      })) {
        if (controller.signal.aborted) return
        setTyping(false)
        setMessages((prev) =>
          prev.some((m) => m.id === id)
            ? prev.map((m) => (m.id === id ? { ...m, text: m.text + chunk } : m))
            : [...prev, { id, from: who ? 'agent' : 'bot', text: chunk }],
        )
      }
    } catch (error) {
      if (!controller.signal.aborted) console.error(error)
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null
        setTyping(false)
      }
    }
  }

  const send = (text: string) => {
    const value = text.trim()
    if (!value) return
    const history = [...messages, { id: newId(), from: 'user' as const, text: value }]
    setMessages(history)
    onSend?.(value, agent)
    // While a person is being found, they will read it when they join.
    if (!connecting) void reply(history, agent)
  }

  const handoff = async () => {
    if (agent || connecting) return
    abortRef.current?.abort()
    setTyping(false)
    setConnecting(true)
    const history = [...messages, { id: newId(), from: 'system' as const, text: labels.connecting }]
    setMessages(history)
    try {
      if (!onHandoff) await sleep(1800)
      const who = onHandoff
        ? await onHandoff(history)
        : (team[0] ?? { id: 'agent', name: 'Support' })
      const joined = [
        ...messagesRef.current,
        { id: newId(), from: 'system' as const, text: labels.joined.replace('{name}', who.name) },
      ]
      setMessages(joined)
      setAgent(who)
      void reply(joined, who)
    } catch (error) {
      console.error(error)
    } finally {
      setConnecting(false)
    }
  }

  const bot: ChatUser = { id: 'bot', name: labels.botName }
  const person: ChatUser | undefined = agent
    ? { id: agent.id, name: agent.name, avatar: agent.avatar }
    : undefined
  const showSuggestions = !messages.some((m) => m.from === 'user')

  return (
    <section
      data-slot="block-ai-chat-05"
      aria-label={labels.title}
      className={cn(
        '@container relative h-[40rem] w-full overflow-hidden bg-[radial-gradient(var(--border)_1px,transparent_1px)] bg-background [background-size:16px_16px]',
        className,
      )}
      {...props}
    >
      {children}
      <div className="pointer-events-none absolute inset-0">
        {open && (
          <div
            ref={panelRef}
            id={panelId}
            role="dialog"
            aria-labelledby={titleId}
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                event.stopPropagation()
                toggle(false)
              }
            }}
            className="fade-in-0 zoom-in-90 slide-in-from-bottom-4 pointer-events-auto absolute right-4 bottom-24 flex h-[min(36rem,calc(100%-7rem))] w-[min(24rem,calc(100%-2rem))] origin-bottom-right animate-in flex-col overflow-hidden rounded-2xl border bg-background shadow-2xl duration-(--duration-slow,300ms) ease-(--easing-emphasized,ease-out) motion-reduce:animate-none"
          >
            <header className="flex shrink-0 items-center gap-3 bg-primary px-4 py-3 text-primary-foreground">
              {agent ? (
                <Avatar className="size-9 border-2 border-primary-foreground/30">
                  {agent.avatar && <AvatarImage src={agent.avatar} alt="" />}
                  <AvatarFallback className="text-foreground text-xs">
                    {initials(agent.name)}
                  </AvatarFallback>
                </Avatar>
              ) : (
                <span aria-hidden className="flex -space-x-2">
                  {team.slice(0, 3).map((member) => (
                    <Avatar key={member.id} className="size-8 border-2 border-primary">
                      {member.avatar && <AvatarImage src={member.avatar} alt="" />}
                      <AvatarFallback className="text-[10px] text-foreground">
                        {initials(member.name)}
                      </AvatarFallback>
                    </Avatar>
                  ))}
                </span>
              )}
              <div className="min-w-0 flex-1">
                <h2 id={titleId} className="truncate font-semibold text-sm">
                  {agent ? agent.name : labels.title}
                </h2>
                <p className="truncate text-primary-foreground/80 text-xs">
                  {agent ? agent.role : labels.subtitle}
                </p>
              </div>
            </header>

            <ChatMessages
              aria-label={labels.title}
              scrollKey={messages.filter((m) => m.from === 'user').length}
              status={typing ? <ChatTypingIndicator users={[person ?? bot]} /> : null}
            >
              {messages.map((m) =>
                m.from === 'system' ? (
                  <p
                    key={m.id}
                    className="flex items-center justify-center gap-1.5 text-center text-muted-foreground text-xs"
                  >
                    {m.text === labels.connecting && connecting && (
                      <LoaderCircleIcon
                        aria-hidden
                        className="size-3 animate-spin motion-reduce:animate-none"
                      />
                    )}
                    {m.text}
                  </p>
                ) : (
                  <ChatMessageGroup
                    key={m.id}
                    self={m.from === 'user'}
                    author={m.from === 'agent' ? person : bot}
                    showName={false}
                  >
                    <ChatBubble self={m.from === 'user'}>{m.text}</ChatBubble>
                  </ChatMessageGroup>
                ),
              )}
              {showSuggestions && (
                <ul aria-label={labels.suggestions} className="flex flex-wrap gap-1.5 pl-10">
                  {suggestions.map((text) => (
                    <li key={text}>
                      <button
                        type="button"
                        onClick={() => send(text)}
                        className="relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-0 pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))] rounded-full border bg-background px-3 py-1.5 text-xs outline-none transition-colors hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50"
                      >
                        {text}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </ChatMessages>

            {!agent && (
              <div className="flex shrink-0 justify-center px-3 pt-1">
                <button
                  type="button"
                  disabled={connecting}
                  onClick={() => void handoff()}
                  className="relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-0 pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))] inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 font-medium text-muted-foreground text-xs outline-none transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-50"
                >
                  <HeadsetIcon aria-hidden className="size-3.5" />
                  {labels.handoff}
                </button>
              </div>
            )}
            <ChatComposer
              onSend={(draft) => send(draft.text)}
              placeholder={labels.placeholder}
              allowAttachments={false}
              className="shrink-0"
            />
          </div>
        )}

        {!open && latest && !dismissed && (
          <div className="fade-in-0 slide-in-from-bottom-2 pointer-events-auto absolute right-4 bottom-24 flex w-[min(18rem,calc(100%-2rem))] animate-in items-start gap-2 rounded-2xl border bg-background p-3 text-sm shadow-lg duration-(--duration-slow,300ms) motion-reduce:animate-none">
            <button
              type="button"
              onClick={() => toggle(true)}
              className="flex min-w-0 flex-1 items-start gap-2 rounded-lg text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                {agent ? (
                  <span className="font-medium text-[10px]">{initials(agent.name)}</span>
                ) : (
                  <SparklesIcon aria-hidden className="size-3.5" />
                )}
              </span>
              <span className="line-clamp-3">{latest.text}</span>
            </button>
            <button
              type="button"
              aria-label={labels.dismiss}
              onClick={() => setDismissed(true)}
              className="relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))] -mt-1 -mr-1 flex size-6 shrink-0 items-center justify-center rounded-full text-muted-foreground outline-none hover:bg-accent hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              <XIcon aria-hidden className="size-3.5" />
            </button>
          </div>
        )}

        <button
          ref={launcherRef}
          type="button"
          aria-expanded={open}
          aria-controls={open ? panelId : undefined}
          aria-label={
            open
              ? labels.close
              : unread.length
                ? `${labels.open}, ${labels.unread.replace('{n}', String(unread.length))}`
                : labels.open
          }
          onClick={() => toggle(!open)}
          className="pointer-events-auto absolute right-4 bottom-4 flex size-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg outline-none transition-transform duration-(--duration-normal,200ms) hover:scale-105 focus-visible:ring-[3px] focus-visible:ring-ring/50 active:scale-95 motion-reduce:transition-none"
        >
          <MessageCircleIcon
            aria-hidden
            className={cn(
              'absolute size-6 transition-[transform,opacity] duration-(--duration-normal,200ms) motion-reduce:transition-none',
              open && 'rotate-90 scale-50 opacity-0',
            )}
          />
          <XIcon
            aria-hidden
            className={cn(
              'absolute size-6 transition-[transform,opacity] duration-(--duration-normal,200ms) motion-reduce:transition-none',
              !open && '-rotate-90 scale-50 opacity-0',
            )}
          />
          {unread.length > 0 && (
            <span
              aria-hidden
              className="zoom-in-50 absolute -top-0.5 -right-0.5 flex size-5 animate-in items-center justify-center rounded-full border-2 border-background bg-destructive font-semibold text-[10px] text-white motion-reduce:animate-none"
            >
              {unread.length}
            </span>
          )}
        </button>
      </div>
    </section>
  )
}

export { AiChat05 }
