'use client'

import { BellIcon, BellRingIcon, SendIcon } from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Odometer } from '@/components/ui/odometer'
import { VideoPlayer } from '@/components/ui/video-player'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { cn } from '@/lib/utils'

type When = Date | string | number

export interface LiveChatMessage {
  id: string
  author: string
  text: string
}

export interface LiveUpcoming {
  id: string
  title: string
  start: When
  speaker?: string
}

export interface Event04Labels {
  live: string
  /** Read by screen readers for the viewer count. */
  viewers: (count: number) => string
  watching: string
  chat: string
  message: string
  placeholder: string
  send: string
  you: string
  react: (emoji: string) => string
  upNext: string
  remind: string
  startingNow: string
}

export interface Event04Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  title?: React.ReactNode
  /** Who is on stage, under the title. `null` hides it. */
  speaker?: React.ReactNode | null
  /** The stream's video URL. */
  src?: string
  poster?: string
  /** People watching when the block loads. */
  viewers?: number
  /**
   * The chat so far. New messages from your server go here too; one with the same `id` as a
   * message the viewer sent replaces its local copy.
   */
  messages?: LiveChatMessage[]
  /**
   * Messages played into the chat one by one, a few seconds apart, with the viewer count
   * drifting: a demo of a busy stream. Pass `[]` when real messages come through `messages`.
   */
  incoming?: Omit<LiveChatMessage, 'id'>[]
  /** The reaction buttons under the player, with their counts so far. */
  reactions?: Record<string, number>
  upcoming?: LiveUpcoming[]
  /** Called when the viewer sends a message. It shows in the chat right away. */
  onSend?: (message: LiveChatMessage) => void
  onReact?: (emoji: string) => void
  /** Called when a reminder is turned on or off. */
  onRemind?: (id: string, on: boolean) => void
  locale?: string
  labels?: Partial<Event04Labels>
}

const defaultLabels: Event04Labels = {
  live: 'Live',
  viewers: (count) => `${count.toLocaleString()} watching`,
  watching: 'watching',
  chat: 'Live chat',
  message: 'Message',
  placeholder: 'Say something nice',
  send: 'Send',
  you: 'You',
  react: (emoji) => `React with ${emoji}`,
  upNext: 'Up next',
  remind: 'Remind me',
  startingNow: 'Starting now',
}

const loaded = Date.now()

const defaultMessages: LiveChatMessage[] = [
  { id: 'm1', author: 'Noor', text: 'Hello from Cairo 👋' },
  { id: 'm2', author: 'Jonas', text: 'Audio is great today' },
  { id: 'm3', author: 'Mei', text: 'Will the slides be shared after?' },
]

const defaultIncoming: Omit<LiveChatMessage, 'id'>[] = [
  { author: 'Tomás', text: 'That sync demo was wild' },
  { author: 'Aisha', text: '🔥🔥🔥' },
  { author: 'Kenji', text: 'How do you handle conflicts offline?' },
  { author: 'Noor', text: 'Great question Kenji' },
  { author: 'Lea', text: 'Joining late, what did I miss?' },
  { author: 'Mei', text: 'Taking so many notes' },
  { author: 'Rafael', text: 'Greetings from São Paulo!' },
]

const defaultUpcoming: LiveUpcoming[] = [
  {
    id: 'u1',
    title: 'Design systems that survive a reorg',
    start: loaded + 25 * 60_000,
    speaker: 'Mateo Rossi',
  },
  {
    id: 'u2',
    title: 'Payments at peak load',
    start: loaded + 85 * 60_000,
    speaker: 'Priya Natarajan',
  },
  { id: 'u3', title: 'Closing Q&A', start: loaded + 150 * 60_000 },
]

const subscribeClock = (onTick: () => void) => {
  const id = setInterval(onTick, 15_000)
  return () => clearInterval(id)
}
const readClock = () => Math.floor(Date.now() / 60_000) * 60_000
const noClock = () => null

/** The same name always gets the same chart color. */
const tint = (name: string) => {
  let hash = 0
  for (const char of name) hash = (hash + (char.codePointAt(0) ?? 0)) % 5
  return `var(--chart-${hash + 1})`
}

/**
 * A livestream page: the player with a live badge and a rolling viewer count, reactions that
 * float up over the video, a live chat that keeps to the latest message unless the viewer
 * scrolls back, and the next sessions with a reminder toggle each.
 */
function Event04({
  title = 'Opening keynote: the calm product',
  speaker = 'Ada Okafor, CTO at Lumen',
  src = '/video/text-video-background.webm',
  poster = '/img/gallery-1.png',
  viewers: initialViewers = 1284,
  messages = defaultMessages,
  incoming = defaultIncoming,
  reactions: initialReactions = { '👏': 212, '🔥': 98, '❤️': 140, '🤯': 31 },
  upcoming = defaultUpcoming,
  onSend,
  onReact,
  onRemind,
  locale,
  labels: labelsProp,
  className,
  ...props
}: Event04Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const headingId = React.useId()
  const reduced = useReducedMotion()
  const now = React.useSyncExternalStore(subscribeClock, readClock, noClock)
  const [viewers, setViewers] = React.useState(initialViewers)
  const [sent, setSent] = React.useState<LiveChatMessage[]>([])
  const [played, setPlayed] = React.useState(0)
  const [reactions, setReactions] = React.useState(initialReactions)
  const [reminders, setReminders] = React.useState<Set<string>>(() => new Set())
  const [draft, setDraft] = React.useState('')
  const layer = React.useRef<HTMLDivElement>(null)
  const log = React.useRef<HTMLOListElement>(null)
  const stick = React.useRef(true)

  const ids = new Set(messages.map((m) => m.id))
  const chat = [
    ...messages,
    ...incoming.slice(0, played).map((m, i) => ({ ...m, id: `incoming-${i}` })),
    ...sent.filter((m) => !ids.has(m.id)),
  ]

  /** An emoji that rises over the player and fades. Nothing with reduced motion. */
  const float = React.useCallback(
    (emoji: string) => {
      const el = layer.current
      if (reduced || !el || typeof el.animate !== 'function') return
      const span = document.createElement('span')
      span.textContent = emoji
      span.className = 'absolute bottom-16 text-3xl will-change-transform'
      span.style.left = `${72 + Math.random() * 20}%`
      el.append(span)
      const drift = (Math.random() - 0.5) * 80
      span.animate(
        [
          { transform: 'translateY(0) scale(0.6)', opacity: 0 },
          { opacity: 1, offset: 0.15 },
          { transform: `translate(${drift}px, -14rem) scale(1.25)`, opacity: 0 },
        ],
        { duration: 2200 + Math.random() * 600, easing: 'cubic-bezier(0.2, 0.6, 0.3, 1)' },
      ).onfinish = () => span.remove()
    },
    [reduced],
  )

  // The demo stream: a message every few seconds, a reaction now and then, viewers drifting.
  React.useEffect(() => {
    if (played >= incoming.length) return
    const timer = setTimeout(() => {
      setPlayed((p) => p + 1)
      setViewers((v) => Math.max(0, v + Math.round((Math.random() - 0.35) * 24)))
      const emojis = Object.keys(reactions)
      const emoji = emojis[Math.floor(Math.random() * emojis.length)]
      if (emoji && Math.random() < 0.6) {
        setReactions((r) => ({ ...r, [emoji]: (r[emoji] ?? 0) + 1 }))
        float(emoji)
      }
    }, 3500)
    return () => clearTimeout(timer)
  }, [played, incoming.length, reactions, float])

  // Keep to the latest message unless the viewer scrolled back to read.
  React.useEffect(() => {
    const el = log.current
    if (el && stick.current && chat.length > 0) el.scrollTop = el.scrollHeight
  }, [chat.length])

  const react = (emoji: string) => {
    setReactions((r) => ({ ...r, [emoji]: (r[emoji] ?? 0) + 1 }))
    float(emoji)
    onReact?.(emoji)
  }

  const send = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const text = draft.trim()
    if (!text) return
    const message = { id: `${headingId}-you-${sent.length}`, author: labels.you, text }
    stick.current = true
    setSent((s) => [...s, message])
    setDraft('')
    onSend?.(message)
  }

  const remind = (id: string) => {
    const next = new Set(reminders)
    const on = !next.delete(id)
    if (on) next.add(id)
    setReminders(next)
    onRemind?.(id, on)
  }

  const time = new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit' })
  const relative = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' })
  const count = new Intl.NumberFormat(locale, { notation: 'compact' })

  return (
    <section
      data-slot="block-event-04"
      aria-labelledby={headingId}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-7xl px-4 py-12 @md:px-6">
        <div className="grid gap-6 @4xl:grid-cols-[1fr_22rem]">
          <div className="min-w-0">
            <div className="relative overflow-hidden rounded-2xl border bg-black shadow-lg">
              <VideoPlayer
                src={src}
                poster={poster}
                muted
                autoPlay={!reduced}
                loop
                playsInline
                className="aspect-video"
                videoClassName="size-full object-cover"
              />
              <div className="pointer-events-none absolute top-3 left-3 flex items-center gap-2">
                <span className="flex items-center gap-1.5 rounded-md bg-red-600 px-2 py-1 font-bold text-white text-xs uppercase tracking-wider">
                  <span className="size-1.5 animate-pulse rounded-full bg-white motion-reduce:animate-none" />
                  {labels.live}
                </span>
                <span className="flex items-center gap-1 rounded-md bg-black/60 px-2 py-1 text-white text-xs tabular-nums backdrop-blur-sm">
                  <Odometer aria-hidden value={viewers} locale={locale} />
                  <span aria-hidden>{labels.watching}</span>
                  <span className="sr-only">{labels.viewers(viewers)}</span>
                </span>
              </div>
              <div
                ref={layer}
                aria-hidden
                data-slot="event-04-reactions"
                className="pointer-events-none absolute inset-0 overflow-hidden"
              />
            </div>

            <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0">
                <h2 id={headingId} className="text-balance font-semibold text-2xl tracking-tight">
                  {title}
                </h2>
                {speaker != null && <p className="mt-1 text-muted-foreground">{speaker}</p>}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {Object.entries(reactions).map(([emoji, n]) => (
                  <Button
                    key={emoji}
                    variant="outline"
                    size="sm"
                    aria-label={labels.react(emoji)}
                    onClick={() => react(emoji)}
                    className="rounded-full tabular-nums active:scale-90"
                  >
                    <span aria-hidden className="text-base">
                      {emoji}
                    </span>
                    <span aria-hidden>{count.format(n)}</span>
                  </Button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex h-[26rem] flex-col overflow-hidden rounded-2xl border bg-card @4xl:h-auto @4xl:max-h-[min(36rem,100%)]">
            <h3 className="border-b px-4 py-3 font-semibold text-sm">{labels.chat}</h3>
            <ol
              ref={log}
              role="log"
              aria-label={labels.chat}
              // biome-ignore lint/a11y/noNoninteractiveTabindex: a region that scrolls takes focus so the keyboard can scroll it
              tabIndex={0}
              onScroll={(e) => {
                const el = e.currentTarget
                stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 48
              }}
              className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-4 py-3 text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset"
            >
              {chat.map((m) => (
                <li
                  key={m.id}
                  data-slot="event-04-message"
                  className="fade-in-0 slide-in-from-bottom-1 animate-in break-words duration-300 motion-reduce:animate-none"
                >
                  <span
                    className="mr-1.5 font-semibold brightness-90 dark:brightness-125"
                    style={{ color: tint(m.author) }}
                  >
                    {m.author}
                  </span>
                  {m.text}
                </li>
              ))}
            </ol>
            <form onSubmit={send} className="flex gap-2 border-t p-3">
              <Input
                aria-label={labels.message}
                placeholder={labels.placeholder}
                value={draft}
                maxLength={200}
                onChange={(e) => setDraft(e.target.value)}
              />
              <Button type="submit" size="icon" aria-label={labels.send} disabled={!draft.trim()}>
                <SendIcon aria-hidden />
              </Button>
            </form>
          </div>
        </div>

        {upcoming.length > 0 && (
          <div className="mt-10">
            <h3 className="font-semibold text-lg">{labels.upNext}</h3>
            <ul className="mt-4 grid gap-3 @2xl:grid-cols-3">
              {upcoming.map((session) => {
                const start = new Date(session.start).getTime()
                const minutes = now === null ? null : Math.round((start - now) / 60_000)
                const on = reminders.has(session.id)
                return (
                  <li
                    key={session.id}
                    className="flex flex-col gap-3 rounded-xl border bg-card p-4"
                  >
                    <p className="text-muted-foreground text-xs tabular-nums">
                      <time dateTime={new Date(start).toISOString()}>{time.format(start)}</time>
                      {minutes !== null && (
                        <>
                          {' · '}
                          {minutes <= 0
                            ? labels.startingNow
                            : minutes < 60
                              ? relative.format(minutes, 'minute')
                              : relative.format(Math.round(minutes / 60), 'hour')}
                        </>
                      )}
                    </p>
                    <div className="flex-1">
                      <p id={`${headingId}-${session.id}`} className="font-medium leading-snug">
                        {session.title}
                      </p>
                      {session.speaker && (
                        <p className="text-muted-foreground text-sm">{session.speaker}</p>
                      )}
                    </div>
                    <Button
                      variant={on ? 'secondary' : 'outline'}
                      size="sm"
                      aria-pressed={on}
                      aria-describedby={`${headingId}-${session.id}`}
                      onClick={() => remind(session.id)}
                      className="self-start"
                    >
                      {on ? <BellRingIcon aria-hidden /> : <BellIcon aria-hidden />}
                      {labels.remind}
                    </Button>
                  </li>
                )
              })}
            </ul>
          </div>
        )}
      </div>
    </section>
  )
}

export { Event04 }
